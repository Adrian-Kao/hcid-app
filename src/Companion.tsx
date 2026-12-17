import { useState, useEffect, useRef } from 'react'
import { ArrowRight, ChevronRight, Check, Hand, RefreshCw, WifiOff, X, Star } from 'lucide-react'
import { useApp } from './appState'
import { awards } from './personalData'
import { Confetti, Mascot, Portrait, type Mood } from './Mascot'
import { Button, Screen } from './ui'
import { sports, isCourtSport } from './venueData'
import './personal.css'

export function CourtArt() {
  return (
    <svg
      className="court-art"
      viewBox="0 0 360 300"
      preserveAspectRatio="xMidYMax slice"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="251" cy="111" r="85" fill="#ffdd92" />
      <path d="M-5 181 Q51 122 138 168 T365 139 V301 H0Z" fill="#f7c175" />
      <path d="M0 179 Q72 193 168 164 T360 168 V300 H0Z" fill="#9cc9ac" />
      <path d="M0 188L360 177V300H0Z" fill="#5b9c82" />
      <g stroke="#ecfae9" strokeWidth="2.5" opacity=".93" strokeLinejoin="round">
        <path d="M-60 303L80 200 283 193 440 287ZM20 304L101 199M349 303L261 194M182 197L193 296M22 241L335 232M-31 281L404 270" />
      </g>
      <g stroke="#fff" strokeWidth="5" strokeLinecap="round">
        <path d="M30 106q26-31 57-43M26 120l6-7M300 49l6-17M311 56l15-11" />
      </g>
      <path d="M37 156l11-5 5-14 5 14 11 5-11 5-5 14-5-14Z" fill="#fffcdf" />
      <circle cx="313" cy="119" r="8" fill="#fff9df" />
    </svg>
  )
}
const cheers: Partial<Record<Mood, string>> = {
  party: '擊掌！一起出發',
  success: '你可以的！',
  run: '咻，幫你找場地！',
  shock: '接住你了！',
  wave: '今天也來溫動！',
}

export function Greeting({
  intro = false,
  pose = 'wave',
  caption,
}: {
  intro?: boolean
  pose?: Mood
  caption?: string
}) {
  const { state } = useApp()
  const [message, show] = useState('')
  const tip =
    state.status === 'pending'
      ? '記得完成付款喔！'
      : state.waiting
        ? '場長在幫你留意空位'
        : state.workouts.length >= state.weeklyGoal * 4
          ? '本月目標達成！'
          : state.bookedCount && ['paid', 'rescheduled', 'onsite', 'extended'].includes(state.status)
            ? '預約好囉，球場見！'
            : '想動就約，約了就動'
  const timeout = useRef(0)
  useEffect(() => () => clearTimeout(timeout.current), [])
  function respond(mood: Mood) {
    show(cheers[mood] ?? '擊掌成功！')
    clearTimeout(timeout.current)
    timeout.current = window.setTimeout(() => show(''), 2000)
  }
  return (
    <div className={'coach-scene' + (intro ? ' intro-scene' : '')}>
      <CourtArt />
      {!intro && (
        <div className="coach-welcome">
          <p className="caption bold">探索／預約</p>
          <h1>早安，{state.nickname}</h1>
          <span className="small">{message || (state.coachTips ? tip : '一起動起來！')}</span>
        </div>
      )}
      <Mascot pose={pose} onPlay={respond} size={caption ? 165 : intro ? 205 : 130} interactive />
      {intro && (
        <span className="coach-speech" aria-live="polite">
          <Hand size={16} />
          {message || caption || '碰一下，跟場長擊掌！'}
        </span>
      )}
    </div>
  )
}

const expressions: [Mood, string, string][] = [
  ['run', '出發', '三、二、一，球場見！'],
  ['check', '核對', '等我一下，再確認一遍。'],
  ['success', '搞定', '預約成功，記得帶球拍！'],
  ['party', '慶祝', '全員到齊，開打囉！'],
  ['search', '好奇', '哪裡還有空場呢？'],
  ['shock', '嚇一跳', '咦，最後一場被搶走了！'],
  ['sad', '委屈', '差一點點，下次再試。'],
  ['rest', '休息', '讓我瞇一下下…'],
  ['error', '求救', '收不到訊號，救救我！'],
]

export function CharacterBook() {
  const [index, choose] = useState(0)
  const [take, replay] = useState(0)
  const [pose, , caption] = expressions[index]
  return (
    <Screen title="場長的表情圖鑑" back="P9" className="character-book">
      <Greeting key={take} intro pose={pose} caption={caption} />
      <div className="between">
        <h2>今天是什麼心情？</h2>
        <b className="accent small">
          {index + 1} / {expressions.length}
        </b>
      </div>
      <p className="small muted">選一個表情，或把場長拉開再放手！</p>
      <div className="character-choices">
        {expressions.map(([mood, title], i) => (
          <button
            key={mood}
            aria-pressed={index === i}
            onClick={() => {
              choose(i)
              replay(take + 1)
            }}
          >
            <Portrait mood={mood} />
            {title}
          </button>
        ))}
      </div>
    </Screen>
  )
}

const intro = [
  {
    pose: 'wave',
    heading: '嗨，我是場長！',
    text: '想打球、游泳，還是上一堂瑜伽課？\n告訴我想動的時間，一起找附近的場地。',
  },
  {
    pose: 'wait',
    heading: '額滿也有機會',
    text: '換個場館、挑別的時間，或先加入候補。\n有空位就通知你，保留 15 分鐘。',
  },
  {
    pose: 'party',
    heading: '有伴，玩得更盡興',
    text: '揪朋友一起來。選擇均分或請客，\n大家的回覆和分帳進度都能一眼看清。',
  },
] as const

