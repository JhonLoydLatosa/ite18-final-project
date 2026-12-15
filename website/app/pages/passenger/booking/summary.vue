<script setup lang="ts">
useHead({ title: 'Booking Summary - SAKAY' })

const rideStore = usePassengerRideStore()
const router = useRouter()
const submitting = ref(false)
const ride = computed(() => rideStore.ride)
const auth = useAuthStore()
const policy = useCancellationPolicy()
const bookingError = ref('')

onMounted(() => {
  auth.hydrateSession()
  rideStore.hydrate()
  if (!ride.value || ride.value.status !== 'draft') {
    void router.replace('/passenger')
  }
})

async function confirmBooking() {
  bookingError.value = ''
  if (submitting.value) return
  submitting.value = true
  try {
    if (await policy.refreshRestriction()) {
      bookingError.value = 'Your account is temporarily restricted from booking because of three consecutive cancellations within two hours.'
      return
    }
    if (auth.user?.role !== 'passenger') {
      bookingError.value = 'A passenger login is needed to confirm this booking. Sign in again as a passenger.'
      return
    }
    const booking = ride.value
    const passenger = auth.user
    if (!booking || booking.status !== 'draft') return
    await ensurePassengerRideRequest(booking, passenger)
    if (rideStore.confirmBooking()) void router.push('/passenger/ride')
  } catch {
    bookingError.value = 'The ride request could not be sent. Check that the Mock API is running, then try again.'
  } finally {
    submitting.value = false
  }
}

function cancelBooking() {
  rideStore.clearRide()
  void router.push('/passenger')
}
</script>

<template>
  <main class="flow-page">
    <PassengerRideRouteMap
      v-if="ride"
      :pickup="ride.pickup"
      :destination="ride.destination"
      :route-points="ride.routePoints"
    />

    <section v-if="ride?.status === 'draft'" class="flow-content">
      <header class="flow-heading">
        <h1>Booking Summary</h1>
        <p>Review your booking before confirming.</p>
      </header>

      <section class="flow-card" aria-labelledby="summary-heading">
        <h2 id="summary-heading">Booking Details</h2>
        <dl class="summary-list">
          <div><dt>Pickup</dt><dd>{{ ride.pickup.label }}</dd></div>
          <div><dt>Destination</dt><dd>{{ ride.destination.label }}</dd></div>
          <div><dt>Distance</dt><dd>{{ (ride.distanceMeters / 1000).toFixed(1) }} km</dd></div>
          <div><dt>Payment Method</dt><dd>{{ ride.paymentMethod }}</dd></div>
          <div><dt>Payment Status</dt><dd>{{ ride.paymentStatus }}</dd></div>
          <div class="fare-row"><dt>Estimated Fare</dt><dd>₱ {{ ride.estimatedFare.toFixed(2) }}</dd></div>
        </dl>
        <p v-if="bookingError" role="alert">{{ bookingError }}</p>
        <div class="action-row">
          <button type="button" class="secondary-button" @click="cancelBooking">Cancel</button>
          <button type="button" class="primary-button" :disabled="submitting" @click="confirmBooking">{{ submitting ? 'Sending...' : 'Confirm Booking' }}</button>
        </div>
      </section>
    </section>

    <section v-else class="flow-content">
      <div class="flow-card empty-card">
        <h1>Booking summary unavailable</h1>
        <NuxtLink to="/passenger" class="primary-button">Book a ride</NuxtLink>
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

.flow-heading p{
  margin: 0.2rem 0 0.85rem;
  color: #555555;
  font-size: 0.75rem;
}

.flow-card {
  border-radius: 16px;
  background: #FFFFFF;
  padding: 1rem;
  box-shadow: 0 3px 14px rgba(0, 0, 0, 0.06);
}

.flow-card h2 {
  margin-bottom: 0.5rem;
  font-family: 'Poppins', sans-serif;
  font-size: 0.95rem;
}

.summary-list {
  margin: 0;
}

.summary-list > div {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: 1px solid #D8D8D8;
  padding: 0.45rem 0;
  font-size: 0.76rem;
}

.summary-list dt {
  color: #424242;
}

.summary-list dd {
  max-width: 62%;
  margin: 0;
  overflow-wrap: anywhere;
  text-align: right;
}

.summary-list .fare-row dd {
  color: #E45A1B;
  font-weight: 700;
}

.estimate-note {
  margin: 0.65rem 0;
  font-size: 0.7rem;
}

.action-row {
  display: grid;
  grid-template-columns: minmax(88px, 0.65fr) minmax(0, 1.35fr);
  gap: 0.5rem;
}

.primary-button,
.secondary-button {
  display: inline-flex;
  min-height: 42px;
  align-items: center;
  justify-content: center;
  border: 1px solid #F47B38;
  border-radius: 8px;
  padding: 0.55rem 0.7rem;
  font: inherit;
  font-size: 0.75rem;
  font-weight: 700;
  text-align: center;
  cursor: pointer;
}

.primary-button {
  background: #F47B38;
  color: #FFFFFF;
}

.secondary-button {
  background: #FFFFFF;
  color: #E45A1B;
}

.primary-button:hover,
.primary-button:focus-visible {
  background: #D94F0A;
  outline: 2px solid #D94F0A;
  outline-offset: 2px;
}

.secondary-button:hover,
.secondary-button:focus-visible {
  background: #FFF4EE;
  outline: 2px solid #D94F0A;
  outline-offset: 2px;
}

.empty-card {
  display: grid;
  gap: 0.75rem;
}
</style>
