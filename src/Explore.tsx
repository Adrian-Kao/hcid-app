import { Asset } from './Asset'
import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  ChevronRight,
  Clock3,
  Heart,
  LocateFixed,
  Search as SearchIcon,
  SlidersHorizontal,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import { useApp } from './appState'
import { Button, Card, Screen, Sheet } from './ui'
import { Mascot } from './Mascot'
import { courses } from './courses'
import { places } from './payments'
import Slots from './Slots'
import { Count, FilterSheet } from './DiscoveryControls'
import { closedDay, courtCount, hourLabel } from './schedule'
import {
  discoveryInitial,
  findVenue,
  isCourtSport,
  photos,
  sports,
  venues,
  type Venue,
} from './venueData'
import { VenueDetail, Reviews, Favorite, Crowd } from './VenueDetail'
import { Courses, CourseInfo } from './CourseDiscovery'
import './explore.css'
import './discovery.css'

const normalize = (input: string) => input.trim().replace(/台北市?|臺北市?|區|運動中心|\s/g, '')
const keyWords = ['羽球', '桌球', '游泳', '健身', '瑜伽', '大安']

function VenueRow({
  venue,
  sport,
  from,
  select,
}: {
  venue: Venue
  sport: string
  from: 'P1' | 'favorites' | 'venues'
  select?: () => void
}) {
  const { state, go } = useApp()
  const slot = { ...state.slot, venue: venue.name, sport, hours: 1 }
  return (
    <div className="dis-venue-row">
      <button
        className="card exp-result"
        onClick={() => {
          select?.()
          go('P2', { slot, chosenSport: sport, venueSource: from })
        }}
      >
        <Asset alt="" src={photos[venue.area === '大安' ? sport : venue.feature]} />
        <span className="dis-row-info">
          <span className="row">
            <b>{venue.name}</b>
            <span className="row">
              <Star size={12} fill="currentColor" />
              {venue.rating}
            </span>
          </span>
          <span className="row muted">
            交通約 {venue.minutes} 分鐘
            <Crowd level={venue.crowd} />
          </span>
        </span>
        {from !== 'favorites' &&
          (closedDay(slot) ? (
            <span className="caption muted">維修</span>
          ) : (
            <Count value={courtCount(slot)} />
          ))}
      </button>
      {from === 'favorites' && <Favorite venue={venue} />}
    </div>
  )
}

