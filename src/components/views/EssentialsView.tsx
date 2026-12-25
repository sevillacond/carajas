import React, { useState } from 'react';
import { PhoneCall, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDateBelem } from '../../lib/timezone';
import type { EssentialService } from '../../types/domain';
import { DemoNotice } from '../common/UI';

const CAT_LABELS: Record<EssentialService['category'], string> = {
  emergencia: 'Emergência',
  saude: 'Saúde',
  seguranca: 'Segurança',
  educacao: 'Educação',
  comercio: 'Comércio',
  transporte: 'Transporte',
  administracao: 'Administração',
  manutencao: 'Manutenção',
  turismo: 'Turismo',
  utilidades: 'Utilidades',
};

export const EssentialsView: React.FC = () => {
  const { essentials } = useApp();
  const [catFilter, setCatFilter] = useState<'todos' | EssentialService['category']>('todos');

  const visible = essentials.filter((e) => (catFilter === 'todos' ? true : e.category === catFilter));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#087D65] dark:text-emerald-400">
          Diretório verificado
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Guia de serviços essenciais
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Contatos públicos e comunitários exibindo sempre fonte, data de atualização e status de validação administrativa.
        </p>
      </div>

      <div className="inline-flex items-center p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl overflow-x-auto no-scrollbar max-w-full">
        <button
          type="button"
          onClick={() => setCatFilter('todos')}
          className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg whitespace-nowrap shrink-0 ${
            catFilter === 'todos'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Todos
        </button>
        {(['emergencia', 'seguranca', 'saude', 'transporte', 'utilidades'] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setCatFilter(key)}
            className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg whitespace-nowrap shrink-0 ${
              catFilter === key
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {CAT_LABELS[key]}
          </button>
        ))}
      </div>

      <DemoNotice compact />

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800">
        {visible.map((item) => (
          <div
            key={item.id}
            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                {CAT_LABELS[item.category]} · {item.hoursLabel} ·{' '}
                {item.validated ? (
                  <span className="inline-flex items-center gap-1 text-[#087D65] dark:text-emerald-400 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Validado
                  </span>
                ) : (
                  <span className="text-[#D97706] font-medium">Pendente validação</span>
                )}
              </p>
              <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                {item.name}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {item.address} · Fonte: {item.sourceLabel} · Atualizado em {formatDateBelem(item.updatedAtIso)}
              </p>
            </div>
            <a
              href={`tel:${item.phone.replace(/[^\d+]/g, '')}`}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl bg-slate-900 dark:bg-[#087D65] text-white font-mono text-sm font-semibold tabular-nums hover:bg-slate-800 dark:hover:bg-[#066552] whitespace-nowrap shrink-0"
            >
              <PhoneCall className="w-4 h-4" />
              {item.phone}
            </a>
          </div>
        ))}
      </div>
    </div>
  );
};
