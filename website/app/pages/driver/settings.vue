<script setup lang="ts">
useHead({ title: 'Settings and Privacy | SAKAY' })

const authStore = useAuthStore()
const router = useRouter()
const isOnline = useState<boolean>('sakay-driver-online', () => false)
const activeRide = useState<import('~/types/driver').DriverCurrentRide | null>(
  'sakay-driver-current-ride',
  () => null
)
const openSetting = ref('')

const settingCopy: Record<string, string> = {
  'Security & Permissions': 'Location access is requested when a ride needs your pickup location.',
  Display: 'Display preferences are currently unavailable.',
  Language: 'English is the language currently used in SAKAY.',
  Accessibility: 'Accessibility preferences are currently unavailable.',
  Notifications: 'Notification preferences are currently unavailable.',
  'Help Center': 'For help, return to your account or review your rides.',
  'Privacy Center': 'Account details are held in this app session. Ride data is saved in this browser session.',
  'Terms and Policies': 'Terms and policies are currently unavailable.'
}

function signOut() {
  isOnline.value = false
  activeRide.value = null
  authStore.logout()
  void router.push('/auth/login?role=driver')
}

function switchAccount() {
  void router.push('/auth/role-selection')
}
</script>

<template>
  <main class="settings-page">
    <section class="settings-content">
      <header class="settings-heading">
        <NuxtLink to="/driver/profile" class="back-button" aria-label="Back to Profile">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
        </NuxtLink>
        <h1>Settings and Privacy</h1>
      </header>
      <p class="settings-intro">Manage your account, rides, safety, and support preferences.</p>

      <section class="settings-group" aria-labelledby="account-group">
        <h2 id="account-group">Account</h2>
        <div class="settings-list">
          <NuxtLink to="/driver/profile" class="settings-row">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3" /><path d="M5 20c.5-4 3-6 7-6s6.5 2 7 6" /></svg>
            <span>Account</span><span class="chevron" aria-hidden="true">›</span>
          </NuxtLink>
          <button type="button" class="settings-row" @click="openSetting = 'Security & Permissions'">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" /><path d="m9 12 2 2 4-4" /></svg>
            <span>Security &amp; Permissions</span><span class="chevron" aria-hidden="true">›</span>
          </button>
        </div>
      </section>

      <section class="settings-group" aria-labelledby="display-group">
        <h2 id="display-group">Display</h2>
        <div class="settings-list">
          <button type="button" class="settings-row" @click="openSetting = 'Display'">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 15A8 8 0 0 1 9 5a8 8 0 1 0 10 10Z" /></svg>
            <span>Display</span><span class="chevron" aria-hidden="true">›</span>
          </button>
          <button type="button" class="settings-row" @click="openSetting = 'Language'">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h10M9 3v2c0 5-2 8-5 10m2-6c1 2 3 4 6 5M14 20l4-10 4 10m-6-3h4" /></svg>
            <span>Language</span><span class="chevron" aria-hidden="true">›</span>
          </button>
          <button type="button" class="settings-row" @click="openSetting = 'Accessibility'">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v6m0-10h.01" /></svg>
            <span>Accessibility</span><span class="chevron" aria-hidden="true">›</span>
          </button>
          <button type="button" class="settings-row" @click="openSetting = 'Notifications'">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" /></svg>
            <span>Notifications</span><span class="chevron" aria-hidden="true">›</span>
          </button>
        </div>
      </section>

      <section class="settings-group" aria-labelledby="support-group">
        <h2 id="support-group">Support &amp; About</h2>
        <div class="settings-list">
          <button type="button" class="settings-row" @click="openSetting = 'Help Center'">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13v-2a8 8 0 0 1 16 0v2m-16-1H3v6h4v-6zm13 0h4v6h-4zm0 7c-1 2-3 2-5 2" /></svg>
            <span>Help Center</span><span class="chevron" aria-hidden="true">›</span>
          </button>
          <button type="button" class="settings-row" @click="openSetting = 'Privacy Center'">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" /></svg>
            <span>Privacy Center</span><span class="chevron" aria-hidden="true">›</span>
          </button>
          <button type="button" class="settings-row" @click="openSetting = 'Terms and Policies'">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v6m0-10h.01" /></svg>
            <span>Terms and Policies</span><span class="chevron" aria-hidden="true">›</span>
          </button>
        </div>
      </section>

      <section class="settings-group" aria-labelledby="login-group">
        <h2 id="login-group">Login</h2>
        <div class="settings-list">
          <button type="button" class="settings-row" @click="switchAccount">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="8" r="3" /><path d="M4 20c.5-4 2.5-6 6-6 2 0 3.5.7 4.5 2M17 8h4m-2-2 2 2-2 2" /></svg>
            <span>Switch</span><span class="switch-indicator" aria-hidden="true"></span>
          </button>
          <button type="button" class="settings-row" @click="signOut">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H5v16h5m5-4 4-4-4-4m4 4H9" /></svg>
            <span>Logout</span><span class="chevron" aria-hidden="true">›</span>
          </button>
        </div>
      </section>

      <p class="version-label">v1.0.1 (20002026)</p>

      <div v-if="openSetting" class="setting-overlay" @click.self="openSetting = ''">
        <section class="setting-dialog" role="dialog" aria-modal="true" :aria-labelledby="`setting-${openSetting}`">
          <h2 :id="`setting-${openSetting}`">{{ openSetting }}</h2>
          <p>{{ settingCopy[openSetting] }}</p>
          <button type="button" @click="openSetting = ''">Done</button>
        </section>
      </div>
    </section>

    <DriverBottomNav active="profile" />
  </main>
