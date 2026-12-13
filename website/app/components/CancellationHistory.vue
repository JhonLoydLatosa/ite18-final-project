<script setup lang="ts">
const auth = useAuthStore()
const api = useApi()
const events = ref<any[]>([])
const loadError = ref('')

async function load() {
  if (!auth.user?.id) return
  try {
    events.value = await api<any[]>(`/cancellations?userId=${encodeURIComponent(auth.user.id)}&_sort=at&_order=desc`)
    loadError.value = ''
  } catch {
    loadError.value = 'Cancellation history could not be loaded.'
  }
}
onMounted(() => { void load() })
</script>

<template>
  <section class="cancellation-history" aria-label="Cancellation history">
    <h2>Cancellation history</h2>
    <p v-if="loadError" role="alert">{{ loadError }}</p>
    <p v-else-if="!events.some((event) => event.type === 'cancelled')">No cancellations recorded.</p>
    <article v-for="event in events.filter((item) => item.type === 'cancelled')" :key="event.id">
      <p><strong>{{ event.reason }}</strong> · {{ new Date(event.cancelledAt || event.at).toLocaleString('en-PH') }}</p>
      <p><b>Role:</b> {{ event.userRole || event.role }}</p>
      <p v-if="event.description"><b>Description:</b> {{ event.description }}</p>
      <img v-if="event.evidenceImage" :src="event.evidenceImage" alt="Driver cancellation evidence" />
    </article>
  </section>
</template>

<style scoped>
.cancellation-history { margin-top: 1rem; border: 1px solid #e5e6e1; border-radius: 12px; background: #fff; padding: 1rem; color: #343a35; }
.cancellation-history h2 { margin: 0 0 .6rem; font-size: 1rem; }
.cancellation-history article { border-top: 1px solid #ecece8; padding: .6rem 0; font-size: .78rem; }
.cancellation-history p { margin: .2rem 0; }
.cancellation-history img { display: block; max-width: min(100%, 320px); max-height: 240px; margin-top: .5rem; object-fit: contain; border-radius: 8px; }
</style>
