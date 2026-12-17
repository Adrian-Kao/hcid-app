import { Asset } from './Asset'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { defaultSlot, timeRange, useApp, type AppState, type Slot } from './appState'
import { courses } from './courses'
import { Mascot, PaymentStage } from './Mascot'
import { Wallet, Ledger } from './Wallet'
import { courtName, hourlyRate } from './schedule'
import { closeTeam, isCurrent } from './groupState'
import {
  activate,
  amendBooking,
  cancelReceipt,
  clock,
  courtConflict,
  currentCourse,
  currentCourt,
  isExpired,
  isOnsite,
  ledger,
  money,
  slotLabel,
  useRemaining,
  type Transaction,
} from './payments'
import { Button, Card, QR, Screen, Sheet } from './ui'
import './bookings.css'

const defaultWaitSlot = { ...defaultSlot, start: 19 }

// Allow individual prototype frames to be opened directly in a fresh tab.
export function bookingPreview(page: string): Partial<AppState> {
  const changed = { ...defaultSlot, day: '週四 12/17' }
  switch (page.replace('-rules', '')) {
    case 'P6r2':
      return { slot: changed }
    case 'P6n':
      return { booking: changed, status: 'rescheduled' }
    case 'P6t2':
      return { status: 'transferred', recipient: '阿傑' }
    case 'P11f':
      return { booking: { ...defaultSlot, hours: 2 }, status: 'extended' }
    case 'F1-6-2h':
      return { booking: { ...defaultSlot, hours: 2 } }
    case 'F1-6p':
      return { status: 'pending', holdUntil: Date.now() + 582_000 }
    case 'F1-6x':
      return { status: 'cancelled' }
    case 'F1-6-wait-x':
      return { waitCancelled: true }
    case 'F1-6-wait-c':
    case 'F1-6-wait':
    case 'F2-2':
    case 'F2-3':
      return { waiting: true }
    case 'F2-3b':
    case 'F2-4':
      return { waitExpired: true }
    default:
      return {}
  }
}

const icons = {
  time: 'd56994b0a4503fbc',
  cost: '4b588d91e052f4df',
  ticket: 'cffb6602b5a7ec48',
  user: 'a5f589976ad8b132',
}

function dateTime(slot: Slot) {
  return `${slot.day}　${timeRange(slot)}`
}

function Line({ icon, children }: { icon: keyof typeof icons; children: ReactNode }) {
  return (
    <div className="row bk-line">
      <Asset alt="" src={`./assets/${icons[icon]}.svg`} />
      {children}
    </div>
  )
}

function Confirmed({ children = '已成立' }: { children?: ReactNode }) {
  return (
    <span className="bk-label">
      <Asset alt="" src="./assets/f7470f28b932b021.svg" />
      {children}
    </span>
  )
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="bk-notice" role="status">
      {children}
    </div>
  )
}

function TicketNumber({ ticket }: { ticket: string }) {
  const [message, setMessage] = useState('')
  const ticketRef = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(''), 1800)
    return () => window.clearTimeout(timer)
  }, [message])

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(ticket)
      setMessage('已複製預約編號')
    } catch {
      if (ticketRef.current) window.getSelection()?.selectAllChildren(ticketRef.current)
      setMessage('請手動複製預約編號')
    }
  }

  return (
    <Line icon="ticket">
      <span ref={ticketRef}>{ticket}</span>
      <button className="bk-copy" aria-label="複製預約編號" onClick={copyNumber}>
        <Asset alt="" src="./assets/ea58f4fd3e8ff4aa.svg" />
      </button>
      {message && <Notice>{message}</Notice>}
    </Line>
  )
}

