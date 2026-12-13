<script setup lang="ts">
useHead({ title: 'Driver Profile | SAKAY' })

const authStore = useAuthStore()
const router = useRouter()
const isOnline = useState<boolean>('sakay-driver-online', () => false)
const activeRide = useState<import('~/types/driver').DriverCurrentRide | null>(
  'sakay-driver-current-ride',
  () => null
)
const user = computed(() => authStore.user)
const fullName = computed(() => user.value?.role === 'driver'
  ? user.value.fullName
  : 'Driver')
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
  return phone ? `+63 XXX XXX ${phone.slice(-4)}` : 'Not provided'
})
const driverId = computed(() => user.value?.role === 'driver'
  ? user.value.driverId || 'Not assigned'
  : 'Not assigned')
const verificationStatus = computed(() => user.value?.role === 'driver'
  ? user.value.verificationStatus || 'pending'
  : 'pending')
const submittedDocuments = computed(() => user.value?.role === 'driver'
  ? user.value.submittedDocuments || []
  : [])
const motorcycleModel = computed(() => user.value?.role === 'driver'
  ? user.value.motorcycleModel || 'Vehicle not added'
  : 'Vehicle not added')
const motorcycleColor = computed(() => user.value?.role === 'driver'
  ? user.value.motorcycleColor || 'Not provided'
  : 'Not provided')
const plateNumber = computed(() => user.value?.role === 'driver'
  ? user.value.plateNumber || 'Not provided'
  : 'Not provided')
const dialog = ref<'edit' | 'documents' | null>(null)
const saveError = ref('')
const editName = ref('')
const editEmail = ref('')
const editPhone = ref('')
const editModel = ref('')
const editColor = ref('')
const editPlate = ref('')

function beginEdit() {
  const savedEmail = user.value?.email || ''
  const hasEmailAddress = savedEmail.includes('@')
  editName.value = user.value?.fullName || 'Driver'
  editEmail.value = hasEmailAddress ? savedEmail : ''
  editPhone.value = user.value?.phone || (hasEmailAddress ? '' : savedEmail)
  editModel.value = user.value?.motorcycleModel || ''
  editColor.value = user.value?.motorcycleColor || ''
  editPlate.value = user.value?.plateNumber || ''
  saveError.value = ''
  dialog.value = 'edit'
}

function saveProfile() {
  saveError.value = ''
  if (!authStore.user) {
    authStore.setUserFromFullName(
      editName.value,
      'driver',
      editEmail.value.trim(),
      editPhone.value.trim()
    )
  } else if (authStore.user.role !== 'driver') {
    saveError.value = 'Sign in with a driver account to save these changes.'
    return
  }

  authStore.updatePersonalInfo({
    fullName: editName.value,
    email: editEmail.value,
    phone: editPhone.value
  })
  authStore.setDriverVehicle({
    motorcycleModel: editModel.value.trim(),
    motorcycleColor: editColor.value.trim(),
    plateNumber: editPlate.value.trim().toUpperCase(),
    submittedDocuments: submittedDocuments.value
  })
  dialog.value = null
}

function signOut() {
  isOnline.value = false
  activeRide.value = null
  authStore.logout()
  void router.push('/auth/login?role=driver')
}
</script>