function Search() {
  const { go, state, update } = useApp()
  const { searchOptions: filter, recentSearches: recent } = state
  const [focused, focus] = useState(false)
  const [locationOpen, locate] = useState(false)
  const [loading, load] = useState(false)
  const [editing, edit] = useState(false)
  const [text, setText] = useState(filter.text || state.chosenSport)
  const [edited, setEdited] = useState(false)
  const term = normalize(text)
  const sport = sports.find((s) => term.includes(s))
  const courtSport = sport && isCourtSport(sport) ? sport : state.slot.sport || '羽球'
  const districtTerm = sport ? term.replace(sport, '').replace(/場|桌/g, '') : term
  const options = venues.filter((v) => !filter.area || v.area === filter.area)
  const results =
    sport && !isCourtSport(sport)
      ? []
      : options.filter((v) => {
          const slot = { ...state.slot, venue: v.name, sport: courtSport }
          return (
            (v.area + v.station + courtSport + '場').includes(districtTerm) &&
            (!filter.available || courtCount(slot) > 0)
          )
        })
  const matchingCourses = courses
    .map((c, i) => ({ ...c, index: i }))
    .filter((c) => {
      if (!term || (sport && isCourtSport(sport) && term === sport)) return false
      if (filter.area && !c.venue.startsWith(filter.area)) return false
      if (filter.available && !places(state, c.index)) return false
      return (
        (!sport || c.sport === sport) &&
        (normalize(c.venue + c.name + c.teacher).includes(districtTerm) || term === '課程')
      )
    })
  if (filter.order === 'near') results.sort((a, b) => a.minutes - b.minutes)
  if (filter.order === 'quiet') results.sort((a, b) => a.crowd - b.crowd)
  if (filter.order === 'rating') results.sort((a, b) => b.rating - a.rating)
  const count = results.length + matchingCourses.length

  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => load(false), 400)
    return () => clearTimeout(timer)
  }, [text, loading])

  function remember(q = text) {
    const value = q.trim()
    const history = value ? [value, ...recent.filter((s) => s !== value)].slice(0, 6) : recent
    update({ recentSearches: history, searchOptions: { ...filter, text: value } })
  }
  function choose(q: string) {
    setText(q)
    focus(false)
    setEdited(true)
    remember(q)
    load(true)
  }
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    choose(text)
    e.currentTarget.querySelector('input')?.blur()
  }
  function clear() {
    setText('羽球')
    update({
      searchOptions: discoveryInitial.searchOptions,
      chosenSport: '羽球',
      slot: { ...state.slot, sport: '羽球', day: '週三 12/16', start: 20 },
    })
    focus(false)
    setEdited(false)
  }
  return (
    <Screen
      title="找場館"
      back="F1-1"
      tab="home"
      className="exp-list"
      right={
        <button className="row small accent bold" onClick={() => go('favorites')}>
          <Heart size={16} />
          收藏
        </button>
      }
    >
      <form onSubmit={handleSubmit} className="row">
        <div className="dis-search">
          <SearchIcon className="muted" size={18} />
          <input
            type="search"
            aria-label="搜尋場館或運動"
            value={text}
            maxLength={32}
            onFocus={(e) => {
              focus(true)
              setEdited(false)
              e.target.select()
            }}
            onChange={(e) => {
              setText(e.target.value)
              setEdited(true)
              focus(true)
              load(Boolean(e.target.value))
            }}
            placeholder="搜尋場館或運動"
            className="exp-query"
          />
          {text && (
            <button
              type="button"
              aria-label="清除關鍵字"
              onClick={(e) => {
                setText('')
                focus(true)
                load(false)
                e.currentTarget.form?.querySelector('input')?.focus()
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>
        <button
          type="button"
          className="row dis-advanced"
          onClick={() => {
            edit(true)
            focus(false)
          }}
        >
          <SlidersHorizontal size={15} />
          篩選
        </button>
      </form>
      {focused && (!edited || !text) ? (
        <Card className="dis-suggestions">
          <button className="row accent bold" onClick={() => locate(true)}>
            <LocateFixed size={17} />
            從目前位置找附近場館
          </button>
          <div className="between">
            <b>最近搜尋</b>
            {recent.length > 0 && (
              <button className="row small muted" onClick={() => update({ recentSearches: [] })}>
                <Trash2 size={14} />
                清除紀錄
              </button>
            )}
          </div>
          {recent.length ? (
            recent.map((s) => (
              <button className="row small" onClick={() => choose(s)} key={s}>
                <Clock3 size={15} />
                {s}
              </button>
            ))
          ) : (
            <p className="small muted">搜尋過的關鍵字會留在這裡。</p>
          )}
          <div className="row">
            <Mascot pose="search" size={62} interactive />
            <div>
              <b>大家都在找</b>
              <p className="small muted">選個地點或運動，場長幫你找。</p>
            </div>
          </div>
          <div className="exp-chips">
            {keyWords.map((s) => (
              <button key={s} className="chip" onClick={() => choose(s)}>
                {s}
              </button>
            ))}
          </div>
          <button className="small accent bold" onClick={() => focus(false)}>
            收起搜尋建議
          </button>
        </Card>
      ) : (
        <>
          <div className="exp-chips dis-sort">
            <button className="chip active" onClick={() => edit(true)}>
              {sport && !isCourtSport(sport)
                ? sport + '課程'
                : state.slot.day + ' ' + hourLabel(state.slot.start)}
            </button>
            {filter.area && (
              <button className="chip active" onClick={() => edit(true)}>
                {filter.area}區
              </button>
            )}
            {filter.available && (
              <button className="chip active" onClick={() => edit(true)}>
                有空位
              </button>
            )}
            {results.length > 0 &&
              (['near', 'quiet', 'rating'] as const).map((order) => (
                <button
                  key={order}
                  className={'chip' + (order === filter.order ? ' active' : '')}
                  aria-pressed={filter.order === order}
                  onClick={() =>
                    update({
                      searchOptions: { ...filter, order: order === filter.order ? 'default' : order },
                    })
                  }
                >
                  {{ near: '交通快', quiet: '人少優先', rating: '高評價' }[order]}
                </button>
              ))}
          </div>
          {loading ? (
            <div className="dis-empty" role="status">
              <Mascot pose="search" size={96} />
              <p>場長正在找空位…</p>
            </div>
          ) : (
            <>
              <div className="between small muted">
                <span role="status">找到 {count} 筆結果</span>
                <button className="row accent bold" onClick={() => go('venues')}>
                  場館索引
                  <ChevronRight size={15} />
                </button>
              </div>
              {filter.order === 'near' && results.length > 0 && (
                <p className="caption muted">依示範位置的交通時間排序，未讀取實際位置。</p>
              )}
              {results.map((v) => (
                <VenueRow
                  venue={v}
                  key={v.name}
                  sport={courtSport}
                  select={() => remember()}
                  from="P1"
                />
              ))}
              {!!matchingCourses.length && <b>相關課程</b>}
              {matchingCourses.map((c) => (
                <Card
                  key={c.name}
                  onClick={() => {
                    remember()
                    go('course-info', {
                      course: c.index,
                      courseSource: 'P1',
                      chosenSport: c.sport,
                      slot: { ...state.slot, venue: c.venue },
                    })
                  }}
                >
                  <div className="between">
                    <h3>{c.name}</h3>
                    <ArrowRight size={18} />
                  </div>
                  <p className="muted small">
                    {c.venue}・{c.time}
                  </p>
                  <div className="between small">
                    <span>{c.teacher}</span>
                    <b className="accent">
                      {places(state, c.index) ? '剩 ' + places(state, c.index) + ' 名' : '額滿'}
                    </b>
                  </div>
                </Card>
              ))}
              {count === 0 && (
                <Card className="dis-empty">
                  <Mascot pose="rest" size={114} interactive />
                  <h3>沒有符合的場館或課程</h3>
                  <p className="muted small">試試其他日期、地區或運動，也可以直接瀏覽場館索引。</p>
                  <Button variant="secondary" onClick={clear}>
                    查看羽球場館
                  </Button>
                  <button className="accent bold" onClick={() => edit(true)}>
                    調整條件
                  </button>
                </Card>
              )}
            </>
          )}
        </>
      )}
      {locationOpen && (
        <Sheet onClose={() => locate(false)}>
          <div className="row">
            <Mascot pose="search" interactive size={85} />
            <h2>找離你近的場館</h2>
          </div>
          <p>使用示範位置，依交通時間由短到長找出附近的球場。這裡不會向裝置要求定位權限。</p>
          <Button
            onClick={() => {
              locate(false)
              focus(false)
              load(true)
              setText(courtSport)
              update({
                chosenSport: courtSport,
                searchOptions: { ...filter, order: 'near', text: courtSport, area: '' },
              })
            }}
          >
            使用示範位置
          </Button>
          <Button
            variant="plain"
            onClick={() => {
              locate(false)
              focus(false)
              edit(true)
            }}
          >
            自行選擇行政區
          </Button>
        </Sheet>
      )}
      {editing && (
        <FilterSheet
          search
          suggested={sport}
          dismiss={(applied) => {
            edit(false)
            if (applied) setText(applied)
          }}
        />
      )}
    </Screen>
  )
}

function Directory({ favorites }: { favorites: boolean }) {
  const { state, go } = useApp()
  const items = favorites ? state.favorites.map(findVenue) : venues
  return (
    <Screen
      title={favorites ? '收藏場館' : '場館索引'}
      back={true}
      tab={favorites ? 'profile' : 'home'}
      className="exp-list"
    >
      <div className="between">
        <b>
          {favorites ? '我的收藏' : '臺北市運動中心'}・{items.length} 間
        </b>
        <button onClick={() => go('P1')} className="row accent small bold">
          找場館
          <SearchIcon size={15} />
        </button>
      </div>
      {!items.length && (
        <Card className="dis-empty">
          <Mascot pose="wave" size={110} interactive />
          <h3>還沒有收藏場館</h3>
          <p className="muted small">找到喜歡的場館時，點一下愛心就能在這裡快速找到它。</p>
          <Button onClick={() => go('P1')}>探索場館</Button>
        </Card>
      )}
      {items.map((v) => (
        <VenueRow
          venue={v}
          key={v.name}
          from={favorites ? 'favorites' : 'venues'}
          sport={state.slot.sport || '羽球'}
        />
      ))}
      {!favorites && (
        <Card>
          <h3>這裡沒有你想找的場地？</h3>
          <p className="small muted">
            這個示範涵蓋臺北市 12
            間運動中心。學校、私人球館與其他城市的場地，請洽該場館櫃台或官方預約頁面。
          </p>
          <button className="accent bold" onClick={() => go('P1')}>
            回搜尋結果
          </button>
        </Card>
      )}
    </Screen>
  )
}

export default function Explore() {
  const { page } = useApp()
  switch (page) {
    case 'P1':
      return <Search />
    case 'P2':
      return <VenueDetail />
    case 'P3':
      return <Courses />
    case 'course-info':
      return <CourseInfo />
    case 'venue-reviews':
      return <Reviews />
    case 'venues':
    case 'favorites':
      return <Directory favorites={page === 'favorites'} />
    default:
      return <Slots />
  }
}