function Reservation({ summary = false, tx }: { summary?: boolean; tx: Transaction }) {
  const { go, state } = useApp()
  const left = useRemaining(tx.holdUntil)
  if (tx.kind !== 'court') return null
  const { status, recipient, slot } = tx
  const pending = status === 'pending'
  const twoHours = slot.hours === 2 && status === 'paid'
  const expired = isExpired(tx)
  const payment = pending
    ? expired
      ? '未扣款'
      : '待付款 ' + money(tx.total) + '・剩 ' + clock(left)
    : (tx.method === '現場付款' ? '現場付款' : '已付') + ' ' + money(tx.total)
  function open() {
    if (expired) go('F1-2', { slot, holdUntil: 0, promoted: false })
    else if (pending)
      go('F1-3', {
        ...activate(tx),
        slot,
        holdUntil: tx.holdUntil ?? 0,
        promoted: !!tx.promoted,
        coursePayment: false,
        couponFor: undefined,
      })
    else go(status === 'transferred' ? 'P6t2' : status === 'rescheduled' ? 'P6n' : 'P6', activate(tx))
  }
  return (
    <Card className="bk-reservation">
      {pending ? (
        <span className="bk-label bk-pending">{expired ? '保留已逾期' : '◆ 待付款'}</span>
      ) : (
        <Confirmed />
      )}
      <h2>{tx.label}</h2>
      <Line icon="time">{tx.time}</Line>
      <Line icon="cost">{payment}</Line>
      <TicketNumber ticket={tx.id} />
      {status === 'transferred' && (
        <Line icon="user">
          <span className="small bold accent">
            使用人：{recipient}（由{state.nickname}轉讓）
          </span>
        </Line>
      )}
      {summary && twoHours && <button className="bk-body" aria-label="查看預約詳情" onClick={open} />}
      {summary ? (
        <Button
          variant="secondary"
          className={twoHours ? 'bk-ticket' : 'bk-open'}
          onClick={twoHours ? () => go('F1-5-2h', { ...activate(tx), slot }) : open}
        >
          {expired
            ? '重新選擇時段'
            : pending
              ? '去付款'
              : status === 'transferred'
                ? '查看轉讓資訊'
                : '出示 QR Code'}
        </Button>
      ) : (
        <button className="small accent bold" onClick={() => go('P6-refund', { transactionId: tx.id })}>
          查看費用明細 →
        </button>
      )}
    </Card>
  )
}

function WaitCard({ canCancel = false }: { canCancel?: boolean }) {
  const { go, state } = useApp()
  const waitSlot = state.waitSlot ?? defaultWaitSlot
  const rank = state.waitRank ?? 3
  return (
    <Card>
      <div className="between">
        <span className="bk-label bk-wait" aria-live="polite">
          候補中 第 {rank} 位
        </span>
        {canCancel && <Mascot pose="wait" size={72} interactive />}
      </div>
      <h2>{slotLabel(waitSlot)}</h2>
      <Line icon="time">{dateTime(waitSlot)}</Line>
      <Line icon="cost">等待通知中（通知後保留 15 分鐘）</Line>
      {canCancel && (
        <>
          <ol className="bk-queue" aria-label="候補進度">
            {['第 3 位', '第 2 位', '第 1 位', '輪到你'].map((item, i) => (
              <li key={item} className={i <= 3 - rank ? 'active' : ''}>
                {item}
              </li>
            ))}
          </ol>
          <Button variant="plain" onClick={() => go('F1-6-wait-c')}>
            取消候補
          </Button>
        </>
      )}
    </Card>
  )
}

function Enrolled({ tx }: { tx: Transaction }) {
  const { go } = useApp()
  return (
    <Card>
      <Confirmed>報名成功</Confirmed>
      <h2>{tx.label}</h2>
      <Line icon="time">{tx.time}</Line>
      <Line icon="cost">已付 {money(tx.total)}</Line>
      <Button variant="secondary" onClick={() => go('P6-course', activate(tx))}>
        查看報名資訊
      </Button>
    </Card>
  )
}

