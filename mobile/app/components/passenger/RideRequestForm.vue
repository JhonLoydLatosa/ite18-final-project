<script setup lang="ts">
import type { ButuanPlace } from '~/composables/useButuanPlaces'

type Place = ButuanPlace

type LocationField = 'pickup' | 'destination'

const emit = defineEmits<{
  bookRide: [payload: { pickup: Place; destination: Place }]
}>()
const props = withDefaults(
  defineProps<{ loading?: boolean; initialDestination?: ButuanPlace | null }>(),
  { loading: false, initialDestination: null }
)

const pickup = ref('')
const pickupMode = ref<'current' | 'search'>('current')
const isLocatingPickup = ref(false)
const destination = ref('')
const selectedPickup = ref<Place | null>(null)
const selectedDestination = ref<Place | null>(null)
const suggestions = reactive<Record<LocationField, Place[]>>({
  pickup: [],
  destination: []
})
const searchStatus = reactive<Record<LocationField, string>>({
  pickup: '',
  destination: ''
})
const isSearching = reactive<Record<LocationField, boolean>>({
  pickup: false,
  destination: false
})
const errors = reactive({
  pickup: '',
  destination: ''
})
const requests: Partial<Record<LocationField, AbortController>> = {}

onMounted(() => useCurrentLocation())

watch(
  () => props.initialDestination,
  (place) => {
    clearSelection('destination')
    destination.value = place?.label || ''
    selectedDestination.value = place
    errors.destination = ''
  }
)

function clearSelection(field: LocationField) {
  requests[field]?.abort()
  delete requests[field]
  isSearching[field] = false
  if (field === 'pickup') selectedPickup.value = null
  else selectedDestination.value = null
  suggestions[field] = []
  searchStatus[field] = ''
}

async function searchLocations(field: LocationField) {
  const query = field === 'pickup' ? pickup.value.trim() : destination.value.trim()
  if (query.length < 3 || isSearching[field]) return

  requests[field]?.abort()
  const controller = new AbortController()
  requests[field] = controller
  isSearching[field] = true
  suggestions[field] = []
  searchStatus[field] = 'Searching places in Butuan City...'

  try {
    const results = await searchButuanPlaces(query, controller.signal)
    if (requests[field] !== controller) return
    suggestions[field] = results
    searchStatus[field] = suggestions[field].length
      ? ''
      : 'No matching locations found in Butuan City.'
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    searchStatus[field] = error instanceof Error
      ? error.message
      : 'Unable to search locations. Please try again.'
  } finally {
    if (requests[field] === controller) isSearching[field] = false
  }
}

function choosePickupMode(mode: 'current' | 'search') {
  pickupMode.value = mode
  clearSelection('pickup')
  pickup.value = ''
  errors.pickup = ''
  if (mode === 'current') useCurrentLocation()
}

function useCurrentLocation() {
  if (!navigator.geolocation || isLocatingPickup.value) {
    searchStatus.pickup = 'Location access is unavailable in this browser.'
    return
  }

  clearSelection('pickup')
  isLocatingPickup.value = true
  searchStatus.pickup = 'Finding your current location...'
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const latitude = position.coords.latitude
      const longitude = position.coords.longitude
      isLocatingPickup.value = false
      if (!isWithinButuanCity(latitude, longitude)) {
        searchStatus.pickup = 'Your current location is outside the Butuan City service area. Search for a pickup point in Butuan.'
        return
      }

      const place: Place = {
        name: 'Current location',
        address: 'Your detected location',
        label: 'Current location',
        latitude,
        longitude
      }
      selectedPickup.value = place
      pickup.value = place.label
      searchStatus.pickup = 'Current location detected.'
      errors.pickup = ''
    },
    () => {
      isLocatingPickup.value = false
      searchStatus.pickup = 'Could not access your location. Allow location access or search for a pickup point.'
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
  )
}

function selectPlace(field: LocationField, place: Place) {
  if (field === 'pickup') {
    selectedPickup.value = place
    pickup.value = place.label
    errors.pickup = ''
  } else {
    selectedDestination.value = place
    destination.value = place.label
    errors.destination = ''
  }
  suggestions[field] = []
  searchStatus[field] = ''
}

