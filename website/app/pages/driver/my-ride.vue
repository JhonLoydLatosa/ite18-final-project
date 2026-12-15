<script setup lang="ts">
import * as QRCode from 'qrcode'
import type { DriverCurrentRide, DriverRideStatus } from '~/types/driver'
import type { CancellationOutcome } from '~/composables/useCancellationPolicy'

useHead({
  title: 'My Ride | SAKAY'
})

const authStore = useAuthStore()
const router = useRouter()
const passengerRideStore = usePassengerRideStore()
const isOnline = useState<boolean>('sakay-driver-online', () => false)
const activeRide = useState<DriverCurrentRide | null>(
  'sakay-driver-current-ride',
  () => null
)
const contactMessage = ref('')
const qrCodeDataUrl = ref('')
const qrCodeError = ref('')
const cancelDialogOpen = ref(false)
const cancelReason = ref('')
const cancelDescription = ref('')
const evidenceImage = ref('')
const evidenceFileName = ref('')
const evidenceInput = ref<HTMLInputElement | null>(null)
const cancelError = ref('')
const cancelling = ref(false)
const cancellationPolicy = useCancellationPolicy()
const driverHistory = useDriverRideHistory()
const currentTime = ref(Date.now())
const driverNotice = useState('sakay-driver-cancellation-notice', () => '')
let clockInterval: ReturnType<typeof setInterval> | null = null
const driverCancellationReasons = [
  'Unexpected motorcycle-related issue',
  'Vehicle breakdown or mechanical problem',
  'Accident or road incident',
  'Unable to reach the pickup location',
  'Personal emergency',
  'Health-related issue',
  'Other'
]
const evidenceRequiredReasons = [
  'Unexpected motorcycle-related issue',
  'Vehicle breakdown or mechanical problem',
  'Accident or road incident',
  'Health-related issue'
]
const requiresEvidence = computed(() => evidenceRequiredReasons.includes(cancelReason.value))
const steps = ['Requested', 'Accepted', 'Arrived', 'Ongoing', 'Completed'] as const
const noShowWaitSeconds = computed(() => {
  if (activeRide.value?.status !== 'arrived' || !activeRide.value.arrivedAt) return null
  const arrivedAt = Date.parse(activeRide.value.arrivedAt)
  if (!Number.isFinite(arrivedAt)) return null
  return Math.max(0, Math.ceil((arrivedAt + 5 * 60 * 1000 - currentTime.value) / 1000))
})
const noShowEligible = computed(() => noShowWaitSeconds.value === 0)
const noShowCountdown = computed(() => {
  if (noShowWaitSeconds.value === null) return ''
  const minutes = Math.floor(noShowWaitSeconds.value / 60)
  const seconds = noShowWaitSeconds.value % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
})

const currentStep = computed(() => {
  const stepByStatus: Record<DriverRideStatus, (typeof steps)[number]> = {
    accepted: 'Accepted',
    arrived: 'Arrived',
    ongoing: 'Ongoing',
    completed: 'Completed'
  }
  return activeRide.value ? steps.indexOf(stepByStatus[activeRide.value.status]) : -1
})

onMounted(() => {
  passengerRideStore.hydrate()
  clockInterval = setInterval(() => {
    currentTime.value = Date.now()
  }, 1000)
})

watch(
  () => passengerRideStore.ride,
  (passengerRide) => {
    if (
      passengerRide?.status !== 'cancelled'
      || passengerRide.cancelledBy !== 'passenger'
      || activeRide.value?.passengerRideId !== passengerRide.id
    ) return

    driverNotice.value = `Passenger cancelled the ride. Reason: ${passengerRide.cancellationReason || 'Not provided'}.`
    if (activeRide.value) void driverHistory.save(activeRide.value, 'Cancelled', passengerRide.cancellationReason || 'Passenger cancelled').catch(() => {})
    activeRide.value = null
    void router.replace('/driver/requests')
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  if (clockInterval !== null) clearInterval(clockInterval)
})

function formatPeso(amount: number): string {
  return `₱ ${amount.toFixed(2)}`
}

