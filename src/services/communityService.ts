import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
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
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import {
  DEFAULT_COMMUNITY_ID,
  type AuditLog,
  type Classified,
  type CommunityEvent,
  type CommunityPost,
  type Dependent,
  type EssentialService,
  type Establishment,
  type Flight,
  type NotificationItem,
  type PlatformSettings,
  type PostCategory,
  type Provider,
  type ServiceRequest,
  type Ticket,
  type Trip,
  type UserProfile,
  type UserRole,
  type UserStatus,
} from '../types/domain';

async function loadPublicCollection<T>(name: string, maxItems = 40): Promise<T[]> {
  try {
    const snap = await getDocs(query(collection(db, name), limit(maxItems)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) }) as T);
  } catch {
    return [];
  }
}

export async function loadAllPublicCatalog() {
  const [trips, flights, establishments, providers, posts, classifieds, events, essentials, settingsList] =
    await Promise.all([
      loadPublicCollection<Trip>('trips', 40),
      loadPublicCollection<Flight>('flights', 30),
      loadPublicCollection<Establishment>('establishments', 30),
      loadPublicCollection<Provider>('providers', 40),
      loadPublicCollection<CommunityPost>('posts', 40),
      loadPublicCollection<Classified>('classifieds', 40),
      loadPublicCollection<CommunityEvent>('events', 30),
      loadPublicCollection<EssentialService>('essential_services', 40),
      loadPublicCollection<PlatformSettings & { id?: string }>('settings', 5),
    ]);

  return {
    trips: trips.length ? trips : DEMO_TRIPS,
    flights: flights.length ? flights : DEMO_FLIGHTS,
    establishments: establishments.length ? establishments : DEMO_ESTABLISHMENTS,
    providers: providers.length ? providers : DEMO_PROVIDERS,
    posts: posts.length ? posts : DEMO_POSTS,
    classifieds: classifieds.length ? classifieds : DEMO_CLASSIFIEDS,
    events: events.length ? events : DEMO_EVENTS,
    essentials: essentials.length ? essentials : DEMO_ESSENTIALS,
    settings: settingsList[0] ? { ...DEFAULT_SETTINGS, ...settingsList[0] } : DEFAULT_SETTINGS,
    hasFirestoreSeed: trips.length > 0 || establishments.length > 0,
  };
}

export async function seedDemoDataToFirestore(actorId: string, actorEmail?: string): Promise<void> {
  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();

  try {
    for (const item of DEMO_TRIPS) {
      const { id, ...data } = item;
      batch.set(doc(db, 'trips', id), data);
    }
    for (const item of DEMO_FLIGHTS) {
      const { id, ...data } = item;
      batch.set(doc(db, 'flights', id), data);
    }
    for (const item of DEMO_ESTABLISHMENTS) {
      const { id, ...data } = item;
      batch.set(doc(db, 'establishments', id), data);
    }
    for (const item of DEMO_PROVIDERS) {
      const { id, ...data } = item;
      batch.set(doc(db, 'providers', id), data);
    }
    for (const item of DEMO_POSTS) {
      const { id, ...data } = item;
      batch.set(doc(db, 'posts', id), data);
    }
    for (const item of DEMO_CLASSIFIEDS) {
      const { id, ...data } = item;
      batch.set(doc(db, 'classifieds', id), data);
    }
    for (const item of DEMO_EVENTS) {
      const { id, ...data } = item;
      batch.set(doc(db, 'events', id), data);
    }
    for (const item of DEMO_ESSENTIALS) {
      const { id, ...data } = item;
      batch.set(doc(db, 'essential_services', id), data);
    }

    batch.set(doc(db, 'settings', 'community_config'), { ...DEFAULT_SETTINGS, updatedAtIso: nowIso });
    batch.set(doc(db, 'audit_logs', makeSafeId('aud')), {
      communityId: DEFAULT_COMMUNITY_ID,
      actorId,
      actorEmail: (actorEmail || '').slice(0, 180),
      action: 'seed_demo_catalog',
      targetPath: 'settings/community_config',
      details: 'Catálogo demonstrativo carregado manualmente pelo administrador.',
      createdAtIso: nowIso,
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed_demo');
  }
}

export async function createPost(params: {
  authorId: string;
  authorName: string;
  category: PostCategory;
  title: string;
  body: string;
  pollOptions?: string[];
}): Promise<CommunityPost> {
  const id = makeSafeId('post');
  const nowIso = new Date().toISOString();
  const post: CommunityPost = {
    id,
    communityId: DEFAULT_COMMUNITY_ID,
    authorId: params.authorId,
    authorName: params.authorName.slice(0, 120),
    category: params.category,
    title: params.title.trim().slice(0, 160),
    body: params.body.trim().slice(0, 2000),
    pinned: false,
    reactionsCount: 0,
    commentsCount: 0,
    reportsCount: 0,
    status: 'ativo',
    ...(params.pollOptions?.length
      ? {
          pollOptions: params.pollOptions.slice(0, 5),
          pollVotes: params.pollOptions.slice(0, 5).map(() => 0),
        }
      : {}),
    createdAtIso: nowIso,
  };
  try {
    const { id: _id, ...payload } = post;
    await setDoc(doc(db, 'posts', id), payload);
    return post;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${id}`);
  }
}

export async function reactToPost(postId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'posts', postId), { reactionsCount: increment(1) });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function reportPost(postId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'posts', postId), { reportsCount: increment(1) });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function voteOnPoll(post: CommunityPost, optionIndex: number): Promise<number[]> {
  const votes = [...(post.pollVotes || (post.pollOptions || []).map(() => 0))];
  votes[optionIndex] = (votes[optionIndex] || 0) + 1;
  try {
    await updateDoc(doc(db, 'posts', post.id), { pollVotes: votes });
    return votes;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${post.id}`);
  }
}

export async function createClassified(params: {
  sellerId: string;
  sellerName: string;
  mode: Classified['mode'];
  category: string;
  title: string;
  description: string;
  priceBrl?: number;
  condition: string;
  authorizedContact?: string;
}): Promise<Classified> {
  const id = makeSafeId('cls');
  const nowIso = new Date().toISOString();
  const expiresAtIso = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const item: Classified = {
    id,
    communityId: DEFAULT_COMMUNITY_ID,
    sellerId: params.sellerId,
    sellerName: params.sellerName.slice(0, 120),
    mode: params.mode,
    category: params.category.slice(0, 80),
    title: params.title.trim().slice(0, 140),
    description: params.description.trim().slice(0, 1000),
    priceBrl: params.mode === 'doacao' ? 0 : Math.max(0, Number(params.priceBrl || 0)),
    condition: params.condition.slice(0, 60),
    authorizedContact: (params.authorizedContact || '').slice(0, 60),
    status: 'ativo',
    expiresAtIso,
    createdAtIso: nowIso,
  };
  try {
    const { id: _id, ...payload } = item;
    await setDoc(doc(db, 'classifieds', id), payload);
    return item;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `classifieds/${id}`);
  }
}

