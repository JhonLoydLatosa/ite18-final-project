<script setup lang="ts">
import { formatBanRemaining } from '~/utils/cancellationPolicy'

const auth = useAuthStore()
const policy = useCancellationPolicy()
const now = ref(Date.now())
const current = computed(() => auth.user?.restrictionExpiresAt || auth.user?.bannedUntil || '')
const active = computed(() => !!current.value && Date.parse(current.value) > now.value)
const started = computed(() => auth.user?.restrictionStartedAt || '')
let timer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  void policy.refreshRestriction().catch(() => {})
  timer = setInterval(() => { now.value = Date.now() }, 1000)
})
onBeforeUnmount(() => { if (timer) clearInterval(timer) })
</script>

<template>
  <section v-if="active" class="restriction-notice" role="status">
    <strong>Your account has been temporarily restricted</strong>
    <p>Your account has been temporarily restricted because you cancelled three consecutive bookings within a two-hour period. Your booking privileges will be restored after 48 hours.</p>
    <p><b>Reason:</b> {{ auth.user?.restrictionReason || 'Three consecutive cancellations within two hours' }}</p>
    <p v-if="started"><b>Started:</b> {{ new Date(started).toLocaleString('en-PH') }}</p>
    <p><b>Expires:</b> {{ new Date(current).toLocaleString('en-PH') }}</p>
    <p><b>Time remaining:</b> {{ formatBanRemaining(current, now) }}</p>
  </section>
</template>

<style scoped>
.restriction-notice { margin: 0.75rem 0; border: 1px solid #efc9a8; border-radius: 12px; background: #fff5ec; padding: 0.9rem 1rem; color: #613214; font-size: 0.82rem; line-height: 1.5; }
.restriction-notice strong { color: #9e3f0c; }
.restriction-notice p { margin: 0.35rem 0 0; }
</style>