watch(
  () => {
    const ride = activeRide.value
    return ride?.status === 'ongoing'
      && ride.paymentMethod === 'Online'
      && ride.paymentStatus !== 'PAID'
      ? `${ride.id}:${ride.estimatedFare.toFixed(2)}`
      : ''
  },
  async (paymentReference) => {
    qrCodeDataUrl.value = ''
    qrCodeError.value = ''
    if (!paymentReference) return

    try {
      qrCodeDataUrl.value = await QRCode.toDataURL(
        `SAKAY PAYMENT\n${paymentReference}`,
        { width: 220, margin: 1, errorCorrectionLevel: 'M' }
      )
    } catch {
      qrCodeError.value = 'The payment QR could not be generated.'
    }
  },
  { immediate: true }
)

async function updateRideStatus(expected: DriverRideStatus, next: DriverRideStatus) {
  if (!activeRide.value || activeRide.value.status !== expected) return
  if (
    expected === 'ongoing'
    && next === 'completed'
    && activeRide.value.paymentMethod === 'Online'
    && activeRide.value.paymentStatus !== 'PAID'
  ) {
    contactMessage.value = 'Confirm online payment before ending the trip.'
    return
  }

  if (next === 'completed') {
    try {
      await driverHistory.save(activeRide.value, 'Completed')
    } catch {
      contactMessage.value = 'Ride history could not be saved. Check the connection and try again.'
      return
    }
  }

  activeRide.value = {
    ...activeRide.value,
    status: next,
    ...(next === 'arrived' ? { arrivedAt: new Date().toISOString() } : {}),
    paymentStatus: next === 'completed' ? 'PAID' : activeRide.value.paymentStatus
  }
  if (activeRide.value.passengerRideId) {
    passengerRideStore.updateRideStatusFromDriver(activeRide.value.passengerRideId, next)
  }
  if (next === 'completed') {
    void cancellationPolicy.recordCompletion(activeRide.value.passengerRideId ?? activeRide.value.id)
  }
  contactMessage.value = ''
}

function confirmPaymentReceived() {
  if (
    !activeRide.value
    || activeRide.value.status !== 'ongoing'
    || activeRide.value.paymentMethod !== 'Online'
  ) return

  activeRide.value = { ...activeRide.value, paymentStatus: 'PAID' }
}

function returnToRequests() {
  void router.push('/driver/requests')
}

function finishRide() {
  activeRide.value = null
  void router.push('/driver/requests')
}

function openCancelDialog() {
  cancelReason.value = ''
  cancelDescription.value = ''
  clearEvidence()
  cancelError.value = ''
  cancelDialogOpen.value = true
}

async function confirmCancellation() {
  if (cancelling.value) return

  const ride = activeRide.value
  if (!ride || !cancelReason.value) {
    cancelError.value = 'Select a cancellation reason to continue.'
    return
  }
  if (cancelReason.value === 'Passenger No-Show' && !noShowEligible.value) {
    cancelError.value = 'Passenger No-Show is available only after waiting 5 minutes at the pickup.'
    return
  }
  if (cancelReason.value === 'Other' && !cancelDescription.value.trim()) {
    cancelError.value = 'Describe why you are cancelling this booking.'
    return
  }
  if (requiresEvidence.value && !evidenceImage.value) {
    cancelError.value = 'Upload a verification photo before cancelling for this reason.'
    return
  }

  const reason = cancelReason.value
  cancelling.value = true
  let outcome: CancellationOutcome
  try {
    outcome = await cancellationPolicy.recordCancellation({
      rideId: ride.passengerRideId ?? ride.id,
      reason,
      description: reason === 'Other' ? cancelDescription.value : undefined,
      evidenceImage: requiresEvidence.value ? evidenceImage.value : undefined
    })
    await driverHistory.save(ride, 'Cancelled', reason)
  } catch {
    cancelling.value = false
    cancelError.value = 'Cancellation details could not be saved. Please try again.'
    return
  }
  if (ride.passengerRideId && !passengerRideStore.cancelRide(reason, 'driver')) {
    cancelling.value = false
    cancelError.value = 'This ride can no longer be cancelled.'
    return
  }
  cancelling.value = false

  activeRide.value = null
  cancelDialogOpen.value = false

  if (outcome.status === 'restricted') {
    await router.push({ path: '/account-suspended', query: { until: outcome.until, started: outcome.startedAt } })
    return
  }

  driverNotice.value = `Booking cancelled. Reason: ${reason}.`
    + (outcome.status === 'warning' ? ` ${CANCELLATION_WARNING}` : '')
  void router.push('/driver/requests')
}

function handleEvidenceUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  evidenceImage.value = ''
  evidenceFileName.value = ''
  cancelError.value = ''
  if (!file) return
  const allowed = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowed.includes(file.type)) {
    cancelError.value = 'Choose a JPG, PNG, or WEBP image.'
    input.value = ''
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    cancelError.value = 'The image must be 5 MB or smaller.'
    input.value = ''
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      evidenceImage.value = reader.result
      evidenceFileName.value = file.name
    } else cancelError.value = 'The selected image could not be read.'
  }
  reader.onerror = () => { cancelError.value = 'The selected image could not be read.' }
  reader.readAsDataURL(file)
}

function clearEvidence() {
  evidenceImage.value = ''
  evidenceFileName.value = ''
  if (evidenceInput.value) evidenceInput.value.value = ''
}

function closeCancelDialog() {
  cancelDialogOpen.value = false
  cancelError.value = ''
}

function signOut() {
  isOnline.value = false
  activeRide.value = null
  authStore.logout()
  void router.push('/auth/login?role=driver')
}
</script>

<template>
  <main class="my-ride-page">
    <header class="my-ride-header">
      <NuxtLink to="/driver/dashboard" class="brand" aria-label="SAKAY driver dashboard">
        <img src="/images/sakay-logo.png" alt="SAKAY" class="brand-logo" />
      </NuxtLink>
      <div class="header-copy">
        <p class="eyebrow">DRIVER PORTAL</p>
        <h1>My Ride</h1>
        <p>Monitor your current ride status.</p>
      </div>
      <span class="online-status" :class="{ 'status-offline': !isOnline }">
        <i></i>{{ isOnline ? 'Online' : 'Offline' }}
      </span>
    </header>

    <template v-if="activeRide">
      <DriverRideMap
        :pickup="activeRide.pickup"
        :destination="activeRide.destination"
        :pickup-name="activeRide.pickupName"
        :destination-name="activeRide.destinationName"
      />

      <section class="ride-section-heading">
        <div>
          <p class="eyebrow">ACTIVE TRIP · {{ activeRide.id }}</p>
          <h2>Ride details</h2>
        </div>
      </section>

      <article class="ride-card">
        <div class="ride-progress" aria-label="Ride progress">
          <span
            v-for="(step, index) in steps"
            :key="step"
            class="progress-step"
            :class="{
              'step-complete': index <= currentStep,
              'step-current': index === currentStep
            }"
            :aria-current="index === currentStep ? 'step' : undefined"
          >
            {{ step }}
          </span>
        </div>

        <section class="passenger-card" aria-label="Passenger details">
          <div class="passenger-avatar" aria-hidden="true">{{ activeRide.initials }}</div>
          <div class="passenger-copy">
            <div class="passenger-heading">
              <h3>{{ activeRide.passenger }}</h3>
              <span class="passenger-label">Passenger</span>
            </div>
            <p>{{ activeRide.passengerPhone }} <span>· Sample contact</span></p>
          </div>
        </section>

        <dl class="ride-facts">
          <div class="fact-row">
            <dt><span class="fact-dot pickup-dot"></span>Pickup</dt>
            <dd>{{ activeRide.pickupName }}</dd>
          </div>
          <div class="fact-row">
            <dt><span class="fact-dot destination-dot"></span>Destination</dt>
            <dd>{{ activeRide.destinationName }}</dd>
          </div>
          <div class="fact-row">
            <dt>Distance</dt>
            <dd>{{ activeRide.distanceKm.toFixed(1) }} km</dd>
          </div>
          <div class="fact-row">
            <dt>Payment method</dt>
            <dd>{{ activeRide.paymentMethod }}</dd>
          </div>
          <div class="fact-row">
            <dt>Payment status</dt>
            <dd><span class="payment-badge">{{ activeRide.paymentStatus }}</span></dd>
          </div>
          <div class="fact-row fare-row">
            <dt>Estimated fare</dt>
            <dd>₱ {{ activeRide.estimatedFare.toFixed(2) }}</dd>
          </div>
        </dl>

        <button
          v-if="activeRide.status !== 'completed'"
          class="contact-button"
          type="button"
          @click="contactMessage = 'Passenger contact details are unavailable.'"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
          </svg>
          Contact Passenger
        </button>
        <p v-if="contactMessage && activeRide.status !== 'completed'" class="contact-note" role="status">
          {{ contactMessage }}
        </p>

        <div v-if="activeRide.status !== 'completed'" class="ride-actions" aria-label="Update ride status">
          <button
            type="button"
            :class="{ 'action-ready': activeRide.status === 'accepted' }"
            :disabled="activeRide.status !== 'accepted'"
            @click="updateRideStatus('accepted', 'arrived')"
          >
            Arrived
          </button>
          <button
            type="button"
            :class="{ 'action-ready': activeRide.status === 'arrived' }"
            :disabled="activeRide.status !== 'arrived'"
            @click="updateRideStatus('arrived', 'ongoing')"
          >
            Start Ride
          </button>
          <button
            type="button"
            :class="{ 'action-ready': activeRide.status === 'ongoing' && (activeRide.paymentMethod !== 'Online' || activeRide.paymentStatus === 'PAID') }"
            :disabled="activeRide.status !== 'ongoing' || (activeRide.paymentMethod === 'Online' && activeRide.paymentStatus !== 'PAID')"
            @click="updateRideStatus('ongoing', 'completed')"
          >
            End Trip
          </button>
        </div>

        <button
          v-if="activeRide.status === 'accepted' || activeRide.status === 'arrived' || activeRide.status === 'ongoing'"
          type="button"
          class="cancel-booking-button"
          @click="openCancelDialog"
        >
          Cancel Booking
        </button>

        <div v-if="activeRide.status === 'arrived' && !noShowEligible" class="no-show-wait-note" role="status">
          Passenger No-Show is available after 5 minutes at pickup.
          <span v-if="noShowCountdown"> Wait time remaining: {{ noShowCountdown }}.</span>
        </div>

        <section
          v-if="activeRide.status === 'ongoing' && activeRide.paymentMethod === 'Online'"
          class="payment-collection"
          aria-labelledby="payment-collection-title"
        >
          <h3 id="payment-collection-title">Online payment before trip completion</h3>
          <p class="payment-amount">{{ formatPeso(activeRide.estimatedFare) }}</p>
          <p class="payment-method-copy">Payment method: <strong>{{ activeRide.paymentMethod }}</strong></p>
          <template v-if="activeRide.paymentStatus !== 'PAID'">
            <span class="payment-pending">PAYMENT PENDING</span>
            <img
              v-if="qrCodeDataUrl"
              class="payment-qr"
              :src="qrCodeDataUrl"
              alt="Payment QR reference for this ride"
            />
            <p v-else-if="qrCodeError" class="payment-hint" role="alert">{{ qrCodeError }}</p>
            <p v-else class="payment-hint">Preparing payment QR…</p>
            <p class="payment-hint">Ask the passenger to scan the QR code. Confirm payment after it is received.</p>
            <button type="button" class="payment-confirm-button" @click="confirmPaymentReceived">
              Confirm online payment received
            </button>
          </template>
          <p v-else class="payment-hint" role="status">Payment received. You can now end the trip.</p>
        </section>

        <section
          v-else-if="activeRide.status === 'completed' && activeRide.paymentStatus === 'PAID'"
          class="payment-success"
          role="status"
        >
          <h3>Ride Completed</h3>
          <p>This ride is completed and its payment status is marked as paid.</p>
          <span>Total Fare Collected</span>
          <strong>{{ formatPeso(activeRide.estimatedFare) }}</strong>
          <dl>
            <div><dt>Ride Status</dt><dd>COMPLETED</dd></div>
            <div><dt>Payment Status</dt><dd>PAID</dd></div>
          </dl>
          <button type="button" class="payment-confirm-button" @click="finishRide">Done</button>
        </section>
      </article>

    </template>

    <section v-else class="empty-ride-card">
      <span class="empty-icon" aria-hidden="true">—</span>
      <h2>No active ride</h2>
      <p>Accept a ride request to view its route and trip details here.</p>
      <button type="button" class="primary-button" @click="returnToRequests">View ride requests</button>
    </section>

    <div v-if="cancelDialogOpen" class="cancel-overlay" @click.self="closeCancelDialog">
      <section
        class="cancel-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="driver-cancel-title"
      >
        <h2 id="driver-cancel-title">Cancel Booking</h2>
        <p>Select a reason for cancelling this booking.</p>
        <fieldset class="cancel-reasons">
          <legend class="sr-only">Driver cancellation reason</legend>
          <label v-for="reason in driverCancellationReasons" :key="reason">
            <input v-model="cancelReason" type="radio" name="driver-cancel-reason" :value="reason" />
            <span>{{ reason }}</span>
          </label>
          <label v-if="noShowEligible">
            <input v-model="cancelReason" type="radio" name="driver-cancel-reason" value="Passenger No-Show" />
            <span>Passenger No-Show (5-minute wait complete)</span>
          </label>
        </fieldset>
        <label v-if="cancelReason === 'Other'" class="cancel-description">
          <span>Tell us why you are cancelling</span>
          <textarea v-model="cancelDescription" rows="3" maxlength="200" placeholder="Enter a reason"></textarea>
          <small>{{ cancelDescription.length }}/200 characters</small>
        </label>
        <div v-if="requiresEvidence" class="evidence-upload">
          <div class="evidence-upload-heading">
            <span class="evidence-upload-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none"><path d="M4 7.5h3l1.5-2h7l1.5 2h3v11H4v-11Z"/><circle cx="12" cy="13" r="3.5"/><path d="M17.5 10h.01"/></svg>
            </span>
            <span><strong>Photo verification required</strong><small>Add a clear photo related to this cancellation.</small></span>
          </div>
          <label class="evidence-picker" for="driver-cancel-evidence">
            <input ref="evidenceInput" id="driver-cancel-evidence" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" @change="handleEvidenceUpload" />
            <span class="evidence-picker-plus" aria-hidden="true">+</span>
            <span><strong>{{ evidenceImage ? 'Choose a different photo' : 'Choose a photo' }}</strong><small>JPG, PNG, or WEBP · max 5 MB</small></span>
          </label>
          <div v-if="evidenceImage" class="evidence-selected">
            <img :src="evidenceImage" alt="Cancellation verification photo preview" />
            <span><strong>Photo attached</strong><small>{{ evidenceFileName }}</small></span>
            <button type="button" aria-label="Remove uploaded photo" @click="clearEvidence">×</button>
          </div>
        </div>
        <p v-if="cancelError" class="cancel-error" role="alert">{{ cancelError }}</p>
        <div class="cancel-dialog-actions">
          <button type="button" class="secondary-button" @click="closeCancelDialog">Keep Booking</button>
          <button type="button" class="primary-button" @click="confirmCancellation">Confirm Cancellation</button>
        </div>
      </section>
    </div>

    <DriverBottomNav active="my-ride" />
  </main>
