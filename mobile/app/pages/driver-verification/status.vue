<script setup lang="ts">
const route = useRoute()

const status = computed<'pending' | 'approved' | 'rejected'>(() => {
  const q = route.query.status
  if (q === 'approved' || q === 'rejected') return q
  return 'pending'
})
</script>

<template>
  <main class="verification-page">
    <header class="brand-header">
      <img
        src="/images/sakay-logo.png"
        alt="SAKAY Motorcycle Ride App Logo"
        class="sakay-logo"
        @error="($event.target as HTMLImageElement).style.display = 'none'"
      />
    </header>

    <section class="content-section">
      <VerificationStatus :status="status" />
    </section>
  </main>
</template>

<style scoped>
.verification-page {
  min-height: 100vh;
  width: 100%;
  background: linear-gradient(180deg, #120D0B 0%, #2A1608 45%, #9A4212 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 3rem 1.25rem 2rem;
}

.brand-header {
  width: 100%;
  display: flex;
  justify-content: center;
  margin-bottom: 2.5rem;
}

.sakay-logo {
  width: 100%;
  max-width: 240px;
  height: auto;
  object-fit: contain;
}

.content-section {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>