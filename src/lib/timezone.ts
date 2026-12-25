import type { Booking, Establishment, Flight, Trip } from '../types/domain';

export const COMMUNITY_TIMEZONE = 'America/Belem';

export function formatTimeBelem(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: COMMUNITY_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatDateBelem(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--/--';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: COMMUNITY_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

export function formatDateShortBelem(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--/--';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: COMMUNITY_TIMEZONE,
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  }).format(d);
}

export function formatDateTimeBelem(iso: string): string {
  return `${formatDateBelem(iso)} · ${formatTimeBelem(iso)}`;
}

export function formatCurrencyBrl(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

function getBelemParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: COMMUNITY_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    weekday: 'short',
  }).formatToParts(date);

  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const dayNames: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return {
    dateKey: `${map.year}-${map.month}-${map.day}`,
    dayOfWeek: dayNames[map.weekday] ?? date.getDay(),
    minutesNow: Number(map.hour === '24' ? 0 : map.hour) * 60 + Number(map.minute),
  };
}

function parseHHMM(val: string): number {
  const [h, m] = val.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export interface OpenStatusResult {
  isOpen: boolean;
  label: string;
  nextChange: string;
  exceptionLabel?: string;
}

const WEEKDAY_SHORT_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function getEstablishmentOpenStatus(est: Establishment, now: Date = new Date()): OpenStatusResult {
  const { dateKey, dayOfWeek, minutesNow } = getBelemParts(now);
  const exception = est.holidayExceptions?.find((ex) => ex.date === dateKey);

  const todaySchedule = exception ? (exception.closed ? null : exception.schedule ?? null) : est.hoursByDay[dayOfWeek] ?? null;

  if (todaySchedule) {
    const openM = parseHHMM(todaySchedule.open);
    const closeM = parseHHMM(todaySchedule.close);
    const breakStart = todaySchedule.breakStart ? parseHHMM(todaySchedule.breakStart) : null;
    const breakEnd = todaySchedule.breakEnd ? parseHHMM(todaySchedule.breakEnd) : null;

    const inBreak = breakStart !== null && breakEnd !== null && minutesNow >= breakStart && minutesNow < breakEnd;
    if (minutesNow >= openM && minutesNow < closeM && !inBreak) {
      return {
        isOpen: true,
        label: 'Aberto agora',
        nextChange: breakStart !== null && minutesNow < breakStart ? `Intervalo às ${todaySchedule.breakStart}` : `Fecha às ${todaySchedule.close}`,
        exceptionLabel: exception?.label,
      };
    }

    if (inBreak && todaySchedule.breakEnd) {
      return {
        isOpen: false,
        label: 'Em intervalo',
        nextChange: `Reabre às ${todaySchedule.breakEnd}`,
        exceptionLabel: exception?.label,
      };
    }

    if (minutesNow < openM) {
      return {
        isOpen: false,
        label: 'Fechado agora',
        nextChange: `Abre hoje às ${todaySchedule.open}`,
        exceptionLabel: exception?.label,
      };
    }
  }

  for (let offset = 1; offset <= 7; offset += 1) {
    const nextDay = (dayOfWeek + offset) % 7;
    const sched = est.hoursByDay[nextDay];
    if (sched) {
      const prefix = offset === 1 ? 'amanhã' : WEEKDAY_SHORT_PT[nextDay];
      return {
        isOpen: false,
        label: 'Fechado agora',
        nextChange: `Próxima abertura: ${prefix} às ${sched.open}`,
        exceptionLabel: exception?.label,
      };
    }
  }

  return {
    isOpen: false,
    label: 'Horário não informado',
    nextChange: 'Consulte o estabelecimento',
    exceptionLabel: exception?.label,
  };
}

export function recommendTransferForFlight(
  flight: Flight,
  trips: Trip[],
  airportLeadMinutes: number,
  airportTravelMinutes: number,
): Trip | null {
  const flightTime = new Date(flight.estimatedIso || flight.scheduledIso).getTime();
  const airportTrips = trips.filter((t) => t.type === 'aeroporto' && t.status !== 'cancelada' && t.status !== 'bloqueada');

  if (flight.direction === 'partida') {
    const idealDeparture = flightTime - (airportLeadMinutes + airportTravelMinutes) * 60 * 1000;
    const candidates = airportTrips
      .filter((t) => t.destination.toLowerCase().includes('aeroporto') && new Date(t.departureIso).getTime() <= flightTime - airportLeadMinutes * 60 * 1000)
      .sort((a, b) => Math.abs(new Date(a.departureIso).getTime() - idealDeparture) - Math.abs(new Date(b.departureIso).getTime() - idealDeparture));
    return candidates[0] ?? null;
  }

  const minPickup = flightTime + 25 * 60 * 1000;
  const candidates = airportTrips
    .filter((t) => t.origin.toLowerCase().includes('aeroporto') && new Date(t.departureIso).getTime() >= minPickup)
    .sort((a, b) => new Date(a.departureIso).getTime() - new Date(b.departureIso).getTime());
  return candidates[0] ?? null;
}

function escapeIcsText(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function toIcsUtc(iso: string): string {
  const d = new Date(iso);
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function downloadBookingsIcs(bookings: Booking[]): void {
  const active = bookings.filter((b) => !['cancelada', 'expirada'].includes(b.status));
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Conecta Carajas//OctoCommunity//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Conecta Carajás — Agenda',
    'X-WR-TIMEZONE:America/Belem',
  ];

  for (const b of active) {
    const start = toIcsUtc(b.dateTimeIso);
    const endDate = new Date(new Date(b.dateTimeIso).getTime() + 60 * 60 * 1000);
    const end = toIcsUtc(endDate.toISOString());
    lines.push(
      'BEGIN:VEVENT',
      `UID:${b.id}@conectacarajas.app`,
      `DTSTAMP:${toIcsUtc(new Date().toISOString())}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${escapeIcsText(b.resourceTitle)}`,
      `DESCRIPTION:${escapeIcsText(`Reserva ${b.status} · Passageiros/Qtd: ${b.quantity} · Código QR: ${b.qrCodeValue}`)}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'agenda-conecta-carajas.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadCsvFile(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const escapeCsv = (cell: string | number) => {
    const str = String(cell ?? '');
    if (/[",\n;]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCsv).join(';'), ...rows.map((r) => r.map(escapeCsv).join(';'))].join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
