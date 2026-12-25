import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Database,
  Download,
  Lock,
  Pin,
  RefreshCw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { downloadCsvFile, formatDateTimeBelem } from '../../lib/timezone';
import {
  fetchAllBookingsAdmin,
  updateBookingStatusAdmin,
} from '../../services/bookingEngine';
import {
  fetchAllTicketsAdmin,
  fetchAllUsersAdmin,
  fetchAuditLogsAdmin,
  hidePostAdmin,
  respondTicketAdmin,
  savePlatformSettingsAdmin,
  seedDemoDataToFirestore,
  togglePostPinAdmin,
  updateTripDelayAdmin,
  updateUserRoleStatusAdmin,
  verifyProviderAdmin,
} from '../../services/communityService';
import {
  BOOKING_STATUS_LABELS,
  ROLE_LABELS,
  type AuditLog,
  type Booking,
  type BookingStatus,
  type PlatformSettings,
  type Ticket,
  type Trip,
  type UserProfile,
  type UserRole,
} from '../../types/domain';

type AdminTab = 'resumo' | 'operacoes' | 'usuarios' | 'moderacao' | 'config';

export const AdminView: React.FC = () => {
  const {
    trips,
    setTrips,
    providers,
    setProviders,
    posts,
    setPosts,
    settings,
    setSettings,
    hasFirestoreSeed,
    refreshCatalog,
    pushToast,
  } = useApp();
  const { firebaseUser, isAdmin } = useAuth();

  const [tab, setTab] = useState<AdminTab>('resumo');
  const [adminBookings, setAdminBookings] = useState<Booking[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [adminTickets, setAdminTickets] = useState<Ticket[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [draftSettings, setDraftSettings] = useState<PlatformSettings>(settings);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [delayMap, setDelayMap] = useState<Record<string, string>>({});

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const loadAdminData = async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [bks, usrs, tkts, logs] = await Promise.all([
        fetchAllBookingsAdmin(),
        fetchAllUsersAdmin(),
        fetchAllTicketsAdmin(),
        fetchAuditLogsAdmin(),
      ]);
      setAdminBookings(bks);
      setAdminUsers(usrs);
      setAdminTickets(tkts);
      setAuditLogs(logs);
    } catch {
      pushToast('Alguns dados administrativos não puderam ser carregados.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadAdminData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center mt-8">
        <Lock className="w-8 h-8 text-[#D97706] mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Acesso restrito</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          O painel administrativo exige perfil autorizado e verificado no servidor.
        </p>
      </div>
    );
  }

  const occupancyData = trips.map((t) => ({
    name: t.routeName.length > 22 ? `${t.routeName.slice(0, 22)}…` : t.routeName,
    Reservadas: t.reservedSeats,
    Livres: Math.max(0, t.capacity - t.reservedSeats),
  }));

  const handleSeed = async () => {
    if (!firebaseUser) return;
    setSeeding(true);
    try {
      await seedDemoDataToFirestore(firebaseUser.uid, firebaseUser.email || undefined);
      await refreshCatalog();
      await loadAdminData();
      pushToast('Catálogo demonstrativo gravado no Firestore com sucesso.', 'success');
    } catch {
      pushToast('Erro ao gravar dados de demonstração.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleExportPassengers = () => {
    downloadCsvFile(
      'passageiros-conecta-carajas.csv',
      ['Codigo QR', 'Tipo', 'Rota/Recurso', 'Usuario', 'Passageiros', 'Qtd', 'Status', 'Data/Hora'],
      adminBookings.map((b) => [
        b.qrCodeValue,
        b.kind,
        b.resourceTitle,
        b.userName,
        b.passengers.join(' | '),
        b.quantity,
        BOOKING_STATUS_LABELS[b.status],
        formatDateTimeBelem(b.dateTimeIso),
      ]),
    );
    pushToast('Exportação CSV gerada.', 'success');
  };

  const handleBookingStatus = async (b: Booking, next: BookingStatus) => {
    if (!firebaseUser) return;
    await updateBookingStatusAdmin(b, next, firebaseUser.uid, firebaseUser.email || undefined);
    setAdminBookings((prev) => prev.map((x) => (x.id === b.id ? { ...x, status: next } : x)));
    pushToast(`Status atualizado para ${BOOKING_STATUS_LABELS[next]}.`, 'success');
  };

  const handleDelayTrip = async (trip: Trip, status: Trip['status']) => {
    const note = delayMap[trip.id] ?? trip.delayNote ?? '';
    try {
      await updateTripDelayAdmin(trip.id, status, note);
      setTrips((prev) => prev.map((t) => (t.id === trip.id ? { ...t, status, delayNote: note } : t)));
      pushToast('Status operacional da viagem atualizado.', 'success');
    } catch {
      pushToast('Salve primeiro o catálogo demonstrativo no banco para editar viagens.', 'info');
    }
  };

  const handleVerifyProvider = async (id: string, verified: boolean) => {
    try {
      await verifyProviderAdmin(id, verified);
      setProviders((prev) => prev.map((p) => (p.id === id ? { ...p, verified } : p)));
      pushToast(verified ? 'Prestador verificado.' : 'Verificação removida.', 'success');
    } catch {
      pushToast('Não foi possível atualizar o prestador.', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    await savePlatformSettingsAdmin(draftSettings, firebaseUser.uid, firebaseUser.email || undefined);
    setSettings(draftSettings);
    pushToast('Parâmetros operacionais e feature flags salvos.', 'success');
  };

  const handleTicketReply = async (ticket: Ticket, status: Ticket['status']) => {
    const text = replyMap[ticket.id] || ticket.response || 'Em acompanhamento pela gestão local.';
    await respondTicketAdmin(ticket.id, status, text);
    setAdminTickets((prev) => prev.map((t) => (t.id === ticket.id ? { ...t, status, response: text } : t)));
    pushToast(`Protocolo ${ticket.protocol} atualizado.`, 'success');
  };

  const handleRoleChange = async (user: UserProfile, role: UserRole) => {
    const has = user.roles.includes(role);
    const nextRoles = has ? user.roles.filter((r) => r !== role) : [...user.roles, role];
    if (nextRoles.length === 0) nextRoles.push('morador');
    await updateUserRoleStatusAdmin(user.uid, nextRoles, user.status);
    setAdminUsers((prev) => prev.map((u) => (u.uid === user.uid ? { ...u, roles: nextRoles } : u)));
    pushToast(`Papéis atualizados para ${user.displayName}.`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1677C8] dark:text-sky-400">
            Administração comunitária
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Painel de gestão
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAdminData()}
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeed()}
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl bg-[#087D65] text-white text-xs font-semibold hover:bg-[#066552] disabled:opacity-60 whitespace-nowrap"
          >
            <Database className="w-4 h-4" />
            {seeding
              ? 'Carregando...'
              : hasFirestoreSeed
                ? 'Ressincronizar demo'
                : 'Gravar catálogo demo no banco'}
          </button>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="inline-flex items-center p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl overflow-x-auto no-scrollbar max-w-full">
        {(
          [
            { id: 'resumo', label: 'Visão geral' },
            { id: 'operacoes', label: 'Transporte e embarques' },
            { id: 'usuarios', label: 'Usuários e papéis' },
            { id: 'moderacao', label: 'Moderação e chamados' },
            { id: 'config', label: 'Motor e auditoria' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-1.5 min-h-[36px] text-xs font-medium rounded-lg whitespace-nowrap shrink-0 ${
              tab === t.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'resumo' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Usuários cadastrados</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {adminUsers.length}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Reservas registradas</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {adminBookings.length}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Prestadores ativos</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {providers.length}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Protocolos abertos</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {adminTickets.filter((t) => t.status === 'aberto' || t.status === 'em_analise').length}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              Ocupação por viagem (vagas reservadas vs. livres)
            </h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={occupancyData} margin={{ top: 8, right: 16, left: 0, bottom: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar dataKey="Reservadas" stackId="a" fill="#087D65" radius={[0, 0, 4, 4]} />
                  <Bar dataKey="Livres" stackId="a" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {tab === 'operacoes' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Lista de passageiros e reservas ({adminBookings.length})
              </h2>
              <button
                type="button"
                disabled={adminBookings.length === 0}
                onClick={handleExportPassengers}
                className="inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                Exportar CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Código</th>
                    <th className="py-2 pr-3 font-medium">Passageiro / Titular</th>
                    <th className="py-2 pr-3 font-medium">Recurso</th>
                    <th className="py-2 pr-3 font-medium">Qtd</th>
                    <th className="py-2 pr-3 font-medium">Status</th>
                    <th className="py-2 font-medium">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {adminBookings.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-500">
                        Nenhuma reserva registrada ainda.
                      </td>
                    </tr>
                  )}
                  {adminBookings.map((b) => (
                    <tr key={b.id}>
                      <td className="py-3 pr-3 font-mono tabular-nums">{b.qrCodeValue}</td>
                      <td className="py-3 pr-3">{b.userName}</td>
                      <td className="py-3 pr-3 max-w-[200px] truncate">{b.resourceTitle}</td>
                      <td className="py-3 pr-3 font-mono tabular-nums">{b.quantity}</td>
                      <td className="py-3 pr-3">{BOOKING_STATUS_LABELS[b.status]}</td>
                      <td className="py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleBookingStatus(b, 'embarcada')}
                            className="px-2 py-1 rounded-lg bg-[#087D65] text-white text-[11px] hover:bg-[#066552]"
                          >
                            Embarcar
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleBookingStatus(b, 'nao_compareceu')}
                            className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px]"
                          >
                            No-show
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Avisos de atraso e bloqueio de viagens
            </h2>
            {trips.map((trip) => (
              <div key={trip.id} className="flex flex-col lg:flex-row lg:items-center gap-3 pb-3 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                <div className="lg:w-1/3">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{trip.routeName}</p>
                  <p className="text-xs text-slate-500">Status atual: {trip.status}</p>
                </div>
                <input
                  type="text"
                  value={delayMap[trip.id] ?? trip.delayNote ?? ''}
                  onChange={(e) => setDelayMap((prev) => ({ ...prev, [trip.id]: e.target.value }))}
                  placeholder="Nota operacional ou aviso de atraso..."
                  className="flex-1 min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleDelayTrip(trip, 'atrasada')}
                    className="px-3 py-2 rounded-xl bg-[#D97706] text-white text-xs font-medium"
                  >
                    Sinalizar atraso
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelayTrip(trip, 'programada')}
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs"
                  >
                    Normalizar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'usuarios' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Usuários e papéis RBAC ({adminUsers.length})
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {adminUsers.map((u) => (
              <div key={u.uid} className="py-4 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{u.displayName}</p>
                    <p className="text-xs text-slate-500">
                      {u.email} · Vínculo: {u.communityLink} · Status: {u.status}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['morador', 'gestor_transporte', 'motorista', 'comerciante', 'moderador', 'admin'] as UserRole[]).map((r) => {
                    const active = u.roles.includes(r);
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => void handleRoleChange(u, r)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                          active
                            ? 'bg-[#087D65] text-white border-[#087D65]'
                            : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {ROLE_LABELS[r]}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'moderacao' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Verificação de prestadores
            </h2>
            {providers.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                    {p.name}
                    {p.verified && <BadgeCheck className="w-4 h-4 text-[#087D65]" />}
                  </p>
                  <p className="text-xs text-slate-500">{p.category} · {p.verified ? 'Verificado' : 'Pendente'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleVerifyProvider(p.id, !p.verified)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium"
                >
                  {p.verified ? 'Remover selo' : 'Verificar'}
                </button>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Moderação do mural
            </h2>
            {posts.map((post) => (
              <div key={post.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{post.title}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {post.authorName} · Denúncias: {post.reportsCount} · Status: {post.status}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      await togglePostPinAdmin(post.id, !post.pinned);
                      setPosts((prev) => prev.map((x) => (x.id === post.id ? { ...x, pinned: !post.pinned } : x)));
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs"
                  >
                    <Pin className="w-3.5 h-3.5" />
                    {post.pinned ? 'Desafixar' : 'Fixar'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = post.status === 'ativo' ? 'oculto' : 'ativo';
                      await hidePostAdmin(post.id, next);
                      setPosts((prev) => prev.map((x) => (x.id === post.id ? { ...x, status: next } : x)));
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs"
                  >
                    {post.status === 'ativo' ? 'Ocultar' : 'Reativar'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Atendimentos e protocolos ({adminTickets.length})
            </h2>
            {adminTickets.map((t) => (
              <div key={t.id} className="space-y-2 pb-4 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                <p className="text-xs text-slate-500 tabular-nums">
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">{t.protocol}</span> · {t.userName} · {t.status}
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.subject}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300">{t.message}</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={replyMap[t.id] ?? t.response ?? ''}
                    onChange={(e) => setReplyMap((prev) => ({ ...prev, [t.id]: e.target.value }))}
                    placeholder="Escreva a resposta oficial..."
                    className="flex-1 min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void handleTicketReply(t, 'resolvido')}
                    className="px-3 py-2 rounded-xl bg-[#087D65] text-white text-xs font-medium shrink-0"
                  >
                    Marcar resolvido
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'config' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => void handleSaveSettings(e)}
            className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 self-start"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Regras do motor e feature flags
            </h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label>
                Antecedência mín. (min)
                <input
                  type="number"
                  min={0}
                  value={draftSettings.minBookingLeadMinutes}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, minBookingLeadMinutes: Number(e.target.value) })
                  }
                  className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </label>
              <label>
                Prazo cancelamento (min)
                <input
                  type="number"
                  min={0}
                  value={draftSettings.cancelDeadlineMinutes}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, cancelDeadlineMinutes: Number(e.target.value) })
                  }
                  className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </label>
              <label>
                Antecedência voo (min)
                <input
                  type="number"
                  min={15}
                  value={draftSettings.airportLeadMinutes}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, airportLeadMinutes: Number(e.target.value) })
                  }
                  className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </label>
              <label>
                Deslocamento CKS (min)
                <input
                  type="number"
                  min={10}
                  value={draftSettings.airportTravelMinutes}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, airportTravelMinutes: Number(e.target.value) })
                  }
                  className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </label>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              {(
                [
                  ['airportTransfers', 'Transfers aeroporto'],
                  ['tableReservations', 'Reserva de mesas'],
                  ['classifieds', 'Classificados'],
                  ['events', 'Eventos'],
                  ['carpooling', 'Caronas voluntárias'],
                  ['waitlistAutoOffer', 'Lista de espera automática'],
                ] as const
              ).map(([flag, label]) => (
                <label key={flag} className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={draftSettings.featureFlags[flag]}
                    onChange={() =>
                      setDraftSettings({
                        ...draftSettings,
                        featureFlags: {
                          ...draftSettings.featureFlags,
                          [flag]: !draftSettings.featureFlags[flag],
                        },
                      })
                    }
                    className="w-4 h-4 accent-[#087D65]"
                  />
                </label>
              ))}
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-[#087D65] text-white text-xs font-semibold hover:bg-[#066552]"
            >
              Salvar configurações
            </button>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
              Logs de auditoria (RN009 — imutáveis)
            </h2>
            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {auditLogs.length === 0 && (
                <p className="py-4 text-slate-500">Nenhum evento de auditoria registrado ainda.</p>
              )}
              {auditLogs.map((log) => (
                <div key={log.id} className="py-3">
                  <p className="font-mono text-slate-900 dark:text-white font-semibold tabular-nums">
                    {log.action} · {formatDateTimeBelem(log.createdAtIso)}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                    {log.actorEmail || log.actorId} · {log.targetPath}
                  </p>
                  {log.details && <p className="text-slate-600 dark:text-slate-300 mt-0.5">{log.details}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
