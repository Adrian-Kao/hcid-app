import type { AppState, Workout } from './appState'
import type { Mood } from './Mascot'

const workouts: Workout[] = [
  { day: 15, sport: '羽球', minutes: 60, place: '大安運動中心' },
  { day: 12, sport: '游泳', minutes: 40, place: '信義運動中心' },
  { day: 9, sport: '羽球', minutes: 60, place: '大安運動中心' },
  { day: 5, sport: '瑜伽', minutes: 45, place: '大安運動中心' },
  { day: 2, sport: '羽球', minutes: 60, place: '大安運動中心' },
]

export const personalData = {
  workouts,
  weeklyGoal: 2,
  welcomed: false,
  interests: ['羽球'],
  nickname: '小林',
  fullName: '林曉安',
  phone: '0912-***-678',
  places: ['學校', '家'],
  readNotices: [] as string[],
  coachTips: true,
  calm: false,
  earned: [] as string[],
  simulateOffline: false,
}
export function streak(rows: Workout[]) {
  const weeks = new Set(rows.map((w) => Math.floor(w.day / 7)))
  let best = 0,
    current = 0
  for (let n = 0; n < 5; n++) {
    current = weeks.has(n) ? current + 1 : 0
    best = Math.max(best, current)
  }
  return best
}
export interface Award {
  name: string
  goal: string
  current: number
  total: number
  pose: Mood
  color: string
}
export function awards(state: AppState): Award[] {
  return [
    {
      name: '初次出擊',
      goal: '完成第一次場地預約',
      current: state.bookedCount ?? 0,
      total: 1,
      pose: 'run',
      color: '#ffe6d7',
    },
    {
      name: '運動熱血人',
      goal: '連續四週留下運動紀錄',
      current: streak(state.workouts),
      total: 4,
      pose: 'success',
      color: '#fff0bd',
    },
    {
      name: '揪團達人',
      goal: '成功揪滿五團',
      current: state.formedGroups,
      total: 5,
      pose: 'party',
      color: '#e6eaff',
    },
    {
      name: '本月目標達成',
      goal: '完成本月的運動目標',
      current: state.workouts.length,
      total: state.weeklyGoal * 4,
      pose: 'medal',
      color: '#dff2e5',
    },
  ]
}
