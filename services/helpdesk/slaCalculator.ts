import { HolidayList, ServiceDay, SLAPolicy } from '../../types/helpdesk';

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getWorkingIntervalsForDate(
  date: Date,
  sla: SLAPolicy,
  holidayDates: Set<string>
): Array<[number, number]> {
  if (holidayDates.has(toDateKey(date))) return [];
  const dayCfg: ServiceDay | undefined = sla.workingDays.find(
    (d) => d.dayOfWeek === date.getDay()
  );
  if (!dayCfg || !dayCfg.enabled) return [];

  const start = parseTimeToMinutes(dayCfg.startTime);
  const end = parseTimeToMinutes(dayCfg.endTime);
  if (end <= start) return [];

  if (dayCfg.breakStart && dayCfg.breakEnd) {
    const bStart = parseTimeToMinutes(dayCfg.breakStart);
    const bEnd = parseTimeToMinutes(dayCfg.breakEnd);
    if (bStart > start && bEnd < end && bEnd > bStart) {
      return [
        [start, bStart],
        [bEnd, end],
      ];
    }
  }
  return [[start, end]];
}

export function isWithinWorkingHours(
  at: Date,
  sla: SLAPolicy,
  holidayList?: HolidayList
): boolean {
  const holidays = new Set(holidayList?.dates || []);
  const intervals = getWorkingIntervalsForDate(at, sla, holidays);
  const minuteOfDay = at.getHours() * 60 + at.getMinutes();
  return intervals.some(([s, e]) => minuteOfDay >= s && minuteOfDay < e);
}

/**
 * Adds business minutes to `start` respecting workingDays, breaks, and holidays.
 */
export function addBusinessMinutes(
  start: Date,
  minutesToAdd: number,
  sla: SLAPolicy,
  holidayList?: HolidayList
): Date {
  if (minutesToAdd <= 0) return new Date(start.getTime());
  const holidays = new Set(holidayList?.dates || []);
  let remaining = minutesToAdd;
  const cursor = new Date(start.getTime());
  cursor.setSeconds(0, 0);

  // Safety guard: max 365 days scan
  for (let dayGuard = 0; dayGuard < 365 && remaining > 0; dayGuard++) {
    const intervals = getWorkingIntervalsForDate(cursor, sla, holidays);
    const currentMin = cursor.getHours() * 60 + cursor.getMinutes();

    for (const [intStart, intEnd] of intervals) {
      if (currentMin >= intEnd) continue;
      const effectiveStart = Math.max(currentMin, intStart);
      const available = intEnd - effectiveStart;
      if (available >= remaining) {
        const result = new Date(cursor.getTime());
        result.setHours(Math.floor((effectiveStart + remaining) / 60), (effectiveStart + remaining) % 60, 0, 0);
        return result;
      }
      remaining -= available;
    }

    // Move to next day 00:00
    cursor.setDate(cursor.getDate() + 1);
    cursor.setHours(0, 0, 0, 0);
  }

  return cursor;
}

/**
 * Computes elapsed business seconds between `start` and `end`.
 */
export function calcElapsedBusinessSeconds(
  start: Date,
  end: Date,
  sla?: SLAPolicy,
  holidayList?: HolidayList
): number {
  if (end.getTime() <= start.getTime()) return 0;
  if (!sla) {
    return Math.floor((end.getTime() - start.getTime()) / 1000);
  }

  const holidays = new Set(holidayList?.dates || []);
  let totalMinutes = 0;
  const cursor = new Date(start.getTime());
  cursor.setSeconds(0, 0);
  const endDayTime = end.getTime();

  for (let dayGuard = 0; dayGuard < 365 && cursor.getTime() < endDayTime; dayGuard++) {
    const intervals = getWorkingIntervalsForDate(cursor, sla, holidays);
    const dayStartMin = cursor.getHours() * 60 + cursor.getMinutes();
    const isSameDay = toDateKey(cursor) === toDateKey(end);
    const dayEndLimitMin = isSameDay ? end.getHours() * 60 + end.getMinutes() : 24 * 60;

    for (const [intStart, intEnd] of intervals) {
      const s = Math.max(dayStartMin, intStart);
      const e = Math.min(dayEndLimitMin, intEnd);
      if (e > s) totalMinutes += e - s;
    }

    if (isSameDay) break;
    cursor.setDate(cursor.getDate() + 1);
    cursor.setHours(0, 0, 0, 0);
  }

  return totalMinutes * 60;
}

export function computeInitialSLATimestamps(
  createdAt: Date,
  priorityId: string,
  sla?: SLAPolicy,
  holidayList?: HolidayList
): { responseBy?: string; resolutionBy?: string } {
  if (!sla || !sla.enabled) return {};
  const target = sla.priorityTargets.find((t) => t.priorityId === priorityId);
  if (!target) return {};
  return {
    responseBy: addBusinessMinutes(createdAt, target.responseMinutes, sla, holidayList).toISOString(),
    resolutionBy: addBusinessMinutes(createdAt, target.resolutionMinutes, sla, holidayList).toISOString(),
  };
}