function CoursePass() {
  const { state, go } = useApp()
  const [ask, show] = useState(false)
  const index = state.enrolledCourse ?? state.course
  const tx = currentCourse(state, index)
  const course = courses[index]
  const [weekday, time] = course.time.split(' ')
  const [month, day] = course.start.split('/').map(Number)
  return (
    <Screen title="報名資訊" tab="bookings" back="F1-6" className="bk-compact">
      {tx ? (
        <>
          <Card>
            <Confirmed>報名成功</Confirmed>
            <h2>{course.name}</h2>
            <p>
              {course.venue}・{course.studio}
            </p>
            <Line icon="time">
              {course.time}・共 {course.count} 堂
            </Line>
            <Line icon="user">{course.teacher}</Line>
            <Line icon="cost">已付 {money(tx.total)}</Line>
            <TicketNumber ticket={tx.id} />
          </Card>
          <Card className="bk-choice">
            <h3>上課日期</h3>
            <div className="bk-lessons">
              {Array.from({ length: course.count }, (_, i) => {
                const date = new Date(2026, month - 1, day + i * 7)
                return (
                  <div key={i}>
                    <span className="caption muted">第 {i + 1} 堂</span>
                    <b>
                      {date.getMonth() + 1}/{date.getDate()}
                    </b>
                  </div>
                )
              })}
            </div>
            <p className="small muted">
              {weekday} {time}，請攜帶{course.supplies}
            </p>
          </Card>
          <Button variant="plain" onClick={() => go('P6-refund', { transactionId: tx.id })}>
            查看付款明細
          </Button>
          <Button variant="secondary" onClick={() => show(true)}>
            取消報名
          </Button>
          {ask && (
            <Sheet onClose={() => show(false)} className="bk-sheet">
              <div className="row">
                <Mascot pose="check" size={68} interactive />
                <h2>確定取消報名？</h2>
              </div>
              <b>
                {tx.label}・共 {course.count} 堂
              </b>
              <p className="muted">
                示範情境為開課前 3 天，取消後將全額退回 {money(tx.total)} 到{tx.method}
                。名額會釋出給其他同學。
              </p>
              <Button onClick={() => go('P6-refund', cancelReceipt(state, tx), true)}>
                確認取消報名
              </Button>
              <Button variant="plain" onClick={() => show(false)}>
                保留報名
              </Button>
            </Sheet>
          )}
        </>
      ) : (
        <Card>
          <h3>目前沒有這堂課的報名紀錄</h3>
          <Button onClick={() => go('P3')}>找其他課程</Button>
        </Card>
      )}
    </Screen>
  )
}

function Upcoming() {
  const { go, page, state } = useApp()
  const items = ledger(state).filter((t) => t.status !== 'cancelled')
  const last = ledger(state).find((t) => t.id === state.transactionId)
  return (
    <>
      {items.map((t) =>
        t.kind === 'course' ? <Enrolled key={t.id} tx={t} /> : <Reservation key={t.id} summary tx={t} />,
      )}
      {state.notifyYoga && (
        <Card className="bk-choice">
          <div className="row">
            <Mascot pose={state.yogaOpen ? 'success' : 'wait'} size={65} interactive />
            <div>
              <b>{state.yogaOpen ? '晚間瑜伽釋出 1 個名額' : '晚間瑜伽・等待開放'}</b>
              <p className="small muted">{courses[2].time}</p>
            </div>
          </div>
          {state.yogaOpen && (
            <Button onClick={() => go('P4c', { course: 2, coursePayment: true })}>立即報名</Button>
          )}
          <Button variant="plain" onClick={() => go('F1-6', { notifyYoga: false })}>
            取消開放通知
          </Button>
        </Card>
      )}
      {!items.length && !state.notifyYoga && (
        <Card>
          <div className="bk-empty">
            <Mascot pose="rest" size={86} interactive />
            <p className="bold">
              你這週還沒有預約。
              <br />
              離你最近的三個中心都還有位子。
            </p>
          </div>
          <div className="bk-pair">
            <Button onClick={() => go('P1')}>看看</Button>
            <Button variant="plain" onClick={() => go('F1-1')}>
              先不要
            </Button>
          </div>
        </Card>
      )}
      {items.length === 1 && items[0].kind === 'court' && items[0].status === 'paid' && (
        <p className="bk-note muted">預約已成立，入場時請出示 QR Code。</p>
      )}
      {page === 'F1-6x' && last?.refund && (
        <>
          <Button variant="secondary" onClick={() => go('P6-refund')}>
            查看退款進度
          </Button>
          <Notice>已取消，退款 {money(last.total)} 處理中</Notice>
        </>
      )}
    </>
  )
}

function PastBookings() {
  const { state, go } = useApp()
  const past = ledger(state).filter((t) => t.status === 'cancelled' || isExpired(t))
  return (
    <>
      {past.map((t) => (
        <Card key={t.id}>
          <span className="bk-label bk-wait">{isExpired(t) ? '保留已逾期' : '已取消'}</span>
          <h2>{t.label}</h2>
          <Line icon="time">{t.time}</Line>
          <TicketNumber ticket={t.id} />
          <Button variant="secondary" onClick={() => go('P6-refund', { transactionId: t.id })}>
            {t.refund ? '查看退款進度' : '查看明細'}
          </Button>
        </Card>
      ))}
      {!past.length && (
        <Card className="wl-empty">
          <Mascot pose="rest" size={94} interactive />
          <h3>目前沒有過去紀錄</h3>
        </Card>
      )}
    </>
  )
}

