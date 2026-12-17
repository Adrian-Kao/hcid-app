import { useState } from 'react'
import { ChevronLeft, ChevronRight, Check, CalendarDays } from 'lucide-react'
import { useApp, defaultSlot, type Slot } from './appState'
import { Button, Card, Screen, Sheet } from './ui'
import { Count, Filters } from './DiscoveryControls'
import {
  dates,
  dayLabel,
  courtCount,
  periods,
  periodFor,
  hourLabel,
  courtName,
  hourlyRate,
  closedDay,
  justTaken,
} from './schedule'
import { Mascot } from './Mascot'
import { courtConflict } from './payments'
import { venues } from './venueData'

function range(slot: Slot) {
  return hourLabel(slot.start) + '–' + hourLabel(slot.start + slot.hours)
}

function Calendar() {
  const { go, state } = useApp()
  const slot = state.slot
  const [period, choose] = useState(periodFor(slot.start))
  return (
    <Screen
      title={slot.venue.slice(0, 2) + (slot.sport || '羽球') + '・兩週週曆'}
      back="F1-2"
      tab="home"
      className="exp-list"
    >
      <div className="exp-chips">
        {periods.map((p) => (
          <button
            key={p.name}
            className={'chip' + (period === p ? ' active' : '')}
            aria-pressed={period === p}
            onClick={() => choose(p)}
          >
            {p.name}
          </button>
        ))}
      </div>
      <Card className="exp-calendar">
        <div className="caption muted bold">
          <span>日期</span>
          {period.hours.map((hour) => (
            <span key={hour}>{hourLabel(hour)}</span>
          ))}
        </div>
        {dates.map((day) => {
          const choice = { ...slot, day: dayLabel(day), hours: 1 }
          const closed = closedDay(choice)
          return (
            <button
              key={day}
              disabled={closed}
              aria-pressed={slot.day === choice.day}
              onClick={() =>
                go('F1-2', {
                  slot: {
                    ...choice,
                    start: period.hours.includes(slot.start) ? slot.start : period.hours[0],
                  },
                })
              }
            >
              <span>{choice.day.slice(1)}</span>
              {period.hours.map((start) => {
                const count = courtCount({ ...choice, start })
                return (
                  <b
                    key={start}
                    className={count ? '' : 'muted'}
                    aria-label={hourLabel(start) + (closed ? '維修' : count ? '可約' : '額滿')}
                  >
                    {closed ? '—' : count ? '●' : '⊖'}
                  </b>
                )
              })}
            </button>
          )
        })}
      </Card>
      <p className="small muted">
        ● 可約　⊖ 額滿　— 暫停開放
        <br />
        {closedDay({ ...slot, day: dayLabel(20) }) && (
          <>
            12/20 大安羽球場燈具維修。
            <br />
          </>
        )}
        每週一 0:00 開放兩週後的時段。
      </p>
    </Screen>
  )
}

function useCheckout() {
  const { state, go } = useApp()
  const [message, setMessage] = useState('')
  const checkout = (slot: Slot) => {
    const conflict = courtConflict(state, slot)
    if (conflict) return setMessage(conflict)
    go(slot.hours === 2 ? 'F1-3-2h' : state.waiting ? 'F1-3w' : 'F1-3', {
      slot,
      chosenSport: slot.sport || '羽球',
      holdUntil: 0,
      promoted: false,
      coursePayment: false,
      coupon: undefined,
      couponFor: undefined,
    })
  }
  const warning = message ? (
    <Sheet onClose={() => setMessage('')}>
      <div className="row">
        <Mascot pose="shock" size={68} />
        <h2>這個時間已有安排</h2>
      </div>
      <p>{message}</p>
      <Button onClick={() => go('F1-6')}>查看我的預約</Button>
      <Button variant="plain" onClick={() => setMessage('')}>
        再選其他時段
      </Button>
    </Sheet>
  ) : null
  return { checkout, warning }
}

