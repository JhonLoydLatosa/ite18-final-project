<script setup lang="ts">
useHead({ title: 'Profile - SAKAY' })

const authStore = useAuthStore()
const user = computed(() => authStore.user)
const fullName = computed(() => user.value?.fullName || 'Passenger')
const initials = computed(() => fullName.value
  .split(/\s+/)
  .filter(Boolean)
  .slice(0, 2)
  .map((part) => part.charAt(0).toUpperCase())
  .join(''))
const maskedEmail = computed(() => {
  const [name, domain] = (user.value?.email || '').split('@')
  if (!name || !domain) return 'Not provided'
  const maskedName = name.length < 3
    ? `${name.charAt(0)}***`
    : `${name.charAt(0)}${'*'.repeat(Math.min(name.length - 2, 12))}${name.charAt(name.length - 1)}`
  return `${maskedName}@${domain}`
})
const maskedPhone = computed(() => {
  const phone = user.value?.phone.replace(/\s+/g, '') || ''
  if (!phone) return 'Not provided'
  return `+63 XXX XXX ${phone.slice(-4)}`
})
const memberSince = computed(() => {
  const date = new Date(user.value?.memberSince || Date.now())
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date)
})
const isEditing = ref(false)
const saveError = ref('')
const editName = ref('')
const editEmail = ref('')
const editPhone = ref('')

function beginEdit() {
  const savedEmail = user.value?.email || ''
  const hasEmailAddress = savedEmail.includes('@')
  editName.value = user.value?.fullName || fullName.value
  editEmail.value = hasEmailAddress ? savedEmail : ''
  editPhone.value = user.value?.phone || (hasEmailAddress ? '' : savedEmail)
  saveError.value = ''
  isEditing.value = true
}

function saveProfile() {
  saveError.value = ''
  if (!authStore.user) {
    authStore.setUserFromFullName(
      editName.value,
      'passenger',
      editEmail.value.trim(),
      editPhone.value.trim()
    )
  } else if (authStore.user.role !== 'passenger') {
    saveError.value = 'Sign in with a passenger account to save these changes.'
    return
  }

  authStore.updatePersonalInfo({
    fullName: editName.value,
    email: editEmail.value,
    phone: editPhone.value
  })
  isEditing.value = false
}
</script>

<template>
  <main class="profile-page">
    <section class="profile-content">
      <header class="profile-heading">
        <div>
          <p class="section-kicker">YOUR SAKAY ACCOUNT</p>
          <h1>Profile</h1>
          <p>Manage your passenger details and payment preference.</p>
        </div>
        <NuxtLink
          to="/passenger/settings"
          class="settings-button"
          aria-label="Settings and Privacy"
          title="Settings and Privacy"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h9m4 0h3M4 17h3m4 0h9" />
            <circle cx="15" cy="7" r="2" />
            <circle cx="9" cy="17" r="2" />
          </svg>
        </NuxtLink>
      </header>

      <section class="profile-hero" aria-label="Passenger account">
        <div class="hero-identity">
          <div class="profile-avatar" aria-hidden="true">{{ initials }}</div>
          <div class="hero-copy">
            <span class="role-badge">{{ user?.role === 'driver' ? 'Driver' : 'Passenger' }}</span>
            <h2>{{ fullName }}</h2>
            <p>Member since {{ memberSince }}</p>
          </div>
        </div>
        <button type="button" class="hero-edit-button" @click="beginEdit">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m14 5 5 5M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20z" />
          </svg>
          Edit profile
        </button>
      </section>

      <section class="information-card" aria-labelledby="personal-info-heading">
        <div class="card-heading">
          <span class="heading-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3" /><path d="M5 20c.5-4 3-6 7-6s6.5 2 7 6" /></svg>
          </span>
          <div>
            <h2 id="personal-info-heading">Personal information</h2>
            <p>Your contact details for ride updates</p>
          </div>
        </div>
        <dl class="information-list">
          <div>
            <dt><span class="detail-label">Full name</span></dt>
            <dd>{{ fullName }}</dd>
          </div>
          <div>
            <dt><span class="detail-label">Email</span></dt>
            <dd>{{ maskedEmail }}</dd>
          </div>
          <div>
            <dt><span class="detail-label">Phone</span></dt>
            <dd>{{ maskedPhone }}</dd>
          </div>
        </dl>
      </section>

      <section class="payment-card" aria-label="Default payment method">
        <span class="payment-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 10h18m-14 5h4" /></svg>
        </span>
        <div class="payment-copy">
          <p>Default payment</p>
          <strong>{{ user?.defaultPaymentMethod || 'Cash' }}</strong>
        </div>
        <span class="payment-tag">For your rides</span>
      </section>

      <div v-if="isEditing" class="edit-overlay" @click.self="isEditing = false">
        <form class="edit-dialog" @submit.prevent="saveProfile">
          <h2>Edit Profile</h2>
          <label for="profile-name">Full Name</label>
          <input id="profile-name" v-model="editName" type="text" autocomplete="name" required />
          <label for="profile-email">Email</label>
          <input id="profile-email" v-model="editEmail" type="email" autocomplete="email" />
          <label for="profile-phone">Phone</label>
          <input id="profile-phone" v-model="editPhone" type="tel" autocomplete="tel" />
          <p v-if="saveError" class="save-error" role="alert">{{ saveError }}</p>
          <div class="dialog-actions">
            <button type="button" class="cancel-button" @click="isEditing = false">Cancel</button>
            <button type="submit" class="edit-button">Save Changes</button>
          </div>
        </form>
      </div>
    </section>

    <PassengerBottomNav active="profile" />
  </main>
