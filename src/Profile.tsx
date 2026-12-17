import { useEffect, useState } from 'react'
import {
  Activity,
  Bell,
  CalendarCheck,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Heart,
  Medal,
  ReceiptText,
  Settings2,
  Smartphone,
  Smile,
  Star,
  UserRound,
  UsersRound,
  WifiOff,
  type LucideIcon,
} from 'lucide-react'
import { useApp, defaultSlot } from './appState'
import { Button, Card, Screen, Sheet } from './ui'
import { Mascot } from './Mascot'
import { awards } from './personalData'
import { courtName, hourLabel } from './schedule'
import { ActivityPages } from './ActivityPages'
import { cardLabel } from './payments'
import './profile.css'

function Toggle({ value, change, label }: { value: boolean; change: () => void; label: string }) {
  return (
    <button role="switch" aria-checked={value} aria-label={label} className="me-switch" onClick={change}>
      <i />
    </button>
  )
}
function LinkRow({
  label,
  icon: Icon,
  detail,
  action,
}: {
  label: string
  icon: LucideIcon
  detail?: string
  action: () => void
}) {
  return (
    <button className="me-item" onClick={action}>
      <Icon size={19} />
      <b>{label}</b>
      <span>{detail}</span>
      <ChevronRight size={16} />
    </button>
  )
}
function Notifications() {
  const { go, state, update } = useApp()
  const [settings, open] = useState(false)
  const [maintenance, show] = useState(false)
  const wait = state.waitSlot || { ...defaultSlot, start: 19 }
  const booking = state.booking
  const label =
    booking.day + ' ' + hourLabel(booking.start) + ' ' + booking.venue.slice(0, 2) + courtName(booking)
  const items = [
    ...(state.notifyYoga && state.yogaOpen
      ? [
          {
            id: 'yoga',
            title: '晚間瑜伽有名額了',
            body: '釋出 1 個名額，點這裡報名。',
            time: '剛剛',
            icon: Bell,
            action: () => go('P4c', { course: 2, coursePayment: true }),
          },
        ]
      : []),
    ...(!state.waitCancelled
      ? [
          {
            id: 'slot',
            title: state.waitExpired ? '候補已到期' : '有位子了',
            time: '今天 21:02',
            icon: Bell,
            body:
              wait.day.slice(0, 2) +
              ' ' +
              hourLabel(wait.start) +
              ' ' +
              wait.venue.slice(0, 2) +
              courtName(wait) +
              (state.waitExpired ? '，時段已讓給下一位。' : '，幫你留到 21:17，點這裡付款。'),
            action: () =>
              state.waitExpired
                ? go('F2-4')
                : go('F1-3', {
                    slot: wait,
                    promoted: true,
                    holdUntil: state.promoted ? state.holdUntil : 0,
                    coursePayment: false,
                  }),
          },
        ]
      : []),
    {
      id: 'reminder',
      title:
        state.status === 'cancelled'
          ? '預約已取消'
          : state.status === 'pending'
            ? '記得完成付款'
            : '運動提醒',
      body: label,
      time: '今天 20:00',
      icon: Activity,
      action: () =>
        go(state.status === 'cancelled' ? 'P6-ledger' : state.status === 'pending' ? 'F1-6' : 'P6'),
    },
    {
      id: 'group',
      title: state.team ? '揪團進度更新' : '小雅加入了你的揪團',
      body: state.team?.events[0]?.message || '還差 1 人付款。',
      time: '今天 14:10',
      icon: UsersRound,
      action: () => go(state.groupPage),
    },
    ...(state.weekly
      ? [
          {
            id: 'weekly',
            title: '每週固定時段提醒',
            body: '週三 12/23 大安羽球，查看 20:00 的場次與候補。',
            time: '本週一',
            icon: CalendarCheck,
            action: () =>
              go('F1-2', { slot: { ...defaultSlot, day: '週三 12/23' }, chosenSport: '羽球' }),
          },
        ]
      : []),
    {
      id: 'booking',
      title: '預約紀錄',
      body: label + '・編號 ' + (state.bookingId || 'DDL-1216-0824'),
      time: '12/14',
      icon: CalendarCheck,
      action: () => go('F1-6'),
    },
    {
      id: 'change',
      title: '場地異動',
      body: '12/20（日）大安羽球場 B 因燈具維修暫停開放，已預約者全額退款。',
      time: '12/13',
      icon: CircleHelp,
      action: () => show(true),
    },
  ]
  return (
    <Screen
      title="通知"
      back="F1-1"
      tab="home"
      className="me"
      right={
        <button
          className="small bold accent"
          onClick={() => update({ readNotices: items.map((n) => n.id) })}
        >
          全部已讀
        </button>
      }
    >
      {items.map(({ id, title, body, time, action, icon: Icon }) => (
        <button
          className="card me-notice"
          key={id}
          onClick={() => {
            update({ readNotices: [...new Set([...state.readNotices, id])] })
            action()
          }}
        >
          <span className="between">
            <b className="row">
              <Icon size={16} />
              {title}
              {!state.readNotices.includes(id) && <i />}
            </b>
            <small>{time}</small>
          </span>
          <span className="muted small">{body}</span>
        </button>
      ))}
      <Button variant="plain" onClick={() => open(true)}>
        通知設定（推播、LINE、Email）
      </Button>
      {settings && (
        <Sheet onClose={() => open(false)}>
          <h2>通知設定</h2>
          {['推播', 'LINE', 'Email'].map((name) => {
            const enabled = state.channels.includes(name)
            return (
              <div className="between" key={name}>
                {name}
                <Toggle
                  label={name}
                  value={enabled}
                  change={() =>
                    update({
                      channels: enabled
                        ? state.channels.filter((s) => s !== name)
                        : [...state.channels, name],
                    })
                  }
                />
              </div>
            )
          })}
          <p className="caption muted">示範版只在 App 內顯示通知。</p>
          <Button onClick={() => open(false)}>完成</Button>
        </Sheet>
      )}
      {maintenance && (
        <Sheet onClose={() => show(false)}>
          <h2>大安運動中心・維修公告</h2>
          <p>12/20 當天暫停開放羽球場。可以查看兩週週曆，選擇其他日期。</p>
          <Button onClick={() => go('F1-2cal', { slot: defaultSlot, chosenSport: '羽球' })}>
            看兩週週曆
          </Button>
          <Button variant="plain" onClick={() => show(false)}>
            關閉
          </Button>
        </Sheet>
      )}
    </Screen>
  )
}

