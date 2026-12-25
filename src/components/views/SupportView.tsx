import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { formatDateTimeBelem } from '../../lib/timezone';
import { createTicket } from '../../services/communityService';
import type { Ticket } from '../../types/domain';

const TYPE_LABELS: Record<Ticket['type'], string> = {
  solicitacao: 'Solicitação',
  sugestao: 'Sugestão',
  reclamacao: 'Reclamação',
  denuncia: 'Denúncia',
  correcao_horario: 'Correção de horário',
  inclusao: 'Inclusão de local/prestador',
};

const STATUS_LABELS: Record<Ticket['status'], string> = {
  aberto: 'Aberto',
  em_analise: 'Em análise',
  resolvido: 'Resolvido',
  encerrado: 'Encerrado',
};

export const SupportView: React.FC = () => {
  const { tickets, setTickets, requireAuth, pushToast } = useApp();
  const { firebaseUser, profile } = useAuth();

  const [type, setType] = useState<Ticket['type']>('correcao_horario');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth() || !firebaseUser) return;
    setBusy(true);
    try {
      const created = await createTicket({
        userId: firebaseUser.uid,
        userName: profile?.displayName || firebaseUser.displayName || 'Morador',
        type,
        subject,
        message,
      });
      setTickets((prev) => [created, ...prev]);
      setSubject('');
      setMessage('');
      pushToast(`Protocolo ${created.protocol} registrado com sucesso.`, 'success');
    } catch {
      pushToast('Não foi possível abrir o atendimento agora.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#087D65] dark:text-emerald-400">
          Canal direto com a moderação comunitária
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Atendimento comunitário
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Registre correções de horários, sugestões, solicitações de inclusão ou denúncias com acompanhamento por protocolo.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 self-start"
        >
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Novo protocolo</h2>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Tipo
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as Ticket['type'])}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            >
              {(Object.keys(TYPE_LABELS) as Ticket['type'][]).map((k) => (
                <option key={k} value={k}>
                  {TYPE_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Assunto
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Ex.: atualizar horário da linha da tarde"
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Mensagem
            </label>
            <textarea
              required
              minLength={5}
              maxLength={1500}
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Descreva os detalhes e a fonte, se houver..."
              className="w-full p-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] rounded-xl bg-[#087D65] text-white text-sm font-semibold hover:bg-[#066552] disabled:opacity-60"
          >
            {busy ? 'Registrando...' : 'Abrir protocolo'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            Meus protocolos ({tickets.length})
          </h2>
          {!firebaseUser ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Entre com sua conta Google para consultar seus protocolos registrados.
            </p>
          ) : tickets.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Você ainda não possui atendimentos abertos.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {tickets.map((t) => (
                <div key={t.id} className="py-4 first:pt-0 last:pb-0">
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">{t.protocol}</span> · {TYPE_LABELS[t.type]} · {STATUS_LABELS[t.status]} · {formatDateTimeBelem(t.createdAtIso)}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                    {t.subject}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t.message}
                  </p>
                  {t.response && (
                    <div className="mt-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200">
                      <strong>Resposta da gestão:</strong> {t.response}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
