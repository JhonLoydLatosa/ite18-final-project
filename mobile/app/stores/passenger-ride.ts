import { defineStore } from 'pinia'
import { estimatePassengerFare } from '~/utils/fare'

export interface RidePlace {
  label: string
  latitude: number
  longitude: number
}

export type RideStatus =
  | 'draft'
  | 'requested'
  | 'accepted'
  | 'arrived'
  | 'ongoing'
  | 'completed'
  | 'cancelled'

export type PaymentMethod = 'Cash' | 'Online'

const rideStatuses: RideStatus[] = [
  'draft',
  'requested',
  'accepted',
  'arrived',
  'ongoing',
  'completed',
  'cancelled'
]

export interface PassengerRide {
  id: string
  createdAt: string
  acceptedAt?: string
  arrivedAt?: string
  pickup: RidePlace
  pickupEntryRequired?: boolean
  destination: RidePlace
  paymentMethod: PaymentMethod
  paymentStatus: 'UNPAID' | 'PENDING' | 'PAID'
  distanceMeters: number
  estimatedFare: number
  routePoints: [number, number][]
  status: RideStatus
  cancelledBy?: 'passenger' | 'driver'
  cancellationReason?: string
  driver: {
    name: string
    vehicle: string
    plate: string
    rating: number
    etaMinutes: number
  } | null
  remainingDistanceMeters: number | null
  rating: number | null
  feedback: string
}

