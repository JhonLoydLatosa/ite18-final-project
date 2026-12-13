<script setup lang="ts">
useHead({
  title: 'SAKAY | Travel Easy. Ride Comfortably.'
})

const steps = [
  {
    number: '01',
    title: 'Create an Account',
    description: 'Sign up as a passenger to start booking motorcycle rides.',
    icon: 'account'
  },
  {
    number: '02',
    title: 'Choose Your Destination',
    description: 'Enter your pickup location and destination, then check the fare.',
    icon: 'pin'
  },
  {
    number: '03',
    title: 'Find a Driver',
    description: 'Submit your booking and wait for an available driver to accept.',
    icon: 'helmet'
  },
  {
    number: '04',
    title: 'Enjoy Your Ride',
    description: 'Track your ride status and arrive at your destination.',
    icon: 'flag'
  }
]

const features = [
  {
    title: 'Easy Booking',
    description: 'Book a motorcycle ride with your pickup location and destination.',
    illustration: 'booking'
  },
  {
    title: 'Fare Information',
    description: 'View available fare rates and popular destinations.',
    illustration: 'fare'
  },
  {
    title: 'Driver Matching',
    description: 'Connect passengers with available drivers who accept their requests.',
    illustration: 'matching'
  },
  {
    title: 'Ride History',
    description: 'Review previous rides and their booking details.',
    illustration: 'history'
  }
]

const activeSection = ref('home')
const sectionIds = ['home', 'how-it-works', 'features', 'contacts']
const showBackToTop = ref(false)
let activeSectionFrame = 0

function updateActiveSection() {
  cancelAnimationFrame(activeSectionFrame)
  activeSectionFrame = requestAnimationFrame(() => {
    showBackToTop.value = window.scrollY > window.innerHeight * 0.5
    const reachedPageEnd = window.innerHeight + window.scrollY
      >= document.documentElement.scrollHeight - 2
    if (reachedPageEnd) {
      activeSection.value = 'contacts'
      return
    }

    const activeLine = window.innerHeight * 0.4
    for (const sectionId of sectionIds) {
      const section = document.getElementById(sectionId)
      if (section && section.getBoundingClientRect().top <= activeLine) {
        activeSection.value = sectionId
      }
    }
  })
}

function navigateToSection(sectionId: string, event: MouseEvent) {
  event.preventDefault()
  const section = document.getElementById(sectionId)
  if (!section) return

  activeSection.value = sectionId
  section.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    block: 'start'
  })
}

onMounted(() => {
  updateActiveSection()
  window.addEventListener('scroll', updateActiveSection, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateActiveSection)
  cancelAnimationFrame(activeSectionFrame)
})
</script>

