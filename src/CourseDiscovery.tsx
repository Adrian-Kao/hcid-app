import { Asset } from './Asset'
import { useState } from 'react'
import { Bell, Check, ChevronRight, MapPin, UserRound } from 'lucide-react'
import { useApp } from './appState'
import { Button, Card, Screen, Sheet } from './ui'
import { Mascot } from './Mascot'
import { courses } from './courses'
import { courseConflict, hasEnrollment, places } from './payments'
import { isCourtSport } from './venueData'

function CourseAction({ index, detail = false }: { index: number; detail?: boolean }) {
  const { state, go, update } = useApp()
  const [warning, warn] = useState('')
  function register() {
    const conflict = courseConflict(state, index)
    if (conflict) return warn(conflict)
    go('P4c', { course: index, coursePayment: true, holdUntil: 0 })
  }
  if (hasEnrollment(state, index))
    return (
      <Button variant="plain" onClick={() => go('F1-6')}>
        已報名・查看預約
      </Button>
    )
  if (!places(state, index))
    return (
      <>
        <Button
          variant="secondary"
          aria-pressed={state.notifyYoga}
          onClick={() => update({ notifyYoga: !state.notifyYoga })}
        >
          {state.notifyYoga ? '✓ 已開啟報名通知' : '開放報名時通知我'}
        </Button>
        {state.notifyYoga && (
          <div role="status" className="row small muted">
            <Bell size={16} />
            有人釋出名額時，會在通知中心提醒你。
          </div>
        )}
      </>
    )
  return (
    <>
      <Button variant={detail ? 'primary' : 'plain'} onClick={register}>
        {detail ? '報名這堂課 →' : '報名'}
      </Button>
      {warning && (
        <Sheet onClose={() => warn('')}>
          <div className="row">
            <Mascot pose="shock" size={66} />
            <h2>這個時間已有安排</h2>
          </div>
          <p>{warning}</p>
          <Button onClick={() => go('F1-6')}>看我的預約</Button>
          <Button variant="plain" onClick={() => warn('')}>
            看看其他課程
          </Button>
        </Sheet>
      )}
    </>
  )
}

function Level({ index }: { index: number }) {
  const { go } = useApp()
  const course = courses[index]
  return (
    <div className="row">
      <span className="muted" aria-label={'難度 ' + course.level}>
        {'★'.repeat(course.level)}
        {'☆'.repeat(3 - course.level)}
      </span>
      <button
        className="exp-help muted"
        aria-label={course.name + '難度說明'}
        onClick={() => go('P4c-info', { course: index, coursePayment: true, holdUntil: 0 })}
      >
        <Asset src="./assets/a0167117611121d9.svg" alt="" />?
      </button>
    </div>
  )
}

