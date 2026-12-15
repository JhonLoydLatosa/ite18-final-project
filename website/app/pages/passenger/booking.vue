<script setup lang="ts">
import { isWithinButuanCity, type ButuanPlace } from '~/composables/useButuanPlaces'
import type { RidePlace } from '~/stores/passenger-ride'

useHead({ title: 'Booking - SAKAY' })

const rideStore = usePassengerRideStore()
const router = useRouter()
const route = useRoute()
const ride = computed(() => rideStore.ride)
const isSummaryRoute = computed(() => route.path === '/passenger/booking/summary')
const pickupSearch = ref('')
const pickupMode = ref<'current' | 'search'>('search')
const isLocatingPickup = ref(false)
const selectedPickup = ref<RidePlace | null>(null)
const pickupSuggestions = ref<ButuanPlace[]>([])
const pickupSearchStatus = ref('')
const pickupError = ref('')
const isSearchingPickup = ref(false)
const isUpdatingRoute = ref(false)
const selectedPickupMatchesDraft = computed(() => (
  !!ride.value
  && !!selectedPickup.value
  && selectedPickup.value.latitude === ride.value.pickup.latitude
  && selectedPickup.value.longitude === ride.value.pickup.longitude
))
let pickupSearchController: AbortController | null = null
let routeController: AbortController | null = null

onMounted(() => {
  rideStore.hydrate()
  if (!ride.value || ride.value.status !== 'draft') {
    void router.replace('/passenger')
    return
  }

  const pickupEntryRequired = ride.value.pickupEntryRequired
    ?? ['current location', 'butuan city center'].includes(ride.value.pickup.label.toLowerCase())
  pickupMode.value = pickupEntryRequired ? 'current' : 'search'
  pickupSearch.value = pickupEntryRequired ? '' : ride.value.pickup.label
  if (pickupEntryRequired) useCurrentLocation()
  selectedPickup.value = pickupEntryRequired ? null : ride.value.pickup
})

function choosePickupMode(mode: 'current' | 'search') {
  pickupMode.value = mode
  pickupSearch.value = ''
  pickupSuggestions.value = []
  pickupSearchStatus.value = ''
  pickupError.value = ''
  selectedPickup.value = null
  if (mode === 'current') useCurrentLocation()
}

