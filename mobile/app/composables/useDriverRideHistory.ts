import type { DriverCurrentRide, DriverHistoryTrip } from '~/types/driver'

export const useDriverRideHistory = () => {
  const api = useApi()
  const auth = useAuthStore()

  async function save(ride: DriverCurrentRide, status: DriverHistoryTrip['status'], reason?: string) {
    const user = auth.user
    if (user?.role !== 'driver' || !user.id) throw new Error('Driver session is required to save ride history.')

    const id = `DRV-${user.id}-${ride.passengerRideId || ride.id}`
    const trip: DriverHistoryTrip & { driverId: string; rideId: string; cancellationReason?: string; completedAt?: string } = {
      id,
      rideId: ride.passengerRideId || ride.id,
      driverId: user.id,
      passenger: ride.passenger,
      initials: ride.initials,
      photoUrl: '',
      rating: null,
      pickupName: ride.pickupName,
      destinationName: ride.destinationName,
      pickup: ride.pickup,
      destination: ride.destination,
      date: new Date().toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }),
      fare: ride.estimatedFare,
      status,
      ...(status === 'Cancelled' ? { cancellationReason: reason || 'Not provided' } : { completedAt: new Date().toISOString() })
    }

    const records = await api<any[]>(`/trips?driverId=${encodeURIComponent(user.id)}`)
    const existing = records.find((record) => record.id === id)
    await api(existing ? `/trips/${encodeURIComponent(id)}` : '/trips', {
      method: existing ? 'PATCH' : 'POST',
      body: trip
    })
  }

  return { save }
}
