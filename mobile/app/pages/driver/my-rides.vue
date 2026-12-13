<script setup lang="ts">
import type { DriverCurrentRide } from '~/types/driver'

useHead({ title: 'My Rides | SAKAY' })

const router = useRouter()
const activeRide = useState<DriverCurrentRide | null>(
  'sakay-driver-current-ride',
  () => null
)
const activeRides = computed(() => activeRide.value ? [activeRide.value] : [])

function openRide() {
  void router.push('/driver/my-ride')
}

function openRequests() {
  void router.push('/driver/requests')
}
</script>

<template>
  <main class="my-rides-page">
    <header class="my-rides-header">
      <NuxtLink to="/driver/dashboard" class="brand" aria-label="SAKAY driver dashboard">
        <img src="/images/sakay-logo.png" alt="SAKAY" class="brand-logo" />
      </NuxtLink>
      <div>
        <p class="eyebrow">DRIVER PORTAL</p>
        <h1>My Rides</h1>
        <p class="header-subtitle">Accepted and active rides.</p>
      </div>
    </header>

    <section v-if="activeRides.length" class="rides-list" aria-label="Accepted and active rides">
      <article v-for="ride in activeRides" :key="ride.id" class="ride-card">
        <header class="ride-card-header">
          <div>
            <p class="eyebrow">RIDE · {{ ride.id }}</p>
            <h2>{{ ride.passenger }}</h2>
          </div>
          <span class="ride-status" :class="{ completed: ride.status === 'completed' }">
            {{ ride.status === 'completed' ? 'Completed' : ride.status }}
          </span>
        </header>

        <dl class="ride-details">
          <div><dt>Pickup</dt><dd>{{ ride.pickupName }}</dd></div>
          <div><dt>Destination</dt><dd>{{ ride.destinationName }}</dd></div>
          <div><dt>Distance</dt><dd>{{ ride.distanceKm.toFixed(1) }} km</dd></div>
          <div><dt>Payment</dt><dd>{{ ride.paymentMethod }}</dd></div>
          <div><dt>Payment status</dt><dd>{{ ride.paymentStatus }}</dd></div>
          <div class="fare-row"><dt>Estimated fare</dt><dd>₱ {{ ride.estimatedFare.toFixed(2) }}</dd></div>
        </dl>

        <button type="button" class="open-ride-button" @click="openRide">
          Open My Ride
        </button>
      </article>
    </section>

    <section v-else class="empty-rides">
      <span class="empty-mark" aria-hidden="true">—</span>
      <h2>No accepted rides</h2>
      <p>Accepted rides and trips in progress will appear here. New requests are listed separately.</p>
      <button type="button" class="open-ride-button" @click="openRequests">View Ride Requests</button>
    </section>

    <DriverBottomNav active="my-ride" />
  </main>
</template>

<style scoped>
.my-rides-page {
  min-height: 100vh;
  padding: 1rem max(0.8rem, calc((100vw - 760px) / 2)) 6rem;
  background: #F3F3F1;
  color: #292D2A;
  font-family: 'Inter', sans-serif;
}

.my-rides-header {
  display: flex;
  width: 100%;
  max-width: 760px;
  align-items: center;
  gap: 0.75rem;
  margin: 0 auto 1.1rem;
}

.brand {
  display: grid;
  width: 58px;
  height: 40px;
  flex: 0 0 58px;
  place-items: center;
}

.brand-logo {
  width: 58px;
  height: 40px;
  object-fit: contain;
}

.eyebrow {
  margin: 0 0 0.14rem;
  color: #8A8D87;
  font-size: 0.58rem;
  font-weight: 700;
  letter-spacing: 0.1em;
}

.my-rides-header h1 {
  margin: 0;
  font-family: 'Poppins', sans-serif;
  font-size: 1.1rem;
}

.header-subtitle {
  margin: 0.18rem 0 0;
  color: #777D77;
  font-size: 0.65rem;
}

.rides-list {
  display: grid;
  width: 100%;
  max-width: 760px;
  gap: 0.75rem;
  margin: 0 auto;
}

.ride-card,
.empty-rides {
  border: 1px solid #E5E6E1;
  border-radius: 12px;
  background: #FFFFFF;
  padding: 0.85rem;
  box-shadow: 0 4px 14px rgba(38, 42, 38, 0.035);
}

.ride-card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  border-bottom: 1px solid #ECEDE9;
  padding-bottom: 0.65rem;
}

.ride-card-header h2 {
  overflow-wrap: anywhere;
  margin: 0;
  font-family: 'Poppins', sans-serif;
  font-size: 0.86rem;
}

.ride-status {
  flex: none;
  border-radius: 999px;
  background: #FFF3E8;
  color: #B95B23;
  padding: 0.3rem 0.5rem;
  font-size: 0.58rem;
  font-weight: 700;
  text-transform: capitalize;
}

.ride-status.completed {
  background: #E8F4EA;
  color: #30814A;
}

.ride-details {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.7rem 0.85rem;
  margin: 0;
  padding: 0.75rem 0;
}

.ride-details div {
  display: grid;
  gap: 0.18rem;
  min-width: 0;
}

.ride-details dt {
  color: #777D77;
  font-size: 0.61rem;
}

.ride-details dd {
  overflow-wrap: anywhere;
  margin: 0;
  color: #343A35;
  font-size: 0.68rem;
  font-weight: 600;
}

.ride-details .fare-row dd {
  color: #E65A16;
}

.open-ride-button {
  width: 100%;
  min-height: 38px;
  border: 0;
  border-radius: 7px;
  background: #F45100;
  color: #FFFFFF;
  padding: 0.55rem 0.75rem;
  font: inherit;
  font-size: 0.66rem;
  font-weight: 700;
  cursor: pointer;
}

.open-ride-button:hover,
.open-ride-button:focus-visible {
  background: #D74700;
  outline: 2px solid #D74700;
  outline-offset: 2px;
}

.empty-rides {
  display: grid;
  min-height: 260px;
  justify-items: center;
  align-content: center;
  gap: 0.55rem;
  text-align: center;
}

.empty-mark {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border-radius: 50%;
  background: #F0F0ED;
  color: #828780;
  font-size: 1.2rem;
}

.empty-rides h2 {
  margin: 0;
  font-family: 'Poppins', sans-serif;
  font-size: 0.95rem;
}

.empty-rides p {
  max-width: 320px;
  margin: 0 0 0.35rem;
  color: #777D77;
  font-size: 0.68rem;
  line-height: 1.45;
}
</style>
