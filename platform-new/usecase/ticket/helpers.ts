import { TicketStatus, TicketPriority, Department } from '../../enums/ticket.enum';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value?: string | null) => !!value && UUID_REGEX.test(value);

export const assertUuid = (value: string | undefined | null, field: string, ValidationError: any) => {
  if (!value || !isUuid(value)) {
    throw new ValidationError(`${field} must be a valid UUID`);
  }
};

export const parseOptionalDate = (value: unknown, field: string, ValidationError: any) => {
  if (value === undefined || value === null || value === '') return undefined;
  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) {
    throw new ValidationError(`${field} is invalid`);
  }
  return date;
};

export const assertStringArray = (value: unknown, field: string, ValidationError: any) => {
  if (value === undefined || value === null) return;
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new ValidationError(`${field} must be an array of strings`);
  }
};

export const assertEnum = (value: unknown, allowedValues: string[], field: string, ValidationError: any) => {
  if (value === undefined || value === null) return;
  if (!allowedValues.includes(String(value))) {
    throw new ValidationError(`${field} is invalid`);
  }
};

export const TICKET_STATUS_VALUES = Object.values(TicketStatus);
export const TICKET_PRIORITY_VALUES = Object.values(TicketPriority);
export const TICKET_DEPARTMENT_VALUES = Object.values(Department);

const toValidDate = (value: unknown): Date | null => {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDuration = (seconds: number) => {
  const safe = Math.max(0, Math.floor(seconds));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  const parts: string[] = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (minutes) parts.push(`${minutes}m`);
  if (!parts.length || secs) parts.push(`${secs}s`);
  return parts.join(' ');
};

export const buildTicketStatusTiming = (
  ticket: {
    status: string;
    created_at: Date | string;
    resolved_at?: Date | string | null;
    status_history?: Array<{
      from_status: string | null;
      to_status: string;
      reason?: string | null;
      changed_by: string;
      changed_by_name?: string | null;
      changed_at: string;
    }>;
  },
  now: Date = new Date()
) => {
  const createdAt = toValidDate(ticket.created_at);
  if (!createdAt) {
    return {
      history: ticket.status_history ?? [],
      summary: {
        status_durations_seconds: {},
        status_durations_human: {},
        on_hold_seconds: 0,
        on_hold_human: '0s',
        current_status_age_seconds: 0,
        current_status_age_human: '0s',
        total_resolution_seconds: null,
        total_resolution_human: null,
        active_resolution_seconds: null,
        active_resolution_human: null,
      },
    };
  }

  const normalizedHistory = Array.isArray(ticket.status_history) ? [...ticket.status_history] : [];
  normalizedHistory.sort((a, b) => {
    const aTs = toValidDate(a.changed_at)?.getTime() ?? 0;
    const bTs = toValidDate(b.changed_at)?.getTime() ?? 0;
    return aTs - bTs;
  });

  if (!normalizedHistory.length) {
    normalizedHistory.push({
      from_status: null,
      to_status: String(ticket.status || 'open'),
      reason: null,
      changed_by: '',
      changed_by_name: null,
      changed_at: createdAt.toISOString(),
    });
  }

  const statusDurationsSeconds: Record<string, number> = {};
  const segments: Array<{ status: string; start: Date; end: Date }> = [];

  const history = normalizedHistory.map((entry, idx) => {
    const start = toValidDate(entry.changed_at) ?? (idx === 0 ? createdAt : now);
    const nextStart = normalizedHistory[idx + 1] ? toValidDate(normalizedHistory[idx + 1].changed_at) : null;
    const end = nextStart ?? now;

    const durationSeconds = Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000));
    const status = String(entry.to_status || 'open');
    statusDurationsSeconds[status] = (statusDurationsSeconds[status] ?? 0) + durationSeconds;
    segments.push({ status, start, end });

    return {
      ...entry,
      stayed_in_status_seconds: durationSeconds,
      stayed_in_status_human: formatDuration(durationSeconds),
    };
  });

  const resolvedAt =
    toValidDate(ticket.resolved_at) ??
    toValidDate(history.find((entry) => entry.to_status === 'resolved')?.changed_at);

  let totalResolutionSeconds: number | null = null;
  let activeResolutionSeconds: number | null = null;

  if (resolvedAt) {
    totalResolutionSeconds = Math.max(0, Math.floor((resolvedAt.getTime() - createdAt.getTime()) / 1000));
    let onHoldBeforeResolved = 0;

    for (const segment of segments) {
      if (segment.status !== 'on_hold') continue;
      const overlapStart = Math.max(segment.start.getTime(), createdAt.getTime());
      const overlapEnd = Math.min(segment.end.getTime(), resolvedAt.getTime());
      if (overlapEnd > overlapStart) {
        onHoldBeforeResolved += Math.floor((overlapEnd - overlapStart) / 1000);
      }
    }

    activeResolutionSeconds = Math.max(0, totalResolutionSeconds - onHoldBeforeResolved);
  }

  const currentStatusAgeSeconds = Math.max(
    0,
    Math.floor((now.getTime() - (toValidDate(history[history.length - 1]?.changed_at) ?? createdAt).getTime()) / 1000)
  );

  const statusDurationsHuman = Object.fromEntries(
    Object.entries(statusDurationsSeconds).map(([status, seconds]) => [status, formatDuration(seconds)])
  );

  return {
    history,
    summary: {
      status_durations_seconds: statusDurationsSeconds,
      status_durations_human: statusDurationsHuman,
      on_hold_seconds: statusDurationsSeconds.on_hold ?? 0,
      on_hold_human: formatDuration(statusDurationsSeconds.on_hold ?? 0),
      current_status_age_seconds: currentStatusAgeSeconds,
      current_status_age_human: formatDuration(currentStatusAgeSeconds),
      total_resolution_seconds: totalResolutionSeconds,
      total_resolution_human: totalResolutionSeconds !== null ? formatDuration(totalResolutionSeconds) : null,
      active_resolution_seconds: activeResolutionSeconds,
      active_resolution_human: activeResolutionSeconds !== null ? formatDuration(activeResolutionSeconds) : null,
    },
  };
};
