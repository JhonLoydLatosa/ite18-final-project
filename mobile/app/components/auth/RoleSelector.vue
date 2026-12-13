<script setup lang="ts">
const emit = defineEmits<{
  selectRole: [role: 'passenger' | 'driver']
}>()
</script>

<template>
  <div class="role-card-wrapper">
    <div class="role-grid">
      <div class="role-card">
        <div class="role-icon" aria-hidden="true">
          <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3">
            <circle cx="32" cy="20" r="10" />
            <path d="M14 52c0-9.941 8.059-18 18-18s18 8.059 18 18H14z" />
          </svg>
        </div>

        <h2 class="role-title">Passenger</h2>
        <p class="role-subtitle">Book a ride</p>

        <button
          type="button"
          class="btn-proceed"
          @click="emit('selectRole', 'passenger')"
        >
          Proceed as<br />Passenger
        </button>
      </div>

      <div class="role-card">
        <div class="role-icon" aria-hidden="true">
          <svg viewBox="0 0 64 64" fill="currentColor">
            <path d="M20 14h24l2 6H18l2-6zm-2 8h28v3c0 7.732-6.268 14-14 14s-14-6.268-14-14v-3zm6 3a8 8 0 0016 0H24zm-9 19c4-3 10-5 17-5s13 2 17 5l-3 10H18l-3-10zm17 1a5 5 0 100 10 5 5 0 000-10z" />
          </svg>
        </div>

        <h2 class="role-title">Driver</h2>
        <p class="role-subtitle">Accept ride</p>

        <button
          type="button"
          class="btn-proceed"
          @click="emit('selectRole', 'driver')"
        >
          Proceed as<br />Driver
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.role-card-wrapper {
  width: 100%;
  max-width: 420px;
  padding: 2rem 1.25rem;
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(8px);
}

.role-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
}

.role-card {
  background-color: #ED5000;
  border-radius: 16px;
  padding: 1.5rem 0.75rem 1.25rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  color: #FFFFFF;
}

.role-icon {
  width: 56px;
  height: 56px;
  margin-bottom: 0.75rem;
  color: #FFFFFF;
}

.role-icon svg {
  width: 100%;
  height: 100%;
}

.role-title {
  font-family: 'Poppins', sans-serif;
  font-size: 1.15rem;
  font-weight: 700;
  line-height: 1.2;
}

.role-subtitle {
  font-family: 'Inter', sans-serif;
  font-size: 0.8rem;
  opacity: 0.92;
  margin-top: 0.25rem;
  margin-bottom: 1.15rem;
}

.btn-proceed {
  width: 100%;
  max-width: 128px;
  padding: 0.55rem 0.75rem;
  background-color: #FFFFFF;
  color: #ED5000;
  border: none;
  border-radius: 10px;
  font-family: 'Inter', sans-serif;
  font-size: 0.8rem;
  font-weight: 600;
  line-height: 1.25;
  cursor: pointer;
  transition: transform 0.15s ease, background-color 0.15s ease;
}

.btn-proceed:hover,
.btn-proceed:focus-visible {
  background-color: #FFF4EE;
  transform: translateY(-1px);
  outline: 2px solid #FFFFFF;
  outline-offset: 2px;
}
</style>