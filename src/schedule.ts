import type { Slot } from './appState'
import { findVenue, venues } from './venueData'

export const dates = Array.from({ length: 14 }, (_, i) => 14 + i)
// The evening availability pattern mirrors the two-week prototype for Da'an.
const evenings = [
  '1101',
  '1001',
  '1011',
  '0001',
  '1111',
  '0011',
  '----',
  '1111',
  '1010',
  '1101',
  '0111',
  '1111',
  '1001',
  '1011',
]
export function dayLabel(day: number) {
  return '週' + '一二三四五六日'[day % 7] + ' 12/' + day
}

export const periods = [
  { name: '上午', hours: [8, 9, 10, 11] },
  { name: '下午', hours: [12, 13, 14, 15, 16, 17] },
  { name: '晚上', hours: [18, 19, 20, 21] },
]
export const periodFor = (hour: number) => periods.find((p) => p.hours.includes(hour)) ?? periods[2]
export const hourLabel = (hour: number) => String(hour).padStart(2, '0') + ':00'
export function courtName(slot: Slot) {
  return slot.sport === '桌球' ? '桌球桌 B' : '羽球場 B'
}
export function hourlyRate(slot: Slot) {
  return slot.sport === '桌球' ? 200 : 400
}
export function closedDay(slot: Slot) {
  return slot.day === dayLabel(20) && slot.venue === '大安運動中心' && slot.sport !== '桌球'
}
export function justTaken(slot: Slot) {
  return (
    slot.day === dayLabel(16) &&
    slot.start === 18 &&
    slot.sport !== '桌球' &&
    slot.venue === '大安運動中心'
  )
}
export function courtCount(slot: Slot) {
  const day = Number(slot.day.split('/')[1])
  const venue = findVenue(slot.venue)
  const index = venues.indexOf(venue)
  const hour = slot.start
  if (closedDay(slot) || hour < 8 || hour > 21 || !dates.includes(day)) return 0
  if (slot.sport !== '桌球' && hour >= 18) {
    if (index === 0) return evenings[day - 14][hour - 18] === '1' ? hour - 17 : 0
    if (day === 16 && hour === 20 && index < 4) return [3, 2, 1, 0][index]
    if (day === 16 && index === 1 && hour === 19) return 2
    if (day === 16 && index === 1 && hour === 18) return 1
  }
  const capacity = slot.sport === '桌球' ? 4 : venue.courts
  return (day * 7 + hour * 3 + index * 4 + (slot.sport === '桌球' ? 2 : 0)) % (Math.min(capacity, 5) + 1)
}

export function openCourts(slot: Slot) {
  return periods[2].hours.map((start) => courtCount({ ...slot, start }))
}
