<script setup lang="ts">
const rideStore = usePassengerRideStore()

withDefaults(defineProps<{
  active?: 'home' | 'fares' | 'rides' | 'history' | 'profile'
}>(), {
  active: undefined
})

const canAccessMyRides = computed(() => (
  rideStore.hasActiveRide || rideStore.ride?.status === 'completed'
))
const authStore = useAuthStore()
const router = useRouter()

onMounted(() => {
  rideStore.hydrate()
})

function signOut() {
  authStore.logout()
  void router.push('/auth/login')
}
</script>

<template>
  <aside class="passenger-sidebar">
    <NuxtLink to="/passenger" class="sidebar-brand" aria-label="SAKAY Passenger home">
      <img src="/images/sakay-logo.png" alt="SAKAY">
    </NuxtLink>
    <nav class="sidebar-links" aria-label="Passenger navigation">
      <NuxtLink to="/passenger" class="sidebar-link" :class="{ active: active === 'home' }">
        Home
      </NuxtLink>
      <NuxtLink to="/passenger/fares" class="sidebar-link" :class="{ active: active === 'fares' }">
        Fare Rates
      </NuxtLink>
      <NuxtLink
        v-if="canAccessMyRides"
        to="/passenger/ride"
        class="sidebar-link"
        :class="{ active: active === 'rides' }"
      >
        My Rides
      </NuxtLink>
      <span
        v-else
        class="sidebar-link disabled"
        aria-disabled="true"
        title="Book a ride to enable My Rides"
      >
        My Rides
      </span>
      <NuxtLink to="/passenger/history" class="sidebar-link" :class="{ active: active === 'history' }">
        History
      </NuxtLink>
      <NuxtLink to="/passenger/profile" class="sidebar-link" :class="{ active: active === 'profile' }">
        Profile
      </NuxtLink>
    </nav>
    <div class="sidebar-footer">
      <button type="button" class="logout-link" aria-label="Logout" title="Logout" @click="signOut">
        <span class="logout-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M10 17l5-5-5-5m5 5H3" />
            <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
          </svg>
        </span>
        <span>Logout</span>
      </button>
    </div>
  </aside>

  <nav class="bottom-nav" aria-label="Passenger navigation">
    <NuxtLink to="/passenger" class="nav-item" :class="{ active: active === 'home' }" aria-label="Home">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z" />
      </svg>
    </NuxtLink>
    <NuxtLink to="/passenger/fares" class="nav-item" :class="{ active: active === 'fares' }" aria-label="Fare rates">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 16l2-6h10l2 6M7 16h10M7 16v3m10-3v3M8 10l1-3h6l1 3" />
        <circle cx="8" cy="17" r="1" />
        <circle cx="16" cy="17" r="1" />
        <path d="M19 3v7m-2-5h3a1.5 1.5 0 010 3h-3" />
      </svg>
    </NuxtLink>
    <NuxtLink
      v-if="canAccessMyRides"
      to="/passenger/ride"
      class="nav-item"
      :class="{ active: active === 'rides' }"
      aria-label="My Rides"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 21s7-6.1 7-12a7 7 0 10-14 0c0 5.9 7 12 7 12z" />
        <circle cx="12" cy="9" r="2.5" />
      </svg>
    </NuxtLink>
    <button
      v-else
      type="button"
      class="nav-item"
      disabled
      aria-label="My Rides unavailable until you have an active booking"
      title="Book a ride to enable My Rides"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="3" width="16" height="18" rx="3" />
        <path d="M8 8h8M8 12h5M16 15v4m-2-2h4" />
      </svg>
    </button>
    <NuxtLink to="/passenger/history" class="nav-item" :class="{ active: active === 'history' }" aria-label="History">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="3" width="16" height="18" rx="3" />
        <path d="M8 8h8M8 12h5M16 15v4m-2-2h4" />
      </svg>
    </NuxtLink>
    <NuxtLink to="/passenger/profile" class="nav-item" :class="{ active: active === 'profile' }" aria-label="Profile">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="7" r="4" />
        <path d="M4 21c1-5 4-7 8-7s7 2 8 7" />
      </svg>
    </NuxtLink>
  </nav>
</template>

<style scoped>
.passenger-sidebar {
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
  background: #ED5000;
}

.sidebar-link.disabled {
  opacity: 0.72;
  cursor: not-allowed;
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
  border-color: #ED5000;
  background: #ED5000;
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
  fill: none;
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

.bottom-nav {
  position: fixed;
  z-index: 1100;
  left: 50%;
  bottom: 16px;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  align-items: center;
  width: calc(100% - 3rem);
  max-width: 500px;
  height: 62px;
  transform: translateX(-50%);
  border-radius: 32px;
  background: #ED5000;
  box-shadow: 0 8px 24px rgba(80, 35, 10, 0.18);
}

.nav-item {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 44px;
  border: 0;
  background: transparent;
  color: #FFFFFF;
  text-decoration: none;
}

.nav-item svg {
  width: 26px;
  height: 26px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.nav-item.active svg {
  border-radius: 50%;
  background: #FFFFFF;
  color: #ED5000;
  padding: 3px;
}

.nav-item:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

@media (min-width: 680px) {
  :global(main:has(.passenger-sidebar)) {
    --passenger-sidebar-width: clamp(150px, 18vw, 220px);
    padding-left: calc(var(--passenger-sidebar-width) + clamp(0.75rem, 1.25vw, 1rem)) !important;
    padding-bottom: 1.5rem !important;
  }

  :global(main:has(.passenger-sidebar) > :not(.passenger-sidebar):not(.bottom-nav)) {
    margin-left: 0 !important;
    margin-right: auto !important;
  }

  :global(main:has(.passenger-sidebar).fare-page),
  :global(main:has(.passenger-sidebar):has(.route-map-shell)) {
    padding-left: var(--passenger-sidebar-width) !important;
    padding-right: 0 !important;
  }

  .passenger-sidebar {
    position: fixed;
    z-index: 1200;
    inset: 0 auto 0 0;
    display: flex;
    width: var(--passenger-sidebar-width);
    flex-direction: column;
    background: #333333;
    padding: 1.1rem 0.85rem;
  }

  .bottom-nav {
    display: none;
  }
}
</style>