function Alternatives() {
  const { state, page, go, back } = useApp()
  const { checkout, warning } = useCheckout()
  const lost = page === 'F1-2x'
  const slot = state.slot
  const hours = lost ? 2 : 1
  const other = venues.find((v) => v.name !== slot.venue && courtCount({ ...slot, venue: v.name }) > 0)
  const suggested = periodFor(slot.start).hours.filter(
    (start) => start !== slot.start && courtCount({ ...slot, start }) > 0,
  )
  const options = lost
    ? [19, 20]
    : suggested
        .sort((a, b) => Math.abs(a - slot.start) - Math.abs(b - slot.start))
        .slice(0, 2)
        .sort((a, b) => a - b)
  const wait = state.waitSlot ?? { ...defaultSlot, start: 19 }
  const same =
    state.waiting &&
    wait.day === slot.day &&
    wait.venue === slot.venue &&
    wait.start === slot.start &&
    courtName(slot) === courtName(wait)
  return (
    <Sheet className="exp-alternatives">
      <span className="exp-handle" />
      <div className="row">
        <Mascot pose="shock" size={60} interactive />
        <h2>
          {lost
            ? '18:00 剛被別人約走了'
            : '⊖ ' + slot.day.slice(0, 2) + ' ' + hourLabel(slot.start) + ' 約滿了'}
        </h2>
        <button className="small bold accent" onClick={back}>
          關閉
        </button>
      </div>
      <p className="muted">
        {lost ? (
          <>
            差一點！剛剛有人先付款。
            <br />
            場長幫你找了其他選擇。
          </>
        ) : (
          <>這場已經滿了，可以換場館、換時間或加入候補。</>
        )}
      </p>
      {other && (
        <>
          <b>其他間</b>
          <button
            className="row exp-option"
            onClick={() => checkout({ ...slot, venue: other.name, hours })}
          >
            <b>{other.name}</b>
            <span className="small muted">{lost ? '18:00–20:00' : hourLabel(slot.start)}</span>
            <Count value={courtCount({ ...slot, venue: other.name })} />
          </button>
        </>
      )}
      {!!options.length && (
        <>
          <b>其他時段</b>
          <div className="row">
            {options.map((start) => (
              <button
                className="between exp-option"
                key={start}
                disabled={lost && start === 19}
                onClick={() => checkout({ ...slot, start, hours: 1 })}
              >
                <b>{hourLabel(start)}</b>
                <Count value={courtCount({ ...slot, start })} />
              </button>
            ))}
          </div>
        </>
      )}
      {!lost && (
        <>
          <div className="exp-rule" />
          {state.waiting ? (
            <>
              <h3>{same ? '你已在候補名單中' : '你正在候補其他時段'}</h3>
              <p className="small muted">
                {same
                  ? '目前第 ' + (state.waitRank ?? 3) + ' 位。'
                  : '一次可候補一場，想換時間可以先取消原本的候補。'}
              </p>
              <Button variant="secondary" onClick={() => go('F1-6-wait')}>
                查看候補
              </Button>
            </>
          ) : (
            <>
              <h3>還是想要 {hourLabel(slot.start)}？</h3>
              <Button
                variant="secondary"
                onClick={() =>
                  go('F2-2', {
                    waitSlot: { ...slot, hours: 1 },
                    waiting: true,
                    waitRank: 3,
                    waitCancelled: false,
                    waitExpired: false,
                  })
                }
              >
                加入候補
              </Button>
              <p className="small muted">
                目前第 3 位。
                <br />
                若有人取消會為你保留 15 分鐘並通知，不會自動扣款。
              </p>
            </>
          )}
        </>
      )}
      {warning}
    </Sheet>
  )
}

