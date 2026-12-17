import { useState } from 'react'
import {
  ArrowUpRight,
  ChevronRight,
  Clock3,
  History,
  Send,
  UserRoundPlus,
  UsersRound,
  WalletCards,
} from 'lucide-react'
import { useApp } from './appState'
import { Button, Card, Screen, Sheet } from './ui'
import { Mascot } from './Mascot'
import { Avatar, Info, Meter, Notice, Status, memberStatus } from './GroupUI'
import {
  closeTeam,
  courtDetails,
  log,
  now,
  rebalance,
  replaceMember,
  saveTeam,
  teamPage,
  totals,
  type Member,
  type Team,
} from './groupState'

const sharePage = (team: Team) => (team.treat ? 'F3-2t' : 'F3-2')
type Action = 'add' | 'rename' | 'detail' | 'remove' | 'cover' | 'paid' | 'cancel'
type Drawer = { type: Action; id?: number }

function MemberSheet({
  team,
  action,
  dismiss,
}: {
  team: Team
  action: Drawer
  dismiss: (msg?: string) => void
}) {
  const { state, go, update } = useApp()
  const { type, id } = action
  const m = team.roster.find((member) => member.id === id)
  const [edit, setEdit] = useState(type)
  const [name, setName] = useState(m?.name ?? '')
  const { size, share, credit } = totals(team)
  const duplicate =
    team.host === name.trim() ||
    team.roster.some((other) => other.id !== id && other.name === name.trim())
  const person = (
    <div className="row gp-person">
      <Avatar name={m?.name ?? team.host} tone={(m?.id ?? -1) + 1} />
      <h2>{m?.name ?? team.host}</h2>
      {m && <Status text={memberStatus(team, m)} />}
    </div>
  )
  const actions = (
    <Button variant="plain" onClick={() => dismiss()}>
      先不要
    </Button>
  )

  function save(
    next: Team,
    message: string,
    kind: 'manage' | 'payment' | 'invite' | 'reply' = 'manage',
  ) {
    update(saveTeam(state, log(next, kind, message)))
    dismiss(message)
  }

  if (edit === 'cancel')
    return (
      <Sheet className="group-sheet" onClose={() => dismiss()}>
        <div className="row">
          <Mascot pose="sad" size={72} />
          <h2>確定要取消揪團？</h2>
        </div>
        <p>同伴將收到取消通知，邀請連結會失效。場地預約會保留，費用由你負擔。</p>
        {credit > 0 && <p className="bold accent">同伴已付的 ${credit} 將在 3–5 個工作天內原路退回。</p>}
        <Button
          onClick={() => {
            const next = closeTeam(team)
            go('F3-off', saveTeam(state, next), true)
          }}
        >
          確認取消揪團
        </Button>
        <Button variant="plain" onClick={() => dismiss()}>
          保留揪團
        </Button>
      </Sheet>
    )

  if (edit === 'add' || edit === 'rename') {
    const add = edit === 'add'
    const valid = name.trim() && !duplicate && (!add || size < 8)
    const nextShare = Math.floor(team.fee / (size + 1))
    function submit() {
      if (!valid) return
      const nick = name.trim()
      if (add) {
        const guest = team.nextId
        const next = rebalance(team, [
          ...team.roster,
          { id: guest, name: nick, reply: 'waiting', paid: 0 },
        ])
        save({ ...next, guest, nextId: guest + 1 }, '已將' + nick + '加入邀請名單', 'invite')
      } else if (m) save(replaceMember(team, { ...m, name: nick }), m.name + ' 已改名為 ' + nick)
    }
    return (
      <Sheet className="group-sheet" onClose={() => dismiss()}>
        <h2>{add ? '新增同伴' : '修改同伴暱稱'}</h2>
        <label className="small muted" htmlFor="gp-nick">
          揪團暱稱，最多 8 個字
        </label>
        <input
          id="gp-nick"
          className="gp-input"
          maxLength={8}
          value={name}
          placeholder="例：小安"
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) submit()
          }}
        />
        {duplicate && (
          <p role="alert" className="accent">
            已有這個暱稱，請換一個。
          </p>
        )}
        {add && (
          <div className="gp-note">
            {team.treat ? (
              '這次由你請客，同伴不必付款。'
            ) : (
              <>
                加入後共 {size + 1} 人，每人分攤 ${nextShare}。<br />
                已付同伴多付的部分將原路退回。
              </>
            )}
          </div>
        )}
        <Button disabled={!valid} onClick={submit}>
          {add ? '加入邀請名單' : '儲存暱稱'}
        </Button>
        {actions}
      </Sheet>
    )
  }
  if (!m) return null
  const due = share - m.paid
  const rest = team.roster.filter((other) => other.id !== m.id)
  if (edit === 'remove')
    return (
      <Sheet className="group-sheet" onClose={() => dismiss()}>
        <h2>從名單移除{m.name}？</h2>
        <p>
          剩下 {size - 1} 人。
          {!team.treat && (
            <>每人改分攤 ${Math.floor(team.fee / (size - 1))}，差額會列在分帳明細，不會自動扣款。</>
          )}
        </p>
        {m.paid > 0 && (
          <p className="bold accent">
            {m.name}已付的 ${m.paid} 將原路退回。
          </p>
        )}
        <Button onClick={() => save(rebalance(team, rest), '已移除' + m.name)}>確認移除</Button>
        {actions}
      </Sheet>
    )
  if (edit === 'paid' || edit === 'cover')
    return (
      <Sheet className="group-sheet" onClose={() => dismiss()}>
        <h2>
          {edit === 'paid'
            ? '收到' + m.name + '的 $' + due + '？'
            : '替' + m.name + '負擔 $' + due + '？'}
        </h2>
        <p>
          {edit === 'paid'
            ? '只會更新這筆分帳紀錄，不會向同伴扣款。'
            : '這筆費用會由你分攤，不再向同伴收取。'}
        </p>
        <Button
          onClick={() =>
            edit === 'paid'
              ? save(replaceMember(team, { ...m, paid: share }), m.name + '已付款 $' + due, 'payment')
              : save(
                  replaceMember(team, { ...m, sponsored: true }),
                  '你替' + m.name + '負擔 $' + due,
                  'payment',
                )
          }
        >
          {edit === 'paid' ? '確認已收到' : '確認代付'}
        </Button>
        {actions}
      </Sheet>
    )
  const unpaid = m.reply === 'yes' && due > 0 && !m.sponsored
  return (
    <Sheet className="group-sheet" onClose={() => dismiss()}>
      {person}
      <div className="gp-note">
        <div className="between">
          應付金額<b>${m.sponsored ? 0 : share}</b>
        </div>
        <div className="between">
          已收金額<b>${m.paid}</b>
        </div>
        {m.reminder && (
          <div className="between">
            上次提醒<b>{m.reminder}</b>
          </div>
        )}
      </div>
      {unpaid && (
        <>
          <Button onClick={() => setEdit('paid')}>登記已收款 ${due}</Button>
          {!m.paid && (
            <Button variant="secondary" onClick={() => setEdit('cover')}>
              我幫忙付
            </Button>
          )}
        </>
      )}
      {(unpaid || m.reply !== 'yes') && (
        <>
          <Button
            variant={unpaid ? 'plain' : 'primary'}
            disabled={!!m.reminder}
            onClick={() => {
              save(
                replaceMember(team, { ...m, reminder: now() }),
                '已提醒' + m.name + (unpaid ? '付款' : '回覆'),
                'invite',
              )
            }}
          >
            {m.reminder ? '已提醒' : unpaid ? '提醒付款' : '提醒回覆'}
          </Button>
          <button
            className="between gp-line"
            onClick={() => go(sharePage(team), { team: { ...team, guest: m.id } })}
          >
            再次分享邀請
            <ArrowUpRight size={17} />
          </button>
        </>
      )}
      <button className="between gp-line" onClick={() => setEdit('rename')}>
        修改暱稱
        <ChevronRight size={17} />
      </button>
      {size > 2 ? (
        <button className="between gp-line accent" onClick={() => setEdit('remove')}>
          移除同伴
          <ChevronRight size={17} />
        </button>
      ) : (
        <p className="caption muted">揪團至少需要 2 人。若沒有其他同伴，可在管理頁取消揪團。</p>
      )}
      <Button variant="plain" onClick={() => dismiss()}>
        完成
      </Button>
    </Sheet>
  )
}