export function Courses() {
  const { go, state } = useApp()
  const initialSport = isCourtSport(state.chosenSport) ? '全部' : state.chosenSport
  const [area, setArea] = useState(state.slot.venue)
  const [sport, setSport] = useState(initialSport)
  const [openOnly, toggle] = useState(false)
  const choices = [...new Set(courses.map((c) => c.venue))]
  const subset = courses
    .map((c, index) => ({ ...c, index }))
    .filter(
      (c) =>
        (!area || c.venue === area) &&
        (sport === '全部' || sport === c.sport) &&
        (!openOnly || places(state, c.index)),
    )
  return (
    <Screen title={(area || '臺北市') + ' 課程'} back="F1-1" tab="home" className="exp-list">
      <div className="between">
        <div className="exp-chips">
          <button
            className="chip"
            onClick={() =>
              go('F1-2', {
                chosenSport: state.slot.sport || '羽球',
                slot: { ...state.slot, venue: area || state.slot.venue },
              })
            }
          >
            場地
          </button>
          <span className="chip active">課程</span>
        </div>
        <select
          aria-label="選擇上課場館"
          value={area}
          className="dis-venue-select"
          onChange={(e) => setArea(e.target.value)}
        >
          <option value="">所有場館</option>
          {choices.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      <div className="exp-chips">
        {['全部', '羽球', '瑜伽', '游泳', '健身'].map((s) => (
          <button
            key={s}
            className={'chip' + (sport === s ? ' active' : '')}
            aria-pressed={sport === s}
            onClick={() => setSport(s)}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="between muted small">
        <span>{subset.length} 堂課程</span>
        <button className="row" aria-pressed={openOnly} onClick={() => toggle(!openOnly)}>
          <span className={'dis-tick' + (openOnly ? ' active' : '')}>
            {openOnly && <Check size={13} />}
          </span>
          只看可報名
        </button>
      </div>
      {!subset.length && (
        <Card className="dis-empty">
          <Mascot pose="search" size={96} interactive />
          <h3>這裡暫時沒有符合的課程</h3>
          <p className="small muted">換個場館，或看看其他運動。</p>
          <Button
            variant="secondary"
            onClick={() => {
              if (!area) setSport('全部')
              setArea('')
              toggle(false)
            }}
          >
            查看全市課程
          </Button>
        </Card>
      )}
      {subset.map((c) => (
        <Card key={c.name} className="exp-course">
          <div className="row dis-course-top">
            <button
              className="exp-course-name bold"
              onClick={() => go('course-info', { course: c.index, courseSource: 'P3' })}
            >
              {c.name}
            </button>
            <Level index={c.index} />
          </div>
          {!area && (
            <div className="row muted">
              <MapPin size={16} />
              {c.venue}
            </div>
          )}
          <div className="row muted">
            <Asset src="./assets/d56994b0a4503fbc.svg" alt="" />
            {c.time.slice(1)}・共 {c.count} 堂
          </div>
          <div className="row muted">
            <Asset src="./assets/a5f589976ad8b132.svg" alt="" />
            {c.teacher}
          </div>
          <div className="row muted">
            <Asset src="./assets/d02bb758cdf46c2c.svg" alt="" />
            名額
            <b className={places(state, c.index) ? 'accent' : ''}>
              {places(state, c.index) ? '剩 ' + places(state, c.index) + ' 名' : '⊖ 額滿'}
            </b>
            <strong>${c.price.toLocaleString('en-US')}</strong>
          </div>
          <div className="row dis-course-actions">
            <button
              className="row accent bold"
              onClick={() => go('course-info', { course: c.index, courseSource: 'P3' })}
            >
              課程詳情
              <ChevronRight size={15} />
            </button>
            <CourseAction index={c.index} />
          </div>
        </Card>
      ))}
    </Screen>
  )
}

export function CourseInfo() {
  const { go, state } = useApp()
  const index = state.course
  const c = courses[index]
  const available = places(state, index)
  return (
    <Screen title="課程詳情" tab="home" back={state.courseSource} className="exp-list dis-course-info">
      <div className="dis-course-image">
        <Asset src={c.photo} alt={c.sport + '場地示意'} />
        <span className="caption">場館示意</span>
      </div>
      <div className="between">
        <h2>{c.name}</h2>
        <Level index={index} />
      </div>
      <div className="between">
        <p className="muted">
          {c.count} 堂　<b className="accent">${c.price.toLocaleString('en-US')}</b>
        </p>
        <b className={available ? 'accent' : 'muted'}>
          {available ? '剩 ' + available + ' 名' : '⊖ 額滿'}
        </b>
      </div>
      <CourseAction index={index} detail />
      <Card>
        <h3>上課時間與地點</h3>
        <p className="row small">
          <Asset src="./assets/d56994b0a4503fbc.svg" alt="" />
          {c.time}・{c.start} 開課
        </p>
        <button
          className="row small"
          onClick={() => go('P2', { slot: { ...state.slot, venue: c.venue }, venueSource: 'P1' })}
        >
          <MapPin size={16} />
          {c.venue}・{c.studio}
          <ChevronRight size={15} />
        </button>
        <h3>課程介紹</h3>
        <p className="muted">{c.description}</p>
        <h3>課前準備</h3>
        <p className="muted">{c.supplies}</p>
      </Card>
      <Card>
        <div className="row">
          <span className="dis-avatar">
            <UserRound size={19} />
          </span>
          <h3>{c.teacher}</h3>
        </div>
        <p className="muted">{c.aboutTeacher}</p>
      </Card>
      <p className="small muted">第一堂開課前 3 天可全額退費，之後依剩餘堂數退費。</p>
    </Screen>
  )
}
