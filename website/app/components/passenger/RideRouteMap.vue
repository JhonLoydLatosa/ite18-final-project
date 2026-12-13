<script setup lang="ts">
import 'leaflet/dist/leaflet.css'
import { BUTUAN_CITY_BOUNDS } from '~/composables/useButuanPlaces'
import type { RidePlace } from '~/stores/passenger-ride'

const props = defineProps<{
  pickup: RidePlace
  destination: RidePlace
  routePoints: [number, number][]
}>()

const mapElement = ref<HTMLElement | null>(null)
const mapError = ref('')
let map: import('leaflet').Map | null = null

onMounted(async () => {
  if (!mapElement.value) return

  if (props.routePoints.length < 2) {
    mapError.value = 'The road route is unavailable. Please return and calculate it again.'
    return
  }

  try {
    const L = await import('leaflet')
    map = L.map(mapElement.value, {
      zoomControl: false,
      maxBounds: [
        [BUTUAN_CITY_BOUNDS.south, BUTUAN_CITY_BOUNDS.west],
        [BUTUAN_CITY_BOUNDS.north, BUTUAN_CITY_BOUNDS.east]
      ],
      maxBoundsViscosity: 1
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map)

    const route = L.polyline(props.routePoints, {
      color: '#E60000',
      weight: 5,
      opacity: 0.9
    }).addTo(map)

    L.circleMarker([props.pickup.latitude, props.pickup.longitude], {
      radius: 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#F47B38',
      fillOpacity: 1
    }).addTo(map).bindPopup('Pickup')

    L.circleMarker([props.destination.latitude, props.destination.longitude], {
      radius: 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#202020',
      fillOpacity: 1
    }).addTo(map).bindPopup('Destination')

    map.fitBounds(route.getBounds(), { padding: [32, 32], maxZoom: 16 })
  } catch (error) {
    mapError.value = error instanceof Error
      ? `Unable to load the route map: ${error.message}`
      : 'Unable to load the route map because of an unknown error.'
  }
})

onBeforeUnmount(() => {
  map?.stop()
  map?.remove()
  map = null
})
</script>

<template>
  <section class="route-map-shell" aria-label="Road route map">
    <div ref="mapElement" class="route-map"></div>
    <p v-if="mapError" class="map-error" role="status">{{ mapError }}</p>
  </section>
</template>

<style scoped>
.route-map-shell {
  position: relative;
  isolation: isolate;
  width: 100%;
  height: clamp(220px, 34vh, 360px);
  overflow: hidden;
  background: #E8EEE8;
}

.route-map {
  position: absolute;
  inset: 0;
}

.map-error {
  position: absolute;
  z-index: 500;
  bottom: 0.75rem;
  left: 50%;
  width: max-content;
  max-width: calc(100% - 1.5rem);
  transform: translateX(-50%);
  border-radius: 0.75rem;
  background: #FFFFFF;
  padding: 0.5rem 0.75rem;
  color: #8A260E;
  font-size: 0.75rem;
}
</style>