</template>

<style scoped>
.my-ride-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
  min-height: 100vh;
  gap: 0.75rem;
  padding: 1rem 0.8rem 6rem;
  background: #F3F3F1;
  color: #292D2A;
  font-family: 'Inter', sans-serif;
}

.my-ride-header {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  margin: 0;
}

.brand {
  flex: 0 0 58px;
  display: grid;
  width: 58px;
  height: 40px;
  place-items: center;
}

.brand-logo {
  width: 58px;
  height: 40px;
  object-fit: contain;
}

.header-copy {
  flex: 1;
  min-width: 0;
}

.eyebrow {
  margin: 0 0 0.14rem;
  color: #8A8D87;
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.1em;
}

.header-copy h1 {
  margin: 0;
  color: #282D29;
  font-family: 'Poppins', sans-serif;
  font-size: 1.1rem;
  font-weight: 700;
  line-height: 1.2;
}

.header-copy > p:last-child {
  margin: 0.18rem 0 0;
  color: #777D77;
  font-size: 0.74rem;
}

.online-status {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  border: 1px solid #DCEBDD;
  border-radius: 999px;
  background: #EFF6F0;
  padding: 0.35rem 0.55rem;
  color: #4B7D55;
  font-size: 0.66rem;
  font-weight: 700;
}

