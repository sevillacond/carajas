import React, { useMemo, useState } from 'react';
import { CalendarCheck, Download, QrCode } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  downloadBookingsIcs,
  formatDateShortBelem,
  formatDateTimeBelem,
  formatTimeBelem,
} from '../../lib/timezone';
import {
  BOOKING_STATUS_LABELS,
  type Booking,
  type BookingKind,
} from '../../types/domain';
import { QRPassModal } from '../common/UI';

const KIND_LABELS: Record<BookingKind, string> = {
  transporte: 'Transporte',
  aeroporto: 'Aeroporto',
  restaurante: 'Restaurante',
  servico: 'Serviço',
  evento: 'Evento',
};

export const AgendaBookingsView: React.FC = () => {
  const { bookings, cancelBooking, setAuthModalOpen, setView } = useApp();
  const { firebaseUser } = useAuth();

  const [kindFilter, setKindFilter] = useState<'todos' | BookingKind>('todos');
  const [rangeFilter, setRangeFilter] = useState<'todos' | 'dia' | 'semana' | 'mes'>('todos');
  const [qrBooking, setQrBooking] = useState<Booking | null>(null);
  const [busyCancel, setBusyCancel] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const now = Date.now();
    return bookings.filter((b) => {
      if (kindFilter !== 'todos' && b.kind !== kindFilter) return false;
      const t = new Date(b.dateTimeIso).getTime();
      if (rangeFilter === 'dia') return Math.abs(t - now) <= 24 * 60 * 60 * 1000;
      if (rangeFilter === 'semana') return Math.abs(t - now) <= 7 * 24 * 60 * 60 * 1000;
      if (rangeFilter === 'mes') return Math.abs(t - now) <= 30 * 24 * 60 * 60 * 1000;
      return true;
    });
  }, [bookings, kindFilter, rangeFilter]);

  const handleCancel = async (b: Booking) => {
    setBusyCancel(b.id);
    await cancelBooking(b);
    setBusyCancel(null);
  };

  if (!firebaseUser) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center max-w-xl mx-auto mt-6">
        <CalendarCheck className="w-10 h-10 text-[#087D65] mx-auto mb-3" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Central de agendamentos
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Entre com sua conta Google para consultar reservas sincronizadas (inclusive offline), gerar QR Codes de embarque e exportar sua agenda em formato <span className="font-mono">.ics</span>.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="mt-6 min-h-[44px] px-6 rounded-xl bg-[#087D65] text-white text-sm font-semibold hover:bg-[#066552] transition-colors"
        >
          Entrar com Google
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#087D65] dark:text-emerald-400">
            Agenda unificada · Fuso America/Belem
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Minhas reservas
          </h1>
        </div>
        <button
          type="button"
          disabled={bookings.length === 0}
          onClick={() => downloadBookingsIcs(bookings)}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          Exportar agenda (.ics)
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl overflow-x-auto no-scrollbar max-w-full">
          {(
            [
              { id: 'todos', label: 'Todos' },
              { id: 'transporte', label: 'Transporte' },
              { id: 'aeroporto', label: 'Aeroporto' },
              { id: 'restaurante', label: 'Restaurantes' },
              { id: 'evento', label: 'Eventos' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setKindFilter(t.id)}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                kindFilter === t.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl self-start">
          {(
            [
              { id: 'todos', label: 'Tudo' },
              { id: 'dia', label: 'Hoje' },
              { id: 'semana', label: 'Semana' },
              { id: 'mes', label: 'Mês' },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRangeFilter(r.id)}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                rangeFilter === r.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <CalendarCheck className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            Nenhuma reserva encontrada neste período.
          </p>
          <button
            type="button"
            onClick={() => setView('transportes')}
            className="mt-4 min-h-[40px] px-4 rounded-xl bg-[#087D65] text-white text-xs font-medium hover:bg-[#066552]"
          >
            Consultar vans e horários
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => {
            const isTerminal = ['cancelada', 'expirada', 'concluida'].includes(b.status);
            return (
              <article
                key={b.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {KIND_LABELS[b.kind]} ·{' '}
                    <span
                      className={
                        b.status === 'confirmada'
                          ? 'text-[#087D65] dark:text-emerald-400 font-semibold'
                          : b.status === 'lista_de_espera'
                            ? 'text-[#D97706] font-semibold'
                            : 'text-slate-500'
                      }
                    >
                      {BOOKING_STATUS_LABELS[b.status]}
                    </span>{' '}
                    · Código <span className="font-mono">{b.qrCodeValue}</span>
                  </p>
                  <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-white truncate">
                    {b.resourceTitle}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    {formatDateShortBelem(b.dateTimeIso)} às {formatTimeBelem(b.dateTimeIso)} · {b.quantity}{' '}
                    {b.quantity === 1 ? 'vaga/pessoa' : 'vagas/pessoas'} · Atualizado em{' '}
                    {formatDateTimeBelem(b.updatedAtIso)}
                  </p>
                  {b.passengers.length > 0 && (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {b.passengers.join(', ')}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!isTerminal && (
                    <button
                      type="button"
                      onClick={() => setQrBooking(b)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-slate-900 dark:bg-[#087D65] text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-[#066552] whitespace-nowrap"
                    >
                      <QrCode className="w-4 h-4" />
                      QR Code
                    </button>
                  )}
                  {!isTerminal && (
                    <button
                      type="button"
                      disabled={busyCancel === b.id}
                      onClick={() => void handleCancel(b)}
                      className="min-h-[40px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50 whitespace-nowrap"
                    >
                      {busyCancel === b.id ? 'Cancelando...' : 'Cancelar'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <QRPassModal booking={qrBooking} onClose={() => setQrBooking(null)} />
    </div>
  );
};