function Waitlist() {
  const { state, page, go, overlay, update } = useApp()
  const rank = state.waitRank ?? 3
  useEffect(() => {
    if (!state.waiting || overlay) return
    const timer = window.setTimeout(
      () => {
        if (rank > 1) update({ waitRank: rank - 1 })
        else go('F2-3', {}, true)
      },
      rank === 1 ? 3000 : 2500,
    )
    return () => window.clearTimeout(timer)
  }, [go, overlay, state.waiting, rank, update])

  if (!state.waiting)
    return (
      <>
        <Card className="bk-no-wait">
          <Mascot pose="rest" size={76} interactive />
          <h3>目前沒有候補</h3>
          <p className="small muted">額滿的時段可以按「加入候補」，有人取消就通知你。</p>
          <Button variant="secondary" onClick={() => go('F1-2')}>
            去找時段
          </Button>
        </Card>
        {page === 'F1-6-wait-x' && <Notice>已取消候補</Notice>}
      </>
    )

  return (
    <>
      <WaitCard canCancel />
      <p className="bk-note muted">有人取消時，會從通知將您帶到此筆預約</p>
    </>
  )
}

function MyBookings() {
  const { page, go, state } = useApp()
  const [past, setPast] = useState(false)
  const wait = page.startsWith('F1-6-wait')
  const active = past ? 2 : wait ? 1 : 0
  const empty = wait ? !state.waiting : state.status === 'cancelled' && !state.enrolled

  function choose(index: number) {
    setPast(index === 2)
    if (index === 0 && wait) go('F1-6')
    if (index === 1 && !wait) {
      if (state.waitExpired) go('F2-4')
      else go('F1-6-wait', { waiting: !state.waitCancelled })
    }
  }

  return (
    <Screen tab="bookings">
      <p className="caption bold muted">你的下一場運動</p>
      <div className="between">
        <h1 className="bk-title">我的預約</h1>
        <button className="accent small bold" onClick={() => go('P6-ledger')}>
          付款與退款 →
        </button>
      </div>
      <nav className={`bk-tabs${empty ? ' bk-empty-tabs' : ''}`} aria-label="預約分頁">
        {['即將到來', '候補中', '過去紀錄'].map((label, index) => (
          <button
            key={label}
            aria-current={active === index ? 'page' : undefined}
            onClick={() => choose(index)}
          >
            {label}
          </button>
        ))}
      </nav>
      {past ? <PastBookings /> : wait ? <Waitlist /> : <Upcoming />}
    </Screen>
  )
}

function JoinedWaitlist() {
  const { go, state, update } = useApp()
  const selected = state.waitChannels ?? state.channels
  useEffect(() => {
    if (state.waitRank !== 3) update({ waitRank: 3 })
  }, [state.waitRank, update])
  function toggle(channel: string) {
    const waitChannels = selected.includes(channel)
      ? selected.filter((option) => option !== channel)
      : [...selected, channel]
    update({ waitChannels })
  }
  return (
    <Screen
      className="bk-joined"
      right={
        <button className="bk-home bold accent" onClick={() => go('F1-1')}>
          探索／預約
        </button>
      }
    >
      <div className="bk-joined-title">
        <h1 className="bk-title">已加入候補</h1>
        <Mascot pose="wait" size={80} interactive />
      </div>
      <WaitCard />
      <Card className="bk-channels">
        <h2>通知方式</h2>
        <div className="bk-options">
          {['推播', 'LINE', 'Email'].map((channel) => (
            <button
              key={channel}
              aria-pressed={selected.includes(channel)}
              onClick={() => toggle(channel)}
            >
              {selected.includes(channel) ? '✓' : '□'} {channel}
            </button>
          ))}
        </div>
        <p className="bk-note muted">輪到你後再決定要不要付款</p>
        <Button onClick={() => go('F1-6-wait')}>好，等通知</Button>
        <Button variant="plain" onClick={() => go('F1-2w')}>
          先去看其他時段
        </Button>
      </Card>
    </Screen>
  )
}

