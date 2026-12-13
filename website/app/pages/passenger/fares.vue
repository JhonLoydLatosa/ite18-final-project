<script setup lang="ts">
import 'leaflet/dist/leaflet.css'
import { BUTUAN_CITY_BOUNDS, isWithinButuanCity } from '~/composables/useButuanPlaces'
import { estimatePassengerFare } from '~/utils/fare'

useHead({
  title: 'Passenger Fare Estimates - SAKAY'
})

interface Destination {
  id: string
  name: string
  category: 'students' | 'shopping' | 'parks'
  distanceKm: number | null
  latitude: number
  longitude: number
}

const destinationGroups = [
  { id: 'students', label: 'For Students' },
  { id: 'shopping', label: 'For Shoppers' },
  { id: 'parks', label: 'Parks & Recreation' }
] as const

const destinations = ref<Destination[]>([
  { id: 'csu', name: 'Caraga State University (CSU)', category: 'students', distanceKm: 7.0, latitude: 8.9563958, longitude: 125.5970272 },
  { id: 'fsuu', name: 'Father Saturnino Urios University (FSUU)', category: 'students', distanceKm: 0.6, latitude: 8.9481639, longitude: 125.5418283 },
  { id: 'sm-mall', name: 'SM City Butuan', category: 'shopping', distanceKm: 1.7, latitude: 8.9454876, longitude: 125.533729 },
  { id: 'gaisano-mall', name: 'Gaisano Mall Butuan', category: 'shopping', distanceKm: 1.4, latitude: 8.9439028, longitude: 125.5317232 },
  { id: 'robinsons-mall', name: 'Robinsons Place Butuan', category: 'shopping', distanceKm: 3.2, latitude: 8.9419817, longitude: 125.5199253 },
  { id: 'guingona-park', name: 'Guingona Park', category: 'parks', distanceKm: 0.6, latitude: 8.9477219, longitude: 125.5432187 }
])

const searchQuery = ref('')
const selectedDestination = ref<Destination | null>(null)
const selectedRoute = ref<{
  destinationId: string
  distanceMeters: number
  routePoints: [number, number][]
} | null>(null)
const selectionMessage = ref('')
const mapElement = ref<HTMLElement | null>(null)
const mapError = ref('')
const isRouting = ref(false)
const rideStore = usePassengerRideStore()
const router = useRouter()
const pickupLabel = ref('Butuan City center')
const filteredDestinationGroups = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return destinationGroups.map((group) => ({
    ...group,
    destinations: destinations.value.filter((destination) => {
      if (destination.category !== group.id) return false
      return !query
        || destination.name.toLowerCase().includes(query)
        || group.label.toLowerCase().includes(query)
    })
  })).filter((group) => group.destinations.length)
})

let map: import('leaflet').Map | null = null
let leaflet: typeof import('leaflet') | null = null
let pickupMarker: import('leaflet').CircleMarker | null = null
let destinationMarker: import('leaflet').CircleMarker | null = null
let routeLine: import('leaflet').Polyline | null = null
let watchId: number | null = null
let pickup: [number, number] = [8.9475, 125.5406]
let routeRequest: AbortController | null = null
let tableRequest: AbortController | null = null
let routedPickup: [number, number] | null = null
let tablePickup: [number, number] | null = null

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
  }).setView(pickup, 14)

  leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
  }).addTo(map)

  pickupMarker = leaflet.circleMarker(pickup, {
    radius: 7,
    color: '#FFFFFF',
    weight: 3,
    fillColor: '#171717',
    fillOpacity: 1
  }).addTo(map).bindPopup('Pickup area')

  if (navigator.geolocation) {
    watchId = navigator.geolocation.watchPosition(
      (position) => {
        const nextPickup: [number, number] = [
          position.coords.latitude,
          position.coords.longitude
        ]
        if (!isWithinButuanCity(nextPickup[0], nextPickup[1])) {
          mapError.value = 'Live pickup location is outside the Butuan City service area.'
          return
        }

        mapError.value = ''
        pickup = nextPickup
        pickupLabel.value = 'Current location'
        pickupMarker?.setLatLng(pickup)
        if (!tablePickup || distanceBetween(tablePickup, pickup) > 100) {
          tablePickup = pickup
          void refreshDestinationDistances(pickup)
        }
        if (
          selectedDestination.value
          && routedPickup
          && distanceBetween(routedPickup, pickup) > 100
        ) {
          void selectDestination(selectedDestination.value)
        }
      },
      () => {
        mapError.value = 'Location access is unavailable. Showing the Butuan City center.'
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 }
    )
  }
})