export function Roster({
  team,
  manage = false,
  ledger = false,
}: {
  team: Team
  manage?: boolean
  ledger?: boolean
}) {
  const { go } = useApp()
  const [action, setAction] = useState<Drawer>()
  const [notice, show] = useState({ id: 0, message: '' })
  const { host, size, share } = totals(team)
  return (
    <>
      <div className="between">
        <h3>{manage ? '團員名單（' + size + '／8）' : ledger ? '每人分攤' : '同伴狀態'}</h3>
        {!manage && (
          <button className="row small bold accent" onClick={() => go('F3-manage')}>
            管理團員
            <ChevronRight size={14} />
          </button>
        )}
      </div>
      <div className="gp-roster">
        <div className="row gp-person">
          <Avatar name={team.host} />
          <b>{team.host}（你）</b>
          {ledger ? (
            <strong>${host}</strong>
          ) : (
            <Status text={team.onsite ? '現場付款' : team.treat ? '已請客' : '已付款'} />
          )}
        </div>
        {team.roster.map((m) => (
          <button
            key={m.id}
            className="row gp-person"
            aria-label={m.name + '，' + memberStatus(team, m) + '，查看團員詳情'}
            onClick={() => setAction({ type: 'detail', id: m.id })}
          >
            <Avatar name={m.name} tone={m.id + 1} />
            <b>{m.name}</b>
            {ledger ? (
              <span className="gp-amount">
                <b>${m.sponsored ? 0 : share}</b>
                <small className="muted">{memberStatus(team, m)}</small>
              </span>
            ) : (
              <Status text={memberStatus(team, m)} />
            )}
            <ChevronRight size={15} className="muted" />
          </button>
        ))}
      </div>
      {manage && (
        <>
          <Button variant="secondary" disabled={size >= 8} onClick={() => setAction({ type: 'add' })}>
            <UserRoundPlus size={20} />
            {size >= 8 ? '已達 8 人上限' : '新增同伴'}
          </Button>
          <button className="gp-line between" onClick={() => go(sharePage(team))}>
            分享邀請連結
            <Send size={17} />
          </button>
          <button className="gp-line between" onClick={() => go('F3-invites')}>
            邀請紀錄
            <History size={17} />
          </button>
          <button className="gp-line between" onClick={() => go('F3-ledger')}>
            分帳明細
            <WalletCards size={17} />
          </button>
          <Button variant="plain" onClick={() => setAction({ type: 'cancel' })}>
            取消揪團
          </Button>
        </>
      )}
      {action && (
        <MemberSheet
          team={team}
          action={action}
          dismiss={(message) => {
            setAction(undefined)
            if (message) show((prev) => ({ id: prev.id + 1, message }))
          }}
        />
      )}
      {notice.message && <Notice key={notice.id}>{notice.message}</Notice>}
    </>
  )
}

