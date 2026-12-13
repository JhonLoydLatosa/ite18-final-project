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
const editName = ref('')
const editEmail = ref('')
const editPhone = ref('')

function beginEdit() {
  editName.value = user.value?.fullName || ''
  editEmail.value = user.value?.email || ''
  editPhone.value = user.value?.phone || ''
  isEditing.value = true
}

function saveProfile() {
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

      <section class="profile-layout" aria-label="Passenger account">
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

        <div class="profile-info-column">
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
              <div><dt>Full Name</dt><dd>{{ fullName }}</dd></div>
              <div><dt>Email</dt><dd>{{ maskedEmail }}</dd></div>
              <div><dt>Phone</dt><dd>{{ maskedPhone }}</dd></div>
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

          <section class="account-section profile-panel" aria-labelledby="account-heading">
            <div class="card-heading">
              <span class="heading-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" /><path d="m9 12 2 2 4-4" /></svg>
              </span>
              <div>
                <h2 id="account-heading">Account</h2>
                <p>Manage your SAKAY account</p>
              </div>
            </div>
            <NuxtLink to="/passenger/settings">Change Password</NuxtLink>
            <NuxtLink to="/passenger/settings">Notification Settings</NuxtLink>
            <NuxtLink to="/passenger/settings">Help &amp; Support</NuxtLink>
          </section>
        </div>
      </section>

      <div v-if="isEditing" class="edit-overlay" @click.self="isEditing = false">
        <form class="edit-dialog" @submit.prevent="saveProfile">
          <h2>Edit Profile</h2>
          <label for="profile-name">Full Name</label>
          <input id="profile-name" v-model="editName" type="text" autocomplete="name" required />
          <label for="profile-email">Email</label>
          <input id="profile-email" v-model="editEmail" type="email" autocomplete="email" required />
          <label for="profile-phone">Phone</label>
          <input id="profile-phone" v-model="editPhone" type="tel" autocomplete="tel" />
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
  padding: 1rem 1rem 6.5rem;
  background: #F1F1F1;
  color: #171717;
}

.profile-content {
  width: 100%;
  margin: 0;
}

.profile-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.75rem;
}

.profile-heading h1 {
  font-family: 'Poppins', sans-serif;
  font-size: 1.15rem;
  line-height: 1.25;
}

.profile-heading p {
  color: #555555;
  font-size: 0.8rem;
}

.settings-button {
  display: grid;
  width: 36px;
  height: 36px;
  flex: none;
  place-items: center;
  color: #171717;
}

