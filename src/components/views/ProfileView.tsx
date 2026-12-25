import React, { useState } from 'react';
import { Bell, LogOut, Moon, ShieldCheck, Sun, Trash2, UserPlus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import { formatDateTimeBelem } from '../../lib/timezone';
import {
  addDependent,
  markNotificationRead,
  removeDependent,
} from '../../services/communityService';
import {
  ROLE_LABELS,
  type CommunityLink,
  type NotificationPrefs,
} from '../../types/domain';
import { PWAInstallButton } from '../common/UI';

export const ProfileView: React.FC = () => {
  const {
    dependents,
    setDependents,
    notifications,
    setNotifications,
    setAuthModalOpen,
    setView,
    pushToast,
  } = useApp();
  const { firebaseUser, profile, isAdmin, logout, updateOwnProfile } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [depName, setDepName] = useState('');
  const [depRel, setDepRel] = useState('Filho(a)');
  const [depDoc, setDepDoc] = useState('');
  const [busy, setBusy] = useState(false);

  const handleAddDep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setBusy(true);
    try {
      const created = await addDependent(firebaseUser.uid, depName, depRel, depDoc);
      setDependents((prev) => [...prev, created]);
      setDepName('');
      setDepDoc('');
      pushToast('Dependente autorizado adicionado.', 'success');
    } catch {
      pushToast('Não foi possível adicionar o dependente.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveDep = async (depId: string) => {
    if (!firebaseUser) return;
    try {
      await removeDependent(firebaseUser.uid, depId);
      setDependents((prev) => prev.filter((d) => d.id !== depId));
      pushToast('Dependente removido.', 'info');
    } catch {
      pushToast('Erro ao remover dependente.', 'error');
    }
  };

  const handleReadNotif = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await markNotificationRead(id);
    } catch {
      // ignore
    }
  };

  const togglePref = async (key: keyof NotificationPrefs) => {
    if (!profile) return;
    const current = profile.notificationPrefs || {
      reservas: true,
      transportes: true,
      aeroporto: true,
      servicos: true,
      comunidade: true,
      sistema: true,
    };
    const next = { ...current, [key]: !current[key] };
    await updateOwnProfile({ notificationPrefs: next });
    pushToast('Preferências de notificação atualizadas.', 'success');
  };

  if (!firebaseUser) {
    return (
      <div className="max-w-xl mx-auto space-y-6 mt-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Seu perfil</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Conecte sua conta Google para gerenciar dependentes autorizados, notificações e reservas.
          </p>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="mt-5 min-h-[44px] px-6 rounded-xl bg-[#087D65] text-white text-sm font-semibold hover:bg-[#066552]"
          >
            Entrar com Google
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Preferências do aplicativo</h2>
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm text-slate-700 dark:text-slate-300">Aparência</span>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {isDark ? 'Modo claro' : 'Modo escuro'}
            </button>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm text-slate-700 dark:text-slate-300">Aplicativo instalável</span>
            <PWAInstallButton compact />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          {firebaseUser.photoURL ? (
            <img
              src={firebaseUser.photoURL}
              alt={profile?.displayName || 'Foto do usuário'}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-[#087D65] text-white flex items-center justify-center text-xl font-bold shrink-0">
              {(profile?.displayName || 'M').charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white truncate">
              {profile?.displayName || firebaseUser.displayName}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {firebaseUser.email}
            </p>
            <p className="text-xs text-[#087D65] dark:text-emerald-400 mt-1">
              {(profile?.roles || ['morador']).map((r) => ROLE_LABELS[r] || r).join(' · ')}
              {isAdmin ? ' · Acesso administrativo' : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setView('admin')}
              className="min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-[#1677C8] text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap"
            >
              Painel Admin
            </button>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {isDark ? 'Claro' : 'Escuro'}
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Dependents (RF-01 / RN014) */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#087D65]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Dependentes autorizados
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cadastre familiares para reservar vagas em vans e transfers em uma única solicitação (RN014).
          </p>

          <form onSubmit={(e) => void handleAddDep(e)} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              required
              value={depName}
              onChange={(e) => setDepName(e.target.value)}
              placeholder="Nome completo"
              className="sm:col-span-2 min-h-[42px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              required
              value={depRel}
              onChange={(e) => setDepRel(e.target.value)}
              placeholder="Vínculo"
              className="min-h-[42px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
            <input
              type="text"
              maxLength={4}
              value={depDoc}
              onChange={(e) => setDepDoc(e.target.value)}
              placeholder="4 últ. dígitos doc."
              className="sm:col-span-2 min-h-[42px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white tabular-nums"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] rounded-xl bg-[#087D65] text-white text-xs font-semibold hover:bg-[#066552] disabled:opacity-60"
            >
              Adicionar
            </button>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {dependents.length === 0 && (
              <p className="text-xs text-slate-500 py-3">Nenhum dependente cadastrado.</p>
            )}
            {dependents.map((d) => (
              <div key={d.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{d.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {d.relationship}
                    {d.documentLast4 ? ` · Doc ••${d.documentLast4}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemoveDep(d.id)}
                  aria-label="Remover dependente"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Notifications + Preferences (RF-11) */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#1677C8]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Notificações ({notifications.filter((n) => !n.read).length} não lidas)
            </h2>
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {notifications.length === 0 && (
              <p className="text-xs text-slate-500 py-3">Nenhuma notificação no momento.</p>
            )}
            {notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => void handleReadNotif(n.id)}
                className={`w-full text-left py-3 px-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                  n.read ? 'opacity-65' : ''
                }`}
              >
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {n.read ? 'Lida' : 'Nova'} · {n.category} · {formatDateTimeBelem(n.createdAtIso)}
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                  {n.title}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{n.body}</p>
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
              Preferências de alerta por categoria
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['reservas', 'Reservas'],
                  ['transportes', 'Vans e ônibus'],
                  ['aeroporto', 'Aeroporto'],
                  ['servicos', 'Prestadores'],
                  ['comunidade', 'Mural'],
                  ['sistema', 'Sistema'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={profile?.notificationPrefs?.[key] ?? true}
                    onChange={() => void togglePref(key)}
                    className="w-4 h-4 accent-[#087D65]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Community Link, PWA & LGPD */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#087D65]" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Vínculo comunitário, aplicativo e privacidade (LGPD)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Vínculo declarado
            </label>
            <select
              value={profile?.communityLink || 'morador'}
              onChange={(e) => void updateOwnProfile({ communityLink: e.target.value as CommunityLink })}
              className="w-full min-h-[42px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            >
              <option value="morador">Morador</option>
              <option value="trabalhador">Trabalhador</option>
              <option value="comerciante">Comerciante</option>
              <option value="prestador">Prestador</option>
              <option value="visitante">Visitante</option>
            </select>
          </div>
          <div className="md:col-span-2 flex flex-wrap items-center gap-3">
            <PWAInstallButton compact />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ao sair da conta, todos os dados privados armazenados para leitura offline são limpos automaticamente.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