function WaitNotification() {
  const { go, page, state } = useApp()
  const waitSlot = state.waitSlot ?? defaultWaitSlot
  const expired = page === 'F2-3b'
  useEffect(() => {
    if (expired) return
    const timer = window.setTimeout(
      () => go('F2-3b', { waiting: false, waitExpired: true }, true),
      10000,
    )
    return () => window.clearTimeout(timer)
  }, [expired, go])

  function openNotification() {
    if (expired) go('F2-4')
    else
      go(
        'F1-3',
        {
          slot: waitSlot,
          promoted: true,
          holdUntil: state.promoted ? state.holdUntil : 0,
          coursePayment: false,
        },
        true,
      )
  }
  return (
    <main className="bk-lock">
      <h1>{expired ? '21:18' : '21:02'}</h1>
      <div>12 月 15 日　星期二</div>
      <Mascot pose={expired ? 'sad' : 'success'} size={108} interactive />
      <button className="bk-notification" onClick={openNotification}>
        <span className="bold">做伙來溫動</span>
        <span>
          <strong>
            {waitSlot.day.slice(0, 2)} {waitSlot.start}:00 {waitSlot.venue.slice(0, 2)}
            {courtName(waitSlot)}
            {expired ? '保留時間過了' : '有位子了'}
          </strong>
          ，<br />
          {expired ? '已讓給下一位，沒有扣款。' : '為您保留至 21:17'}
        </span>
        <span className="caption muted">{expired ? '點一下看其他選擇' : '點擊查看這筆候補或付款'}</span>
      </button>
      {!expired && (
        <button
          className="bk-pass-on"
          onClick={() =>
            go('F1-6-wait-x', {
              waiting: false,
              waitCancelled: true,
              waitExpired: false,
              waitRank: undefined,
              promoted: false,
            })
          }
        >
          放棄這次候補
        </button>
      )}
    </main>
  )
}

function WaitExpired() {
  const { go, state } = useApp()
  const slot = state.waitSlot ?? defaultWaitSlot
  const day = slot.day.slice(0, 2)
  return (
    <Screen tab="bookings" className="bk-compact bk-expired">
      <div className="between">
        <h1 className="bk-title">這次沒趕上</h1>
        <Mascot pose="sad" size={90} interactive />
      </div>
      <p className="bk-note muted">
        通知後 15 分鐘內沒有付款，{day} {slot.start}:00 的位子已經讓給下一位。這筆沒有扣款。
      </p>
      <Card className="bk-choice">
        <p className="bold">還想打{day}晚上？</p>
        <Button onClick={() => go('F1-2', { slot })}>看{day}其他時段</Button>
        <Button
          variant="secondary"
          onClick={() => go('F2-2', { waiting: true, waitExpired: false, waitCancelled: false })}
        >
          重新排 {slot.start}:00 候補（從最後開始）
        </Button>
      </Card>
    </Screen>
  )
}

function Cancellation({ disabled }: { disabled: boolean }) {
  const { page, go } = useApp()
  const showing = page.endsWith('-rules')
  const detail = page.replace('-rules', '')
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!showing || !panel.current) return
    panel.current.scrollIntoView({ block: 'nearest' })
    panel.current.focus({ preventScroll: true })
  }, [showing])

  return (
    <div className="bk-cancel">
      <Button variant="secondary" disabled={disabled} onClick={() => go('P6c')}>
        取消預約
      </Button>
      <button
        className="bk-help"
        aria-label="取消規則"
        aria-expanded={showing}
        onClick={() => go(`${detail}-rules`)}
      >
        <Asset alt="" src="./assets/6fb1bd51b695a2dd.svg" />?
      </button>
      {showing && (
        <>
          <button className="bk-mask" aria-label="關閉取消規則" onClick={() => go(detail, {}, true)} />
          <div
            className="bk-rules"
            ref={panel}
            role="dialog"
            tabIndex={-1}
            aria-label="取消規則"
            onKeyDown={(event) => {
              if (event.key === 'Escape') go(detail, {}, true)
            }}
          >
            <Asset alt="" src="./assets/fe8e60cc39b4237e.svg" />
            <strong>取消規則</strong>
            <p className="small muted">預約前一天 20:00 前取消全額退款，之後取消不退費。</p>
          </div>
        </>
      )}
    </div>
  )
}