function useCurrentLocation() {
  if (!navigator.geolocation || isLocatingPickup.value) {
    pickupSearchStatus.value = 'Location access is unavailable. Search for a pickup point instead.'
    return
  }
  isLocatingPickup.value = true
  pickupSearchStatus.value = 'Finding your current location...'
  navigator.geolocation.getCurrentPosition(
    (position) => {
      isLocatingPickup.value = false
      const { latitude, longitude } = position.coords
      if (!isWithinButuanCity(latitude, longitude)) {
        pickupSearchStatus.value = 'Your current location is outside the Butuan City service area. Search for a pickup point in Butuan.'
        return
      }
      void selectPickup({
        name: 'Current location',
        address: 'Your detected location',
        label: 'Current location',
        latitude,
        longitude
      })
    },
    () => {
      isLocatingPickup.value = false
      pickupSearchStatus.value = 'Could not access your location. Allow location access or search for a pickup point.'
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
  )
}

function onPickupInput() {
  pickupSearchController?.abort()
  pickupSearchController = null
  routeController?.abort()
  routeController = null
  isSearchingPickup.value = false
  isUpdatingRoute.value = false
  pickupSuggestions.value = []
  pickupSearchStatus.value = ''
  pickupError.value = ''
  selectedPickup.value = pickupSearch.value === ride.value?.pickup.label
    ? ride.value.pickup
    : null
}

async function searchPickup() {
  const query = pickupSearch.value.trim()
  if (query.length < 3) {
    pickupSearchStatus.value = 'Enter at least 3 characters to search.'
    return
  }

  pickupSearchController?.abort()
  const controller = new AbortController()
  pickupSearchController = controller
  isSearchingPickup.value = true
  pickupSuggestions.value = []
  pickupSearchStatus.value = 'Searching places in Butuan City...'

  try {
    const results = await searchButuanPlaces(query, controller.signal)
    if (pickupSearchController !== controller) return
    pickupSuggestions.value = results
    pickupSearchStatus.value = results.length
      ? ''
      : 'No matching locations found in Butuan City.'
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    pickupSearchStatus.value = error instanceof Error
      ? error.message
      : 'Unable to search locations. Please try again.'
  } finally {
    if (pickupSearchController === controller) {
      isSearchingPickup.value = false
      pickupSearchController = null
    }
  }
}

async function selectPickup(place: ButuanPlace) {
  const nextPickup: RidePlace = {
    label: place.label,
    latitude: place.latitude,
    longitude: place.longitude
  }
  selectedPickup.value = nextPickup
  pickupSearch.value = place.label
  pickupSuggestions.value = []
  pickupSearchStatus.value = ''
  pickupError.value = ''

  const currentRide = ride.value
  if (!currentRide || currentRide.status !== 'draft') return

  routeController?.abort()
  routeController = null
  isUpdatingRoute.value = false

  if (
    nextPickup.latitude === currentRide.pickup.latitude
    && nextPickup.longitude === currentRide.pickup.longitude
  ) {
    if (!rideStore.updateDraftRoute({
      pickup: nextPickup,
      distanceMeters: currentRide.distanceMeters,
      routePoints: currentRide.routePoints
    })) {
      pickupError.value = 'The booking could not be updated. Please try again.'
      return
    }
    pickupSearchStatus.value = 'Pickup location updated.'
    return
  }

  const controller = new AbortController()
  routeController = controller
  isUpdatingRoute.value = true
  pickupSearchStatus.value = 'Updating route...'

  try {
    const url = new URL(
      `https://router.project-osrm.org/route/v1/driving/${nextPickup.longitude},${nextPickup.latitude};${currentRide.destination.longitude},${currentRide.destination.latitude}`
    )
    url.searchParams.set('overview', 'full')
    url.searchParams.set('geometries', 'geojson')
    url.searchParams.set('steps', 'false')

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
      throw new Error('No drivable route was found from this pickup location.')
    }

    const routePoints = route.geometry.coordinates.map(
      ([longitude, latitude]) => [latitude, longitude] as [number, number]
    )
    if (
      routePoints.length < 2
      ||       routePoints.some(([latitude, longitude]) => !isWithinButuanCity(latitude, longitude))
    ) {
      throw new Error('The route is outside the Butuan City service area.')
    }

    if (!rideStore.updateDraftRoute({
      pickup: nextPickup,
      distanceMeters: route.distance,
      routePoints
    })) {
      throw new Error('The booking could not be updated. Please try again.')
    }

    pickupSearchStatus.value = `Pickup updated. New route distance: ${(route.distance / 1000).toFixed(1)} km.`
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    pickupError.value = error instanceof Error
      ? error.message
      : 'Unable to update the route. Please try again.'
    selectedPickup.value = currentRide.pickup
    pickupSearch.value = currentRide.pickup.label
    pickupSearchStatus.value = ''
  } finally {
    if (routeController === controller) {
      isUpdatingRoute.value = false
      routeController = null
    }
  }
}

function proceedToSummary() {
  if (!ride.value || ride.value.status !== 'draft') return
  if (!selectedPickupMatchesDraft.value) {
    pickupError.value = 'Search for a pickup location and choose a suggestion before continuing.'
    return
  }
  if (isUpdatingRoute.value) return
  void router.push('/passenger/booking/summary')
}

onBeforeUnmount(() => {
  pickupSearchController?.abort()
  routeController?.abort()
})
</script>

