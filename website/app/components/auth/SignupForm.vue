<script setup lang="ts">
const props = defineProps<{
  role: 'passenger' | 'driver'
  submitting?: boolean
  submitError?: string
}>()

const emit = defineEmits<{
  submitPassenger: [payload: {
    fullName: string
    email: string
    phone: string
    password: string
  }]
  submitDriver: [payload: {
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
  }]
}>()

const driverStep = ref<1 | 2>(1)

const fullName = ref('')
const email = ref('')
const phone = ref('')
const password = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const agreedToTerms = ref(false)
const legalDocument = ref<'terms' | 'privacy' | null>(null)

const motorcycleModel = ref('')
const plateNumber = ref('')
const motorcycleColor = ref('')
const docOneName = ref('')
const docTwoName = ref('')
const docThreeName = ref('')

const errors = reactive({
  fullName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  motorcycleModel: '',
  plateNumber: '',
  motorcycleColor: '',
  docOne: '',
  docTwo: '',
  docThree: '',
  terms: ''
})

function resetStepOneErrors() {
  errors.fullName = ''
  errors.email = ''
  errors.phone = ''
  errors.password = ''
  errors.confirmPassword = ''
}

function resetStepTwoErrors() {
  errors.motorcycleModel = ''
  errors.plateNumber = ''
  errors.motorcycleColor = ''
  errors.docOne = ''
  errors.docTwo = ''
  errors.docThree = ''
  errors.terms = ''
}

function validatePersonalInfo(): boolean {
  resetStepOneErrors()

  if (fullName.value.trim().length < 2) {
    errors.fullName = 'Please enter your full name.'
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!email.value.trim() || !emailPattern.test(email.value.trim())) {
    errors.email = 'Please enter a valid email address.'
  }

  const cleanPhone = phone.value.replace(/[\s()-]/g, '')
  const localPhonePattern = /^09\d{9}$/
  const internationalPhonePattern = /^\+639\d{9}$/
  if (!localPhonePattern.test(cleanPhone) && !internationalPhonePattern.test(cleanPhone)) {
    errors.phone = 'Use 11 digits starting with 09, or +63 followed by exactly 10 digits.'
  }

  if (password.value.length < 8) {
    errors.password = 'Password must be at least 8 characters.'
  } else if (password.value.length > 72) {
    errors.password = 'Password must be 72 characters or fewer.'
  }

  if (confirmPassword.value !== password.value) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return (
    !errors.fullName &&
    !errors.email &&
    !errors.phone &&
    !errors.password &&
    !errors.confirmPassword
  )
}

function validatePassengerForm(): boolean {
  errors.terms = ''
  const personalValid = validatePersonalInfo()

  if (!agreedToTerms.value) {
    errors.terms = 'You must agree to the terms and privacy policy.'
  }

  return personalValid && !errors.terms
}

function handleDriverProceed() {
  if (!validatePersonalInfo()) return
  driverStep.value = 2
}

function validateDriverStepTwo(): boolean {
  resetStepTwoErrors()

  if (!motorcycleModel.value.trim()) {
    errors.motorcycleModel = 'Please enter your motorcycle model.'
  }

  if (!plateNumber.value.trim()) {
    errors.plateNumber = 'Please enter your plate number.'
  }

  if (!motorcycleColor.value.trim()) {
    errors.motorcycleColor = 'Please enter your motorcycle color.'
  }

  if (!docOneName.value) {
    errors.docOne = 'Please upload the required document.'
  }

  if (!docTwoName.value) {
    errors.docTwo = 'Please upload the required document.'
  }

  if (!docThreeName.value) {
    errors.docThree = 'Please upload the required document.'
  }

  if (!agreedToTerms.value) {
    errors.terms = 'You must agree to the terms and privacy policy.'
  }

  return (
    !errors.motorcycleModel &&
    !errors.plateNumber &&
    !errors.motorcycleColor &&
    !errors.docOne &&
    !errors.docTwo &&
    !errors.docThree &&
    !errors.terms
  )
}

function handleFileChange(event: Event, slot: 'docOne' | 'docTwo' | 'docThree') {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  if (slot === 'docOne') {
    docOneName.value = file.name
    errors.docOne = ''
  } else if (slot === 'docTwo') {
    docTwoName.value = file.name
    errors.docTwo = ''
  } else {
    docThreeName.value = file.name
    errors.docThree = ''
  }
}

