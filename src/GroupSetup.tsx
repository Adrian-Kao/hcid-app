import { Asset } from './Asset'
import { useRef, useState } from 'react'
import { History } from 'lucide-react'
import { useApp, type AppState } from './appState'
import { Button, Card, Screen, Sheet } from './ui'
import { Mascot, Confetti } from './Mascot'
import { Info, Status, Notice, GuestPayment } from './GroupUI'
import {
  closeTeam,
  courtDetails,
  log,
  newTeam,
  replaceMember,
  saveTeam,
  teamFor,
  teamPage,
  totals,
  weekdays,
  type Team,
} from './groupState'

const suggestedTimes = ['週四 12/17 20:00', '週六 12/19 10:00']
const shareOptions = [
  ['LINE', '41f75e17d834d413', '#06c755'],
  ['Messenger', 'a5bbcfc6020d6b53', '#0084ff'],
  ['其他', '63ab071c05c96972', '#5e6660'],
  ['稍後再說', 'fbca83af638b4ddf', '#fae3de'],
]

export function CreateGroup() {
  const { page, state, go, update } = useApp()
  const [confirm, prompt] = useState(false)
  const treat = page === 'F3-1t'
  const draft = newTeam(state, treat)
  const { partySize, booking } = state
  const { court, when, deadline } = courtDetails(booking)
  const { fee, share, host } = totals(draft)
  const success = state.status === 'onsite' ? 'F1-5c' : booking.hours === 2 ? 'F1-5-2h' : 'F1-5'
  function generate() {
    const team = log(draft, 'invite', '已建立 ' + partySize + ' 人揪團・' + (treat ? '我請客' : '均分'))
    const oldEvents = state.team ? closeTeam(state.team).events : []
    go(treat ? 'F3-2t' : 'F3-2', {
      ...saveTeam(state, team),
      pastInvites: [...oldEvents, ...state.pastInvites].slice(0, 40),
    })
  }
  if (['pending', 'cancelled', 'transferred'].includes(state.status))
    return (
      <Screen title="找人一起" back="F1-6" tab="groups">
        <Card className="gp-empty">
          <Mascot pose="search" size={96} interactive />
          <h2>先確認場地，再找人一起</h2>
          <p className="muted small">揪團需要一筆已成立的預約。</p>
          <Button onClick={() => go(state.status === 'pending' ? 'F1-6' : 'F1-2')}>
            {state.status === 'pending' ? '回到待付款預約' : '找時段 →'}
          </Button>
        </Card>
      </Screen>
    )
  return (
    <Screen title="找人一起" tab="groups" back={success}>
      <Card className="group-card">
        <Status text="已成立" />
        <h3 className="group-court">{court}</h3>
        <Info icon="time">{when}</Info>
        <Info icon="fee">場地費 ${fee}</Info>
      </Card>
      <Card className="group-card">
        <div className="between">
          <p className="bold">幾個人（含自己）</p>
          <div className="group-counter">
            <button
              aria-label="減少人數"
              disabled={partySize <= 2}
              onClick={() => update({ partySize: partySize - 1 })}
            >
              −
            </button>
            <output>{partySize}</output>
            <button
              aria-label="增加人數"
              disabled={partySize >= 8}
              onClick={() => update({ partySize: partySize + 1 })}
            >
              ＋
            </button>
          </div>
        </div>
        <p className="bold">付款方式</p>
        <div className="row group-options">
          <button aria-pressed={!treat} onClick={() => go('F3-1', {}, true)}>
            <span>均分</span>
            <span>
              每人 ${Math.floor(fee / partySize)}，你{draft.onsite ? '現場付' : '先付'} ${fee}
            </span>
          </button>
          <button aria-pressed={treat} onClick={() => go('F3-1t', {}, true)}>
            <span>我請客</span>
            <span>同伴不用付，你付 ${fee}</span>
          </button>
        </div>
        {!treat && host !== share && (
          <p className="small muted">
            無法整除的 ${host - share} 由你負擔，你分攤 ${host}。
          </p>
        )}
        <p className="bold">回覆期限</p>
        <div className="group-deadline">
          <span>{deadline}</span>
          <span>前一天</span>
        </div>
      </Card>
      <Button onClick={() => (state.team && !state.team.closed ? prompt(true) : generate())}>
        產生邀請
      </Button>
      {confirm && (
        <Sheet className="group-sheet" onClose={() => prompt(false)}>
          <h2>要換成這個新揪團嗎？</h2>
          <p>目前只保留一個進行中的揪團。原揪團會結束，已收到的款項會退回同伴，場地預約不受影響。</p>
          <Button onClick={generate}>結束原揪團，產生新邀請</Button>
          <Button variant="plain" onClick={() => prompt(false)}>
            再想想
          </Button>
        </Sheet>
      )}
    </Screen>
  )
}