function Details() {
  const { state, page, go } = useApp()
  const { status, booking, recipient } = state
  const tx = currentCourt(state)
  const changed = status === 'rescheduled'
  const transferred = status === 'transferred'
  const extended = status === 'extended'
  if (!tx || status === 'cancelled' || status === 'pending') return <MyBookings />

  return (
    <Screen tab="bookings" title="我的預約" back="F1-6" className="bk-compact">
      <Reservation tx={tx} />
      <Card className="bk-pass">
        <QR />
        <div>
          <p className="bold">入場 QR Code</p>
          <p className="small muted">{transferred ? `已轉給${recipient}` : '到櫃台或場地口掃此碼'}</p>
        </div>
      </Card>
      <div className="bk-pair bk-manage">
        <Button
          disabled={changed || transferred || extended}
          variant="secondary"
          onClick={() => go('P6r')}
        >
          {changed ? '已經改期' : '改期'}
        </Button>
        <Cancellation disabled={transferred || extended} />
      </div>
      {!transferred && !extended && (
        <Button
          variant="plain"
          onClick={() =>
            go(
              state.team && isCurrent(state.team, state) && !state.team.closed
                ? state.groupPage
                : 'F3-1',
            )
          }
        >
          {state.team && isCurrent(state.team, state) && !state.team.closed
            ? '查看我的揪團'
            : '找人一起運動'}
        </Button>
      )}
      {!changed && !transferred && !extended && (
        <Button variant="plain" onClick={() => go('P6t')}>
          轉讓給同伴
        </Button>
      )}
      <Button disabled={transferred} onClick={() => go(extended ? 'P11f' : 'P11')}>
        到場了？看現場狀況 →
      </Button>
      {changed && page.startsWith('P6n') && (
        <Notice>
          已改到{booking.day} {booking.start}:00
        </Notice>
      )}
      {transferred && page.startsWith('P6t2') && <Notice>已轉讓給{recipient}，他會收到通知</Notice>}
    </Screen>
  )
}

function ConfirmAction() {
  const { state, go, back, page } = useApp()
  const { booking } = state
  const { day, start, hours } = booking
  const tx = currentCourt(state)
  const team = state.team && !state.team.closed && isCurrent(state.team, state) ? state.team : undefined
  const [processing, pay] = useState(false)
  useEffect(() => {
    if (!processing) return
    const id = window.setTimeout(
      () => go('P11f', amendBooking(state, 'extended', { ...booking, hours: hours + 1 })),
      2600,
    )
    return () => window.clearTimeout(id)
  }, [processing, go, state, booking, hours])
  const leave = page === 'F1-6-wait-c'
  const extend = page === 'P11e'
  const waitSlot = state.waitSlot ?? defaultWaitSlot
  const title = leave
    ? `取消${waitSlot.day.slice(0, 2)} ${waitSlot.start}:00 的候補？`
    : extend
      ? `同一個場地 續打到 ${start + hours + 1}:00？`
      : `取消${day} ${start}:00 的預約？`

  function confirm() {
    if (leave) {
      go('F1-6-wait-x', { waiting: false, waitCancelled: true, waitExpired: false, waitRank: undefined })
    } else if (extend) {
      pay(true)
    } else if (tx) {
      go(isOnsite(state) ? 'F1-6' : 'F1-6x', {
        ...cancelReceipt(state, tx),
        ...(team && { team: closeTeam(team), groupPage: 'F3-off' }),
      })
    }
  }

  if (processing)
    return (
      <Sheet onClose={null} className="bk-sheet">
        <PaymentStage duration={2600} />
      </Sheet>
    )
  return (
    <Sheet className={`bk-sheet${!leave && !extend ? ' bk-refund' : ''}`}>
      <h2>{title}</h2>
      <p className="muted">
        {leave ? (
          '取消後，你的第 ' + (state.waitRank ?? 3) + ' 位會讓給下一個人。之後想再排，要從最後開始。'
        ) : extend ? (
          '每人最多續打一次'
        ) : (
          <>
            {!isOnsite(state) && tx && (
              <>
                {money(tx.total)} 將在 3–5 個工作天退回{tx.method}。
                <br />
              </>
            )}
            取消後，這個時段會先通知候補的人。{team && '這場揪團也會取消，同伴的分攤款將原路退回。'}
          </>
        )}
      </p>
      <Button onClick={confirm}>
        {leave ? '確認取消候補' : extend ? '確認並付款 ' + money(hourlyRate(booking)) : '確認取消'}
      </Button>
      <Button variant="plain" onClick={back}>
        先不要
      </Button>
    </Sheet>
  )
}

