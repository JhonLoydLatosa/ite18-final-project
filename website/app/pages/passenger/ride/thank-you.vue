<script setup lang="ts">
useHead({ title: 'Thank You - SAKAY' })

const rideStore = usePassengerRideStore()
const router = useRouter()
const ride = computed(() => rideStore.ride)

onMounted(() => {
  rideStore.hydrate()
  if (!ride.value || ride.value.status !== 'completed' || !ride.value.rating) {
    void router.replace('/passenger/ride/feedback')
  }
})

function startNewRide() {
  rideStore.clearRide()
  void router.push('/passenger')
}
</script>

<template>
  <main class="thank-you-page">
    <img src="/images/sakay-logo.png" alt="SAKAY" class="brand-logo" />
    <section v-if="ride?.rating" class="thank-you-card" role="status">
      <h1>Thank you for your response!</h1>
      <p>Thanks for riding with SAKAY. We hope to see you again!</p>
      <button type="button" class="primary-button" @click="startNewRide">Back to Home</button>
    </section>
    <PassengerBottomNav active="rides" />
  </main>
</template>

<style scoped>
.thank-you-page {
  display: flex;
  min-height: 100vh;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-start;
  gap: 1.25rem;
  padding: 1.5rem 1rem 6.5rem;
  background: #FFF3ED;
  color: #171717;
}

.brand-logo {
  width: 165px;
  height: 78px;
  object-fit: contain;
}

.thank-you-card {
  display: grid;
  width: 100%;
  max-width: none;
  min-height: 220px;
  align-content: center;
  gap: 0.9rem;
  border-radius: 16px;
  background: #FFFFFF;
  padding: 1.5rem;
  text-align: center;
}

.thank-you-card h1 {
  color: #E45A1B;
  font-family: 'Poppins', sans-serif;
  font-size: 1.3rem;
}

.thank-you-card p {
  color: #424242;
  font-size: 0.85rem;
}

.primary-button {
  min-height: 44px;
  border: 0;
  border-radius: 8px;
  background: #ED5000;
  color: #FFFFFF;
  padding: 0.65rem 1rem;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.primary-button:hover,
.primary-button:focus-visible {
  background: #C94100;
  outline: 2px solid #C94100;
  outline-offset: 2px;
}
</style>