function onSubmitPassenger() {
  if (!validatePassengerForm()) return

  const cleanPhone = phone.value.replace(/[\s()-]/g, '')
  emit('submitPassenger', {
    fullName: fullName.value.trim(),
    email: email.value.trim(),
    phone: cleanPhone.startsWith('09') ? `+63${cleanPhone.slice(1)}` : cleanPhone,
    password: password.value
  })
}

function onSubmitDriver() {
  if (!validateDriverStepTwo()) return

  const cleanPhone = phone.value.replace(/[\s()-]/g, '')
  emit('submitDriver', {
    fullName: fullName.value.trim(),
    email: email.value.trim(),
    phone: cleanPhone.startsWith('09') ? `+63${cleanPhone.slice(1)}` : cleanPhone,
    password: password.value,
    motorcycleModel: motorcycleModel.value.trim(),
    plateNumber: plateNumber.value.trim().toUpperCase(),
    motorcycleColor: motorcycleColor.value.trim(),
    documents: {
      docOne: docOneName.value,
      docTwo: docTwoName.value,
      docThree: docThreeName.value
    }
  })
}
</script>

<template>
  <div v-if="props.role === 'passenger'" class="signup-card">
    <h1 class="signup-title">Create Account</h1>
    <p class="signup-subtitle">Enter your information to start booking rides</p>

    <form class="signup-form" novalidate @submit.prevent="onSubmitPassenger">
      <div class="form-group">
        <label for="passenger-fullname" class="form-label">Full Name</label>
        <input
          id="passenger-fullname"
          v-model="fullName"
          type="text"
          placeholder="Enter full name"
          class="form-input"
          :class="{ 'input-error': errors.fullName }"
          :aria-invalid="!!errors.fullName"
          :aria-describedby="errors.fullName ? 'fullname-error' : undefined"
        />
        <p v-if="errors.fullName" id="fullname-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.fullName }}
        </p>
      </div>

      <div class="form-group">
        <label for="passenger-email" class="form-label">Email</label>
        <input
          id="passenger-email"
          v-model="email"
          type="email"
          placeholder="Enter email address"
          class="form-input"
          :class="{ 'input-error': errors.email }"
          :aria-invalid="!!errors.email"
          :aria-describedby="errors.email ? 'email-error' : undefined"
        />
        <p v-if="errors.email" id="email-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.email }}
        </p>
      </div>

      <div class="form-group">
        <label for="passenger-phone" class="form-label">Phone Number</label>
        <div class="input-with-action" :class="{ 'input-error': errors.phone }">
          <input
            id="passenger-phone"
            v-model="phone"
            type="tel"
            inputmode="tel"
            autocomplete="tel"
            placeholder="+63 9XXXXXXXXX"
            class="inner-input"
            :aria-invalid="!!errors.phone"
            :aria-describedby="errors.phone ? 'phone-error' : undefined"
          />
        </div>
        <p v-if="errors.phone" id="phone-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.phone }}
        </p>
      </div>

      <div class="form-group">
        <label for="passenger-password" class="form-label">Password</label>
        <div class="input-with-action" :class="{ 'input-error': errors.password }">
          <input
            id="passenger-password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            placeholder="Create password"
            class="inner-input"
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

      <div class="form-group">
        <label for="passenger-confirm-password" class="form-label">Confirm Password</label>
        <div class="input-with-action" :class="{ 'input-error': errors.confirmPassword }">
          <input
            id="passenger-confirm-password"
            v-model="confirmPassword"
            :type="showConfirmPassword ? 'text' : 'password'"
            placeholder="Re-enter password"
            class="inner-input"
            :aria-invalid="!!errors.confirmPassword"
            :aria-describedby="errors.confirmPassword ? 'confirm-password-error' : undefined"
          />
          <button
            type="button"
            class="toggle-show-btn"
            @click="showConfirmPassword = !showConfirmPassword"
          >
            {{ showConfirmPassword ? 'Hide' : 'Show' }}
          </button>
        </div>
        <p
          v-if="errors.confirmPassword"
          id="confirm-password-error"
          class="error-text"
          role="alert"
        >
          <span aria-hidden="true">⚠</span> {{ errors.confirmPassword }}
        </p>
      </div>

      <div class="terms-group">
        <div class="terms-label">
          <input
            id="passenger-terms"
            v-model="agreedToTerms"
            type="checkbox"
            class="terms-checkbox"
            :aria-invalid="!!errors.terms"
            :aria-describedby="errors.terms ? 'terms-error' : undefined"
          />
          <div class="terms-copy">
            <label for="passenger-terms">I agree to the</label>
            <button type="button" class="legal-link" @click="legalDocument = 'terms'">Terms</button>
            <span>and</span>
            <button type="button" class="legal-link" @click="legalDocument = 'privacy'">Privacy Policy</button>
          </div>
        </div>
        <p v-if="errors.terms" id="terms-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.terms }}
        </p>
      </div>

      <p v-if="props.submitError" class="submit-error" role="alert">
        <span aria-hidden="true">⚠</span> {{ props.submitError }}
      </p>

      <button type="submit" class="btn-create" :disabled="props.submitting">
        {{ props.submitting ? 'Creating account…' : 'Create Account' }}
      </button>
    </form>

    <p class="login-prompt">
      Already have an account?
      <NuxtLink to="/auth/login?role=passenger" class="login-link">
        Login
      </NuxtLink>
    </p>
  </div>

  <div v-else-if="driverStep === 1" class="signup-card">
    <h1 class="signup-title">Create Account</h1>
    <p class="signup-subtitle">Enter your information to start booking rides</p>

    <form class="signup-form" novalidate @submit.prevent="handleDriverProceed">
      <h2 class="section-heading">Personal Information</h2>

      <div class="form-group">
        <label for="driver-fullname" class="form-label">Full Name</label>
        <input
          id="driver-fullname"
          v-model="fullName"
          type="text"
          placeholder="Enter full name"
          class="form-input"
          :class="{ 'input-error': errors.fullName }"
          :aria-invalid="!!errors.fullName"
          :aria-describedby="errors.fullName ? 'driver-fullname-error' : undefined"
        />
        <p v-if="errors.fullName" id="driver-fullname-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.fullName }}
        </p>
      </div>

      <div class="form-group">
        <label for="driver-email" class="form-label">Email</label>
        <input
          id="driver-email"
          v-model="email"
          type="email"
          placeholder="Enter email address"
          class="form-input"
          :class="{ 'input-error': errors.email }"
          :aria-invalid="!!errors.email"
          :aria-describedby="errors.email ? 'driver-email-error' : undefined"
        />
        <p v-if="errors.email" id="driver-email-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.email }}
        </p>
      </div>

      <div class="form-group">
        <label for="driver-phone" class="form-label">Phone Number</label>
        <input
          id="driver-phone"
          v-model="phone"
          type="tel"
          inputmode="tel"
          autocomplete="tel"
          placeholder="09XXXXXXXXX or +63 9XXXXXXXXX"
          class="form-input"
          :class="{ 'input-error': errors.phone }"
          :aria-invalid="!!errors.phone"
          :aria-describedby="errors.phone ? 'driver-phone-error' : undefined"
        />
        <p v-if="errors.phone" id="driver-phone-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.phone }}
        </p>
      </div>

      <div class="form-group">
        <label for="driver-password" class="form-label">Password</label>
        <div class="input-with-action" :class="{ 'input-error': errors.password }">
          <input
            id="driver-password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            placeholder="Create password"
            class="inner-input"
            :aria-invalid="!!errors.password"
            :aria-describedby="errors.password ? 'driver-password-error' : undefined"
          />
          <button
            type="button"
            class="toggle-show-btn"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? 'Hide' : 'Show' }}
          </button>
        </div>
        <p v-if="errors.password" id="driver-password-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.password }}
        </p>
      </div>

      <div class="form-group">
        <label for="driver-confirm-password" class="form-label">Confirm Password</label>
        <div class="input-with-action" :class="{ 'input-error': errors.confirmPassword }">
          <input
            id="driver-confirm-password"
            v-model="confirmPassword"
            :type="showConfirmPassword ? 'text' : 'password'"
            placeholder="Re-enter password"
            class="inner-input"
            :aria-invalid="!!errors.confirmPassword"
            :aria-describedby="errors.confirmPassword ? 'driver-confirm-password-error' : undefined"
          />
          <button
            type="button"
            class="toggle-show-btn"
            @click="showConfirmPassword = !showConfirmPassword"
          >
            {{ showConfirmPassword ? 'Hide' : 'Show' }}
          </button>
        </div>
        <p
          v-if="errors.confirmPassword"
          id="driver-confirm-password-error"
          class="error-text"
          role="alert"
        >
          <span aria-hidden="true">⚠</span> {{ errors.confirmPassword }}
        </p>
      </div>

      <button type="submit" class="btn-create">
        Proceed
      </button>
    </form>

    <p class="login-prompt">
      Already have an account?
      <NuxtLink to="/auth/login?role=driver" class="login-link">
        Login
      </NuxtLink>
    </p>
  </div>

  <div v-else class="signup-card">
    <h1 class="signup-title">Create Account</h1>
    <p class="signup-subtitle">Enter your information to start booking rides</p>

    <form class="signup-form" novalidate @submit.prevent="onSubmitDriver">
      <h2 class="section-heading">Motorcycle Information</h2>

      <div class="form-group">
        <label for="motorcycle-model" class="form-label">Motorcycle Model</label>
        <input
          id="motorcycle-model"
          v-model="motorcycleModel"
          type="text"
          placeholder="Enter motorcycle model"
          class="form-input"
          :class="{ 'input-error': errors.motorcycleModel }"
          :aria-invalid="!!errors.motorcycleModel"
          :aria-describedby="errors.motorcycleModel ? 'motorcycle-model-error' : undefined"
        />
        <p v-if="errors.motorcycleModel" id="motorcycle-model-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.motorcycleModel }}
        </p>
      </div>

      <div class="form-group">
        <label for="plate-number" class="form-label">Plate Number</label>
        <input
          id="plate-number"
          v-model="plateNumber"
          type="text"
          placeholder="Enter plate number"
          class="form-input"
          :class="{ 'input-error': errors.plateNumber }"
          :aria-invalid="!!errors.plateNumber"
          :aria-describedby="errors.plateNumber ? 'plate-number-error' : undefined"
        />
        <p v-if="errors.plateNumber" id="plate-number-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.plateNumber }}
        </p>
      </div>

      <div class="form-group">
        <label for="motorcycle-color" class="form-label">Motorcycle Color</label>
        <input
          id="motorcycle-color"
          v-model="motorcycleColor"
          type="text"
          placeholder="Enter motorcycle color"
          class="form-input"
          :class="{ 'input-error': errors.motorcycleColor }"
          :aria-invalid="!!errors.motorcycleColor"
          :aria-describedby="errors.motorcycleColor ? 'motorcycle-color-error' : undefined"
        />
        <p v-if="errors.motorcycleColor" id="motorcycle-color-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.motorcycleColor }}
        </p>
      </div>

      <h2 class="section-heading">Verification Documents</h2>
      <p class="upload-hint">Upload clear photos or PDF copies of your required documents.</p>

      <div class="form-group">
        <label for="doc-one" class="form-label">Supporting Document 1</label>
        <label class="upload-box" :class="{ 'input-error': errors.docOne }">
          <input
            id="doc-one"
            type="file"
            accept="image/*,.pdf"
            class="sr-file-input"
            :aria-invalid="!!errors.docOne"
            :aria-describedby="errors.docOne ? 'doc-one-error' : undefined"
            @change="handleFileChange($event, 'docOne')"
          />
          <span class="upload-content">
            <span class="upload-icon" aria-hidden="true">⇪</span>
            <span>{{ docOneName || 'Upload document' }}</span>
          </span>
        </label>
        <p v-if="errors.docOne" id="doc-one-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.docOne }}
        </p>
      </div>

      <div class="form-group">
        <label for="doc-two" class="form-label">Supporting Document 2</label>
        <label class="upload-box" :class="{ 'input-error': errors.docTwo }">
          <input
            id="doc-two"
            type="file"
            accept="image/*,.pdf"
            class="sr-file-input"
            :aria-invalid="!!errors.docTwo"
            :aria-describedby="errors.docTwo ? 'doc-two-error' : undefined"
            @change="handleFileChange($event, 'docTwo')"
          />
          <span class="upload-content">
            <span class="upload-icon" aria-hidden="true">⇪</span>
            <span>{{ docTwoName || 'Upload document' }}</span>
          </span>
        </label>
        <p v-if="errors.docTwo" id="doc-two-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.docTwo }}
        </p>
      </div>

      <div class="form-group">
        <label for="doc-three" class="form-label">Supporting Document 3</label>
        <label class="upload-box" :class="{ 'input-error': errors.docThree }">
          <input
            id="doc-three"
            type="file"
            accept="image/*,.pdf"
            class="sr-file-input"
            :aria-invalid="!!errors.docThree"
            :aria-describedby="errors.docThree ? 'doc-three-error' : undefined"
            @change="handleFileChange($event, 'docThree')"
          />
          <span class="upload-content">
            <span class="upload-icon" aria-hidden="true">⇪</span>
            <span>{{ docThreeName || 'Upload document' }}</span>
          </span>
        </label>
        <p v-if="errors.docThree" id="doc-three-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.docThree }}
        </p>
      </div>

      <div class="terms-group">
        <div class="terms-label">
          <input
            id="driver-terms"
            v-model="agreedToTerms"
            type="checkbox"
            class="terms-checkbox"
            :aria-invalid="!!errors.terms"
            :aria-describedby="errors.terms ? 'driver-terms-error' : undefined"
          />
          <div class="terms-copy">
            <label for="driver-terms">I agree to the</label>
            <button type="button" class="legal-link" @click="legalDocument = 'terms'">Terms</button>
            <span>and</span>
            <button type="button" class="legal-link" @click="legalDocument = 'privacy'">Privacy Policy</button>
          </div>
        </div>
        <p v-if="errors.terms" id="driver-terms-error" class="error-text" role="alert">
          <span aria-hidden="true">⚠</span> {{ errors.terms }}
        </p>
      </div>

      <p v-if="props.submitError" class="submit-error" role="alert">
        <span aria-hidden="true">⚠</span> {{ props.submitError }}
      </p>

      <button type="submit" class="btn-create" :disabled="props.submitting">
        {{ props.submitting ? 'Submitting…' : 'Submit for Verification' }}
      </button>

      <button type="button" class="btn-back-step" @click="driverStep = 1">
        Back to Personal Information
      </button>
    </form>

    <p class="login-prompt">
      Already have an account?
      <NuxtLink to="/auth/login?role=driver" class="login-link">
        Login
      </NuxtLink>
    </p>
  </div>

  <div v-if="legalDocument" class="legal-overlay" @click.self="legalDocument = null">
    <section
      class="legal-dialog"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="`${legalDocument}-title`"
    >
      <button
        type="button"
        class="legal-close"
        aria-label="Close"
        @click="legalDocument = null"
      >
        ×
      </button>
      <h2 :id="`${legalDocument}-title`">
        {{ legalDocument === 'terms' ? 'Terms of Use' : 'Privacy Policy' }}
      </h2>
      <p v-if="legalDocument === 'terms'">
        Fare estimates are provisional and may change based on ride details.
      </p>
      <p v-else>
        The details you enter are held in this app session. Ride details are saved in this
        browser session. Location lookup and route requests are sent to the map services used
        by SAKAY.
      </p>
      <button type="button" class="legal-done" @click="legalDocument = null">Done</button>
    </section>
  </div>
