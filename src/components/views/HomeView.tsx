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
import { ASSETS } from '../../data/demoData';
import {
  formatCurrencyBrl,
  formatDateShortBelem,
  formatTimeBelem,
  getEstablishmentOpenStatus,
} from '../../lib/timezone';
import type { AppView } from '../../types/domain';
import { DemoNotice, ImageWithFallback, PWAInstallButton } from '../common/UI';

export const HomeView: React.FC = () => {
  const {
    trips,
    establishments,
    providers,
    events,
    posts,
    lastUpdatedIso,
    setView,
    setSearchOpen,
  } = useApp();

  const openEstablishments = establishments.filter((e) => getEstablishmentOpenStatus(e).isOpen).length;
  const verifiedProviders = providers.filter((p) => p.verified).length;
  const pinnedPost = posts.find((p) => p.pinned) || posts[0];
  const nextTrips = trips.slice(0, 3);

  const shortcuts: Array<{
    id: AppView;
    label: string;
    hint: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'transportes', label: 'Vans e ônibus', hint: 'Horários e reservas', icon: Bus },
    { id: 'aeroporto', label: 'Aeroporto', hint: 'Voos e transfers', icon: Plane },
    { id: 'gastronomia', label: 'Restaurantes e bares', hint: 'Cardápios e mesas', icon: UtensilsCrossed },
    { id: 'prestadores', label: 'Prestadores', hint: 'Serviços e orçamentos', icon: Wrench },
    { id: 'reservas', label: 'Agenda', hint: 'Minhas reservas', icon: CalendarCheck },
    { id: 'avisos', label: 'Mural', hint: 'Avisos e caronas', icon: Megaphone },
    { id: 'classificados', label: 'Classificados', hint: 'Venda, troca e doação', icon: ShoppingBag },
    { id: 'eventos', label: 'Eventos', hint: 'Cultura e esportes', icon: Calendar },
    { id: 'essenciais', label: 'Telefones úteis', hint: 'Saúde e emergência', icon: PhoneCall },
    { id: 'atendimento', label: 'Atendimento', hint: 'Solicitações e correções', icon: Headphones },
  ];

  return (
    <div className="space-y-8">
      {/* Split Editorial Hero (2-column balanced with items-stretch) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#087D65] dark:text-emerald-400">
              Serra dos Carajás, Pará · OctoCommunity
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              Sua comunidade. Seus serviços. Tudo conectado.
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Consulte horários de vans e ônibus, organize transfer para o aeroporto, veja estabelecimentos abertos agora, indique profissionais e acompanhe avisos em um só lugar.
            </p>

            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="mt-6 w-full min-h-[48px] flex items-center gap-3 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-left text-sm text-slate-500 dark:text-slate-400 hover:border-[#087D65] transition-colors"
            >
              <Search className="w-4 h-4 shrink-0" />
              <span className="truncate">Buscar rotas, voos, restaurantes, prestadores ou telefones...</span>
            </button>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setView('transportes')}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#087D65] text-white text-sm font-medium hover:bg-[#066552] transition-colors whitespace-nowrap shrink-0"
            >
              Consultar transportes
              <ArrowRight className="w-4 h-4" />
            </button>
            <PWAInstallButton />
          </div>
        </div>

        <div className="lg:col-span-6 relative rounded-2xl overflow-hidden min-h-[260px] lg:min-h-full border border-slate-200 dark:border-slate-800">
          <ImageWithFallback
            src={ASSETS.heroSerra}
            alt="Praça comunitária cercada pela serra verde de Carajás"
            className="w-full h-full object-cover"
            label="Serra dos Carajás"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 text-white">
            <p className="text-xs text-slate-200">
              Atualizado às <span className="font-mono tabular-nums">{formatTimeBelem(lastUpdatedIso)}</span> (America/Belem)
            </p>
            <p className="mt-1 text-base sm:text-lg font-semibold leading-snug">
              Mobilidade, gastronomia, prestadores e convivência comunitária
            </p>
          </div>
        </div>
      </section>

      {/* 4-column Summary Strip — full width below hero */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setView('transportes')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-[#087D65] transition-colors"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">Viagens programadas</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {trips.length}
          </p>
          <p className="mt-1 text-xs text-[#087D65] dark:text-emerald-400">Ver horários e vagas</p>
        </button>
        <button
          type="button"
          onClick={() => setView('gastronomia')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-[#087D65] transition-colors"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">Abertos agora</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {openEstablishments}
            <span className="text-base text-slate-400">/{establishments.length}</span>
          </p>
          <p className="mt-1 text-xs text-[#1677C8] dark:text-sky-400">Bares e restaurantes</p>
        </button>
        <button
          type="button"
          onClick={() => setView('prestadores')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-[#087D65] transition-colors"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">Prestadores verificados</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {verifiedProviders}
          </p>
          <p className="mt-1 text-xs text-[#087D65] dark:text-emerald-400">15 categorias locais</p>
        </button>
        <button
          type="button"
          onClick={() => setView('eventos')}
          className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-[#087D65] transition-colors"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">Eventos ativos</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {events.length}
          </p>
          <p className="mt-1 text-xs text-[#D97706] dark:text-amber-400">Inscrições e QR Code</p>
        </button>
      </section>

      {/* Shortcuts Grid */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Acesso rápido</h2>
          <button
            type="button"
            onClick={() => setView('explorar')}
            className="text-xs font-medium text-[#087D65] dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
          >
            Ver tudo
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className="flex flex-col items-start gap-2.5 p-4 min-h-[92px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left hover:border-[#087D65] transition-colors"
              >
                <Icon className="w-5 h-5 text-[#087D65] dark:text-emerald-400" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                    {item.label}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.hint}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Next Trips + Pinned Notice */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Próximas saídas</h2>
            <button
              type="button"
              onClick={() => setView('transportes')}
              className="text-xs font-medium text-[#087D65] dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
            >
              Ver todas as rotas
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {nextTrips.map((trip) => {
              const available = Math.max(0, trip.capacity - trip.reservedSeats);
              return (
                <button
                  key={trip.id}
                  type="button"
                  onClick={() => setView(trip.type === 'aeroporto' ? 'aeroporto' : 'transportes')}
                  className="w-full py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 rounded-lg px-1 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {trip.routeName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                      {formatDateShortBelem(trip.departureIso)} · Saída {formatTimeBelem(trip.departureIso)} · {trip.vehicleLabel}
                      {trip.isDemo ? ' · Demonstração' : ''}
                    </p>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                      {formatCurrencyBrl(trip.fareBrl)}
                    </p>
                    <p
                      className={`text-xs font-medium tabular-nums ${
                        available === 0
                          ? 'text-[#D97706]'
                          : 'text-[#087D65] dark:text-emerald-400'
                      }`}
                    >
                      {available === 0 ? 'Lotado (lista de espera)' : `${available} vagas livres`}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          {pinnedPost && (
            <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[#1677C8] dark:text-sky-400">
                  Aviso fixado · {pinnedPost.authorName}
                </p>
                <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                  {pinnedPost.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pinnedPost.body}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView('avisos')}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#087D65] dark:text-emerald-400 hover:underline self-start"
              >
                Abrir mural comunitário
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
          <DemoNotice />
        </div>
      </section>
    </div>
  );
};
