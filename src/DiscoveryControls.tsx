import { useState } from 'react'
import { X, Check } from 'lucide-react'
import { useApp, type Slot } from './appState'
import { Button, Sheet } from './ui'
import { dates, dayLabel, hourLabel, periods, periodFor, closedDay } from './schedule'
import { venues, sports, isCourtSport } from './venueData'

export function Count({ value }: { value: number }) {
  return value ? (
    <span aria-label={'剩餘 ' + value + ' 場'} className="exp-count">
      {value}
    </span>
  ) : (
    <span className="muted small">⊖ 額滿</span>
  )
}

export function FilterSheet({
  dismiss,
  search = false,
  suggested,
}: {
  dismiss: (sport?: string) => void
  search?: boolean
  suggested?: string
}) {
  const { state, go, update, page } = useApp()
  const { slot, chosenSport, searchOptions } = state
  const [sport, setSport] = useState(
    suggested || (!search && page.startsWith('F1-2') ? slot.sport || '羽球' : chosenSport),
  )
  const [area, setArea] = useState(search ? searchOptions.area : slot.venue.slice(0, 2))
  const [day, setDay] = useState(slot.day)
  const [start, setStart] = useState(slot.start)
  const [onlyOpen, setOpen] = useState(searchOptions.available)
  const court = isCourtSport(sport)
  const period = periodFor(start)
  const next: Slot = {
    ...slot,
    venue: area ? area + '運動中心' : slot.venue,
    day,
    start,
    hours: 1,
    sport: court ? sport : slot.sport,
  }
  const closed = !!area && court && closedDay(next)
  function reset() {
    setSport('羽球')
    setDay('週三 12/16')
    setStart(20)
    setArea(search ? '' : '大安')
    setOpen(false)
  }
  function apply() {
    const changes = {
      slot: next,
      chosenSport: sport,
      searchOptions: { ...searchOptions, text: '', area: search ? area : '', available: onlyOpen },
    }
    dismiss(sport)
    if (search || page === 'F1-1' || page === 'F1-1e') update(changes)
    else go(court ? 'F1-2' : 'P3', changes)
  }
  return (
    <Sheet className="dis-filter" onClose={dismiss}>
      <div className="between">
        <h2>{search ? '進階篩選' : '調整條件'}</h2>
        <button aria-label="關閉篩選" onClick={() => dismiss()}>
          <X size={21} />
        </button>
      </div>
      <div className="dis-filter-body">
        <b>想做什麼運動？</b>
        <div className="dis-choice">
          {sports.map((s) => (
            <button key={s} aria-pressed={sport === s} onClick={() => setSport(s)}>
              {s}
            </button>
          ))}
        </div>
        {!court && <p className="small muted">{sport}開放課程報名，實際時間以各班開課日為準。</p>}
        {court && (
          <>
            <b>日期</b>
            <div className="dis-choice dis-choose-day">
              {dates.map((n) => (
                <button
                  key={n}
                  aria-pressed={day === dayLabel(n)}
                  aria-label={dayLabel(n)}
                  onClick={() => setDay(dayLabel(n))}
                >
                  <span>{dayLabel(n)[1]}</span>
                  {n}
                </button>
              ))}
            </div>
            <b>時段</b>
            <div className="dis-choice">
              {periods.map((p) => (
                <button key={p.name} aria-pressed={period === p} onClick={() => setStart(p.hours[0])}>
                  {p.name}
                </button>
              ))}
            </div>
            <div className="dis-choice dis-hour">
              {period.hours.map((h) => (
                <button key={h} aria-pressed={start === h} onClick={() => setStart(h)}>
                  {hourLabel(h)}
                </button>
              ))}
            </div>
          </>
        )}
        <b>行政區</b>
        <div className="dis-choice dis-area">
          {search && (
            <button aria-pressed={!area} onClick={() => setArea('')}>
              不限
            </button>
          )}
          {venues.map((v) => (
            <button key={v.area} aria-pressed={area === v.area} onClick={() => setArea(v.area)}>
              {v.area}
            </button>
          ))}
        </div>
        {search && (
          <button
            className="row dis-only"
            role="checkbox"
            aria-checked={onlyOpen}
            onClick={() => setOpen(!onlyOpen)}
          >
            <span>{onlyOpen && <Check size={16} />}</span>只顯示{court ? '可預約場館' : '可報名課程'}
          </button>
        )}
        {closed && (
          <p role="status" className="accent small">
            大安羽球場 12/20 維修，請改選其他日期或區域。
          </p>
        )}
      </div>
      <div className="row">
        <button className="bold muted" onClick={reset}>
          重設
        </button>
        <Button disabled={closed} onClick={apply}>
          {search ? '查看結果' : court ? '套用條件' : '查看課程'}
        </Button>
      </div>
    </Sheet>
  )
}

export function Filters() {
  const { go, state, page } = useApp()
  const [editing, edit] = useState(false)
  const sport = page.startsWith('F1-2') ? state.slot.sport || '羽球' : state.chosenSport
  const court = isCourtSport(sport)
  return (
    <>
      <div className="row exp-filters small bold">
        {court && <button onClick={() => go('F1-2cal')}>{state.slot.day}</button>}
        <button onClick={() => edit(true)}>{sport}</button>
        <button onClick={() => edit(true)}>{court ? periodFor(state.slot.start).name : '課程'}</button>
        <button onClick={() => edit(true)}>{state.slot.venue.slice(0, 2)}區</button>
      </div>
      {editing && <FilterSheet dismiss={() => edit(false)} />}
    </>
  )
}
