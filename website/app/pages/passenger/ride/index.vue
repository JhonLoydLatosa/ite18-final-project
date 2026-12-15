<script setup lang="ts">
import type { RideStatus } from '~/stores/passenger-ride'
import type { CancellationOutcome } from '~/composables/useCancellationPolicy'

useHead({ title: 'Ride Status - SAKAY' })

const rideStore = usePassengerRideStore()
const authStore = useAuthStore()
const requestSyncError = ref('')
const router = useRouter()
const ride = computed(() => rideStore.ride)
const passengerNotice = useState('sakay-passenger-ride-notice', () => '')
const cancelDialogOpen = ref(false)
const cancelWarningOpen = ref(false)
const cancelReason = ref('')
const cancelDescription = ref('')
const cancelError = ref('')
const cancelling = ref(false)
const cancellationPolicy = useCancellationPolicy()
const currentTime = ref(Date.now())
let clockInterval: ReturnType<typeof setInterval> | null = null
const cancellationReasons = [
  'Change of plans',
  'Found another transportation option',
  'Incorrect pickup or destination location',
  'Long waiting time',
  'Booking made by mistake',
  'Emergency or personal matter',
  'Other',
]
const cancellationWarningApplies = computed(() => {
  const acceptedAt = ride.value?.acceptedAt
    ? Date.parse(ride.value.acceptedAt)
    : ride.value?.status === 'accepted' || ride.value?.status === 'arrived'
      ? Date.parse(ride.value.createdAt)
      : Number.NaN
  return Number.isFinite(acceptedAt) && currentTime.value - acceptedAt > 5 * 60 * 1000
})
const steps: { status: RideStatus; label: string }[] = [
  { status: 'requested', label: 'Requested' },
  { status: 'accepted', label: 'Accepted' },
  { status: 'arrived', label: 'Arrived' },
  { status: 'ongoing', label: 'Ongoing' },
  { status: 'completed', label: 'Completed' }
]

const currentStep = computed(() => {
  const index = steps.findIndex((step) => step.status === ride.value?.status)
  return index
})

const heading = computed(() => {
  switch (ride.value?.status) {
    case 'requested': return 'Finding a Driver'
    case 'accepted': return 'Driver Assigned'
    case 'arrived': return 'Driver Arrived'
    case 'ongoing': return 'Ride in Progress'
    case 'completed': return 'Ride Completed'
    default: return 'Ride Status'
  }
})

const description = computed(() => {
  switch (ride.value?.status) {
    case 'requested': return 'We are looking for a driver near you.'
    case 'accepted': return 'Your driver accepted the request and is on the way.'
    case 'arrived': return 'Your driver is at the pickup point.'
    case 'ongoing': return 'Your trip is underway.'
    case 'completed': return 'You have arrived at your destination.'
    default: return ''
  }
})

const nextActionLabel = computed(() => {
  switch (ride.value?.status) {
    case 'requested': return 'Confirm driver acceptance'
    case 'accepted': return 'Confirm driver arrival'
    case 'arrived': return 'Start ride'
    case 'ongoing': return 'Complete ride'
    default: return ''
  }
})

onMounted(() => {
  rideStore.hydrate()
  if (!ride.value || ride.value.status === 'draft') {
    void router.replace('/passenger')
  } else {
    if (ride.value.status === 'requested' && authStore.user?.role === 'passenger') {
      void ensurePassengerRideRequest(ride.value, authStore.user).catch(() => {
        requestSyncError.value = 'Your ride request could not reach drivers. Check that the Mock API is running.'
      })
    }
    clockInterval = setInterval(() => {
      currentTime.value = Date.now()
    }, 1000)
  }
})

function advanceRideProgress() {
  rideStore.advanceRideProgress()
}

function openCancelDialog() {
  cancelReason.value = ''
  cancelDescription.value = ''
  cancelError.value = ''
  cancelWarningOpen.value = false
  cancelDialogOpen.value = true
}

function continueCancellation() {
  if (!cancelReason.value) {
    cancelError.value = 'Select a cancellation reason to continue.'
    return
  }
  if (cancelReason.value === 'Other' && !cancelDescription.value.trim()) {
    cancelError.value = 'Enter a reason before continuing.'
    return
  }
  cancelError.value = ''
  if (cancellationWarningApplies.value) {
    cancelWarningOpen.value = true
    return
  }
  completePassengerCancellation()
}

