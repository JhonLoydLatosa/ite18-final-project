<script setup lang="ts">
import 'leaflet/dist/leaflet.css'
import type { DriverHistoryTrip } from '~/types/driver'

const props = defineProps<{
  trips: DriverHistoryTrip[]
}>()

const mapElement = ref<HTMLElement | null>(null)
const mapError = ref('')
let map: import('leaflet').Map | null = null
let leaflet: typeof import('leaflet') | null = null
let markerLayer: import('leaflet').LayerGroup | null = null

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    '\'': '&#39;'
  })[character] ?? character)
}

function renderHistoryMarkers() {
  if (!map || !leaflet || !markerLayer) return

  markerLayer.clearLayers()
  const bounds: [number, number][] = []

  props.trips.forEach((trip) => {
    const photo = escapeHtml(trip.photoUrl)
    const name = escapeHtml(trip.passenger)
    const initials = escapeHtml(trip.initials)
    const ratingBadge = trip.rating === null
      ? '<span class="history-pin-rating no-rating">—</span>'
      : `<span class="history-pin-rating">★ ${trip.rating.toFixed(1)}</span>`
    const avatar = photo
      ? `<img src="${photo}" alt="" />`
      : `<span class="history-pin-initials">${initials}</span>`
    const icon = leaflet.divIcon({
      className: 'driver-history-div-icon',
      html: `<span class="driver-history-pin"><span class="history-pin-photo">${avatar}</span>${ratingBadge}</span>`,
      iconSize: [66, 72],
      iconAnchor: [33, 68],
      popupAnchor: [0, -62]
    })
    const marker = leaflet.marker(trip.destination, { icon })
      .bindPopup(
        `<strong>${name}</strong><br>${escapeHtml(trip.pickupName)} → ${escapeHtml(trip.destinationName)}<br>${trip.rating === null ? 'No passenger rating' : `Passenger rating: ${trip.rating.toFixed(1)} / 5`}<br>${escapeHtml(trip.date)}`
      )
      .addTo(markerLayer)

    bounds.push(trip.destination)
  })

  if (bounds.length) {
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14, animate: false })
  } else {
    map.setView([8.9475, 125.5406], 13, { animate: false })
  }
}

watch(() => props.trips, renderHistoryMarkers, { deep: true })

onMounted(async () => {
  if (!mapElement.value) return

  try {
    leaflet = await import('leaflet')
    map = leaflet.map(mapElement.value, {
      zoomControl: false,
      maxBounds: [[8.7, 125.34], [9.17, 125.78]],
      maxBoundsViscosity: 1
    }).setView([8.9475, 125.5406], 13)

    leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map)

    markerLayer = leaflet.layerGroup().addTo(map)
    renderHistoryMarkers()
  } catch (error) {
    mapError.value = error instanceof Error
      ? `Could not load the trip map: ${error.message}`
      : 'Could not load the trip map.'
  }
})

onBeforeUnmount(() => {
  map?.stop()
  map?.remove()
  map = null
  markerLayer = null
})
</script>

<template>
  <section class="driver-map-shell" aria-label="Map of completed trip history in Butuan City">
    <div ref="mapElement" class="driver-history-map"></div>
    <p v-if="mapError" class="map-error" role="status">{{ mapError }}</p>
    <div v-else class="map-legend">
      <span class="legend-dot" aria-hidden="true"></span>
      Drop-off with passenger rating
    </div>
  </section>
</template>

<style scoped>
.driver-map-shell {
  position: relative;
  isolation: isolate;
  height: clamp(250px, 38vh, 390px);
  overflow: hidden;
  border-radius: 14px;
  background: #E8EEE8;
}

.driver-history-map {
  position: absolute;
  inset: 0;
}

.map-legend,
.map-error {
  position: absolute;
  z-index: 500;
  bottom: 0.75rem;
  left: 0.75rem;
  display: flex;
  align-items: center;
  gap: 0.45rem;
  border: 1px solid rgba(32, 32, 32, 0.08);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.95);
  padding: 0.45rem 0.7rem;
  color: #34312E;
  font-size: 0.68rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.map-error {
  color: #9C351C;
}

.legend-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #E96525;
}

:global(.driver-history-div-icon) {
  border: 0;
  background: transparent;
}

:global(.driver-history-pin) {
  position: relative;
  display: block;
  width: 66px;
  height: 72px;
}

:global(.history-pin-photo) {
  position: absolute;
  top: 4px;
  left: 12px;
  display: grid;
  width: 40px;
  height: 40px;
  place-items: center;
  overflow: hidden;
  border: 3px solid #FFFFFF;
  border-radius: 50% 50% 50% 0;
  background: #DCE7E5;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.22);
  transform: rotate(-45deg);
}

:global(.history-pin-photo img),
:global(.history-pin-initials) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: rotate(45deg);
}

:global(.history-pin-initials) {
  position: absolute;
  display: grid;
  place-items: center;
  color: #354742;
  font-size: 0.75rem;
  font-weight: 700;
}

:global(.history-pin-rating) {
  position: absolute;
  top: 43px;
  left: 9px;
  border: 1px solid #FFFFFF;
  border-radius: 999px;
  background: #FFFFFF;
  padding: 0.12rem 0.35rem;
  color: #7A431A;
  font-size: 0.58rem;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.14);
}

:global(.history-pin-rating.no-rating) {
  color: #6A6A6A;
}
</style>