const times = [
  { day: '週三 12/16', start: 21, count: 4 },
  { day: '週四 12/17', start: 20, count: 1 },
  { day: '週四 12/17', start: 21, count: 3 },
  { day: '週五 12/18', start: 20, count: 2 },
]

function Reschedule() {
  const { state, go } = useApp()
  const { booking } = state
  return (
    <Screen tab="bookings" back="P6" title="改期" className="bk-compact bk-form">
      <h1>改到哪個時段？</h1>
      <p className="small muted">同一間場館、一樣 {booking.hours} 小時，費用相同就不用重新付款。</p>
      {times.map(({ day, start, count }) => {
        if (booking.day === day && booking.start === start) return null
        const slot = { ...booking, day, start }
        return (
          <button key={dateTime(slot)} className="bk-time" onClick={() => go('P6r2', { slot })}>
            <strong>{dateTime(slot)}</strong>
            <span className="muted">{slotLabel(slot)}</span>
            <span className="bk-available" aria-label={`剩餘 ${count} 場`}>
              {count}
            </span>
          </button>
        )
      })}
    </Screen>
  )
}

function ConfirmTime() {
  const { state, go } = useApp()
  const { booking, slot } = state
  const conflict = courtConflict(state, slot, state.bookingId)
  return (
    <Screen tab="bookings" back="P6r" title="改期" className="bk-compact bk-form">
      <Card className="bk-time-card muted">
        <span>原本</span>
        <strong>{dateTime(booking)}</strong>
      </Card>
      <div className="bk-arrow bold accent">↓</div>
      <Card className="bk-time-card bk-new-time">
        <span className="muted">改成</span>
        <strong>{dateTime(slot)}</strong>
        <p className="small muted">{slotLabel(slot)}</p>
      </Card>
      <p className="small muted">
        費用相同 {money(currentCourt(state)?.total ?? hourlyRate(slot) * slot.hours)}，不用重新付款。
        <br />
        改期後，原本的時段會先通知候補的人。
        <br />
        每筆預約可以改期一次。
      </p>
      {conflict ? (
        <Card>
          <b>{conflict}</b>
          <Button onClick={() => go('P6r')}>換個時段</Button>
        </Card>
      ) : (
        <Button onClick={() => go('P6n', amendBooking(state, 'rescheduled', slot))}>確認改期</Button>
      )}
      <Button className="bk-choose-again" variant="plain" onClick={() => go('P6r')}>
        再看看其他時段
      </Button>
    </Screen>
  )
}

function Transfer() {
  const { go, state } = useApp()
  const team = state.team && !state.team.closed && isCurrent(state.team, state) ? state.team : undefined
  const [recipient, setRecipient] = useState('阿傑')
  const [byLink, setByLink] = useState(false)
  return (
    <Screen tab="bookings" title="轉讓預約" back="P6" className="bk-compact bk-form">
      <h1>轉讓給誰？</h1>
      <p className="small muted">
        轉讓後由對方入場，你不用再付錢，也不會退款。對方會收到 LINE 通知和入場 QR Code。
        {team && '這場揪團也會取消，同伴的分攤款將原路退回。'}
      </p>
      <Card className="bk-choice">
        {['阿傑', '小雅', '老周'].map((name) => {
          const selected = recipient === name && !byLink
          return (
            <button
              className="between"
              aria-pressed={selected}
              key={name}
              onClick={() => {
                setByLink(false)
                setRecipient(name)
              }}
            >
              <span className={selected ? 'bold' : ''}>
                {selected ? '◉' : '○'}   {name}
              </span>
              <span className="muted caption">揪團同伴</span>
            </button>
          )
        })}
      </Card>
      <button
        className="small bold accent bk-link"
        onClick={() => setByLink(!byLink)}
        aria-expanded={byLink}
      >
        不在名單上？用連結轉給其他人
      </button>
      {byLink && (
        <Card>
          <p className="small muted">這是模擬轉讓，連結只供這台裝置預覽。</p>
          <input
            className="bk-url"
            readOnly
            aria-label="預覽連結"
            onFocus={(event) => event.target.select()}
            value={new URL('#P6t2', location.href).href}
          />
        </Card>
      )}
      <Button
        onClick={() =>
          go('P6t2', {
            ...amendBooking(state, 'transferred', state.booking, byLink ? '同伴' : recipient),
            ...(team && { team: closeTeam(team), groupPage: 'F3-off' }),
          })
        }
      >
        確認轉讓
      </Button>
    </Screen>
  )
}