<template>
  <main class="landing-page">
    <section id="home" class="hero">
      <header class="site-header">
        <a class="brand" href="#home" aria-label="SAKAY home">
          <img src="/images/sakay-logo.png" alt="SAKAY" class="brand-logo">
        </a>

        <nav class="main-nav" aria-label="Main navigation">
          <a href="#home" :class="{ active: activeSection === 'home' }" :aria-current="activeSection === 'home' ? 'location' : undefined" @click="navigateToSection('home', $event)">Home</a>
          <a href="#how-it-works" :class="{ active: activeSection === 'how-it-works' }" :aria-current="activeSection === 'how-it-works' ? 'location' : undefined" @click="navigateToSection('how-it-works', $event)">How it works</a>
          <a href="#features" :class="{ active: activeSection === 'features' }" :aria-current="activeSection === 'features' ? 'location' : undefined" @click="navigateToSection('features', $event)">Features</a>
          <a href="#contacts" :class="{ active: activeSection === 'contacts' }" :aria-current="activeSection === 'contacts' ? 'location' : undefined" @click="navigateToSection('contacts', $event)">Contacts</a>
        </nav>

        <div class="header-actions">
          <NuxtLink to="/auth/role-selection" class="button button-primary button-small">
            Get Started
          </NuxtLink>
          <NuxtLink to="/auth/role-selection" class="button button-outline button-small">
            Login
          </NuxtLink>
        </div>
      </header>

      <div class="hero-content">
        <h1>Travel Easy.<br>Ride Comfortably.</h1>
        <p>
          Enjoy a convenient and comfortable motorcycle ride with Sakay.
          Book your ride with ease, reach your destination, and make every
          journey simple and hassle-free.
        </p>
        <div class="hero-actions">
          <NuxtLink to="/auth/role-selection" class="button button-primary">
            Get Started
          </NuxtLink>
          <NuxtLink to="/auth/role-selection" class="button button-outline">
            Login
          </NuxtLink>
        </div>
      </div>
    </section>

    <section id="how-it-works" class="how-section">
      <div class="section-inner">
        <h2>How it Works</h2>
        <ol class="steps-list">
          <li v-for="step in steps" :key="step.number" class="step-card">
            <span class="step-icon" :class="`icon-${step.icon}`" aria-hidden="true">
              <svg v-if="step.icon === 'account'" viewBox="0 0 32 32" fill="none">
                <circle cx="13" cy="10" r="5" />
                <path d="M3.5 27c0-5.3 4.2-9.5 9.5-9.5s9.5 4.2 9.5 9.5H3.5Z" />
                <path d="M25 7v8m-4-4h8" />
              </svg>
              <svg v-else-if="step.icon === 'pin'" viewBox="0 0 32 32" fill="none">
                <path d="M16 29s10-10.4 10-17a10 10 0 1 0-20 0c0 6.6 10 17 10 17Z" />
                <circle cx="16" cy="12" r="3.5" />
              </svg>
              <svg v-else-if="step.icon === 'helmet'" viewBox="0 0 32 32" fill="none">
                <path d="M4 17a12 12 0 0 1 23.7-2.8L29 21H18l-3.5-3.5H4Z" />
                <path d="M4 17v4h5m8-4 4 4m-5-8h8" />
              </svg>
              <svg v-else viewBox="0 0 32 32" fill="none">
                <path d="M7 29V4m1 1h17l-3 6 3 6H8" />
              </svg>
            </span>
            <span class="step-copy">
              <span class="step-title">{{ step.number }} — {{ step.title }}</span>
              <span class="step-description">{{ step.description }}</span>
            </span>
          </li>
        </ol>
      </div>
    </section>

    <section id="features" class="features-section">
      <div class="section-inner">
        <h2>Features</h2>
        <div class="features-grid">
          <article v-for="feature in features" :key="feature.title" class="feature-card">
            <div class="feature-art" :class="`art-${feature.illustration}`" aria-hidden="true">
              <template v-if="feature.illustration === 'booking'">
                <div class="map-lines"></div>
                <div class="phone">
                  <span class="phone-speaker"></span>
                  <span class="map-pin"></span>
                  <span class="map-route"></span>
                  <span class="map-dot"></span>
                </div>
              </template>
              <template v-else-if="feature.illustration === 'fare'">
                <div class="fare-ticket">
                  <span class="ticket-heading"></span>
                  <span></span><span></span><span></span>
                  <b>₱ 45</b>
                </div>
                <span class="fare-circle">₱</span>
              </template>
              <template v-else-if="feature.illustration === 'matching'">
                <div class="city-block city-one"></div>
                <div class="city-block city-two"></div>
                <div class="match-pin"></div>
                <div class="rider">
                  <span class="rider-head"></span>
                  <span class="rider-body"></span>
                  <span class="rider-wheel wheel-one"></span>
                  <span class="rider-wheel wheel-two"></span>
                </div>
              </template>
              <template v-else>
                <div class="history-list">
                  <span v-for="item in 3" :key="item">
                    <i></i><b></b><small></small>
                  </span>
                </div>
              </template>
            </div>
            <h3>{{ feature.title }}</h3>
            <p>{{ feature.description }}</p>
          </article>
        </div>
      </div>
    </section>

    <footer id="contacts" class="site-footer">
      <div class="footer-columns">
        <div>
          <h2>Get in Touch</h2>
          <p>Have questions? We’d love to hear from you.</p>
          <a href="mailto:support@sakay.app">Email Us</a>
          <a href="mailto:support@sakay.app">Contact Support</a>
        </div>
        <div>
          <h2>Legal</h2>
          <p>Learn about our policies and terms.</p>
          <a href="#contacts">Privacy Policy</a>
          <a href="#contacts">Terms &amp; Conditions</a>
        </div>
      </div>
      <div class="copyright">© 2026 Sakay. All rights reserved.</div>
    </footer>

    <a
      v-if="showBackToTop"
      href="#home"
      class="back-to-top"
      aria-label="Back to top"
      title="Back to top"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m6 14 6-6 6 6M12 8v12" />
      </svg>
    </a>
  </main>
</template>

<style scoped>
:global(html) {
  scroll-behavior: smooth;
  scroll-padding-top: 6rem;
}

.landing-page {
  min-height: 100vh;
  background: #fff;
  color: #141414;
}

