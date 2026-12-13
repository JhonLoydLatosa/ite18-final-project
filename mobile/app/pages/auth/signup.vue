<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const selectedRole = computed<'passenger' | 'driver'>(() =>
  route.query.role === 'driver' ? 'driver' : 'passenger'
)

const submitting = ref(false)
const submitError = ref('')

async function handlePassengerSignup(payload: {
  fullName: string
  email: string
  phone: string
  password: string
}) {
  if (submitting.value) return

  submitting.value = true
  submitError.value = ''

  try {
    await authStore.register({
      fullName: payload.fullName,
      phone: payload.phone,
      email: payload.email,
      password: payload.password,
      role: 'passenger'
    })
    await router.push('/passenger')
  } catch (error) {
    submitError.value = apiErrorMessage(error)
  } finally {
    submitting.value = false
  }
}

async function handleDriverSignup(payload: {
  fullName: string
  email: string
  phone: string
  password: string
  motorcycleModel: string
  plateNumber: string
  motorcycleColor: string
  documents: {
    docOne: string
    docTwo: string
    docThree: string
  }
}) {
  if (submitting.value) return

  submitting.value = true
  submitError.value = ''

  try {
    await authStore.register({
      fullName: payload.fullName,
      phone: payload.phone,
      email: payload.email,
      password: payload.password,
      role: 'driver'
    })
    // The mock API has no driver-application endpoint, so the motorcycle
    // details and document names are kept in the auth store only.
    authStore.setDriverVehicle({
      motorcycleModel: payload.motorcycleModel,
      motorcycleColor: payload.motorcycleColor,
      plateNumber: payload.plateNumber,
      submittedDocuments: Object.values(payload.documents)
    })
    await router.push('/driver-verification/status?status=pending')
  } catch (error) {
    submitError.value = apiErrorMessage(error)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="signup-page">
    <header class="brand-header">
      <img
        src="/images/sakay-logo.png"
        alt="SAKAY Motorcycle Ride App Logo"
        class="sakay-logo"
        @error="($event.target as HTMLImageElement).style.display = 'none'"
      />
    </header>

    <section class="form-section" aria-label="Account registration">
      <AuthSignupForm
        :role="selectedRole"
        :submitting="submitting"
        :submit-error="submitError"
        @submit-passenger="handlePassengerSignup"
        @submit-driver="handleDriverSignup"
      />
    </section>
  </main>
</template>

<style scoped>
.signup-page {
  min-height: 100vh;
  width: 100%;
  background: linear-gradient(180deg, #120D0B 0%, #2A1608 45%, #9A4212 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2.25rem 1.25rem 2.5rem;
}

.brand-header {
  width: 100%;
  display: flex;
  justify-content: center;
  margin-bottom: 1.5rem;
}

.sakay-logo {
  width: 100%;
  max-width: 240px;
  height: auto;
  object-fit: contain;
}

.form-section {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>