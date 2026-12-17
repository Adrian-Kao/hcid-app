import { Asset } from './Asset'
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react'
import { timeRange, useApp } from './appState'
import { Mascot, PaymentStage, Confetti } from './Mascot'
import { CardPicker, CouponPicker } from './Wallet'
import {
  activate,
  cardLabel,
  clock,
  commitBooking,
  commitCourse,
  courseConflict,
  courtConflict,
  currentCourse,
  currentCourt,
  ledger,
  money,
  pendingHere,
  places,
  quote,
  release,
  useRemaining,
} from './payments'
import { courtName, hourlyRate } from './schedule'
import { courses } from './courses'
import { Button, Card, Modal, QR, Screen } from './ui'
import './checkout.css'

const icons = {
  venue: './assets/c149514a2a2f666d.svg',
  time: './assets/d56994b0a4503fbc.svg',
  card: './assets/4b588d91e052f4df.svg',
  ticket: './assets/cffb6602b5a7ec48.svg',
  teacher: './assets/a5f589976ad8b132.svg',
  people: './assets/d02bb758cdf46c2c.svg',
}

function Detail({ icon, children }: { icon: keyof typeof icons; children: ReactNode }) {
  return (
    <div className="row pay-detail">
      <Asset src={icons[icon]} alt="" />
      {children}
    </div>
  )
}

function Steps({ result }: { result?: 'paid' | 'onsite' }) {
  const { go } = useApp()
  return (
    <>
      <div className="row caption muted pay-steps" aria-label="預約進度">
        ✓ 選時段 <span />
        {result === 'onsite' ? '✓ 保留' : result ? '✓ 確認付款' : '② 確認付款'}
        <span /> ③ 結果
      </div>
      {!result && (
        <button className="pay-leave accent bold" onClick={() => go('EXIT')}>
          離開預約
        </button>
      )}
    </>
  )
}

function Hold({ left }: { left: number }) {
  const {
    state: { promoted },
  } = useApp()
  const duration = promoted ? 900 : 600
  const description = promoted
    ? '候補輪到你了，留到 21:17。15 分鐘內付款就約成。'
    : '10 分鐘內付款即預約成功'
  return (
    <div className={'row pay-hold' + (left <= 60 ? ' pay-urgent' : '')}>
      <div className="pay-ring" role="timer" aria-label="保留時間">
        <Asset alt="" src="./assets/0e2e6e720d4dcbde.svg" />
        <Asset
          alt=""
          src="./assets/34c7e6045b2db719.svg"
          style={{ '--remaining-angle': `${(360 * left) / duration}deg` } as CSSProperties}
        />
        {clock(left)}
      </div>
      <div>
        <h3>{left ? '○ 已保留' : '保留已到期'}</h3>
        <p className="small">
          {left ? (left <= 60 ? '剩下不到 1 分鐘，付款後才算完成喔。' : description) : '請重新選擇時段'}
        </p>
      </div>
    </div>
  )
}

function BookingSummary() {
  const { state, page } = useApp()
  const { slot } = state
  const [expanded, setExpanded] = useState(page === 'F1-3d')
  const { gross, discount, total, coupon } = quote(state, 'court')
  return (
    <Card className="pay-card">
      <p className="muted bold small">預約摘要</p>
      <h2 className="row">
        {slot.venue} <span>{courtName(slot)}</span>
      </h2>
      <div className="pay-text">
        {slot.day}　{timeRange(slot)}
      </div>
      <button className="between" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
        <span className="muted small">
          場地費／{slot.hours} 小時　明細 {expanded ? '▲' : '▼'}
        </span>
        <span className="pay-total">{money(total)}</span>
      </button>
      {expanded && (
        <button className="pay-breakdown muted" onClick={() => setExpanded(false)}>
          <span className="between">
            場地費　{slot.hours} 小時 × {money(hourlyRate(slot))}
            <span>{money(gross)}</span>
          </span>
          <span className="between">
            手續費<span>$0</span>
          </span>
          <span className="between">
            {coupon?.label ?? '折抵優惠'}
            <span>{discount ? '−' + money(discount) : '無'}</span>
          </span>
          <strong className="between">
            總額<span>{money(total)}</span>
          </strong>
          <span className="bold">收起明細 ▲</span>
        </button>
      )}
      <CouponPicker kind="court" />
    </Card>
  )
}

