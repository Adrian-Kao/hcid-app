import { Asset } from './Asset'
import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Expand, Heart, Star, X } from 'lucide-react'
import { useApp } from './appState'
import { Button, Card, Screen, Modal } from './ui'
import { findVenue, photos, reviewsFor, crowds, type Venue } from './venueData'
import { courses } from './courses'
import { hourlyRate } from './schedule'

export function Favorite({ venue }: { venue: Venue }) {
  const { state, update } = useApp()
  const selected = state.favorites.includes(venue.name)
  return (
    <button
      className="dis-heart"
      aria-label={(selected ? '取消收藏' : '收藏') + venue.name}
      aria-pressed={selected}
      onClick={() => {
        const favorites = selected
          ? state.favorites.filter((name) => name !== venue.name)
          : [venue.name, ...state.favorites]
        update({ favorites, favorite: favorites.includes('大安運動中心') })
      }}
    >
      <Heart size={21} fill={selected ? 'currentColor' : 'none'} />
    </button>
  )
}

export function Crowd({ level }: { level: number }) {
  return (
    <span className="dis-crowd">
      {crowds[level]}
      <span aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <i key={i} data-filled={i <= level} />
        ))}
      </span>
    </span>
  )
}

function Gallery({ sport, venue }: { sport: string; venue: Venue }) {
  const [position, setPosition] = useState(0)
  const [large, expand] = useState(false)
  const touch = useRef(0)
  const items = Array.from(
    new Set([sport, venue.feature, '羽球', '桌球', ...(venue.area === '大安' ? ['瑜伽'] : [])]),
  )
  const current = position % items.length
  const turn = (offset: number) => setPosition((current + offset + items.length) % items.length)
  function panel(big: boolean) {
    return (
      <div
        className="dis-gallery"
        role="region"
        aria-label="場館相簿"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') turn(-1)
          if (e.key === 'ArrowRight') turn(1)
        }}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const delta = e.changedTouches[0].clientX - touch.current
          if (Math.abs(delta) > 45) turn(delta > 0 ? -1 : 1)
        }}
      >
        <Asset key={current} src={photos[items[current]]} alt={items[current] + '場地示意'} />
        <div className="between dis-gallery-top">
          <span className="caption">場館示意</span>
          <button aria-label={big ? '關閉相簿' : '放大照片'} onClick={() => expand(!big)}>
            {big ? <X size={17} /> : <Expand size={16} />}
          </button>
        </div>
        <div className="between dis-gallery-bottom">
          <button aria-label="上一張" onClick={() => turn(-1)}>
            <ChevronLeft size={21} />
          </button>
          <div className="dis-photos">
            {items.map((item, i) => (
              <button
                key={item}
                aria-label={'查看' + item + '照片'}
                aria-pressed={current === i}
                onClick={() => setPosition(i)}
              />
            ))}
          </div>
          <button aria-label="下一張" onClick={() => turn(1)}>
            <ChevronRight size={21} />
          </button>
        </div>
      </div>
    )
  }
  return (
    <>
      {panel(false)}
      {large && (
        <Modal className="dis-lightbox" onClose={() => expand(false)}>
          {panel(true)}
          <div className="between small" aria-live="polite">
            <b>
              {venue.name}・{items[current]}
            </b>
            <span className="muted">
              {current + 1} / {items.length}
            </span>
          </div>
        </Modal>
      )}
    </>
  )
}

