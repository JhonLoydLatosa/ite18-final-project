<script setup lang="ts">
const rideStore = usePassengerRideStore()

withDefaults(defineProps<{
  active?: 'home' | 'fares' | 'location' | 'rides' | 'history' | 'profile'
}>(), {
  active: undefined
})

onMounted(() => {
  rideStore.hydrate()
})
</script>

<template>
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
      to="/passenger/location"
      class="nav-item"
      :class="{ active: active === 'location' }"
      aria-label="Current location"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1116 0z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
    </NuxtLink>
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
.bottom-nav {
  position: fixed;
  z-index: 1100;
  left: 50%;
  bottom: max(0.8rem, env(safe-area-inset-bottom));
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  align-items: center;
  width: calc(100% - 3rem);
  max-width: 500px;
  height: 62px;
  transform: translateX(-50%);
  gap: 0.15rem;
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: 999px;
  background: var(--sakay-brand);
  padding: 0.45rem;
  box-shadow: 0 8px 24px rgba(176, 65, 0, 0.22);
}

.nav-item {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 42px;
  border-radius: 999px;
  border: 0;
  background: transparent;
  color: #FFFFFF;
  text-decoration: none;
  transition: background-color 150ms ease, transform 150ms ease;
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
  color: #FFFFFF;
}

.nav-item.active {
  background: rgba(255, 255, 255, 0.2);
}

.nav-item:active {
  transform: scale(0.96);
}

.nav-item:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}
</style>