async function completePassengerCancellation() {
  if (cancelling.value) return

  const rideId = rideStore.ride?.id ?? ''
  const reason = cancelReason.value
  cancelling.value = true
  let outcome: CancellationOutcome
  try {
    outcome = await cancellationPolicy.recordCancellation({ rideId, reason, description: reason === 'Other' ? cancelDescription.value : undefined })
  } catch {
    cancelling.value = false
    cancelError.value = 'Cancellation could not be saved. Please try again.'
    return
  }
  if (!rideStore.cancelRide(reason, 'passenger')) {
    cancelling.value = false
    cancelError.value = 'This ride can no longer be cancelled.'
    return
  }
  cancelling.value = false
  cancelDialogOpen.value = false

  if (outcome.status === 'restricted') {
    await router.push({ path: '/account-suspended', query: { until: outcome.until, started: outcome.startedAt } })
    return
  }

  passengerNotice.value = 'Your ride was cancelled. No fee was applied.'
    + (outcome.status === 'warning' ? ` ${CANCELLATION_WARNING}` : '')
  void router.push('/passenger')
}

// A completed ride ends the streak of consecutive cancellations.
watch(
  () => ride.value?.status === 'completed' ? ride.value.id : null,
  (rideId) => {
    if (rideId) void cancellationPolicy.recordCompletion(rideId)
  },
  { immediate: true }
)

watch(
  () => ride.value?.status === 'cancelled' && ride.value.cancelledBy === 'driver'
    ? ride.value.id
    : null,
  (rideId) => {
    if (!rideId) return
    passengerNotice.value = ride.value.cancellationReason === 'Passenger No-Show'
      ? 'Your driver cancelled the ride because you were marked as a no-show.'
      : 'Your driver cancelled the trip.'
    rideStore.clearRide()
    void router.replace('/passenger')
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  if (clockInterval !== null) clearInterval(clockInterval)
})

