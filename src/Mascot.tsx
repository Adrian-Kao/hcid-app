import { Asset } from './Asset'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { motion } from 'motion/react'
import { AlarmClock, Check, LoaderCircle, Medal, Search, Ticket } from 'lucide-react'
import './mascot.css'

// The nine original Figma components in frame 57:386. The entire PNG is
// retained so that the printed clipboard, hair and grain are never redrawn.
const art = {
  qq: '8aabf75f37ff3675',
  question: '8146794fb3c19df6',
  shock: '3060141ee3a53779',
  ok: 'be410471227cada7',
  ez: '33f166260d16a08f',
  party: '1b0fbd84b848cdfa',
  dots: '622fa3e200977cdd',
  go: '848c17cc31541c29',
  help: 'a7de7daff4e9dc40',
}
const poses = {
  wave: 'go',
  run: 'go',
  check: 'ez',
  success: 'ok',
  shock: 'shock',
  wait: 'ez',
  sad: 'qq',
  party: 'party',
  rest: 'dots',
  medal: 'ok',
  search: 'question',
  error: 'help',
} as const
export type Mood = keyof typeof poses

type Props = {
  pose?: Mood
  size?: number
  interactive?: boolean
  className?: string
  onPlay?: (mood: Mood) => void
  label?: string
}
const responses: Mood[] = ['party', 'success', 'run', 'shock', 'wave']
const animationTime = 1500
const imageFor = (mood: Mood) => './assets/' + art[poses[mood]] + '.png'

export function Portrait({ mood }: { mood: Mood }) {
  return <Asset src={imageFor(mood)} alt="" width="52" height="52" draggable={false} />
}

function Artwork({ mood }: { mood: Mood }) {
  const id = poses[mood]
  const url = imageFor(mood)
  return (
    <span className={'coach-art art-' + id}>
      <Asset src={url} className="coach-base" alt="" draggable={false} />
      {(id === 'go' ||
        id === 'ok' ||
        id === 'shock' ||
        id === 'party' ||
        id === 'question' ||
        id === 'ez') && <Asset src={url} className="coach-part" alt="" draggable={false} />}
      {id === 'go' && <Asset className="coach-jet" src={url} alt="" draggable={false} />}
    </span>
  )
}

export function Mascot({
  pose = 'wave',
  size = 88,
  interactive = false,
  className = '',
  onPlay,
  label = '和場長擊掌，看看他的反應',
}: Props) {
  const [reaction, react] = useState<Mood>()
  const step = useRef(0)
  const timer = useRef<number>(0)
  const dragged = useRef(false)
  const mood = reaction || pose
  useEffect(() => () => window.clearTimeout(timer.current), [])
  function play(fly = false) {
    let next: Mood = fly ? 'run' : responses[step.current++ % responses.length]
    if (!fly && next === pose) next = responses[step.current++ % responses.length]
    react(next)
    onPlay?.(next)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => react(undefined), animationTime)
  }
  const style = { width: size, height: size, '--coach-size': size + 'px' } as CSSProperties
  const child = (
    <span key={mood} className={'coach-stage mood-' + mood} aria-hidden="true">
      <span className="coach-shadow" />
      {mood === 'run' && (
        <span className="coach-speed">
          <i />
          <i />
          <i />
          <i />
        </span>
      )}
      <span className="coach-body">
        <Artwork mood={mood} />
        {mood === 'search' && <Search className="coach-prop lens" />}
        {mood === 'wait' && (
          <>
            <AlarmClock className="coach-prop watch" />
            <Ticket className="coach-prop number" />
          </>
        )}
        {mood === 'medal' && <Medal className="coach-prop prize" />}
        {mood === 'rest' && <span className="coach-sleep">z Z</span>}
        {mood === 'run' && <span className="coach-sweat" />}
      </span>
      {(mood === 'party' || mood === 'success' || mood === 'medal') && (
        <span className="coach-sparks">
          <i />
          <i />
          <i />
        </span>
      )}
    </span>
  )
  if (!interactive)
    return (
      <span className={'coach ' + className} style={style} aria-hidden="true">
        {child}
      </span>
    )
  return (
    <motion.button
      type="button"
      className={'coach coach-play ' + className}
      style={style}
      aria-label={label}
      title="點我或拉一下！"
      drag
      dragConstraints={{ left: 0, top: 0, right: 0, bottom: 0 }}
      dragElastic={0.22}
      dragMomentum={false}
      dragTransition={{ bounceStiffness: 520, bounceDamping: 24 }}
      onPointerDown={() => {
        dragged.current = false
      }}
      onDragStart={() => {
        dragged.current = true
      }}
      onDragEnd={() => play(true)}
      onClick={(event) => {
        event.stopPropagation()
        if (!dragged.current || event.detail === 0) play()
      }}
      whileHover={{ rotate: 4 }}
      whileTap={{ scaleX: 1.06, scaleY: 0.94 }}
    >
      {child}
    </motion.button>
  )
}

export function Confetti() {
  return (
    <span aria-hidden="true" className="coach-confetti">
      {Array.from({ length: 24 }, (_, i) => (
        <i
          key={i}
          style={
            {
              left: 2 + ((i * 41) % 97) + '%',
              animationDelay: ((i * 137) % 700) + 'ms',
              animationDuration: 1350 + (i % 5) * 155 + 'ms',
              '--drift': (i % 2 ? -1 : 1) * (16 + (i % 5) * 6) + 'px',
            } as CSSProperties
          }
        />
      ))}
    </span>
  )
}

export function PaymentStage({
  duration = 2600,
  method = '信用卡',
}: {
  duration?: number
  method?: string
}) {
  const [checking, setChecking] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => setChecking(true), duration * 0.55)
    return () => window.clearTimeout(id)
  }, [duration])
  return (
    <div className="coach-payment" role="status" aria-live="polite">
      <div className="coach-track">
        <span className="coach-track-line" />
        <Mascot pose={checking ? 'check' : 'run'} size={126} />
        {checking && (
          <div className="coach-tasks">
            {[1, 2, 3].map((n) => (
              <span key={n}>
                <Check size={13} />
                <i />
              </span>
            ))}
          </div>
        )}
      </div>
      <h2>{checking ? '場長正在核對付款' : '正在處理' + method + '付款'}</h2>
      <p className="small muted">請稍候，先別關閉這個畫面。</p>
      <div className="coach-loading">
        <LoaderCircle className="coach-spin" size={18} />
        <div>
          <i style={{ animationDuration: duration + 'ms' }} />
        </div>
      </div>
      <p className="caption muted">模擬交易，不會實際扣款</p>
    </div>
  )
}
