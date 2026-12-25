import {
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  setDoc,
  where,
  collection,
} from 'firebase/firestore';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import {
  DEFAULT_COMMUNITY_ID,
  type Booking,
  type BookingKind,
  type BookingStatus,
  type PlatformSettings,
  type Trip,
} from '../types/domain';

export interface CreateBookingInput {
  userId: string;
  userName: string;
  userEmail?: string;
  communityId?: string;
  kind: BookingKind;
  resourceId: string;
  resourceTitle: string;
  dateTimeIso: string;
  quantity: number;
  passengers: string[];
  notes?: string;
  idempotencyKey?: string;
  forceWaitlistIfFull?: boolean;
}

export interface BookingEngineResult {
  booking: Booking;
  tripUpdated?: { reservedSeats: number; waitlistCount: number };
  eventUpdated?: { registeredCount: number; waitlistCount: number };
  message: string;
}

function buildQrCode(kind: BookingKind, bookingId: string): string {
  const prefixMap: Record<BookingKind, string> = {
    transporte: 'CC-TR',
    aeroporto: 'CC-AE',
    restaurante: 'CC-RS',
    servico: 'CC-SV',
    evento: 'CC-EV',
  };
  return `${prefixMap[kind]}-${bookingId.slice(-8).toUpperCase()}`;
}