.hero {
  box-sizing: border-box;
  display: flex;
  min-height: 100vh;
  min-height: 100svh;
  flex-direction: column;
  padding: 6rem max(5.5%, calc((100% - 1320px) / 2)) 4.5rem;
  color: #fff;
  background: linear-gradient(165deg, #120d0b 0%, #211108 54%, #a8430e 100%);
}

.site-header {
  position: fixed;
  z-index: 1000;
  inset: 0 0 auto;
  box-sizing: border-box;
  min-height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  padding: 0.65rem max(5.5%, calc((100% - 1320px) / 2));
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(18, 13, 11, 0.94);
  backdrop-filter: blur(14px);
}

.brand {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
}

.brand-logo {
  display: block;
  width: 150px;
  height: 52px;
  object-fit: contain;
  object-position: left center;
}

.main-nav,
.header-actions {
  display: flex;
  align-items: center;
}

.main-nav {
  gap: clamp(1.25rem, 2.8vw, 2.5rem);
}

.main-nav a,
.header-actions a {
  color: inherit;
  font-size: 1.05rem;
  text-decoration: none;
}

.main-nav a {
  opacity: 0.88;
  transition: color 0.15s ease, opacity 0.15s ease;
}

.main-nav a.active {
  color: #ff8750;
  opacity: 1;
  font-weight: 700;
}

.main-nav a:hover,
.main-nav a:focus-visible {
  opacity: 1;
}

.header-actions {
  gap: 0.75rem;
}

.button {
  min-width: 160px;
  min-height: 56px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.85rem 1.7rem;
  border: 1px solid transparent;
  border-radius: 9px;
  color: #fff;
  font-size: 1.1rem;
  font-weight: 700;
  text-decoration: none;
  transition: background-color 0.15s ease, transform 0.15s ease;
}

.button:hover {
  transform: translateY(-1px);
}

.button-primary {
  background: #f4773b;
}

.button-primary:hover,
.button-primary:focus-visible {
  background: #ff8750;
}

.button-outline {
  border-color: rgba(255, 255, 255, 0.55);
  background: rgba(0, 0, 0, 0.1);
}

.button-outline:hover,
.button-outline:focus-visible {
  background: rgba(255, 255, 255, 0.12);
}

.button-small {
  min-width: 110px;
  min-height: 44px;
  padding: 0.55rem 1.1rem;
  border-radius: 8px;
  font-size: 0.95rem !important;
}

.hero-content {
  max-width: 700px;
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  margin: 0 0 0 5.5%;
}

.hero-content h1 {
  margin: 0;
  font-size: clamp(3rem, 5vw, 4.5rem);
  font-weight: 700;
  line-height: 1.28;
  letter-spacing: -0.035em;
}

.hero-content p {
  max-width: 560px;
  margin: 1rem 0 1.75rem;
  color: rgba(255, 255, 255, 0.85);
  font-size: 1.1rem;
  line-height: 1.65;
}

.hero-actions {
  display: flex;
  gap: 1rem;
}

.section-inner {
  width: min(100% - 4rem, 1280px);
  margin: 0 auto;
}

.how-section {
  box-sizing: border-box;
  display: flex;
  min-height: 100vh;
  min-height: 100svh;
  align-items: center;
  padding: 1.5rem 0 3rem;
  background: #e5e5e5;
}

.how-section h2,
.features-section h2 {
  margin: 0 0 2rem;
  color: #111;
  text-align: center;
  font-size: 2.5rem;
  font-weight: 700;
}

.steps-list {
  max-width: 1020px;
  display: grid;
  gap: 0.8rem;
  margin: 0 auto;
  padding: 0;
  list-style: none;
}

.step-card {
  min-height: 82px;
  display: flex;
  align-items: center;
  gap: 1.25rem;
  padding: 0.8rem 1.5rem;
  border-radius: 14px;
  background: #fff;
}

.step-icon {
  width: 52px;
  height: 52px;
  flex: 0 0 52px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #f0520b;
}

.step-icon svg {
  width: 44px;
  height: 44px;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}

.step-copy {
  display: grid;
  gap: 0.1rem;
}

.step-title {
  color: #161616;
  font-size: 1.2rem;
}

.step-description {
  color: #303030;
  font-size: 1rem;
}

.features-section {
  box-sizing: border-box;
  display: flex;
  min-height: 100vh;
  min-height: 100svh;
  align-items: center;
  padding: 1.5rem 0 3.5rem;
  background: #fff;
}

.features-section h2 {
  margin-bottom: 2.25rem;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 2rem;
}

.feature-card {
  text-align: center;
}

.feature-art {
  height: 250px;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #d5d9de;
  border-radius: 16px;
  background: #f6f9fc;
}

.feature-card h3 {
  margin: 0.9rem 0 0.3rem;
  color: #171717;
  font-size: 1.1rem;
  font-weight: 700;
}

.feature-card p {
  max-width: 280px;
  margin: 0 auto;
  color: #555;
  font-size: 0.95rem;
  line-height: 1.5;
}

.art-booking {
  background: linear-gradient(115deg, #f8fbff 0 23%, #d7ecff 23% 38%, #f8fbff 38% 68%, #e8f4ff 68%);
}

.phone {
  z-index: 1;
  position: relative;
  width: 98px;
  height: 185px;
  overflow: hidden;
  border: 5px solid #262626;
  border-radius: 16px;
  background:
    linear-gradient(135deg, transparent 47%, #fbc84d 48% 51%, transparent 52%),
    linear-gradient(45deg, transparent 44%, #fbc84d 45% 48%, transparent 49%),
    repeating-linear-gradient(0deg, #fff 0 21px, #e5edf3 22px 23px);
  box-shadow: 0 5px 12px #24364a44;
}

.phone-speaker {
  position: absolute;
  top: 3px;
  left: 34px;
  width: 20px;
  height: 3px;
  border-radius: 3px;
  background: #343434;
}

.map-pin,
.match-pin {
  position: absolute;
  width: 22px;
  height: 22px;
  border: 5px solid #f15a31;
  border-radius: 50% 50% 50% 0;
  background: white;
  transform: rotate(-45deg);
}

.map-pin {
  top: 56px;
  right: 16px;
}

.map-route {
  position: absolute;
  top: 76px;
  left: 26px;
  width: 42px;
  height: 53px;
  border-right: 3px solid #ff9f21;
  border-bottom: 3px solid #ff9f21;
  transform: skew(-15deg);
}

.map-dot {
  position: absolute;
  bottom: 26px;
  left: 22px;
  width: 12px;
  height: 12px;
  border: 2px solid #2fb878;
  border-radius: 50%;
  background: #fff;
}

.art-fare {
  background: #bd4d00;
}

.fare-ticket {
  z-index: 1;
  width: 150px;
  height: 185px;
  display: flex;
  flex-direction: column;
  gap: 13px;
  padding: 24px 18px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 7px 15px #47210d66;
}

.fare-ticket span {
  width: 100%;
  height: 5px;
  border-radius: 4px;
  background: #d7dce0;
}

.fare-ticket .ticket-heading {
  width: 58%;
  height: 8px;
  margin-bottom: 3px;
  background: #9da9b0;
}

.fare-ticket b {
  margin-top: auto;
  color: #111;
  font-size: 1.3rem;
}

.fare-circle {
  position: absolute;
  right: 22px;
  bottom: 24px;
  width: 52px;
  height: 52px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #171717;
  color: #ffcb36;
  font-weight: 700;
}

.art-matching {
  background: linear-gradient(180deg, #eaf5c8 0 55%, #cde59a 55%);
}

.city-block {
  position: absolute;
  bottom: 56px;
  width: 120px;
  height: 110px;
  background: repeating-linear-gradient(90deg, #f8b42c 0 8px, #fff1bd 8px 13px);
  clip-path: polygon(0 13%, 77% 0, 100% 100%, 0 100%);
}

.city-one {
  left: 0;
}

.city-two {
  right: 0;
  transform: scaleX(-1);
}

.match-pin {
  z-index: 1;
  top: 36px;
  left: calc(50% - 11px);
}

.rider {
  position: absolute;
  z-index: 2;
  bottom: 31px;
  left: calc(50% - 54px);
  width: 110px;
  height: 62px;
  border-bottom: 5px solid #333;
}

.rider-head {
  position: absolute;
  top: 0;
  left: 45px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #e28b54;
}

.rider-body {
  position: absolute;
  top: 20px;
  left: 38px;
  width: 36px;
  height: 22px;
  border-radius: 10px 10px 3px 3px;
  background: #338d65;
  transform: rotate(-10deg);
}

.rider-wheel {
  position: absolute;
  bottom: -12px;
  width: 27px;
  height: 27px;
  border: 5px solid #333;
  border-radius: 50%;
  background: #fff;
}

.wheel-one {
  left: 7px;
}

.wheel-two {
  right: 4px;
}

.art-history {
  background: linear-gradient(110deg, #e8eff4, #fafafa 65%, #d8e6ed);
}

.history-list {
  width: 165px;
  display: grid;
  gap: 14px;
  padding: 21px 17px;
  border-radius: 13px;
  background: #fff;
  box-shadow: 0 6px 16px #2b3d4d33;
}

.history-list span {
  display: grid;
  grid-template-columns: 25px 1fr;
  gap: 5px 10px;
  align-items: center;
}

.history-list i {
  width: 25px;
  height: 25px;
  grid-row: span 2;
  border-radius: 50%;
  background: #f9a53b;
}

.history-list b,
.history-list small {
  height: 5px;
  border-radius: 4px;
  background: #c8d0d5;
}

.history-list small {
  width: 65%;
  background: #e1e5e8;
}

.site-footer {
  padding: 2.75rem max(5.5%, calc((100% - 1320px) / 2)) 0;
  background: linear-gradient(110deg, #120d0b, #9a4212);
  color: #fff;
}

.footer-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 3rem;
  padding: 0 1.25rem 2rem;
}

.footer-columns h2 {
  margin: 0 0 0.85rem;
  font-size: 1.3rem;
}

.footer-columns p,
.footer-columns a {
  color: rgba(255, 255, 255, 0.84);
  font-size: 1.05rem;
}

.footer-columns p {
  margin-bottom: 0.8rem;
}

.footer-columns a {
  width: fit-content;
  display: block;
  margin-top: 0.6rem;
  text-decoration: none;
}

.footer-columns a:hover,
.footer-columns a:focus-visible {
  color: #fff;
  text-decoration: underline;
}

.copyright {
  padding: 1rem 0 1.25rem;
  border-top: 1px solid rgba(255, 255, 255, 0.4);
  text-align: center;
  font-size: 0.9rem;
}

.back-to-top {
  position: fixed;
  z-index: 900;
  right: max(1.25rem, env(safe-area-inset-right));
  bottom: max(1.25rem, env(safe-area-inset-bottom));
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 50%;
  background: #f4773b;
  color: #FFFFFF;
  box-shadow: 0 5px 18px rgba(36, 20, 12, 0.25);
  text-decoration: none;
  transition: background-color 0.15s ease, transform 0.15s ease;
}

.back-to-top:hover,
.back-to-top:focus-visible {
  transform: translateY(-2px);
  background: #e45a1b;
}

.back-to-top:focus-visible {
  outline: 2px solid #FFFFFF;
  outline-offset: 3px;
}

.back-to-top svg {
  width: 22px;
  height: 22px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

@media (prefers-reduced-motion: reduce) {
  :global(html) {
    scroll-behavior: auto;
  }
}

@media (min-width: 1400px) {
  .hero-content {
    margin-left: max(5.5%, calc((100% - 1200px) / 2));
  }
}

@media (max-width: 760px) {
  :global(html) {
    scroll-padding-top: 8rem;
  }

  .hero {
    min-height: 100vh;
    min-height: 100svh;
    padding: 8rem 1.25rem 3rem;
  }

  .site-header {
    padding: 0.65rem 1.25rem;
    flex-wrap: wrap;
    gap: 0.65rem 1rem;
  }

  .brand-logo {
    width: 112px;
  }

  .main-nav {
    order: 3;
    width: 100%;
    justify-content: center;
    gap: clamp(0.7rem, 3vw, 1.4rem);
  }

  .main-nav a {
    font-size: 0.85rem;
  }

  .hero-content {
    margin: 0 0 0 4%;
  }

  .hero-content h1 {
    font-size: clamp(2.4rem, 8vw, 3.2rem);
  }

  .hero-content p {
    max-width: 420px;
    font-size: 0.98rem;
  }

  .how-section,
  .features-section {
    padding-top: 1.5rem;
  }

  .features-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.75rem 1rem;
  }

  .feature-art {
    height: 210px;
  }
}

@media (max-width: 420px) {
  .hero-actions .button {
    min-width: 130px;
    padding-right: 1rem;
    padding-left: 1rem;
  }

  .header-actions {
    gap: 0.35rem;
  }

  .button-small {
    min-width: 90px;
    padding-right: 0.8rem;
    padding-left: 0.8rem;
  }

  .main-nav {
    justify-content: space-between;
    gap: 0.3rem;
  }

  .main-nav a {
    font-size: 0.75rem;
  }

  .hero-content {
    margin-top: 0;
  }

  .section-inner {
    width: calc(100% - 1.5rem);
  }

  .step-card {
    gap: 0.55rem;
    padding: 0.55rem 0.7rem;
  }

  .step-title {
    font-size: 0.98rem;
  }

  .step-description {
    font-size: 0.86rem;
  }

  .footer-columns {
    gap: 1rem;
    padding-right: 0;
    padding-left: 0;
  }

  .footer-columns p,
  .footer-columns a {
    font-size: 0.88rem;
  }
}
</style>
