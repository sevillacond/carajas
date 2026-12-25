import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { formatCurrencyBrl, formatDateBelem } from '../../lib/timezone';
import { createClassified } from '../../services/communityService';
import type { Classified } from '../../types/domain';
import { DemoNotice, Modal } from '../common/UI';

const MODE_LABELS: Record<Classified['mode'], string> = {
  venda: 'Venda',
  troca: 'Troca',
  doacao: 'Doação',
  procura: 'Procura',
};

export const ClassifiedsView: React.FC = () => {
  const { classifieds, setClassifieds, requireAuth, pushToast } = useApp();
  const { firebaseUser, profile } = useAuth();

  const [modeFilter, setModeFilter] = useState<'todos' | Classified['mode']>('todos');
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<Classified['mode']>('venda');
  const [category, setCategory] = useState('Móveis e casa');
  const [condition, setCondition] = useState('Seminovo');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);

  const visible = classifieds.filter((c) =>
    modeFilter === 'todos' ? true : c.mode === modeFilter,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setBusy(true);
    try {
      const created = await createClassified({
        sellerId: firebaseUser.uid,
        sellerName: profile?.displayName || firebaseUser.displayName || 'Morador',
        mode,
        category,
        title,
        description,
        priceBrl: mode === 'doacao' ? 0 : Number(price || 0),
        condition,
        authorizedContact: contact,
      });
      setClassifieds((prev) => [created, ...prev]);
      setOpen(false);
      setTitle('');
      setDescription('');
      setPrice('');
      setContact('');
      pushToast('Anúncio publicado com validade de 30 dias.', 'success');
    } catch {
      pushToast('Não foi possível publicar o anúncio.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#D97706]">
            Divulgação comunitária · Sem intermediação financeira
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Classificados
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!requireAuth()) return;
            setOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#087D65] text-white text-xs font-semibold hover:bg-[#066552] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Anunciar item
        </button>
      </div>

      <div className="inline-flex items-center p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl overflow-x-auto no-scrollbar max-w-full">
        {(
          [
            { id: 'todos', label: 'Todos' },
            { id: 'venda', label: 'Venda' },
            { id: 'troca', label: 'Troca' },
            { id: 'doacao', label: 'Doação' },
            { id: 'procura', label: 'Procura' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setModeFilter(tab.id)}
            className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg whitespace-nowrap shrink-0 ${
              modeFilter === tab.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <DemoNotice compact />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visible.map((item) => (
          <article
            key={item.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between"
          >
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {MODE_LABELS[item.mode]} · {item.category} · {item.condition}
                {item.isDemo ? ' · Demo' : ''}
              </p>
              <h2 className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                {item.title}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.description}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-end justify-between gap-2">
              <div>
                <p className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
                  {item.mode === 'doacao'
                    ? 'Gratuito'
                    : item.mode === 'troca'
                      ? 'Para troca'
                      : item.priceBrl
                        ? formatCurrencyBrl(item.priceBrl)
                        : 'A combinar'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  Expira em {formatDateBelem(item.expiresAtIso)}
                </p>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 text-right truncate max-w-[140px]">
                {item.authorizedContact || item.sellerName}
              </p>
            </div>
          </article>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Novo anúncio nos classificados"
        subtitle="A plataforma não realiza cobranças nem intermedia pagamentos."
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as Classified['mode'])}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            >
              <option value="venda">Venda</option>
              <option value="troca">Troca</option>
              <option value="doacao">Doação</option>
              <option value="procura">Procura</option>
            </select>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Categoria"
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <input
            type="text"
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título do item"
            className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
          />
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descrição e detalhes para retirada"
            className="w-full p-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              placeholder="Conservação (ex.: seminovo)"
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
            {mode !== 'doacao' && mode !== 'troca' && (
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Preço (R$)"
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white tabular-nums"
              />
            )}
          </div>
          <input
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Contato autorizado (opcional)"
            className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] rounded-xl bg-[#087D65] text-white text-sm font-semibold hover:bg-[#066552] disabled:opacity-60"
          >
            {busy ? 'Publicando...' : 'Publicar anúncio'}
          </button>
        </form>
      </Modal>
    </div>
  );
};
