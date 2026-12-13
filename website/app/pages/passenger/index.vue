<script setup lang="ts">
import 'leaflet/dist/leaflet.css'
import { BUTUAN_CITY_BOUNDS, isWithinButuanCity, type ButuanPlace } from '~/composables/useButuanPlaces'
import { estimatePassengerFare } from '~/utils/fare'

useHead({
  title: 'Book a Ride - SAKAY'
})

const bookingError = ref('')
const isBooking = ref(false)
const searchDestination = ref('')
const destinationSearchQuery = ref<ButuanPlace | null>(null)
const destinationSearchResults = ref<ButuanPlace[]>([])
const destinationSearchStatus = ref('')
const isSearchingDestination = ref(false)
const mapElement = ref<HTMLElement | null>(null)
const isLocating = ref(true)
const locationError = ref('')
const authStore = useAuthStore()
const rideStore = usePassengerRideStore()
const router = useRouter()
const passengerNotice = useState('sakay-passenger-ride-notice', () => '')
const passengerName = computed(
  () => authStore.user?.firstName || 'Passenger'
)
const popularDestinations = [
  { name: 'CSU', distanceKm: 7 },
  { name: 'Robinsons Mall', distanceKm: 3.2 },
  { name: 'SM', distanceKm: 1.7 }
]

let map: import('leaflet').Map | null = null
let leaflet: typeof import('leaflet') | null = null
let locationMarker: import('leaflet').Marker | null = null
let pickupMarker: import('leaflet').CircleMarker | null = null
let destinationMarker: import('leaflet').CircleMarker | null = null
let routeLine: import('leaflet').Polyline | null = null
let watchId: number | null = null
let hasCenteredOnLocation = false
let placeSearchRequest: AbortController | null = null

onMounted(async () => {
  if (!mapElement.value) return

  leaflet = await import('leaflet')
  map = leaflet.map(mapElement.value, {
    zoomControl: false,
    maxBounds: [
      [BUTUAN_CITY_BOUNDS.south, BUTUAN_CITY_BOUNDS.west],
      [BUTUAN_CITY_BOUNDS.north, BUTUAN_CITY_BOUNDS.east]
    ],
    maxBoundsViscosity: 1
  }).setView([8.9475, 125.5406], 13)

  leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
  }).addTo(map)

  const driverIcon = leaflet.divIcon({
    className: 'live-location-marker',
    html: '<span></span>',
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  })

  if (navigator.geolocation) {
    watchId = navigator.geolocation.watchPosition(
      (position) => {
        const lat = position.coords.latitude
        const lng = position.coords.longitude

        if (!isWithinButuanCity(lat, lng)) {
          isLocating.value = false
          locationError.value = 'Live tracking is available only in Butuan City.'
          return
        }

        isLocating.value = false
        locationError.value = ''
        if (!hasCenteredOnLocation) {
          map?.setView([lat, lng], 15)
          hasCenteredOnLocation = true
        }

        if (!locationMarker) {
          locationMarker = L.marker([lat, lng], { icon: driverIcon })
            .addTo(map!)
            .bindPopup('Your live location')
        } else {
          locationMarker.setLatLng([lat, lng])
        }
      },
      () => {
        isLocating.value = false
        locationError.value = 'Location unavailable'
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 10000
      }
    )
  } else {
    isLocating.value = false
    locationError.value = 'Location unavailable'
  }
})

onBeforeUnmount(() => {
  if (watchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(watchId)
  }
  map?.stop()
  map?.remove()
  map = null
})

async function searchDestinationNow() {
  const query = searchDestination.value.trim()
  if (query.length < 3) {
    destinationSearchResults.value = []
    destinationSearchStatus.value = 'Enter at least 3 characters to search.'
    return
  }

  placeSearchRequest?.abort()
  const controller = new AbortController()
  placeSearchRequest = controller
  isSearchingDestination.value = true
  destinationSearchResults.value = []
  destinationSearchStatus.value = 'Searching places in Butuan City...'

  try {
    const results = await searchButuanPlaces(query, controller.signal)
    if (placeSearchRequest !== controller) return
    destinationSearchResults.value = results
    destinationSearchStatus.value = results.length
      ? ''
      : 'No matching places found in Butuan City.'
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    destinationSearchStatus.value = error instanceof Error
      ? error.message
      : 'Unable to search places. Please try again.'
  } finally {
    if (placeSearchRequest === controller) isSearchingDestination.value = false
  }
}

