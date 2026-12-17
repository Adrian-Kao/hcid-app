import type { AppState, Slot } from './appState'
import { courtName, hourlyRate } from './schedule'
import { timeRange } from './appState'

export interface Member {
  id: number
  name: string
  reply: 'waiting' | 'yes' | 'no'
  paid: number
  sponsored?: boolean
  reminder?: string
}

type Activity = {
  kind: 'invite' | 'reply' | 'payment' | 'manage'
  message: string
  time: string
}

export interface Team {
  id: string
  bookingId: string
  court: Slot
  host: string
  fee: number
  treat: boolean
  roster: Member[]
  guest: number
  events: Activity[]
  closed: boolean
  accomplished: boolean
  onsite: boolean
  suggested?: string[]
  proposedBy?: number
  nextId: number
}
export interface GroupState {
  team?: Team
  formedGroups: number
  pastInvites: Activity[]
  otherProposal?: string[]
  guestPayment?: string
}
export const groupState: GroupState = { formedGroups: 0, pastInvites: [] }
export const people = ['小雅', '阿傑', '小晴', '阿凱', '家豪', '阿文']
export const weekdays = '日一二三四五六'
export const referenceBooking = 'DDL-1216-0824'

export function now() {
  const d = new Date()
  return (
    d.getMonth() +
    1 +
    '/' +
    d.getDate() +
    ' ' +
    [d.getHours(), d.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':')
  )
}
export function log(team: Team, kind: Activity['kind'], message: string): Team {
  return { ...team, events: [{ kind, message, time: now() }, ...team.events].slice(0, 80) }
}
export function closeTeam(team: Team) {
  if (team.closed) return team
  const refund = team.roster.reduce((a, m) => a + m.paid, 0)
  const message = '已取消揪團，邀請連結失效。' + (refund ? '同伴的 $' + refund + ' 將原路退回。' : '')
  return log({ ...team, closed: true }, 'manage', message)
}
export function courtDetails(court: Slot) {
  const { day, start, venue } = court
  const [weekday, date] = day.split(' ')
  const [month, number] = date.split('/').map(Number)
  const previous = new Date(2026, month - 1, number - 1)
  const due = previous.getMonth() + 1 + '/' + previous.getDate()
  return {
    court: venue + '・' + courtName(court),
    short: weekday + ' ' + start + ':00　' + venue.replace('運動中心', '') + courtName(court),
    when: day + '　' + timeRange(court),
    deadline: due + '（' + weekdays[previous.getDay()] + '）' + start + ':00',
    replyBy: due + ' ' + start + ':00',
  }
}

// The host absorbs any remainder so every amount is a whole NT dollar.
export function totals(team: Team) {
  const { roster, fee, treat } = team
  const size = roster.length + 1
  const share = treat ? 0 : Math.floor(fee / size)
  const targets = roster.filter((m) => !m.sponsored)
  const credit = targets.reduce((a, m) => a + m.paid, 0)
  const host = fee - share * targets.length
  const outstanding = fee - host - credit
  const pending = roster.filter((m) => m.reply !== 'yes').length
  const settled = pending === 0 && outstanding === 0
  return {
    share,
    host,
    size,
    credit,
    outstanding,
    pending,
    settled,
    fee,
    collected: host + credit,
    refund: fee - host,
  }
}

export function newTeam(state: AppState, treat: boolean): Team {
  const size = state.partySize
  const fee = state.bookingTotal ?? state.booking.hours * hourlyRate(state.booking)
  const names = [...people.slice(0, size - 2).reverse(), '老周']
  const roster = names.map<Member>((name, id) => ({
    id,
    name,
    reply: name === '老周' || (treat && name === '小雅') ? 'waiting' : 'yes',
    paid: treat || name === '老周' || name === '小雅' ? 0 : Math.floor(fee / size),
  }))
  return {
    id: Date.now().toString(36),
    court: state.booking,
    fee,
    bookingId: state.bookingId ?? referenceBooking,
    host: state.nickname,
    guest: size - 2,
    roster,
    nextId: roster.length,
    treat,
    closed: false,
    events: [],
    accomplished: false,
    onsite: state.status === 'onsite',
  }
}

