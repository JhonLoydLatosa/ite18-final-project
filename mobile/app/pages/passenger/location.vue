<script setup lang="ts">
import 'leaflet/dist/leaflet.css'

useHead({ title: 'Current Location - SAKAY' })

const mapElement = ref<HTMLElement | null>(null)
const locationStatus = ref('Finding your current location...')
const locationError = ref('')
let map: import('leaflet').Map | null = null
let locationMarker: import('leaflet').Marker | null = null
let accuracyCircle: import('leaflet').Circle | null = null
let leaflet: typeof import('leaflet') | null = null
let watchId: number | null = null

onMounted(async () => {
  if (!mapElement.value) return

  try {
    leaflet = await import('leaflet')
    map = leaflet.map(mapElement.value, { zoomControl: false })
      .setView([8.9475, 125.5406], 14)

    leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map)
  } catch (error) {
    locationStatus.value = ''
    locationError.value = error instanceof Error
      ? `Unable to load the map: ${error.message}`
      : 'Unable to load the map.'
    return
  }

  if (!navigator.geolocation) {
    locationStatus.value = ''
    locationError.value = 'Location is not available in this browser.'
    return
  }

  const locationIcon = leaflet.divIcon({
    className: 'passenger-location-marker',
    html: '<span><i></i></span>',
    iconSize: [36, 44],
    iconAnchor: [18, 42]
  })

  watchId = navigator.geolocation.watchPosition(
    (position) => {
      if (!map || !leaflet) return

      const location: [number, number] = [
        position.coords.latitude,
        position.coords.longitude
      ]
      locationStatus.value = ''
      locationError.value = ''
      map.setView(location, Math.max(map.getZoom(), 16), { animate: false })

      if (!locationMarker) {
        locationMarker = leaflet.marker(location, { icon: locationIcon })
          .addTo(map)
          .bindPopup('Your current location')
      } else {
        locationMarker.setLatLng(location)
      }

      const accuracy = Math.max(position.coords.accuracy, 10)
      if (!accuracyCircle) {
        accuracyCircle = leaflet.circle(location, {
          radius: accuracy,
          color: '#ED5000',
          weight: 1,
          fillColor: '#ED5000',
          fillOpacity: 0.12
        }).addTo(map)
      } else {
        accuracyCircle.setLatLng(location).setRadius(accuracy)
      }
    },
    (error) => {
      locationStatus.value = ''
      locationError.value = error.code === error.PERMISSION_DENIED
        ? 'Location permission denied. Allow location access to see your position.'
        : 'Current location is unavailable.'
    },
    {
      enableHighAccuracy: true,
      maximumAge: 5000,
      timeout: 10000
    }
  )
})

onBeforeUnmount(() => {
  if (watchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(watchId)
  }
  map?.stop()
  map?.remove()
  map = null
})
</script>

<template>
  <main class="location-page">
    <div ref="mapElement" class="live-map" aria-label="Live map showing your current location"></div>
    <p v-if="locationStatus" class="location-message" role="status">{{ locationStatus }}</p>
    <p v-else-if="locationError" class="location-message" role="alert">{{ locationError }}</p>
    <PassengerBottomNav active="location" />
  </main>
</template>

<style scoped>
.location-page {
  position: relative;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: #E8EEE8;
}

.live-map {
  position: absolute;
  inset: 0;
}

.location-message {
  position: absolute;
  z-index: 500;
  top: 1rem;
  left: 50%;
  max-width: calc(100% - 2rem);
  transform: translateX(-50%);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.94);
  padding: 0.55rem 0.85rem;
  color: #333333;
  font-size: 0.75rem;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
}

:global(.passenger-location-marker) {
  border: 0;
  background: transparent;
}

:global(.passenger-location-marker span) {
  position: absolute;
  top: 5px;
  left: 5px;
  width: 26px;
  height: 26px;
  transform: rotate(-45deg);
  border: 3px solid #FFFFFF;
  border-radius: 50% 50% 50% 0;
  background: #ED5000;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.25);
}

:global(.passenger-location-marker i) {
  position: absolute;
  top: 6px;
  left: 6px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #FFFFFF;
}
</style>
