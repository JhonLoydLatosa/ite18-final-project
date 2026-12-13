<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const selectedRole = computed<'passenger' | 'driver'>(() =>
  route.query.role === 'driver' ? 'driver' : 'passenger'
)

const submitting = ref(false)
const submitError = ref('')

async function handleLogin(payload: {
  identifier: string
  password: string
  rememberMe: boolean
  role: 'passenger' | 'driver'
}) {
  if (submitting.value) return

  submitting.value = true
  submitError.value = ''

  try {
    await authStore.login(payload.identifier, payload.password, payload.role)
    await router.push(payload.role === 'driver' ? '/driver/dashboard' : '/passenger')
  } catch (error: any) {
    const bannedUntil = error?.data?.bannedUntil
    if (typeof bannedUntil === 'string') {
      await router.push({ path: '/account-suspended', query: { until: bannedUntil } })
      return
    }
    submitError.value = apiErrorMessage(error)
  } finally {
    submitting.value = false
  }
}

function handleGoogleSignIn(role: 'passenger' | 'driver') {
  const googleUserName = role === 'driver' ? 'Google Driver' : 'Google Passenger'
  const googleUserEmail = role === 'driver'
    ? 'google.driver@example.com'
    : 'google.passenger@example.com'

  authStore.setUserFromFullName(googleUserName, role, googleUserEmail)
  void router.push(role === 'driver' ? '/driver/dashboard' : '/passenger')
}
</script>

<template>
  <main class="login-page">
    <header class="brand-header">
      <img
        src="/images/sakay-logo.png"
        alt="SAKAY Motorcycle Ride App Logo"
        class="sakay-logo"
        @error="($event.target as HTMLImageElement).style.display = 'none'"
      />
    </header>

    <section class="form-section" aria-label="Account login">
      <AuthLoginForm
        :role="selectedRole"
        :submitting="submitting"
        :submit-error="submitError"
        @submit="handleLogin"
        @google-sign-in="handleGoogleSignIn"
      />
    </section>
  </main>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  width: 100%;
  background: linear-gradient(180deg, #120D0B 0%, #2A1608 45%, #9A4212 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2.5rem 1.25rem 2.5rem;
}

.brand-header {
  width: 100%;
  display: flex;
  justify-content: center;
  margin-bottom: 1.75rem;
}

.sakay-logo {
  width: 100%;
  max-width: 230px;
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
