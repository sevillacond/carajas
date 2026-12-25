import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bus,
  Calendar,
  Download,
  Info,
  MapPin,
  Plane,
  Search,
  Share2,
  ShieldCheck,
  Store,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { formatDateTimeBelem } from '../../lib/timezone';
import type { Booking } from '../../types/domain';

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950 p-6">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center">
            <AlertTriangle className="w-8 h-8 text-[#D97706] mx-auto mb-3" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Algo saiu do esperado
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
              Recarregue a página para restaurar sua sessão. Nenhuma reserva foi duplicada.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-5 py-2.5 rounded-xl bg-[#087D65] text-white text-sm font-medium hover:bg-[#066552] transition-colors"
            >
              Recarregar aplicativo
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const ImageWithFallback: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  label?: string;
}> = ({ src, alt, className = '', label }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#087D65]/15 via-slate-100 to-[#1677C8]/15 dark:from-[#087D65]/25 dark:via-slate-800 dark:to-[#1677C8]/20 text-slate-600 dark:text-slate-300 p-4 ${className}`}
      >
        <MapPin className="w-6 h-6 text-[#087D65] mb-1.5 opacity-80" />
        {label && <span className="text-xs font-medium text-center">{label}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h3>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const QRPassModal: React.FC<{ booking: Booking | null; onClose: () => void }> = ({
  booking,
  onClose,
}) => {
  if (!booking) return null;
  return (
    <Modal
      open={Boolean(booking)}
      onClose={onClose}
      title="Comprovante de Embarque / Acesso"
      subtitle="Apresente este código QR no embarque ou na entrada do evento."
    >
      <div className="flex flex-col items-center text-center py-2">
        <div className="bg-white p-4 rounded-2xl border border-slate-200">
          <QRCodeSVG value={booking.qrCodeValue} size={184} level="M" />
        </div>
        <p className="mt-4 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
          {booking.qrCodeValue}
        </p>
        <p className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
          {booking.resourceTitle}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {formatDateTimeBelem(booking.dateTimeIso)} · {booking.quantity}{' '}
          {booking.quantity === 1 ? 'vaga' : 'vagas'}
        </p>
        {booking.passengers.length > 0 && (
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
            Passageiros: {booking.passengers.join(', ')}
          </p>
        )}
        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 max-w-sm">
          Aviso de segurança: esta reserva não substitui autorização ou credencial de entrada em áreas industriais controladas.
        </p>
      </div>
    </Modal>
  );
};

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#087D65] text-white font-medium hover:bg-[#066552] transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-3.5 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4" />
        Instalar aplicativo
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 min-h-[40px]"
        >
          <Share2 className="w-4 h-4" />
          Instalar no iPhone
        </button>
        <Modal
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Instalar no iPhone ou iPad"
          subtitle="Adicione o Conecta Carajás à tela inicial para acesso rápido."
        >
          <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-300 list-decimal list-inside">
            <li>Toque no ícone <strong>Compartilhar</strong> na barra do Safari.</li>
            <li>Role as opções e toque em <strong>Adicionar à Tela de Início</strong>.</li>
            <li>Confirme em <strong>Adicionar</strong> no canto superior direito.</li>
          </ol>
        </Modal>
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div className="fixed bottom-20 lg:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#D97706] px-3.5 py-2 text-xs font-medium text-white shadow-lg">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Modo offline — exibindo dados salvos localmente</span>
    </div>
  );
};

export const DemoNotice: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div
    className={`flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 bg-slate-200/60 dark:bg-slate-800/70 rounded-xl ${
      compact ? 'px-3 py-2' : 'px-4 py-3'
    }`}
  >
    <Info className="w-4 h-4 text-[#1677C8] shrink-0 mt-0.5" />
    <p>
      Ambiente piloto independente (sem vínculo institucional presumido). Horários, voos, restaurantes e contatos demonstrativos estão identificados e aguardam validação local.
    </p>
  </div>
);

