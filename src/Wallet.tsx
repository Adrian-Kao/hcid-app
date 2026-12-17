import { useState } from 'react'
import { useApp } from './appState'
import { Button, Card, Screen, Sheet } from './ui'
import { Mascot } from './Mascot'
import {
  activate,
  cardLabel,
  coupons,
  isExpired,
  ledger,
  money,
  quote,
  type Transaction,
  usable,
} from './payments'
import { courses } from './courses'
import './wallet.css'

const samples = [
  { last: '4417', name: 'VISA', color: 'green' },
  { last: '1026', name: 'Mastercard', color: 'blue' },
  { last: '3678', name: 'JCB', color: 'red' },
]

function Cards({ onDone }: { onDone?: () => void }) {
  const { state, update } = useApp()
  const selected = state.card ?? '4417'
  const cards = state.cards ?? ['4417']
  const available = samples.filter((c) => !cards.includes(c.last))
  const [draft, setDraft] = useState('')
  const [remove, askRemove] = useState('')
  const current = samples.find((c) => c.last === (draft || selected)) ?? samples[0]

  function choose(last: string) {
    update({ card: last, cards: cards.includes(last) ? cards : [...cards, last] })
    setDraft('')
    askRemove('')
    onDone?.()
  }
  return (
    <>
      <div className={'wl-plastic wl-' + current.color}>
        <div className="between">
          <span>做伙來溫動</span>
          <b>{current.name}</b>
        </div>
        <span className="wl-chip" aria-hidden="true" />
        <strong>••••　••••　••••　{current.last}</strong>
        <div className="between">
          <span>{state.nickname}</span>
          <span>示範卡</span>
        </div>
      </div>
      {draft ? (
        <>
          <h3>新增示範信用卡</h3>
          <p className="small muted">選一張卡片試用付款流程，不需要輸入任何真實卡號。</p>
          {available.map((c) => (
            <button
              className="wl-select between"
              key={c.last}
              aria-pressed={c.last === draft}
              onClick={() => setDraft(c.last)}
            >
              {c.name} •••• {c.last}
              <b>{c.last === draft ? '✓' : ''}</b>
            </button>
          ))}
          <Button onClick={() => choose(draft)}>新增並使用</Button>
          <Button variant="plain" onClick={() => setDraft('')}>
            先不要
          </Button>
        </>
      ) : (
        <>
          {cards.map((last) => (
            <div className="wl-select" key={last}>
              <button className="between" aria-pressed={selected === last} onClick={() => choose(last)}>
                {cardLabel(last)}
                <b>{selected === last ? '✓ 預設' : '設為預設'}</b>
              </button>
              {!onDone &&
                cards.length > 1 &&
                (remove === last ? (
                  <div className="wl-remove">
                    <p className="small">確定移除這張卡？</p>
                    <button
                      className="accent bold"
                      onClick={() => {
                        const remaining = cards.filter((c) => c !== last)
                        update({ cards: remaining, card: selected === last ? remaining[0] : selected })
                        askRemove('')
                      }}
                    >
                      確定移除
                    </button>
                    <button onClick={() => askRemove('')}>保留</button>
                  </div>
                ) : (
                  <button className="wl-remove-link small muted" onClick={() => askRemove(last)}>
                    移除
                  </button>
                ))}
            </div>
          ))}
          {available[0] && (
            <Button variant="secondary" onClick={() => setDraft(available[0].last)}>
              ＋ 新增信用卡
            </Button>
          )}
          {onDone && (
            <Button variant="plain" onClick={onDone}>
              完成
            </Button>
          )}
          <p className="caption muted">付款只在此裝置模擬，卡片不會被實際扣款。</p>
        </>
      )}
    </>
  )
}

export function Wallet() {
  return (
    <Screen title="付款方式" tab="profile" back className="wl-page">
      <Cards />
    </Screen>
  )
}

