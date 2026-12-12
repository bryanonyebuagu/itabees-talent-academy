import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { resolve } from 'node:path'

const routes = [
  'programs/recreational-group-training',
  'programs/elite-group-training',
  'programs/individual-training',
  'programs/camps-and-clinics',
  'programs/one-on-one-mentorship',
  'programs/international-experiences',

  'about', 'player-development', 'camps-and-clinics', 'player-pathway',
  'assessments', 'coaches', 'international-experiences', 'college-pathway',
  'apply/private-training', 'apply/mentorship', 'apply/camps-clinics', 'apply/international-experiences', 'admin/applications',
  'financial-assistance', 'financial-assistance/requested', 'admin/financial-assistance',
  'events', 'contact', 'register', 'checkout', 'payment/confirmation', 'programs', 'mentorship',
  'gallery', 'faq', 'eligibility', 'get-involved',
  'donate', 'donate/checkout', 'donate/return', 'thank-you', 'about-us',
  'book-online', 'event-list', 'donate-page', 'thank-you-page', 'thank-you-page-2',
  'admin/login', 'admin', 'admin/enquiries', 'admin/players', 'admin/support', 'admin/parents',
  'admin/programmes', 'admin/training', 'admin/timetable', 'admin/events',
  'admin/coaches', 'admin/donations', 'admin/messages', 'admin/staff', 'admin/settings',
  'login', 'setup-login', 'forgot-password', 'dashboard', 'dashboard/my-programmes',
  'dashboard/schedule', 'dashboard/support', 'dashboard/events', 'dashboard/attendance',
  'dashboard/profile', 'dashboard/notifications',
]

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'https://www.itabeestalentacademy.com',
        changeOrigin: true,
        secure: true,
      },
    },
    watch: { ignored: ['**/.edge-preview/**', '**/.chrome-*/**'] },
  },
  build: {
    manifest: true,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        ...Object.fromEntries(routes.map(route => [route.replaceAll('/', '-'), resolve(import.meta.dirname, route, 'index.html')])),
      },
    },
  },
})