function Verify() {
  const { go } = useApp()
  const [digits, enter] = useState('0912345678')
  const [issued, send] = useState(false)
  const [code, type] = useState('')
  const [left, tick] = useState(0)
  const [error, report] = useState('')
  useEffect(() => {
    if (left <= 0) return
    const id = setTimeout(() => tick(left - 1), 1000)
    return () => clearTimeout(id)
  }, [left])
  function issue() {
    send(true)
    tick(30)
    type('')
    report('')
  }
  function submit() {
    if (!issued) {
      issue()
      return
    }
    if (code !== '121620') {
      report('驗證碼不正確，請再試一次。')
      return
    }
    go('P10', { login: '手機號碼', phone: digits.slice(0, 4) + '-***-' + digits.slice(-3) }, true)
  }
  return (
    <Screen title="手機號碼登入" back="P10" className="me me-form">
      <Mascot pose={error ? 'shock' : issued ? 'check' : 'wave'} size={112} interactive />
      <h1>{issued ? '輸入 6 位驗證碼' : '驗證手機號碼'}</h1>
      <p className="small muted">使用示範號碼體驗就好。這裡不會寄出簡訊，也不會儲存完整號碼。</p>
      <Card>
        <label>
          手機號碼
          <input
            type="tel"
            value={digits}
            disabled={issued}
            maxLength={10}
            onChange={(e) => enter(e.target.value.replace(/\D/g, ''))}
          />
        </label>
        {issued && (
          <>
            <div className="verify-message">
              這次的示範驗證碼是 <b>121620</b>
            </div>
            <label>
              驗證碼
              <input
                inputMode="numeric"
                autoFocus
                value={code}
                maxLength={6}
                placeholder="輸入驗證碼"
                onChange={(e) => {
                  type(e.target.value.replace(/\D/g, ''))
                  report('')
                }}
              />
            </label>
            {error && (
              <span className="accent small" role="alert">
                {error}
              </span>
            )}
            <div className="between small">
              <button
                onClick={() => {
                  send(false)
                  report('')
                }}
              >
                修改號碼
              </button>
              <button className="accent" disabled={left > 0} onClick={issue}>
                {left ? left + ' 秒後可重送' : '重送驗證碼'}
              </button>
            </div>
          </>
        )}
      </Card>
      <Button disabled={issued ? code.length !== 6 : !/^09\d{8}$/.test(digits)} onClick={submit}>
        {issued ? '確認登入' : '取得示範驗證碼'}
      </Button>
    </Screen>
  )
}

