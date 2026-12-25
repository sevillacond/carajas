import React from 'react';
import {
  ArrowRight,
  Bus,
  Calendar,
  CalendarCheck,
  Headphones,
  Megaphone,
  PhoneCall,
  Plane,
  Search,
  ShoppingBag,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { AppView } from '../../types/domain';
import { DemoNotice } from '../common/UI';

const SECTIONS: Array<{
  title: string;
  items: Array<{
    id: AppView;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}> = [
  {
    title: 'Mobilidade e viagens',
    items: [
      {
        id: 'transportes',
        label: 'Vans e ônibus',
        description: 'Consulta por origem/destino, itinerários, reservas com dependentes e QR Code.',
        icon: Bus,
      },
      {
        id: 'aeroporto',
        label: 'Aeroporto e transfer',
        description: 'Painel de partidas/chegadas, recomendação de transfer e caronas voluntárias.',
        icon: Plane,
      },
    ],
  },
  {
    title: 'Gastronomia e serviços',
    items: [
      {
        id: 'gastronomia',
        label: 'Bares, restaurantes e cafés',
        description: 'Aberto agora, próxima abertura com exceções de feriado, cardápio e reserva de mesa.',
        icon: UtensilsCrossed,
      },
      {
        id: 'prestadores',
        label: 'Guia de prestadores',
        description: '15 categorias, solicitação de orçamentos, avaliações verificadas e indicação com consentimento.',
        icon: Wrench,
      },
    ],
  },
  {
    title: 'Comunidade e lazer',
    items: [
      {
        id: 'avisos',
        label: 'Mural comunitário',
        description: 'Avisos fixados, caronas, achados e perdidos, enquetes e compartilhamento no WhatsApp.',
        icon: Megaphone,
      },
      {
        id: 'classificados',
        label: 'Classificados',
        description: 'Compra, venda, troca e doação entre moradores sem intermediação financeira.',
        icon: ShoppingBag,
      },
      {
        id: 'eventos',
        label: 'Eventos e lazer',
        description: 'Calendário cultural, esportivo e oficinas com inscrição e lista de espera.',
        icon: Calendar,
      },
    ],
  },
  {
    title: 'Organização e suporte',
    items: [
      {
        id: 'reservas',
        label: 'Central de agendamentos',
        description: 'Agenda unificada diária/semanal/mensal e exportação de arquivo .ics.',
        icon: CalendarCheck,
      },
      {
        id: 'essenciais',
        label: 'Guia de serviços essenciais',
        description: 'Emergências, saúde, segurança, educação e utilidades com fonte e data de validação.',
        icon: PhoneCall,
      },
      {
        id: 'atendimento',
        label: 'Atendimento comunitário',
        description: 'Solicitações, sugestões, denúncias e correções de horários com protocolo.',
        icon: Headphones,
      },
    ],
  },
];

export const ExploreView: React.FC = () => {
  const { setView, setSearchOpen } = useApp();

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Explorar</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Todos os módulos da plataforma organizados por domínio.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-300 hover:border-[#087D65] transition-colors whitespace-nowrap shrink-0"
        >
          <Search className="w-4 h-4" />
          Busca global
        </button>
      </div>

      {SECTIONS.map((section) => (
        <section key={section.title}>
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">{section.title}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 text-left hover:border-[#087D65] transition-colors flex flex-col justify-between"
                >
                  <div>
                    <Icon className="w-5 h-5 text-[#087D65] dark:text-emerald-400" />
                    <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">
                      {item.label}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#087D65] dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform">
                    Acessar módulo
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      <DemoNotice />
    </div>
  );
};
