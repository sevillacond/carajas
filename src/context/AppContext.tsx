import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  DEMO_CLASSIFIEDS,
  DEMO_ESSENTIALS,
  DEMO_ESTABLISHMENTS,
  DEMO_EVENTS,
  DEMO_FLIGHTS,
  DEMO_POSTS,
  DEMO_PROVIDERS,
  DEMO_TRIPS,
} from '../data/demoData';
import {
  loadPublicCache,
  loadUserBookingsCache,
  savePublicCache,
  saveUserBookingsCache,
} from '../lib/offlineCache';
import {
  cancelCentralizedBooking,
  createCentralizedBooking,
  fetchUserBookings,
  type CreateBookingInput,
} from '../services/bookingEngine';
import {
  fetchUserDependents,
  fetchUserNotifications,
  fetchUserServiceRequests,
  fetchUserTickets,
  loadAllPublicCatalog,
} from '../services/communityService';
import type {
  AppView,
  Booking,
  Classified,
  CommunityEvent,
  CommunityPost,
  Dependent,
  EssentialService,
  Establishment,
  Flight,
  NotificationItem,
  PlatformSettings,
  Provider,
  ServiceRequest,
  Ticket,
  Trip,
} from '../types/domain';
import { useAuth } from './AuthContext';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

interface AppContextValue {
  view: AppView;
  setView: (v: AppView) => void;
  trips: Trip[];
  flights: Flight[];
  establishments: Establishment[];
  providers: Provider[];
  posts: CommunityPost[];
  classifieds: Classified[];
  events: CommunityEvent[];
  essentials: EssentialService[];
  settings: PlatformSettings;
  bookings: Booking[];
  dependents: Dependent[];
  notifications: NotificationItem[];
  serviceRequests: ServiceRequest[];
  tickets: Ticket[];
  lastUpdatedIso: string;
  hasFirestoreSeed: boolean;
  loadingCatalog: boolean;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  refreshCatalog: () => Promise<void>;
  refreshUserData: () => Promise<void>;
  bookResource: (input: Omit<CreateBookingInput, 'userId' | 'userName' | 'userEmail'>) => Promise<Booking | null>;
  cancelBooking: (booking: Booking, reason?: string) => Promise<boolean>;
  setPosts: React.Dispatch<React.SetStateAction<CommunityPost[]>>;
  setClassifieds: React.Dispatch<React.SetStateAction<Classified[]>>;
  setProviders: React.Dispatch<React.SetStateAction<Provider[]>>;
  setDependents: React.Dispatch<React.SetStateAction<Dependent[]>>;
  setNotifications: React.Dispatch<React.SetStateAction<NotificationItem[]>>;
  setServiceRequests: React.Dispatch<React.SetStateAction<ServiceRequest[]>>;
  setTickets: React.Dispatch<React.SetStateAction<Ticket[]>>;
  setSettings: React.Dispatch<React.SetStateAction<PlatformSettings>>;
  setTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
  requireAuth: (callback?: () => void) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { firebaseUser, profile, authReady } = useAuth();
  const [view, setViewState] = useState<AppView>('inicio');
  const [trips, setTrips] = useState<Trip[]>(() => loadPublicCache<Trip[]>('trips')?.data || DEMO_TRIPS);
  const [flights, setFlights] = useState<Flight[]>(() => loadPublicCache<Flight[]>('flights')?.data || DEMO_FLIGHTS);
  const [establishments, setEstablishments] = useState<Establishment[]>(
    () => loadPublicCache<Establishment[]>('establishments')?.data || DEMO_ESTABLISHMENTS,
  );
  const [providers, setProviders] = useState<Provider[]>(
    () => loadPublicCache<Provider[]>('providers')?.data || DEMO_PROVIDERS,
  );
  const [posts, setPosts] = useState<CommunityPost[]>(
    () => loadPublicCache<CommunityPost[]>('posts')?.data || DEMO_POSTS,
  );
  const [classifieds, setClassifieds] = useState<Classified[]>(
    () => loadPublicCache<Classified[]>('classifieds')?.data || DEMO_CLASSIFIEDS,
  );
  const [events, setEvents] = useState<CommunityEvent[]>(
    () => loadPublicCache<CommunityEvent[]>('events')?.data || DEMO_EVENTS,
  );
  const [essentials, setEssentials] = useState<EssentialService[]>(
    () => loadPublicCache<EssentialService[]>('essentials')?.data || DEMO_ESSENTIALS,
  );
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [hasFirestoreSeed, setHasFirestoreSeed] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [lastUpdatedIso, setLastUpdatedIso] = useState<string>(new Date().toISOString());

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [dependents, setDependents] = useState<Dependent[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);