function Edit() {
  const { state, go } = useApp()
  const [nickname, nick] = useState(state.nickname)
  const [fullName, name] = useState(state.fullName)
  const [places, save] = useState(state.places)
  const [extra, set] = useState('')
  function add() {
    if (extra.trim() && places.length < 4) save([...new Set([...places, extra.trim()])])
    set('')
  }
  return (
    <Screen title="編輯個人資料" back="P10" className="me me-form">
      <Card>
        <label>
          暱稱
          <input value={nickname} maxLength={6} onChange={(e) => nick(e.target.value)} />
        </label>
        <p className="caption muted">揪團邀請上會顯示你的暱稱。</p>
        <label>
          姓名
          <input value={fullName} maxLength={20} onChange={(e) => name(e.target.value)} />
        </label>
        <LinkRow label="手機驗證" detail={state.phone} icon={Smartphone} action={() => go('verify')} />
      </Card>
      <Card>
        <h3>常去地點</h3>
        <div className="me-places">
          {places.map((s) => (
            <button key={s} aria-label={'移除' + s} onClick={() => save(places.filter((p) => s !== p))}>
              {s} <span>×</span>
            </button>
          ))}
        </div>
        {places.length < 4 && (
          <div className="row">
            <input
              aria-label="新增地點"
              value={extra}
              placeholder="例如公司、公園"
              maxLength={8}
              onChange={(e) => set(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') add()
              }}
            />
            <button disabled={!extra.trim()} className="accent bold" onClick={add}>
              新增
            </button>
          </div>
        )}
      </Card>
      <Button
        disabled={!nickname.trim() || !fullName.trim()}
        onClick={() =>
          go(
            'P10',
            {
              nickname: nickname.trim(),
              fullName: fullName.trim(),
              places:
                extra.trim() && places.length < 4 ? [...new Set([...places, extra.trim()])] : places,
            },
            true,
          )
        }
      >
        儲存變更
      </Button>
    </Screen>
  )
}

function Account() {
  const { state, go, update } = useApp()
  return (
    <Screen title="帳號" back="P9" tab="profile" className="me">
      <Card>
        <b>登入後，才能保留時段和付款</b>
        <p className="muted caption">以下為示範登入，不會存取你的外部帳號。</p>
        {['LINE', 'Google', '手機號碼'].map((login) => (
          <Button
            key={login}
            variant="secondary"
            onClick={() => (login === '手機號碼' ? go('verify') : update({ login }))}
          >
            {login === state.login ? '✓ ' : ''}用{login === '手機號碼' ? login : ' ' + login + ' '}登入
            {login === state.login ? '（目前使用）' : ''}
          </Button>
        ))}
        <div className="between">
          保持登入
          <Toggle
            value={state.keepLogin}
            label="保持登入"
            change={() => update({ keepLogin: !state.keepLogin })}
          />
        </div>
        <p className="caption muted">開啟後，此瀏覽器只會記住示範登入方式。</p>
      </Card>
      <Card className="me-menu">
        <LinkRow
          label="編輯個人資料"
          icon={UserRound}
          detail={state.nickname}
          action={() => go('edit-profile')}
        />
        <LinkRow
          label="運動偏好"
          icon={Heart}
          detail={state.interests.join('、')}
          action={() => go('preferences')}
        />
        <LinkRow
          label="付款方式"
          icon={CreditCard}
          detail={cardLabel(state.card)}
          action={() => go('P6-wallet')}
        />
        <LinkRow label="付款與退款" icon={ReceiptText} action={() => go('P6-ledger')} />
      </Card>
      <Card>
        <h3>常用資料</h3>
        {[
          ['姓名', state.fullName],
          ['手機', state.phone],
          ['常去地點', state.places.join('、') || '尚未設定'],
        ].map(([label, value]) => (
          <div key={label} className="between small">
            <span className="muted">{label}</span>
            <b>{value}</b>
          </div>
        ))}
      </Card>
    </Screen>
  )
}