.settings-button svg {
  width: 23px;
  height: 23px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

.profile-layout {
  display: grid;
  grid-template-columns: minmax(160px, 0.36fr) minmax(0, 0.64fr);
  align-items: start;
  gap: 0.75rem;
}

.profile-panel {
  border-radius: 10px;
  background: #FFFFFF;
  padding: 0.9rem;
}

.profile-info-column {
  display: grid;
  gap: 0.65rem;
}

.identity {
  display: grid;
  justify-items: center;
  gap: 0.25rem;
  min-height: 170px;
  text-align: center;
}

.avatar {
  display: grid;
  width: 60px;
  aspect-ratio: 1;
  place-items: center;
  border-radius: 50%;
  background: #DADADA;
  color: transparent;
  font-family: 'Poppins', sans-serif;
  font-size: 1.25rem;
  font-weight: 700;
}

.identity h2 {
  overflow-wrap: anywhere;
  font-family: 'Poppins', sans-serif;
  font-size: 1rem;
}

.account-role {
  margin-top: 0.1rem;
  color: #E45A1B;
  font-size: 0.76rem;
}

.member-since {
  color: #555555;
  font-size: 0.74rem;
}

.edit-button {
  min-width: 110px;
  min-height: 34px;
  margin-top: 0.1rem;
  border: 0;
  border-radius: 5px;
  background: #F47B38;
  color: #FFFFFF;
  padding: 0.45rem 0.75rem;
  font: inherit;
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
}

.edit-button:hover,
.edit-button:focus-visible {
  background: #D94F0A;
  outline: 2px solid #D94F0A;
  outline-offset: 2px;
}

.information-section {
  margin: 0;
}

.information-section h2 {
  margin: 0 0 0.5rem;
  font-family: 'Poppins', sans-serif;
  font-size: 0.96rem;
}

.information-list {
  margin: 0;
  padding: 0 0.1rem;
}

.information-list div {
  display: flex;
  justify-content: space-between;
  gap: 0.6rem;
  border-bottom: 1px solid #AFAFAF;
  padding: 0.48rem 0;
  font-size: 0.78rem;
}

.information-list dt {
  color: #333333;
}

.information-list dd {
  margin: 0;
  overflow-wrap: anywhere;
  text-align: right;
}

.account-section {
  display: grid;
  gap: 0.4rem;
}

.account-section h2 {
  margin: 0 0 0.1rem;
  font-family: 'Poppins', sans-serif;
  font-size: 0.96rem;
}

.account-section > a {
  display: flex;
  min-height: 29px;
  align-items: center;
  border-bottom: 1px solid #C5C5C5;
  color: #414141;
  font-size: 0.78rem;
  text-decoration: none;
}

.account-section > a:hover,
.account-section > a:focus-visible {
  color: #C6470A;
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
  gap: 0.55rem;
  border-radius: 12px;
  background: #FFFFFF;
  padding: 1.1rem;
}

.edit-dialog h2 {
  margin-bottom: 0.25rem;
  font-family: 'Poppins', sans-serif;
  font-size: 1rem;
}

.edit-dialog label {
  font-size: 0.8rem;
  font-weight: 600;
}

.edit-dialog input {
  width: 100%;
  min-height: 40px;
  border: 1px solid #B9B9B9;
  border-radius: 8px;
  background: #FFFFFF;
  padding: 0.5rem 0.65rem;
  font: inherit;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 0.4rem;
}

.cancel-button {
  min-height: 38px;
  border: 1px solid #B9B9B9;
  border-radius: 5px;
  background: #FFFFFF;
  padding: 0.5rem 0.75rem;
  font: inherit;
  font-size: 0.74rem;
  cursor: pointer;
}

@media (max-width: 360px) {
  .profile-page {
    padding-right: 0.8rem;
    padding-left: 0.8rem;
  }

  .profile-panel {
    padding-right: 0.9rem;
    padding-left: 0.9rem;
  }
}

@media (min-width: 680px) {
  .profile-page {
    padding-left: 0;
  }
}

@media (max-width: 679px) {
  .profile-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}

.profile-page {
  padding: 1.1rem 1rem 7rem;
  background: linear-gradient(180deg, #FFF5EF 0, #F3F3F3 14rem);
}

.profile-content {
  margin: 0;
}

.profile-heading {
  align-items: center;
  margin-bottom: 1rem;
}

.profile-heading h1 {
  margin: 0;
  font-size: 1.35rem;
}

.profile-heading p.section-kicker {
  margin: 0 0 0.2rem;
  color: #C64A0A;
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.1em;
}

.profile-heading p:last-child {
  max-width: 360px;
  margin-top: 0.25rem;
  color: #626262;
  font-size: 0.75rem;
  line-height: 1.4;
}

.settings-button {
  width: 44px;
  height: 44px;
  border: 1px solid #F0E5DF;
  border-radius: 50%;
  background: #FFFFFF;
  box-shadow: 0 3px 12px rgba(67, 40, 25, 0.08);
}

.profile-layout {
  grid-template-columns: minmax(280px, 0.36fr) minmax(0, 0.64fr);
  gap: 1rem;
}

.profile-hero {
  display: grid;
  align-content: start;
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
.hero-edit-button:focus-visible {
  background: #FFF4EE;
  outline: 2px solid #FFFFFF;
  outline-offset: 2px;
}

.profile-info-column {
  gap: 0.75rem;
}

.information-card,
.payment-card,
.account-section.profile-panel {
  border: 1px solid #EEE7E2;
  border-radius: 18px;
  background: #FFFFFF;
  box-shadow: 0 5px 16px rgba(49, 37, 29, 0.05);
}

.information-card {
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
  margin: 0;
  font-family: 'Poppins', sans-serif;
  font-size: 0.86rem;
}

.card-heading p {
  margin: 0.15rem 0 0;
  color: #737373;
  font-size: 0.64rem;
}

.information-list {
  padding: 0;
}

.information-list div {
  min-height: 46px;
  align-items: center;
  border-bottom: 0;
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
  color: #25211F;
  font-size: 0.7rem;
  font-weight: 600;
}

.payment-card {
  display: flex;
  align-items: center;
  gap: 0.7rem;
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

.account-section.profile-panel {
  gap: 0.4rem;
  padding: 1rem;
}

.account-section > a {
  min-height: 40px;
  border-color: #F0ECE9;
  font-size: 0.72rem;
}

.edit-button {
  min-height: 42px;
  border-radius: 10px;
  font-size: 0.72rem;
}

.edit-dialog {
  max-height: min(90vh, 640px);
  gap: 0.65rem;
  overflow-y: auto;
  border: 1px solid #F0E5DF;
  border-radius: 18px;
  box-shadow: 0 20px 60px rgba(35, 25, 20, 0.22);
}

.edit-dialog label {
  font-size: 0.72rem;
}

.edit-dialog input {
  min-height: 44px;
  border-color: #D8D1CC;
  border-radius: 10px;
  font-size: 0.8rem;
}

.cancel-button {
  min-height: 42px;
  border-color: #D8D1CC;
  border-radius: 10px;
  font-size: 0.72rem;
}

@media (min-width: 680px) {
  .profile-page {
    padding-left: 1rem;
  }
}

@media (max-width: 679px) {
  .profile-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 360px) {
  .profile-hero,
  .information-card,
  .account-section.profile-panel {
    padding-right: 0.85rem;
    padding-left: 0.85rem;
  }

  .payment-tag {
    font-size: 0.54rem;
  }
}
</style>