function closeCancelDialog() {
  cancelDialogOpen.value = false
  cancelWarningOpen.value = false
  cancelError.value = ''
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

    <section v-if="ride && ride.status !== 'draft'" class="flow-content">
      <p v-if="rideStore.persistenceWarning" class="status-note" role="status">
        {{ rideStore.persistenceWarning }}
      </p>
      <header class="flow-heading">
        <h1>{{ heading }}</h1>
        <p>{{ description }}</p>
      </header>

      <section v-if="ride.status === 'cancelled'" class="flow-card">
        <h2>Ride request cancelled</h2>
        <p>Your request was cancelled. No fare was charged.</p>
        <NuxtLink to="/passenger" class="primary-button">Back to home</NuxtLink>
      </section>

      <section v-else class="flow-card" aria-labelledby="ride-status-heading">
        <h2 id="ride-status-heading" class="sr-only">Ride progress</h2>
        <ol class="status-steps" aria-label="Ride status">
          <li
            v-for="(step, index) in steps"
            :key="step.status"
            :class="{
              'is-complete': index < currentStep,
              'is-active': index === currentStep
            }"
          >
            {{ step.label }}
          </li>
        </ol>

        <p v-if="ride.status === 'requested'" class="searching-message">
          <span class="loading-ring" aria-hidden="true"></span>
          <strong>{{ requestSyncError || 'Finding a driver...' }}</strong>
        </p>
        <div v-if="ride.driver" class="driver-card">
          <span class="driver-avatar" aria-hidden="true">{{ ride.driver.name.charAt(0) }}</span>
          <div class="driver-details">
            <strong>{{ ride.driver.name }}</strong>
            <span>{{ ride.driver.vehicle }} · {{ ride.driver.plate }} · ★ {{ ride.driver.rating }}</span>
          </div>
          <span v-if="ride.status === 'accepted'" class="driver-eta">
            {{ ride.driver.etaMinutes }} min<br />away
          </span>
        </div>

        <dl class="summary-list">
          <div><dt>Pickup</dt><dd>{{ ride.pickup.label }}</dd></div>
          <div><dt>Destination</dt><dd>{{ ride.destination.label }}</dd></div>
          <div><dt>Distance</dt><dd>{{ (ride.distanceMeters / 1000).toFixed(1) }} km</dd></div>
          <div><dt>Payment Method</dt><dd>{{ ride.paymentMethod }}</dd></div>
          <div><dt>Payment Status</dt><dd>{{ ride.paymentStatus }}</dd></div>
          <div class="fare-row"><dt>Estimated Fare</dt><dd>₱ {{ ride.estimatedFare.toFixed(2) }}</dd></div>
          <div v-if="ride.status === 'ongoing'">
            <dt>Route Distance</dt><dd>{{ (ride.distanceMeters / 1000).toFixed(1) }} km</dd>
          </div>
        </dl>

        <div class="action-stack">
          <button
            v-if="nextActionLabel"
            type="button"
            class="primary-button"
            @click="advanceRideProgress"
          >
            {{ nextActionLabel }}
          </button>
          <NuxtLink
            v-else-if="ride.status === 'completed'"
            to="/passenger/ride/transaction"
            class="primary-button"
          >
            View payment details
          </NuxtLink>
          <button
            v-if="['requested', 'accepted', 'arrived'].includes(ride.status)"
            type="button"
            class="secondary-button"
            @click="openCancelDialog"
          >
            Cancel Ride
          </button>
        </div>
      </section>
    </section>

    <section v-else-if="!ride" class="flow-content">
      <div class="flow-card empty-card">
        <h1>No active ride</h1>
        <p>Choose your pickup and destination to start a booking.</p>
        <NuxtLink to="/passenger" class="primary-button">Book a ride</NuxtLink>
      </div>
    </section>

    <div v-if="cancelDialogOpen" class="cancel-overlay" @click.self="closeCancelDialog">
      <section
        class="cancel-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-dialog-title"
      >
        <template v-if="cancelWarningOpen">
          <h2 id="cancel-dialog-title">Cancellation fee warning</h2>
          <p>A ₱50 cancellation fee may apply because more than 5 minutes have passed since the driver accepted.</p>
          <p v-if="cancelError" class="field-error" role="alert">{{ cancelError }}</p>
          <div class="cancel-dialog-actions">
            <button type="button" class="secondary-button" @click="cancelWarningOpen = false">Go Back</button>
            <button type="button" class="primary-button" @click="completePassengerCancellation">Confirm Cancellation</button>
          </div>
        </template>
        <template v-else>
          <h2 id="cancel-dialog-title">Cancel Ride</h2>
          <p>Choose why you are cancelling this ride.</p>
          <fieldset class="cancel-reasons">
            <legend class="sr-only">Cancellation reason</legend>
            <label v-for="reason in cancellationReasons" :key="reason">
              <input v-model="cancelReason" type="radio" name="passenger-cancel-reason" :value="reason" />
              <span>{{ reason }}</span>
            </label>
          </fieldset>
          <label v-if="cancelReason === 'Other'" class="cancel-description">
            <span>Tell us why you are cancelling</span>
            <textarea v-model="cancelDescription" rows="3" maxlength="200" placeholder="Enter a reason"></textarea>
            <small>{{ cancelDescription.length }}/200 characters</small>
          </label>
          <p v-if="cancelError" class="field-error" role="alert">{{ cancelError }}</p>
          <div class="cancel-dialog-actions">
            <button type="button" class="secondary-button" @click="closeCancelDialog">Keep Ride</button>
            <button type="button" class="primary-button" @click="continueCancellation">Continue</button>
          </div>
        </template>
      </section>
    </div>

    <PassengerBottomNav :active="ride?.status === 'cancelled' ? 'history' : 'rides'" />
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

.flow-heading p {
  margin: 0.2rem 0 0.85rem;
  color: #555555;
  font-size: 0.75rem;
}

.flow-card {
  display: grid;
  gap: 0.75rem;
  border-radius: 16px;
  background: #FFFFFF;
  padding: 1rem;
  box-shadow: 0 3px 14px rgba(0, 0, 0, 0.06);
}

