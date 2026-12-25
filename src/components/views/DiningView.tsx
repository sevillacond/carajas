import React, { useState } from 'react';
import { Clock, MapPin, MessageCircle, UtensilsCrossed } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { ASSETS } from '../../data/demoData';
import { formatCurrencyBrl, getEstablishmentOpenStatus } from '../../lib/timezone';
import type { Establishment } from '../../types/domain';
import { DemoNotice, ImageWithFallback, Modal } from '../common/UI';

export const DiningView: React.FC = () => {
  const { establishments, bookResource, requireAuth } = useApp();
  const { firebaseUser, profile } = useAuth();

  const [categoryFilter, setCategoryFilter] = useState<'todos' | Establishment['category']>('todos');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [menuEst, setMenuEst] = useState<Establishment | null>(null);
  const [reserveEst, setReserveEst] = useState<Establishment | null>(null);
  const [dateVal, setDateVal] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeVal, setTimeVal] = useState('19:30');
  const [guests, setGuests] = useState(2);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filtered = establishments.filter((est) => {
    if (categoryFilter !== 'todos' && est.category !== categoryFilter) return false;
    if (onlyOpen && !getEstablishmentOpenStatus(est).isOpen) return false;
    return true;
  });

  const handleReserve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reserveEst || !firebaseUser) return;
    const iso = new Date(`${dateVal}T${timeVal}:00-03:00`).toISOString();
    setSubmitting(true);
    const created = await bookResource({
      kind: 'restaurante',
      resourceId: reserveEst.id,
      resourceTitle: `Mesa em ${reserveEst.name}`,
      dateTimeIso: iso,
      quantity: guests,
      passengers: [`${profile?.displayName || firebaseUser.displayName || 'Titular'} (+${Math.max(0, guests - 1)})`],
      notes,
    });
    setSubmitting(false);
    if (created) {
      setReserveEst(null);
      setNotes('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#D97706]">
              Gastronomia local · Fuso America/Belem
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Bares, restaurantes e cafés
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Status de aberto ou fechado calculado automaticamente considerando intervalos e exceções de feriados (RN007). Consulte cardápios digitais, reserve mesas ou fale direto pelo WhatsApp autorizado.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto max-w-full no-scrollbar">
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'restaurante', label: 'Restaurantes' },
                  { id: 'bar', label: 'Bares' },
                  { id: 'cafe', label: 'Cafés' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                    categoryFilter === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer min-h-[40px] px-2">
              <input
                type="checkbox"
                checked={onlyOpen}
                onChange={(e) => setOnlyOpen(e.target.checked)}
                className="w-4 h-4 accent-[#087D65]"
              />
              Somente abertos agora
            </label>
          </div>
        </div>
        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 min-h-[200px]">
          <ImageWithFallback
            src={ASSETS.diningBistro}
            alt="Interior aconchegante de restaurante amazônico contemporâneo"
            className="w-full h-full object-cover"
            label="Gastronomia Carajás"
          />
        </div>
      </div>

      <DemoNotice compact />

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <UtensilsCrossed className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            Nenhum estabelecimento aberto para este filtro no momento.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((est) => {
            const status = getEstablishmentOpenStatus(est);
            return (
              <article
                key={est.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="h-44 overflow-hidden">
                  <ImageWithFallback
                    src={est.imageUrl}
                    alt={est.name}
                    className="w-full h-full object-cover"
                    label={est.name}
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {est.category.charAt(0).toUpperCase() + est.category.slice(1)} ·{' '}
                      <span
                        className={
                          status.isOpen
                            ? 'text-[#087D65] dark:text-emerald-400 font-semibold'
                            : 'text-[#D97706] font-semibold'
                        }
                      >
                        {status.label}
                      </span>
                      {est.isDemo ? ' · Demo' : ''}
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                      {est.name}
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {est.description}
                    </p>

                    <div className="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <p className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {status.nextChange}
                          {status.exceptionLabel ? ` (${status.exceptionLabel})` : ''}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{est.location}</span>
                      </p>
                      <p>
                        {est.delivery ? 'Delivery' : 'No local'} · {est.pickup ? 'Retirada' : 'Sem retirada'} · {est.paymentMethods.join(', ')}
                      </p>
                    </div>

                    {est.promotion && (
                      <p className="mt-3 text-xs text-[#087D65] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 rounded-xl">
                        {est.promotion}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setMenuEst(est)}
                      className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      Ver cardápio
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!requireAuth()) return;
                        setReserveEst(est);
                      }}
                      className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#087D65] text-white text-xs font-medium hover:bg-[#066552] transition-colors whitespace-nowrap"
                    >
                      Reservar mesa
                    </button>
                    {est.whatsapp && (
                      <a
                        href={`https://wa.me/${est.whatsapp}?text=${encodeURIComponent(`Olá! Vi ${est.name} no Conecta Carajás.`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Falar pelo WhatsApp"
                        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 text-[#087D65] dark:text-emerald-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Digital Menu Modal */}
      <Modal
        open={Boolean(menuEst)}
        onClose={() => setMenuEst(null)}
        title={menuEst?.name || 'Cardápio'}
        subtitle={menuEst ? `Fonte: ${menuEst.sourceLabel}` : undefined}
      >
        {menuEst && (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {menuEst.menu.map((item, idx) => (
              <div key={`${item.name}_${idx}`} className="py-3.5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.category}</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.name}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{item.description}</p>
                </div>
                <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums shrink-0">
                  {formatCurrencyBrl(item.priceBrl)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Table Reservation Modal */}
      <Modal
        open={Boolean(reserveEst)}
        onClose={() => setReserveEst(null)}
        title={`Reservar mesa — ${reserveEst?.name || ''}`}
        subtitle={reserveEst ? `Capacidade total: ${reserveEst.tableCapacity} lugares` : undefined}
      >
        {reserveEst && (
          <form onSubmit={(e) => void handleReserve(e)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Data
                </label>
                <input
                  type="date"
                  required
                  value={dateVal}
                  onChange={(e) => setDateVal(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Horário (Belém)
                </label>
                <input
                  type="time"
                  required
                  value={timeVal}
                  onChange={(e) => setTimeVal(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Quantidade de pessoas
              </label>
              <input
                type="number"
                min={1}
                max={20}
                required
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Observações (opcional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={500}
                placeholder="Ex.: preferência por área externa ou cadeira infantil."
                className="w-full p-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-xl bg-[#087D65] text-white text-sm font-semibold hover:bg-[#066552] disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Enviando...' : 'Confirmar reserva de mesa'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
};
