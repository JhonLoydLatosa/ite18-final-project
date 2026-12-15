import type { ActiveUser } from '~/stores/auth'
import type { PassengerRide } from '~/stores/passenger-ride'

export async function ensurePassengerRideRequest(ride: PassengerRide, passenger: ActiveUser) {
  const api = useApi()
  const existing = await api<Array<{ id: string }>>(
    `/requests?passengerRideId=${encodeURIComponent(ride.id)}`
  )
  if (existing.length) return

  await api('/requests', {
    method: 'POST',
    body: {
      id: `PASSENGER-${ride.id}`,
      passengerRideId: ride.id,
      passenger: passenger.fullName,
      passengerPhone: passenger.phone || 'Not provided',
      initials: passenger.firstName.charAt(0).toUpperCase() || 'P',
      avatarTone: '#E8ECEB',
      pickupName: ride.pickup.label,
      destinationName: ride.destination.label,
      pickup: [ride.pickup.latitude, ride.pickup.longitude],
      destination: [ride.destination.latitude, ride.destination.longitude],
      distanceKm: ride.distanceMeters / 1000,
      estimatedFare: ride.estimatedFare,
      receivedAt: 'Just now',
      paymentMethod: ride.paymentMethod,
      status: 'requested'
    }
  })
}
