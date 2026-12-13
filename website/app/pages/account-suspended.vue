<script setup lang="ts">
useHead({ title: 'Account suspended - SAKAY' })

const route = useRoute()
const until = computed(() => (typeof route.query.until === 'string' ? route.query.until : ''))
const started = computed(() => (typeof route.query.started === 'string' ? route.query.started : ''))
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | null = null

const untilLabel = computed(() => {
  const time = Date.parse(until.value)
  return Number.isFinite(time)
    ? new Date(time).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })
    : ''
})
const remaining = computed(() => (until.value ? formatBanRemaining(until.value, now.value) : ''))
const expired = computed(() => !!until.value && Date.parse(until.value) <= now.value)

onMounted(() => {
  timer = setInterval(() => { now.value = Date.now() }, 30000)
})
onBeforeUnmount(() => {
  if (timer !== null) clearInterval(timer)
})
</script>

<template>
  <main class="suspended-page">
    <header class="brand-header">
      <img
        src="/images/sakay-logo.png"
        alt="SAKAY Motorcycle Ride App Logo"
        class="sakay-logo"
        @error="($event.target as HTMLImageElement).style.display = 'none'"
      />
    </header>

    <section class="suspended-card" aria-labelledby="suspended-title">
      <h1 id="suspended-title">Account temporarily restricted</h1>
      <p>
        Your account has been temporarily restricted because you cancelled three consecutive bookings within a two-hour period. Your booking privileges will be restored after 48 hours.
      </p>
      <p><strong>Reason:</strong> Three consecutive cancellations within two hours.</p>
      <p v-if="started">Restriction started: {{ new Date(started).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' }) }}</p>
      <p v-if="untilLabel && !expired" class="suspended-time" role="status">
        Booking privileges return on <strong>{{ untilLabel }}</strong> (in {{ remaining }}).
      </p>
      <p v-else-if="expired" class="suspended-time" role="status">
        The restriction has ended. Booking eligibility is restored; your signed-in account remains available.
      </p>
      <p class="suspended-note">
        You can still access your account and booking history during this restriction.
      </p>
      <NuxtLink to="/" class="suspended-button">Back to home</NuxtLink>
    </section>
  </main>
</template>

<style scoped>
.suspended-page {
  min-height: 100vh;
  width: 100%;
  background: linear-gradient(180deg, #120D0B 0%, #2A1608 45%, #9A4212 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2.5rem 1.25rem;
}

.brand-header {
  width: 100%;
  display: flex;
  justify-content: center;
  margin-bottom: 1.75rem;
}

.sakay-logo {
  width: 100%;
  max-width: 230px;
  height: auto;
  object-fit: contain;
}

.suspended-card {
  width: 100%;
  max-width: 420px;
  padding: 2rem 1.5rem;
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(8px);
  color: #FFFFFF;
  font-family: 'Inter', sans-serif;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.suspended-card h1 {
  font-family: 'Poppins', sans-serif;
  font-size: 1.5rem;
  font-weight: 700;
}

.suspended-card p {
  font-size: 0.95rem;
  line-height: 1.5;
}

.suspended-time {
  background: rgba(180, 30, 30, 0.35);
  border: 1px solid rgba(255, 210, 210, 0.5);
  border-radius: 12px;
  padding: 0.75rem;
}

.suspended-note {
  color: rgba(255, 255, 255, 0.8);
  font-size: 0.85rem;
}

.suspended-button {
  margin-top: 0.5rem;
  padding: 0.85rem 1.5rem;
  border-radius: 14px;
  background-color: #ED5000;
  color: #FFFFFF;
  font-family: 'Poppins', sans-serif;
  font-weight: 600;
  text-decoration: none;
}

.suspended-button:hover,
.suspended-button:focus-visible {
  background-color: #D44700;
  outline: 2px solid #FFFFFF;
  outline-offset: 2px;
}
</style>
