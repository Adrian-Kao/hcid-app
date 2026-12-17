import { Asset } from './Asset'
import { useEffect, useState, type ReactNode } from 'react'
import { useApp } from './appState'
import { Modal } from './ui'
import { PaymentStage } from './Mascot'
import { totals, type Member, type Team } from './groupState'

const icons = {
  time: 'd56994b0a4503fbc',
  location: '15adf61dfdfa3d4e',
  venue: 'c149514a2a2f666d',
  fee: '4b588d91e052f4df',
  user: 'a5f589976ad8b132',
  people: 'd02bb758cdf46c2c',
}

export function Info({ icon, children }: { icon: keyof typeof icons; children: ReactNode }) {
  return (
    <p className="group-info">
      <span>
        <Asset className={'group-icon-' + icon} src={'./assets/' + icons[icon] + '.svg'} alt="" />
      </span>
      <span>{children}</span>
    </p>
  )
}
export function Status({ text }: { text: string }) {
  const confirmed = ['已成立', '已付款', '要參加', '已付清', '已請客', '已代付'].includes(text)
  return (
    <span className={'group-badge ' + (confirmed ? '' : 'group-wait')}>
      {confirmed && <Asset src="./assets/f7470f28b932b021.svg" alt="" />}
      {text === '未回覆' && <Asset src="./assets/0699cae848629f7f.svg" alt="" />}
      {text}
    </span>
  )
}
export function Notice({ children }: { children: ReactNode }) {
  const [visible, show] = useState(true)
  useEffect(() => {
    const timer = window.setTimeout(() => show(false), 3000)
    return () => window.clearTimeout(timer)
  }, [])
  return visible ? (
    <div className="group-notice" role="status">
      {children}
    </div>
  ) : null
}

export function GroupTabs({ joined = false }: { joined?: boolean }) {
  const { state, go } = useApp()
  return (
    <div className="group-tabs">
      <button aria-pressed={!joined} onClick={() => joined && go(state.groupPage)}>
        我發起的
      </button>
      <button aria-pressed={joined} onClick={() => !joined && go('P8')}>
        我參加的
      </button>
    </div>
  )
}

export function memberStatus(team: Team, m: Member) {
  const { share } = totals(team)
  if (m.reply === 'no') return '這次不行'
  if (m.reply === 'waiting') return '未回覆'
  if (team.treat) return '要參加'
  if (m.sponsored) return '已代付'
  if (m.paid >= share) return '已付款'
  return m.paid ? '待補 $' + (share - m.paid) : '待付款'
}

export function Avatar({ name, tone = 0 }: { name: string; tone?: number }) {
  return (
    <span aria-hidden="true" className={'gp-avatar tone-' + (tone % 4)}>
      {Array.from(name).at(-1)}
    </span>
  )
}

export function Meter({ value, total, label }: { value: number; total: number; label: string }) {
  return (
    <div
      className="group-meter"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={value}
    >
      <div style={{ width: (value / total) * 100 + '%' }} />
    </div>
  )
}

export function GuestPayment({ onComplete }: { onComplete: () => void }) {
  const duration = 2300
  useEffect(() => {
    const timer = window.setTimeout(onComplete, duration)
    return () => window.clearTimeout(timer)
  }, [onComplete])
  return (
    <Modal className="gp-processing" onClose={null}>
      <PaymentStage method="信用卡" duration={duration} />
    </Modal>
  )
}
