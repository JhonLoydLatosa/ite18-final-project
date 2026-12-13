<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    status?: 'pending' | 'approved' | 'rejected'
  }>(),
  {
    status: 'pending'
  }
)
</script>

<template>
  <section class="pending-card" aria-live="polite">
    <div class="icon-circle" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
        <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
        <path d="M3 6l9 7 9-7" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </div>

    <h1 class="pending-title">
      {{ props.status === 'pending' ? 'Verification Pending' : `Verification ${props.status}` }}
    </h1>

    <p class="pending-lead">
      Your driver application has been submitted successfully!
    </p>

    <p class="pending-body">
      Please check your email for updates on your verification status. Once your account is verified, you can sign in to Sakay and start accepting rides.
    </p>

    <NuxtLink
      v-if="props.status === 'approved'"
      to="/driver/dashboard"
      class="btn-back-login"
    >
      Go to Driver Dashboard
    </NuxtLink>
    <NuxtLink v-else to="/auth/login?role=driver" class="btn-back-login">
      {{ props.status === 'pending' ? 'Back to Login' : 'Return to Login' }}
    </NuxtLink>
  </section>
</template>

<style scoped>
.pending-card {
  width: 100%;
  max-width: 360px;
  padding: 1.7rem 1.25rem 1.55rem;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(8px);
  color: #FFFFFF;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.icon-circle {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background-color: #FFFFFF;
  color: #ED5000;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1.25rem;
}

.icon-circle svg {
  width: 34px;
  height: 34px;
}

.pending-title {
  font-family: 'Poppins', sans-serif;
  font-size: 1.25rem;
  font-weight: 700;
  line-height: 1.25;
  margin-bottom: 0.5rem;
}

.pending-lead {
  font-family: 'Inter', sans-serif;
  font-size: 0.85rem;
  line-height: 1.45;
  color: rgba(255, 255, 255, 0.9);
  margin-bottom: 0.8rem;
  max-width: 260px;
}

.pending-body {
  font-family: 'Inter', sans-serif;
  font-size: 0.85rem;
  font-weight: 400;
  line-height: 1.5;
  color: #FFFFFF;
  margin-bottom: 1.4rem;
  max-width: 280px;
}

.btn-back-login {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: 210px;
  padding: 0.7rem 1.25rem;
  border-radius: 9px;
  background-color: #ED5000;
  color: #FFFFFF;
  font-family: 'Poppins', sans-serif;
  font-size: 0.82rem;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 0.2s ease;
}

.btn-back-login:hover,
.btn-back-login:focus-visible {
  background-color: #D44700;
  outline: 2px solid #FFFFFF;
  outline-offset: 2px;
}
</style>