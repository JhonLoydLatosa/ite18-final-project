<script setup lang="ts">
import type { DriverCurrentRide } from '~/types/driver'

type DriverNavSection = 'dashboard' | 'requests' | 'my-ride' | 'profile'

const props = defineProps<{
  active: DriverNavSection
}>()

const router = useRouter()
const authStore = useAuthStore()
const isOnline = useState<boolean>('sakay-driver-online', () => false)
const activeRide = useState<DriverCurrentRide | null>(
  'sakay-driver-current-ride',
  () => null
)

function navigateTo(section: DriverNavSection) {
  if (section === 'dashboard') {
    void router.push('/driver/dashboard')
    return
  }

  if (section === 'requests') {
    void router.push('/driver/requests')
    return
  }

  if (section === 'my-ride') {
    void router.push('/driver/my-rides')
    return
  }

  void router.push('/driver/profile')
}

function signOut() {
  isOnline.value = false
  activeRide.value = null
  authStore.logout()
  void router.push('/auth/login?role=driver')
}
</script>

<template>
  <aside class="driver-sidebar">
    <NuxtLink to="/driver/dashboard" class="sidebar-brand" aria-label="SAKAY driver dashboard">
      <img src="/images/sakay-logo.png" alt="SAKAY">
    </NuxtLink>
    <nav class="sidebar-links" aria-label="Driver dashboard navigation">
      <NuxtLink to="/driver/dashboard" class="sidebar-link" :class="{ active: props.active === 'dashboard' }">
        Dashboard
      </NuxtLink>
      <NuxtLink to="/driver/requests" class="sidebar-link" :class="{ active: props.active === 'requests' }">
        Ride Request
      </NuxtLink>
      <NuxtLink to="/driver/my-rides" class="sidebar-link" :class="{ active: props.active === 'my-ride' }">
        My Ride
      </NuxtLink>
      <NuxtLink to="/driver/profile" class="sidebar-link" :class="{ active: props.active === 'profile' }">
        Profile
      </NuxtLink>
    </nav>
    <div class="sidebar-footer">
      <button type="button" class="logout-link" aria-label="Logout" title="Logout" @click="signOut">
        <span class="logout-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M10 17l5-5-5-5m5 5H3" />
            <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
          </svg>
        </span>
        <span>Logout</span>
      </button>
    </div>
  </aside>

  <nav class="driver-nav" aria-label="Driver dashboard navigation">
    <button
      class="nav-link"
      :class="{ 'nav-current': props.active === 'dashboard' }"
      type="button"
      aria-label="Dashboard"
      title="Dashboard"
      @click="navigateTo('dashboard')"
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 20v-6h4v6M10 20V9h4v11m2 0V5h4v15" />
        <path d="m4 10 5-4 4 2 6-5" />
        <circle cx="19" cy="3" r="1" />
      </svg>
    </button>
    <button
      class="nav-link"
      :class="{ 'nav-current': props.active === 'requests' }"
      type="button"
      aria-label="Ride requests"
      title="Ride requests"
      @click="navigateTo('requests')"
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 17h14l-1.2-6a2 2 0 0 0-2-1.6H8.2a2 2 0 0 0-2 1.6L5 17Z" />
        <path d="M7 17v2m10-2v2M7 13h10M4 17h16" />
        <circle cx="8" cy="17" r="1" />
        <circle cx="16" cy="17" r="1" />
        <path d="M17 2h2.5a1.5 1.5 0 0 1 0 3H17m0-3v6m-2-4h5" />
      </svg>
    </button>
    <button
      class="nav-link"
      :class="{ 'nav-current': props.active === 'my-ride' }"
      type="button"
      aria-label="My Ride"
      title="My Ride"
      @click="navigateTo('my-ride')"
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="5" width="16" height="16" rx="2" />
        <path d="M8 3v4m8-4v4M4 10h16m-8 3v6m-3-3h6" />
      </svg>
    </button>
    <button
      class="nav-link"
      :class="{ 'nav-current': props.active === 'profile' }"
      type="button"
      aria-label="Profile"
      title="Profile"
      @click="navigateTo('profile')"
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </svg>
    </button>
  </nav>
