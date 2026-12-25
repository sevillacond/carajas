import React from 'react';
import { Bell, CalendarCheck, Compass, Home, Moon, Sun, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../hooks/useTheme';
import type { AppView } from '../../types/domain';

interface NavLinkItem {
  id: AppView;
  label: string;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { view, setView, setAuthModalOpen, notifications } = useApp();
  const { firebaseUser, profile, isAdmin } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Strictly 5 single-line nav links per Top Bar Contract (§2)
  const desktopNav: NavLinkItem[] = [
    { id: 'inicio', label: 'Início' },
    { id: 'explorar', label: 'Explorar' },
    { id: 'reservas', label: 'Reservas' },
    { id: 'avisos', label: 'Avisos' },
    { id: isAdmin ? 'admin' : 'perfil', label: isAdmin ? 'Admin' : 'Perfil' },
  ];

  // Mobile thumb nav matching PRD §4 literally
  const mobileTabs: Array<{ id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'inicio', label: 'Início', icon: Home },
    { id: 'explorar', label: 'Explorar', icon: Compass },
    { id: 'reservas', label: 'Reservas', icon: CalendarCheck },
    { id: 'avisos', label: 'Avisos', icon: Bell },
    { id: 'perfil', label: 'Perfil', icon: User },
  ];

  const isNavActive = (id: AppView) => {
    if (view === id) return true;
    if (
      id === 'explorar' &&
      ['transportes', 'aeroporto', 'gastronomia', 'prestadores', 'classificados', 'eventos', 'essenciais', 'atendimento'].includes(view)
    ) {
      return true;
    }
    return false;
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setView('inicio')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087D65] rounded"
          >
            Conecta Carajás
          </button>

          {/* Zone 2: 5 concise single-line text links */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Navegação principal">
            {desktopNav.map((item) => {
              const active = isNavActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'text-[#087D65] dark:text-emerald-400 border-[#087D65] dark:border-emerald-400'
                      : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            {firebaseUser ? (
              <button
                type="button"
                onClick={() => setView('perfil')}
                className="px-4 py-2 min-h-[38px] rounded-xl bg-slate-900 dark:bg-[#087D65] text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-[#066552] transition-colors whitespace-nowrap shrink-0 max-w-[160px] truncate"
              >
                {(profile?.displayName || firebaseUser.displayName || 'Minha conta').split(' ')[0]}
                {unreadCount > 0 ? ` (${unreadCount})` : ''}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-4 py-2 min-h-[38px] rounded-xl bg-[#087D65] text-white text-xs font-medium hover:bg-[#066552] transition-colors whitespace-nowrap shrink-0"
              >
                Entrar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {children}
      </main>

      {/* Clean Footer — no telemetry engines or decorative status tickers */}
      <footer className="hidden md:block border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Conecta Carajás — Powered by OctoCommunity
            </p>
            <p className="mt-1">
              Sua comunidade. Seus serviços. Tudo conectado. · Fuso America/Belem · pt-BR / BRL
            </p>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setView('essenciais')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Contatos úteis
            </button>
            <button
              type="button"
              onClick={() => setView('atendimento')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Atendimento
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? 'Modo claro' : 'Modo escuro'}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar — PRD §4: Início, Explorar, Reservas, Avisos, Perfil */}
      <nav
        aria-label="Navegação móvel"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 h-15">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = isNavActive(tab.id);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                  active
                    ? 'text-[#087D65] dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium mt-0.5 leading-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
