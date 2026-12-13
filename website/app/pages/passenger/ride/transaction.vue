<script setup lang="ts">
useHead({ title: 'Payment Details - SAKAY' })

const rideStore = usePassengerRideStore()
const router = useRouter()
const ride = computed(() => rideStore.ride)
const receiptPaymentStatus = computed(() => (
  ride.value?.status === 'completed'
    ? 'PAID'
    : ride.value?.paymentStatus || 'UNPAID'
))

onMounted(() => {
  rideStore.hydrate()
  if (!ride.value || ride.value.status !== 'completed') {
    void router.replace('/passenger/ride')
  }
})

function printReceipt() {
  window.print()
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

    <section v-if="ride?.status === 'completed'" class="flow-content">
      <header class="flow-heading">
        <h1>Payment Details</h1>
        <p>Ride ID: {{ ride.id }} <span>Date: {{ new Date(ride.createdAt).toLocaleDateString() }}</span></p>
      </header>

      <section class="flow-card" aria-labelledby="fare-breakdown-heading">
        <ol class="status-steps" aria-label="Ride status">
          <li v-for="step in ['Requested', 'Accepted', 'Arrived', 'Ongoing', 'Completed']" :key="step">
            {{ step }}
          </li>
        </ol>
        <h2 id="fare-breakdown-heading">Fare Breakdown</h2>
        <dl class="summary-list">
          <div><dt>Distance</dt><dd>{{ (ride.distanceMeters / 1000).toFixed(1) }} km</dd></div>
          <div><dt>Payment Method</dt><dd>{{ ride.paymentMethod }}</dd></div>
          <div>
            <dt>Payment Status</dt>
            <dd :class="{ 'payment-paid': ride.paymentStatus === 'PAID' }">{{ ride.paymentStatus }}</dd>
          </div>
          <div class="fare-row"><dt>Estimated Fare</dt><dd>₱ {{ ride.estimatedFare.toFixed(2) }}</dd></div>
          <div class="fare-row"><dt>Confirmed Fare</dt><dd>₱ {{ ride.estimatedFare.toFixed(2) }}</dd></div>
          <div class="ride-complete"><dt>Ride Status</dt><dd>COMPLETED</dd></div>
        </dl>
        <p class="payment-note">
          {{ ride.paymentStatus === 'PAID'
            ? 'Payment is marked as paid for this completed ride. Thank you.'
            : ride.paymentMethod === 'Cash'
              ? 'Pay your driver in cash. Payment status updates after the driver confirms receipt.'
              : 'Show the driver your online payment confirmation. Payment status updates after the driver confirms receipt.' }}
        </p>
        <h3 v-if="ride.paymentStatus === 'PAID'" class="feedback-prompt">Rate and give feedback</h3>
        <p v-else class="payment-required-note">Payment must be marked PAID before rating your ride.</p>
        <div class="action-row">
          <button type="button" class="secondary-button" @click="printReceipt">Download / Print Details</button>
          <NuxtLink
            v-if="ride.paymentStatus === 'PAID'"
            to="/passenger/ride/feedback"
            class="primary-button"
          >
            Rate ride
          </NuxtLink>
          <button v-else type="button" class="primary-button" disabled>Rate ride</button>
        </div>
      </section>
    </section>

    <section v-else-if="!ride" class="flow-content">
      <div class="flow-card empty-card">
        <h1>Transaction unavailable</h1>
        <NuxtLink to="/passenger" class="primary-button">Back to home</NuxtLink>
      </div>
    </section>

    <section
      v-if="ride?.status === 'completed'"
      class="print-receipt"
      aria-label="Completed ride receipt"
    >
      <article class="receipt-paper">
        <header class="receipt-header">
          <div class="receipt-brand">
            <span class="receipt-mark" aria-hidden="true">S</span>
            <div>
              <strong>SAKAY</strong>
              <span>Motorcycle Ride Receipt</span>
            </div>
          </div>
          <span class="receipt-paid">PAID</span>
        </header>

        <div class="receipt-divider"></div>
        <h1>Completed trip</h1>
        <dl class="receipt-details">
          <div><dt>Receipt ID</dt><dd>{{ ride.id }}</dd></div>
          <div><dt>Date</dt><dd>{{ new Date(ride.createdAt).toLocaleString() }}</dd></div>
          <div><dt>Ride status</dt><dd class="receipt-completed">COMPLETED</dd></div>
        </dl>

        <section class="receipt-route" aria-label="Trip route">
          <div>
            <span class="route-dot pickup-dot" aria-hidden="true"></span>
            <div><dt>Pickup</dt><dd>{{ ride.pickup.label }}</dd></div>
          </div>
          <div>
            <span class="route-dot destination-dot" aria-hidden="true"></span>
            <div><dt>Destination</dt><dd>{{ ride.destination.label }}</dd></div>
          </div>
        </section>

        <h2>Fare summary</h2>
        <dl class="receipt-fares">
          <div><dt>Distance</dt><dd>{{ (ride.distanceMeters / 1000).toFixed(1) }} km</dd></div>
          <div><dt>Payment method</dt><dd>{{ ride.paymentMethod }}</dd></div>
          <div><dt>Estimated fare</dt><dd>₱ {{ ride.estimatedFare.toFixed(2) }}</dd></div>
          <div><dt>Confirmed fare</dt><dd>₱ {{ ride.estimatedFare.toFixed(2) }}</dd></div>
          <div><dt>Payment status</dt><dd class="receipt-paid-text">{{ receiptPaymentStatus }}</dd></div>
          <div class="receipt-total"><dt>Total paid</dt><dd>₱ {{ ride.estimatedFare.toFixed(2) }}</dd></div>
        </dl>

        <footer class="receipt-footer">
          Thank you for riding with SAKAY.
        </footer>
      </article>
    </section>

    <PassengerBottomNav active="rides" />
  </main>
</template>

<style scoped>
.print-receipt {
  display: none;
}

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
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  margin: 0.3rem 0 0.85rem;
  color: #555555;
  font-size: 0.68rem;
}

