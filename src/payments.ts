import { useEffect, useState } from 'react'
import type { AppState, Slot } from './appState'
import { courses } from './courses'
import { courtName, hourlyRate } from './schedule'

export interface PaymentState {
  card?: string
  cards?: string[]
  coupon?: string
  couponFor?: string
  bookingId?: string
  bookedCount?: number
  bookingTotal?: number
  transactions?: Transaction[]
  transactionId?: string
  waitRank?: number
  yogaOpen?: boolean
}

export type Transaction = {
  id: string
  label: string
  time: string
  method: string
  total: number
  discount: number
  coupon?: string
  status: AppState['status']
  sample?: boolean
  recipient?: string
  holdUntil?: number
  promoted?: boolean
  refund?: 'processing' | 'refunded'
  calendar?: boolean
} & ({ kind: 'court'; slot: Slot } | { kind: 'course'; course: number })

export const coupons = [
  { code: 'FIRST', label: '初次出擊', amount: 50, minimum: 0, kind: 'court', rule: '單筆場地預約可用' },
  {
    code: 'DOUBLE',
    label: '連打好時光',
    amount: 100,
    minimum: 800,
    kind: 'court',
    rule: '場地費滿 $800 可用',
  },
  {
    code: 'CLASS',
    label: '一起上課',
    amount: 200,
    minimum: 1000,
    kind: 'course',
    rule: '課程費滿 $1,000 可用',
  },
] as const

export function money(amount: number) {
  return '$' + amount.toLocaleString('en-US')
}

export const slotTime = (slot: Slot) =>
  slot.day + '　' + slot.start + ':00–' + (slot.start + slot.hours) + ':00'
export const slotLabel = (slot: Slot) => slot.venue + '・' + courtName(slot)
export const courtPrice = (slot: Slot) => hourlyRate(slot) * slot.hours
export const cardLabel = (last = '4417') => '信用卡 •••• ' + last
export const isOnsite = (state: AppState) =>
  state.status === 'onsite' ||
  state.transactions?.some((tx) => tx.id === state.bookingId && tx.method === '現場付款')

export function clock(seconds: number) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60)
}

export function useRemaining(until?: number) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!until || until <= Date.now()) return
    const tick = window.setInterval(() => {
      const next = Date.now()
      setNow(next)
      if (next >= until) window.clearInterval(tick)
    }, 1000)
    return () => window.clearInterval(tick)
  }, [until])
  return Math.max(0, Math.ceil(((until ?? 0) - now) / 1000))
}

// The first reservation in the prototype is a demo. A real selection replaces
// that seed, while subsequent independent reservations stay in the ledger.
export function ledger(state: AppState): Transaction[] {
  if (state.transactions) return state.transactions
  const course = state.enrolledCourse ?? state.course
  const records: Transaction[] = [
    {
      id: state.bookingId ?? 'DDL-1216-0824',
      label: slotLabel(state.booking),
      time: slotTime(state.booking),
      method: state.status === 'onsite' ? '現場付款' : cardLabel(),
      total: state.bookingTotal ?? courtPrice(state.booking),
      discount: 0,
      status: state.status,
      kind: 'court',
      slot: state.booking,
      recipient: state.recipient,
      refund: state.status === 'cancelled' ? 'processing' : undefined,
      holdUntil: state.status === 'pending' ? state.holdUntil : undefined,
      sample: true,
    },
  ]
  if (state.enrolled)
    records.unshift({
      id: 'DCL-1216-0331',
      label: courses[course].name,
      time: courses[course].time,
      method: cardLabel(),
      total: courses[course].price,
      discount: 0,
      status: 'paid',
      kind: 'course',
      course,
    })
  return records
}

export function hasEnrollment(state: AppState, index: number) {
  if (!state.transactions) return state.enrolled && (state.enrolledCourse ?? state.course) === index
  return state.transactions.some(
    (tx) => tx.kind === 'course' && tx.course === index && tx.status === 'paid',
  )
}

export function places(state: AppState, index: number) {
  return index === 2 && state.yogaOpen ? 1 : courses[index].remaining
}

export const currentCourt = (state: AppState) =>
  ledger(state).find((tx) => tx.id === (state.bookingId ?? 'DDL-1216-0824'))
export const currentCourse = (state: AppState, index: number) =>
  ledger(state).find((tx) => tx.kind === 'course' && tx.course === index && tx.status === 'paid')