</template>

<style scoped>
.signup-card {
  width: 100%;
  max-width: 420px;
  padding: 2rem 1.25rem 2.25rem;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(8px);
  color: #FFFFFF;
}

.signup-title {
  font-family: 'Poppins', sans-serif;
  font-size: 1.65rem;
  font-weight: 700;
  color: #FFFFFF;
  margin-bottom: 0.2rem;
}

.signup-subtitle {
  font-family: 'Inter', sans-serif;
  font-size: 0.82rem;
  color: rgba(255, 255, 255, 0.85);
  margin-bottom: 1.4rem;
}

.section-heading {
  font-family: 'Poppins', sans-serif;
  font-size: 0.95rem;
  font-weight: 600;
  color: #FFFFFF;
  margin-top: 0.2rem;
}

.upload-hint {
  margin: -0.55rem 0 0;
  color: rgba(255, 255, 255, 0.82);
  font-size: 0.76rem;
  line-height: 1.4;
}

.signup-form {
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.form-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: #FFFFFF;
}

.form-input {
  width: 100%;
  padding: 0.78rem 1rem;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.65);
  background: #FFFFFF;
  color: #292521;
  font-family: 'Inter', sans-serif;
  font-size: 0.92rem;
}

.form-input::placeholder,
.inner-input::placeholder {
  color: #827A72;
}