const courts = [
  ['A', '使用中・已預約'],
  ['C', '空場'],
  ['D', '有人在打・查無預約'],
  ['E', '使用中・已預約'],
]

function OnSite() {
  const { state, go } = useApp()
  const { booking } = state
  const extended = state.status === 'extended'
  const end = booking.start + booking.hours
  const extension =
    end >= 22
      ? '場館將於 22:00 關閉，無法再續打。'
      : courtConflict(state, { ...booking, start: end, hours: 1 }, state.bookingId)
  const [reported, setReported] = useState<string[]>([])
  const [rules, setRules] = useState(false)
  return (
    <Screen tab="bookings" title={courtName(booking) + ' 現場'} back="P6" className="bk-compact">
      {extended ? (
        <Card>
          <Confirmed>已報到</Confirmed>
          <h2>{slotLabel(booking)}</h2>
          <Line icon="time">{timeRange(booking)}</Line>
          <Line icon="user">{state.nickname}（你）的預約</Line>
          <Line icon="cost">
            已續打到 {end}:00・已付 {money(hourlyRate(booking))}
          </Line>
        </Card>
      ) : (
        <Card className="bk-court">
          <strong>{slotLabel(booking)}</strong>
          <span>
            {timeRange(booking)}　{state.nickname}（你）的預約・已報到 ●✓
          </span>
          {extension ? (
            <span className="muted">{extension}</span>
          ) : (
            <>
              <span className="muted">
                {end}:00 起空場，可續打到 {end + 1}:00（剩 1 場）
              </span>
              <Button variant="secondary" onClick={() => go('P11e')}>
                續打一小時 →
              </Button>
            </>
          )}
        </Card>
      )}
      <Card className="bk-court">
        <b>其他{booking.sport === '桌球' ? '桌球桌' : '羽球場'}</b>
        {courts.map(([court, description]) => (
          <div className="between" key={court}>
            <b>{court} 場</b>
            <span className={court === 'D' ? 'accent' : 'muted'}>{description}</span>
          </div>
        ))}
      </Card>
      <Card className="bk-court bk-report">
        <b>看到問題？回報給櫃台</b>
        {['有人沒預約卻佔用場地', '名額和現場對不上'].map((label) => (
          <Button
            key={label}
            variant="secondary"
            disabled={reported.includes(label)}
            onClick={() => setReported([...reported, label])}
          >
            {reported.includes(label) ? '已回報' : label}
          </Button>
        ))}
        <span className="muted" role="status">
          {reported.length ? '已記錄回報（示範）。' : '回報後 10 分鐘內櫃台會回覆處理結果。'}
        </span>
      </Card>
      {extended ? (
        <Notice>已續打到 {end}:00</Notice>
      ) : (
        <>
          <Button variant="plain" onClick={() => setRules(!rules)}>
            公開規則與違規處理
          </Button>
          {rules && (
            <Card>
              <h3>場地使用規則</h3>
              <p className="small muted">
                請依預約時段使用場地，入場時出示 QR Code。遇到未預約占用或現場名額不符，可向櫃台回報。
              </p>
            </Card>
          )}
        </>
      )}
    </Screen>
  )
}

export default function Bookings() {
  const { page } = useApp()
  switch (page) {
    case 'P6-wallet':
      return <Wallet />
    case 'P6-ledger':
      return <Ledger />
    case 'P6-refund':
      return <Ledger detail />
    case 'P6-course':
      return <CoursePass />
    case 'F2-2':
      return <JoinedWaitlist />
    case 'F2-3':
    case 'F2-3b':
      return <WaitNotification />
    case 'F2-4':
      return <WaitExpired />
    case 'P6c':
    case 'P11e':
    case 'F1-6-wait-c':
      return <ConfirmAction />
    case 'P6r':
      return <Reschedule />
    case 'P6r2':
      return <ConfirmTime />
    case 'P6t':
      return <Transfer />
    case 'P11':
    case 'P11f':
      return <OnSite />
    default:
      return page.startsWith('P6') ? <Details /> : <MyBookings />
  }
}
