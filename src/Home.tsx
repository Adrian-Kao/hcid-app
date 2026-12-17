import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Clock3,
  Search,
  MapPin,
  Heart,
  BookOpen,
  Activity,
} from 'lucide-react'
import { useApp } from './appState'
import { Button, Card, Screen } from './ui'
import { Filters } from './DiscoveryControls'
import { isCourtSport } from './venueData'
import { courtCount, hourLabel } from './schedule'
import { Mascot } from './Mascot'
import { Greeting } from './Companion'

export default function Home() {
  const { page, state, go } = useApp()
  const empty = page === 'F1-1e' || state.status === 'cancelled'
  const { chosenSport, booking, workouts, weeklyGoal } = state
  const goal = weeklyGoal * 4
  const court = isCourtSport(chosenSport)
  const slot = { ...state.slot, sport: court ? chosenSport : state.slot.sport }
  const count = courtCount(slot)
  function next() {
    go(!court ? 'P3' : state.waiting ? 'F1-2w' : 'F1-2', { slot })
  }
  return (
    <Screen notify tab="home" className="home-v3">
      <Greeting />
      <Card className="home-book">
        <h2>
          {!court
            ? '來上一堂' + chosenSport + '課吧！'
            : empty
              ? '想約哪一天？'
              : slot.day +
                ' ' +
                hourLabel(slot.start) +
                '，' +
                (count ? '還有 ' + count + ' 場。' : '已額滿。')}
        </h2>
        <button
          className="row home-search"
          onClick={() => go('P1', { searchOptions: { ...state.searchOptions, text: '', area: '' } })}
        >
          <Search size={18} />
          搜尋場館或運動
        </button>
        <Filters />
        <Button onClick={next}>
          {court ? '找時段' : '查看課程'}
          <ArrowRight size={20} />
        </Button>
      </Card>
      <div className="home-shortcuts">
        <button onClick={() => go('F1-2cal')}>
          <CalendarDays />
          兩週週曆
        </button>
        <button onClick={() => go('P3')}>
          <BookOpen />
          找課程
        </button>
        <button onClick={() => go('favorites')}>
          <Heart />
          收藏場館
        </button>
      </div>
      {empty ? (
        <Card className="home-empty">
          <div className="row">
            <Mascot pose="rest" interactive size={80} />
            <b>
              你這週還沒有預約。
              <br />
              要看看附近的空場嗎？
            </b>
          </div>
          <Button variant="secondary" onClick={() => go('P1')}>
            看看附近場館
          </Button>
        </Card>
      ) : (
        <Card
          className="home-last"
          onClick={() =>
            go('F1-2', { slot: { ...booking, hours: 1 }, chosenSport: booking.sport || '羽球' })
          }
        >
          <div className="between">
            <p className="row small bold muted">
              <Clock3 size={15} />
              上次約的
            </p>
            <span className="row small accent bold">
              再約一次
              <ChevronRight size={15} />
            </span>
          </div>
          <h2>{booking.venue}</h2>
          <p className="row muted small">
            <MapPin size={14} />
            {booking.sport || '羽球'}・{booking.day.slice(0, 2)} {hourLabel(booking.start)}
          </p>
        </Card>
      )}
      <button className="home-goal" onClick={() => go('records')}>
        <span className="row bold small">
          <Activity size={17} />
          本月運動
        </span>
        <span className="goal-line">
          <i style={{ width: Math.min((workouts.length / goal) * 100, 100) + '%' }} />
        </span>
        <b>
          {workouts.length} / {goal} 次
        </b>
        <ChevronRight size={15} />
      </button>
    </Screen>
  )
}