export async function recommendProvider(params: {
  recommendedByUid: string;
  recommendedByName: string;
  name: string;
  category: string;
  specialty: string;
  serviceArea: string;
  priceHint?: string;
  authorizedPhone?: string;
  consentConfirmed: boolean;
}): Promise<Provider> {
  if (!params.consentConfirmed) {
    throw new Error('Confirme a autorização do profissional antes de divulgar seus dados (LGPD).');
  }
  const id = makeSafeId('prov');
  const nowIso = new Date().toISOString();
  const provider: Provider = {
    id,
    communityId: DEFAULT_COMMUNITY_ID,
    name: params.name.trim().slice(0, 140),
    category: params.category.slice(0, 80),
    specialty: params.specialty.trim().slice(0, 160),
    serviceArea: params.serviceArea.trim().slice(0, 120),
    priceHint: (params.priceHint || '').slice(0, 100),
    authorizedPhone: (params.authorizedPhone || '').slice(0, 30),
    verified: false,
    consentConfirmed: true,
    recommendedByUid: params.recommendedByUid,
    recommendedByName: params.recommendedByName.slice(0, 120),
    ratingAvg: 0,
    completedJobs: 0,
    createdAtIso: nowIso,
  };
  try {
    const { id: _id, ...payload } = provider;
    await setDoc(doc(db, 'providers', id), payload);
    return provider;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `providers/${id}`);
  }
}

export async function verifyProviderAdmin(providerId: string, verified: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'providers', providerId), { verified });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `providers/${providerId}`);
  }
}

export async function createServiceRequest(params: {
  userId: string;
  userName: string;
  providerId?: string;
  providerName?: string;
  category: string;
  description: string;
  preferredDate?: string;
  estimatedBudgetBrl?: number;
}): Promise<ServiceRequest> {
  const id = makeSafeId('srv');
  const nowIso = new Date().toISOString();
  const req: ServiceRequest = {
    id,
    communityId: DEFAULT_COMMUNITY_ID,
    userId: params.userId,
    userName: params.userName.slice(0, 120),
    providerId: params.providerId || '',
    providerName: params.providerName || '',
    category: params.category.slice(0, 80),
    description: params.description.trim().slice(0, 1000),
    preferredDate: params.preferredDate || '',
    estimatedBudgetBrl: Math.max(0, Number(params.estimatedBudgetBrl || 0)),
    status: 'solicitada',
    verifiedExecution: false,
    createdAtIso: nowIso,
  };
  try {
    const { id: _id, ...payload } = req;
    await setDoc(doc(db, 'service_requests', id), payload);
    return req;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `service_requests/${id}`);
  }
}

export async function fetchUserServiceRequests(userId: string): Promise<ServiceRequest[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'service_requests'), where('userId', '==', userId), limit(40)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceRequest, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'service_requests');
  }
}