export async function createCentralizedBooking(
  input: CreateBookingInput,
  settings: PlatformSettings,
  existingUserBookings: Booking[],
): Promise<BookingEngineResult> {
  const communityId = input.communityId || DEFAULT_COMMUNITY_ID;
  const qty = Math.max(1, Math.min(20, Math.floor(input.quantity)));
  const idempotencyKey = input.idempotencyKey || `idem_${input.userId}_${input.resourceId}_${Date.now()}`;
  const nowIso = new Date().toISOString();

  // RN002: Impedir duplicidade ativa por usuário e recurso
  const duplicate = existingUserBookings.find(
    (b) =>
      b.resourceId === input.resourceId &&
      !['cancelada', 'expirada', 'concluida'].includes(b.status) &&
      (input.kind === 'transporte' || input.kind === 'aeroporto' || input.kind === 'evento'),
  );
  if (duplicate) {
    throw new Error('Você já possui uma reserva ativa para este horário ou evento (RN002).');
  }

  // RN003: Antecedência mínima configurável
  const eventTime = new Date(input.dateTimeIso).getTime();
  const minLeadMs = settings.minBookingLeadMinutes * 60 * 1000;
  if (!Number.isNaN(eventTime) && eventTime > Date.now() && eventTime - Date.now() < minLeadMs && input.kind !== 'restaurante') {
    throw new Error(`Reservas exigem antecedência mínima de ${settings.minBookingLeadMinutes} minutos (RN003).`);
  }

  const bookingId = makeSafeId('bk');
  const qrCodeValue = buildQrCode(input.kind, bookingId);
  const bookingRef = doc(db, 'bookings', bookingId);
  const auditId = makeSafeId('aud');
  const notifId = makeSafeId('ntf');

  let finalStatus: BookingStatus = input.kind === 'servico' ? 'solicitada' : 'confirmada';
  let tripUpdated: { reservedSeats: number; waitlistCount: number } | undefined;
  let eventUpdated: { registeredCount: number; waitlistCount: number } | undefined;

  try {
    if (input.kind === 'transporte' || input.kind === 'aeroporto') {
      const tripRef = doc(db, 'trips', input.resourceId);
      const tripSnap = await getDoc(tripRef);

      if (tripSnap.exists()) {
        // RN001 / RN005 / RN012: Transação atômica para concorrência da última vaga
        const txResult = await runTransaction(db, async (tx) => {
          const fresh = await tx.get(tripRef);
          if (!fresh.exists()) {
            throw new Error('Viagem não encontrada.');
          }
          const data = fresh.data() as Trip;
          if (data.status === 'cancelada' || data.status === 'bloqueada') {
            throw new Error('Este horário está temporariamente indisponível (RN008).');
          }
          const available = data.capacity - data.reservedSeats;
          let status: BookingStatus = 'confirmada';
          let nextReserved = data.reservedSeats;
          let nextWaitlist = data.waitlistCount || 0;

          if (available >= qty) {
            nextReserved += qty;
          } else {
            status = 'lista_de_espera';
            nextWaitlist += qty;
          }

          tx.update(tripRef, {
            reservedSeats: nextReserved,
            waitlistCount: nextWaitlist,
            updatedAtIso: nowIso,
          });

          const bookingDoc: Booking = {
            id: bookingId,
            communityId,
            userId: input.userId,
            userName: input.userName,
            kind: input.kind,
            resourceId: input.resourceId,
            resourceTitle: input.resourceTitle,
            dateTimeIso: input.dateTimeIso,
            quantity: qty,
            passengers: input.passengers.slice(0, 20),
            status,
            qrCodeValue,
            idempotencyKey,
            notes: (input.notes || '').slice(0, 500),
            createdAtIso: nowIso,
            updatedAtIso: nowIso,
          };

          const { id: _id, ...payload } = bookingDoc;
          tx.set(bookingRef, payload);

          return {
            booking: bookingDoc,
            tripUpdated: { reservedSeats: nextReserved, waitlistCount: nextWaitlist },
          };
        });

        finalStatus = txResult.booking.status;
        tripUpdated = txResult.tripUpdated;
      } else {
        // Fallback para item demonstrativo ainda não semeado no Firestore
        finalStatus = input.forceWaitlistIfFull ? 'lista_de_espera' : 'confirmada';
        const bookingDoc: Booking = {
          id: bookingId,
          communityId,
          userId: input.userId,
          userName: input.userName,
          kind: input.kind,
          resourceId: input.resourceId,
          resourceTitle: input.resourceTitle,
          dateTimeIso: input.dateTimeIso,
          quantity: qty,
          passengers: input.passengers.slice(0, 20),
          status: finalStatus,
          qrCodeValue,
          idempotencyKey,
          notes: (input.notes || '').slice(0, 500),
          createdAtIso: nowIso,
          updatedAtIso: nowIso,
        };
        const { id: _id, ...payload } = bookingDoc;
        await setDoc(bookingRef, payload);
      }
    } else if (input.kind === 'evento') {
      const eventRef = doc(db, 'events', input.resourceId);
      const eventSnap = await getDoc(eventRef);

      if (eventSnap.exists()) {
        const txResult = await runTransaction(db, async (tx) => {
          const fresh = await tx.get(eventRef);
          const data = fresh.data() as { capacity: number; registeredCount: number; waitlistCount?: number };
          const available = data.capacity - data.registeredCount;
          let status: BookingStatus = 'confirmada';
          let nextRegistered = data.registeredCount;
          let nextWaitlist = data.waitlistCount || 0;

          if (available >= qty) {
            nextRegistered += qty;
          } else {
            status = 'lista_de_espera';
            nextWaitlist += qty;
          }

          tx.update(eventRef, {
            registeredCount: nextRegistered,
            waitlistCount: nextWaitlist,
            updatedAtIso: nowIso,
          });

          const bookingDoc: Booking = {
            id: bookingId,
            communityId,
            userId: input.userId,
            userName: input.userName,
            kind: input.kind,
            resourceId: input.resourceId,
            resourceTitle: input.resourceTitle,
            dateTimeIso: input.dateTimeIso,
            quantity: qty,
            passengers: input.passengers.slice(0, 20),
            status,
            qrCodeValue,
            idempotencyKey,
            notes: (input.notes || '').slice(0, 500),
            createdAtIso: nowIso,
            updatedAtIso: nowIso,
          };

          const { id: _id, ...payload } = bookingDoc;
          tx.set(bookingRef, payload);

          return {
            booking: bookingDoc,
            eventUpdated: { registeredCount: nextRegistered, waitlistCount: nextWaitlist },
          };
        });

        finalStatus = txResult.booking.status;
        eventUpdated = txResult.eventUpdated;
      } else {
        finalStatus = input.forceWaitlistIfFull ? 'lista_de_espera' : 'confirmada';
        const bookingDoc: Booking = {
          id: bookingId,
          communityId,
          userId: input.userId,
          userName: input.userName,
          kind: input.kind,
          resourceId: input.resourceId,
          resourceTitle: input.resourceTitle,
          dateTimeIso: input.dateTimeIso,
          quantity: qty,
          passengers: input.passengers.slice(0, 20),
          status: finalStatus,
          qrCodeValue,
          idempotencyKey,
          notes: (input.notes || '').slice(0, 500),
          createdAtIso: nowIso,
          updatedAtIso: nowIso,
        };
        const { id: _id, ...payload } = bookingDoc;
        await setDoc(bookingRef, payload);
      }
    } else {
      finalStatus = input.kind === 'restaurante' ? 'confirmada' : 'solicitada';
      const bookingDoc: Booking = {
        id: bookingId,
        communityId,
        userId: input.userId,
        userName: input.userName,
        kind: input.kind,
        resourceId: input.resourceId,
        resourceTitle: input.resourceTitle,
        dateTimeIso: input.dateTimeIso,
        quantity: qty,
        passengers: input.passengers.slice(0, 20),
        status: finalStatus,
        qrCodeValue,
        idempotencyKey,
        notes: (input.notes || '').slice(0, 500),
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
      };
      const { id: _id, ...payload } = bookingDoc;
      await setDoc(bookingRef, payload);
    }

    // RN009 / RN015: Registrar auditoria e notificação interna
    await Promise.all([
      setDoc(doc(db, 'audit_logs', auditId), {
        communityId,
        actorId: input.userId,
        actorEmail: (input.userEmail || '').slice(0, 180),
        action: `booking_${finalStatus}`,
        targetPath: `bookings/${bookingId}`,
        details: `${input.kind} · ${input.resourceTitle} (${qty})`,
        createdAtIso: nowIso,
      }),
      setDoc(doc(db, 'notifications', notifId), {
        userId: input.userId,
        category: input.kind === 'aeroporto' ? 'aeroporto' : input.kind === 'transporte' ? 'transporte' : 'reserva',
        title: finalStatus === 'lista_de_espera' ? 'Você entrou na lista de espera' : 'Reserva registrada',
        body:
          finalStatus === 'lista_de_espera'
            ? `${input.resourceTitle}: avisaremos se uma vaga for liberada.`
            : `${input.resourceTitle} · Código QR ${qrCodeValue}.`,
        read: false,
        createdAtIso: nowIso,
      }),
    ]);

    const finalBooking: Booking = {
      id: bookingId,
      communityId,
      userId: input.userId,
      userName: input.userName,
      kind: input.kind,
      resourceId: input.resourceId,
      resourceTitle: input.resourceTitle,
      dateTimeIso: input.dateTimeIso,
      quantity: qty,
      passengers: input.passengers.slice(0, 20),
      status: finalStatus,
      qrCodeValue,
      idempotencyKey,
      notes: (input.notes || '').slice(0, 500),
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    return {
      booking: finalBooking,
      tripUpdated,
      eventUpdated,
      message:
        finalStatus === 'lista_de_espera'
          ? 'Sem vagas imediatas: você entrou na lista de espera (RN005).'
          : 'Reserva confirmada com sucesso. QR Code disponível na sua agenda.',
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('RN0')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `bookings/${bookingId}`);
  }
}

export async function cancelCentralizedBooking(
  booking: Booking,
  actorId: string,
  actorEmail: string | undefined,
  reason = 'Cancelado pelo usuário',
): Promise<{ tripUpdated?: { reservedSeats: number; waitlistCount: number }; eventUpdated?: { registeredCount: number; waitlistCount: number } }> {
  const nowIso = new Date().toISOString();
  const bookingRef = doc(db, 'bookings', booking.id);
  let tripUpdated: { reservedSeats: number; waitlistCount: number } | undefined;
  let eventUpdated: { registeredCount: number; waitlistCount: number } | undefined;

  try {
    if (booking.kind === 'transporte' || booking.kind === 'aeroporto') {
      const tripRef = doc(db, 'trips', booking.resourceId);
      const snap = await getDoc(tripRef);
      if (snap.exists()) {
        tripUpdated = await runTransaction(db, async (tx) => {
          const fresh = await tx.get(tripRef);
          const data = fresh.data() as Trip;
          let nextReserved = data.reservedSeats;
          let nextWaitlist = data.waitlistCount || 0;
          if (booking.status === 'confirmada' || booking.status === 'provisoria') {
            nextReserved = Math.max(0, nextReserved - booking.quantity);
          } else if (booking.status === 'lista_de_espera') {
            nextWaitlist = Math.max(0, nextWaitlist - booking.quantity);
          }
          tx.update(tripRef, {
            reservedSeats: nextReserved,
            waitlistCount: nextWaitlist,
            updatedAtIso: nowIso,
          });
          tx.update(bookingRef, {
            status: 'cancelada',
            notes: reason.slice(0, 500),
            updatedAtIso: nowIso,
          });
          return { reservedSeats: nextReserved, waitlistCount: nextWaitlist };
        });
      } else {
        await runTransaction(db, async (tx) => {
          tx.update(bookingRef, {
            status: 'cancelada',
            notes: reason.slice(0, 500),
            updatedAtIso: nowIso,
          });
        });
      }
    } else if (booking.kind === 'evento') {
      const eventRef = doc(db, 'events', booking.resourceId);
      const snap = await getDoc(eventRef);
      if (snap.exists()) {
        eventUpdated = await runTransaction(db, async (tx) => {
          const fresh = await tx.get(eventRef);
          const data = fresh.data() as { registeredCount: number; waitlistCount?: number };
          let nextReg = data.registeredCount;
          let nextWait = data.waitlistCount || 0;
          if (booking.status === 'confirmada') {
            nextReg = Math.max(0, nextReg - booking.quantity);
          } else if (booking.status === 'lista_de_espera') {
            nextWait = Math.max(0, nextWait - booking.quantity);
          }
          tx.update(eventRef, {
            registeredCount: nextReg,
            waitlistCount: nextWait,
            updatedAtIso: nowIso,
          });
          tx.update(bookingRef, {
            status: 'cancelada',
            notes: reason.slice(0, 500),
            updatedAtIso: nowIso,
          });
          return { registeredCount: nextReg, waitlistCount: nextWait };
        });
      } else {
        await runTransaction(db, async (tx) => {
          tx.update(bookingRef, {
            status: 'cancelada',
            notes: reason.slice(0, 500),
            updatedAtIso: nowIso,
          });
        });
      }
    } else {
      await runTransaction(db, async (tx) => {
        tx.update(bookingRef, {
          status: 'cancelada',
          notes: reason.slice(0, 500),
          updatedAtIso: nowIso,
        });
      });
    }

    await setDoc(doc(db, 'audit_logs', makeSafeId('aud')), {
      communityId: booking.communityId,
      actorId,
      actorEmail: (actorEmail || '').slice(0, 180),
      action: 'booking_cancelada',
      targetPath: `bookings/${booking.id}`,
      details: `Vaga liberada (RN006) · ${booking.resourceTitle}`,
      createdAtIso: nowIso,
    });

    await setDoc(doc(db, 'notifications', makeSafeId('ntf')), {
      userId: booking.userId,
      category: 'reserva',
      title: 'Reserva cancelada',
      body: `${booking.resourceTitle}: vaga liberada conforme política operacional.`,
      read: false,
      createdAtIso: nowIso,
    });

    return { tripUpdated, eventUpdated };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
  }
}

export async function fetchUserBookings(userId: string): Promise<Booking[]> {
  try {
    const q = query(collection(db, 'bookings'), where('userId', '==', userId), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }))
      .sort((a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookings');
  }
}

export async function fetchAllBookingsAdmin(): Promise<Booking[]> {
  try {
    const q = query(collection(db, 'bookings'), limit(120));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }))
      .sort((a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bookings');
  }
}

export async function updateBookingStatusAdmin(
  booking: Booking,
  nextStatus: BookingStatus,
  actorId: string,
  actorEmail?: string,
): Promise<void> {
  const nowIso = new Date().toISOString();
  try {
    await runTransaction(db, async (tx) => {
      tx.update(doc(db, 'bookings', booking.id), {
        status: nextStatus,
        updatedAtIso: nowIso,
      });
    });
    await setDoc(doc(db, 'audit_logs', makeSafeId('aud')), {
      communityId: booking.communityId,
      actorId,
      actorEmail: (actorEmail || '').slice(0, 180),
      action: `booking_${nextStatus}`,
      targetPath: `bookings/${booking.id}`,
      details: `Alteração operacional de ${booking.status} para ${nextStatus}`,
      createdAtIso: nowIso,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
  }
}