.flow-card {
  display: grid;
  gap: 0.65rem;
  border-radius: 16px;
  background: #FFFFFF;
  padding: 1rem;
  box-shadow: 0 3px 14px rgba(0, 0, 0, 0.06);
}

.flow-card h2 {
  font-family: 'Poppins', sans-serif;
  font-size: 0.98rem;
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
  border-radius: 999px;
  background: #229B5B;
  color: #FFFFFF;
  padding: 0.3rem 0.1rem;
  font-size: clamp(0.48rem, 2vw, 0.62rem);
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
  margin: 0;
  text-align: right;
}

.summary-list .payment-paid {
  color: #229B5B;
  font-weight: 700;
}

.summary-list .fare-row dd {
  color: #E45A1B;
  font-weight: 700;
}

.summary-list .ride-complete dd {
  color: #229B5B;
  font-weight: 700;
}

.payment-note {
  border-radius: 8px;
  background: #FEE2E2;
  color: #8A260E;
  padding: 0.55rem;
  font-size: 0.68rem;
  line-height: 1.4;
  text-align: center;
}

.feedback-prompt {
  color: #E45A1B;
  font-size: 0.85rem;
  text-align: center;
}

.payment-required-note {
  color: #8A260E;
  font-size: 0.72rem;
  text-align: center;
}

.action-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(90px, 0.7fr);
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
  padding: 0.55rem 0.65rem;
  font: inherit;
  font-size: 0.72rem;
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

.primary-button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.empty-card {
  display: grid;
  gap: 0.75rem;
}

@media print {
  @page {
    size: A4;
    margin: 14mm;
  }

  .flow-page {
    min-height: auto;
    padding: 0;
    background: #FFFFFF;
  }

  :deep(.route-map-shell),
  :deep(.bottom-nav),
  :deep(.passenger-sidebar),
  .flow-content {
    display: none !important;
  }

  .print-receipt {
    display: block !important;
    width: 100%;
    color: #1D1D1D;
    font-family: Arial, sans-serif;
  }

  .receipt-paper {
    width: 100%;
    max-width: 640px;
    margin: 0 auto;
    border: 1px solid #D9D9D9;
    border-top: 6px solid #ED5000;
    padding: 24px;
  }

  .receipt-header,
  .receipt-brand {
    display: flex;
    align-items: center;
  }

  .receipt-header {
    justify-content: space-between;
    gap: 20px;
  }

  .receipt-brand {
    gap: 12px;
  }

  .receipt-mark {
    display: grid;
    width: 42px;
    height: 42px;
    place-items: center;
    border-radius: 12px;
    background: #ED5000;
    color: #FFFFFF;
    font-size: 24px;
    font-weight: 800;
  }

  .receipt-brand > div {
    display: grid;
    gap: 3px;
  }

  .receipt-brand strong {
    color: #ED5000;
    font-size: 17px;
    letter-spacing: 2px;
  }

  .receipt-brand span:last-child {
    color: #555555;
    font-size: 11px;
  }

  .receipt-paid {
    border: 2px solid #229B5B;
    border-radius: 999px;
    padding: 7px 14px;
    color: #187B48;
    font-size: 14px;
    font-weight: 800;
  }

  .receipt-divider {
    margin: 18px 0;
    border-top: 1px dashed #BDBDBD;
  }

  .receipt-paper h1 {
    margin-bottom: 12px;
    font-size: 21px;
  }

  .receipt-paper h2 {
    margin: 22px 0 8px;
    font-size: 15px;
  }

  .receipt-details,
  .receipt-fares {
    margin: 0;
  }

  .receipt-details > div,
  .receipt-fares > div {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    border-bottom: 1px solid #E5E5E5;
    padding: 9px 0;
    font-size: 12px;
  }

  .receipt-details dt,
  .receipt-fares dt {
    color: #555555;
  }

  .receipt-details dd,
  .receipt-fares dd {
    margin: 0;
    text-align: right;
  }

  .receipt-completed,
  .receipt-paid-text {
    color: #187B48;
    font-weight: 800;
  }

  .receipt-route {
    display: grid;
    gap: 14px;
    margin-top: 22px;
    border-radius: 10px;
    background: #FFF6F0;
    padding: 14px;
  }

  .receipt-route > div {
    display: flex;
    align-items: flex-start;
    gap: 10px;
  }

  .route-dot {
    width: 10px;
    height: 10px;
    flex: none;
    margin-top: 2px;
    border: 2px solid #FFFFFF;
    border-radius: 50%;
    background: #F47B38;
    box-shadow: 0 0 0 1px #F47B38;
  }

  .destination-dot {
    background: #229B5B;
    box-shadow: 0 0 0 1px #229B5B;
  }

  .receipt-route dt {
    margin-bottom: 3px;
    color: #666666;
    font-size: 10px;
    text-transform: uppercase;
  }

  .receipt-route dd {
    margin: 0;
    font-size: 12px;
    font-weight: 700;
  }

  .receipt-fares .receipt-total {
    margin-top: 6px;
    border-top: 2px solid #333333;
    border-bottom: 0;
    padding-top: 13px;
    font-size: 15px;
    font-weight: 800;
  }

  .receipt-footer {
    margin-top: 26px;
    border-top: 1px dashed #BDBDBD;
    padding-top: 14px;
    color: #555555;
    font-size: 11px;
    text-align: center;
  }

  .receipt-mark,
  .receipt-paid,
  .receipt-route {
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
}
</style>
