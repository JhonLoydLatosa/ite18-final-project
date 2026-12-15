<script setup lang="ts">
import type { DriverHistoryTrip } from '~/types/driver'

useHead({
  title: 'Driver Dashboard | SAKAY'
})

const authStore = useAuthStore()
const api = useApi()
const isOnline = useState<boolean>('sakay-driver-online', () => false)
const router = useRouter()
const historyFilter = ref<'All' | 'Completed' | 'Cancelled'>('All')
const notificationsOpen = ref(false)

function makeAvatar(background: string, skin: string, hair: string, shirt: string): string {
  const illustration = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="${background}"/><path d="M13 96c2-20 15-31 35-31s33 11 35 31" fill="${shirt}"/><ellipse cx="48" cy="42" rx="20" ry="24" fill="${skin}"/><path d="M27 41c-1-21 10-31 23-31 15 0 23 11 20 30-5-3-9-9-11-14-8 9-19 13-32 15z" fill="${hair}"/><path d="M40 49c2 2 4 3 8 3s6-1 8-3" fill="none" stroke="#67453B" stroke-linecap="round" stroke-width="2"/></svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(illustration)}`
}

const sampleTrips: DriverHistoryTrip[] = [
  {
    id: 'RD-012',
    passenger: 'Mika Santos',
    initials: 'MS',
    photoUrl: makeAvatar('#E7EDE8', '#D6A27D', '#342722', '#7F9B8B'),
    rating: 5,
    pickupName: 'Guingona Park',
    destinationName: 'Caraga State University',
    pickup: [8.9477, 125.5432],
    destination: [8.9564, 125.597],
    date: 'Nov 28, 2026 · 4:32 PM',
    fare: 150,
    status: 'Completed'
  },
  {
    id: 'RD-013',
    passenger: 'Noah Reyes',
    initials: 'NR',
    photoUrl: makeAvatar('#F1E8DF', '#B87959', '#29211D', '#73869A'),
    rating: 4.8,
    pickupName: 'SM City Butuan',
    destinationName: 'Robinsons Place Butuan',
    pickup: [8.9455, 125.5337],
    destination: [8.942, 125.5199],
    date: 'Nov 27, 2026 · 11:15 AM',
    fare: 120,
    status: 'Completed'
  },
  {
    id: 'RD-014',
    passenger: 'Aira Lim',
    initials: 'AL',
    photoUrl: makeAvatar('#E8E8F0', '#E0B090', '#48332B', '#A58B9B'),
    rating: 5,
    pickupName: 'Gaisano Mall',
    destinationName: 'Father Saturnino Urios University',
    pickup: [8.9439, 125.5317],
    destination: [8.9482, 125.5418],
    date: 'Nov 26, 2026 · 8:42 AM',
    fare: 80,
    status: 'Completed'
  }
]

const historyTrips = ref<DriverHistoryTrip[]>(sampleTrips)
onMounted(async () => {
  try {
    const records = await api<any[]>('/trips')
    const driverId = authStore.user?.role === 'driver' ? authStore.user.id : undefined
    historyTrips.value = records
      .filter((trip) => !trip.driverId || trip.driverId === driverId)
      .map((trip) => ({
        ...trip,
        id: String(trip.id),
        initials: trip.initials || String(trip.passenger || 'R').split(/\s+/).map((part: string) => part[0]).join('').slice(0, 2).toUpperCase(),
        photoUrl: trip.photoUrl || makeAvatar('#E7EDE8', '#D6A27D', '#342722', '#7F9B8B'),
        rating: typeof trip.rating === 'number' ? trip.rating : null,
        pickup: Array.isArray(trip.pickup) ? trip.pickup : [8.9477, 125.5432],
        destination: Array.isArray(trip.destination) ? trip.destination : [8.9564, 125.597],
        status: trip.status === 'Cancelled' ? 'Cancelled' : 'Completed',
        fare: Number(trip.fare || 0)
      } as DriverHistoryTrip))
      .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  } catch {
    // Keep the existing sample history visible if the mock API is offline.
  }
})
const filteredHistory = computed(() => historyFilter.value === 'All'
  ? historyTrips.value
  : historyTrips.value.filter((trip) => trip.status === historyFilter.value))
const mapTrips = computed(() => filteredHistory.value.filter((trip) => trip.status === 'Completed'))
const completedTrips = computed(() => historyTrips.value.filter((trip) => trip.status === 'Completed'))
const totalEarnings = computed(() => completedTrips.value.reduce((sum, trip) => sum + trip.fare, 0))
const averageRating = computed(() => {
  const ratedTrips = completedTrips.value.filter((trip) => trip.rating !== null)
  if (!ratedTrips.length) return '—'
  return (ratedTrips.reduce((sum, trip) => sum + (trip.rating ?? 0), 0) / ratedTrips.length).toFixed(1)
})
const driverName = computed(() => authStore.user?.role === 'driver'
  ? authStore.user.firstName
  : 'Driver')

function formatPeso(amount: number): string {
  return `₱${amount.toLocaleString('en-PH')}`
}

function toggleAvailability() {
  isOnline.value = !isOnline.value
}
</script>

<template>
  <main class="driver-dashboard">
    <header id="dashboard-top" class="dashboard-header">
      <div class="brand">
        <img src="/images/sakay-logo.png" alt="SAKAY" class="brand-logo" />
      </div>

      <div class="header-copy">
        <h1>Driver Dashboard</h1>
        <p class="header-subtitle">
          Welcome back, {{ driverName }}. {{ isOnline ? 'You are online and ready for rides.' : 'Go online to receive rides.' }}
        </p>
      </div>

      <div class="header-actions">
        <button
          class="availability-switch"
          type="button"
          role="switch"
          :aria-checked="isOnline"
          :aria-label="isOnline ? 'Go offline' : 'Go online'"
          @click="toggleAvailability"
        >
          <span class="availability-label">{{ isOnline ? 'ONLINE' : 'OFFLINE' }}</span>
          <span class="switch-track" :class="{ 'switch-on': isOnline }">
            <span class="switch-knob"></span>
          </span>
        </button>
        <div class="notification-wrap">
          <button
            class="notification-button"
            type="button"
            aria-label="Notifications"
            :aria-expanded="notificationsOpen"
            @click="notificationsOpen = !notificationsOpen"
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
            </svg>
          </button>
          <div v-if="notificationsOpen" class="notification-popover" role="status">
            <strong>You're all caught up</strong>
            <span>No new notifications.</span>
          </div>
        </div>
      </div>
    </header>

    <div v-if="isOnline" class="dashboard-content">
      <section class="status-banner" aria-live="polite">
        <span class="status-check" aria-hidden="true">✓</span>
        <div>
          <strong>You’re online and available</strong>
        </div>
      </section>

      <section id="earnings" class="summary-grid" aria-label="Driver summary">
        <article class="summary-card">
          <span class="summary-icon rides-icon" aria-hidden="true">↗</span>
          <div>
            <p class="summary-label">Completed rides</p>
            <p class="summary-value">{{ completedTrips.length }}</p>
          </div>
        </article>
        <article class="summary-card">
          <span class="summary-icon earnings-icon" aria-hidden="true">₱</span>
          <div>
            <p class="summary-label">Earnings</p>
            <p class="summary-value">{{ formatPeso(totalEarnings) }}</p>
          </div>
        </article>
        <article class="summary-card">
          <span class="summary-icon rating-icon" aria-hidden="true">★</span>
          <div>
            <p class="summary-label">Passenger rating</p>
            <p class="summary-value">{{ averageRating }}<span class="rating-out-of"> / 5</span></p>
          </div>
        </article>
      </section>

      <section class="dashboard-panel map-panel">
        <div class="panel-heading">
          <div>
            <p class="eyebrow">BUTUAN CITY</p>
            <h2>Ride history map</h2>
            <p class="panel-subtitle">Each drop pin marks a completed ride and its passenger rating.</p>
          </div>
          <span class="map-count">{{ mapTrips.length }} rides</span>
        </div>
        <DriverHistoryMap :trips="mapTrips" />
      </section>

      <section id="ride-history" class="dashboard-panel history-panel">
        <div class="panel-heading history-heading">
          <div>
            <p class="eyebrow">YOUR ACTIVITY</p>
            <h2>Recent ride history</h2>
          </div>
          <div class="history-filters" aria-label="Filter ride history">
            <button
              v-for="filter in ['All', 'Completed', 'Cancelled'] as const"
              :key="filter"
              type="button"
              :class="{ 'filter-active': historyFilter === filter }"
              :aria-pressed="historyFilter === filter"
              @click="historyFilter = filter"
            >
              {{ filter }}
            </button>
          </div>
        </div>

        <div class="history-list">
          <article v-for="trip in filteredHistory" :key="trip.id" class="history-row">
            <img class="passenger-avatar" :src="trip.photoUrl" :alt="`${trip.passenger} profile`" />
            <div class="trip-details">
              <div class="passenger-line">
                <h3>{{ trip.passenger }}</h3>
                <span v-if="trip.rating !== null" class="passenger-rating">
                  <span aria-hidden="true">★</span> {{ trip.rating.toFixed(1) }} <span class="out-of">/ 5</span>
                </span>
                <span v-else class="no-rating">Not rated</span>
              </div>
              <p class="trip-route">{{ trip.pickupName }} <span aria-hidden="true">→</span> {{ trip.destinationName }}</p>
              <p class="trip-date">{{ trip.date }} · {{ trip.id }}</p>
            </div>
            <div class="trip-fare">
              <strong>{{ trip.status === 'Cancelled' ? '—' : formatPeso(trip.fare) }}</strong>
              <span :class="['trip-status', trip.status === 'Completed' ? 'completed' : 'cancelled']">
                {{ trip.status }}
              </span>
            </div>
          </article>
          <p v-if="!filteredHistory.length" class="empty-history">No rides in this category.</p>
        </div>
      </section>

    </div>

    <section v-else class="offline-content" aria-live="polite">
      <div class="offline-card">
        <span class="offline-status"><span></span> DRIVER STATUS</span>
        <h2>You are Offline!</h2>
        <p>You’re currently offline and won’t receive ride booking requests.</p>
        <button class="go-online-button" type="button" @click="toggleAvailability">Go Online</button>
        <span class="offline-hint">Tap “Go Online” to start receiving ride requests.</span>
      </div>
    </section>

    <DriverBottomNav active="dashboard" />
  </main>
</template>

<style scoped>
.driver-dashboard {
  min-height: 100vh;
  padding: 1rem 1rem 5rem;
  background: #F3F3F1;
  color: #292D2A;
  font-family: 'Inter', sans-serif;
}

.dashboard-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: 0 0 1rem;
}

.brand {
  flex: 0 0 72px;
  display: grid;
  width: 72px;
  height: 44px;
  place-items: center;
  overflow: hidden;
  border: 0;
  border-radius: 0;
  background: transparent;
}

.brand-logo {
  width: 72px;
  height: 44px;
  object-fit: contain;
}

.header-copy {
  flex: 1;
  min-width: 0;
}

.eyebrow {
  margin: 0 0 0.3rem;
  color: #8A8D87;
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.11em;
}

.header-copy h1 {
  margin: 0;
  color: #292D2A;
  font-family: 'Poppins', sans-serif;
  font-size: clamp(1rem, 2.8vw, 1.3rem);
  font-weight: 700;
  line-height: 1.25;
}

.header-subtitle {
  margin: 0.18rem 0 0;
  color: #747A74;
  font-size: 0.7rem;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.availability-switch {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  border: 0;
  border-radius: 8px;
  background: transparent;
  padding: 0.35rem 0;
  color: #E96525;
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  cursor: pointer;
}

.availability-label {
  min-width: 45px;
  text-align: right;
}

.switch-track {
  display: flex;
  align-items: center;
  width: 28px;
  height: 16px;
  margin-left: 0.1rem;
  border-radius: 99px;
  background: #D5D6D3;
  padding: 2px;
  transition: background 0.2s ease;
}

.switch-on {
  background: #E96525;
}

.switch-knob {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #FFFFFF;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.18);
  transition: transform 0.2s ease;
}

.switch-on .switch-knob {
  transform: translateX(12px);
}

.notification-wrap {
  position: relative;
}

.notification-button {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border: 0;
  border-radius: 11px;
  background: transparent;
  color: #3D423E;
  cursor: pointer;
}

.notification-button:hover {
  background: #EAEAE7;
}

.notification-button svg {
  width: 21px;
  height: 21px;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
}

.notification-popover {
  position: absolute;
  z-index: 20;
  top: calc(100% + 0.5rem);
  right: 0;
  display: grid;
  width: 205px;
  gap: 0.25rem;
  border: 1px solid #E7E7E2;
  border-radius: 12px;
  background: #FFFFFF;
  padding: 0.8rem;
  box-shadow: 0 8px 25px rgba(34, 39, 35, 0.12);
}

.notification-popover strong {
  color: #373C38;
  font-size: 0.75rem;
}

.notification-popover span {
  color: #818680;
  font-size: 0.67rem;
}

.dashboard-content {
  display: grid;
  gap: 1rem;
  margin: 0;
}

.status-banner {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border: 1px solid #DDE9DF;
  border-radius: 14px;
  background: #EFF6F0;
  padding: 0.85rem 1rem;
}

.status-check {
  flex: 0 0 30px;
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border-radius: 50%;
  background: #DDEEE0;
  color: #397B4E;
  font-weight: 800;
}

.status-banner strong {
  color: #315C3D;
  font-size: 0.8rem;
}

.status-banner p {
  margin: 0.15rem 0 0;
  color: #66776A;
  font-size: 0.68rem;
}

.sample-badge {
  margin-left: auto;
  border-radius: 999px;
  background: #E4EFE5;
  padding: 0.35rem 0.55rem;
  color: #50745A;
  font-size: 0.58rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
}

.summary-card,
.dashboard-panel {
  border: 1px solid #EAEAE5;
  border-radius: 16px;
  background: #FFFFFF;
  box-shadow: 0 3px 12px rgba(41, 45, 42, 0.025);
}

.summary-card {
  display: flex;
  align-items: flex-start;
  gap: 0.7rem;
  min-width: 0;
  padding: 0.95rem;
}

.summary-icon {
  flex: 0 0 34px;
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border-radius: 11px;
  font-size: 1rem;
  font-weight: 700;
}

.rides-icon {
  background: #E9F0EA;
  color: #507A59;
}

.earnings-icon {
  background: #FFF0E5;
  color: #C86529;
}

.rating-icon {
  background: #F7F1DE;
  color: #AB812D;
}

.summary-label {
  margin: 0 0 0.3rem;
  color: #858A84;
  font-size: 0.67rem;
}

.summary-value {
  margin: 0;
  color: #303632;
  font-family: 'Poppins', sans-serif;
  font-size: clamp(1.05rem, 3vw, 1.35rem);
  font-weight: 700;
  line-height: 1.15;
}

.rating-out-of {
  color: #8A8F88;
  font-family: 'Inter', sans-serif;
  font-size: 0.7rem;
  font-weight: 500;
}

.summary-note {
  margin: 0.25rem 0 0;
  color: #A0A49F;
  font-size: 0.62rem;
}

.dashboard-panel {
  padding: 1rem;
}

.panel-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.85rem;
}

.panel-heading h2,
.availability-copy h2 {
  margin: 0;
  color: #303632;
  font-family: 'Poppins', sans-serif;
  font-size: 1rem;
  font-weight: 700;
}

.panel-subtitle {
  margin: 0.28rem 0 0;
  color: #858A84;
  font-size: 0.72rem;
}

.map-count {
  flex: 0 0 auto;
  border-radius: 999px;
  background: #F3F4F0;
  padding: 0.38rem 0.6rem;
  color: #6C736C;
  font-size: 0.66rem;
  font-weight: 600;
}

.history-heading {
  align-items: flex-end;
}

.history-filters {
  display: flex;
  gap: 0.25rem;
  border-radius: 9px;
  background: #F4F4F1;
  padding: 0.2rem;
}

.history-filters button {
  border: 0;
  border-radius: 7px;
  background: transparent;
  padding: 0.4rem 0.55rem;
  color: #777D77;
  font-size: 0.63rem;
  cursor: pointer;
}

.history-filters button.filter-active {
  background: #FFFFFF;
  color: #4F7459;
  box-shadow: 0 1px 3px rgba(40, 50, 42, 0.08);
  font-weight: 700;
}

.history-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border-top: 1px solid #F0F0EC;
  padding: 0.8rem 0;
}

.history-row:first-child {
  border-top: 0;
}

.passenger-avatar {
  flex: 0 0 42px;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  object-fit: cover;
  background: #E9ECE7;
}

.trip-details {
  flex: 1;
  min-width: 0;
}

.passenger-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.4rem 0.55rem;
}

.passenger-line h3 {
  margin: 0;
  color: #3D433E;
  font-size: 0.78rem;
  font-weight: 700;
}

.passenger-rating {
  color: #96742D;
  font-size: 0.66rem;
  font-weight: 700;
}

.passenger-rating > span:first-child {
  color: #C59230;
}

.out-of {
  color: #9B9E99;
  font-weight: 400;
}

.no-rating {
  color: #9B9E99;
  font-size: 0.65rem;
}

.trip-route {
  overflow: hidden;
  margin: 0.22rem 0 0;
  color: #626963;
  font-size: 0.69rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.trip-route span {
  padding: 0 0.2rem;
  color: #A4A8A2;
}

.trip-date {
  margin: 0.2rem 0 0;
  color: #999E98;
  font-size: 0.61rem;
}

.trip-fare {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.28rem;
}

.trip-fare strong {
  color: #404740;
  font-size: 0.78rem;
}

.trip-status {
  border-radius: 999px;
  padding: 0.2rem 0.45rem;
  font-size: 0.58rem;
  font-weight: 700;
}

.trip-status.completed {
  background: #E9F3EA;
  color: #53805B;
}

.trip-status.cancelled {
  background: #F4EEEE;
  color: #9B6B63;
}

.empty-history {
  margin: 0;
  border-top: 1px solid #F0F0EC;
  padding: 1rem 0;
  color: #858A84;
  font-size: 0.78rem;
  text-align: center;
}

.availability-panel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem;
}

.profile-sign-out {
  border: 1px solid #E8E8E3;
  border-radius: 9px;
  background: #FFFFFF;
  padding: 0.5rem 0.75rem;
  color: #6C716C;
  font-size: 0.7rem;
  font-weight: 600;
  cursor: pointer;
}

.profile-sign-out:hover {
  border-color: #E96525;
  color: #C6531A;
}

.availability-copy > p:last-child {
  margin: 0.3rem 0 0;
  color: #777D77;
  font-size: 0.75rem;
}

.profile-status {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  border-radius: 999px;
  background: #EFF6F0;
  padding: 0.4rem 0.6rem;
  color: #497453;
  font-size: 0.66rem;
  font-weight: 700;
}

.profile-status span {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #3F9B68;
}


.offline-content {
  display: flex;
  min-height: clamp(400px, 62vh, 520px);
  margin: 0;
  border: 1px solid #E4E5E1;
  border-radius: 15px;
  background: #E9EAE7;
  padding: 0.65rem;
}

.offline-card {
  display: flex;
  flex: 1;
  min-height: 375px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 12px;
  background: #FFFFFF;
  padding: 2rem 1.5rem;
  text-align: center;
}

.offline-status {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  margin-bottom: 0.8rem;
  color: #8A8F89;
  font-size: 0.58rem;
  font-weight: 700;
  letter-spacing: 0.09em;
}

.offline-status span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #A4A8A2;
}

.offline-card h2 {
  margin: 0;
  color: #252A26;
  font-family: 'Poppins', sans-serif;
  font-size: clamp(1.2rem, 3.5vw, 1.45rem);
}

.offline-card > p {
  max-width: 280px;
  margin: 0.75rem 0 1.15rem;
  color: #656B65;
  font-size: 0.8rem;
  line-height: 1.55;
}

.go-online-button {
  border: 0;
  border-radius: 11px;
  background: #F05A12;
  min-width: 160px;
  padding: 0.72rem 1.4rem;
  color: #FFFFFF;
  font-family: 'Inter', sans-serif;
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 5px 12px rgba(240, 90, 18, 0.18);
  transition: background 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
}

.go-online-button:hover {
  background: #D94B0A;
  box-shadow: 0 7px 16px rgba(217, 75, 10, 0.22);
  transform: translateY(-1px);
}

.offline-hint {
  margin-top: 0.55rem;
  color: #9A9F99;
  font-size: 0.6rem;
}

button:focus-visible,
a:focus-visible {
  outline: 2px solid #CA602C;
  outline-offset: 3px;
}

@media (min-width: 720px) {
  .driver-dashboard {
    padding-top: 1.5rem;
  }

  .dashboard-header {
    margin-bottom: 1.35rem;
  }

  .summary-grid {
    gap: 1rem;
  }

  .summary-card {
    align-items: center;
    padding: 1.15rem;
  }

  .dashboard-panel {
    padding: 1.1rem;
  }

}

@media (min-width: 680px) {
  .brand {
    display: none;
  }

  .offline-content {
    min-height: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    padding: 0;
  }

  .offline-card {
    width: min(100%, 400px);
    min-height: 0;
    flex: none;
    align-items: stretch;
    justify-content: flex-start;
    border-radius: 14px;
    padding: 1.25rem;
    text-align: left;
  }

  .offline-status {
    display: none;
  }

  .offline-card h2 {
    font-size: 1.1rem;
  }

  .offline-card > p {
    max-width: none;
    margin: 0.3rem 0 1rem;
    font-size: 0.85rem;
  }

  .go-online-button {
    width: 100%;
    min-width: 0;
    padding: 0.62rem 1.1rem;
    font-size: 0.82rem;
  }

  .offline-hint {
    text-align: center;
    font-size: 0.72rem;
  }
}

@media (max-width: 560px) {
  .driver-dashboard {
    padding: 1rem 0.8rem 6rem;
  }

  .dashboard-header {
    gap: 0.5rem;
  }

  .brand {
    flex-basis: 50px;
    width: 50px;
    height: 36px;
  }

  .brand-logo {
    width: 50px;
    height: 36px;
  }

  .header-actions {
    gap: 0.35rem;
    flex-direction: row;
    align-items: center;
  }

  .availability-switch {
    gap: 0.3rem;
    padding: 0.3rem 0;
    font-size: 0.56rem;
  }

  .summary-grid {
    gap: 0.45rem;
  }

  .summary-card {
    flex-direction: column;
    gap: 0.4rem;
    padding: 0.7rem;
  }

  .summary-icon {
    width: 29px;
    height: 29px;
    flex-basis: 29px;
    border-radius: 9px;
    font-size: 0.85rem;
  }

  .summary-label {
    min-height: 1.6em;
    font-size: 0.61rem;
  }

  .summary-note {
    min-height: 2.4em;
    font-size: 0.56rem;
    line-height: 1.25;
  }

  .dashboard-panel {
    padding: 0.8rem;
  }

  .panel-heading h2,
  .availability-copy h2 {
    font-size: 0.9rem;
  }

  .panel-subtitle {
    max-width: 230px;
    font-size: 0.66rem;
    line-height: 1.4;
  }

  .history-filters button {
    padding: 0.35rem 0.4rem;
    font-size: 0.58rem;
  }

  .history-row {
    gap: 0.55rem;
  }

  .passenger-avatar {
    flex-basis: 36px;
    width: 36px;
    height: 36px;
  }

  .trip-route {
    max-width: 52vw;
    font-size: 0.64rem;
  }

  .trip-date {
    font-size: 0.57rem;
  }

  .trip-fare strong {
    font-size: 0.72rem;
  }

  .trip-status {
    font-size: 0.54rem;
  }

  .sample-badge {
    align-self: flex-start;
    margin-top: 0.1rem;
    font-size: 0.51rem;
  }

  .status-banner {
    align-items: flex-start;
    gap: 0.55rem;
    padding: 0.75rem;
  }

  .status-banner p {
    max-width: 215px;
    line-height: 1.4;
  }

  .status-check {
    flex-basis: 25px;
    width: 25px;
    height: 25px;
  }
}
</style>