function validate(): boolean {
  errors.pickup = selectedPickup.value ? '' : 'Choose a pickup location in Butuan City from the suggestions.'
  errors.destination = selectedDestination.value
    ? ''
    : 'Choose a destination in Butuan City from the suggestions.'

  if (
    selectedPickup.value
    && selectedDestination.value
    && selectedPickup.value.latitude === selectedDestination.value.latitude
    && selectedPickup.value.longitude === selectedDestination.value.longitude
  ) {
    errors.destination = 'Choose a destination different from the pickup location.'
  }

  return !errors.pickup && !errors.destination
}

function onSubmit() {
  if (!validate() || !selectedPickup.value || !selectedDestination.value) return
  emit('bookRide', {
    pickup: selectedPickup.value,
    destination: selectedDestination.value
  })
}

onBeforeUnmount(() => {
  Object.values(requests).forEach((request) => request?.abort())
})
</script>

<template>
  <section class="book-card" aria-label="Book a ride">
    <h2 class="book-card-title">Book a ride</h2>

    <form class="book-form" novalidate @submit.prevent="onSubmit">
      <div class="field-group">
        <label for="pickup-choice" class="field-label">Pickup</label>
        <select id="pickup-choice" class="field-input pickup-select" :class="{ 'search-mode': pickupMode === 'search' }" :value="pickupMode" @change="choosePickupMode(($event.target as HTMLSelectElement).value as 'current' | 'search')">
          <option value="current">Use current location</option>
          <option value="search">Search another pickup point</option>
        </select>
        <p v-if="pickupMode === 'current'" class="search-status" role="status">
          {{ isLocatingPickup ? 'Finding your current location...' : selectedPickup ? 'Current location detected.' : searchStatus.pickup || 'Your pickup will use your current location.' }}
        </p>
        <template v-else>
          <input
            id="ride-pickup"
            v-model="pickup"
            type="text"
            autocomplete="off"
            placeholder="Search in Butuan City"
            @input="clearSelection('pickup')"
            @keydown.enter.prevent="searchLocations('pickup')"
            class="field-input"
            :class="{ 'has-error': errors.pickup }"
            :aria-invalid="!!errors.pickup"
            :aria-describedby="errors.pickup ? 'pickup-error' : undefined"
          />
          <button
            type="button"
            class="search-location-button"
            :disabled="pickup.trim().length < 3 || isSearching.pickup"
            @click="searchLocations('pickup')"
          >
            {{ isSearching.pickup ? 'Searching...' : 'Search pickup in Butuan' }}
          </button>
          <ul v-if="suggestions.pickup.length" class="location-suggestions">
            <li v-for="place in suggestions.pickup" :key="`${place.latitude},${place.longitude}`">
              <button type="button" @click="selectPlace('pickup', place)">
                {{ place.label }}
              </button>
            </li>
          </ul>
          <p v-if="searchStatus.pickup" class="search-status" role="status">
            {{ searchStatus.pickup }}
          </p>
        </template>
        <p v-if="errors.pickup" id="pickup-error" class="field-error" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.pickup }}
        </p>
      </div>

      <div class="field-group">
        <label for="ride-destination" class="field-label">Destination</label>
        <input
          id="ride-destination"
          v-model="destination"
          type="text"
          autocomplete="off"
          placeholder="Search in Butuan City"
          @input="clearSelection('destination')"
          @keydown.enter.prevent="searchLocations('destination')"
          class="field-input"
          :class="{ 'has-error': errors.destination }"
          :aria-invalid="!!errors.destination"
          :aria-describedby="errors.destination ? 'destination-error' : undefined"
        />
        <button
          type="button"
          class="search-location-button"
          :disabled="destination.trim().length < 3 || isSearching.destination"
          @click="searchLocations('destination')"
        >
          {{ isSearching.destination ? 'Searching...' : 'Search destination in Butuan' }}
        </button>
        <ul v-if="suggestions.destination.length" class="location-suggestions">
          <li v-for="place in suggestions.destination" :key="`${place.latitude},${place.longitude}`">
            <button type="button" @click="selectPlace('destination', place)">
              {{ place.label }}
            </button>
          </li>
        </ul>
        <p v-if="searchStatus.destination" class="search-status" role="status">
          {{ searchStatus.destination }}
        </p>
        <p v-if="errors.destination" id="destination-error" class="field-error" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.destination }}
        </p>
      </div>

      <div class="submit-wrap">
        <button type="submit" class="btn-book" :disabled="props.loading">
          {{ props.loading ? 'Finding route...' : 'Book a Ride' }}
        </button>
      </div>
    </form>
  </section>
