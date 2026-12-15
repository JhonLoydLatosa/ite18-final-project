// Records ride cancellations in the mock API and applies the ban rule
// (see utils/cancellationPolicy.ts). Failures never block a cancellation.
export type CancellationOutcome =
  | { status: 'ok' }
  | { status: 'warning' }
  | { status: 'banned'; until: string }

export const useCancellationPolicy = () => {
  const auth = useAuthStore()
  const api = useApi()

  async function logEvent(
    type: CancellationEvent['type'],
    rideId: string,
    reason = '',
    description?: string,
    evidenceImage?: string
  ) {
    const user = auth.user
    if (!user?.id) return
    await api('/cancellations', {
      method: 'POST',
      body: {
        userId: user.id,
        role: user.role,
        type,
        rideId,
        reason,
        description: description?.trim() || null,
        evidenceImage: evidenceImage || null,
        at: new Date().toISOString()
      }
    })
  }

  async function recordCancellation(payload: {
    rideId: string
    reason: string
    description?: string
    evidenceImage?: string
  }): Promise<CancellationOutcome> {
    const user = auth.user
    if (!user?.id) {
      if (payload.evidenceImage) throw new Error('Sign in before submitting cancellation evidence.')
      return { status: 'ok' }
    }

    // A driver cancelling because the passenger did not show up is not counted.
    if (user.role === 'driver' && payload.reason === 'Passenger No-Show') return { status: 'ok' }

    try {
      await logEvent('cancelled', payload.rideId, payload.reason, payload.description, payload.evidenceImage)
      const recent = await api<CancellationEvent[]>(
        `/cancellations?userId=${encodeURIComponent(user.id)}&_sort=at&_order=desc&_limit=${CANCELLATION_LIMIT + 2}`
      )
      const result = evaluateCancellations(recent)

      if (result.banned) {
        const until = new Date(Date.now() + BAN_DURATION_MS).toISOString()
        await api(`/users/${encodeURIComponent(user.id)}`, { method: 'PATCH', body: { bannedUntil: until } })
        await logEvent('banned', payload.rideId)
        auth.logout()
        return { status: 'banned', until }
      }
      if (result.count === CANCELLATION_LIMIT - 1) return { status: 'warning' }
    } catch {
      if (payload.evidenceImage) throw new Error('Cancellation evidence could not be saved.')
      // The mock API is unreachable: keep the cancellation, skip the ban check.
    }
    return { status: 'ok' }
  }

  // A completed ride ends the streak of consecutive cancellations.
  async function recordCompletion(rideId: string) {
    try {
      await logEvent('completed', rideId)
    } catch {
      // Ignore: the ride is already completed.
    }
  }

  return { recordCancellation, recordCompletion }
}