</template>

<style scoped>
.settings-page {
  min-height: 100vh;
  padding: 1.1rem 1rem 6.5rem;
  background: #F5F2EF;
  color: #171717;
}

.settings-content {
  width: 100%;
  margin: 0;
}

.settings-heading {
  display: flex;
  min-height: 42px;
  align-items: center;
  gap: 0.65rem;
}

.settings-heading h1 {
  font-family: 'Poppins', sans-serif;
  font-size: 1.05rem;
  font-weight: 700;
}

.settings-intro {
  margin: 0.15rem 0 1.2rem 2.75rem;
  color: #6C6966;
  font-size: 0.7rem;
  line-height: 1.45;
}

.back-button {
  display: grid;
  width: 36px;
  height: 36px;
  flex: none;
  place-items: center;
  border: 1px solid #E8E1DB;
  border-radius: 12px;
  background: #FFFFFF;
  color: #171717;
  text-decoration: none;
  transition: background-color 150ms ease, transform 150ms ease;
}

.back-button svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.settings-group {
  margin-top: 1rem;
}

.settings-group h2 {
  margin: 0 0 0.45rem 0.45rem;
  color: #5D5854;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.025em;
}

.settings-list {
  overflow: hidden;
  border: 1px solid #EAE5E0;
  border-radius: 14px;
  background: #FFFFFF;
  box-shadow: 0 3px 12px rgba(48, 34, 24, 0.045);
}

.settings-row {
  display: flex;
  width: 100%;
  min-height: 48px;
  align-items: center;
  gap: 0.75rem;
  border: 0;
  border-bottom: 1px solid #F0EEEC;
  background: #FFFFFF;
  color: #171717;
  padding: 0 0.8rem;
  font: inherit;
  font-size: 0.72rem;
  font-weight: 600;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 150ms ease;
}

.settings-row:last-child {
  border-bottom: 0;
}

.settings-row:hover,
.back-button:hover {
  background: #FFF8F3;
}

.settings-row:focus-visible,
.back-button:focus-visible {
  outline: 2px solid #E45A1B;
  outline-offset: -2px;
}

.settings-row svg {
  box-sizing: content-box;
  width: 16px;
  height: 16px;
  flex: none;
  border-radius: 9px;
  background: #FFF2E9;
  color: #E45A1B;
  fill: currentColor;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  padding: 5px;
}

.settings-row svg path,
.settings-row svg rect,
.settings-row svg circle {
  vector-effect: non-scaling-stroke;
}

.settings-row span:nth-child(2) {
  flex: 1;
}

.chevron {
  color: #9A8D83;
  font-size: 1.25rem;
  font-weight: 400;
}

.switch-indicator {
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: #E7D7CA;
}

.version-label {
  margin-top: 2rem;
  color: #77716C;
  font-size: 0.6rem;
  text-align: center;
}

.setting-overlay {
  position: fixed;
  z-index: 1200;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.42);
  backdrop-filter: blur(3px);
  padding: 1rem;
}

.setting-dialog {
  display: grid;
  width: 100%;
  max-width: 340px;
  gap: 0.75rem;
  border: 1px solid #EAE5E0;
  border-radius: 16px;
  background: #FFFFFF;
  padding: 1.25rem;
  box-shadow: 0 16px 42px rgba(30, 20, 14, 0.2);
}

.setting-dialog h2 {
  font-family: 'Poppins', sans-serif;
  font-size: 0.92rem;
}

.setting-dialog p {
  color: #555B55;
  font-size: 0.72rem;
  line-height: 1.45;
}

.setting-dialog button {
  min-height: 42px;
  justify-self: end;
  border: 0;
  border-radius: 9px;
  background: #F47B38;
  color: #FFFFFF;
  padding: 0.5rem 1rem;
  font: inherit;
  font-size: 0.7rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 150ms ease;
}

.setting-dialog button:hover {
  background: #E45A1B;
}

.settings-group[aria-labelledby="login-group"] .settings-row:last-child {
  color: #A63C25;
}

.settings-group[aria-labelledby="login-group"] .settings-row:last-child svg {
  background: #FDEEE9;
  color: #B44229;
}
</style>