function Method({
  selected,
  choose,
  children,
}: {
  selected: boolean
  choose?: () => void
  children: string
}) {
  return (
    <button className="pay-method" aria-pressed={selected} onClick={choose}>
      <span aria-hidden="true">{selected ? '◉' : '○'} </span>
      {children}
    </button>
  )
}

function BookingBlocked({ message, expired = false }: { message: string; expired?: boolean }) {
  const { state, go } = useApp()
  return (
    <Screen title={expired ? '保留已到期' : '預約提醒'} back="F1-6" tab="bookings">
      <Card className="pay-blocked">
        <Mascot pose={expired ? 'sad' : 'shock'} size={110} interactive />
        <h2>{expired ? '時段已釋出' : '這個時間有安排了'}</h2>
        <p className="muted">{message}</p>
        <Button
          onClick={() =>
            go(
              expired && state.promoted ? 'F2-4' : 'F1-2',
              expired ? release(state, true) : { holdUntil: 0 },
            )
          }
        >
          {expired && state.promoted ? '查看候補狀態' : '重新選擇時段'}
        </Button>
        <Button
          variant="plain"
          onClick={() => go('F1-6', expired ? release(state, true) : { holdUntil: 0 })}
        >
          查看我的預約
        </Button>
      </Card>
    </Screen>
  )
}

function CourtCheckout() {
  const { state, page, update, go } = useApp()
  const { slot, waiting, waitSlot, promoted, holdUntil } = state
  const { total } = quote(state, 'court')
  const conflict = courtConflict(state, slot, pendingHere(state)?.id)
  const line = page === 'F1-3L'
  const onsite = page === 'F1-3c'
  const showWait = page === 'F1-3w' || (waiting && !promoted)
  const [initialDeadline] = useState(() => Date.now() + (promoted ? 900_000 : 582_000))
  const deadline = holdUntil || initialDeadline
  const left = useRemaining(deadline)

  useEffect(() => {
    if (!holdUntil && !conflict) update({ holdUntil: deadline })
  }, [deadline, holdUntil, update, conflict])
  if (conflict) return <BookingBlocked message={conflict} />
  if (!left)
    return <BookingBlocked expired message="時間到了，場長已把這個時段讓給下一位。這筆預約沒有扣款。" />

  function confirm() {
    if (Date.now() >= deadline) {
      go(promoted ? 'F2-4' : 'F1-2', release(state, true))
    } else if (onsite) {
      go('F1-5c', commitBooking(state, 'onsite'))
    } else if (line) {
      go('F1-4L')
    } else if (page === 'F1-3s') {
      go('F1-4s')
    } else {
      go(slot.hours === 2 ? 'F1-4-2h' : 'F1-4')
    }
  }

  return (
    <Screen className="pay-checkout" title="作伙來溫動" headerExtra={<Steps />}>
      {showWait && (
        <Card className="pay-wait muted small">
          <span className="bold">候補中 第 {state.waitRank ?? 3} 位</span>
          <p>
            你在{waitSlot?.day.slice(0, 2) ?? '週三'} {waitSlot?.start ?? 19}:00 候補第{' '}
            {state.waitRank ?? 3} 位。約這一場後候補仍保留，有位子時，再由你決定要不要換。
          </p>
        </Card>
      )}
      <Hold left={left} />
      {left <= 60 && (
        <div className="row pay-hurry">
          <Mascot pose="wait" size={52} interactive />
          <b>最後倒數，記得確認付款！</b>
        </div>
      )}
      <BookingSummary />
      <Card className="pay-card">
        <div className="between pay-heading">
          <h3>付款方式</h3>
          <span className="caption muted">開始前 24 小時可免費取消</span>
        </div>
        <Method selected={!line && !onsite} choose={() => go('F1-3', {}, true)}>
          {cardLabel(state.card)}
        </Method>
        <CardPicker onChoose={() => go('F1-3', {}, true)} />
        <Method selected={line} choose={() => go('F1-3L', {}, true)}>
          LINE Pay
        </Method>
        <Method selected={onsite} choose={() => go('F1-3c', {}, true)}>
          現場付款（限 15 分鐘內報到）
        </Method>
        <Button onClick={confirm}>{onsite ? '保留時段，現場付款' : '確認並付款 ' + money(total)}</Button>
        {!onsite && (
          <Button variant="plain" onClick={() => go('F1-6p', commitBooking(state, 'pending'))}>
            先保留，晚點再付
          </Button>
        )}
      </Card>
    </Screen>
  )
}

