import { createContext, useContext } from 'react'
import type { DiscoveryState } from './venueData'
import type { PaymentState } from './payments'
import type { GroupState } from './groupState'

export interface Slot {
  sport?: string
  venue: string // 大安運動中心
  day: string // 週三 12/16
  start: number // 20
  hours: number // 1
}
export interface Workout {
  day: number
  sport: string
  minutes: number
  place: string
}

export interface AppState extends DiscoveryState, PaymentState, GroupState {
  nickname: string
  fullName: string
  phone: string
  places: string[]
  interests: string[]
  welcomed: boolean
  workouts: Workout[]
  weeklyGoal: number
  readNotices: string[]
  coachTips: boolean
  calm: boolean
  earned: string[]
  simulateOffline: boolean
  slot: Slot // current selection for checkout
  booking: Slot // committed booking for 預約/揪團
  status: 'paid' | 'pending' | 'onsite' | 'cancelled' | 'transferred' | 'rescheduled' | 'extended'
  waiting: boolean
  waitSlot?: Slot
  waitExpired: boolean
  course: number // 0 初階羽球班 1 成人游泳・換氣練習 2 晚間瑜伽
  enrolled: boolean
  enrolledCourse?: number
  calendar: boolean
  groupPage: string
  treat: boolean
  joined: boolean
  partySize: number
  proposedTimes: string[]
  recipient?: string
  waitChannels?: string[]
  waitCancelled: boolean
  promoted: boolean
  coursePayment: boolean
  holdUntil: number
  weekly: boolean
  favorite: boolean
  login: string
  keepLogin: boolean
  channels: string[]
  notifyYoga: boolean
}

interface AppContextValue {
  page: string
  overlay?: string
  go: (page: string, changes?: Partial<AppState>, replace?: boolean) => void
  back: () => void
  update: (changes: Partial<AppState>) => void
  state: AppState
}
export const AppContext = createContext<AppContextValue>(null!)
export const useApp = () => useContext(AppContext)
export function timeRange(slot: Slot) {
  return `${slot.start}:00–${slot.start + slot.hours}:00`
}
export const defaultSlot: Slot = { venue: '大安運動中心', day: '週三 12/16', start: 20, hours: 1 }