</template>

<style scoped>
.book-card {
  width: 100%;
  background-color: #FFFFFF;
  border-radius: 16px;
  padding: 1.35rem 1.35rem 1.25rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.book-card-title {
  font-family: 'Poppins', sans-serif;
  font-size: 1.08rem;
  font-weight: 700;
  color: #000000;
  margin-bottom: 1rem;
}

.book-form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.field-group {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.pickup-choices {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.pickup-choice {
  border: 1px solid #D9D9D9;
  border-radius: 8px;
  background: #FFFFFF;
  color: #353535;
  padding: 0.55rem 0.7rem;
  font: inherit;
  font-size: 0.75rem;
  cursor: pointer;
}

.pickup-choice.active {
  border-color: #ED5000;
  background: #FFF0E8;
  color: #B74308;
}

.location-suggestions {
  position: absolute;
  z-index: 20;
  top: 100%;
  left: 0;
  right: 0;
  max-height: 220px;
  overflow-y: auto;
  list-style: none;
  border: 1px solid #D9D9D9;
  border-radius: 10px;
  background: #FFFFFF;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.14);
}

.location-suggestions button {
  width: 100%;
  border: 0;
  background: transparent;
  padding: 0.7rem 0.8rem;
  color: #222222;
  font-family: 'Inter', sans-serif;
  font-size: 0.78rem;
  text-align: left;
  cursor: pointer;
}

.location-suggestions li + li {
  border-top: 1px solid #EEEEEE;
}

.location-suggestions button:hover,
.location-suggestions button:focus-visible {
  background: #FFF0E8;
  outline: none;
}

.search-status {
  color: #666666;
  font-size: 0.75rem;
}

.search-location-button {
  align-self: flex-start;
  border: 0;
  background: transparent;
  color: #B74308;
  padding: 0.3rem 0;
  font-family: 'Inter', sans-serif;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
}

.search-location-button:disabled {
  color: #888888;
  cursor: not-allowed;
}

.field-label {
  font-family: 'Inter', sans-serif;
  font-size: 0.85rem;
  font-weight: 500;
  color: #353535;
}

.field-input {
  width: 100%;
  height: 42px;
  padding: 0 0.85rem;
  border-radius: 10px;
  border: 1.5px solid #D9D9D9;
  background-color: #FFFFFF;
  color: #000000;
  font-family: 'Inter', sans-serif;
  font-size: 0.95rem;
}

.pickup-select.search-mode {
  height: 28px;
  padding-top: 0;
  padding-bottom: 0;
}

.field-input:focus {
  outline: none;
  border-color: #ED5000;
}

.field-input.has-error {
  border-color: #DC2626;
}

.field-error {
  font-size: 0.78rem;
  color: #B91C1C;
  display: flex;
  align-items: center;
  gap: 0.3rem;
}

.submit-wrap {
  display: flex;
  justify-content: center;
  margin-top: 0.35rem;
}

.btn-book {
  min-width: 155px;
  padding: 0.75rem 1.75rem;
  border: none;
  border-radius: 10px;
  background-color: #F47B38;
  color: #FFFFFF;
  font-family: 'Inter', sans-serif;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.btn-book:hover,
.btn-book:focus-visible {
  background-color: #ED5000;
  outline: 2px solid #ED5000;
  outline-offset: 2px;
}

.btn-book:disabled {
  cursor: wait;
  opacity: 0.7;
}
</style>