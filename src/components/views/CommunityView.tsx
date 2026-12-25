import React, { useMemo, useState } from 'react';
import { Flag, Pin, Plus, Share2, ThumbsUp } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { buildWhatsAppShareUrl, formatDateTimeBelem } from '../../lib/timezone';
import { createPost, reactToPost, reportPost, voteOnPoll } from '../../services/communityService';
import { POST_CATEGORY_LABELS, type CommunityPost, type PostCategory } from '../../types/domain';
import { Modal } from '../common/UI';

export const CommunityView: React.FC = () => {
  const { posts, setPosts, requireAuth, pushToast } = useApp();
  const { firebaseUser, profile } = useAuth();

  const [categoryFilter, setCategoryFilter] = useState<'todos' | PostCategory>('todos');
  const [composeOpen, setComposeOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [cat, setCat] = useState<PostCategory>('avisos');
  const [busy, setBusy] = useState(false);

  const visiblePosts = useMemo(
    () =>
      posts
        .filter((p) => p.status === 'ativo')
        .filter((p) => (categoryFilter === 'todos' ? true : p.category === categoryFilter))
        .sort((a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime()),
    [posts, categoryFilter],
  );

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setBusy(true);
    try {
      const created = await createPost({
        authorId: firebaseUser.uid,
        authorName: profile?.displayName || firebaseUser.displayName || 'Morador',
        category: cat,
        title,
        body,
      });
      setPosts((prev) => [created, ...prev]);
      setComposeOpen(false);
      setTitle('');
      setBody('');
      pushToast('Publicação enviada ao mural.', 'success');
    } catch {
      pushToast('Não foi possível publicar agora.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleReact = async (post: CommunityPost) => {
    if (!requireAuth()) return;
    setPosts((prev) =>
      prev.map((p) => (p.id === post.id ? { ...p, reactionsCount: p.reactionsCount + 1 } : p)),
    );
    try {
      await reactToPost(post.id);
    } catch {
      // Demo doc may not be seeded yet; keep UI responsive
    }
  };

  const handleReport = async (post: CommunityPost) => {
    if (!requireAuth()) return;
    pushToast('Publicação encaminhada para moderação.', 'info');
    try {
      await reportPost(post.id);
    } catch {
      // ignore if demo-only
    }
  };

  const handleVote = async (post: CommunityPost, idx: number) => {
    if (!requireAuth()) return;
    const optimistic = [...(post.pollVotes || (post.pollOptions || []).map(() => 0))];
    optimistic[idx] = (optimistic[idx] || 0) + 1;
    setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, pollVotes: optimistic } : p)));
    pushToast('Voto registrado na enquete.', 'success');
    try {
      await voteOnPoll(post, idx);
    } catch {
      // ignore if demo-only
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1677C8] dark:text-sky-400">
            Comunicação centralizada
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Mural comunitário
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!requireAuth()) return;
            setComposeOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#087D65] text-white text-xs font-semibold hover:bg-[#066552] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nova publicação
        </button>
      </div>

      <div className="flex items-center p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl overflow-x-auto no-scrollbar max-w-full">
        <button
          type="button"
          onClick={() => setCategoryFilter('todos')}
          className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg whitespace-nowrap shrink-0 ${
            categoryFilter === 'todos'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Todas
        </button>
        {(Object.keys(POST_CATEGORY_LABELS) as PostCategory[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setCategoryFilter(key)}
            className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg whitespace-nowrap shrink-0 ${
              categoryFilter === key
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {POST_CATEGORY_LABELS[key]}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {visiblePosts.length === 0 && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500">
            Nenhuma publicação nesta categoria ainda.
          </div>
        )}
        {visiblePosts.map((post) => {
          const totalVotes = (post.pollVotes || []).reduce((acc, v) => acc + v, 0);
          return (
            <article
              key={post.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  {post.pinned && <Pin className="w-3.5 h-3.5 text-[#1677C8]" />}
                  {POST_CATEGORY_LABELS[post.category]} · {post.authorName} · {formatDateTimeBelem(post.createdAtIso)}
                  {post.isDemo ? ' · Demo' : ''}
                </span>
              </div>
              <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                {post.title}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {post.body}
              </p>

              {post.pollOptions && post.pollOptions.length > 0 && (
                <div className="mt-4 space-y-2">
                  {post.pollOptions.map((opt, idx) => {
                    const votes = post.pollVotes?.[idx] || 0;
                    const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => void handleVote(post, idx)}
                        className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-[#087D65] transition-colors relative overflow-hidden"
                      >
                        <div
                          className="absolute inset-y-0 left-0 bg-[#087D65]/12 dark:bg-[#087D65]/25"
                          style={{ width: `${pct}%` }}
                        />
                        <div className="relative flex items-center justify-between text-xs font-medium text-slate-900 dark:text-white tabular-nums">
                          <span>{opt}</span>
                          <span>
                            {votes} ({pct}%)
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  onClick={() => void handleReact(post)}
                  className="inline-flex items-center gap-1.5 min-h-[36px] hover:text-[#087D65] transition-colors tabular-nums"
                >
                  <ThumbsUp className="w-4 h-4" />
                  Apoiar ({post.reactionsCount})
                </button>
                <a
                  href={buildWhatsAppShareUrl(`${post.title}\n\n${post.body}\n— Via Conecta Carajás`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[36px] hover:text-[#087D65] transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  Compartilhar no WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => void handleReport(post)}
                  className="inline-flex items-center gap-1.5 min-h-[36px] hover:text-[#D97706] transition-colors ml-auto"
                >
                  <Flag className="w-3.5 h-3.5" />
                  Denunciar
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <Modal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Nova publicação no mural"
        subtitle="Evite expor dados pessoais de terceiros sem autorização."
      >
        <form onSubmit={(e) => void handlePublish(e)} className="space-y-4">
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value as PostCategory)}
            className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
          >
            {(Object.keys(POST_CATEGORY_LABELS) as PostCategory[]).map((key) => (
              <option key={key} value={key}>
                {POST_CATEGORY_LABELS[key]}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            minLength={3}
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título objetivo"
            className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
          />
          <textarea
            required
            minLength={5}
            maxLength={2000}
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Escreva os detalhes da publicação..."
            className="w-full p-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] rounded-xl bg-[#087D65] text-white text-sm font-semibold hover:bg-[#066552] disabled:opacity-60"
          >
            {busy ? 'Publicando...' : 'Publicar no mural'}
          </button>
        </form>
      </Modal>
    </div>
  );
};