export function isExpired(tx: Transaction) {
  return tx.status === 'pending' && !!tx.holdUntil && tx.holdUntil <= Date.now()
}
export const usable = (tx: Transaction) =>
  tx.status !== 'cancelled' && tx.status !== 'transferred' && !isExpired(tx)

function rangesOverlap(a: number, b: number, c: number, d: number) {
  return a < d && b > c
}

// Course dates are the prototype's 2026 weekly schedule. Compare local
// wall-clock intervals without asking a browser to parse localized dates.
function classTime(index: number) {
  const course = courses[index]
  const [day, interval] = course.time.split(' ')
  const [start, end] = interval.split('–').map((t) => {
    const [h, m] = t.split(':').map(Number)
    return h + m / 60
  })
  const first = dayNumber(course.start)
  return { day, start, end, first, until: first + 7 * course.count }
}

function dayNumber(md: string) {
  const [m, d] = md.split('/').map(Number)
  return Date.UTC(2026, m - 1, d) / 86400000
}
function courseOverlaps(slot: Slot, index: number) {
  const course = classTime(index)
  const date = dayNumber(slot.day.split(' ')[1])
  return (
    course.day.includes(slot.day.slice(0, 2)) &&
    date >= course.first &&
    date < course.until &&
    rangesOverlap(course.start, course.end, slot.start, slot.start + slot.hours)
  )
}

export function courtConflict(state: AppState, slot: Slot, ignoreId?: string): string {
  const found = ledger(state).find((tx) => {
    if (tx.id === ignoreId || tx.sample || !usable(tx)) return false
    if (tx.kind === 'course') return courseOverlaps(slot, tx.course)
    return (
      tx.slot.day === slot.day &&
      rangesOverlap(slot.start, slot.start + slot.hours, tx.slot.start, tx.slot.start + tx.slot.hours)
    )
  })
  return found
    ? '這個時間已有「' +
        found.label +
        '」' +
        (found.status === 'pending' ? '待付款的保留時段。' : '的預約。')
    : ''
}

export function courseConflict(state: AppState, index: number): string {
  if (hasEnrollment(state, index)) return '你已經報名這堂課了。'
  const next = classTime(index)
  const found = ledger(state).find((tx) => {
    if (tx.sample || !usable(tx)) return false
    if (tx.kind === 'court') return courseOverlaps(tx.slot, index)
    const existing = classTime(tx.course)
    return (
      existing.day === next.day &&
      rangesOverlap(existing.first, existing.until, next.first, next.until) &&
      rangesOverlap(existing.start, existing.end, next.start, next.end)
    )
  })
  return found ? '上課時間與「' + found.label + '」的預約重疊。' : ''
}

function sameSlot(a: Slot, b: Slot) {
  return slotLabel(a) === slotLabel(b) && slotTime(a) === slotTime(b)
}
export function pendingHere(state: AppState) {
  const current = currentCourt(state)
  if (current?.kind === 'court' && current.status === 'pending' && sameSlot(current.slot, state.slot))
    return current
}

export function quote(state: AppState, kind: Transaction['kind']) {
  const course = courses[state.course]
  const gross = kind === 'court' ? courtPrice(state.slot) : course.price
  const key = kind === 'court' ? slotLabel(state.slot) + slotTime(state.slot) : 'class' + state.course
  const pending = kind === 'court' ? pendingHere(state) : undefined
  const taken = (code: string) =>
    ledger(state).some(
      (tx) => tx.id !== pending?.id && tx.coupon === code && tx.status !== 'cancelled' && !isExpired(tx),
    )
  const options = coupons
    .filter((c) => c.kind === kind)
    .map((c) => ({ ...c, unavailable: taken(c.code) ? '已使用' : gross < c.minimum ? '未達門檻' : '' }))
  const selected = state.couponFor === key ? state.coupon : pending?.coupon
  const coupon = options.find((c) => c.code === selected && !c.unavailable)
  const discount = coupon?.amount ?? 0
  return { key, options, gross, coupon, discount, total: gross - discount }
}

function nextId(state: AppState, isCourt: boolean, date: string) {
  const serial = (isCourt ? 824 : 331) + (state.transactions?.length ?? 0) + Number(!!state.team)
  return (
    (isCourt ? 'DDL-' : 'DCL-') +
    date
      .split('/')
      .map((n) => n.padStart(2, '0'))
      .join('') +
    '-' +
    String(serial).padStart(4, '0')
  )
}

