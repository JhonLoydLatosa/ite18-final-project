// Cancellation policy (frontend rule, data kept in the JSON Server mock API).
// If a user cancels 3 rides in a row within 2 hours, the account is suspended for 48 hours.
// A completed ride in between breaks the streak.
// Adjust these values to change the cancellation policy durations.
export const CANCELLATION_LIMIT = 3
export const CANCELLATION_WINDOW_MS = 2 * 60 * 60 * 1000
export const BAN_DURATION_MS = 48 * 60 * 60 * 1000

export interface CancellationEvent {
  type: 'cancelled' | 'completed' | 'banned' | 'restricted'
  at: string
  cancelledAt?: string
  userId?: string
  userRole?: 'passenger' | 'driver'
  role?: 'passenger' | 'driver'
}

export interface CancellationEvaluation {
  banned: boolean
  // Consecutive cancellations inside the window, counted from the newest one.
  count: number
}

// `eventsNewestFirst` must be sorted from the newest event to the oldest.
export function evaluateCancellations(eventsNewestFirst: CancellationEvent[]): CancellationEvaluation {
  const streak: number[] = []
  for (const event of eventsNewestFirst) {
    if (event.type !== 'cancelled') break
    const time = Date.parse(event.cancelledAt || event.at)
    if (!Number.isFinite(time)) break
    streak.push(time)
  }
  if (!streak.length) return { banned: false, count: 0 }

  const newest = streak[0]!
  let count = 0
  for (const time of streak) {
    if (newest - time > CANCELLATION_WINDOW_MS) break
    count += 1
  }
  return { banned: count >= CANCELLATION_LIMIT, count }
}

export const CANCELLATION_WARNING =
  'Warning: one more cancellation within 2 hours will temporarily restrict booking privileges for 48 hours.'

export function formatBanRemaining(until: string, now = Date.now()): string {
  const remaining = Date.parse(until) - now
  if (!Number.isFinite(remaining) || remaining <= 0) return 'less than a minute'
  const totalMinutes = Math.ceil(remaining / 60000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `${minutes} minute${minutes === 1 ? '' : 's'}`
  return `${hours} hour${hours === 1 ? '' : 's'} ${minutes} minute${minutes === 1 ? '' : 's'}`
}