</template>

<style scoped>
.profile-page {
  min-height: 100vh;
  padding: 1.1rem 1rem 7rem;
  background: linear-gradient(180deg, #FFF5EF 0, #F3F3F3 14rem);
  color: #171717;
}

.profile-content {
  width: 100%;
  max-width: 500px;
  margin: 0 auto;
}

.profile-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.1rem;
}

.section-kicker {
  margin-bottom: 0.2rem;
  color: #C64A0A;
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.1em;
}

.profile-heading h1 {
  font-family: 'Poppins', sans-serif;
  font-size: 1.35rem;
  line-height: 1.2;
}

.profile-heading p:last-child {
  max-width: 270px;
  margin-top: 0.25rem;
  color: #626262;
  font-size: 0.75rem;
  line-height: 1.4;
}

.settings-button {
  display: grid;
  width: 44px;
  height: 44px;
  flex: none;
  place-items: center;
  border: 1px solid #F0E5DF;
  border-radius: 50%;
  background: #FFFFFF;
  color: #171717;
  box-shadow: 0 3px 12px rgba(67, 40, 25, 0.08);
}

.settings-button svg {
  width: 21px;
  height: 21px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

.profile-hero {
  display: grid;
  gap: 1rem;
  border-radius: 22px;
  background: linear-gradient(135deg, #E94B00, #F47B38);
  padding: 1.15rem;
  color: #FFFFFF;
  box-shadow: 0 12px 26px rgba(207, 72, 0, 0.2);
}

.hero-identity {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.9rem;
}

.profile-avatar {
  display: grid;
  width: 68px;
  height: 68px;
  flex: none;
  place-items: center;
  border: 3px solid rgba(255, 255, 255, 0.8);
  border-radius: 50%;
  background: #FFFFFF;
  color: #E94B00;
  font-family: 'Poppins', sans-serif;
  font-size: 1.2rem;
  font-weight: 800;
}

.hero-copy {
  min-width: 0;
}

.role-badge {
  display: inline-flex;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  padding: 0.2rem 0.55rem;
  font-size: 0.61rem;
  font-weight: 700;
}

.hero-copy h2 {
  margin-top: 0.4rem;
  overflow-wrap: anywhere;
  font-family: 'Poppins', sans-serif;
  font-size: 1.05rem;
  line-height: 1.25;
}

.hero-copy p {
  margin-top: 0.2rem;
  color: rgba(255, 255, 255, 0.88);
  font-size: 0.68rem;
}

.hero-edit-button {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  justify-self: start;
  border: 1px solid rgba(255, 255, 255, 0.56);
  border-radius: 10px;
  background: #FFFFFF;
  padding: 0.55rem 0.8rem;
  color: #C94400;
  font: inherit;
  font-size: 0.72rem;
  font-weight: 800;
  cursor: pointer;
}

.hero-edit-button svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.hero-edit-button:hover,
.hero-edit-button:focus-visible,
.edit-button:hover,
.edit-button:focus-visible {
  background: #D94F0A;
  outline: 2px solid #D94F0A;
  outline-offset: 2px;
}

.information-card,
.payment-card {
  border: 1px solid #EEE7E2;
  border-radius: 18px;
  background: #FFFFFF;
  box-shadow: 0 5px 16px rgba(49, 37, 29, 0.05);
}

.information-card {
  margin-top: 1rem;
  padding: 1rem;
}

.card-heading {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin-bottom: 0.65rem;
}

.heading-icon,
.payment-icon {
  display: grid;
  width: 40px;
  height: 40px;
  flex: none;
  place-items: center;
  border-radius: 13px;
  background: #FFF0E7;
  color: #D94F0A;
}

.heading-icon svg,
.payment-icon svg {
  width: 21px;
  height: 21px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.card-heading h2 {
  font-family: 'Poppins', sans-serif;
  font-size: 0.86rem;
}

.card-heading p {
  margin-top: 0.15rem;
  color: #737373;
  font-size: 0.64rem;
}

.information-list {
  margin: 0;
}

.information-list div {
  display: flex;
  min-height: 46px;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border-top: 1px solid #F0ECE9;
  padding: 0.55rem 0.1rem;
}

.information-list dt {
  flex: none;
  color: #69635F;
  font-size: 0.68rem;
}

.information-list dd {
  max-width: 65%;
  margin: 0;
  overflow-wrap: anywhere;
  color: #25211F;
  font-size: 0.7rem;
  font-weight: 600;
  text-align: right;
}

.payment-card {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  margin-top: 0.75rem;
  padding: 0.85rem;
}

.payment-icon {
  width: 42px;
  height: 42px;
}

.payment-copy {
  display: grid;
  gap: 0.12rem;
}

.payment-copy p {
  color: #69635F;
  font-size: 0.65rem;
}

.payment-copy strong {
  font-size: 0.8rem;
}

.payment-tag {
  margin-left: auto;
  border-radius: 999px;
  background: #FFF4EE;
  padding: 0.35rem 0.5rem;
  color: #B8460A;
  font-size: 0.58rem;
  font-weight: 700;
  white-space: nowrap;
}

.edit-overlay {
  position: fixed;
  z-index: 1200;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.42);
  padding: 1rem;
}

.edit-dialog {
  display: grid;
  width: 100%;
  max-width: 360px;
  max-height: min(90vh, 640px);
  gap: 0.65rem;
  overflow-y: auto;
  border: 1px solid #F0E5DF;
  border-radius: 18px;
  background: #FFFFFF;
  padding: 1.2rem;
  box-shadow: 0 20px 60px rgba(35, 25, 20, 0.22);
}

.edit-dialog h2 {
  margin-bottom: 0.35rem;
  font-family: 'Poppins', sans-serif;
  font-size: 1rem;
}

.edit-dialog label {
  font-size: 0.72rem;
  font-weight: 600;
}

.edit-dialog input {
  width: 100%;
  min-height: 44px;
  border: 1px solid #D8D1CC;
  border-radius: 10px;
  background: #FFFFFF;
  padding: 0.55rem 0.7rem;
  font: inherit;
  font-size: 0.8rem;
}

.edit-dialog input:focus {
  border-color: #ED5000;
  outline: 2px solid rgba(237, 80, 0, 0.16);
}

.save-error {
  margin: 0;
  color: #A9362E;
  font-size: 0.7rem;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.6rem;
  margin-top: 0.5rem;
}

.cancel-button {
  min-height: 42px;
  border: 1px solid #D8D1CC;
  border-radius: 10px;
  background: #FFFFFF;
  padding: 0.55rem 0.8rem;
  font: inherit;
  font-size: 0.72rem;
  cursor: pointer;
}

.edit-button {
  min-height: 42px;
  border: 0;
  border-radius: 10px;
  background: #F47B38;
  color: #FFFFFF;
  padding: 0.55rem 0.85rem;
  font: inherit;
  font-size: 0.72rem;
  font-weight: 700;
  cursor: pointer;
}

@media (max-width: 360px) {
  .profile-page {
    padding-right: 0.75rem;
    padding-left: 0.75rem;
  }

  .profile-hero,
  .information-card {
    padding-right: 0.85rem;
    padding-left: 0.85rem;
  }

  .payment-tag {
    font-size: 0.54rem;
  }
}
</style>
