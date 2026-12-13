<script setup lang="ts">
const props = defineProps<{
  role: 'passenger' | 'driver'
  submitting?: boolean
  submitError?: string
}>()

const emit = defineEmits<{
  submit: [payload: { identifier: string; password: string; rememberMe: boolean; role: 'passenger' | 'driver' }]
  googleSignIn: [role: 'passenger' | 'driver']
}>()

const identifier = ref('')
const password = ref('')
const showPassword = ref(false)
const rememberMe = ref(false)
const forgotPasswordOpen = ref(false)

const errors = reactive({
  identifier: '',
  password: ''
})

function validateForm(): boolean {
  errors.identifier = ''
  errors.password = ''

  if (!identifier.value.trim()) {
    errors.identifier = 'Please enter your email or phone number.'
  }

  if (!password.value) {
    errors.password = 'Please enter your password.'
  } else if (password.value.length < 8) {
    errors.password = 'Password must be at least 8 characters.'
  } else if (password.value.length > 72) {
    errors.password = 'Password must be 72 characters or fewer.'
  }

  return !errors.identifier && !errors.password
}

function onSubmit() {
  if (!validateForm()) return

  emit('submit', {
    identifier: identifier.value.trim(),
    password: password.value,
    rememberMe: rememberMe.value,
    role: props.role
  })
}
</script>

<template>
  <div class="login-card">
    <h1 class="login-title">Login</h1>
    <p class="login-subtitle">Welcome back! Please enter your details.</p>

    <form class="login-form" novalidate @submit.prevent="onSubmit">
      <div class="form-group">
        <label for="login-identifier" class="form-label">Email or Phone</label>
        <input
          id="login-identifier"
          v-model="identifier"
          type="text"
          placeholder="Enter Email or Phone"
          class="form-input"
          :class="{ 'input-error': errors.identifier }"
          :aria-invalid="!!errors.identifier"
          :aria-describedby="errors.identifier ? 'identifier-error' : undefined"
        />
        <p v-if="errors.identifier" id="identifier-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.identifier }}
        </p>
      </div>

      <div class="form-group">
        <label for="login-password" class="form-label">Password</label>
        <div class="password-wrapper" :class="{ 'input-error': errors.password }">
          <input
            id="login-password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            placeholder="Enter Password"
            class="password-input"
            :aria-invalid="!!errors.password"
            :aria-describedby="errors.password ? 'password-error' : undefined"
          />
          <button
            type="button"
            class="toggle-show-btn"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? 'Hide' : 'Show' }}
          </button>
        </div>
        <p v-if="errors.password" id="password-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.password }}
        </p>
      </div>

      <div class="form-options">
        <label class="remember-label">
          <input v-model="rememberMe" type="checkbox" class="remember-checkbox" />
          <span>Remember me</span>
        </label>
        <button type="button" class="forgot-password" @click="forgotPasswordOpen = true">
          Forgot Password?
        </button>
      </div>

      <p v-if="props.submitError" class="submit-error" role="alert">
        <span aria-hidden="true">⚠</span> {{ props.submitError }}
      </p>

      <button type="submit" class="btn-signin" :disabled="props.submitting">
        {{ props.submitting ? 'Signing in…' : 'Sign in' }}
      </button>
    </form>

    <div class="social-divider"><span>Or continue with</span></div>
    <button
      type="button"
      class="google-button"
      @click="emit('googleSignIn', props.role)"
    >
      <svg class="google-mark" viewBox="10 10 20 20" aria-hidden="true">
        <path fill="#4285F4" d="M29.6 20.227c0-.709-.064-1.391-.182-2.045H20v3.868h5.382c-.232 1.25-.936 2.309-1.996 3.018v2.509h3.232c1.891-1.741 2.982-4.305 2.982-7.35Z" />
        <path fill="#34A853" d="M20 30c2.7 0 4.964-.895 6.618-2.423l-3.232-2.509c-.895.601-2.041.955-3.386.955-2.605 0-4.81-1.759-5.596-4.123h-3.341v2.591C12.709 27.759 16.091 30 20 30Z" />
        <path fill="#FBBC04" d="M14.404 21.9a6.05 6.05 0 0 1 0-3.8v-2.591h-3.341A9.93 9.93 0 0 0 10 20c0 1.614.386 3.141 1.064 4.491l3.34-2.591Z" />
        <path fill="#E94235" d="M20 13.977c1.468 0 2.786.505 3.823 1.496l2.868-2.868C24.959 10.991 22.695 10 20 10c-3.909 0-7.291 2.241-8.936 5.509l3.341 2.591c.786-2.364 2.991-4.123 5.595-4.123Z" />
      </svg>
      <span>Continue with Google</span>
    </button>

    <p class="signup-prompt">
      Don't have an account?
      <NuxtLink :to="{ path: '/auth/signup', query: { role: props.role } }" class="signup-link">
        Sign up
      </NuxtLink>
    </p>

    <div v-if="forgotPasswordOpen" class="forgot-overlay" @click.self="forgotPasswordOpen = false">
      <section class="forgot-dialog" role="dialog" aria-modal="true" aria-labelledby="forgot-title">
        <button
          type="button"
          class="forgot-close"
          aria-label="Close password reset instructions"
          @click="forgotPasswordOpen = false"
        >
          ×
        </button>
        <h2 id="forgot-title">Reset your password</h2>
        <p>Follow these steps when password recovery is available:</p>
        <ol>
          <li>Enter the email address or phone number linked to your account.</li>
          <li>Request a password reset link or verification code.</li>
          <li>Check your email or SMS and open the secure link or enter the code.</li>
          <li>Create a new password, then return here to sign in.</li>
        </ol>
        <button type="button" class="forgot-done" @click="forgotPasswordOpen = false">Done</button>
      </section>
    </div>
  </div>