function clearPlaceSearch() {
  placeSearchRequest?.abort()
  placeSearchRequest = null
  destinationSearchResults.value = []
  destinationSearchStatus.value = ''
  isSearchingDestination.value = false
  destinationSearchQuery.value = null
}

function selectMapPlace(place: ButuanPlace) {
  searchDestination.value = place.name
  destinationSearchQuery.value = place
  destinationSearchResults.value = []
  destinationSearchStatus.value = ''

  if (!map || !leaflet) return

  destinationMarker?.remove()
  destinationMarker = leaflet.circleMarker(
    [place.latitude, place.longitude],
    { radius: 8, color: '#FFFFFF', weight: 3, fillColor: '#202020', fillOpacity: 1 }
  ).addTo(map).bindPopup(place.label)
  map.setView([place.latitude, place.longitude], 16)
  destinationMarker.openPopup()
}

async function handleBookRide(payload: {
  pickup: { label: string; latitude: number; longitude: number }
  destination: { label: string; latitude: number; longitude: number }
}) {
  bookingError.value = ''
  isBooking.value = true

  try {
    const url = new URL(
      `https://router.project-osrm.org/route/v1/driving/${payload.pickup.longitude},${payload.pickup.latitude};${payload.destination.longitude},${payload.destination.latitude}`
    )
    url.searchParams.set('overview', 'full')
    url.searchParams.set('geometries', 'geojson')
    url.searchParams.set('steps', 'false')

    const response = await fetch(url)
    if (!response.ok) throw new Error(`Route request failed (${response.status}).`)

    const result = await response.json() as {
      code: string
      routes?: Array<{
        distance: number
        geometry: { coordinates: [number, number][] }
      }>
    }
    const route = result.routes?.[0]
    if (result.code !== 'Ok' || !route) {
      throw new Error('No drivable route was found between those Butuan City locations.')
    }

    const routePoints = route.geometry.coordinates.map(
      ([lng, lat]) => [lat, lng] as [number, number]
    )
    if (routePoints.some(([lat, lng]) => !isWithinButuanCity(lat, lng))) {
      throw new Error('This route goes outside the Butuan City service area.')
    }

    if (!map) throw new Error('The map is not ready yet. Please try again.')
    const L = await import('leaflet')
    routeLine?.remove()
    pickupMarker?.remove()
    destinationMarker?.remove()

    routeLine = L.polyline(routePoints, {
      color: '#E60000',
      weight: 5,
      opacity: 0.9
    }).addTo(map)
    pickupMarker = L.circleMarker(
      [payload.pickup.latitude, payload.pickup.longitude],
      { radius: 8, color: '#FFFFFF', weight: 3, fillColor: '#F47B38', fillOpacity: 1 }
    ).addTo(map).bindPopup('Pickup')
    destinationMarker = L.circleMarker(
      [payload.destination.latitude, payload.destination.longitude],
      { radius: 8, color: '#FFFFFF', weight: 3, fillColor: '#202020', fillOpacity: 1 }
    ).addTo(map).bindPopup('Destination')

    map.fitBounds(routeLine.getBounds(), {
      padding: [40, 40],
      maxZoom: 16,
      animate: false
    })
    rideStore.createDraft({
      pickup: payload.pickup,
      pickupEntryRequired: false,
      destination: payload.destination,
      distanceMeters: route.distance,
      routePoints
    })
    await router.push('/passenger/booking')
  } catch (error) {
    bookingError.value = error instanceof Error
      ? error.message
      : 'Unable to calculate the route. Please try again.'
  } finally {
    isBooking.value = false
  }
}
</script>