<template>
  <NuxtPage v-if="isSummaryRoute" />

  <main v-else class="flow-page">
    <PassengerRideRouteMap
      v-if="ride"
      :key="`${ride.pickup.latitude},${ride.pickup.longitude}`"
      :pickup="ride.pickup"
      :destination="ride.destination"
      :route-points="ride.routePoints"
    />

    <section v-if="ride?.status === 'draft'" class="flow-content">
      <header class="flow-heading">
        <h1>Booking</h1>
        <p>Review your trip details and choose a payment method.</p>
      </header>

      <form class="flow-card" @submit.prevent="proceedToSummary">
        <h2>Booking Details</h2>
        <div class="field-group">
          <label class="field-label" for="pickup-choice">Pickup</label>
          <select id="pickup-choice" class="field-input pickup-select" :class="{ 'search-mode': pickupMode === 'search' }" :value="pickupMode" @change="choosePickupMode(($event.target as HTMLSelectElement).value as 'current' | 'search')">
            <option value="current">Use current location</option>
            <option value="search">Search another pickup point</option>
          </select>
          <p v-if="pickupMode === 'current'" class="search-status" role="status">
            {{ isLocatingPickup ? 'Finding your current location...' : selectedPickup?.label || pickupSearchStatus || 'Your pickup will use your current location.' }}
          </p>
          <template v-else>
            <input
              id="pickup"
              v-model="pickupSearch"
              class="field-input"
              type="text"
              autocomplete="off"
              placeholder="Search in Butuan City"
              @input="onPickupInput"
              @keydown.enter.prevent="searchPickup"
            />
            <button
              type="button"
              class="search-location-button"
              :disabled="pickupSearch.trim().length < 3 || isSearchingPickup"
              @click="searchPickup"
            >
              {{ isSearchingPickup ? 'Searching...' : 'Search pickup in Butuan' }}
            </button>
            <ul v-if="pickupSuggestions.length" class="location-suggestions" role="listbox" aria-label="Pickup suggestions">
              <li v-for="place in pickupSuggestions" :key="`${place.latitude},${place.longitude}`">
                <button type="button" role="option" @click="selectPickup(place)">
                  {{ place.label }}
                </button>
              </li>
            </ul>
            <p v-if="pickupSearchStatus" class="search-status" role="status">{{ pickupSearchStatus }}</p>
          </template>
          <p v-if="pickupError" class="field-error" role="alert">{{ pickupError }}</p>
        </div>
        <label class="field-label" for="destination">Destination</label>
        <input id="destination" class="field-input" :value="ride.destination.label" readonly />
        <fieldset class="payment-fieldset">
          <legend class="field-label">Payment Method</legend>
          <div class="payment-options">
            <label class="payment-option" :class="{ selected: ride.paymentMethod === 'Cash' }">
              <input
                type="radio"
                name="payment-method"
                value="Cash"
                :checked="ride.paymentMethod === 'Cash'"
                @change="rideStore.setPaymentMethod('Cash')"
              />
              <span>Cash</span>
            </label>
            <label class="payment-option" :class="{ selected: ride.paymentMethod === 'Online' }">
              <input
                type="radio"
                name="payment-method"
                value="Online"
                :checked="ride.paymentMethod === 'Online'"
                @change="rideStore.setPaymentMethod('Online')"
              />
              <span>Online</span>
            </label>
          </div>
        </fieldset>
        <p v-if="ride.paymentMethod === 'Cash'" class="form-hint">Pay your driver in cash after the ride.</p>
        <button type="submit" class="primary-button" :disabled="isUpdatingRoute">
          {{ isUpdatingRoute ? 'Updating route...' : 'Proceed' }}
        </button>
        <NuxtLink to="/passenger" class="text-link">Change pickup or destination</NuxtLink>
      </form>
    </section>

    <section v-else class="flow-content">
      <div class="flow-card empty-card">
        <h1>Booking details unavailable</h1>
        <p>Choose your pickup and destination again to calculate a road route.</p>
        <NuxtLink to="/passenger" class="primary-button">Back to map</NuxtLink>
      </div>
    </section>

    <PassengerBottomNav />
  </main>
</template>

<style scoped>
.flow-page {
  min-height: 100vh;
  padding-bottom: 6rem;
  background: #F1F1F1;
  color: #171717;
}

.flow-content {
  box-sizing: border-box;
  width: 100%;
  margin: 0;
  padding: 1rem 1rem 2rem;
}