<template>
  <main class="driver-profile-page">
    <section class="driver-profile-content">
      <header class="profile-header">
        <div class="profile-heading-copy">
          <p class="section-kicker">SAKAY DRIVER</p>
          <h1>My profile</h1>
          <p>Keep your account and vehicle details up to date.</p>
        </div>
        <NuxtLink to="/driver/settings" class="settings-link" aria-label="Settings and Privacy" title="Settings and Privacy">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 7h9m4 0h3M4 17h3m4 0h9" />
            <circle cx="15" cy="7" r="2" />
            <circle cx="9" cy="17" r="2" />
          </svg>
        </NuxtLink>
      </header>

      <section class="driver-hero" aria-label="Driver account">
        <div class="driver-hero-identity">
          <div class="driver-avatar" aria-hidden="true">{{ initials }}</div>
          <div class="driver-identity-copy">
            <span class="driver-role">Driver account</span>
            <h2>{{ fullName }}</h2>
            <p>Driver ID · {{ driverId }}</p>
          </div>
        </div>
        <div class="driver-hero-actions">
          <span class="availability-badge" :class="{ 'is-online': isOnline }">
            <span aria-hidden="true"></span>{{ isOnline ? 'Online' : 'Offline' }}
          </span>
          <button type="button" class="hero-edit-button" @click="beginEdit">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m14 5 5 5M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20z" />
            </svg>
            Edit profile
          </button>
        </div>
      </section>

      <section class="profile-card vehicle-card" aria-labelledby="vehicle-heading">
        <div class="card-heading">
          <span class="card-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M5 16l2-6h10l2 6M7 16h10M7 16v3m10-3v3M8 10l1-3h6l1 3" />
              <circle cx="8" cy="17" r="1" />
              <circle cx="16" cy="17" r="1" />
            </svg>
          </span>
          <div>
            <h2 id="vehicle-heading">Your vehicle</h2>
            <p>Vehicle details shown with your ride profile</p>
          </div>
        </div>
        <div class="vehicle-overview">
          <div>
            <span>Motorcycle</span>
            <h3>{{ motorcycleModel }}</h3>
          </div>
          <span class="plate-badge">{{ plateNumber }}</span>
        </div>
        <div class="vehicle-meta">
          <span>Color</span>
          <strong>{{ motorcycleColor }}</strong>
        </div>
      </section>

      <section class="profile-card contact-card" aria-labelledby="personal-info-heading">
        <div class="card-heading">
          <span class="card-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="8" r="3" />
              <path d="M5 20c.5-4 3-6 7-6s6.5 2 7 6" />
            </svg>
          </span>
          <div>
            <h2 id="personal-info-heading">Personal information</h2>
            <p>Contact details for your driver account</p>
          </div>
        </div>
        <dl class="profile-details">
          <div><dt>Full name</dt><dd>{{ fullName }}</dd></div>
          <div><dt>Email</dt><dd>{{ maskedEmail }}</dd></div>
          <div><dt>Phone</dt><dd>{{ maskedPhone }}</dd></div>
        </dl>
      </section>

      <section class="profile-card verification-card" aria-labelledby="verification-heading">
        <div class="card-heading">
          <span class="card-icon verification-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </span>
          <div>
            <h2 id="verification-heading">Driver verification</h2>
            <p>Application and submitted documents</p>
          </div>
        </div>
        <div class="verification-row">
          <div>
            <span class="verification-label">Application status</span>
            <span class="verification-badge" :class="verificationStatus">
              {{ verificationStatus }}
            </span>
          </div>
          <button type="button" class="documents-button" @click="dialog = 'documents'">
            Documents
            <span>{{ submittedDocuments.length }}</span>
          </button>
        </div>
      </section>
    </section>

    <div v-if="dialog === 'edit'" class="dialog-overlay" @click.self="dialog = null">
      <form class="profile-dialog" @submit.prevent="saveProfile">
        <h2>Edit Profile</h2>
        <label for="driver-name">Full Name</label>
        <input id="driver-name" v-model="editName" type="text" autocomplete="name" required />
        <label for="driver-email">Email</label>
        <input id="driver-email" v-model="editEmail" type="email" autocomplete="email" />
        <label for="driver-phone">Phone</label>
        <input id="driver-phone" v-model="editPhone" type="tel" autocomplete="tel" />
        <label for="driver-model">Motorcycle Model</label>
        <input id="driver-model" v-model="editModel" type="text" />
        <label for="driver-color">Color</label>
        <input id="driver-color" v-model="editColor" type="text" />
        <label for="driver-plate">Plate Number</label>
        <input id="driver-plate" v-model="editPlate" type="text" />
        <p v-if="saveError" class="save-error" role="alert">{{ saveError }}</p>
        <div class="dialog-actions">
          <button type="button" class="cancel-button" @click="dialog = null">Cancel</button>
          <button type="submit" class="edit-button">Save Changes</button>
        </div>
      </form>
    </div>

    <div v-else-if="dialog === 'documents'" class="dialog-overlay" @click.self="dialog = null">
      <section class="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="documents-title">
        <h2 id="documents-title">Submitted Documents</h2>
        <ul v-if="submittedDocuments.length" class="document-list">
          <li v-for="document in submittedDocuments" :key="document">{{ document }}</li>
        </ul>
        <p v-else class="empty-documents">No submitted documents are available.</p>
        <div class="dialog-actions">
          <button type="button" class="edit-button" @click="dialog = null">Done</button>
        </div>
      </section>
    </div>

    <DriverBottomNav active="profile" />
  </main>
</template>