function Timeline({ events }: { events: Team['events'] }) {
  return (
    <ol className="gp-timeline">
      {events.map((event, i) => {
        const Icon =
          event.kind === 'invite'
            ? Send
            : event.kind === 'payment'
              ? WalletCards
              : event.kind === 'reply'
                ? UsersRound
                : Clock3
        return (
          <li key={i} className="row">
            <span className={'gp-insignia ' + event.kind}>
              <Icon size={16} />
            </span>
            <div>
              <b>{event.message}</b>
              <p className="caption muted">{event.time}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function Ledger({ team, closed }: { team: Team; closed: boolean }) {
  const { host, fee, pending, credit, size, settled, share, refund } = totals(team)
  const { when, court } = courtDetails(team.court)
  const records = team.events.filter(
    (e) => e.kind === 'payment' || e.kind === 'reply' || e.kind === 'manage',
  )
  return (
    <>
      <Card className="group-card">
        <p className="caption muted bold">
          {team.treat ? '我請客' : size + ' 人均分'}・
          {closed ? '揪團已取消' : settled ? '已結清' : pending ? '等待回覆' : '尚未收齊'}
        </p>
        <h2>{court}</h2>
        <Info icon="time">{when}</Info>
        <div className="between">
          場地總額<b>${fee}</b>
        </div>
        <div className="between">
          同伴已付<b>${credit}</b>
        </div>
        {closed ? (
          <p className="small muted">已取消揪團，已收金額會退回同伴。</p>
        ) : (
          <>
            <Meter value={credit} total={refund || fee} label="同伴已付" />
            <div className="between gp-line bold">
              {team.onsite ? '現場付清後，你分攤' : '你最後分攤'}
              <h2 className="accent">${host}</h2>
            </div>
            <div className="gp-note">
              {team.treat ? (
                '本場由你全額負擔，不需收款。'
              ) : (
                <>
                  每位同伴分攤 ${share}。
                  {fee % size > 0 && '餘額 $' + (fee % size) + ' 已計入你的份額。'}
                  {team.onsite
                    ? '到場付款時扣除同伴已付款項。'
                    : settled
                      ? '已退回 $' + refund + '，約 3–5 個工作天入帳。'
                      : '收齊後預計退回 $' + refund + '。'}
                </>
              )}
            </div>
          </>
        )}
      </Card>
      {!closed && (
        <Card className="group-card">
          <Roster team={team} ledger />
        </Card>
      )}
      {records.length > 0 && (
        <Card className="group-card">
          <h3>分帳動態</h3>
          <Timeline events={records} />
        </Card>
      )}
    </>
  )
}

export function GroupManage({ team }: { team: Team }) {
  const { page, go, state } = useApp()
  const [filter, choose] = useState('本次')
  const history = page === 'F3-invites',
    money = page === 'F3-ledger'
  const current = team.events.filter((e) => e.kind !== 'payment')
  const events = filter === '本次' ? current : state.pastInvites.filter((e) => e.kind !== 'payment')
  const { court, when } = courtDetails(team.court)
  return (
    <Screen
      title={history ? '邀請紀錄' : money ? '分帳明細' : '管理團員'}
      back={teamPage(team)}
      tab="groups"
      className="gp-manage"
    >
      {history ? (
        <>
          <div className="gp-filters">
            {['本次', '過去'].map((v) => (
              <button key={v} aria-pressed={v === filter} onClick={() => choose(v)}>
                {v}
              </button>
            ))}
          </div>
          {events.length ? (
            <Card className="group-card">
              <Timeline events={events} />
            </Card>
          ) : (
            <Card className="gp-empty">
              <Mascot pose="rest" size={100} interactive />
              <h2>還沒有{filter === '過去' ? '過去的' : ''}邀請紀錄</h2>
              <p className="small muted">分享邀請、同伴回覆或發出提醒後，這裡會依時間顯示紀錄。</p>
            </Card>
          )}
          {!team.closed && <Button onClick={() => go(sharePage(team))}>分享這一場</Button>}
        </>
      ) : money ? (
        <Ledger team={team} closed={team.closed} />
      ) : (
        <>
          <Card className="group-card">
            <h3>{court}</h3>
            <Info icon="time">{when}</Info>
          </Card>
          <Card className="group-card">
            <Roster team={team} manage />
          </Card>
        </>
      )}
    </Screen>
  )
}