// A link carries only an event snapshot. Never include private contact or payment data.
// In the file preview, keep the user's local directory out of the copied text.
function invitationLink(team: Team) {
  const { day, start, hours, venue, sport } = team.court
  const query = new URLSearchParams({
    i: team.id,
    g: String(team.guest),
    d: day,
    s: String(start),
    h: String(hours),
    v: venue,
    a: sport ?? '羽球',
    f: String(team.fee),
    n: String(team.roster.length + 1),
  })
  const member = team.roster.find((m) => m.id === team.guest)
  if (member?.sponsored) query.set('sponsor', '1')
  if (member?.paid) query.set('paid', String(member.paid))
  const base =
    location.protocol === 'file:'
      ? location.pathname.split('/').pop()
      : location.origin + location.pathname
  return base + '#' + (team.treat ? 'F3-3t' : 'F3-3') + '?' + query
}
function readLink(state: AppState, treat: boolean) {
  const q = new URLSearchParams(location.hash.split('?')[1])
  if (!q.has('i')) return
  const id = q.get('i')!
  const guest = Number(q.get('g'))
  if (state.team?.id === id) {
    if (state.team.closed || !state.team.roster.some((m) => m.id === guest)) return null
    return { ...state.team, guest }
  }
  const size = Number(q.get('n')),
    start = Number(q.get('s')),
    hours = Number(q.get('h')),
    fee = Number(q.get('f'))
  const day = q.get('d') ?? '',
    venue = q.get('v') ?? ''
  if (
    !/^[a-z0-9]{1,16}$/.test(id) ||
    ![guest, size, start, hours, fee].every(Number.isInteger) ||
    size < 2 ||
    size > 8 ||
    start < 0 ||
    start > 23 ||
    hours < 1 ||
    hours > 3 ||
    fee < 0 ||
    fee > 10000 ||
    !/^週[一二三四五六日] \d{1,2}\/\d{1,2}$/.test(day) ||
    !venue ||
    venue.length > 20
  )
    return null
  const sport = q.get('a') === '桌球' ? '桌球' : '羽球'
  const snapshot = newTeam(
    { ...state, booking: { venue, day, start, hours, sport }, partySize: size, bookingTotal: fee },
    treat,
  )
  const target = snapshot.roster[snapshot.guest]
  const paid = Number(q.get('paid'))
  if (q.get('sponsor') === '1') target.sponsored = true
  if (Number.isInteger(paid) && paid > 0 && paid <= totals(snapshot).share) target.paid = paid
  return { ...snapshot, id, host: '團主' }
}

export function ShareInvitation() {
  const { page, state, go, update } = useApp()
  const team = teamFor(state, page)
  const { host, court: booking, treat } = team
  const { court, when } = courtDetails(booking)
  const { share } = totals(team)
  const [notice, setNotice] = useState({ text: '', id: 0 })
  const selected = team.roster.find((m) => m.id === team.guest)!
  const link = invitationLink(team)
  const input = useRef<HTMLInputElement>(null)
  async function copyLink() {
    let text = '已複製邀請連結'
    try {
      await navigator.clipboard.writeText(link)
      update({ team: log(team, 'invite', '已複製給' + selected.name + '的邀請連結') })
    } catch {
      input.current?.select()
      text = '已選取連結，請手動複製'
    }
    setNotice((prev) => ({ text, id: prev.id + 1 }))
  }
  function preview(label: string) {
    if (label === '稍後再說') return go(teamPage(team), saveTeam(state, team))
    const next = log(team, 'invite', label + '・邀請' + selected.name + '參加')
    go(treat ? 'F3-3t' : 'F3-3', saveTeam(state, next))
  }
  return (
    <Screen title="分享邀請" tab="groups" back={treat ? 'F3-1t' : 'F3-1'}>
      <div className="between">
        <h1 className="group-title">分享邀請</h1>
        <button className="row small bold accent" onClick={() => go('F3-invites')}>
          <History size={16} />
          邀請紀錄
        </button>
      </div>
      <Card>
        <p className="caption muted bold">邀請預覽</p>
        <h1>
          {host}
          {treat ? '請你打' : '揪你打'}
          {booking.sport ?? '羽球'}
        </h1>
        <Info icon="time">{when}</Info>
        <Info icon="location">{court}</Info>
        <Info icon="fee">{treat || selected.sponsored ? host + '請客' : '每人 $' + share}</Info>
      </Card>
      <Card className="group-share">
        <div className="between">
          <p className="bold">邀請連結</p>
          <select
            className="gp-picker"
            aria-label="邀請對象"
            value={team.guest}
            onChange={(e) => {
              const guest = Number(e.target.value)
              update({ team: { ...team, guest } })
            }}
          >
            {team.roster.map((m) => (
              <option value={m.id} key={m.id}>
                給{m.name}
              </option>
            ))}
          </select>
        </div>
        <div className="between group-link">
          <input
            readOnly
            ref={input}
            aria-label="邀請連結"
            value={link}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button aria-label="複製邀請連結" onClick={copyLink}>
            <Asset src="./assets/ea58f4fd3e8ff4aa.svg" alt="" />
          </button>
        </div>
        <div className="group-channels">
          {shareOptions.map(([label, icon, background]) => (
            <button key={label} onClick={() => preview(label)}>
              <span style={{ background }}>
                <Asset src={'./assets/' + icon + '.svg'} alt="" />
              </span>
              {label}
            </button>
          ))}
        </div>
        <p className="caption muted group-center">
          點選分享方式，預覽同伴收到的邀請。
          <br />
          這是前端示範，不會實際傳送訊息。
        </p>
      </Card>
      {notice.text && <Notice key={notice.id}>{notice.text}</Notice>}
    </Screen>
  )
}