export function CardPicker({ onChoose }: { onChoose: () => void }) {
  const [show, open] = useState(false)
  return (
    <>
      <button className="wl-other small accent bold" onClick={() => open(true)}>
        使用其他信用卡
      </button>
      {show && (
        <Sheet className="wl-sheet" onClose={() => open(false)}>
          <div className="between">
            <h2>選擇信用卡</h2>
            <button className="muted" onClick={() => open(false)}>
              關閉
            </button>
          </div>
          <Cards
            onDone={() => {
              open(false)
              onChoose()
            }}
          />
        </Sheet>
      )}
    </>
  )
}

export function CouponPicker({ kind }: { kind: Transaction['kind'] }) {
  const { state, update } = useApp()
  const [show, open] = useState(false)
  const { key, coupon, options, discount } = quote(state, kind)
  function apply(code?: string) {
    update({ coupon: code, couponFor: key })
    open(false)
  }
  return (
    <>
      <button className="between wl-coupon-link" onClick={() => open(true)}>
        <span>優惠券</span>
        <b>
          {coupon
            ? coupon.label + ' −' + money(discount)
            : options.some((o) => !o.unavailable)
              ? '選擇優惠券'
              : '查看優惠券'}{' '}
          ›
        </b>
      </button>
      {show && (
        <Sheet className="wl-sheet" onClose={() => open(false)}>
          <div className="between">
            <h2>我的優惠券</h2>
            <button className="muted" onClick={() => open(false)}>
              關閉
            </button>
          </div>
          <p className="small muted">每次可用 1 張。取消預約後，優惠券會自動退回。</p>
          {options.map((o) => (
            <button
              className="wl-voucher"
              key={o.code}
              disabled={!!o.unavailable}
              aria-pressed={coupon?.code === o.code}
              onClick={() => apply(o.code)}
            >
              <strong>−{money(o.amount)}</strong>
              <span>
                <b>{o.label}</b>
                <span className="caption muted">{o.rule}</span>
              </span>
              <b className="small">{o.unavailable || (coupon?.code === o.code ? '已選' : '使用')}</b>
            </button>
          ))}
          <Button variant="plain" onClick={() => apply()}>
            不使用優惠券
          </Button>
        </Sheet>
      )}
    </>
  )
}

function statusText(tx: Transaction) {
  if (tx.refund) return tx.refund === 'refunded' ? '已退款' : '退款中'
  if (tx.status === 'cancelled') return '已取消'
  if (isExpired(tx)) return '已逾期'
  if (tx.status === 'pending') return '待付款'
  if (tx.method === '現場付款') return '到場付'
  return '已付款'
}

function RefundProgress({ tx }: { tx: Transaction }) {
  const { state, update } = useApp()
  const complete = tx.refund === 'refunded'
  return (
    <Card className="wl-progress">
      <div className="between">
        <div>
          <p className="small muted">退回金額</p>
          <h1>{money(tx.total)}</h1>
        </div>
        <Mascot pose={complete ? 'success' : 'check'} size={70} interactive />
      </div>
      <ol>
        <li>取消完成，退款申請已送出</li>
        <li>銀行已受理</li>
        <li className={complete ? '' : 'wl-later'}>
          {complete ? '退款已入帳' : '預計 3–5 個工作天入帳'}
        </li>
      </ol>
      {!complete && (
        <Button
          variant="plain"
          onClick={() => {
            const transactions = ledger(state).map((item) =>
              item.id === tx.id ? { ...item, refund: 'refunded' as const } : item,
            )
            update({ transactions })
          }}
        >
          模擬退款入帳
        </Button>
      )}
    </Card>
  )
}