export function VenueDetail() {
  const { go, state } = useApp()
  const venue = findVenue(state.slot.venue)
  const [sport, select] = useState(state.slot.sport || '羽球')
  const slot = { ...state.slot, sport, hours: 1 }
  const onSite = courses.filter((c) => c.venue === venue.name)
  return (
    <Screen
      title={venue.name}
      back={state.venueSource}
      tab="home"
      className="exp-list exp-venue"
      right={<Favorite venue={venue} />}
    >
      <Gallery sport={sport} venue={venue} />
      <div className="between">
        <div className="exp-chips">
          {['羽球', '桌球'].map((s) => (
            <button
              key={s}
              onClick={() => select(s)}
              className={'chip' + (sport === s ? ' active' : '')}
              aria-pressed={sport === s}
            >
              {s}
            </button>
          ))}
        </div>
        <b className="accent">每小時 ${hourlyRate(slot)}</b>
      </div>
      <Button onClick={() => go('F1-2', { slot, chosenSport: sport })}>看{sport}時段 →</Button>
      <Card>
        <div className="between">
          <b>設施</b>
          <Crowd level={venue.crowd} />
        </div>
        <div className="exp-chips">
          {[
            sport === '羽球' ? '羽球場 ' + venue.courts + ' 面' : '桌球桌 4 張',
            '淋浴間',
            '置物櫃',
            '可租球拍',
          ].map((item) => (
            <span key={item} className="chip">
              {item}
            </span>
          ))}
        </div>
        <b>交通</b>
        {[
          ['accb16cda24314d3', '捷運' + venue.station + '站步行約 ' + venue.walk + ' 分鐘'],
          ['f696e22eef3fbcfd', venue.walk < 9 ? '公車站在路口' : '公車站在門口'],
          ['52463853c1f4efa8', 'YouBike 站 ' + (venue.walk < 8 ? 3 : 2) + ' 個'],
        ].map(([icon, label]) => (
          <p className="row muted" key={icon}>
            <Asset src={'./assets/' + icon + '.svg'} alt="" />
            {label}
          </p>
        ))}
      </Card>
      <Card className="exp-rating" onClick={() => go('venue-reviews')}>
        <div className="between">
          <b>評價 {venue.rating} ★</b>
          <span className="row accent">
            {venue.reviews} 則<ChevronRight size={16} />
          </span>
        </div>
        <p className="muted">常見標籤：{venue.intro}</p>
      </Card>
      <Card>
        <b>本館課程</b>
        {onSite.map((c) => (
          <button
            key={c.name}
            className="between dis-related"
            onClick={() => go('course-info', { course: courses.indexOf(c), courseSource: 'P2' })}
          >
            <span>
              {c.name}
              <br />
              <span className="muted">{c.time}</span>
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
      </Card>
      <Card>
        <b>預約規則</b>
        <p className="muted">每週一 0:00 開放兩週後的時段</p>
        <p className="muted">每人每次最多連續 2 小時</p>
        <p className="muted">開始前 24 小時可免費取消</p>
      </Card>
    </Screen>
  )
}

export function Reviews() {
  const { state } = useApp()
  const venue = findVenue(state.slot.venue)
  const [stars, filter] = useState(0)
  const reviews = reviewsFor(venue)
  return (
    <Screen title="場館評價" back="P2" tab="home" className="exp-list">
      <Card>
        <h3>{venue.name}</h3>
        <div className="row">
          <Star className="accent" size={22} fill="currentColor" />
          <h1>{venue.rating}</h1>
          <p className="muted small">／ 5　共 {venue.reviews} 則評價</p>
        </div>
        <div className="exp-chips">
          {venue.intro.split('、').map((label) => (
            <span key={label} className="chip">
              {label}
            </span>
          ))}
        </div>
      </Card>
      <div className="between">
        <h3>精選留言</h3>
        <div className="exp-chips">
          {[0, 5, 4, 3].map((i) => (
            <button
              key={i}
              className={'chip' + (stars === i ? ' active' : '')}
              aria-pressed={stars === i}
              onClick={() => filter(i)}
            >
              {i ? i + ' 星' : '全部'}
            </button>
          ))}
        </div>
      </div>
      {reviews
        .filter((r) => !stars || r.stars === stars)
        .map((r) => (
          <Card key={r.name}>
            <div className="between">
              <div className="row">
                <b>{r.name}</b>
                <span className="accent small" aria-label={r.stars + ' 星'}>
                  {'★'.repeat(r.stars)}
                  {'☆'.repeat(5 - r.stars)}
                </span>
              </div>
              <span className="muted small">{r.date}</span>
            </div>
            <p className="small muted">{r.comment}</p>
          </Card>
        ))}
    </Screen>
  )
}