function ExitConfirm() {
  const { back, go, state } = useApp()
  return (
    <Modal className="pay-modal">
      <h2>{state.promoted ? '放棄這次候補嗎？' : '要離開預約嗎？'}</h2>
      <p className="muted">離開的話，這個時段會讓給別人。</p>
      <Button onClick={back}>繼續預約</Button>
      <Button variant="secondary" onClick={() => go('F1-2', release(state))}>
        讓出時段
      </Button>
    </Modal>
  )
}

function Processing() {
  const { page, state, go } = useApp()
  const line = page === 'F1-4L'
  const interrupted = page === 'F1-4s'
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (interrupted) {
        go('F1-Ex', {}, true)
      } else if (line) {
        // The LINE Pay failure scenario jumps ahead to 07:15 on the hold clock.
        const holdUntil =
          state.coursePayment || state.promoted
            ? state.holdUntil
            : Math.min(state.holdUntil || Infinity, Date.now() + 435_000)
        go('F1-E', { holdUntil }, true)
      } else if (page === 'F1-4c') {
        go('P5c', commitCourse(state), true)
      } else {
        go(page === 'F1-4-2h' ? 'F1-5-2h' : 'F1-5', commitBooking(state, 'paid'), true)
      }
    }, 2600)
    return () => window.clearTimeout(timeout)
  }, [go, interrupted, line, page, state])
  return (
    <Modal className="pay-modal pay-progress" onClose={null}>
      <PaymentStage duration={2600} method={line ? 'LINE Pay' : '信用卡'} />
    </Modal>
  )
}

function Failed() {
  const { page, state, go } = useApp()
  const interrupted = page === 'F1-Ex'
  const left = useRemaining(state.holdUntil)
  const retry = () => go(state.coursePayment ? 'P4c' : 'F1-3', { coursePayment: false }, true)
  return (
    <Modal className="pay-modal pay-failure" onClose={retry}>
      <Mascot pose="error" size={88} interactive />
      <h2 className="row" role="alert">
        <Asset src="./assets/59920d367de5dbe2.svg" alt="" />
        {interrupted ? '系統暫時中斷' : '付款未完成，尚未扣款'}
      </h2>
      <p className="bold">
        {interrupted ? (
          <>
            付款沒有完成，也沒有扣款。
            <br />
            時段先幫你留到 20:52。
          </>
        ) : state.coursePayment ? (
          '請回到課程報名頁重新付款。'
        ) : (
          `你的時段還留著，剩 ${clock(left)}。`
        )}
      </p>
      <Button onClick={retry}>{interrupted ? '重新付款' : '換一種付款方式'}</Button>
      {interrupted && (
        <Button variant="plain" onClick={() => go('F1-6p', commitBooking(state, 'pending'))}>
          先保留，晚點再付
        </Button>
      )}
    </Modal>
  )
}

function DifficultyInfo() {
  const { go } = useApp()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const current = dialog.current!
    current.showModal()
    return () => current.close()
  }, [])
  return (
    <dialog
      className="layer pay-info"
      ref={dialog}
      aria-labelledby="difficulty-title"
      onCancel={(event) => {
        event.preventDefault()
        go('P4c', {}, true)
      }}
    >
      <button className="pay-dismiss" aria-label="關閉難度說明" onClick={() => go('P4c', {}, true)} />
      <div className="pay-levels">
        <p id="difficulty-title" className="bold">
          課程難度說明
        </p>
        <div>
          <b>★☆☆ 新手友善</b>
          <br />
          <span className="muted">沒有經驗也能輕鬆參加</span>
        </div>
        <div>
          <b>★★☆ 有點基礎</b>
          <br />
          <span className="muted">適合接觸過、想再進步的人</span>
        </div>
        <div>
          <b>★★★ 進階挑戰</b>
          <br />
          <span className="muted">適合經驗豐富、想挑戰自己的人</span>
        </div>
      </div>
    </dialog>
  )
}