export function Welcome() {
  const { go, page, state, back } = useApp()
  const [step, setStep] = useState(0)
  const [selected, pick] = useState(state.interests)
  const options = page === 'preferences'
  const item = intro[step]
  const editing = options && state.welcomed
  const start = useRef(0)
  function finish(skip = false) {
    const interests = skip ? state.interests : selected
    const sport = interests[0] || '羽球'
    go(
      editing ? 'P10' : 'F1-1',
      {
        interests,
        chosenSport: sport,
        welcomed: true,
        slot: { ...state.slot, sport: isCourtSport(sport) ? sport : state.slot.sport },
      },
      true,
    )
  }
  function advance() {
    if (step < 2) setStep(step + 1)
    else if (page === 'guide') back()
    else go('preferences', {}, true)
  }
  return (
    <Screen
      title={editing ? '運動偏好' : '做伙來溫動'}
      back={editing ? 'P10' : undefined}
      className="intro"
      right={
        !editing && (
          <button
            className="small bold accent"
            onClick={() => (page === 'guide' ? back() : finish(true))}
          >
            {page === 'guide' ? '關閉' : '略過'}
          </button>
        )
      }
    >
      {options ? (
        <div className="prefs-body">
          <Mascot pose="check" size={115} interactive />
          <h1>你喜歡哪種運動？</h1>
          <p className="muted">可複選，第一項會成為首頁的預設運動。</p>
          <div className="prefs-choices">
            {sports.map((s) => (
              <button
                key={s}
                aria-pressed={selected.includes(s)}
                onClick={() =>
                  pick(selected.includes(s) ? selected.filter((a) => a !== s) : [...selected, s])
                }
              >
                {s}
                {selected.includes(s) &&
                  (s === selected[0] ? <Star size={17} fill="currentColor" /> : <Check size={17} />)}
              </button>
            ))}
          </div>
          <p className="small muted">之後可以到「我的運動」的帳號設定修改。</p>
        </div>
      ) : (
        <>
          <div
            key={step}
            className="intro-card"
            onTouchStart={(e) => {
              start.current = e.touches[0].clientX
            }}
            onTouchEnd={(e) => {
              if ((e.target as HTMLElement).closest('button')) return
              const d = e.changedTouches[0].clientX - start.current
              if (d < -50) advance()
              if (d > 50 && step) setStep(step - 1)
            }}
          >
            <Greeting intro pose={item.pose} />
            <h1>{item.heading}</h1>
            <p>{item.text}</p>
          </div>
          <div className="step-dots" aria-label="功能介紹">
            {intro.map((a, i) => (
              <button
                key={i}
                onClick={() => setStep(i)}
                aria-label={a.heading}
                aria-current={i === step ? 'step' : undefined}
              >
                <i />
              </button>
            ))}
          </div>
        </>
      )}
      <div className="intro-actions">
        {options ? (
          <Button disabled={!selected.length} onClick={() => finish()}>
            {editing ? '儲存偏好' : '開始探索'}
            <ArrowRight size={20} />
          </Button>
        ) : (
          <Button onClick={advance}>
            {step < 2 ? '下一步' : page === 'guide' ? '完成' : '選擇運動偏好'}
            <ArrowRight size={20} />
          </Button>
        )}
        {!options && step > 0 && (
          <button className="muted small" onClick={() => setStep(step - 1)}>
            上一步
          </button>
        )}
        {!options && !step && <span className="muted caption">左右滑動，認識做伙來溫動</span>}
      </div>
    </Screen>
  )
}

export function AwardAlert() {
  const { go, state, update, page, overlay } = useApp()
  const [notice, show] = useState('')
  const newAward = awards(state).find(
    (a) => a.current >= a.total && !state.earned.includes(a.name),
  )?.name
  useEffect(() => {
    if (overlay || notice || !newAward) return
    update({ earned: [...state.earned, newAward] })
    show(newAward)
  }, [overlay, notice, newAward, state.earned, update])
  useEffect(() => {
    if (!notice) return
    const handle = setTimeout(() => show(''), 3800)
    return () => clearTimeout(handle)
  }, [notice])
  if (!notice || overlay) return null
  return (
    <div className="award-alert" role="status">
      <Confetti />
      <button
        className="row"
        onClick={() => {
          show('')
          if (page !== 'awards') go('awards')
        }}
      >
        <Mascot size={52} pose="medal" />
        <span>
          <small>解鎖新成就</small>
          <strong>{notice}</strong>
        </span>
        <ChevronRight size={18} />
      </button>
      <button onClick={() => show('')} aria-label="關閉成就通知">
        <X size={19} />
      </button>
    </div>
  )
}

export function Offline() {
  const { go, state, update } = useApp()
  const [trying, check] = useState(false)
  useEffect(() => {
    if (!trying) return
    const timer = setTimeout(() => {
      update({ simulateOffline: false })
      go('F1-1', {}, true)
    }, 1250)
    return () => clearTimeout(timer)
  }, [trying, update, go])
  return (
    <Screen title="連線狀態" back="settings" className="connection">
      <Mascot pose={trying ? 'run' : 'error'} size={165} interactive />
      <h1>{trying ? '場長正在重新連線…' : '暫時連不上線'}</h1>
      <p className="muted">
        已保留你在這個分頁的資料。
        <br />
        可以重新連線，或繼續查看預約。
      </p>
      <span className="row small">
        <WifiOff size={16} />
        {state.simulateOffline ? '模擬網路中斷' : '離線模式'}
      </span>
      <Button disabled={trying} onClick={() => check(true)}>
        <RefreshCw size={19} />
        重新連線
      </Button>
      <Button variant="plain" onClick={() => go('F1-6', { simulateOffline: false }, true)}>
        查看我的預約
      </Button>
    </Screen>
  )
}
