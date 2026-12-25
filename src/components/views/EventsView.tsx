import React, { useState } from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { ASSETS } from '../../data/demoData';
import { formatDateShortBelem, formatTimeBelem } from '../../lib/timezone';
import type { Booking, CommunityEvent } from '../../types/domain';
import { DemoNotice, ImageWithFallback, QRPassModal } from '../common/UI';

export const EventsView: React.FC = () => {
  const { events, bookResource, requireAuth } = useApp();
  const { firebaseUser, profile } = useAuth();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [qrBooking, setQrBooking] = useState<Booking | null>(null);

  const handleRegister = async (ev: CommunityEvent) => {
    if (!requireAuth() || !firebaseUser) return;
    setBusyId(ev.id);
    const created = await bookResource({
      kind: 'evento',
      resourceId: ev.id,
      resourceTitle: ev.title,
      dateTimeIso: ev.startIso,
      quantity: 1,
      passengers: [profile?.displayName || firebaseUser.displayName || 'Participante'],
      forceWaitlistIfFull: ev.registeredCount >= ev.capacity,
    });
    setBusyId(null);
    if (created && created.status === 'confirmada') {
      setQrBooking(created);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-center">
          <p className="text-xs font-medium text-[#1677C8] dark:text-sky-400">
            Convivência, cultura e esporte
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Eventos e lazer
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Inscreva-se em atividades comunitárias, oficinas e encontros com limite de participantes, lista de espera automática e check-in via QR Code.
          </p>
        </div>
        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 min-h-[200px]">
          <ImageWithFallback
            src={ASSETS.eventSquare}
            alt="Feira cultural comunitária ao ar livre em praça arborizada"
            className="w-full h-full object-cover"
            label="Eventos Carajás"
          />
        </div>
      </div>

      <DemoNotice compact />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {events.map((ev) => {
          const free = Math.max(0, ev.capacity - ev.registeredCount);
          const isFull = free === 0;
          return (
            <article
              key={ev.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {ev.category.charAt(0).toUpperCase() + ev.category.slice(1)} ·{' '}
                  <span className={isFull ? 'text-[#D97706] font-medium' : 'text-[#087D65] dark:text-emerald-400 font-medium'}>
                    {isFull ? 'Lotado' : `${free} vagas`}
                  </span>
                  {ev.isDemo ? ' · Demo' : ''}
                </p>
                <h2 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">
                  {ev.title}
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {ev.description}
                </p>
                <div className="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <p className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {formatDateShortBelem(ev.startIso)} · {formatTimeBelem(ev.startIso)} às {formatTimeBelem(ev.endIso)}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{ev.location}</span>
                  </p>
                  <p>
                    Inscritos: {ev.registeredCount}/{ev.capacity}
                    {ev.waitlistCount > 0 ? ` · ${ev.waitlistCount} em espera` : ''}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={busyId === ev.id}
                onClick={() => void handleRegister(ev)}
                className={`mt-5 w-full min-h-[44px] rounded-xl text-xs font-semibold text-white transition-colors ${
                  isFull
                    ? 'bg-[#D97706] hover:bg-amber-700'
                    : 'bg-[#087D65] hover:bg-[#066552]'
                }`}
              >
                {busyId === ev.id
                  ? 'Registrando...'
                  : isFull
                    ? 'Entrar na lista de espera'
                    : 'Inscrever-se e gerar QR Code'}
              </button>
            </article>
          );
        })}
      </div>

      <QRPassModal booking={qrBooking} onClose={() => setQrBooking(null)} />
    </div>
  );
};