onBeforeUnmount(() => {
  routeRequest?.abort()
  tableRequest?.abort()
  if (watchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(watchId)
  }
  map?.stop()
  map?.remove()
  map = null
})

function distanceBetween(first: [number, number], second: [number, number]): number {
  const radians = (degrees: number) => degrees * Math.PI / 180
  const latitudeDifference = radians(second[0] - first[0])
  const longitudeDifference = radians(second[1] - first[1])
  const a = Math.sin(latitudeDifference / 2) ** 2
    + Math.cos(radians(first[0]))
    * Math.cos(radians(second[0]))
    * Math.sin(longitudeDifference / 2) ** 2

  return 6_371_000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

async function refreshDestinationDistances(origin: [number, number]) {
  tableRequest?.abort()
  const controller = new AbortController()
  tableRequest = controller

  const locations = destinations.value.map(
    (destination) => `${destination.longitude},${destination.latitude}`
  )
  const coordinates = [`${origin[1]},${origin[0]}`, ...locations].join(';')
  const url = new URL(`https://router.project-osrm.org/table/v1/driving/${coordinates}`)
  url.searchParams.set('sources', '0')
  url.searchParams.set('destinations', locations.map((_, index) => index + 1).join(';'))
  url.searchParams.set('annotations', 'distance')

  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw new Error(`Distance lookup failed (${response.status}).`)

    const result = await response.json() as {
      code: string
      distances?: Array<Array<number | null>>
    }
    const distances = result.distances?.[0]
    if (result.code !== 'Ok' || !distances || distances.length !== destinations.value.length) {
      throw new Error('Road distances could not be calculated for these destinations.')
    }
    if (tableRequest !== controller) return

    destinations.value.forEach((destination, index) => {
      const distance = distances[index]
      destination.distanceKm = typeof distance === 'number' && Number.isFinite(distance)
        ? distance / 1000
        : null
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    mapError.value = error instanceof Error
      ? error.message
      : 'Unable to calculate destination road distances.'
  }
}

async function selectDestination(destination: Destination) {
  if (!map || !leaflet) {
    mapError.value = 'The map is not ready yet. Please try again.'
    return
  }

  routeRequest?.abort()
  const controller = new AbortController()
  routeRequest = controller
  isRouting.value = true
  mapError.value = ''
  selectionMessage.value = ''
  selectedRoute.value = null
  selectedDestination.value = destination
  destinationMarker?.remove()
  routeLine?.remove()

  destinationMarker = leaflet.circleMarker(
    [destination.latitude, destination.longitude],
    {
      radius: 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#F26B2C',
      fillOpacity: 1
    }
  ).addTo(map).bindPopup(destination.name)

  map.fitBounds([pickup, [destination.latitude, destination.longitude]], {
    padding: [40, 40],
    maxZoom: 15,
    animate: false
  })

  const url = new URL(
    `https://router.project-osrm.org/route/v1/driving/${pickup[1]},${pickup[0]};${destination.longitude},${destination.latitude}`
  )
  url.searchParams.set('overview', 'full')
  url.searchParams.set('geometries', 'geojson')
  url.searchParams.set('steps', 'false')

  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw new Error(`Route request failed (${response.status}).`)

    const result = await response.json() as {
      code: string
      routes?: Array<{
        distance: number
        geometry: { coordinates: [number, number][] }
      }>
    }
    const route = result.routes?.[0]
    if (result.code !== 'Ok' || !route || !Number.isFinite(route.distance)) {
      throw new Error('No drivable route was found to this destination.')
    }
    if (routeRequest !== controller || !map || !leaflet) return

    const routePoints = route.geometry.coordinates.map(
      ([longitude, latitude]) => [latitude, longitude] as [number, number]
    )
    if (
      routePoints.length < 2
      ||       routePoints.some(([latitude, longitude]) => !isWithinButuanCity(latitude, longitude))
    ) {
      throw new Error('The route is outside the Butuan City service area.')
    }

    routeLine = leaflet.polyline(routePoints, {
      color: '#E60000',
      weight: 5,
      opacity: 0.9
    }).addTo(map)
    map.fitBounds(routeLine.getBounds(), {
      padding: [40, 40],
      maxZoom: 15,
      animate: false
    })

    destination.distanceKm = route.distance / 1000
    routedPickup = pickup
    selectedRoute.value = {
      destinationId: destination.id,
      distanceMeters: route.distance,
      routePoints
    }
    selectionMessage.value = `${destination.name}: ${destination.distanceKm.toFixed(1)} km by road. Estimated fare: ₱${estimatePassengerFare(destination.distanceKm).toFixed(2)}.`
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    mapError.value = error instanceof Error
      ? error.message
      : 'Unable to calculate the road route.'
  } finally {
    if (routeRequest === controller) isRouting.value = false
  }
}

async function bookSelectedDestination(destination: Destination) {
  const route = selectedRoute.value
  if (!route || route.destinationId !== destination.id) return

  rideStore.createDraft({
    pickup: {
      label: pickupLabel.value,
      latitude: pickup[0],
      longitude: pickup[1]
    },
    pickupEntryRequired: true,
    destination: {
      label: destination.name,
      latitude: destination.latitude,
      longitude: destination.longitude
    },
    distanceMeters: route.distanceMeters,
    routePoints: route.routePoints
  })
  await router.push('/passenger/booking')
}
</script>

<template>
  <main class="fare-page">
    <section class="map-shell" aria-label="Butuan City map">
      <form class="map-search" role="search" @submit.prevent>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l5 5" />
        </svg>
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Search Destination"
          aria-label="Filter popular Butuan destinations"
        />
      </form>
      <div ref="mapElement" class="live-map" aria-label="Map of Butuan City and selected destination"></div>
      <p v-if="mapError" class="map-status" role="status">{{ mapError }}</p>
    </section>

    <section class="fare-content">
      <header class="fare-heading">
        <h1>Fare Rates &amp; Destinations</h1>
      </header>

      <section class="destination-card" aria-labelledby="popular-destinations">
        <h2 id="popular-destinations">Popular Destinations</h2>
        <div v-if="filteredDestinationGroups.length" class="destination-groups">
          <section
            v-for="group in filteredDestinationGroups"
            :key="group.id"
            class="destination-group"
          >
            <h3>{{ group.label }}</h3>
            <ul class="destination-list">
              <li
                v-for="destination in group.destinations"
                :key="destination.id"
                class="destination-row"
                :class="{ 'is-selected': selectedDestination?.id === destination.id }"
              >
                <span class="destination-name">{{ destination.name }}</span>
                <span class="destination-distance">
                  {{ destination.distanceKm === null ? '—' : `${destination.distanceKm.toFixed(1)} km` }}
                </span>
                <span class="destination-fare">
                  {{ destination.distanceKm === null ? 'Unavailable' : `Est. ₱${estimatePassengerFare(destination.distanceKm).toFixed(2)}` }}
                </span>
                <button
                  type="button"
                  class="book-button"
                  :disabled="isRouting"
                  @click="selectedRoute?.destinationId === destination.id
                    ? bookSelectedDestination(destination)
                    : selectDestination(destination)"
                >
                  {{ isRouting && selectedDestination?.id === destination.id
                    ? 'Routing…'
                    : selectedRoute?.destinationId === destination.id
                      ? 'Book'
                      : 'Show route' }}
                </button>
              </li>
            </ul>
          </section>
        </div>
        <p v-else class="empty-state">No popular destinations match “{{ searchQuery }}”.</p>
        <p v-if="selectionMessage" class="selection-message" role="status">
          {{ selectionMessage }}
        </p>
        <p class="fare-note">
          Estimate: ₱50 for the first 2 km, ₱10/km for the next 7 km, then ₱15/km after 9 km.
          This published pilot schedule applied to Metro Manila and Metro Cebu, not Butuan. Distances
          use the current pickup location, or central Butuan when location is unavailable. Select a
          destination to draw its road route and update its estimate.
          <a
            href="https://visor.ph/traffic/fare-for-pilot-run-of-motorcycle-taxis-is-p50-through-first-2km/"
            target="_blank"
            rel="noopener noreferrer"
          >Rate reference</a>
        </p>
      </section>
    </section>

    <PassengerBottomNav active="fares" />
  </main>
</template>

<style scoped>
.fare-page {
  min-height: 100vh;
  padding-bottom: 6rem;
  background: #F1F1F1;
  color: #171717;
}

.map-shell {
  position: relative;
  isolation: isolate;
  width: 100%;
  height: 36vh;
  min-height: 230px;
  max-height: 360px;
  overflow: hidden;
  background: #E8EEE8;
}

.live-map {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.map-search {
  position: absolute;
  z-index: 1000;
  top: 1.25rem;
  left: 50%;
  display: flex;
  align-items: center;
  gap: 0.65rem;
  width: calc(100% - 2.5rem);
  max-width: 430px;
  height: 48px;
  transform: translateX(-50%);
  padding: 0 1rem;
  border: 1px solid #B9B9B9;
  border-radius: 26px;
  background: #FFFFFF;
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.12);
}

.map-search svg {
  width: 20px;
  height: 20px;
  flex: none;
  fill: none;
  stroke: #202020;
  stroke-width: 2;
  stroke-linecap: round;
}

.map-search input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #171717;
  font: inherit;
}

