<script setup lang="ts">
import 'leaflet/dist/leaflet.css'

const props = defineProps<{
  pickup: [number, number]
  destination: [number, number]
  pickupName: string
  destinationName: string
}>()

const mapElement = ref<HTMLElement | null>(null)
const mapMessage = ref('Loading Butuan route…')
let map: import('leaflet').Map | null = null
let controller: AbortController | null = null
let timeoutId: number | null = null

onMounted(async () => {
  if (!mapElement.value) return

  try {
    const leaflet = await import('leaflet')
    map = leaflet.map(mapElement.value, {
      zoomControl: false,
      maxBounds: [[8.7, 125.34], [9.17, 125.78]],
      maxBoundsViscosity: 1
    }).setView(props.pickup, 14)

    leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map)

    leaflet.circleMarker(props.pickup, {
      radius: 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#4C9B65',
      fillOpacity: 1
    }).bindTooltip(`Pickup · ${props.pickupName}`).addTo(map)

    leaflet.circleMarker(props.destination, {
      radius: 8,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#E96525',
      fillOpacity: 1
    }).bindTooltip(`Drop-off · ${props.destinationName}`).addTo(map)

    const bounds = leaflet.latLngBounds([props.pickup, props.destination])
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15, animate: false })

    controller = new AbortController()
    timeoutId = window.setTimeout(() => controller?.abort(), 9000)

    const url = new URL(
      `https://router.project-osrm.org/route/v1/driving/${props.pickup[1]},${props.pickup[0]};${props.destination[1]},${props.destination[0]}`
    )
    url.searchParams.set('overview', 'full')
    url.searchParams.set('geometries', 'geojson')
    url.searchParams.set('steps', 'false')

    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) {
      throw new Error(`Routing service returned ${response.status}.`)
    }

    const result = await response.json() as {
      code?: string
      routes?: Array<{ geometry?: { coordinates?: [number, number][] } }>
    }
    const coordinates = result.routes?.[0]?.geometry?.coordinates
    if (result.code !== 'Ok' || !coordinates?.length) {
      throw new Error('No road route was returned for this ride.')
    }

    leaflet.polyline(
      coordinates.map(([longitude, latitude]) => [latitude, longitude] as [number, number]),
      { color: '#E96525', weight: 5, opacity: 0.88, lineCap: 'round', lineJoin: 'round' }
    ).addTo(map)

    mapMessage.value = ''
  } catch (error) {
    mapMessage.value = error instanceof Error && error.name === 'AbortError'
      ? 'Road route is taking too long to load. Pickup and drop-off are still shown.'
      : error instanceof Error
        ? `Road route unavailable: ${error.message}`
        : 'Road route unavailable. Pickup and drop-off are still shown.'
  } finally {
    if (timeoutId !== null) window.clearTimeout(timeoutId)
  }
})

onBeforeUnmount(() => {
  controller?.abort()
  if (timeoutId !== null) window.clearTimeout(timeoutId)
  map?.stop()
  map?.remove()
  map = null
})
</script>

<template>
  <section class="ride-map-shell" aria-label="Map showing the ride pickup, drop-off, and road route in Butuan City">
    <div ref="mapElement" class="ride-map"></div>
    <p v-if="mapMessage" class="map-message" role="status">{{ mapMessage }}</p>
    <div class="map-legend">
      <span class="legend-item"><i class="pickup-dot"></i>Pickup</span>
      <span class="legend-item"><i class="dropoff-dot"></i>Drop-off</span>
    </div>
    <span class="map-location">Butuan City</span>
  </section>
</template>

<style scoped>
.ride-map-shell {
  position: relative;
  isolation: isolate;
  width: 100%;
  height: clamp(230px, 34vh, 360px);
  overflow: hidden;
  border-radius: 14px;
  background: #E8EEE8;
}

.ride-map {
  position: absolute;
  inset: 0;
}

.map-legend,
.map-location,
.map-message {
  position: absolute;
  z-index: 500;
  border: 1px solid rgba(32, 38, 33, 0.08);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.map-legend {
  bottom: 0.65rem;
  left: 0.65rem;
  display: flex;
  gap: 0.6rem;
  padding: 0.4rem 0.6rem;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  color: #4B514C;
  font-size: 0.6rem;
}

.legend-item i {
  width: 7px;
  height: 7px;
  border: 1px solid #FFFFFF;
  border-radius: 50%;
  box-shadow: 0 0 0 1px currentColor;
}

.pickup-dot {
  background: #4C9B65;
  color: #4C9B65;
}

.dropoff-dot {
  background: #E96525;
  color: #E96525;
}

.map-location {
  top: 0.65rem;
  right: 0.65rem;
  padding: 0.35rem 0.55rem;
  color: #545B55;
  font-size: 0.6rem;
  font-weight: 700;
}

.map-message {
  top: 0.65rem;
  left: 0.65rem;
  max-width: calc(100% - 5rem);
  margin: 0;
  padding: 0.4rem 0.6rem;
  color: #6C645A;
  font-size: 0.6rem;
  line-height: 1.35;
}
</style>
