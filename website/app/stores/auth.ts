import { defineStore } from 'pinia'

export interface ActiveUser {
  firstName: string
  middleName?: string
  lastName: string
  fullName: string
  email: string
  phone: string
  memberSince: string
  defaultPaymentMethod: 'Cash' | 'Online'
  role: 'passenger' | 'driver'
  id?: string
  bannedUntil?: string
  consecutiveCancellations?: number
  isRestricted?: boolean
  restrictionReason?: string
  restrictionStartedAt?: string
  restrictionExpiresAt?: string
  driverId?: string
  verificationStatus?: 'pending' | 'approved' | 'rejected'
  submittedDocuments?: string[]
  motorcycleModel?: string
  motorcycleColor?: string
  plateNumber?: string
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<ActiveUser | null>(null)
  const token = ref('')
  const sessionStorageKey = 'sakay.auth-session.v1'

  function hydrateSession() {
    if (!import.meta.client || user.value) return
    try {
      const savedSession = sessionStorage.getItem(sessionStorageKey)
      if (savedSession) {
        const parsed = JSON.parse(savedSession) as { user?: ActiveUser; token?: string }
        if (
          parsed.user
          && ['passenger', 'driver'].includes(parsed.user.role)
          && typeof parsed.token === 'string'
        ) {
          user.value = parsed.user
          token.value = parsed.token
        }
      }
    } catch {
      try {
        sessionStorage.removeItem(sessionStorageKey)
      } catch {
        // Storage may be unavailable in private or restricted browser contexts.
      }
    }
  }

  if (import.meta.client) {
    hydrateSession()
    watch(
      [user, token],
      ([sessionUser, sessionToken]) => {
        try {
          if (sessionUser && sessionToken) {
            sessionStorage.setItem(sessionStorageKey, JSON.stringify({
              user: sessionUser,
              token: sessionToken
            }))
          } else {
            sessionStorage.removeItem(sessionStorageKey)
          }
        } catch {
          // Session persistence is optional and must not interrupt login or signup.
        }
      },
      { deep: true, flush: 'sync' }
    )
  }

  function setUserFromFullName(
    fullName: string,
    role: 'passenger' | 'driver' = 'passenger',
    email = '',
    phone = '',
    memberSince = new Date().toISOString()
  ) {
    const cleaned = fullName.trim()
    const parts = cleaned.split(/\s+/).filter(Boolean)
    const firstName = parts[0] || 'Passenger'
    const lastName = parts.length > 1 ? parts[parts.length - 1] : ''

    user.value = {
      firstName,
      lastName,
      fullName: cleaned || firstName,
      email,
      phone,
      memberSince,
      defaultPaymentMethod: 'Cash',
      role,
      driverId: role === 'driver'
        ? `D${String(Date.now() % 10000).padStart(4, '0')}`
        : undefined,
      verificationStatus: role === 'driver' ? 'pending' : undefined,
      submittedDocuments: role === 'driver' ? [] : undefined
    }
  }

  function setUserFromParts(payload: {
    firstName: string
    middleName?: string
    lastName: string
    email?: string
    phone?: string
    memberSince?: string
    defaultPaymentMethod?: 'Cash' | 'Online'
    role?: 'passenger' | 'driver'
  }) {
    const firstName = payload.firstName.trim() || 'Passenger'
    const middleName = payload.middleName?.trim() || ''
    const lastName = payload.lastName.trim() || ''
    const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ')

    user.value = {
      firstName,
      middleName,
      lastName,
      fullName,
      email: payload.email?.trim() || '',
      phone: payload.phone?.trim() || '',
      memberSince: payload.memberSince || new Date().toISOString(),
      defaultPaymentMethod: payload.defaultPaymentMethod || 'Cash',
      role: payload.role || 'passenger'
    }
  }

  function updatePersonalInfo(payload: { fullName: string; email: string; phone: string }) {
    if (!user.value) return

    const cleanedName = payload.fullName.trim() || 'Passenger'
    const nameParts = cleanedName.split(/\s+/).filter(Boolean)
    user.value.firstName = nameParts[0] || 'Passenger'
    user.value.middleName = nameParts.length > 2 ? nameParts.slice(1, -1).join(' ') : undefined
    user.value.lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] || '' : ''
    user.value.fullName = cleanedName
    user.value.email = payload.email.trim()
    user.value.phone = payload.phone.trim()
  }

  // Sign in through the mock API, then store the user and token.
  async function login(
    identifier: string,
    password: string,
    role: 'passenger' | 'driver'
  ) {
    const api = useApi()
    const res = await api<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: { identifier, password, role }
    })
    applySession(res)
  }

  // Create an account through the mock API, then store the user and token.
  async function register(payload: {
    fullName: string
    phone: string
    email: string
    password: string
    role: 'passenger' | 'driver'
  }) {
    const api = useApi()
    const res = await api<{ token: string; user: any }>('/auth/register', {
      method: 'POST',
      body: payload,
      timeout: 15000
    })
    applySession(res)
  }

  function applySession(res: { token: string; user: any }) {
    token.value = res.token
    setUserFromFullName(
      res.user.fullName,
      res.user.role,
      res.user.email,
      res.user.phone
    )
    if (user.value) user.value.id = res.user.id
    if (user.value) Object.assign(user.value, {
      bannedUntil: res.user.bannedUntil,
      consecutiveCancellations: res.user.consecutiveCancellations ?? 0,
      isRestricted: res.user.isRestricted ?? false,
      restrictionReason: res.user.restrictionReason,
      restrictionStartedAt: res.user.restrictionStartedAt,
      restrictionExpiresAt: res.user.restrictionExpiresAt
    })
    if (user.value?.role === 'driver' && res.user.verificationStatus) {
      user.value.verificationStatus = res.user.verificationStatus
    }
  }

  function logout() {
    user.value = null
    token.value = ''
  }

  function updateRestriction(payload: Partial<ActiveUser>) {
    if (!user.value) return
    Object.assign(user.value, payload)
  }

  function setDriverVehicle(payload: {
    motorcycleModel: string
    motorcycleColor: string
    plateNumber: string
    submittedDocuments?: string[]
  }) {
    if (user.value?.role !== 'driver') return

    user.value.motorcycleModel = payload.motorcycleModel
    user.value.motorcycleColor = payload.motorcycleColor
    user.value.plateNumber = payload.plateNumber
    user.value.submittedDocuments = payload.submittedDocuments ?? []
  }

  return {
    user,
    token,
    setUserFromFullName,
    setUserFromParts,
    updatePersonalInfo,
    hydrateSession,
    login,
    register,
    setDriverVehicle,
    updateRestriction,
    logout
  }
})