export function activate(tx: Transaction): Partial<AppState> {
  if (tx.kind === 'course') return { course: tx.course, enrolledCourse: tx.course }
  return {
    booking: tx.slot,
    bookingId: tx.id,
    bookingTotal: tx.total,
    status: tx.status,
    calendar: !!tx.calendar,
    recipient: tx.recipient,
  }
}

export function commitBooking(
  state: AppState,
  status: 'paid' | 'onsite' | 'pending',
): Partial<AppState> {
  const { slot } = state
  const { discount, total, coupon } = quote(state, 'court')
  const prior = pendingHere(state)
  const pending = status === 'pending'
  const record: Transaction = {
    id: prior?.id ?? nextId(state, true, slot.day.split(' ')[1]),
    label: slotLabel(slot),
    time: slotTime(slot),
    method: status === 'onsite' ? '現場付款' : cardLabel(state.card),
    total,
    discount,
    coupon: coupon?.code,
    status,
    kind: 'court',
    slot,
    holdUntil: pending ? state.holdUntil : undefined,
    promoted: state.promoted,
  }
  return {
    ...activate(record),
    coursePayment: false,
    holdUntil: record.holdUntil ?? 0,
    transactions: [
      record,
      ...ledger(state).filter(
        (tx) =>
          tx.id !== record.id &&
          (!tx.sample || tx.status === 'cancelled' || state.team?.bookingId === tx.id),
      ),
    ],
    bookedCount: (state.bookedCount ?? 0) + (pending ? 0 : 1),
    coupon: undefined,
    couponFor: undefined,
    ...(state.promoted && { waiting: false, waitCancelled: true, promoted: false, waitRank: undefined }),
  }
}

export function commitCourse(state: AppState): Partial<AppState> {
  const course = courses[state.course]
  const { discount, total, coupon } = quote(state, 'course')
  const record: Transaction = {
    id: nextId(state, false, course.start),
    label: course.name,
    time: course.time,
    method: cardLabel(state.card),
    total,
    discount,
    coupon: coupon?.code,
    status: 'paid',
    kind: 'course',
    course: state.course,
  }
  return {
    enrolled: true,
    enrolledCourse: state.course,
    coursePayment: false,
    transactions: [record, ...ledger(state)],
    coupon: undefined,
    couponFor: undefined,
    ...(state.course === 2 && { notifyYoga: false, yogaOpen: false }),
  }
}

export function amendBooking(
  state: AppState,
  status: AppState['status'],
  slot = state.booking,
  recipient?: string,
): Partial<AppState> {
  const current = currentCourt(state)
  if (current?.kind !== 'court') return {}
  const next: Transaction = {
    ...current,
    sample: false,
    status,
    slot,
    label: slotLabel(slot),
    time: slotTime(slot),
    recipient,
    total: current.total + (status === 'extended' ? hourlyRate(slot) : 0),
  }
  return { ...activate(next), transactions: ledger(state).map((tx) => (tx.id === next.id ? next : tx)) }
}

export function cancelReceipt(state: AppState, tx: Transaction): Partial<AppState> {
  const refund = tx.status !== 'pending' && tx.method !== '現場付款'
  const transactions: Transaction[] = ledger(state).map((item) =>
    item.id === tx.id
      ? { ...item, status: 'cancelled', refund: refund ? 'processing' : undefined, calendar: false }
      : item,
  )
  const nextCourse = transactions.find((t) => t.kind === 'course' && t.status === 'paid')
  return {
    transactions,
    transactionId: tx.id,
    ...(tx.kind === 'course'
      ? {
          enrolled: !!nextCourse,
          enrolledCourse: nextCourse?.kind === 'course' ? nextCourse.course : undefined,
        }
      : tx.id === currentCourt(state)?.id
        ? { status: 'cancelled', calendar: false }
        : {}),
  }
}

export function release(state: AppState, expired = false): Partial<AppState> {
  const pending = pendingHere(state)
  return {
    ...(pending && cancelReceipt(state, pending)),
    holdUntil: 0,
    promoted: false,
    coupon: undefined,
    couponFor: undefined,
    ...(state.promoted && {
      waiting: false,
      waitExpired: expired,
      waitCancelled: !expired,
      waitRank: undefined,
    }),
  }
}
