import React, { useState } from 'react';
import { ArrowRight, Luggage, PlaneLanding, PlaneTakeoff } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { ASSETS } from '../../data/demoData';
import {
  formatCurrencyBrl,
  formatDateShortBelem,
  formatTimeBelem,
  recommendTransferForFlight,
} from '../../lib/timezone';
import type { Booking } from '../../types/domain';
import { DemoNotice, ImageWithFallback, QRPassModal } from '../common/UI';

const FLIGHT_STATUS_LABELS: Record<string, string> = {
  no_horario: 'No horário',
  atrasado: 'Atrasado',
  embarcando: 'Embarcando',
  pousou: 'Pousou',
  decolou: 'Decolou',
  cancelado: 'Cancelado',
};

export const AirportView: React.FC = () => {
  const { flights, trips, posts, settings, bookResource, requireAuth, setView } = useApp();
  const { firebaseUser, profile } = useAuth();
  const [directionFilter, setDirectionFilter] = useState<'todos' | 'partida' | 'chegada'>('todos');
  const [qrBooking, setQrBooking] = useState<Booking | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleFlights = flights.filter((f) =>
    directionFilter === 'todos' ? true : f.direction === directionFilter,
  );
  const airportTrips = trips.filter((t) => t.type === 'aeroporto');
  const carpools = posts.filter((p) => p.category === 'caronas');

  const handleReserveTransfer = async (tripId: string) => {
    if (!requireAuth() || !firebaseUser) return;
    const trip = trips.find((t) => t.id === tripId);
    if (!trip) return;
    setBusyId(trip.id);
    const created = await bookResource({
      kind: 'aeroporto',
      resourceId: trip.id,
      resourceTitle: trip.routeName,
      dateTimeIso: trip.departureIso,
      quantity: 1,
      passengers: [profile?.displayName || firebaseUser.displayName || 'Passageiro'],
      forceWaitlistIfFull: trip.reservedSeats >= trip.capacity,
    });
    setBusyId(null);
    if (created && created.status === 'confirmada') {
      setQrBooking(created);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#1677C8] dark:text-sky-400">
              Aeroporto de Carajás (CKS)
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Voos e transfers
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Acompanhe partidas e chegadas com fonte e data de atualização. O sistema recomenda o melhor horário de van considerando{' '}
              <span className="font-mono tabular-nums">{settings.airportLeadMinutes} min</span> de antecedência de embarque e{' '}
              <span className="font-mono tabular-nums">{settings.airportTravelMinutes} min</span> de deslocamento.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              {(
                [
                  { id: 'todos', label: 'Todos os voos' },
                  { id: 'partida', label: 'Partidas' },
                  { id: 'chegada', label: 'Chegadas' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDirectionFilter(tab.id)}
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                    directionFilter === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 min-h-[200px]">
          <ImageWithFallback
            src={ASSETS.airportTerminal}
            alt="Terminal regional do Aeroporto cercado pela floresta"
            className="w-full h-full object-cover"
            label="Aeroporto CKS"
          />
        </div>
      </div>

      <DemoNotice compact />

      {/* Flights Panel with Smart Transfer Recommendation */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Painel de voos e transfer recomendado
        </h2>
        <div className="grid grid-cols-1 gap-4">
          {visibleFlights.map((flight) => {
            const recTrip = recommendTransferForFlight(
              flight,
              trips,
              settings.airportLeadMinutes,
              settings.airportTravelMinutes,
            );
            const recFree = recTrip ? Math.max(0, recTrip.capacity - recTrip.reservedSeats) : 0;

            return (
              <div
                key={flight.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {flight.direction === 'partida' ? (
                      <PlaneTakeoff className="w-4 h-4 text-[#1677C8]" />
                    ) : (
                      <PlaneLanding className="w-4 h-4 text-[#087D65]" />
                    )}
                    <span>
                      {flight.direction === 'partida' ? 'Partida' : 'Chegada'} · {flight.airline} ·{' '}
                      <span
                        className={
                          flight.status === 'atrasado' || flight.status === 'cancelado'
                            ? 'text-[#D97706] font-medium'
                            : 'text-[#087D65] dark:text-emerald-400 font-medium'
                        }
                      >
                        {FLIGHT_STATUS_LABELS[flight.status] || flight.status}
                      </span>
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    <span className="font-mono">{flight.code}</span> · {flight.city}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                    Previsto {formatTimeBelem(flight.scheduledIso)} · Estimado{' '}
                    <strong className="font-mono">{formatTimeBelem(flight.estimatedIso)}</strong> ·{' '}
                    {formatDateShortBelem(flight.scheduledIso)} · Portão {flight.gate || 'A definir'}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                    Fonte: {flight.sourceLabel} · Atualizado às {formatTimeBelem(flight.updatedAtIso)}
                  </p>
                </div>

                {recTrip ? (
                  <div className="lg:w-80 shrink-0 bg-slate-50 dark:bg-slate-800/70 rounded-xl p-4 flex flex-col gap-2">
                    <p className="text-xs font-medium text-[#087D65] dark:text-emerald-400">
                      Transfer sugerido para este voo
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {recTrip.routeName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Saída {formatTimeBelem(recTrip.departureIso)} · {formatCurrencyBrl(recTrip.fareBrl)} ·{' '}
                      {recFree === 0 ? 'Lotado (espera)' : `${recFree} vagas`}
                    </p>
                    <button
                      type="button"
                      disabled={busyId === recTrip.id}
                      onClick={() => void handleReserveTransfer(recTrip.id)}
                      className={`mt-1 min-h-[40px] px-4 rounded-xl text-xs font-semibold text-white transition-colors ${
                        recFree === 0
                          ? 'bg-[#D97706] hover:bg-amber-700'
                          : 'bg-[#087D65] hover:bg-[#066552]'
                      }`}
                    >
                      {busyId === recTrip.id
                        ? 'Processando...'
                        : recFree === 0
                          ? 'Entrar na lista de espera'
                          : 'Reservar transfer'}
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Nenhum transfer compatível cadastrado para este horário.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Transfers & Carpools */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3">
            Todos os transfers aeroporto
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {airportTrips.map((trip) => {
              const free = Math.max(0, trip.capacity - trip.reservedSeats);
              return (
                <div key={trip.id} className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {trip.routeName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {formatTimeBelem(trip.departureIso)} · {trip.origin} → {trip.destination}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 inline-flex items-center gap-1">
                      <Luggage className="w-3.5 h-3.5" />
                      {trip.baggageRule}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === trip.id}
                    onClick={() => void handleReserveTransfer(trip.id)}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors ${
                      free === 0
                        ? 'bg-[#D97706] hover:bg-amber-700'
                        : 'bg-[#087D65] hover:bg-[#066552]'
                    }`}
                  >
                    {free === 0 ? 'Lista de espera' : `Reservar (${free} livres)`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3">
            Caronas voluntárias
          </h2>
          {carpools.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Nenhuma carona publicada no momento.
            </p>
          ) : (
            <div className="space-y-4">
              {carpools.map((c) => (
                <div key={c.id} className="pb-4 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{c.authorName}</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                    {c.title}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                    {c.body}
                  </p>
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setView('avisos')}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#087D65] dark:text-emerald-400 hover:underline"
          >
            Publicar ou buscar caronas no mural
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      <QRPassModal booking={qrBooking} onClose={() => setQrBooking(null)} />
    </div>
  );
};