.online-status i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #49A06A;
}

.online-status.status-offline {
  border-color: #E5E5E1;
  background: #F0F0ED;
  color: #727871;
}

.online-status.status-offline i {
  background: #929790;
}

.ride-section-heading {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin: 0;
}

.ride-section-heading h2 {
  margin: 0;
  color: #2F3530;
  font-family: 'Poppins', sans-serif;
  font-size: 1rem;
}


.ride-card,
.empty-ride-card {
  width: 100%;
  min-width: 0;
  margin: 0;
  border: 1px solid #E5E6E1;
  border-radius: 15px;
  background: #FFFFFF;
  padding: 0.75rem;
  box-shadow: 0 4px 14px rgba(38, 42, 38, 0.035);
}

.ride-progress {
  display: flex;
  gap: 0.28rem;
  overflow-x: auto;
  margin: 0 0 0.7rem;
  scrollbar-width: none;
}

.ride-progress::-webkit-scrollbar {
  display: none;
}

.progress-step {
  display: inline-flex;
  min-height: 22px;
  align-items: center;
  justify-content: center;
  flex: 1 0 auto;
  border-radius: 999px;
  background: #E9E9E7;
  padding: 0.2rem 0.55rem;
  color: #767B76;
  font-size: 0.66rem;
  font-weight: 600;
  white-space: nowrap;
}