<template>
  <main class="passenger-page">
    <div class="passenger-content">
      <RestrictionNotice />
      <header class="welcome-header">
        <h1>Good day, {{ passengerName }}!</h1>
        <p>Where are you going today?</p>
      </header>

      <p v-if="passengerNotice" class="ride-notice" role="status">
        {{ passengerNotice }}
        <button type="button" aria-label="Dismiss cancellation message" @click="passengerNotice = ''">×</button>
      </p>

      <div class="booking-overview">
        <section class="booking-panel" aria-label="Book a ride">
          <PassengerRideRequestForm
            :loading="isBooking"
            :initial-destination="destinationSearchQuery"
            @book-ride="handleBookRide"
          />
          <p v-if="bookingError" class="booking-error" role="alert">
            {{ bookingError }}
          </p>
        </section>

        <div class="map-shell">
          <form class="search-bar" role="search" @submit.prevent="searchDestinationNow">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l5 5" />
            </svg>
            <input
              v-model="searchDestination"
              type="search"
              placeholder="Search Destination"
              aria-label="Search destination in Butuan City"
              @input="clearPlaceSearch"
            />
            <button type="submit" :disabled="isSearchingDestination" aria-label="Search">
              {{ isSearchingDestination ? 'Searching' : 'Search' }}
            </button>
          </form>

          <ul
            v-if="destinationSearchResults.length"
            class="map-search-results"
            role="listbox"
            aria-label="Place search results"
          >
            <li
              v-for="place in destinationSearchResults"
              :key="`${place.latitude},${place.longitude}`"
            >
              <button type="button" role="option" @click="selectMapPlace(place)">
                <strong>{{ place.name }}</strong>
                <span>{{ place.address || place.label }}</span>
                <small>{{ place.latitude.toFixed(5) }}, {{ place.longitude.toFixed(5) }} · Butuan City</small>
              </button>
            </li>
          </ul>
          <p v-if="destinationSearchStatus" class="map-search-status" role="status">
            {{ destinationSearchStatus }}
          </p>

          <div ref="mapElement" class="live-map" aria-label="Live location map"></div>

          <p v-if="isLocating" class="location-status sr-only">Finding your location...</p>
          <p v-else-if="locationError" class="location-status">{{ locationError }}</p>
        </div>
      </div>

      <section class="popular-section" aria-labelledby="popular-heading">
        <h2 id="popular-heading">Popular Destination</h2>
        <div class="popular-grid">
          <NuxtLink
            v-for="destination in popularDestinations"
            :key="destination.name"
            to="/passenger/fares"
            class="popular-card"
          >
            <span class="destination-avatar" aria-hidden="true"></span>
            <span class="destination-name">{{ destination.name }}</span>
            <span class="destination-estimate">
              Est. ₱{{ estimatePassengerFare(destination.distanceKm).toFixed(2) }}
            </span>
          </NuxtLink>
        </div>
      </section>
    </div>

    <PassengerBottomNav active="home" />
  </main>
</template>

<style scoped>
.passenger-page {
  min-height: 100vh;
  width: 100%;
  background: #E5E7EB;
  color: #111111;
}

.passenger-content {
  width: 100%;
  max-width: 1500px;
  margin: 0 auto;
  padding: 1.5rem clamp(1rem, 2.4vw, 2.25rem);
}

.welcome-header {
  margin-bottom: 1.15rem;
}

.welcome-header h1 {
  margin-bottom: 0.25rem;
  font-family: 'Poppins', sans-serif;
  font-size: clamp(1.35rem, 2vw, 1.75rem);
  line-height: 1.25;
}

.welcome-header p {
  color: #4B5563;
  font-size: 0.92rem;
}

.booking-overview {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: stretch;
  gap: 1rem;
}

.booking-panel {
  min-width: 0;
}

.popular-section {
  margin-top: 1.25rem;
}

.popular-section h2 {
  margin: 0 0 0.7rem 0.2rem;
  color: #171717;
  font-family: 'Poppins', sans-serif;
  font-size: 1.08rem;
}

.popular-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.8rem;
}

.popular-card {
  min-height: 106px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 0.25rem;
  border-radius: 12px;
  background: #FFFFFF;
  padding: 0.85rem 1rem;
  color: #171717;
  text-decoration: none;
  transition: box-shadow 0.15s ease, transform 0.15s ease;
}

.popular-card:hover,
.popular-card:focus-visible {
  transform: translateY(-2px);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.1);
  outline: 2px solid #ED5000;
  outline-offset: 2px;
}

.destination-avatar {
  width: 29px;
  height: 29px;
  margin-bottom: 0.2rem;
  border-radius: 50%;
  background: #D9D9D9;
}

.destination-name {
  font-size: 0.88rem;
  font-weight: 600;
}

.destination-estimate {
  color: #ED5000;
  font-size: 0.74rem;
}

@media (min-width: 680px) {
  .passenger-content {
    padding-left: 0;
  }
}

