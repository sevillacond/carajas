import React, { useMemo, useState } from 'react';
import { Accessibility, AlertTriangle, Bus, Luggage, MapPin, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { ASSETS } from '../../data/demoData';
import {
  formatCurrencyBrl,
  formatDateShortBelem,
  formatTimeBelem,
} from '../../lib/timezone';
import type { Booking, Trip, TripType } from '../../types/domain';
import { DemoNotice, ImageWithFallback, Modal, QRPassModal } from '../common/UI';

export const TransportView: React.FC = () => {
  const { trips, dependents, settings, bookResource, requireAuth, setView } = useApp();
  const { firebaseUser, profile } = useAuth();

  const [typeFilter, setTypeFilter] = useState<'todos' | TripType>('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [selectedDeps, setSelectedDeps] = useState<string[]>([]);
  const [includeSelf, setIncludeSelf] = useState(true);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [qrBooking, setQrBooking] = useState<Booking | null>(null);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return trips.filter((t) => {
      if (typeFilter !== 'todos' && t.type !== typeFilter) return false;
      if (!q) return true;
      return `${t.routeName} ${t.origin} ${t.destination} ${t.stops.join(' ')}`.toLowerCase().includes(q);
    });
  }, [trips, typeFilter, searchTerm]);

  const openBookingModal = (trip: Trip) => {
    if (!requireAuth()) return;
    setSelectedTrip(trip);
    setIncludeSelf(true);
    setSelectedDeps([]);
    setNotes('');
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip || !firebaseUser) return;
    const passengers: string[] = [];
    if (includeSelf) {
      passengers.push(profile?.displayName || firebaseUser.displayName || 'Titular');
    }
    for (const depId of selectedDeps) {
      const found = dependents.find((d) => d.id === depId);
      if (found) passengers.push(`${found.name} (${found.relationship})`);
    }
    if (passengers.length === 0) return;

    const available = Math.max(0, selectedTrip.capacity - selectedTrip.reservedSeats);
    setSubmitting(true);
    const created = await bookResource({
      kind: selectedTrip.type === 'aeroporto' ? 'aeroporto' : 'transporte',
      resourceId: selectedTrip.id,
      resourceTitle: selectedTrip.routeName,
      dateTimeIso: selectedTrip.departureIso,
      quantity: passengers.length,
      passengers,
      notes,
      forceWaitlistIfFull: available < passengers.length,
    });
    setSubmitting(false);
    if (created) {
      setSelectedTrip(null);
      if (created.status === 'confirmada') {
        setQrBooking(created);
      }
    }
  };

  const toggleDep = (id: string) => {
    setSelectedDeps((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#087D65] dark:text-emerald-400">
              Mobilidade comunitária
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Vans e ônibus
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Reserve vagas para você e dependentes autorizados com validação de capacidade em tempo real, lista de espera automática e embarque por QR Code. Antecedência mínima atual: <span className="font-mono tabular-nums">{settings.minBookingLeadMinutes} min</span>.
            </p>
          </div>
          <div className="mt-5 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar por origem, destino ou parada..."
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#087D65]"
            />
            <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start">
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'van', label: 'Vans' },
                  { id: 'onibus', label: 'Ônibus' },
                  { id: 'aeroporto', label: 'Aeroporto' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                    typeFilter === tab.id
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
            src={ASSETS.vanExecutive}
            alt="Van executiva comunitária estacionada em terminal arborizado"
            className="w-full h-full object-cover"
            label="Transporte comunitário"
          />
        </div>
      </div>

      <DemoNotice compact />

      <div className="space-y-4">
        {filtered.length === 0 && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
            <Bus className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              Nenhuma viagem encontrada para este filtro.
            </p>
          </div>
        )}
        {filtered.map((trip) => {
          const available = Math.max(0, trip.capacity - trip.reservedSeats);
          const isFull = available === 0;
          const unavailable = trip.status === 'cancelada' || trip.status === 'bloqueada';
          const occupancyPct = Math.round((trip.reservedSeats / trip.capacity) * 100);

          return (
            <article
              key={trip.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6"
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {trip.type === 'aeroporto' ? 'Transfer aeroporto' : trip.type === 'onibus' ? 'Ônibus' : 'Van'} · {trip.recurrence} · {trip.status === 'atrasada' ? 'Atrasada' : trip.status === 'programada' ? 'Programada' : trip.status}
                    {trip.isDemo ? ' · Demonstração' : ''}
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {trip.routeName}
                  </h2>

                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-700 dark:text-slate-300 tabular-nums">
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {formatTimeBelem(trip.departureIso)} → {formatTimeBelem(trip.arrivalIso)}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {formatDateShortBelem(trip.departureIso)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
                      <MapPin className="w-3.5 h-3.5" />
                      {trip.origin} → {trip.destination}
                    </span>
                  </div>

                  {trip.delayNote && (
                    <div className="mt-3 flex items-center gap-2 text-xs text-[#D97706] bg-amber-50 dark:bg-amber-950/40 px-3 py-2 rounded-xl">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{trip.delayNote}</span>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span>{trip.vehicleLabel} ({trip.plateCode})</span>
                    <span>Motorista: {trip.driverName}</span>
                    {trip.accessible && (
                      <span className="inline-flex items-center gap-1 text-[#1677C8] dark:text-sky-400">
                        <Accessibility className="w-3.5 h-3.5" />
                        Acessível
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Luggage className="w-3.5 h-3.5" />
                      {trip.baggageRule}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                    Paradas: {trip.stops.join(' → ')}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                    {trip.restrictionNote} · Fonte: {trip.sourceLabel}
                  </p>
                </div>

                <div className="lg:w-56 shrink-0 flex flex-col justify-between gap-4 border-t lg:border-t-0 lg:border-l border-slate-100 dark:border-slate-800 pt-4 lg:pt-0 lg:pl-5">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Tarifa por passageiro</p>
                    <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatCurrencyBrl(trip.fareBrl)}
                    </p>
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-xs tabular-nums mb-1">
                        <span className={isFull ? 'text-[#D97706] font-medium' : 'text-[#087D65] dark:text-emerald-400 font-medium'}>
                          {isFull ? 'Lotado' : `${available} vagas livres`}
                        </span>
                        <span className="text-slate-500">
                          {trip.reservedSeats}/{trip.capacity}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isFull ? 'bg-[#D97706]' : 'bg-[#087D65]'}`}
                          style={{ width: `${Math.min(100, occupancyPct)}%` }}
                        />
                      </div>
                      {trip.waitlistCount > 0 && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                          {trip.waitlistCount} pessoa(s) na lista de espera
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={unavailable}
                    onClick={() => openBookingModal(trip)}
                    className={`w-full min-h-[44px] rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      unavailable
                        ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                        : isFull
                          ? 'bg-[#D97706] text-white hover:bg-amber-700'
                          : 'bg-[#087D65] text-white hover:bg-[#066552]'
                    }`}
                  >
                    {unavailable ? 'Indisponível' : isFull ? 'Entrar na espera' : 'Reservar vaga'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Booking Modal */}
      <Modal
        open={Boolean(selectedTrip)}
        onClose={() => setSelectedTrip(null)}
        title={selectedTrip?.routeName || 'Reservar vaga'}
        subtitle={
          selectedTrip
            ? `${formatDateShortBelem(selectedTrip.departureIso)} · ${formatTimeBelem(selectedTrip.departureIso)} · ${Math.max(0, selectedTrip.capacity - selectedTrip.reservedSeats)} vaga(s) livre(s)`
            : undefined
        }
      >
        {selectedTrip && (
          <form onSubmit={(e) => void handleConfirmBooking(e)} className="space-y-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white mb-2 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#087D65]" />
                Selecionar passageiros
              </p>
              <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeSelf}
                  onChange={(e) => setIncludeSelf(e.target.checked)}
                  className="w-4 h-4 accent-[#087D65]"
                />
                <span className="text-sm text-slate-900 dark:text-white">
                  {profile?.displayName || firebaseUser?.displayName || 'Titular'} (eu)
                </span>
              </label>

              {dependents.length > 0 ? (
                <div className="mt-2 space-y-2">
                  {dependents.map((dep) => (
                    <label
                      key={dep.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedDeps.includes(dep.id)}
                        onChange={() => toggleDep(dep.id)}
                        className="w-4 h-4 accent-[#087D65]"
                      />
                      <span className="text-sm text-slate-900 dark:text-white">
                        {dep.name} · <span className="text-xs text-slate-500">{dep.relationship}</span>
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                  Precisa reservar para familiares? Cadastre dependentes autorizados em{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTrip(null);
                      setView('perfil');
                    }}
                    className="text-[#087D65] underline"
                  >
                    Perfil
                  </button>
                  .
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Observações / bagagem extra (opcional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={500}
                placeholder="Ex.: embarque na Praça dos Ipês, 1 mala despachável."
                className="w-full p-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#087D65]"
              />
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/70 p-3 rounded-xl">
              Política de cancelamento: até {settings.cancelDeadlineMinutes} minutos antes da saída para liberação imediata da vaga (RN004 / RN006).
            </div>

            <button
              type="submit"
              disabled={submitting || (!includeSelf && selectedDeps.length === 0)}
              className="w-full min-h-[48px] rounded-xl bg-[#087D65] text-white text-sm font-semibold hover:bg-[#066552] disabled:opacity-60 transition-colors"
            >
              {submitting
                ? 'Validando vaga...'
                : selectedTrip.capacity - selectedTrip.reservedSeats <= 0
                  ? 'Confirmar entrada na lista de espera'
                  : 'Confirmar reserva e gerar QR Code'}
            </button>
          </form>
        )}
      </Modal>

      <QRPassModal booking={qrBooking} onClose={() => setQrBooking(null)} />
    </div>
  );
};