export function Invitation() {
  const { page, state, go } = useApp()
  const [pay, processing] = useState(false)
  const [answered, respond] = useState('')
  const [proposing, showProposal] = useState(false)
  const sent = page === 'F3-3s'
  const incoming = readLink(state, page === 'F3-3t')
  const external = !!incoming && incoming.id !== state.team?.id
  const team = incoming ?? teamFor(state, page)
  const { court: booking, host, roster } = team
  const { when, court, replyBy } = courtDetails(booking)
  const guest = roster.find((m) => m.id === team.guest)!
  const { fee, share, size } = totals(team)
  const due = guest.sponsored ? 0 : share - guest.paid
  const treat = team.treat || guest.sponsored
  const accepted = guest.reply === 'yes' && !due && !sent
  function finish() {
    processing(false)
    if (external) return respond('已回覆參加')
    const ownProposal = (team.proposedBy ?? team.guest) === guest.id
    const next = log(
      replaceMember(ownProposal ? { ...team, suggested: undefined, proposedBy: undefined } : team, {
        ...guest,
        reply: 'yes',
        paid: guest.sponsored ? 0 : share,
      }),
      'reply',
      guest.name + '已加入' + (due ? '，付款 $' + due : ''),
    )
    go(teamPage(next), saveTeam(state, next))
  }
  if (incoming === null || team.closed)
    return (
      <Screen title="好友邀請" back="F1-1">
        <Card className="gp-empty">
          <Mascot pose="rest" size={110} interactive />
          <h2>這份邀請已結束</h2>
          <p className="small muted">請向團主索取新連結。</p>
          <Button onClick={() => go('F1-1')}>探索其他時段</Button>
        </Card>
      </Screen>
    )
  return (
    <Screen
      title="▣ 作伙來溫動"
      right={
        !external && (
          <button className="accent small bold" onClick={() => go(teamPage(team))}>
            回到揪團
          </button>
        )
      }
    >
      <p className="caption muted bold">溫動場・好友邀請</p>
      <div className="group-heading">
        <h1>
          {host}
          {treat ? '請你打' : '揪你打'}
          {booking.sport ?? '羽球'}
        </h1>
        {!sent && <Mascot pose="party" size={80} interactive />}
      </div>
      {sent ? (
        <Card className="group-sent">
          <h3>
            已告訴{host}：你
            {team.suggested?.join('、') || state.proposedTimes.join('、') || suggestedTimes[0]} 可以
          </h3>
          <p className="muted">
            這次不用付錢
            <br />
            {host}決定改時間的話，會再傳 LINE 通知你
          </p>
          <button className="bold accent" onClick={() => go('F3-4v', { groupPage: 'F3-4v' })}>
            （示範）切回{host}的手機 →
          </button>
        </Card>
      ) : answered ? (
        <Card className="gp-empty">
          <Confetti />
          <h2>{answered}</h2>
          <p>這是邀請預覽，沒有實際扣款，也不會跨裝置同步。</p>
          <Button variant="secondary" onClick={() => respond('')}>
            返回邀請
          </Button>
        </Card>
      ) : (
        <Card>
          <Info icon="time">{when}</Info>
          <Info icon="location">{court}</Info>
          <Info icon="fee">
            {treat ? (
              <>
                <strong>不用付錢</strong>（{host}請客）
              </>
            ) : (
              <>
                <strong>{accepted ? '已付 $' + guest.paid : '你要付 $' + due}</strong>（{size} 人均分 $
                {fee}）
              </>
            )}
          </Info>
          <Info icon="user">
            已加入：
            {[
              host + '（發起）',
              ...roster.filter((m) => m.id !== guest.id && m.reply === 'yes').map((m) => m.name),
            ].join('、')}
          </Info>
          {!external && (
            <Info icon="user">
              {accepted ? '已回覆：' : '還在等：'}你（{guest.name}）
            </Info>
          )}
          {accepted ? (
            <Button onClick={() => go(teamPage(team))}>已參加，查看揪團</Button>
          ) : (
            <Button onClick={() => (due ? processing(true) : finish())}>
              {due ? '我要去，付 $' + due : '我要去'}
            </Button>
          )}
          {!accepted && (
            <Button
              variant="secondary"
              onClick={() => (external ? showProposal(true) : go('F3-3p', { team }))}
            >
              這次不行
            </Button>
          )}
          <p className="small bold muted group-center">不用下載 App　·　不用先註冊</p>
          <p className="small group-reply">{replyBy} 前回覆</p>
        </Card>
      )}
      {pay && <GuestPayment onComplete={finish} />}
      {proposing && (
        <SuggestTimes
          onCancel={() => showProposal(false)}
          onSubmit={(times) => {
            showProposal(false)
            respond('已提議 ' + times.join('、'))
          }}
        />
      )}
    </Screen>
  )
}