.map-status {
  position: absolute;
  z-index: 1000;
  bottom: 0.75rem;
  left: 50%;
  max-width: calc(100% - 2rem);
  transform: translateX(-50%);
  border-radius: 1rem;
  background: #FFFFFF;
  padding: 0.4rem 0.7rem;
  font-size: 0.72rem;
  text-align: center;
}

.fare-content {
  box-sizing: border-box;
  width: 100%;
  margin: 0;
  padding: 1rem 1rem 1.5rem;
}

.fare-heading h1 {
  margin: 0;
  font-family: 'Poppins', sans-serif;
  font-size: 1.2rem;
  line-height: 1.25;
}

.fare-heading p {
  margin: 0.15rem 0 0.9rem;
  color: #4B4B4B;
  font-size: 0.72rem;
}

.destination-card {
  border-radius: 16px;
  background: #FFFFFF;
  padding: 1rem 0.85rem 0.8rem;
  box-shadow: 0 3px 14px rgba(0, 0, 0, 0.06);
}

.destination-card h2 {
  margin: 0 0 0.4rem;
  padding: 0 0 0.55rem;
  border-bottom: 1px solid #D5D5D5;
  font-family: 'Poppins', sans-serif;
  font-size: 0.9rem;
}

.destination-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.destination-group + .destination-group {
  margin-top: 0.9rem;
}

