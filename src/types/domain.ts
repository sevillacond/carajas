export type UserRole =
  | 'superadmin'
  | 'admin'
  | 'moderador'
  | 'morador'
  | 'trabalhador'
  | 'visitante'
  | 'gestor_transporte'
  | 'motorista'
  | 'comerciante'
  | 'prestador'
  | 'operador';

export type CommunityLink = 'morador' | 'trabalhador' | 'visitante' | 'comerciante' | 'prestador';

export type UserStatus = 'ativo' | 'pendente' | 'bloqueado';

export interface NotificationPrefs {
  reservas: boolean;
  transportes: boolean;
  aeroporto: boolean;
  servicos: boolean;
  comunidade: boolean;
  sistema: boolean;
}

export interface UserProfile {
  uid: string;
  communityId: string;
  displayName: string;
  email: string;
  phone?: string;
  photoURL?: string;
  communityLink: CommunityLink;
  roles: UserRole[];
  status: UserStatus;
  acceptedTerms: boolean;
  twoFactorEnabled?: boolean;
  notificationPrefs?: NotificationPrefs;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface Dependent {
  id: string;
  ownerId: string;
  name: string;
  relationship: string;
  documentLast4?: string;
  authorizedForTransport: boolean;
  createdAtIso: string;
}

export type BookingKind = 'transporte' | 'aeroporto' | 'restaurante' | 'servico' | 'evento';

export type BookingStatus =
  | 'solicitada'
  | 'provisoria'
  | 'confirmada'
  | 'lista_de_espera'
  | 'cancelada'
  | 'expirada'
  | 'embarcada'
  | 'concluida'
  | 'nao_compareceu';

export interface Booking {
  id: string;
  communityId: string;
  userId: string;
  userName: string;
  kind: BookingKind;
  resourceId: string;
  resourceTitle: string;
  dateTimeIso: string;
  quantity: number;
  passengers: string[];
  status: BookingStatus;
  qrCodeValue: string;
  idempotencyKey: string;
  notes?: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export type TripType = 'van' | 'onibus' | 'aeroporto';
export type TripStatus = 'programada' | 'atrasada' | 'embarcando' | 'concluida' | 'cancelada' | 'bloqueada';

export interface Trip {
  id: string;
  communityId: string;
  routeId: string;
  routeName: string;
  type: TripType;
  origin: string;
  destination: string;
  stops: string[];
  departureIso: string;
  arrivalIso: string;
  capacity: number;
  reservedSeats: number;
  waitlistCount: number;
  fareBrl: number;
  vehicleLabel: string;
  plateCode: string;
  driverName: string;
  accessible: boolean;
  baggageRule: string;
  restrictionNote: string;
  recurrence: string;
  status: TripStatus;
  delayNote?: string;
  sourceLabel: string;
  updatedAtIso: string;
  isDemo: boolean;
}

export interface Flight {
  id: string;
  communityId: string;
  code: string;
  airline: string;
  direction: 'partida' | 'chegada';
  city: string;
  scheduledIso: string;
  estimatedIso: string;
  status: 'no_horario' | 'atrasado' | 'embarcando' | 'pousou' | 'decolou' | 'cancelado';
  gate?: string;
  sourceLabel: string;
  updatedAtIso: string;
  isDemo: boolean;
}

export interface DaySchedule {
  open: string; // "HH:MM"
  close: string; // "HH:MM"
  breakStart?: string;
  breakEnd?: string;
}

export interface MenuItem {
  name: string;
  description: string;
  priceBrl: number;
  category: string;
}

export interface Establishment {
  id: string;
  communityId: string;
  name: string;
  category: 'restaurante' | 'bar' | 'cafe' | 'padaria' | 'lanchonete';
  description: string;
  location: string;
  phone?: string;
  whatsapp?: string;
  hoursByDay: Record<number, DaySchedule | null>; // 0=Sun..6=Sat
  holidayExceptions: Array<{ date: string; label: string; closed: boolean; schedule?: DaySchedule }>;
  paymentMethods: string[];
  delivery: boolean;
  pickup: boolean;
  tableCapacity: number;
  promotion?: string;
  menu: MenuItem[];
  imageUrl?: string;
  sourceLabel: string;
  updatedAtIso: string;
  isDemo: boolean;
}

export const PROVIDER_CATEGORIES = [
  'Elétrica',
  'Hidráulica',
  'Climatização',
  'Informática',
  'Segurança eletrônica',
  'Pintura',
  'Mecânica',
  'Beleza',
  'Jardinagem',
  'Limpeza',
  'Fretes',
  'Manutenção',
  'Cuidados de animais',
  'Aulas',
  'Fotografia',
] as const;

export type ProviderCategory = (typeof PROVIDER_CATEGORIES)[number];

export interface Provider {
  id: string;
  communityId: string;
  name: string;
  category: string;
  specialty: string;
  serviceArea: string;
  priceHint?: string;
  authorizedPhone?: string;
  verified: boolean;
  consentConfirmed: boolean;
  recommendedByUid?: string;
  recommendedByName?: string;
  ratingAvg: number;
  completedJobs: number;
  certifications?: string;
  availability?: string;
  imageUrl?: string;
  createdAtIso: string;
  isDemo?: boolean;
}

export interface ServiceRequest {
  id: string;
  communityId: string;
  userId: string;
  userName: string;
  providerId?: string;
  providerName?: string;
  category: string;
  description: string;
  preferredDate?: string;
  estimatedBudgetBrl?: number;
  status: 'solicitada' | 'orcada' | 'aprovada' | 'agendada' | 'concluida' | 'cancelada';
  rating?: number;
  reviewComment?: string;
  verifiedExecution?: boolean;
  createdAtIso: string;
  updatedAtIso?: string;
}

export type PostCategory =
  | 'avisos'
  | 'recomendacoes'
  | 'achados'
  | 'caronas'
  | 'doacoes'
  | 'empregos'
  | 'eventos'
  | 'sugestoes'
  | 'enquetes';

export interface CommunityPost {
  id: string;
  communityId: string;
  authorId: string;
  authorName: string;
  category: PostCategory;
  title: string;
  body: string;
  pinned: boolean;
  reactionsCount: number;
  commentsCount: number;
  reportsCount: number;
  status: 'ativo' | 'oculto' | 'expirado';
  pollOptions?: string[];
  pollVotes?: number[];
  sourceLabel?: string;
  createdAtIso: string;
  isDemo?: boolean;
}

export interface Classified {
  id: string;
  communityId: string;
  sellerId: string;
  sellerName: string;
  mode: 'venda' | 'troca' | 'doacao' | 'procura';
  category: string;
  title: string;
  description: string;
  priceBrl?: number;
  condition: string;
  authorizedContact?: string;
  status: 'ativo' | 'concluido' | 'expirado';
  expiresAtIso: string;
  createdAtIso: string;
  isDemo?: boolean;
}

export interface CommunityEvent {
  id: string;
  communityId: string;
  title: string;
  category: 'esportivo' | 'cultural' | 'festa' | 'curso' | 'oficina';
  description: string;
  location: string;
  startIso: string;
  endIso: string;
  capacity: number;
  registeredCount: number;
  waitlistCount: number;
  imageUrl?: string;
  sourceLabel: string;
  updatedAtIso: string;
  isDemo: boolean;
}

export interface EssentialService {
  id: string;
  communityId: string;
  name: string;
  category: 'saude' | 'seguranca' | 'educacao' | 'comercio' | 'transporte' | 'administracao' | 'manutencao' | 'turismo' | 'emergencia' | 'utilidades';
  phone: string;
  address: string;
  hoursLabel: string;
  sourceLabel: string;
  validated: boolean;
  updatedAtIso: string;
  isDemo: boolean;
}

export interface NotificationItem {
  id: string;
  userId: string;
  category: 'reserva' | 'transporte' | 'aeroporto' | 'servico' | 'comunidade' | 'sistema';
  title: string;
  body: string;
  read: boolean;
  createdAtIso: string;
}

export interface Ticket {
  id: string;
  communityId: string;
  protocol: string;
  userId: string;
  userName: string;
  type: 'solicitacao' | 'sugestao' | 'reclamacao' | 'denuncia' | 'correcao_horario' | 'inclusao';
  subject: string;
  message: string;
  status: 'aberto' | 'em_analise' | 'resolvido' | 'encerrado';
  response?: string;
  createdAtIso: string;
  updatedAtIso?: string;
}

export interface AuditLog {
  id: string;
  communityId: string;
  actorId: string;
  actorEmail?: string;
  action: string;
  targetPath: string;
  details?: string;
  createdAtIso: string;
}

export interface PlatformSettings {
  communityId: string;
  minBookingLeadMinutes: number;
  cancelDeadlineMinutes: number;
  airportLeadMinutes: number;
  airportTravelMinutes: number;
  featureFlags: {
    airportTransfers: boolean;
    tableReservations: boolean;
    classifieds: boolean;
    events: boolean;
    carpooling: boolean;
    waitlistAutoOffer: boolean;
  };
  updatedAtIso: string;
}

export type AppView =
  | 'inicio'
  | 'explorar'
  | 'transportes'
  | 'aeroporto'
  | 'gastronomia'
  | 'prestadores'
  | 'reservas'
  | 'avisos'
  | 'classificados'
  | 'eventos'
  | 'essenciais'
  | 'atendimento'
  | 'perfil'
  | 'admin';

export const ROLE_LABELS: Record<UserRole, string> = {
  superadmin: 'Superadministrador',
  admin: 'Administrador comunitário',
  moderador: 'Moderador',
  morador: 'Morador',
  trabalhador: 'Trabalhador',
  visitante: 'Visitante',
  gestor_transporte: 'Gestor de transporte',
  motorista: 'Motorista',
  comerciante: 'Comerciante',
  prestador: 'Prestador',
  operador: 'Operador',
};

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  solicitada: 'Solicitada',
  provisoria: 'Provisória',
  confirmada: 'Confirmada',
  lista_de_espera: 'Lista de espera',
  cancelada: 'Cancelada',
  expirada: 'Expirada',
  embarcada: 'Embarcada / Em atendimento',
  concluida: 'Concluída',
  nao_compareceu: 'Não compareceu',
};

export const POST_CATEGORY_LABELS: Record<PostCategory, string> = {
  avisos: 'Avisos',
  recomendacoes: 'Recomendações',
  achados: 'Achados e perdidos',
  caronas: 'Caronas',
  doacoes: 'Doações',
  empregos: 'Empregos',
  eventos: 'Eventos',
  sugestoes: 'Sugestões',
  enquetes: 'Enquetes',
};

export const DEFAULT_COMMUNITY_ID = 'serra-dos-carajas';
export const ADMIN_BOOTSTRAP_EMAIL = 'sevillacond@gmail.com';