function Times() {
  const { state, page, update, go } = useApp()
  const { checkout, warning } = useCheckout()
  const multi = page === 'F1-2m'
  const waiting = page === 'F1-2w' || (!multi && state.waiting)
  const slot = state.slot
  const day = Number(slot.day.split('/')[1])
  const [duration, setDuration] = useState<1 | 2 | null>(null)
  const [offset, move] = useState(Math.max(0, Math.min(9, dates.indexOf(day) - 2)))
  const period = periodFor(slot.start)
  const starts =
    multi && !period.hours.includes(slot.start + 1) ? [...period.hours, slot.start + 1] : period.hours
  const closed = closedDay(slot)
  const selection = { ...slot, hours: 2 }
  const select = (start: number) => {
    const choice = { ...slot, start, hours: 1 }
    if (!courtCount(choice)) return go('F2-1', { slot: choice })
    if (multi) return go('F1-2', { slot: choice })
    if (justTaken(choice)) return go('F1-2x', { slot: choice })
    if (duration === 2) return go('F1-2m', { slot: { ...choice, hours: 2 } })
    if (duration === null && start === 21 && courtCount({ ...slot, start: 20 }))
      return go('F1-2m', { slot: { ...slot, start: 20, hours: 2 } })
    checkout(choice)
  }
  function chooseDay(n: number) {
    const changes = { slot: { ...slot, day: dayLabel(n), hours: 1 } }
    if (multi) go('F1-2', changes)
    else update(changes)
  }
  const rank = state.waitRank ?? 3
  return (
    <Screen title={slot.venue + ' ' + (slot.sport || '羽球')} tab="home" notify back="F1-1">
      {waiting && (
        <Card className="exp-wait" onClick={() => go('F1-6-wait')}>
          <b>候補中 第 {rank} 位</b>
          <p>
            你在{state.waitSlot?.day.slice(0, 2) ?? '週三'} {hourLabel(state.waitSlot?.start ?? 19)}{' '}
            候補第 {rank} 位。
          </p>
        </Card>
      )}
      <div className="exp-filter-box">
        <Filters />
        <div className="between">
          <button className="muted" onClick={() => go('P3')}>
            場地　／　課程
          </button>
          <button className="row small accent bold" onClick={() => go('F1-2cal')}>
            <CalendarDays size={15} />
            看兩週週曆 →
          </button>
        </div>
      </div>
      <div className="exp-slots">
        <div className="row exp-days">
          <button
            aria-label="前幾天"
            disabled={offset === 0}
            onClick={() => move(Math.max(0, offset - 5))}
          >
            <ChevronLeft size={16} />
          </button>
          {dates.slice(offset, offset + 5).map((n) => (
            <button
              key={n}
              aria-pressed={n === day}
              disabled={closedDay({ ...slot, day: dayLabel(n) })}
              onClick={() => chooseDay(n)}
            >
              {dayLabel(n)[1]} {n}
            </button>
          ))}
          <button
            aria-label="後幾天"
            disabled={offset === 9}
            onClick={() => move(Math.min(9, offset + 5))}
          >
            <ChevronRight size={16} />
          </button>
        </div>
        {!multi && (
          <div className="between">
            <span className="small muted">每小時 ${hourlyRate(slot)}</span>
            <div className="exp-chips">
              {([1, 2] as const).map((n) => (
                <button
                  className={'chip' + (n === duration ? ' active' : '')}
                  key={n}
                  onClick={() => setDuration(n === duration ? null : n)}
                  aria-pressed={n === duration}
                >
                  {n === 1 ? '單小時' : '連續 2 小時'}
                </button>
              ))}
            </div>
          </div>
        )}
        {closed ? (
          <Card className="dis-empty">
            <Mascot pose="rest" size={90} interactive />
            <h3>今天暫停開放</h3>
            <p>場館正在維修，請改選其他日期。</p>
          </Card>
        ) : (
          starts.map((start) => {
            const choice = { ...slot, start, hours: 1 }
            const count = courtCount(choice)
            const chosen = multi && start >= slot.start && start < slot.start + 2
            const limit = multi && !chosen && !!count
            const incomplete = duration === 2 && count > 0 && !courtCount({ ...slot, start: start + 1 })
            return (
              <button
                key={start}
                className={'exp-slot row' + (!count ? ' full' : '') + (chosen ? ' chosen' : '')}
                disabled={limit || incomplete}
                onClick={() => select(start)}
              >
                <b>{range({ ...choice, hours: duration === 2 && count && !incomplete ? 2 : 1 })}</b>
                <span>{courtName(slot)}</span>
                {chosen ? (
                  <span className="row small">
                    <Check size={14} />
                    已選
                  </span>
                ) : limit || incomplete ? (
                  <span className="small">{limit ? '⊘ 超過上限' : '無法連約'}</span>
                ) : (
                  <Count value={count} />
                )}
              </button>
            )
          })
        )}
        {!multi && !closed && (
          <p className="caption muted exp-updated">
            {duration === 2
              ? '選擇開始時間，額滿時段可單獨候補。'
              : '更新於 ' + (waiting ? '09:41' : '14:32')}
          </p>
        )}
      </div>
      {multi && (
        <Card className="exp-pair">
          <div className="between bold">
            {range(selection)}・2 小時<span className="accent">${hourlyRate(slot) * 2}</span>
          </div>
          <p className="exp-note muted">每人每次最多連續 2 小時。點一下已選時段即可重選。</p>
          <Button onClick={() => checkout(selection)}>確認 →</Button>
        </Card>
      )}
      {warning}
    </Screen>
  )
}

export default function Slots() {
  const { page } = useApp()
  if (page === 'F1-2cal') return <Calendar />
  if (page === 'F1-2x' || page === 'F2-1') return <Alternatives />
  return <Times />
}