export async function reviewServiceRequest(id: string, rating: number, reviewComment: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'service_requests', id), {
      status: 'concluida',
      rating: Math.max(1, Math.min(5, rating)),
      reviewComment: reviewComment.trim().slice(0, 500),
      updatedAtIso: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `service_requests/${id}`);
  }
}

export async function createTicket(params: {
  userId: string;
  userName: string;
  type: Ticket['type'];
  subject: string;
  message: string;
}): Promise<Ticket> {
  const id = makeSafeId('tkt');
  const protocol = `CC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const nowIso = new Date().toISOString();
  const ticket: Ticket = {
    id,
    communityId: DEFAULT_COMMUNITY_ID,
    protocol,
    userId: params.userId,
    userName: params.userName.slice(0, 120),
    type: params.type,
    subject: params.subject.trim().slice(0, 160),
    message: params.message.trim().slice(0, 1500),
    status: 'aberto',
    createdAtIso: nowIso,
  };
  try {
    const { id: _id, ...payload } = ticket;
    await setDoc(doc(db, 'tickets', id), payload);
    return ticket;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tickets/${id}`);
  }
}

export async function fetchUserTickets(userId: string): Promise<Ticket[]> {
  try {
    const snap = await getDocs(query(collection(db, 'tickets'), where('userId', '==', userId), limit(40)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Ticket, 'id'>) }))
      .sort((a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'tickets');
  }
}

export async function fetchAllTicketsAdmin(): Promise<Ticket[]> {
  try {
    const snap = await getDocs(query(collection(db, 'tickets'), limit(80)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Ticket, 'id'>) }))
      .sort((a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'tickets');
  }
}

export async function respondTicketAdmin(
  ticketId: string,
  status: Ticket['status'],
  response: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'tickets', ticketId), {
      status,
      response: response.trim().slice(0, 1000),
      updatedAtIso: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tickets/${ticketId}`);
  }
}

export async function fetchUserDependents(userId: string): Promise<Dependent[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', userId, 'dependents'), limit(20)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Dependent, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${userId}/dependents`);
  }
}

export async function addDependent(
  userId: string,
  name: string,
  relationship: string,
  documentLast4: string,
): Promise<Dependent> {
  const id = makeSafeId('dep');
  const nowIso = new Date().toISOString();
  const dep: Dependent = {
    id,
    ownerId: userId,
    name: name.trim().slice(0, 120),
    relationship: relationship.trim().slice(0, 60),
    documentLast4: documentLast4.replace(/\D/g, '').slice(0, 4),
    authorizedForTransport: true,
    createdAtIso: nowIso,
  };
  try {
    const { id: _id, ...payload } = dep;
    await setDoc(doc(db, 'users', userId, 'dependents', id), payload);
    return dep;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${userId}/dependents/${id}`);
  }
}

export async function removeDependent(userId: string, depId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', userId, 'dependents', depId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${userId}/dependents/${depId}`);
  }
}

export async function fetchUserNotifications(userId: string): Promise<NotificationItem[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'notifications'), where('userId', '==', userId), limit(40)),
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) }))
      .sort((a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${id}`);
  }
}

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function updateUserRoleStatusAdmin(
  uid: string,
  roles: UserRole[],
  status: UserStatus,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      roles,
      status,
      updatedAtIso: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function fetchAuditLogsAdmin(): Promise<AuditLog[]> {
  try {
    const snap = await getDocs(query(collection(db, 'audit_logs'), limit(80)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLog, 'id'>) }))
      .sort((a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'audit_logs');
  }
}

export async function savePlatformSettingsAdmin(
  settings: PlatformSettings,
  actorId: string,
  actorEmail?: string,
): Promise<void> {
  const nowIso = new Date().toISOString();
  try {
    await setDoc(doc(db, 'settings', 'community_config'), { ...settings, updatedAtIso: nowIso });
    await setDoc(doc(db, 'audit_logs', makeSafeId('aud')), {
      communityId: settings.communityId,
      actorId,
      actorEmail: (actorEmail || '').slice(0, 180),
      action: 'update_settings',
      targetPath: 'settings/community_config',
      details: `Antecedência: ${settings.minBookingLeadMinutes}min · Cancelamento: ${settings.cancelDeadlineMinutes}min`,
      createdAtIso: nowIso,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/community_config');
  }
}

export async function updateTripDelayAdmin(
  tripId: string,
  status: Trip['status'],
  delayNote: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'trips', tripId), {
      status,
      delayNote: delayNote.trim().slice(0, 200),
      updatedAtIso: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `trips/${tripId}`);
  }
}

export async function togglePostPinAdmin(postId: string, pinned: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'posts', postId), { pinned });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function hidePostAdmin(postId: string, status: CommunityPost['status']): Promise<void> {
  try {
    await updateDoc(doc(db, 'posts', postId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
  }
}