export function SuggestTimes({
  onCancel,
  onSubmit,
}: {
  onCancel?: () => void
  onSubmit?: (times: string[]) => void
}) {
  const { go, state, back } = useApp()
  const team = teamFor(state, 'F3-3p')
  const [selected, setSelected] = useState([suggestedTimes[0]])
  const [other, setOther] = useState(false)
  const [date, setDate] = useState('2026-12-20')
  const [hour, setHour] = useState(14)
  function toggle(time: string) {
    setOther(false)
    setSelected((times) => (times.includes(time) ? times.filter((t) => t !== time) : [...times, time]))
  }
  function submit() {
    const d = new Date(date + 'T12:00')
    const custom =
      '週' + weekdays[d.getDay()] + ' ' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hour + ':00'
    const times = other ? [custom] : selected
    if (onSubmit) return onSubmit(times)
    const guest = team.roster.find((m) => m.id === team.guest)!
    const next = log(
      replaceMember({ ...team, suggested: times, proposedBy: guest.id }, { ...guest, reply: 'no' }),
      'reply',
      guest.name + '提議 ' + times.join('、'),
    )
    go('F3-3s', saveTeam(state, next))
  }
  return (
    <Sheet className="group-sheet" onClose={onCancel ?? back}>
      <h2>這次不行嗎？</h2>
      <p className="muted">
        以下為其他可能成團的時間，選你可以的時間（可複選），團主會看到大家的回覆再決定，先不用付錢。
      </p>
      <Card className="group-card group-times">
        {suggestedTimes.map((time) => (
          <button key={time} aria-pressed={selected.includes(time)} onClick={() => toggle(time)}>
            {time.replace(/ (\d+:00)$/, '　$1')}
          </button>
        ))}
        <button
          aria-pressed={other}
          onClick={() => {
            setSelected([])
            setOther(!other)
          }}
        >
          都不行，其他時段＿＿＿＿
        </button>
        {other && (
          <div className="row">
            <input
              aria-label="提議日期"
              type="date"
              min="2026-12-14"
              max="2026-12-27"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <select aria-label="提議時間" value={hour} onChange={(e) => setHour(Number(e.target.value))}>
              {Array.from({ length: 16 }, (_, i) => (
                <option key={i} value={i + 6}>
                  {i + 6}:00
                </option>
              ))}
            </select>
          </div>
        )}
      </Card>
      <Button
        disabled={other ? !date || date < '2026-12-14' || date > '2026-12-27' : selected.length === 0}
        onClick={submit}
      >
        告訴{onSubmit ? '團主' : team.host}
      </Button>
      <Button variant="plain" onClick={onCancel ?? back}>
        我還是要去
      </Button>
    </Sheet>
  )
}