export const AuthModal: React.FC = () => {
  const { authModalOpen, setAuthModalOpen, pushToast } = useApp();
  const { signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);

  const handleLogin = async () => {
    setBusy(true);
    try {
      await signInWithGoogle();
      setAuthModalOpen(false);
      pushToast('Sessão iniciada com sucesso.', 'success');
    } catch (error) {
      pushToast(
        error instanceof Error && error.message.includes('closed-by-user')
          ? 'Login cancelado.'
          : 'Não foi possível autenticar com o Google agora.',
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={authModalOpen}
      onClose={() => setAuthModalOpen(false)}
      title="Entrar no Conecta Carajás"
      subtitle="Autentique-se para reservar vagas, solicitar orçamentos, publicar avisos e acessar sua agenda offline."
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/70 p-3 rounded-xl">
          <ShieldCheck className="w-4 h-4 text-[#087D65] shrink-0 mt-0.5" />
          <p>
            Seus dados pessoais são protegidos conforme a LGPD. Ao sair da conta, os dados privados em cache local são removidos automaticamente.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleLogin()}
          className="w-full min-h-[48px] flex items-center justify-center gap-3 rounded-xl bg-[#087D65] text-white font-semibold text-sm hover:bg-[#066552] disabled:opacity-60 transition-colors"
        >
          {busy ? 'Conectando...' : 'Continuar com Google'}
        </button>
        <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
          Ao continuar, você concorda com os Termos de Uso e Política de Privacidade comunitários.
        </p>
      </div>
    </Modal>
  );
};

export const GlobalSearchModal: React.FC = () => {
  const {
    searchOpen,
    setSearchOpen,
    trips,
    flights,
    establishments,
    providers,
    events,
    posts,
    essentials,
    setView,
  } = useApp();
  const [term, setTerm] = useState('');

  const results = useMemo(() => {
    const q = term.trim().toLowerCase();
    if (!q) return [];
    const hits: Array<{ title: string; subtitle: string; group: string; icon: React.ReactNode; action: () => void }> = [];

    for (const t of trips) {
      if (`${t.routeName} ${t.origin} ${t.destination}`.toLowerCase().includes(q)) {
        hits.push({
          title: t.routeName,
          subtitle: `${t.origin} → ${t.destination}`,
          group: 'Transporte',
          icon: <Bus className="w-4 h-4 text-[#087D65]" />,
          action: () => setView(t.type === 'aeroporto' ? 'aeroporto' : 'transportes'),
        });
      }
    }
    for (const f of flights) {
      if (`${f.code} ${f.city} ${f.airline}`.toLowerCase().includes(q)) {
        hits.push({
          title: `${f.code} · ${f.city}`,
          subtitle: f.direction === 'partida' ? 'Partida' : 'Chegada',
          group: 'Aeroporto',
          icon: <Plane className="w-4 h-4 text-[#1677C8]" />,
          action: () => setView('aeroporto'),
        });
      }
    }
    for (const e of establishments) {
      if (`${e.name} ${e.category} ${e.description}`.toLowerCase().includes(q)) {
        hits.push({
          title: e.name,
          subtitle: `${e.category} · ${e.location}`,
          group: 'Gastronomia',
          icon: <Store className="w-4 h-4 text-[#D97706]" />,
          action: () => setView('gastronomia'),
        });
      }
    }
    for (const p of providers) {
      if (`${p.name} ${p.category} ${p.specialty}`.toLowerCase().includes(q)) {
        hits.push({
          title: p.name,
          subtitle: `${p.category} · ${p.specialty}`,
          group: 'Prestadores',
          icon: <Wrench className="w-4 h-4 text-[#087D65]" />,
          action: () => setView('prestadores'),
        });
      }
    }
    for (const ev of events) {
      if (`${ev.title} ${ev.location}`.toLowerCase().includes(q)) {
        hits.push({
          title: ev.title,
          subtitle: ev.location,
          group: 'Eventos',
          icon: <Calendar className="w-4 h-4 text-[#1677C8]" />,
          action: () => setView('eventos'),
        });
      }
    }
    for (const post of posts) {
      if (`${post.title} ${post.body}`.toLowerCase().includes(q)) {
        hits.push({
          title: post.title,
          subtitle: post.authorName,
          group: 'Mural',
          icon: <Info className="w-4 h-4 text-slate-500" />,
          action: () => setView('avisos'),
        });
      }
    }
    for (const es of essentials) {
      if (`${es.name} ${es.category} ${es.phone}`.toLowerCase().includes(q)) {
        hits.push({
          title: es.name,
          subtitle: es.phone,
          group: 'Essenciais',
          icon: <MapPin className="w-4 h-4 text-[#D97706]" />,
          action: () => setView('essenciais'),
        });
      }
    }
    return hits.slice(0, 14);
  }, [term, trips, flights, establishments, providers, events, posts, essentials, setView]);

  return (
    <Modal
      open={searchOpen}
      onClose={() => setSearchOpen(false)}
      title="Busca global"
      subtitle="Pesquise vans, voos, restaurantes, prestadores, eventos, avisos ou contatos úteis."
    >
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          autoFocus
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Ex.: aeroporto, elétrica, tacacá, SAMU..."
          className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#087D65]"
        />
      </div>
      <div className="mt-4 max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
        {!term.trim() && (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
            Digite uma palavra-chave para pesquisar em todos os módulos.
          </p>
        )}
        {term.trim() && results.length === 0 && (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
            Nenhum resultado encontrado para "{term}".
          </p>
        )}
        {results.map((hit, idx) => (
          <button
            key={`${hit.group}_${idx}`}
            type="button"
            onClick={() => {
              hit.action();
              setSearchOpen(false);
              setTerm('');
            }}
            className="w-full flex items-center gap-3 py-3 px-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 rounded-lg transition-colors"
          >
            <div className="shrink-0">{hit.icon}</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                {hit.title}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {hit.group} · {hit.subtitle}
              </p>
            </div>
          </button>
        ))}
      </div>
    </Modal>
  );
};

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] sm:w-auto">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`flex items-start justify-between gap-3 rounded-xl px-4 py-3 text-sm shadow-lg border ${
            t.tone === 'success'
              ? 'bg-[#087D65] text-white border-[#066552]'
              : t.tone === 'error'
                ? 'bg-red-700 text-white border-red-800'
                : 'bg-[#0F172A] text-white border-slate-700'
          }`}
        >
          <span>{t.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Fechar aviso"
            className="opacity-80 hover:opacity-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