.form-input:focus,
.input-with-action:focus-within {
  outline: none;
  border-color: #E96525;
}

.input-with-action {
  display: flex;
  align-items: center;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.65);
  background: #FFFFFF;
  padding-right: 0.75rem;
}

.inner-input {
  flex: 1;
  padding: 0.78rem 1rem;
  border: none;
  background: transparent;
  color: #292521;
  font-family: 'Inter', sans-serif;
  font-size: 0.92rem;
}

.inner-input:focus {
  outline: none;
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

.upload-box {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 0.78rem 1rem;
  border-radius: 10px;
  border: 1px solid #FFFFFF;
  background-color: #FFFFFF;
  color: #ED5000;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  text-align: center;
}

.upload-content {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
}

.upload-icon {
  font-size: 0.95rem;
  line-height: 1;
}

.sr-file-input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  overflow: hidden;
}

.input-error {
  border-color: #FF6B6B !important;
}

.error-text {
  font-size: 0.78rem;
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

.btn-create:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.terms-group {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin-top: 0.15rem;
}

.terms-label {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.78rem;
  color: #FFFFFF;
}

.terms-copy {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
}

.terms-copy label {
  cursor: pointer;
}

.legal-link {
  border: 0;
  background: transparent;
  color: #FFFFFF;
  padding: 0;
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.legal-link:hover,
.legal-link:focus-visible {
  color: #FFD2B8;
  outline: none;
}

.terms-checkbox {
  accent-color: #ED5000;
  width: 15px;
  height: 15px;
}

.legal-overlay {
  position: fixed;
  z-index: 1300;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.62);
  padding: 1rem;
}

.legal-dialog {
  position: relative;
  display: grid;
  width: 100%;
  max-width: 420px;
  gap: 0.8rem;
  border-radius: 12px;
  background: #FFFFFF;
  color: #25211F;
  padding: 1.3rem;
}

.legal-dialog h2 {
  padding-right: 2rem;
  font-family: 'Poppins', sans-serif;
  font-size: 1.05rem;
}

.legal-dialog p {
  color: #555555;
  font-size: 0.82rem;
  line-height: 1.5;
}

.legal-close {
  position: absolute;
  top: 0.55rem;
  right: 0.65rem;
  border: 0;
  background: transparent;
  color: #555555;
  font-size: 1.5rem;
  cursor: pointer;
}

.legal-done {
  min-height: 40px;
  justify-self: end;
  border: 0;
  border-radius: 7px;
  background: #ED5000;
  color: #FFFFFF;
  padding: 0.5rem 1rem;
  font: inherit;
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
}

.btn-create {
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

.btn-create:hover,
.btn-create:focus-visible {
  background-color: #D44700;
  outline: 2px solid #FFFFFF;
  outline-offset: 2px;
}

.btn-back-step {
  width: 100%;
  padding: 0.55rem 1rem;
  border: 1px solid rgba(255, 255, 255, 0.45);
  border-radius: 12px;
  background: transparent;
  color: #FFFFFF;
  font-family: 'Inter', sans-serif;
  font-size: 0.82rem;
  font-weight: 500;
  cursor: pointer;
}

.btn-back-step:hover {
  background: rgba(255, 255, 255, 0.08);
}

.login-prompt {
  margin-top: 1.25rem;
  text-align: center;
  font-size: 0.8rem;
  color: #FFFFFF;
}

.login-link {
  color: #FF8A4C;
  font-weight: 700;
  text-decoration: none;
  margin-left: 0.25rem;
}

.login-link:hover {
  text-decoration: underline;
}
</style>