  const [searchOpen, setSearchOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setView = useCallback((next: AppView) => {
    setViewState(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const refreshCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const cat = await loadAllPublicCatalog();
      setTrips(cat.trips);
      setFlights(cat.flights);
      setEstablishments(cat.establishments);
      setProviders(cat.providers);
      setPosts(cat.posts);
      setClassifieds(cat.classifieds);
      setEvents(cat.events);
      setEssentials(cat.essentials);
      setSettings(cat.settings);
      setHasFirestoreSeed(cat.hasFirestoreSeed);
      const now = new Date().toISOString();
      setLastUpdatedIso(now);

      savePublicCache('trips', cat.trips);
      savePublicCache('flights', cat.flights);
      savePublicCache('establishments', cat.establishments);
      savePublicCache('providers', cat.providers);
      savePublicCache('posts', cat.posts);
      savePublicCache('classifieds', cat.classifieds);
      savePublicCache('events', cat.events);
      savePublicCache('essentials', cat.essentials);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const refreshUserData = useCallback(async () => {
    if (!firebaseUser) {
      setBookings([]);
      setDependents([]);
      setNotifications([]);
      setServiceRequests([]);
      setTickets([]);
      return;
    }

    const cached = loadUserBookingsCache(firebaseUser.uid);
    if (cached?.data && bookings.length === 0) {
      setBookings(cached.data);
    }

    try {
      const [bk, deps, notifs, srvs, tkts] = await Promise.all([
        fetchUserBookings(firebaseUser.uid),
        fetchUserDependents(firebaseUser.uid),
        fetchUserNotifications(firebaseUser.uid),
        fetchUserServiceRequests(firebaseUser.uid),
        fetchUserTickets(firebaseUser.uid),
      ]);
      setBookings(bk);
      setDependents(deps);
      setNotifications(notifs);
      setServiceRequests(srvs);
      setTickets(tkts);
      saveUserBookingsCache(firebaseUser.uid, bk);
    } catch (error) {
      console.error('Falha ao sincronizar dados privados:', error);
    }
  }, [firebaseUser, bookings.length]);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    if (!authReady) return;
    void refreshUserData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, firebaseUser?.uid]);

  const requireAuth = useCallback(
    (callback?: () => void) => {
      if (!firebaseUser) {
        setAuthModalOpen(true);
        pushToast('Entre com sua conta Google para confirmar esta ação.', 'info');
        return false;
      }
      if (callback) callback();
      return true;
    },
    [firebaseUser, pushToast],
  );

  const bookResource: AppContextValue['bookResource'] = async (input) => {
    if (!firebaseUser) {
      setAuthModalOpen(true);
      return null;
    }
    if (!navigator.onLine) {
      pushToast('Você está offline. Novas reservas só são confirmadas com conexão ao servidor.', 'error');
      return null;
    }
    try {
      const res = await createCentralizedBooking(
        {
          ...input,
          userId: firebaseUser.uid,
          userName: profile?.displayName || firebaseUser.displayName || 'Morador',
          userEmail: firebaseUser.email || undefined,
        },
        settings,
        bookings,
      );

      setBookings((prev) => {
        const next = [res.booking, ...prev];
        saveUserBookingsCache(firebaseUser.uid, next);
        return next;
      });

      if (res.tripUpdated) {
        setTrips((prev) =>
          prev.map((t) => (t.id === input.resourceId ? { ...t, ...res.tripUpdated } : t)),
        );
      } else if (input.kind === 'transporte' || input.kind === 'aeroporto') {
        setTrips((prev) =>
          prev.map((t) =>
            t.id === input.resourceId
              ? {
                  ...t,
                  reservedSeats:
                    res.booking.status === 'confirmada'
                      ? Math.min(t.capacity, t.reservedSeats + input.quantity)
                      : t.reservedSeats,
                  waitlistCount:
                    res.booking.status === 'lista_de_espera'
                      ? t.waitlistCount + input.quantity
                      : t.waitlistCount,
                }
              : t,
          ),
        );
      }

      if (res.eventUpdated) {
        setEvents((prev) =>
          prev.map((e) => (e.id === input.resourceId ? { ...e, ...res.eventUpdated } : e)),
        );
      } else if (input.kind === 'evento') {
        setEvents((prev) =>
          prev.map((e) =>
            e.id === input.resourceId
              ? {
                  ...e,
                  registeredCount:
                    res.booking.status === 'confirmada'
                      ? Math.min(e.capacity, e.registeredCount + input.quantity)
                      : e.registeredCount,
                  waitlistCount:
                    res.booking.status === 'lista_de_espera'
                      ? e.waitlistCount + input.quantity
                      : e.waitlistCount,
                }
              : e,
          ),
        );
      }

      pushToast(res.message, 'success');
      void fetchUserNotifications(firebaseUser.uid).then(setNotifications).catch(() => undefined);
      return res.booking;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Não foi possível concluir a reserva.';
      pushToast(msg.startsWith('{') ? 'Sem permissão ou erro de validação ao reservar.' : msg, 'error');
      return null;
    }
  };

  const cancelBooking = async (booking: Booking, reason?: string) => {
    if (!firebaseUser) return false;
    if (!navigator.onLine) {
      pushToast('Conecte-se à internet para cancelar e liberar a vaga.', 'error');
      return false;
    }
    try {
      const res = await cancelCentralizedBooking(
        booking,
        firebaseUser.uid,
        firebaseUser.email || undefined,
        reason,
      );
      setBookings((prev) => {
        const next = prev.map((b) => (b.id === booking.id ? { ...b, status: 'cancelada' as const } : b));
        saveUserBookingsCache(firebaseUser.uid, next);
        return next;
      });
      if (res.tripUpdated) {
        setTrips((prev) =>
          prev.map((t) => (t.id === booking.resourceId ? { ...t, ...res.tripUpdated } : t)),
        );
      } else if (booking.kind === 'transporte' || booking.kind === 'aeroporto') {
        setTrips((prev) =>
          prev.map((t) =>
            t.id === booking.resourceId
              ? {
                  ...t,
                  reservedSeats:
                    booking.status === 'confirmada'
                      ? Math.max(0, t.reservedSeats - booking.quantity)
                      : t.reservedSeats,
                  waitlistCount:
                    booking.status === 'lista_de_espera'
                      ? Math.max(0, t.waitlistCount - booking.quantity)
                      : t.waitlistCount,
                }
              : t,
          ),
        );
      }
      if (res.eventUpdated) {
        setEvents((prev) =>
          prev.map((e) => (e.id === booking.resourceId ? { ...e, ...res.eventUpdated } : e)),
        );
      }
      pushToast('Reserva cancelada e vaga liberada (RN006).', 'success');
      return true;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Erro ao cancelar reserva.';
      pushToast(msg.startsWith('{') ? 'Não foi possível cancelar esta reserva.' : msg, 'error');
      return false;
    }
  };

  return (
    <AppContext.Provider
      value={{
        view,
        setView,
        trips,
        flights,
        establishments,
        providers,
        posts,
        classifieds,
        events,
        essentials,
        settings,
        bookings,
        dependents,
        notifications,
        serviceRequests,
        tickets,
        lastUpdatedIso,
        hasFirestoreSeed,
        loadingCatalog,
        searchOpen,
        setSearchOpen,
        authModalOpen,
        setAuthModalOpen,
        toasts,
        pushToast,
        dismissToast,
        refreshCatalog,
        refreshUserData,
        bookResource,
        cancelBooking,
        setPosts,
        setClassifieds,
        setProviders,
        setDependents,
        setNotifications,
        setServiceRequests,
        setTickets,
        setSettings,
        setTrips,
        requireAuth,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve ser usado dentro de AppProvider');
  return ctx;
}