</template>

<style scoped>
.driver-sidebar {
  display: none;
}

.sidebar-brand {
  display: block;
  margin: 0 0 1.15rem;
  padding: 0.2rem 0.3rem;
}

.sidebar-brand img {
  display: block;
  width: min(100%, 160px);
  height: auto;
  object-fit: contain;
  object-position: left center;
}

.sidebar-links {
  display: grid;
  gap: 0.3rem;
}

.sidebar-link {
  display: flex;
  min-height: 40px;
  align-items: center;
  border: 0;
  border-radius: 8px;
  background: transparent;
  padding: 0.55rem 0.75rem;
  color: #FFFFFF;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}

.sidebar-link.active {
  background: #F45100;
}

.logout-link {
  display: flex;
  width: 100%;
  min-height: 46px;
  align-items: center;
  justify-content: center;
  gap: 0.65rem;
  border: 1px solid transparent;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.06);
  padding: 0.35rem 0.55rem;
  color: #FFFFFF;
  font: inherit;
  font-size: 0.88rem;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.logout-link:hover {
  border-color: #F45100;
  background: #F45100;
}

.sidebar-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-top: auto;
  border-top: 1px solid rgba(255, 255, 255, 0.16);
  padding: 0.8rem 0.1rem 0.1rem;
}

.logout-icon {
  display: grid;
  width: 32px;
  height: 32px;
  flex: none;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.42);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
}

.logout-icon svg {
  width: 19px;
  height: 19px;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.logout-link:focus-visible {
  outline: 2px solid #FFFFFF;
  outline-offset: 2px;
}

.sidebar-link:focus-visible {
  outline: 2px solid #FFFFFF;
  outline-offset: 2px;
}

.driver-nav {
  position: fixed;
  z-index: 1000;
  left: 50%;
  bottom: max(0.8rem, env(safe-area-inset-bottom));
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  align-items: center;
  width: min(calc(100% - 3rem), 500px);
  height: 62px;
  gap: 0.15rem;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 999px;
  background: #F45100;
  padding: 0.45rem;
  box-shadow: 0 8px 24px rgba(176, 65, 0, 0.24);
  transform: translateX(-50%);
}

.nav-link {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 42px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  padding: 0;
  color: #FFFFFF;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.nav-link svg {
  width: 22px;
  height: 22px;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
}

.nav-link.nav-current {
  background: rgba(255, 255, 255, 0.2);
  color: #FFFFFF;
}

.nav-link:focus-visible {
  outline: 2px solid #FFFFFF;
  outline-offset: 2px;
}

@media (min-width: 680px) {
  :global(main:has(.driver-sidebar)) {
    --driver-sidebar-width: clamp(150px, 18vw, 220px);
    padding-left: calc(var(--driver-sidebar-width) + clamp(0.75rem, 1.25vw, 1rem)) !important;
    padding-right: clamp(1.25rem, 3vw, 3rem) !important;
    padding-bottom: 1.5rem !important;
  }

  :global(main:has(.driver-sidebar) > :not(.driver-sidebar):not(.driver-nav)) {
    margin-left: 0 !important;
    margin-right: auto !important;
  }

  :global(main:has(.driver-sidebar):has(.ride-map-shell)) {
    padding-left: var(--driver-sidebar-width) !important;
    padding-right: 0 !important;
  }

  :global(main:has(.driver-sidebar):has(.ride-map-shell) > :not(.driver-sidebar):not(.driver-nav):not(.ride-map-shell)) {
    width: auto !important;
    margin-left: clamp(0.75rem, 1.25vw, 1rem) !important;
    margin-right: clamp(0.75rem, 1.25vw, 1rem) !important;
  }

  .driver-sidebar {
    position: fixed;
    z-index: 1200;
    inset: 0 auto 0 0;
    display: flex;
    width: var(--driver-sidebar-width);
    flex-direction: column;
    background: #333333;
    padding: 1.1rem 0.85rem;
  }

  .driver-nav {
    display: none;
  }
}

</style>
