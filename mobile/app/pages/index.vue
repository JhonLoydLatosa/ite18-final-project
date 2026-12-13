<script setup lang="ts">
useHead({
  title: 'SAKAY'
})
</script>

<template>
  <main class="landing-container">
    <div class="logo-wrapper">
      <img
        src="/images/sakay-logo.png"
        alt="SAKAY Motorcycle Ride App Logo"
        class="sakay-logo"
        @error="($event.target as HTMLImageElement).style.display = 'none'"
      />
    </div>

    <div class="action-wrapper">
      <NuxtLink to="/auth/role-selection" class="btn-login">
        Login
      </NuxtLink>
    </div>
  </main>
</template>

<style scoped>
.landing-container {
  min-height: 100vh;
  width: 100%;
  background: linear-gradient(180deg, #120D0B 0%, #2A1608 45%, #9A4212 100%);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  padding: 2rem 1.5rem clamp(6.5rem, 12vh, 8rem);
}

.logo-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.sakay-logo {
  width: 100%;
  max-width: 366px;
  height: auto;
  object-fit: contain;
}



.action-wrapper {
  width: 100%;
  display: flex;
  justify-content: center;
}

.btn-login {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 180px;
  padding: 0.75rem 2.5rem;
  border: 1.5px solid rgba(255, 255, 255, 0.75);
  border-radius: 12px;
  background-color: rgba(0, 0, 0, 0.15);
  color: #FFFFFF;
  font-family: 'Inter', sans-serif;
  font-size: 1rem;
  font-weight: 600;
  text-decoration: none;
}
</style>