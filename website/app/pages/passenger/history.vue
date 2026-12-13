<script setup lang="ts">
useHead({ title: 'Ride History - SAKAY' })

const rideStore = usePassengerRideStore()
const filter = ref<'all' | 'completed' | 'cancelled'>('all')
const rides = computed(() => rideStore.historyRides.filter((ride) => (
  filter.value === 'all' || ride.status === filter.value
)))
const completedCount = computed(() => rideStore.historyRides.filter((ride) => ride.status === 'completed').length)
const cancelledCount = computed(() => rideStore.historyRides.filter((ride) => ride.status === 'cancelled').length)

onMounted(() => {
  rideStore.hydrate()
})

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(new Date(value))
}
</script>

<template>
  <main class="history-page">
    <section class="history-content">
      <header class="history-heading">
        <p class="brand-mark">SAKAY</p>
        <h1>Ride History</h1>
        <p>Completed and cancelled bookings</p>
      </header>

      <RestrictionNotice />
      <CancellationHistory />

      <section class="history-stats" aria-label="Ride totals">
        <div><span>Total Rides</span><strong>{{ rideStore.historyRides.length }}</strong></div>
        <div><span>Completed</span><strong>{{ completedCount }}</strong></div>
        <div><span>Cancelled</span><strong>{{ cancelledCount }}</strong></div>
      </section>

      <div class="history-filters" role="group" aria-label="Filter ride history">
        <button
          v-for="option in ['all', 'completed', 'cancelled'] as const"
          :key="option"
          type="button"
          :class="{ selected: filter === option }"
          :aria-pressed="filter === option"
          @click="filter = option"
        >
          {{ option.charAt(0).toUpperCase() + option.slice(1) }}
        </button>
      </div>

      <section v-if="rides.length" class="ride-list" aria-label="Previous bookings">
        <article v-for="ride in rides" :key="ride.id" class="ride-entry">
          <div class="entry-heading">
            <div>
              <h2>{{ ride.pickup.label }} <span aria-hidden="true">→</span> {{ ride.destination.label }}</h2>
              <p>Ride #{{ ride.id }} · {{ formatDate(ride.createdAt) }}</p>
            </div>
            <span class="status-pill" :class="ride.status">
              {{ ride.status === 'completed' ? 'COMPLETED' : 'CANCELLED' }}
            </span>
          </div>
          <dl class="ride-details">
            <div><dt>Distance</dt><dd>{{ (ride.distanceMeters / 1000).toFixed(1) }} km</dd></div>
            <div><dt>Payment</dt><dd>{{ ride.paymentMethod }}</dd></div>
            <div><dt>Payment status</dt><dd>{{ ride.paymentStatus }}</dd></div>
            <div><dt>Estimated fare</dt><dd>₱ {{ ride.estimatedFare.toFixed(2) }}</dd></div>
            <div v-if="ride.status === 'cancelled' && ride.cancellationReason" class="cancellation-reason">
              <dt>Cancellation reason</dt><dd>{{ ride.cancellationReason }}</dd>
            </div>
          </dl>
        </article>
      </section>

      <section v-else class="empty-history" role="status">
        <h2>{{ rideStore.historyRides.length ? 'No rides in this filter' : 'No ride history yet' }}</h2>
        <p>{{ rideStore.historyRides.length
          ? 'Choose another filter to see your previous bookings.'
          : 'Completed or cancelled bookings will appear here.' }}</p>
        <NuxtLink to="/passenger" class="primary-button">Book a ride</NuxtLink>
      </section>
    </section>

    <PassengerBottomNav active="history" />
  </main>
</template>

<style scoped>
.history-page {
  min-height: 100vh;
  padding: 1.25rem 1rem 6.5rem;
  background: #F1F1F1;
  color: #171717;
}

.history-content {
  width: 100%;
  margin: 0;
}

.history-heading {
  margin-bottom: 1rem;
}

.brand-mark {
  color: #ED5000;
  font-family: 'Poppins', sans-serif;
  font-size: 0.8rem;
  font-weight: 700;
}

.history-heading h1 {
  font-family: 'Poppins', sans-serif;
  font-size: 1.35rem;
}

.history-heading > p:last-child {
  color: #555555;
  font-size: 0.76rem;
}

.history-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.history-stats div {
  display: grid;
  gap: 0.2rem;
  border-radius: 10px;
  background: #FFFFFF;
  padding: 0.7rem 0.5rem;
  text-align: center;
}

.history-stats span {
  color: #555555;
  font-size: 0.75rem;
}

.history-stats strong {
  color: #ED5000;
  font-size: 0.95rem;
}

.history-filters {
  display: flex;
  gap: 0.45rem;
  margin-bottom: 0.8rem;
}

.history-filters button {
  min-height: 36px;
  border: 1px solid #AAAAAA;
  border-radius: 18px;
  background: transparent;
  color: #555555;
  padding: 0.3rem 0.75rem;
  font: inherit;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}

.history-filters button.selected {
  border-color: #ED5000;
  background: #ED5000;
  color: #FFFFFF;
}

.ride-list {
  display: grid;
  gap: 0.65rem;
}

.ride-entry,
.empty-history {
  border-radius: 12px;
  background: #FFFFFF;
  padding: 0.85rem;
  box-shadow: 0 3px 14px rgba(0, 0, 0, 0.05);
}

.entry-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.6rem;
  border-bottom: 1px solid #E1E1E1;
  padding-bottom: 0.65rem;
}

.entry-heading h2 {
  overflow-wrap: anywhere;
  font-family: 'Poppins', sans-serif;
  font-size: 0.88rem;
}

.entry-heading p {
  margin-top: 0.2rem;
  color: #666666;
  font-size: 0.72rem;
}

.status-pill {
  flex: none;
  border-radius: 12px;
  background: #229B5B;
  color: #FFFFFF;
  padding: 0.25rem 0.45rem;
  font-size: 0.65rem;
  font-weight: 700;
}

.status-pill.cancelled {
  background: #D9483B;
}

.ride-details {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.4rem;
  padding-top: 0.6rem;
}

.ride-details div {
  display: grid;
  gap: 0.15rem;
}

.ride-details .cancellation-reason {
  grid-column: 1 / -1;
}

.ride-details dt {
  color: #666666;
  font-size: 0.7rem;
}

.ride-details dd {
  margin: 0;
  overflow-wrap: anywhere;
  font-size: 0.76rem;
  font-weight: 600;
}

.empty-history {
  display: grid;
  gap: 0.6rem;
  padding: 1.2rem;
  text-align: center;
}

.empty-history h2 {
  font-family: 'Poppins', sans-serif;
  font-size: 0.95rem;
}

.empty-history p {
  color: #555555;
  font-size: 0.8rem;
}

.primary-button {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: #F47B38;
  color: #FFFFFF;
  padding: 0.55rem 0.8rem;
  font-size: 0.8rem;
  font-weight: 700;
  text-decoration: none;
}

@media (min-width: 680px) {
  .history-page {
    padding-left: 0;
  }
}

@media (max-width: 390px) {
  .entry-heading h2 {
    font-size: 0.8rem;
  }

  .ride-details {
    gap: 0.25rem;
  }
}
</style>