.status-steps {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.status-steps li {
  overflow: hidden;
  border-radius: 999px;
  background: #C7C7C7;
  color: #FFFFFF;
  padding: 0.28rem 0.15rem;
  font-size: clamp(0.48rem, 2vw, 0.62rem);
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.status-steps li.is-complete,
.status-steps li.is-active {
  background: #F47B38;
}

.status-steps li.is-complete {
  background: #229B5B;
}

.searching-message {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  font-size: 0.85rem;
}

.loading-ring {
  width: 22px;
  height: 22px;
  border: 2px solid #F47B38;
  border-right-color: transparent;
  border-radius: 50%;
  animation: spin 0.9s linear infinite;
}

.driver-card {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  margin: 0.15rem 0;
  border: 1px solid #EADDD3;
  border-radius: 15px;
  background: linear-gradient(135deg, #FFF8F3 0%, #FFFFFF 80%);
  padding: 0.75rem;
}

.driver-avatar {
  display: grid;
  width: 48px;
  height: 48px;
  flex: none;
  place-items: center;
  border: 3px solid #FFFFFF;
  border-radius: 50%;
  background: #FFF0E8;
  color: #C94100;
  font-size: 0.78rem;
  font-weight: 700;
  box-shadow: 0 0 0 1px #EADDD3;
}

.driver-details {
  display: grid;
  min-width: 0;
  flex: 1;
  gap: 0.25rem;
}

.driver-details strong {
  display: -webkit-box;
  overflow: hidden;
  color: #28231F;
  font-family: 'Poppins', sans-serif;
  font-size: 0.86rem;
  line-height: 1.25;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.driver-details span {
  color: #716A64;
  font-size: 0.65rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.driver-eta {
  display: inline-flex;
  min-width: 56px;
  flex: none;
  align-items: center;
  justify-content: center;
  border: 1px solid #F1D9CA;
  border-radius: 999px;
  background: #FFF2E9;
  padding: 0.38rem 0.5rem;
  color: #A94315;
  font-size: 0.59rem;
  font-weight: 700;
  line-height: 1.2;
  text-align: center;
}

.summary-list {
  margin: 0;
}

.summary-list > div {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: 1px solid #D8D8D8;
  padding: 0.42rem 0;
  font-size: 0.74rem;
}

.summary-list dt {
  color: #424242;
}

.summary-list dd {
  max-width: 65%;
  margin: 0;
  overflow-wrap: anywhere;
  text-align: right;
}

.summary-list .fare-row dd {
  color: #E45A1B;
  font-weight: 700;
}

.status-note {
  border-radius: 8px;
  background: #FFF4EE;
  color: #773410;
  padding: 0.55rem 0.65rem;
  font-size: 0.66rem;
  line-height: 1.4;
}

.action-stack {
  display: grid;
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
  padding: 0.6rem 0.8rem;
  font: inherit;
  font-size: 0.76rem;
  font-weight: 700;
  text-align: center;
  text-decoration: none;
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

.empty-card p {
  color: #555555;
  font-size: 0.8rem;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.cancel-overlay {
  position: fixed;
  z-index: 2000;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.48);
  padding: 1rem;
}

.cancel-dialog {
  display: grid;
  width: min(100%, 440px);
  gap: 0.8rem;
  border-radius: 16px;
  background: #FFFFFF;
  padding: 1.2rem;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.24);
}

.cancel-dialog h2 {
  font-family: 'Poppins', sans-serif;
  font-size: 1.05rem;
}

.cancel-dialog > p {
  color: #555555;
  font-size: 0.82rem;
  line-height: 1.45;
}

.cancel-reasons {
  display: grid;
  gap: 0.6rem;
  border: 0;
}

.cancel-reasons label {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
  font-size: 0.82rem;
}

.cancel-reasons input {
  margin-top: 0.16rem;
  accent-color: #ED5000;
}

.cancel-description {
  display: grid;
  gap: 0.35rem;
  color: #353535;
  font-size: 0.78rem;
}

.cancel-description textarea {
  width: 100%;
  min-height: 72px;
  resize: vertical;
  border: 1px solid #D9D9D9;
  border-radius: 8px;
  padding: 0.6rem 0.7rem;
  color: #222222;
  font: inherit;
}

.cancel-description textarea:focus {
  outline: 2px solid #F47B38;
  outline-offset: 1px;
}

.cancel-description small {
  color: #777777;
  text-align: right;
}

.cancel-dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
}

.cancel-dialog-actions button {
  min-height: 40px;
  border: 1px solid #F47B38;
  border-radius: 8px;
  padding: 0.5rem 0.7rem;
  font: inherit;
  font-size: 0.74rem;
  font-weight: 700;
  cursor: pointer;
}

.cancel-dialog-actions .primary-button {
  background: #F47B38;
  color: #FFFFFF;
}

.cancel-dialog-actions .secondary-button {
  background: #FFFFFF;
  color: #E45A1B;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
  .loading-ring {
    animation: none;
  }
}
</style>
