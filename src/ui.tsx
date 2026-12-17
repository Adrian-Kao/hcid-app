import { useEffect, useRef, type ReactNode, type ComponentProps } from 'react'
import { useApp } from './appState'
import { Bell, CalendarCheck2, Compass, UserRound, UsersRound } from 'lucide-react'
import { motion } from 'motion/react'

const tabs = { home: '探索／預約', bookings: '我的預約', groups: '揪團', profile: '我的運動' }
type Tab = keyof typeof tabs
const icons = { home: Compass, bookings: CalendarCheck2, groups: UsersRound, profile: UserRound }

function Navigation({ tab }: { tab: Tab }) {
  const { state, go } = useApp()
  const pages = { home: 'F1-1', bookings: 'F1-6', groups: state.groupPage, profile: 'P9' }
  return (
    <nav className="nav-bar" aria-label="主選單">
      {(Object.keys(tabs) as Tab[]).map((key) => {
        const Icon = icons[key]
        return (
          <button
            key={key}
            aria-current={tab === key ? 'page' : undefined}
            onClick={() => go(pages[key])}
          >
            <span>
              <Icon size={21} strokeWidth={key === tab ? 2.35 : 1.85} />
            </span>
            {tabs[key]}
          </button>
        )
      })}
    </nav>
  )
}

interface ScreenProps {
  title?: string
  tab?: Tab
  notify?: boolean
  back?: string | boolean
  className?: string
  children: ReactNode
  right?: ReactNode
  headerExtra?: ReactNode
}

export function Screen({
  title = '做伙來溫動',
  tab,
  notify,
  back,
  className = '',
  children,
  right,
  headerExtra,
}: ScreenProps) {
  const app = useApp()
  const hasUnread = [
    'reminder',
    'change',
    'booking',
    'group',
    ...(app.state.weekly ? ['weekly'] : []),
    ...(!app.state.waitCancelled ? ['slot'] : []),
    ...(app.state.notifyYoga && app.state.yogaOpen ? ['yoga'] : []),
  ].some((id) => !app.state.readNotices.includes(id))
  const returnTo = () =>
    typeof back === 'string' && history.state?.from !== back ? app.go(back) : app.back()
  return (
    <div className="screen">
      <header className="screen-header">
        <div className="between caption" aria-hidden="true">
          <b>9:41</b>
          <span>● ▰</span>
        </div>
        <div className="between">
          {back ? (
            <button className="screen-title" onClick={returnTo}>
              {title.startsWith('←') ? title : '← ' + title}
            </button>
          ) : (
            <div className={title.startsWith('▣') ? 'small muted' : 'screen-title'}>{title}</div>
          )}
          {notify && (
            <button
              className="small muted notice-shortcut"
              aria-label="通知"
              onClick={() => app.go('P7')}
            >
              <Bell size={19} />
              通知{hasUnread && <i />}
            </button>
          )}
          {right}
        </div>
        {headerExtra}
      </header>
      <motion.main
        initial={app.state.calm ? false : { opacity: 0.6, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className={'screen-content ' + className}
      >
        {children}
      </motion.main>
      {tab && <Navigation tab={tab} />}
    </div>
  )
}

export function Card({ className = '', onClick, children, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={'card ' + className}
      {...(onClick
        ? {
            role: 'button',
            tabIndex: 0,
            onClick,
            onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
              if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault()
                e.currentTarget.click()
              }
            },
          }
        : {})}
      {...props}
    >
      {children}
    </div>
  )
}

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ComponentProps<'button'> & {
  variant?: 'primary' | 'secondary' | 'plain'
}) {
  return <button type="button" className={'btn btn-' + variant + ' ' + className} {...props} />
}

type DialogProps = {
  children: ReactNode
  className?: string
  onClose?: (() => void) | null
}

function Layer({ children, className = '', onClose, sheet }: DialogProps & { sheet?: boolean }) {
  const { back } = useApp()
  const close = onClose === undefined ? back : onClose
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={'layer ' + (sheet ? 'layer-sheet' : 'layer-modal')}
      onCancel={(e) => {
        e.preventDefault()
        close?.()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close?.()
      }}
    >
      <div className={'layer-body ' + className} tabIndex={-1} autoFocus>
        {children}
      </div>
    </dialog>
  )
}
export const Sheet = (props: DialogProps) => <Layer sheet {...props} />
export const Modal = (props: DialogProps) => <Layer {...props} />

// The entry pass uses the prototype's demonstration grid. It carries no ticket data.
const qrRows = [
  '0000000000000000000000000',
  '0111111101110000011111110',
  '0100000100000000010000010',
  '0101110100001111010111010',
  '0101110100110011010111010',
  '0101110101001001010111010',
  '0100000101010101010000010',
  '0111111100101010011111110',
  '0000000000010010000000000',
  '0001100011001100011001100',
  '0110000011110000011110000',
  '0000000000000000000000000',
  '0001111000001111000001110',
  '0110011000110011000110010',
  '0001001001001001001001000',
  '0010101001010101001010100',
  '0000000000101010010101010',
  '0111111100010010010010010',
  '0100000101001100011001100',
  '0101110101110000011110000',
  '0101110100000000000000000',
  '0101110100001111000001110',
  '0100000100110011000110010',
  '0111111101001001001001000',
  '0000000000000000000000000',
]
export function QR() {
  return (
    <svg
      className="qr-code"
      shapeRendering="crispEdges"
      role="img"
      aria-label="入場 QR Code 示意圖"
      viewBox="0 0 25 25"
      width="144"
      height="144"
      fill="var(--ink)"
    >
      {qrRows.map((row, y) =>
        Array.from(
          row,
          (pixel, x) => pixel === '1' && <rect key={x} x={x} y={y} width="1" height="1" />,
        ),
      )}
    </svg>
  )
}