.progress-step.step-complete {
  background: #FCE7DC;
  color: #B74D16;
}

.progress-step.step-current {
  background: #ED5100;
  color: #FFFFFF;
}

.passenger-card {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  margin-bottom: 0.75rem;
  border: 1px solid #EADDD3;
  border-radius: 15px;
  background: linear-gradient(135deg, #FFF8F3 0%, #FFFFFF 80%);
  padding: 0.75rem;
}

.passenger-avatar {
  flex: 0 0 48px;
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border: 3px solid #FFFFFF;
  border-radius: 50%;
  background: #FFF0E8;
  color: #C94100;
  font-size: 0.78rem;
  font-weight: 700;
  box-shadow: 0 0 0 1px #EADDD3;
}

.passenger-copy {
  flex: 1;
  min-width: 0;
}

.passenger-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.passenger-copy h3 {
  display: -webkit-box;
  min-width: 0;
  overflow: hidden;
  margin: 0;
  color: #28231F;
  font-size: 0.86rem;
  font-weight: 700;
  line-height: 1.25;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.passenger-copy p {
  margin: 0.25rem 0 0;
  color: #716A64;
  font-size: 0.65rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.passenger-copy p span {
  color: #9A6E5B;
}

.passenger-label {
  flex: 0 0 auto;
  border: 1px solid #F1D9CA;
  border-radius: 999px;
  background: #FFF2E9;
  padding: 0.28rem 0.5rem;
  color: #A94315;
  font-size: 0.56rem;
  font-weight: 700;
}

.ride-facts {
  margin: 0;
  padding: 0;
}

.fact-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  min-height: 29px;
  border-bottom: 1px solid #ECEDE9;
  font-size: 0.7rem;
}

.fact-row dt {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  color: #707770;
}

.fact-row dd {
  overflow: hidden;
  margin: 0;
  color: #3D443E;
  font-weight: 500;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fact-dot {
  width: 7px;
  height: 7px;
  border: 1px solid #FFFFFF;
  border-radius: 50%;
  box-shadow: 0 0 0 1px #59A06A;
}

.destination-dot {
  border-radius: 2px;
  box-shadow: 0 0 0 1px #E96525;
  transform: rotate(45deg);
}

.payment-badge {
  border-radius: 999px;
  background: #FFF3E8;
  padding: 0.2rem 0.42rem;
  color: #B95B23;
  font-size: 0.62rem;
  font-weight: 700;
}

.fare-row dt {
  color: #484F49;
  font-weight: 600;
}

.fare-row dd {
  color: #E65A16;
  font-size: 0.77rem;
  font-weight: 700;
}

.contact-button {
  display: flex;
  width: 100%;
  min-height: 34px;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  margin-top: 0.65rem;
  border: 1px solid #ED5100;
  border-radius: 9px;
  background: #FFFFFF;
  color: #E6530C;
  font-size: 0.73rem;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s ease;
}

.contact-button:hover {
  background: #FFF5EF;
}

.contact-button svg {
  width: 15px;
  height: 15px;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.7;
}

.contact-note {
  margin: 0.35rem 0 0;
  color: #888E88;
  font-size: 0.66rem;
  text-align: center;
}

.ride-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.4rem;
  margin-top: 0.6rem;
}

.ride-actions button {
  min-height: 32px;
  border: 1px solid #D8DAD6;
  border-radius: 8px;
  background: #E8E9E6;
  color: #777D77;
  font-size: 0.67rem;
  font-weight: 600;
  cursor: not-allowed;
}

.ride-actions button.action-ready {
  border-color: #ED5100;
  background: #ED5100;
  color: #FFFFFF;
  cursor: pointer;
}

.ride-actions button.action-ready:hover {
  border-color: #D74700;
  background: #D74700;
}

.cancel-booking-button {
  width: 100%;
  min-height: 36px;
  margin-top: 0.6rem;
  border: 1px solid #D9483B;
  border-radius: 8px;
  background: #FFFFFF;
  color: #B42318;
  font: inherit;
  font-size: 0.65rem;
  font-weight: 700;
  cursor: pointer;
}

.no-show-wait-note {
  margin-top: 0.45rem;
  border-radius: 8px;
  background: #FFF4EE;
  padding: 0.55rem;
  color: #773410;
  font-size: 0.62rem;
  line-height: 1.4;
  text-align: center;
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
  max-height: calc(100vh - 2rem);
  max-height: calc(100dvh - 2rem);
  overflow-y: auto;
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
  border-radius: 9px;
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

.evidence-upload {
  display: grid;
  gap: 0.7rem;
  border: 1px solid #F2D5C5;
  border-radius: 13px;
  background: linear-gradient(145deg, #FFF8F3, #FFFFFF 78%);
  padding: 0.8rem;
}

.evidence-upload-heading {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.evidence-upload-heading > span:last-child,
.evidence-selected > span {
  display: grid;
  min-width: 0;
  gap: 0.16rem;
}

.evidence-upload-heading strong,
.evidence-selected strong {
  color: #3D302A;
  font-size: 0.76rem;
}

.evidence-upload-heading small,
.evidence-selected small {
  color: #766A64;
  font-size: 0.66rem;
  overflow-wrap: anywhere;
}

.evidence-upload-icon,
.evidence-picker-plus {
  display: grid;
  flex: none;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: #FFE9DC;
  color: #C94D0B;
}

.evidence-upload-icon svg {
  width: 19px;
  height: 19px;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.evidence-picker {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.65rem;
  min-height: 62px;
  border: 1.5px dashed #E98A5A;
  border-radius: 11px;
  background: rgba(255, 255, 255, 0.82);
  padding: 0.55rem 0.7rem;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.evidence-picker:hover,
.evidence-picker:focus-within {
  border-color: #ED5000;
  background: #FFF1E8;
}

.evidence-picker input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.evidence-picker-plus {
  font-size: 1.35rem;
  font-weight: 400;
}

.evidence-picker > span:last-child {
  display: grid;
  gap: 0.16rem;
}

.evidence-picker strong {
  color: #B74308;
  font-size: 0.74rem;
}

.evidence-picker small {
  color: #766A64;
  font-size: 0.64rem;
}

.evidence-selected {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-width: 0;
  border: 1px solid #E7E8E4;
  border-radius: 10px;
  background: #FFFFFF;
  padding: 0.45rem;
}

.evidence-selected img {
  width: 48px;
  height: 48px;
  flex: none;
  border-radius: 7px;
  object-fit: cover;
}

.evidence-selected > span {
  flex: 1;
}

.evidence-selected button {
  display: grid;
  flex: none;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: 8px;
  background: #F5F1EE;
  color: #8B3522;
  font-size: 1.15rem;
  cursor: pointer;
}


.cancel-error {
  color: #B91C1C !important;
  font-size: 0.78rem !important;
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

.payment-collection,
.payment-success {
  display: grid;
  justify-items: center;
  gap: 0.55rem;
  margin-top: 0.65rem;
  border: 1px solid #E5E6E1;
  border-radius: 10px;
  background: #FFFFFF;
  padding: 0.9rem;
  color: #343A35;
  font-size: 0.7rem;
  line-height: 1.4;
  text-align: center;
}

.payment-collection h3,
.payment-success h3 {
  margin: 0;
  font-family: 'Poppins', sans-serif;
  font-size: 0.9rem;
}

.payment-amount,
.payment-success > strong {
  margin: 0;
  color: #F2662A;
  font-family: 'Poppins', sans-serif;
  font-size: 1.3rem;
  font-weight: 700;
}

.payment-method-copy,
.payment-success p,
.payment-success > span {
  margin: 0;
  color: #555B55;
  font-size: 0.72rem;
}

.payment-pending {
  border-radius: 4px;
  background: #FCE6D5;
  padding: 0.22rem 0.45rem;
  color: #B4521F;
  font-size: 0.6rem;
  font-weight: 700;
}

.payment-qr {
  display: block;
  width: min(100%, 190px);
  aspect-ratio: 1;
  border: 1px solid #E4E4E4;
  border-radius: 8px;
  background: #FFFFFF;
  padding: 0.35rem;
}

.payment-hint {
  max-width: 360px;
  margin: 0;
  color: #777D77;
  font-size: 0.66rem;
  line-height: 1.45;
}

.payment-confirm-button {
  width: 100%;
  min-height: 38px;
  border: 0;
  border-radius: 7px;
  background: #F45100;
  color: #FFFFFF;
  padding: 0.55rem 0.75rem;
  font: inherit;
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
}

.payment-confirm-button:hover,
.payment-confirm-button:focus-visible {
  background: #D74700;
  outline: 2px solid #D74700;
  outline-offset: 2px;
}

.payment-success {
  border-color: #DCEBDD;
  background: #F7FBF7;
}

.payment-success h3 {
  color: #299B5A;
}

.payment-success dl {
  width: 100%;
  margin: 0.25rem 0;
}

.payment-success dl div {
  display: flex;
  justify-content: space-between;
  border-bottom: 1px solid #D8E3D8;
  padding: 0.35rem 0;
  font-size: 0.68rem;
}

.payment-success dt {
  color: #555B55;
}

.payment-success dd {
  margin: 0;
  color: #299B5A;
  font-weight: 700;
}


.empty-ride-card {
  display: flex;
  min-height: 270px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.empty-icon {
  display: grid;
  width: 42px;
  height: 42px;
  margin-bottom: 0.7rem;
  place-items: center;
  border-radius: 50%;
  background: #F4F4F1;
  color: #888E88;
}

.empty-ride-card h2 {
  margin: 0;
  color: #343A35;
  font-family: 'Poppins', sans-serif;
  font-size: 1rem;
}

.empty-ride-card p {
  max-width: 280px;
  margin: 0.4rem 0 0.8rem;
  color: #777D77;
  font-size: 0.78rem;
  line-height: 1.5;
}

.primary-button {
  border: 0;
  border-radius: 9px;
  background: #ED5100;
  padding: 0.58rem 0.85rem;
  color: #FFFFFF;
  font-size: 0.73rem;
  font-weight: 700;
  cursor: pointer;
}

button:focus-visible,
a:focus-visible {
  outline: 2px solid #CA602C;
  outline-offset: 3px;
}

@media (min-width: 600px) {
  .my-ride-page {
    gap: 0.9rem;
    padding-top: 1.5rem;
  }

  .ride-card {
    padding: 1rem;
  }

  .ride-progress {
    gap: 0.4rem;
    margin-bottom: 0.9rem;
  }

  .progress-step {
    min-height: 25px;
    font-size: 0.72rem;
  }

  .fact-row {
    min-height: 34px;
    font-size: 0.78rem;
  }
}
</style>