function Receipt({ tx }: { tx: Transaction }) {
  const { state, go, back } = useApp()
  const coupon = coupons.find((c) => c.code === tx.coupon)
  const team = state.team
  return (
    <Screen title={tx.refund ? '退款進度' : '付款明細'} back tab="bookings" className="wl-page">
      {tx.refund && <RefundProgress tx={tx} />}
      <Card className="wl-receipt">
        <span className="wl-tag">{statusText(tx)}</span>
        <h2>{tx.label}</h2>
        {tx.kind === 'course' && <p>{courses[tx.course].venue}</p>}
        <span className="muted">{tx.time}</span>
        <div className="wl-dash" />
        <div className="between">
          <span>編號</span>
          <b>{tx.id}</b>
        </div>
        <div className="between">
          <span>付款方式</span>
          <b>{tx.method}</b>
        </div>
        <div className="between">
          <span>{tx.kind === 'course' ? '課程費' : '場地費'}</span>
          <b>{money(tx.total + tx.discount)}</b>
        </div>
        {coupon && (
          <div className="between accent">
            <span>{coupon.label}</span>
            <b>−{money(tx.discount)}</b>
          </div>
        )}
        <div className="between">
          <span>手續費</span>
          <b>$0</b>
        </div>
        <div className="wl-dash" />
        <div className="between">
          <span>合計</span>
          <h2>{money(tx.total)}</h2>
        </div>
      </Card>
      {usable(tx) && (
        <Button
          onClick={() => {
            const pending = tx.status === 'pending' && tx.kind === 'court'
            go(tx.kind === 'course' ? 'P6-course' : pending ? 'F1-3' : 'P6', {
              ...activate(tx),
              ...(pending && {
                slot: tx.slot,
                holdUntil: tx.holdUntil ?? 0,
                promoted: !!tx.promoted,
                coursePayment: false,
              }),
            })
          }}
        >
          {tx.kind === 'course' ? '查看報名資訊' : tx.status === 'pending' ? '繼續付款' : '查看預約'}
        </Button>
      )}
      {team?.bookingId === tx.id && (
        <Button variant="secondary" onClick={() => go('F3-ledger')}>
          揪團分帳明細
        </Button>
      )}
      {tx.refund && (
        <Button
          variant="plain"
          onClick={() => (history.state?.from === 'P6-ledger' ? back() : go('P6-ledger', {}, true))}
        >
          全部付款紀錄
        </Button>
      )}
    </Screen>
  )
}

export function Ledger({ detail = false }: { detail?: boolean }) {
  const { state, go } = useApp()
  const [view, set] = useState(0)
  const transactions = ledger(state)
  const tx = transactions.find((t) => t.id === state.transactionId) ?? transactions[0]
  if (detail && tx) return <Receipt tx={tx} />
  const filtered = transactions.filter(
    (t) => !view || (view === 1 ? !!t.refund : t.status === 'pending' && !isExpired(t)),
  )
  return (
    <Screen title="付款與退款" back tab="bookings" className="wl-page">
      <div className="wl-filter" aria-label="篩選付款紀錄">
        {['全部', '退款', '待付款'].map((label, i) => (
          <button key={label} aria-pressed={view === i} onClick={() => set(i)}>
            {label}
          </button>
        ))}
      </div>
      {filtered.map((item) => (
        <button
          className="card wl-record"
          key={item.id}
          onClick={() => go('P6-refund', { transactionId: item.id })}
        >
          <div className="between">
            <span className="wl-tag">{statusText(item)}</span>
            <span className="caption muted">{item.id}</span>
          </div>
          <b>{item.label}</b>
          <span className="muted small">{item.time}</span>
          <div className="between">
            <span className="small">{item.method}</span>
            <strong>{money(item.total)} ›</strong>
          </div>
        </button>
      ))}
      {!filtered.length && (
        <Card className="wl-empty">
          <Mascot pose="rest" size={90} interactive />
          <h3>{view === 1 ? '目前沒有退款紀錄' : '目前沒有待付款項'}</h3>
        </Card>
      )}
      <Button variant="plain" onClick={() => go('P6-wallet')}>
        管理付款方式
      </Button>
    </Screen>
  )
}
