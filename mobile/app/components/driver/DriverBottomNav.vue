<script setup lang="ts">
type DriverNavSection = 'dashboard' | 'requests' | 'my-ride' | 'profile'

const props = defineProps<{
  active: DriverNavSection
}>()

const router = useRouter()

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
</script>

<template>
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
  background: var(--sakay-brand);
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

.nav-link:hover {
  background: rgba(255, 255, 255, 0.12);
}

.nav-link.nav-current:hover {
  background: rgba(255, 255, 255, 0.24);
}

.nav-link:active {
  transform: scale(0.96);
}

.nav-link:focus-visible {
  outline: 2px solid #FFFFFF;
  outline-offset: 2px;
}
</style>