function CourseCheckout() {
  const { state, page, go, update } = useApp()
  const course = courses[state.course]
  const info = page === 'P4c-info'
  const line = page === 'F1-3L'
  const confirm = () => go(line ? 'F1-4L' : 'F1-4c', { coursePayment: line })
  const conflict = courseConflict(state, state.course)
  const { discount, total } = quote(state, 'course')
  const remaining = places(state, state.course)
  return (
    <Screen title={`報名${course.name}`} back="P3" tab="home" className="pay-course">
      <Card className="pay-course-info">
        <div className="row">
          <h3>{course.name}</h3>
          <span className="muted">
            {'★'.repeat(course.level)}
            {'☆'.repeat(3 - course.level)}
          </span>
          <button
            className="pay-level-button muted"
            aria-label="課程難度說明"
            aria-haspopup="dialog"
            onClick={() => go('P4c-info', { coursePayment: false }, true)}
          >
            ?
          </button>
        </div>
        <Detail icon="time">
          {course.time}・{course.start} 開課
        </Detail>
        <Detail icon="teacher">{course.teacher}</Detail>
        <Detail icon="people">
          名額 <strong className="accent">{remaining ? '剩 ' + remaining + ' 名' : '額滿'}</strong>
        </Detail>
      </Card>
      <Card className="pay-course-fees">
        <div className="between">
          {course.count} 堂課程費<strong>${course.price.toLocaleString('en-US')}</strong>
        </div>
        {info ? (
          <div className="muted small">付款方式　{cardLabel(state.card)}</div>
        ) : remaining && !conflict ? (
          <CouponPicker kind="course" />
        ) : null}
        {!!discount && (
          <div className="between">
            <span>折抵後總額</span>
            <strong className="accent">{money(total)}</strong>
          </div>
        )}
        <div className="muted">第一堂開課前 3 天可全額退費；之後依堂數退費。</div>
      </Card>
      {!info && conflict ? (
        <Card>
          <div className="row">
            <Mascot pose="shock" size={58} interactive />
            <b>{conflict}</b>
          </div>
          <Button onClick={() => go('F1-6')}>查看我的預約</Button>
          <Button variant="plain" onClick={() => go('P3')}>
            選其他課程
          </Button>
        </Card>
      ) : !info && !remaining ? (
        <Button variant="secondary" onClick={() => update({ notifyYoga: !state.notifyYoga })}>
          {state.notifyYoga ? '✓ 已開啟報名通知' : '開放報名時通知我'}
        </Button>
      ) : info ? (
        <>
          <Button onClick={confirm}>確認報名並付款</Button>
          <DifficultyInfo />
        </>
      ) : (
        <Card className="pay-card">
          <h3>付款方式</h3>
          <Method selected={!line} choose={() => go('P4c', { coursePayment: false }, true)}>
            {cardLabel(state.card)}
          </Method>
          <CardPicker onChoose={() => go('P4c', { coursePayment: false }, true)} />
          <Method selected={line} choose={() => go('F1-3L', { coursePayment: true }, true)}>
            LINE Pay
          </Method>
          <Button onClick={confirm}>確認報名並付款</Button>
        </Card>
      )}
    </Screen>
  )
}

function ReceiptNumber({ code }: { code: string }) {
  const [message, setMessage] = useState('')
  const number = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(''), 2000)
    return () => window.clearTimeout(timer)
  }, [message])
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setMessage('已複製')
    } catch {
      if (number.current) window.getSelection()?.selectAllChildren(number.current)
      setMessage('請手動複製')
    }
  }
  return (
    <Detail icon="ticket">
      <span ref={number}>{code}</span>
      <button className="pay-copy" onClick={copy} aria-label="複製編號">
        <Asset src="./assets/ea58f4fd3e8ff4aa.svg" alt="" />
      </button>
      <span className="caption muted" role="status">
        {message}
      </span>
    </Detail>
  )
}

function SuccessTitle({ onsite, course }: { onsite?: boolean; course?: boolean }) {
  if (onsite) return <h1 className="pay-badge pay-onsite">時段已保留</h1>
  return (
    <div className="between pay-banner">
      <h1 className="pay-badge row">
        <Asset alt="" src="./assets/21bb640310984936.svg" />
        {course ? '報名完成！' : '預約完成！'}
      </h1>
      <Mascot pose="success" size={84} interactive />
      <Confetti />
    </div>
  )
}

