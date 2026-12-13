import { BAN_DURATION_MS, CANCELLATION_LIMIT, evaluateCancellations } from '~/utils/cancellationPolicy'

export type CancellationOutcome =
  | { status: 'ok' }
  | { status: 'warning' }
  | { status: 'restricted'; until: string; startedAt: string }

export const useCancellationPolicy = () => {
  const auth = useAuthStore()
  const api = useApi()
  const restrictionFields = (record: any) => ({
    bannedUntil: record.bannedUntil,
    consecutiveCancellations: record.consecutiveCancellations ?? 0,
    isRestricted: record.isRestricted ?? false,
    restrictionReason: record.restrictionReason,
    restrictionStartedAt: record.restrictionStartedAt,
    restrictionExpiresAt: record.restrictionExpiresAt
  })

  async function refreshRestriction() {
    const user = auth.user
    if (!user?.id) return false
    const saved = await api<any>(`/users/${encodeURIComponent(user.id)}`)
    const expiresAt = saved.restrictionExpiresAt || saved.bannedUntil
    const restricted = Boolean(expiresAt && Date.parse(expiresAt) > Date.now())
    if (!restricted && saved.isRestricted) {
      const restored = await api<any>(`/users/${encodeURIComponent(user.id)}`, {
        method: 'PATCH',
        body: { isRestricted: false }
      })
      auth.updateRestriction({ ...restrictionFields(saved), ...restrictionFields(restored), isRestricted: false })
      return false
    }
    auth.updateRestriction(restrictionFields(saved))
    return restricted
  }

  async function recordCancellation(payload: {
    rideId: string
    reason: string
    description?: string
    evidenceImage?: string
  }): Promise<CancellationOutcome> {
    const user = auth.user
    if (!user?.id) throw new Error('Sign in before cancelling a booking.')
    const cancelledAt = new Date().toISOString()
    await api('/cancellations', {
      method: 'POST',
      body: {
        userId: user.id,
        userRole: user.role,
        role: user.role,
        type: 'cancelled',
        rideId: payload.rideId,
        reason: payload.reason,
        description: payload.description?.trim() || null,
        evidenceImage: payload.evidenceImage || null,
        at: cancelledAt,
        cancelledAt
      }
    })

    const events = await api<any[]>(`/cancellations?userId=${encodeURIComponent(user.id)}&_sort=at&_order=desc&_limit=10`)
    const result = evaluateCancellations(events)
    if (result.banned) {
      const savedUser = await api<any>(`/users/${encodeURIComponent(user.id)}`)
      const alreadyRestricted = Date.parse(savedUser.restrictionExpiresAt || '') > Date.now()
      if (alreadyRestricted) {
        auth.updateRestriction(restrictionFields(savedUser))
        return { status: 'restricted', until: savedUser.restrictionExpiresAt, startedAt: savedUser.restrictionStartedAt }
      }
      const restrictionExpiresAt = new Date(Date.now() + BAN_DURATION_MS).toISOString()
      const updated = await api<any>(`/users/${encodeURIComponent(user.id)}`, {
        method: 'PATCH',
        body: {
          consecutiveCancellations: result.count,
          isRestricted: true,
          restrictionReason: 'Three consecutive cancellations within two hours',
          restrictionStartedAt: cancelledAt,
          restrictionExpiresAt,
          bannedUntil: restrictionExpiresAt
        }
      })
      auth.updateRestriction(restrictionFields(updated))
      await api('/cancellations', {
        method: 'POST',
        body: { userId: user.id, userRole: user.role, role: user.role, type: 'restricted', rideId: payload.rideId, reason: 'Three consecutive cancellations within two hours', at: cancelledAt }
      })
      return { status: 'restricted', until: restrictionExpiresAt, startedAt: cancelledAt }
    }

    const current = await api<any>(`/users/${encodeURIComponent(user.id)}`)
    await api(`/users/${encodeURIComponent(user.id)}`, {
      method: 'PATCH',
      body: { consecutiveCancellations: result.count, isRestricted: false }
    })
    auth.updateRestriction({ ...restrictionFields(current), consecutiveCancellations: result.count, isRestricted: false })
    if (result.count === CANCELLATION_LIMIT - 1) return { status: 'warning' }
    return { status: 'ok' }
  }

  async function recordCompletion(rideId: string) {
    const user = auth.user
    if (!user?.id) return
    await api('/cancellations', {
      method: 'POST',
      body: { userId: user.id, userRole: user.role, role: user.role, type: 'completed', rideId, reason: '', at: new Date().toISOString() }
    })
    await api(`/users/${encodeURIComponent(user.id)}`, { method: 'PATCH', body: { consecutiveCancellations: 0 } })
    auth.updateRestriction({ consecutiveCancellations: 0 })
  }

  return { recordCancellation, recordCompletion, refreshRestriction }
}