.map-shell {
  position: relative;
  isolation: isolate;
  min-width: 0;
  min-height: 280px;
  height: 100%;
  background: #E7E9EA;
  overflow: hidden;
  border-radius: 14px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.search-bar {
  position: absolute;
  z-index: 1000;
  top: 22px;
  left: 50%;
  width: calc(100% - 2rem);
  max-width: 520px;
  height: 52px;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border: 1.5px solid #A4A4A4;
  border-radius: 28px;
  background: #FFFFFF;
  padding: 0 1.25rem;
  color: #111111;
  font-family: 'Inter', sans-serif;
  font-size: 1rem;
  text-align: left;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.search-bar svg {
  width: 22px;
  height: 22px;
  fill: none;
  stroke: #111111;
  stroke-width: 2;
  stroke-linecap: round;
}

.search-bar input {
  flex: 1;
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #111111;
  font: inherit;
  cursor: text;
}

.search-bar button {
  border: 0;
  border-radius: 18px;
  background: #ED5000;
  color: #FFFFFF;
  padding: 0.5rem 0.8rem;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}

.search-bar button:hover,
.search-bar button:focus-visible {
  background: #D44700;
  outline: 2px solid #ED5000;
  outline-offset: 2px;
}

.search-bar button:disabled {
  opacity: 0.7;
  cursor: wait;
}

.map-search-results {
  position: absolute;
  z-index: 1001;
  top: 82px;
  left: 50%;
  width: calc(100% - 2rem);
  max-width: 520px;
  max-height: min(45vh, 280px);
  transform: translateX(-50%);
  overflow-y: auto;
  border: 1px solid #D9D9D9;
  border-radius: 12px;
  background: #FFFFFF;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.16);
  list-style: none;
}

.map-search-results li + li {
  border-top: 1px solid #EEEEEE;
}

.map-search-results button {
  display: grid;
  width: 100%;
  gap: 0.18rem;
  border: 0;
  background: #FFFFFF;
  padding: 0.7rem 0.85rem;
  color: #222222;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.map-search-results button:hover,
.map-search-results button:focus-visible {
  background: #FFF4EE;
  outline: 0;
}

.map-search-results strong {
  font-size: 0.78rem;
}

.map-search-results span,
.map-search-results small {
  color: #555555;
  font-size: 0.68rem;
}

.map-search-status {
  position: absolute;
  z-index: 1001;
  top: 82px;
  left: 50%;
  max-width: calc(100% - 2rem);
  transform: translateX(-50%);
  border-radius: 16px;
  background: #FFFFFF;
  padding: 0.55rem 0.8rem;
  color: #444444;
  font-size: 0.72rem;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
}

.live-map {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
}

.location-status {
  position: absolute;
  z-index: 500;
  left: 50%;
  bottom: 12px;
  transform: translateX(-50%);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  color: #333333;
  padding: 0.45rem 0.75rem;
  font-size: 0.75rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
}

.booking-error {
  width: 100%;
  border-radius: 12px;
  background: #FEE2E2;
  color: #991B1B;
  padding: 0.75rem 1rem;
  text-align: center;
  font-size: 0.85rem;
  margin-top: 0.75rem;
}

.ride-notice {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  margin: 0 0 0.8rem;
  border-radius: 10px;
  background: #FFF4EE;
  padding: 0.7rem 0.8rem;
  color: #773410;
  font-size: 0.78rem;
}

.ride-notice button {
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 1.15rem;
  line-height: 1;
  cursor: pointer;
}

.location-status {
  max-width: calc(100% - 2rem);
  text-align: center;
}

:global(.live-location-marker) {
  border: 4px solid #FFFFFF;
  border-radius: 50%;
  background: #FF5A1F;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.25);
}

:global(.live-location-marker span) {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: #FF5A1F;
}

@media (max-width: 900px) {
  .booking-overview {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 0.7rem;
  }

  .popular-grid {
    gap: 0.75rem;
  }

  .popular-card {
    padding: 0.85rem;
  }

  .map-shell {
    min-height: 270px;
  }
}

@media (max-width: 680px) {
  .passenger-content {
    padding: 1rem 0.9rem 6rem;
  }

  .booking-overview {
    grid-template-columns: minmax(0, 1fr);
  }

  .map-shell {
    min-height: 270px;
    height: 300px;
  }

  .popular-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .popular-card {
    min-height: 88px;
  }
}
</style>
