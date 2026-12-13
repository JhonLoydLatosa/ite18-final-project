import type { PaymentMethod } from '~/stores/passenger-ride'

export interface DriverHistoryTrip {
  id: string
  passenger: string
  initials: string
  photoUrl: string
  rating: number | null
  pickupName: string
  destinationName: string
  pickup: [number, number]
  destination: [number, number]
  date: string
  fare: number
  status: 'Completed' | 'Cancelled'
}

export interface IncomingDriverRideRequest {
  id: string
  passenger: string
  passengerPhone: string
  initials: string
  avatarTone: string
  pickupName: string
  destinationName: string
  pickup: [number, number]
  destination: [number, number]
  distanceKm: number
  estimatedFare: number
  receivedAt: string
  paymentMethod?: PaymentMethod
  passengerRideId?: string | null
}

export type DriverRideStatus = 'accepted' | 'arrived' | 'ongoing' | 'completed'

export interface DriverCurrentRide extends IncomingDriverRideRequest {
  status: DriverRideStatus
  acceptedAt?: string
  arrivedAt?: string
  cancellationReason?: string
  paymentMethod: PaymentMethod
  passengerRideId: string | null
  paymentStatus: 'UNPAID' | 'PENDING' | 'PAID'
}