function Settings() {
  const { state, go, update } = useApp()
  return (
    <Screen title="設定與說明" back="P9" tab="profile" className="me">
      <Card>
        <h3>場長與動態效果</h3>
        <div className="between">
          首頁小提醒
          <Toggle
            label="首頁小提醒"
            value={state.coachTips}
            change={() => update({ coachTips: !state.coachTips })}
          />
        </div>
        <div className="between">
          減少動態效果
          <Toggle label="減少動態效果" value={state.calm} change={() => update({ calm: !state.calm })} />
        </div>
        <p className="muted caption">也會遵循裝置的減少動態效果設定。</p>
      </Card>
      <Card className="me-menu">
        <LinkRow icon={CircleHelp} label="重新看功能介紹" action={() => go('guide')} />
        <LinkRow
          icon={WifiOff}
          label="模擬連線中斷"
          action={() => go('network', { simulateOffline: true })}
        />
      </Card>
      <Card>
        <h3>常見問題</h3>
        {[
          ['什麼時候可以預約？', '每週一 0:00 開放兩週後的時段，每人每次最多連續 2 小時。'],
          ['額滿了怎麼辦？', '選擇額滿時段，可查看其他場館、換時間或加入候補。'],
          ['如何改期或取消？', '打開「我的預約」，選擇預約詳情，即可改期或查看取消規則。'],
          ['如何找人一起打球？', '預約完成後選擇「是」，設定人數與分攤方式，再發出邀請。'],
          ['場長會做什麼？', '點場長可以擊掌，把場長拉開再放手會有不同的反應。'],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p className="small muted">{a}</p>
          </details>
        ))}
      </Card>
    </Screen>
  )
}

export default function Profile() {
  const { page, go, state, update } = useApp()
  if (page === 'P7') return <Notifications />
  if (page === 'P10') return <Account />
  if (page === 'verify') return <Verify />
  if (page === 'edit-profile') return <Edit />
  if (page === 'settings') return <Settings />
  if (page === 'records' || page === 'awards') return <ActivityPages />
  const goal = state.weeklyGoal * 4
  const count = state.workouts.length
  const earned = awards(state).filter(
    (a) => state.earned.includes(a.name) || a.current >= a.total,
  ).length
  return (
    <Screen
      title="想動就約，約了就動"
      tab="profile"
      className="me"
      right={
        <button aria-label="設定與說明" onClick={() => go('settings')}>
          <Settings2 size={20} />
        </button>
      }
    >
      <div className="between">
        <h1>{state.nickname}的運動</h1>
        <button className="small bold accent" onClick={() => go('P10')}>
          管理帳號
        </button>
      </div>
      <Card className="me-summary">
        <div className="between">
          <button onClick={() => go('records')}>
            <b>這個月・每週 {state.weeklyGoal} 次</b>
            <h1>
              {count} / {goal} 次
            </h1>
            <p className="small">
              {count >= goal ? '達標了，繼續保持！' : '再 ' + (goal - count) + ' 次就達標。'}
            </p>
          </button>
          <Mascot pose={count >= goal ? 'medal' : 'success'} size={90} interactive />
        </div>
        <span className="goal-line">
          <i style={{ width: Math.min(100, (100 * count) / goal) + '%' }} />
        </span>
      </Card>
      <Card className="me-menu">
        <LinkRow
          label="運動紀錄與統計"
          detail={count + ' 次'}
          icon={Activity}
          action={() => go('records')}
        />
        <LinkRow label="我的成就" detail={earned + ' / 4 枚'} icon={Medal} action={() => go('awards')} />
        <LinkRow label="場長的表情圖鑑" detail="9 款" icon={Smile} action={() => go('mascot')} />
        <LinkRow
          label="收藏場館"
          detail={state.favorites.length + ' 間'}
          icon={Heart}
          action={() => go('favorites')}
        />
        <LinkRow label="付款與退款" icon={ReceiptText} action={() => go('P6-ledger')} />
      </Card>
      <Card>
        <div className="between bold">
          大安羽球・週三 20:00
          <button
            className="accent"
            aria-label="收藏常用時段"
            aria-pressed={state.favorite}
            onClick={() => update({ favorite: !state.favorite })}
          >
            <Star size={18} fill={state.favorite ? 'currentColor' : 'none'} />
          </button>
        </div>
        <Button
          onClick={() =>
            go('F1-2', { slot: { ...defaultSlot, day: '週三 12/23' }, chosenSport: '羽球' })
          }
        >
          一鍵再約下週三 →
        </Button>
        <div className="between small bold">
          每週固定時段提醒
          <Toggle
            label="每週固定時段"
            value={state.weekly}
            change={() => update({ weekly: !state.weekly })}
          />
        </div>
        <p className="caption muted">可到時段列表確認空位，付款後預約才成立。</p>
      </Card>
      <Card className="me-menu">
        <LinkRow
          icon={UserRound}
          label="帳號與個人資料"
          detail={state.login + ' 登入'}
          action={() => go('P10')}
        />
        <LinkRow icon={Settings2} label="說明與常見問題" action={() => go('settings')} />
      </Card>
    </Screen>
  )
}
