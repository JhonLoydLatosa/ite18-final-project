<script setup lang="ts">
useHead({ title: 'Rate Your Ride - SAKAY' })

const rideStore = usePassengerRideStore()
const router = useRouter()
const ride = computed(() => rideStore.ride)
const rating = ref(ride.value?.rating ?? 0)
const feedback = ref(ride.value?.feedback ?? '')
const errorMessage = ref('')
const ratingOptions = [1, 2, 3, 4, 5]

onMounted(() => {
  rideStore.hydrate()
})

watch(() => ride.value?.rating, (value) => {
  if (value !== null && value !== undefined) rating.value = value
})

watch(() => ride.value?.feedback, (value) => {
  if (value !== undefined) feedback.value = value
})

function submitFeedback() {
  if (!rating.value) {
    errorMessage.value = 'Choose a star rating before submitting.'
    return
  }

  if (!rideStore.submitFeedback(rating.value, feedback.value)) {
    errorMessage.value = 'This ride must be completed and paid before feedback.'
    return
  }

  void router.push('/passenger/ride/thank-you')
}
</script>

<template>
  <main class="feedback-page">
    <header class="feedback-header">
      <img src="/images/sakay-logo.png" alt="SAKAY" class="brand-logo" />
      <h1>Rate and Feedback</h1>
      <p>Ride ID: {{ ride?.id }}</p>
    </header>

    <section
      v-if="ride?.status === 'completed' && ride.paymentStatus === 'PAID'"
      class="feedback-content"
    >
      <form class="feedback-card" @submit.prevent="submitFeedback">
        <h2>Rate your ride</h2>
        <div class="star-rating" role="group" aria-label="Rate this ride from one to five stars">
          <button
            v-for="star in ratingOptions"
            :key="star"
            type="button"
            class="star-button"
            :class="{ selected: star <= rating }"
            :aria-label="`${star} star${star === 1 ? '' : 's'}`"
            :aria-pressed="star === rating"
            @click="rating = star; errorMessage = ''"
          >
            ★
          </button>
        </div>

        <label for="feedback">Feedback</label>
        <textarea
          id="feedback"
          v-model="feedback"
          maxlength="500"
          placeholder="Share your experience (optional)"
          rows="8"
        ></textarea>
        <p class="character-count">{{ feedback.length }}/500 characters</p>
        <p v-if="errorMessage" class="form-error" role="alert">{{ errorMessage }}</p>
        <button type="submit" class="submit-button">Submit</button>
      </form>
    </section>

    <section v-else-if="ride?.status === 'completed'" class="feedback-content">
      <div class="feedback-card">
        <h2>Payment required before rating</h2>
        <p>Payment must be marked PAID before you can rate this ride.</p>
        <NuxtLink to="/passenger/ride/transaction" class="submit-button">
          View payment details
        </NuxtLink>
      </div>
    </section>

    <section v-else class="feedback-content">
      <div class="feedback-card">
        <h2>{{ ride ? 'Ride not completed yet' : 'Feedback unavailable' }}</h2>
        <p v-if="ride">You can rate this ride after its status is Completed.</p>
        <p v-else>Complete a ride before submitting a rating.</p>
        <NuxtLink to="/passenger/ride" class="submit-button">View ride status</NuxtLink>
      </div>
    </section>

    <PassengerBottomNav active="history" />
  </main>
</template>

<style scoped>
.feedback-page {
  min-height: 100vh;
  padding: 1.25rem 1rem 6.5rem;
  background: #FFF3ED;
  color: #171717;
}

.feedback-header {
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  border-bottom: 1px solid #E5D6CE;
  padding: 0.3rem 0 0.85rem;
  text-align: center;
}

.brand-logo {
  display: block;
  width: 112px;
  height: 52px;
  margin: 0 auto 0.5rem;
  object-fit: contain;
}

.feedback-header h1 {
  font-family: 'Poppins', sans-serif;
  font-size: 1.35rem;
}

.feedback-header p {
  margin-top: 0.35rem;
  font-size: 0.7rem;
  text-align: left;
}

.feedback-content {
  width: 100%;
  max-width: 560px;
  margin: 0 auto;
  padding-top: 1.5rem;
}

.feedback-card {
  display: grid;
  gap: 0.7rem;
  border-radius: 16px;
  background: #FFFFFF;
  padding: 1.2rem;
  box-shadow: 0 3px 14px rgba(0, 0, 0, 0.06);
}

.feedback-card h2 {
  color: #E45A1B;
  font-family: 'Poppins', sans-serif;
  font-size: 1.1rem;
  text-align: center;
}

.star-rating {
  display: flex;
  justify-content: center;
  gap: 0.3rem;
  border-radius: 12px;
  background: #FFF9F6;
  padding: 0.6rem;
}

.star-button {
  border: 0;
  background: transparent;
  color: #B7B7B7;
  padding: 0.15rem;
  font-size: 2rem;
  line-height: 1;
  cursor: pointer;
}

.star-button.selected {
  color: #F47B38;
}

.star-button:focus-visible {
  border-radius: 4px;
  outline: 2px solid #D94F0A;
}

.feedback-card label {
  color: #E45A1B;
  font-weight: 700;
}

.feedback-card textarea {
  width: 100%;
  min-height: 180px;
  resize: vertical;
  border: 1px solid #E4D6CF;
  border-radius: 10px;
  padding: 0.75rem;
  font: inherit;
  font-size: 0.85rem;
}

.feedback-card textarea:focus {
  border-color: #F47B38;
  outline: 2px solid rgba(244, 123, 56, 0.2);
}

.character-count {
  color: #666666;
  font-size: 0.7rem;
  text-align: right;
}

.form-error {
  color: #B91C1C;
  font-size: 0.75rem;
}

.submit-button {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 8px;
  background: #ED5000;
  color: #FFFFFF;
  padding: 0.65rem 1rem;
  font: inherit;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
}

.submit-button:hover,
.submit-button:focus-visible {
  background: #C94100;
  outline: 2px solid #C94100;
  outline-offset: 2px;
}
</style>