.destination-group h3 {
  margin: 0.7rem 0 0.25rem;
  color: #7A3515;
  font-family: 'Poppins', sans-serif;
  font-size: 0.78rem;
}

.destination-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto auto;
  align-items: center;
  gap: 0.6rem;
  min-height: 46px;
  border-bottom: 1px solid #E5E5E5;
  padding: 0.35rem 0.1rem;
}

.destination-row.is-selected {
  background: #FFF4EE;
}

.destination-name {
  overflow: hidden;
  font-size: 0.76rem;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.destination-distance {
  color: #454545;
  font-size: 0.7rem;
  white-space: nowrap;
}

.destination-fare {
  color: #D65316;
  font-size: 0.68rem;
  white-space: nowrap;
}

.book-button {
  min-width: 48px;
  border: 0;
  border-radius: 8px;
  background: #F47B38;
  color: #FFFFFF;
  padding: 0.4rem 0.55rem;
  font: inherit;
  font-size: 0.68rem;
  font-weight: 700;
  cursor: pointer;
}

.book-button:hover,
.book-button:focus-visible {
  background: #D94F0A;
  outline: 2px solid #D94F0A;
  outline-offset: 2px;
}

.book-button:disabled {
  opacity: 0.65;
  cursor: wait;
}

.selection-message {
  margin: 0.75rem 0 0;
  border-radius: 9px;
  background: #FFF0E8;
  color: #8F3508;
  padding: 0.65rem;
  font-size: 0.75rem;
}

.fare-note,
.empty-state {
  margin: 0.65rem 0 0;
  color: #656565;
  font-size: 0.68rem;
  line-height: 1.45;
}

@media (min-width: 700px) {
  .map-shell {
    height: 360px;
  }

  .fare-content {
    padding-top: 1.5rem;
  }
}

@media (max-width: 380px) {
  .destination-row {
    gap: 0.35rem;
  }

  .destination-name {
    font-size: 0.7rem;
  }
}
</style>