.flow-heading h1 {
  font-family: 'Poppins', sans-serif;
  font-size: 1.2rem;
}

.flow-heading p,
.form-hint {
  margin: 0.2rem 0 0.85rem;
  color: #555555;
  font-size: 0.75rem;
}

.flow-card {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  border-radius: 16px;
  background: #FFFFFF;
  padding: 1rem;
  box-shadow: 0 3px 14px rgba(0, 0, 0, 0.06);
}

.flow-card h2 {
  margin-bottom: 0.2rem;
  font-family: 'Poppins', sans-serif;
  font-size: 0.95rem;
}

.field-label {
  font-size: 0.76rem;
  font-weight: 500;
}

.field-group {
  position: relative;
  display: grid;
  gap: 0.32rem;
}

.pickup-select {
  width: 100%;
  height: 42px;
  padding: 0 0.85rem;
  border-radius: 10px;
  border: 1.5px solid #D9D9D9;
  background-color: #FFFFFF;
  color: #353535;
  font: inherit;
}

.pickup-select.search-mode {
  height: 28px;
  padding-top: 0;
  padding-bottom: 0;
}

.location-suggestions {
  position: absolute;
  z-index: 20;
  top: 100%;
  left: 0;
  right: 0;
  max-height: 220px;
  overflow-y: auto;
  border: 1px solid #D9D9D9;
  border-radius: 10px;
  background: #FFFFFF;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.14);
  list-style: none;
}

.location-suggestions li + li {
  border-top: 1px solid #EEEEEE;
}

.location-suggestions button {
  width: 100%;
  border: 0;
  background: transparent;
  padding: 0.7rem 0.8rem;
  color: #222222;
  font: inherit;
  font-size: 0.78rem;
  text-align: left;
  cursor: pointer;
}

.location-suggestions button:hover,
.location-suggestions button:focus-visible {
  background: #FFF0E8;
  outline: none;
}

.search-location-button {
  justify-self: start;
  border: 0;
  background: transparent;
  color: #B74308;
  padding: 0.3rem 0;
  font: inherit;
  font-size: 0.7rem;
  font-weight: 600;
  cursor: pointer;
}

.search-location-button:disabled {
  color: #888888;
  cursor: not-allowed;
}

.search-status {
  color: #666666;
  font-size: 0.75rem;
}

.field-error {
  color: #B91C1C;
  font-size: 0.78rem;
}

.payment-fieldset {
  display: grid;
  gap: 0.4rem;
  border: 0;
}

.payment-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
}

.payment-option {
  display: flex;
  min-height: 42px;
  align-items: center;
  gap: 0.5rem;
  border: 1px solid #B9B9B9;
  border-radius: 8px;
  padding: 0.55rem 0.65rem;
  color: #3F3F3F;
  font-size: 0.76rem;
  cursor: pointer;
}

.payment-option.selected {
  border-color: #F47B38;
  background: #FFF4EE;
  color: #A63B08;
}

.payment-option input {
  accent-color: #ED5000;
}

.field-input {
  width: 100%;
  min-height: 42px;
  border: 1px solid #B9B9B9;
  border-radius: 8px;
  background: #FFFFFF;
  color: #222222;
  padding: 0.55rem 0.65rem;
  font: inherit;
  font-size: 0.76rem;
}

.field-input[readonly],
.field-input:disabled {
  opacity: 1;
  color: #3F3F3F;
  -webkit-text-fill-color: #3F3F3F;
}

.form-hint {
  margin: 0;
}

.primary-button {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 8px;
  background: #F47B38;
  color: #FFFFFF;
  padding: 0.65rem 1rem;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 700;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
}

.primary-button:hover,
.primary-button:focus-visible {
  background: #D94F0A;
  outline: 2px solid #D94F0A;
  outline-offset: 2px;
}

.primary-button:disabled {
  opacity: 0.65;
  cursor: wait;
}

.text-link {
  color: #A63B08;
  font-size: 0.75rem;
  text-align: center;
}

.empty-card {
  margin-top: 1rem;
}

.empty-card p {
  color: #555555;
  font-size: 0.8rem;
}
</style>