export function replaceMember(team: Team, member: Member) {
  return { ...team, roster: team.roster.map((m) => (m.id === member.id ? member : m)) }
}

// If the split changes, never charge an additional amount automatically.
// Overpayments become refunds. The remaining balance is shown per person.
export function rebalance(team: Team, roster: Member[]) {
  const share = team.treat ? 0 : Math.floor(team.fee / (roster.length + 1))
  let next = { ...team, roster }
  for (const m of team.roster) {
    const due = roster.some((n) => n.id === m.id && !n.sponsored) ? share : 0
    if (m.paid > due)
      next = log(next, 'payment', m.name + ' 多付的 $' + (m.paid - due) + ' 將原路退回。')
  }
  next.roster = roster.map((m) => ({ ...m, paid: Math.min(m.paid, share), reminder: undefined }))
  if (!roster.some((m) => m.id === team.guest)) {
    next.guest = (roster.find((m) => m.reply === 'waiting') ?? roster[roster.length - 1]).id
  }
  if (!roster.some((m) => m.id === (team.proposedBy ?? team.guest))) {
    next.suggested = undefined
    next.proposedBy = undefined
  }
  return next
}

export function isCurrent(team: Team, state: AppState) {
  return team.bookingId === (state.bookingId ?? referenceBooking)
}

export function teamFor(state: AppState, page: string) {
  if (state.team) {
    const team = state.team
    if (team.closed) return team
    const tx = state.transactions?.find((t) => t.id === team.bookingId)
    const court = tx?.kind === 'court' ? tx.slot : isCurrent(team, state) ? state.booking : undefined
    if (court) {
      const status = tx?.status ?? state.status
      if (status === 'cancelled' || status === 'transferred') return closeTeam(team)
      if (status === 'rescheduled' || status === 'extended') {
        const suggested = team.suggested?.includes(court.day + ' ' + court.start + ':00')
          ? undefined
          : team.suggested
        const fee = tx?.total ?? state.bookingTotal ?? court.hours * hourlyRate(court)
        const next = { ...team, court, fee, suggested }
        if (!suggested && team.suggested) {
          next.roster = team.roster.map((m) =>
            m.id === (team.proposedBy ?? team.guest) ? { ...m, reply: 'waiting' } : m,
          )
          next.proposedBy = undefined
        }
        return fee === team.fee ? next : rebalance(next, next.roster)
      }
    }
    return team
  }
  // Allow the original prototype states to open directly in a fresh tab.
  const team = newTeam(state, ['F3-1t', 'F3-2t', 'F3-3t', 'F3-4t'].includes(page) || state.treat)
  team.id = 'sample'
  const { share } = totals(team)
  if (['F3-4', 'F3-4a', 'F3-4b', 'F3-4t', 'F3-4full'].includes(page)) {
    team.roster = team.roster.map((m) =>
      page === 'F3-4full' || team.guest === m.id ? { ...m, reply: 'yes', paid: share } : m,
    )
  }
  if (page === 'F3-4v') {
    team.suggested = state.proposedTimes.length ? state.proposedTimes : ['週四 12/17 20:00']
  }
  if (page === 'F3-off' || ['cancelled', 'transferred', 'pending'].includes(state.status))
    return closeTeam(team)
  return team
}

export function teamPage(team: Team) {
  if (team.closed) return 'F3-off'
  if (team.suggested?.length) return 'F3-4v'
  const { settled, pending } = totals(team)
  if (team.treat) return 'F3-4t'
  return settled ? 'F3-4full' : pending ? 'F3-4-pre' : 'F3-4'
}

export function saveTeam(state: AppState, team: Team): Partial<AppState> {
  const done = !team.closed && !team.accomplished && totals(team).settled
  return {
    team: done ? { ...team, accomplished: true } : team,
    groupPage: teamPage(team),
    treat: team.treat,
    partySize: team.roster.length + 1,
    proposedTimes: team.suggested ?? [],
    formedGroups: state.formedGroups + Number(done),
  }
}