</template>

<style scoped>
.login-card {
  width: 100%;
  max-width: 400px;
  padding: 2rem 1.5rem 2.25rem;
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(8px);
  color: #FFFFFF;
}

.login-title {
  font-family: 'Poppins', sans-serif;
  font-size: 1.75rem;
  font-weight: 700;
  text-align: center;
  margin-bottom: 0.35rem;
}

.login-subtitle {
  font-family: 'Inter', sans-serif;
  font-size: 0.85rem;
  text-align: center;
  color: rgba(255, 255, 255, 0.85);
  margin-bottom: 1.75rem;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.form-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: #FFFFFF;
}

.form-input {
  width: 100%;
  padding: 0.8rem 1rem;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.55);
  background: rgba(255, 255, 255, 0.06);
  color: #FFFFFF;
  font-family: 'Inter', sans-serif;
  font-size: 0.95rem;
}

.form-input::placeholder,
.password-input::placeholder {
  color: rgba(255, 255, 255, 0.6);
}

.form-input:focus {
  outline: none;
  border-color: #ED5000;
}

.password-wrapper {
  display: flex;
  align-items: center;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.55);
  background: rgba(255, 255, 255, 0.06);
  padding-right: 0.75rem;
}

.password-input {
  flex: 1;
  padding: 0.8rem 1rem;
  border: none;
  background: transparent;
  color: #FFFFFF;
  font-family: 'Inter', sans-serif;
  font-size: 0.95rem;
}

.password-input:focus,
.password-input:focus-visible {
  outline: none;
  border: none;
  box-shadow: none;
}

.toggle-show-btn {
  background: none;
  border: none;
  color: #ED5000;
  font-family: 'Inter', sans-serif;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}

.input-error {
  border-color: #FF6B6B !important;
}

