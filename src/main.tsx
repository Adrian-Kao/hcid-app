import { useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/noto-sans-tc'
import './global.css'
import { AppContext, defaultSlot, type AppState } from './appState'
import Explore from './Explore'
import Checkout from './Checkout'
import Bookings, { bookingPreview } from './Bookings'
import Groups from './Groups'
import Profile from './Profile'
import { groupState } from './groupState'
import { discoveryInitial } from './venueData'
import { personalData } from './personalData'
import Home from './Home'
import { MotionConfig } from 'motion/react'
import { Welcome, Offline, AwardAlert, CharacterBook } from './Companion'

const initialState: AppState = {
  ...groupState,
  ...discoveryInitial,
  ...personalData,
  slot: defaultSlot,
  booking: defaultSlot,
  status: 'paid',
  waiting: false,
  waitExpired: false,
  waitCancelled: false,
  promoted: false,
  course: 0,
  enrolled: false,
  calendar: false,
  coursePayment: false,
  holdUntil: 0,
  groupPage: 'F3-4-pre',
  treat: false,
  joined: true,
  partySize: 4,
  proposedTimes: [],
  weekly: true,
  favorite: true,
  login: 'LINE',
  keepLogin: true,
  channels: ['推播', 'LINE'],
  notifyYoga: false,
}
const sessionKey = 'hcid-interactive-v3'
const loginKey = 'hcid-demo-login'
function savedLogin() {
  try {
    const method = localStorage.getItem(loginKey)
    if (method === 'off') return { keepLogin: false }
    if (method && ['LINE', 'Google', '手機號碼'].includes(method)) return { login: method }
  } catch {
    /* Storage may be unavailable for local files. */
  }
  return {}
}
function preview(page: string): Partial<AppState> {
  if (page === 'F2-1') return { slot: { ...defaultSlot, start: 19 } }
  if (page === 'F1-2x') return { slot: { ...defaultSlot, start: 18 } }
  if (page === 'F1-2w' || page === 'F1-3w') return { waiting: true }
  if (page.endsWith('-2h')) {
    const slot = { ...defaultSlot, hours: 2 }
    return { slot, booking: slot }
  }
  if (page === 'F1-5c') return { status: 'onsite' }
  if (page === 'F1-E') return { holdUntil: Date.now() + 435000 }
  if (page === 'P5c') return { enrolled: true, enrolledCourse: 0 }
  if (page === 'P8x') return { joined: false }
  return bookingPreview(page)
}
function loadSession(): AppState {
  try {
    const saved = sessionStorage.getItem(sessionKey)
    return {
      ...initialState,
      ...savedLogin(),
      ...(saved ? JSON.parse(saved) : preview(location.hash.slice(1).split('?')[0])),
    }
  } catch {
    return initialState
  }
}

// Retain the underlying screen, including its scroll position and form state.
const overlays: Record<string, string> = {
  'F2-1': 'F1-2',
  'F1-2x': 'F1-2',
  EXIT: 'F1-3',
  'F1-4': 'F1-3',
  'F1-4L': 'F1-3L',
  'F1-4c': 'P4c',
  'F1-4-2h': 'F1-3-2h',
  'F1-4s': 'F1-3s',
  'F1-E': 'F1-3L',
  'F1-Ex': 'F1-3s',
  P6c: 'P6',
  P11e: 'P11',
  'F1-6-wait-c': 'F1-6-wait',
  'F3-3p': 'F3-3',
  P8c: 'P8',
}
const pages = new Set([
  'welcome',
  'guide',
  'preferences',
  'verify',
  'edit-profile',
  'records',
  'awards',
  'settings',
  'network',
  'mascot',
  'venues',
  'favorites',
  'venue-reviews',
  'course-info',
  'P6-ledger',
  'P6-wallet',
  'P6-course',
  'P6-refund',
  'F3-manage',
  'F3-invites',
  'F3-ledger',
  'F3-off',
  'F3-rejoin',
  'F3-settle',
  'F1-1',
  'F1-2',
  'F1-3',
  'F1-4',
  'F1-5',
  'F1-6',
  'EXIT',
  'F1-E',
  'F1-3L',
  'F1-4L',
  'F1-1e',
  'F2-1',
  'F2-2',
  'F1-6-wait',
  'F2-3',
  'F1-2w',
  'F1-3w',
  'F3-1',
  'F3-2',
  'F3-3',
  'F3-4',
  'F3-4-pre',
  'F3-4a',
  'F3-4b',
  'P2',
  'P1',
  'P3',
  'P6',
  'P11',
  'P7',
  'P9',
  'P10',
  'P8',
  'F1-2m',
  'F1-3-2h',
  'F1-4-2h',
  'F1-5-2h',
  'F1-2x',
  'F1-2cal',
  'F1-3c',
  'F1-5c',
  'F1-6p',
  'F1-5k',
  'F1-5k2',
  'P4c',
  'F1-4c',
  'P5c',
  'P4c-info',
  'F1-6-2h',
  'F1-3d',
  'F1-3s',
  'F1-4s',
  'F1-Ex',
  'P6c',
  'F1-6x',
  'P6r',
  'P6r2',
  'P6n',
  'P6t',
  'P6t2',
  'P11e',
  'P11f',
  'F1-6-wait-c',
  'F1-6-wait-x',
  'F2-3b',
  'F2-4',
  'P6n-rules',
  'P6t2-rules',
  'P6-rules',
  'F3-3p',
  'F3-3s',
  'F3-4v',
  'P8c',
  'P8x',
  'F3-4full',
  'F3-1t',
  'F3-2t',
  'F3-3t',
  'F3-4t',
])
interface Route {
  page: string
  overlay?: string
}
function readRoute(): Route {
  const hash = location.hash.slice(1).split('?')[0]
  const page = pages.has(hash) ? hash : 'F1-1'
  if (!overlays[page]) return { page }
  const base = history.state?.base
  return { page: pages.has(base) ? base : overlays[page], overlay: page }
}
function View({ page }: { page: string }) {
  if (page === 'welcome' || page === 'guide' || page === 'preferences') return <Welcome />
  if (page === 'F1-1' || page === 'F1-1e') return <Home />
  if (page === 'network') return <Offline />
  if (page === 'mascot') return <CharacterBook />
  if (['verify', 'edit-profile', 'records', 'awards', 'settings'].includes(page)) return <Profile />
  if (/^(F3-|P8)/.test(page)) return <Groups />
  if (/^(F1-6|F2-[234]|P6|P11)/.test(page)) return <Bookings />
  if (/^(F1-[345E]|EXIT|P[45])/.test(page)) return <Checkout />
  if (/^(P7|P9|P10)$/.test(page)) return <Profile />
  return <Explore />
}

function App() {
  const [state, setState] = useState(loadSession)
  const [route, setRoute] = useState<Route>(() =>
    !state.welcomed && !location.hash ? { page: 'welcome' } : readRoute(),
  )
  const update = useCallback(
    (changes: Partial<AppState>) => setState((prev) => ({ ...prev, ...changes })),
    [],
  )
  useEffect(() => {
    document.documentElement.classList.toggle('calm', state.calm)
  }, [state.calm])
  useEffect(() => {
    try {
      localStorage.setItem(loginKey, state.keepLogin ? state.login : 'off')
    } catch {
      /* Private browsing */
    }
  }, [state.keepLogin, state.login])
  useEffect(() => {
    try {
      sessionStorage.setItem(sessionKey, JSON.stringify(state))
    } catch {
      /* Private browsing */
    }
  }, [state])
  useEffect(() => {
    const sync = () => setRoute(readRoute())
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])
  useEffect(() => {
    if (!state.notifyYoga || state.yogaOpen) return
    const timer = window.setTimeout(() => update({ yogaOpen: true }), 12000)
    return () => window.clearTimeout(timer)
  }, [state.notifyYoga, state.yogaOpen, update])

  const go = useCallback(
    (page: string, changes?: Partial<AppState>, replace = false) => {
      if (changes) update(changes)
      const current = readRoute()
      if ((current.overlay || current.page) === page && location.hash) return
      const base = overlays[page] ? current.page : undefined
      const method = replace || current.overlay ? 'replaceState' : 'pushState'
      const depth = (history.state?.depth || 0) + Number(method === 'pushState')
      const from = method === 'replaceState' ? history.state?.from : current.page
      history[method]({ base, depth, from }, '', '#' + page)
      setRoute(readRoute())
    },
    [update],
  )
  const back = useCallback(() => {
    if (history.state?.depth) history.back()
    else {
      const current = readRoute()
      go(current.overlay ? current.page : 'F1-1', undefined, true)
    }
  }, [go])
  const context = { state, update, go, back, ...route }
  return (
    <MotionConfig reducedMotion={state.calm ? 'always' : 'user'}>
      <AppContext.Provider value={context}>
        <View key={route.page} page={route.page} />
        <AwardAlert />
      </AppContext.Provider>
      {route.overlay && (
        <AppContext.Provider value={{ ...context, page: route.overlay }}>
          <View key={route.overlay} page={route.overlay} />
        </AppContext.Provider>
      )}
    </MotionConfig>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