export const usePassengerRideStore = defineStore('passenger-ride', () => {
  const ride = ref<PassengerRide | null>(null)
  const rideHistory = ref<PassengerRide[]>([])
  const persistenceWarning = ref('')
  let hasHydrated = false

  const hasActiveRide = computed(() => (
    ride.value?.status === 'requested'
    || ride.value?.status === 'accepted'
    || ride.value?.status === 'arrived'
    || ride.value?.status === 'ongoing'
  ))

  const historyRides = computed(() => {
    const rides = [...rideHistory.value]
    const currentRide = ride.value

    if (currentRide?.status === 'completed' || currentRide?.status === 'cancelled') {
      const existingIndex = rides.findIndex((historyRide) => historyRide.id === currentRide.id)
      if (existingIndex === -1) rides.push(currentRide)
      else rides[existingIndex] = currentRide
    }

    return rides.sort((first, second) => (
      new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime()
    ))
  })

  function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null
  }

  function isRidePlace(value: unknown): value is RidePlace {
    if (!isRecord(value)) return false
    return typeof value.label === 'string'
      && typeof value.latitude === 'number'
      && Number.isFinite(value.latitude)
      && typeof value.longitude === 'number'
      && Number.isFinite(value.longitude)
  }

  function isRideDriver(
    value: unknown
  ): value is NonNullable<PassengerRide['driver']> {
    return isRecord(value)
      && typeof value.name === 'string'
      && typeof value.vehicle === 'string'
      && typeof value.plate === 'string'
      && typeof value.rating === 'number'
      && Number.isFinite(value.rating)
      && typeof value.etaMinutes === 'number'
      && Number.isFinite(value.etaMinutes)
  }

  function isPassengerRide(value: unknown): value is PassengerRide {
    if (!isRecord(value)) return false
    const routePoints = value.routePoints

    return typeof value.id === 'string'
      && typeof value.createdAt === 'string'
      && (value.acceptedAt === undefined || typeof value.acceptedAt === 'string')
      && (value.arrivedAt === undefined || typeof value.arrivedAt === 'string')
      && isRidePlace(value.pickup)
      && (value.pickupEntryRequired === undefined || typeof value.pickupEntryRequired === 'boolean')
      && isRidePlace(value.destination)
      && (value.paymentMethod === 'Cash' || value.paymentMethod === 'Online')
      && (value.paymentStatus === 'UNPAID'
        || value.paymentStatus === 'PENDING'
        || value.paymentStatus === 'PAID')
      && typeof value.distanceMeters === 'number'
      && Number.isFinite(value.distanceMeters)
      && value.distanceMeters > 0
      && typeof value.estimatedFare === 'number'
      && Number.isFinite(value.estimatedFare)
      && typeof value.status === 'string'
      && rideStatuses.some((status) => status === value.status)
      && (value.cancelledBy === undefined
        || value.cancelledBy === 'passenger'
        || value.cancelledBy === 'driver')
      && (value.cancellationReason === undefined || typeof value.cancellationReason === 'string')
      && Array.isArray(routePoints)
      && routePoints.length > 1
      && routePoints.every((point) => Array.isArray(point)
        && point.length === 2
        && typeof point[0] === 'number'
        && Number.isFinite(point[0])
        && typeof point[1] === 'number'
        && Number.isFinite(point[1]))
      && (value.driver === null || isRideDriver(value.driver))
      && (value.remainingDistanceMeters === null
        || (typeof value.remainingDistanceMeters === 'number'
          && Number.isFinite(value.remainingDistanceMeters)))
      && (value.rating === null
        || (typeof value.rating === 'number'
          && Number.isFinite(value.rating)
          && value.rating >= 1
          && value.rating <= 5))
      && typeof value.feedback === 'string'
  }

  function persistRide() {
    if (!import.meta.client) return

    try {
      if (ride.value) {
        sessionStorage.setItem('sakay.passenger-ride.v1', JSON.stringify(ride.value))
      } else {
        sessionStorage.removeItem('sakay.passenger-ride.v1')
      }
      persistenceWarning.value = ''
    } catch (error) {
      persistenceWarning.value = error instanceof Error
        ? `This ride could not be saved for page refresh: ${error.message}`
        : 'This ride could not be saved for page refresh.'
    }
  }

  function persistRideHistory() {
    if (!import.meta.client) return

    try {
      sessionStorage.setItem('sakay.passenger-ride-history.v1', JSON.stringify(rideHistory.value))
    } catch (error) {
      persistenceWarning.value = error instanceof Error
        ? `Ride history could not be saved for page refresh: ${error.message}`
        : 'Ride history could not be saved for page refresh.'
    }
  }

  function saveHistoryEntry(historyRide: PassengerRide) {
    const existingIndex = rideHistory.value.findIndex((entry) => entry.id === historyRide.id)
    if (existingIndex === -1) rideHistory.value.push(historyRide)
    else rideHistory.value[existingIndex] = historyRide
    persistRideHistory()
  }

  function hydrate() {
    if (!import.meta.client || hasHydrated || ride.value) return
    hasHydrated = true

    try {
      const savedRide = sessionStorage.getItem('sakay.passenger-ride.v1')
      if (savedRide) {
        const parsed: unknown = JSON.parse(savedRide)
        const restored: unknown = isRecord(parsed)
          ? {
              ...parsed,
              paymentStatus: parsed.status === 'completed'
                ? 'PAID'
                : parsed.paymentStatus ?? 'UNPAID'
            }
          : parsed
        if (!isPassengerRide(restored)) {
          sessionStorage.removeItem('sakay.passenger-ride.v1')
          persistenceWarning.value = 'Saved ride details are invalid. Please start a new booking.'
        } else {
          ride.value = restored
        }
      }
    } catch (error) {
      persistenceWarning.value = error instanceof Error
        ? `Saved ride details could not be restored: ${error.message}`
        : 'Saved ride details could not be restored.'
    }

    try {
      const savedHistory = sessionStorage.getItem('sakay.passenger-ride-history.v1')
      if (!savedHistory) return

      const parsedHistory: unknown = JSON.parse(savedHistory)
      if (!Array.isArray(parsedHistory)) {
        sessionStorage.removeItem('sakay.passenger-ride-history.v1')
        persistenceWarning.value = 'Saved ride history is invalid and has been cleared.'
        return
      }

      const restoredHistory = parsedHistory.map((entry) => {
        if (!isRecord(entry)) return entry
        return {
          ...entry,
          paymentStatus: entry.status === 'completed'
            ? 'PAID'
            : entry.paymentStatus ?? 'UNPAID'
        }
      })
      if (
        !restoredHistory.every((entry) => isPassengerRide(entry)
          && (entry.status === 'completed' || entry.status === 'cancelled'))
      ) {
        sessionStorage.removeItem('sakay.passenger-ride-history.v1')
        persistenceWarning.value = 'Saved ride history is invalid and has been cleared.'
        return
      }

      rideHistory.value = restoredHistory
    } catch (error) {
      persistenceWarning.value = error instanceof Error
        ? `Saved ride history could not be restored: ${error.message}`
        : 'Saved ride history could not be restored.'
    }
  }

  function createDraft(payload: {
    pickup: RidePlace
    pickupEntryRequired: boolean
    destination: RidePlace
    distanceMeters: number
    routePoints: [number, number][]
  }) {
    const previousRide = ride.value
    ride.value = {
      id: `${Date.now()}`,
      createdAt: new Date().toISOString(),
      pickup: payload.pickup,
      pickupEntryRequired: payload.pickupEntryRequired,
      destination: payload.destination,
      paymentMethod: 'Cash',
      paymentStatus: 'UNPAID',
      distanceMeters: payload.distanceMeters,
      estimatedFare: estimatePassengerFare(payload.distanceMeters / 1000),
      routePoints: payload.routePoints,
      status: 'draft',
      driver: null,
      remainingDistanceMeters: null,
      rating: null,
      feedback: ''
    }
    persistRide()
    if (previousRide?.status === 'completed' || previousRide?.status === 'cancelled') {
      saveHistoryEntry(previousRide)
    }
  }

  function setPaymentMethod(paymentMethod: PaymentMethod) {
    if (ride.value?.status === 'draft') {
      ride.value.paymentMethod = paymentMethod
      persistRide()
    }
  }

  function updateDraftRoute(payload: {
    pickup: RidePlace
    distanceMeters: number
    routePoints: [number, number][]
  }) {
    if (
      ride.value?.status !== 'draft'
      || !Number.isFinite(payload.distanceMeters)
      || payload.distanceMeters <= 0
      || payload.routePoints.length < 2
    ) return false

    ride.value.pickup = payload.pickup
    ride.value.pickupEntryRequired = false
    ride.value.distanceMeters = payload.distanceMeters
    ride.value.estimatedFare = estimatePassengerFare(payload.distanceMeters / 1000)
    ride.value.routePoints = payload.routePoints
    persistRide()
    return true
  }

  function confirmBooking() {
    if (ride.value?.status !== 'draft') return false
    ride.value.status = 'requested'
    persistRide()
    return true
  }

  function updateRideStatusFromDriver(
    rideId: string,
    status: Extract<RideStatus, 'accepted' | 'arrived' | 'ongoing' | 'completed'>
  ) {
    if (!ride.value || ride.value.id !== rideId) return false

    ride.value.status = status
    if (status === 'accepted' && !ride.value.acceptedAt) {
      ride.value.acceptedAt = new Date().toISOString()
    }
    if (status === 'arrived') ride.value.arrivedAt = new Date().toISOString()
    if (status === 'completed') ride.value.paymentStatus = 'PAID'
    persistRide()
    if (status === 'completed') saveHistoryEntry(ride.value)
    return true
  }

  function markRidePaymentPaid(rideId: string) {
    if (
      !ride.value
      || ride.value.id !== rideId
      || ride.value.status !== 'completed'
    ) return false

    ride.value.paymentStatus = 'PAID'
    persistRide()
    saveHistoryEntry(ride.value)
    return true
  }

  function advanceRideProgress() {
    if (!ride.value) return

    switch (ride.value.status) {
      case 'requested':
        ride.value.status = 'accepted'
        ride.value.acceptedAt = new Date().toISOString()
        ride.value.driver = {
          name: 'Zedrick Dagdag',
          vehicle: 'Honda Click 150',
          plate: 'WA-02896',
          rating: 4.9,
          etaMinutes: 10
        }
        break
      case 'accepted':
        ride.value.status = 'arrived'
        ride.value.arrivedAt = new Date().toISOString()
        break
      case 'arrived':
        ride.value.status = 'ongoing'
        ride.value.remainingDistanceMeters = ride.value.distanceMeters
        break
      case 'ongoing':
        ride.value.status = 'completed'
        ride.value.paymentStatus = 'PAID'
        ride.value.remainingDistanceMeters = 0
        break
    }
    persistRide()
    if (ride.value.status === 'completed') saveHistoryEntry(ride.value)
  }

  function cancelRide(
    cancellationReason: string,
    cancelledBy: 'passenger' | 'driver' = 'passenger'
  ) {
    const cancellableStatuses = cancelledBy === 'driver'
      ? ['requested', 'accepted', 'arrived', 'ongoing']
      : ['requested', 'accepted', 'arrived']
    if (
      !ride.value
      || !cancellableStatuses.includes(ride.value.status)
      || !cancellationReason.trim()
    ) return false

    ride.value.status = 'cancelled'
    ride.value.cancelledBy = cancelledBy
    ride.value.cancellationReason = cancellationReason.trim()
    persistRide()
    saveHistoryEntry(ride.value)
    return true
  }

  function submitFeedback(rating: number, feedback: string) {
    if (ride.value?.status !== 'completed' || ride.value.paymentStatus !== 'PAID') return false
    ride.value.rating = rating
    ride.value.feedback = feedback.trim()
    persistRide()
    saveHistoryEntry(ride.value)
    return true
  }

  function clearRide() {
    const previousRide = ride.value
    ride.value = null
    persistRide()
    if (previousRide?.status === 'completed' || previousRide?.status === 'cancelled') {
      saveHistoryEntry(previousRide)
    }
  }

  return {
    ride,
    hasActiveRide,
    historyRides,
    persistenceWarning,
    hydrate,
    createDraft,
    setPaymentMethod,
    updateDraftRoute,
    confirmBooking,
    updateRideStatusFromDriver,
    markRidePaymentPaid,
    advanceRideProgress,
    cancelRide,
    submitFeedback,
    clearRide
  }
})
