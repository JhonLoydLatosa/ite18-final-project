const BASE_FARE = 50
const BASE_FARE_DISTANCE_KM = 2
const NEXT_TIER_RATE_PER_KM = 10
const NEXT_TIER_DISTANCE_KM = 7
const LONG_DISTANCE_RATE_PER_KM = 15

export function estimatePassengerFare(distanceKm: number): number {
  const distanceAfterBaseFare = Math.max(distanceKm - BASE_FARE_DISTANCE_KM, 0)
  const distanceInNextTier = Math.min(distanceAfterBaseFare, NEXT_TIER_DISTANCE_KM)
  const distanceInLongDistanceTier = Math.max(
    distanceAfterBaseFare - NEXT_TIER_DISTANCE_KM,
    0
  )

  return BASE_FARE
    + distanceInNextTier * NEXT_TIER_RATE_PER_KM
    + distanceInLongDistanceTier * LONG_DISTANCE_RATE_PER_KM
}