<style scoped>
.driver-profile-page {
  min-height: 100vh;
  padding: 1.1rem 1rem 7rem;
  background: linear-gradient(180deg, #FFF5EF 0, #F3F3F1 14rem);
  color: #292D2A;
  font-family: 'Inter', sans-serif;
}

.driver-profile-content {
  width: 100%;
  max-width: 500px;
  margin: 0 auto;
}

.profile-header {
  display: flex;
  min-height: 54px;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}

.profile-heading-copy {
  min-width: 0;
}

.section-kicker {
  margin-bottom: 0.2rem;
  color: #C64A0A;
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.1em;
}

.profile-heading-copy h1 {
  margin: 0;
  font-family: 'Poppins', sans-serif;
  font-size: 1.35rem;
  line-height: 1.2;
}

.profile-heading-copy p {
  margin: 0.25rem 0 0;
  color: #77736F;
  font-size: 0.72rem;
  line-height: 1.4;
}

.settings-link {
  display: grid;
  width: 44px;
  height: 44px;
  flex: none;
  place-items: center;
  border: 1px solid #F0E5DF;
  border-radius: 50%;
  background: #FFFFFF;
  color: #292D2A;
  box-shadow: 0 3px 12px rgba(67, 40, 25, 0.08);
}

.settings-link svg {
  width: 21px;
  height: 21px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

.driver-hero {
  display: grid;
  gap: 1rem;
  border-radius: 22px;
  background: linear-gradient(135deg, #E94B00, #F47B38);
  padding: 1.1rem;
  color: #FFFFFF;
  box-shadow: 0 12px 26px rgba(207, 72, 0, 0.2);
}

.driver-hero-identity {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.85rem;
}

.driver-avatar {
  display: grid;
  width: 66px;
  height: 66px;
  flex: none;
  place-items: center;
  border: 3px solid rgba(255, 255, 255, 0.85);
  border-radius: 50%;
  background: #FFFFFF;
  color: #E94B00;
  font-family: 'Poppins', sans-serif;
  font-size: 1.15rem;
  font-weight: 800;
}

.driver-identity-copy {
  min-width: 0;
}

.driver-role {
  display: inline-flex;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  padding: 0.2rem 0.55rem;
  font-size: 0.6rem;
  font-weight: 700;
}

.driver-identity-copy h2 {
  margin-top: 0.38rem;
  overflow-wrap: anywhere;
  font-family: 'Poppins', sans-serif;
  font-size: 1.02rem;
  line-height: 1.25;
}

.driver-identity-copy p {
  margin-top: 0.18rem;
  color: rgba(255, 255, 255, 0.88);
  font-size: 0.66rem;
}

.driver-hero-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  border-top: 1px solid rgba(255, 255, 255, 0.28);
  padding-top: 0.8rem;
}

.availability-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  border: 1px solid rgba(255, 255, 255, 0.42);
  border-radius: 999px;
  background: rgba(90, 35, 10, 0.14);
  padding: 0.45rem 0.65rem;
  font-size: 0.68rem;
  font-weight: 700;
}

.availability-badge > span {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #FFE1D0;
}

.availability-badge.is-online > span {
  background: #A8F0BD;
  box-shadow: 0 0 0 3px rgba(168, 240, 189, 0.2);
}

.hero-edit-button {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: 10px;
  background: #FFFFFF;
  padding: 0.5rem 0.7rem;
  color: #C94400;
  font: inherit;
  font-size: 0.7rem;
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

.profile-card {
  width: 100%;
  margin-top: 0.85rem;
  border: 1px solid #EEE7E2;
  border-radius: 18px;
  background: #FFFFFF;
  padding: 1rem;
  box-shadow: 0 5px 16px rgba(49, 37, 29, 0.05);
}

.card-heading {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin-bottom: 0.7rem;
}

.card-icon {
  display: grid;
  width: 40px;
  height: 40px;
  flex: none;
  place-items: center;
  border-radius: 13px;
  background: #FFF0E7;
  color: #D94F0A;
}

.card-icon svg {
  width: 21px;
  height: 21px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.verification-icon {
  background: #FFF4E1;
  color: #9B6800;
}

.card-heading h2 {
  font-family: 'Poppins', sans-serif;
  font-size: 0.84rem;
}

.card-heading p {
  margin-top: 0.15rem;
  color: #77736F;
  font-size: 0.62rem;
  line-height: 1.35;
}

.vehicle-overview {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  border-radius: 13px;
  background: #FFF7F2;
  padding: 0.8rem;
}

.vehicle-overview > div {
  min-width: 0;
}

.vehicle-overview span:first-child,
.vehicle-meta span {
  color: #77736F;
  font-size: 0.63rem;
}

.vehicle-overview h3 {
  margin-top: 0.2rem;
  overflow-wrap: anywhere;
  color: #25211F;
  font-family: 'Poppins', sans-serif;
  font-size: 0.82rem;
}

.plate-badge {
  flex: none;
  border: 1px solid #F2C6AE;
  border-radius: 8px;
  background: #FFFFFF;
  padding: 0.4rem 0.5rem;
  color: #A33D08;
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.vehicle-meta {
  display: flex;
  justify-content: space-between;
  gap: 0.8rem;
  padding: 0.75rem 0.2rem 0.1rem;
}

.vehicle-meta strong {
  color: #34302D;
  font-size: 0.68rem;
}

.profile-details {
  display: grid;
  margin: 0;
}

.profile-details div {
  display: flex;
  min-height: 44px;
  align-items: center;
  justify-content: space-between;
  gap: 0.8rem;
  border-top: 1px solid #F0ECE9;
  padding: 0.5rem 0.1rem;
}

.profile-details dt,
.profile-details dd {
  font-size: 0.68rem;
}

.profile-details dt {
  flex: none;
  color: #69635F;
}

.profile-details dd {
  max-width: 65%;
  overflow-wrap: anywhere;
  margin: 0;
  color: #292522;
  font-weight: 600;
  text-align: right;
}

.verification-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  border-top: 1px solid #F0ECE9;
  padding: 0.75rem 0.1rem 0.1rem;
}

.verification-row > div {
  display: grid;
  justify-items: start;
  gap: 0.35rem;
}

.verification-label {
  color: #69635F;
  font-size: 0.65rem;
}

.verification-badge {
  display: inline-flex;
  border-radius: 999px;
  background: #FFF1D1;
  color: #855B00;
  padding: 0.3rem 0.55rem;
  font-size: 0.62rem;
  font-weight: 700;
  text-transform: capitalize;
}

.verification-badge.approved {
  background: #DFF4E5;
  color: #237A3D;
}

.verification-badge.rejected {
  background: #FCE4E1;
  color: #A9362E;
}

.documents-button {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  gap: 0.45rem;
  border: 1px solid #F2C6AE;
  border-radius: 10px;
  background: #FFF7F2;
  color: #A33D08;
  padding: 0.45rem 0.65rem;
  font: inherit;
  font-size: 0.66rem;
  font-weight: 700;
  cursor: pointer;
}

.documents-button:hover,
.documents-button:focus-visible {
  border-color: #ED5000;
  outline: 2px solid #ED5000;
  outline-offset: 2px;
}

.documents-button span {
  display: grid;
  min-width: 20px;
  height: 20px;
  place-items: center;
  border-radius: 50%;
  background: #ED5000;
  color: #FFFFFF;
  font-size: 0.58rem;
}

.dialog-overlay {
  position: fixed;
  z-index: 1200;
  inset: 0;
  display: grid;
  place-items: center;
  overflow-y: auto;
  background: rgba(0, 0, 0, 0.48);
  padding: 1rem;
}

.profile-dialog {
  position: relative;
  display: grid;
  width: 100%;
  max-width: 400px;
  max-height: min(90vh, 680px);
  gap: 0.65rem;
  overflow-y: auto;
  border: 1px solid #F0E5DF;
  border-radius: 18px;
  background: #FFFFFF;
  padding: 1.2rem;
  box-shadow: 0 20px 60px rgba(35, 25, 20, 0.22);
}

.profile-dialog h2 {
  margin: 0 0 0.35rem;
  font-family: 'Poppins', sans-serif;
  font-size: 1rem;
}

.profile-dialog label {
  font-size: 0.7rem;
  font-weight: 600;
}

.profile-dialog input {
  width: 100%;
  min-height: 44px;
  border: 1px solid #D8D1CC;
  border-radius: 10px;
  background: #FFFFFF;
  padding: 0.55rem 0.7rem;
  font: inherit;
  font-size: 0.78rem;
}

.profile-dialog input:focus {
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
  color: #45413E;
  padding: 0.55rem 0.8rem;
  font: inherit;
  font-size: 0.7rem;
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
  font-size: 0.7rem;
  font-weight: 700;
  cursor: pointer;
}

.hero-edit-button:hover,
.hero-edit-button:focus-visible,
.edit-button:hover,
.edit-button:focus-visible {
  background: #D94F0A;
  outline: 2px solid #D94F0A;
  outline-offset: 2px;
}

.document-list {
  display: grid;
  gap: 0.4rem;
  margin: 0;
  padding-left: 1.1rem;
  color: #45413E;
  font-size: 0.74rem;
}

.empty-documents {
  margin: 0;
  color: #77736F;
  font-size: 0.72rem;
}

@media (max-width: 360px) {
  .driver-profile-page {
    padding-right: 0.7rem;
    padding-left: 0.7rem;
  }

  .driver-hero,
  .profile-card {
    padding-right: 0.85rem;
    padding-left: 0.85rem;
  }

  .plate-badge {
    font-size: 0.55rem;
  }

  .documents-button {
    gap: 0.3rem;
    padding-right: 0.5rem;
    padding-left: 0.5rem;
  }
}
</style>