function CourseSuccess() {
  const { go, state } = useApp()
  const index = state.enrolledCourse ?? state.course
  const course = courses[index]
  const tx = currentCourse(state, index)
  if (!tx)
    return (
      <Screen title="報名資訊" back="F1-6" tab="bookings">
        <Card>
          <h3>這筆報名已取消</h3>
          <Button onClick={() => go('P6-ledger')}>查看付款與退款</Button>
        </Card>
      </Screen>
    )
  const [day, time] = course.time.split(' ')
  return (
    <Screen tab="home">
      <SuccessTitle course />
      <Card className="pay-receipt pay-enrollment">
        <Detail icon="venue">
          {course.name}・{course.venue}
        </Detail>
        <Detail icon="time">
          <div>
            {course.time}・共 {course.count} 堂<br />
            第一堂 {course.start}（{day.slice(-1)}）{time.split('–')[0]}
          </div>
        </Detail>
        <Detail icon="card">已付 {money(tx.total)}</Detail>
        <ReceiptNumber code={tx.id} />
      </Card>
      <Button onClick={() => go('P6-course', activate(tx))}>查看報名資訊</Button>
      <Button variant="secondary" onClick={() => go('F1-6')}>
        查看我的預約
      </Button>
    </Screen>
  )
}

function BookingSuccess() {
  const { page, go, state } = useApp()
  const { booking, calendar } = state
  const tx = currentCourt(state)
  const onsite = tx?.method === '現場付款'
  const twoHours = booking.hours === 2
  const added = calendar || page === 'F1-5k' || page === 'F1-5k2'
  const price = tx?.total ?? 0
  useEffect(() => {
    if (page !== 'F1-5k') return
    const timer = window.setTimeout(() => go('F1-5k2', {}, true), 2500)
    return () => window.clearTimeout(timer)
  }, [go, page])
  if (!tx || tx.status === 'cancelled' || tx.status === 'pending')
    return (
      <Screen title="預約狀態" tab="bookings" back="F1-6">
        <Card>
          <h3>{tx?.status === 'pending' ? '還沒完成付款' : '預約已取消'}</h3>
          <Button onClick={() => go('F1-6')}>查看我的預約</Button>
        </Card>
      </Screen>
    )
  return (
    <Screen className="pay-success" headerExtra={<Steps result={onsite ? 'onsite' : 'paid'} />}>
      <SuccessTitle onsite={onsite} />
      <Card className="pay-receipt">
        <Detail icon="venue">
          {booking.venue}・{courtName(booking)}
        </Detail>
        <Detail icon="time">
          <span>
            {booking.day}　<span className="pay-range">{timeRange(booking)}</span>
          </span>
          <button
            disabled={added}
            onClick={() =>
              go(
                'F1-5k',
                {
                  calendar: true,
                  transactions: ledger(state).map((t) =>
                    t.id === tx.id ? { ...t, calendar: true } : t,
                  ),
                },
                true,
              )
            }
            className={`pay-calendar${added || twoHours || onsite ? ' pay-wide' : ''}`}
          >
            {added ? '✓ 已加入行事曆' : '加入行事曆'}
          </button>
        </Detail>
        <Detail icon="card">
          {onsite ? (
            <span className="pay-due">
              現場付 ${price}・請在 {booking.start - 1}:45 前到櫃台
            </span>
          ) : (
            `已付 $${price}`
          )}
        </Detail>
        <ReceiptNumber code={tx.id} />
      </Card>
      <Card className="pay-entry">
        <QR />
        <div>
          <p className="bold">入場 QR Code</p>
          <p className="small muted">到櫃台或場地口掃此碼</p>
        </div>
      </Card>
      <div className="pay-text bold">要找人一起嗎？</div>
      <div className="pay-invite">
        <button onClick={() => go('F3-1', { treat: false })}>是</button>
        <button onClick={() => go(twoHours ? 'F1-6-2h' : 'F1-6')}>否</button>
      </div>
      {page === 'F1-5k' && (
        <div role="status" className="pay-toast">
          已加入行事曆：{booking.day} {booking.start}:00 {booking.venue.replace('運動中心', '')}
          {booking.sport ?? '羽球'}
        </div>
      )}
    </Screen>
  )
}

export default function Checkout() {
  const { page, state } = useApp()
  if (page === 'EXIT') return <ExitConfirm />
  if (page === 'F1-E' || page === 'F1-Ex') return <Failed />
  if (page.startsWith('F1-4')) return <Processing />
  if (page.startsWith('F1-5')) return <BookingSuccess />
  if (page.startsWith('P4c') || (page === 'F1-3L' && state.coursePayment)) return <CourseCheckout />
  if (page === 'P5c') return <CourseSuccess />
  return <CourtCheckout />
}