.error-text {
  font-size: 0.8rem;
  color: #FFD2D2;
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.submit-error {
  font-size: 0.85rem;
  color: #FFD2D2;
  background: rgba(180, 30, 30, 0.35);
  border: 1px solid rgba(255, 210, 210, 0.5);
  border-radius: 10px;
  padding: 0.6rem 0.75rem;
  display: flex;
  align-items: flex-start;
  gap: 0.4rem;
}

.btn-signin:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.form-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.78rem;
  margin-top: -0.25rem;
}

.remember-label {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  cursor: pointer;
}

.remember-checkbox {
  accent-color: #ED5000;
  width: 15px;
  height: 15px;
}

.forgot-password {
  border: 0;
  background: transparent;
  color: #FFFFFF;
  padding: 0;
  font: inherit;
  font-size: 0.74rem;
  cursor: pointer;
}

.forgot-password:hover,
.forgot-password:focus-visible {
  color: #FF9B64;
  text-decoration: underline;
  outline: none;
}

.btn-signin {
  width: 100%;
  margin-top: 0.5rem;
  padding: 0.85rem 1.5rem;
  border: none;
  border-radius: 14px;
  background-color: #ED5000;
  color: #FFFFFF;
  font-family: 'Poppins', sans-serif;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.btn-signin:hover,
.btn-signin:focus-visible {
  background-color: #D44700;
  outline: 2px solid #FFFFFF;
  outline-offset: 2px;
}

.social-divider {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin: 1.35rem 0 0.75rem;
  color: #FF8A4C;
  font-size: 0.68rem;
  text-align: center;
}

.social-divider::before,
.social-divider::after {
  height: 1px;
  flex: 1;
  background: rgba(255, 255, 255, 0.24);
  content: '';
}

.google-button {
  display: flex;
  width: 100%;
  min-height: 42px;
  align-items: center;
  justify-content: center;
  gap: 0.65rem;
  border: 1px solid #D6D8DC;
  border-radius: 9px;
  background: #FFFFFF;
  color: #303238;
  font: inherit;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}

.google-button:hover,
.google-button:focus-visible {
  background: #F7F7F7;
  outline: 2px solid #FFFFFF;
  outline-offset: 2px;
}

.google-mark {
  width: 20px;
  height: 20px;
  flex: none;
}

.signup-prompt {
  margin-top: 1.5rem;
  text-align: center;
  font-size: 0.8rem;
  color: #FFFFFF;
}

.signup-link {
  color: #FF8A4C;
  font-weight: 700;
  text-decoration: none;
  margin-left: 0.25rem;
}

.signup-link:hover {
  text-decoration: underline;
}

.forgot-overlay {
  position: fixed;
  z-index: 1200;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.62);
  padding: 1rem;
}

.forgot-dialog {
  position: relative;
  display: grid;
  width: 100%;
  max-width: 420px;
  gap: 0.75rem;
  border-radius: 12px;
  background: #FFFFFF;
  color: #292521;
  padding: 1.25rem;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.28);
}

.forgot-dialog h2 {
  padding-right: 1.75rem;
  font-family: 'Poppins', sans-serif;
  font-size: 1rem;
}

.forgot-dialog p,
.forgot-dialog li {
  color: #4F514F;
  font-size: 0.76rem;
  line-height: 1.5;
}

.forgot-dialog ol {
  display: grid;
  gap: 0.45rem;
  margin: 0;
  padding-left: 1.25rem;
}

.forgot-dialog {
  border-radius: 7px;
  background: #FFF3ED;
  color: #8A421F;
  padding: 0.55rem 0.65rem;
  font-size: 0.68rem;
}

.forgot-close {
  position: absolute;
  top: 0.45rem;
  right: 0.55rem;
  width: 32px;
  height: 32px;
  border: 0;
  background: transparent;
  color: #666666;
  font-size: 1.4rem;
  cursor: pointer;
}

.forgot-done {
  min-height: 38px;
  justify-self: end;
  border: 0;
  border-radius: 6px;
  background: #ED5000;
  color: #FFFFFF;
  padding: 0.45rem 0.9rem;
  font: inherit;
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
}
</style>