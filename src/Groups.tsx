import { useEffect, useMemo, useState } from 'react'
import { ChevronRight, History, Send, WalletCards } from 'lucide-react'
import { useApp } from './appState'
import { activate, courtConflict } from './payments'
import { Button, Card, Screen, Sheet } from './ui'
import { Confetti, Mascot } from './Mascot'
import { CreateGroup, ShareInvitation, Invitation, SuggestTimes } from './GroupSetup'
import { GroupManage, Roster } from './GroupManage'
import { GroupTabs, GuestPayment, Info, Meter, Notice, Status } from './GroupUI'
import { courtDetails, log, now, saveTeam, teamFor, teamPage, totals, type Team } from './groupState'
import './groups.css'

function ProposedTime({ team }: { team: Team }) {
  const { state, go } = useApp()
  const options = team.suggested!
  const [choice, select] = useState(options[0])
  const [weekday, date, time] = choice.split(' ')
  const short = weekday + ' ' + time
  const slot = { ...team.court, day: weekday + ' ' + date, start: parseInt(time, 10) }
  const owner = state.transactions?.find((t) => t.kind === 'court' && t.id === team.bookingId)
  const conflict = courtConflict(state, slot, team.bookingId)
  const guest = team.roster.find((m) => m.id === (team.proposedBy ?? team.guest))!
  return (
    <Card className="group-card group-proposal">
      <p className="bold">
        {guest.name}這次不行，提議改到{choice}
      </p>
      {options.length > 1 && (
        <select aria-label="選擇提議的時段" value={choice} onChange={(e) => select(e.target.value)}>
          {options.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      )}
      <div className="between">
        <span>{team.host}（你）</span>
        <strong>✓ 可以</strong>
      </div>
      {team.roster.map((m) => (
        <div key={m.id} className="between">
          <span>{m.name}</span>
          {m.id !== guest.id && m.reply === 'waiting' ? (
            <strong className="muted">？還沒回</strong>
          ) : (
            <strong>✓ 可以</strong>
          )}
        </div>
      ))}
      <p className="caption muted">{conflict || short + ' 目前剩 1 場。確認前，原時段會保留。'}</p>
      <Button
        disabled={!!conflict}
        onClick={() => go('P6r2', { ...(owner ? activate(owner) : {}), slot })}
      >
        改到{short} →
      </Button>
    </Card>
  )
}

function GroupProgress({ team }: { team: Team }) {
  const { page, state, go, update } = useApp()
  const { short, deadline } = courtDetails(team.court)
  const { size, settled, fee, pending, collected, share, refund } = totals(team)
  const { treat, roster } = team
  const reminding = page === 'F3-4a' || page === 'F3-4b'
  const guest = roster.find((m) => m.id === team.guest)!
  const due = (m: Team['roster'][number]) => m.reply === 'yes' && m.paid < share && !m.sponsored
  const needsPayment = roster.some(due)
  const outstanding = roster.filter((m) => (needsPayment ? due(m) : m.reply === 'waiting'))
  const [message, notify] = useState('')
  const reminded = reminding || outstanding.every((m) => !!m.reminder)
  useEffect(() => {
    if (!reminding || team.closed || settled) return
    const timer = window.setTimeout(
      () => {
        if (page === 'F3-4a') {
          go('F3-4b', {}, true)
          return
        }
        // Only the named prototype participant automatically responds.
        const names: string[] = []
        const roster = team.roster.map((m) => {
          if (m.name !== '小雅' || m.sponsored || m.reply !== 'yes' || m.paid === share) return m
          names.push(m.name)
          return { ...m, paid: share }
        })
        const next = names.length
          ? log({ ...team, roster }, 'payment', names.join('、') + '付款了')
          : team
        go(teamPage(next), saveTeam(state, next), true)
      },
      page === 'F3-4a' ? 2500 : 4000,
    )
    return () => window.clearTimeout(timer)
  }, [page, team, go, state, settled, reminding, share])

  function remind() {
    const message =
      '已提醒' + outstanding.map((m) => m.name).join('、') + (needsPayment ? '付款' : '回覆')
    const next = log(
      { ...team, roster: roster.map((m) => (outstanding.includes(m) ? { ...m, reminder: now() } : m)) },
      'invite',
      message,
    )
    if (!pending && needsPayment && outstanding.some((m) => m.name === '小雅')) {
      go('F3-4a', saveTeam(state, next))
    } else {
      update(saveTeam(state, next))
      notify(message)
    }
  }

  return (
    <Screen
      title={treat || settled ? '想動就約，約了就動' : '做伙來溫動'}
      tab="groups"
      className="gp-host"
    >
      <div className="group-heading">
        <h1 className="group-title">揪團</h1>
        <button className="row small bold accent" onClick={() => go('F3-invites', { team })}>
          <History size={16} />
          邀請紀錄
        </button>
      </div>
      <GroupTabs />
      <div className="group-progress">
        {team.suggested?.length ? <ProposedTime team={team} /> : null}
        <Card className={'group-card gp-summary' + (settled ? ' finished' : '')}>
          <div className="between">
            <div className="gp-score">
              <h3 className="group-where">{short}</h3>
              <h2>{treat ? team.host + '請客 $' + fee : '已收 $' + collected + '／$' + fee}</h2>
            </div>
            <Mascot pose={settled ? 'party' : reminding ? 'run' : 'wait'} size={74} interactive />
          </div>
          <Meter
            value={treat ? size - pending : collected}
            total={treat ? size : fee}
            label={treat ? '回覆進度' : '收款進度'}
          />
          <p className="small muted">
            {treat
              ? '已確認 ' + (size - pending) + '／' + size + ' 人。回覆期限 ' + deadline
              : team.onsite
                ? '到場付款時，扣除同伴已付款項。'
                : settled
                  ? '已退回你 $' + refund + '，3–5 個工作天到帳。'
                  : '同伴全數付款後，退回你 $' + refund + '。'}
          </p>
          <button className="between gp-line accent bold" onClick={() => go('F3-ledger', { team })}>
            <span className="row">
              <WalletCards size={16} />
              分帳明細
            </span>
            <ChevronRight size={16} />
          </button>
        </Card>
        <Card className="group-card">
          <Roster team={team} />
          {!!outstanding.length && (
            <Button variant="secondary" disabled={reminded} onClick={remind}>
              {reminded
                ? '已提醒（' + (outstanding[0].reminder?.split(' ')[1] ?? '14:02') + '）'
                : !needsPayment
                  ? outstanding.length === 1
                    ? '提醒' + outstanding[0].name + '回覆'
                    : '提醒同伴回覆'
                  : team.suggested
                    ? '提醒' + outstanding[0].name + '付款'
                    : '提醒同伴付款'}
            </Button>
          )}
          {needsPayment && (
            <p className="small muted">點選同伴可提醒付款或幫忙代付。未付款的份額不會自動扣款。</p>
          )}
          {!settled && (
            <Button
              variant="secondary"
              onClick={() => {
                const target =
                  guest.reply === 'yes' && guest.paid >= share ? outstanding[0]?.id : team.guest
                go(treat ? 'F3-2t' : 'F3-2', { team: { ...team, guest: target ?? team.guest } })
              }}
            >
              <Send size={18} />
              再次分享邀請
            </Button>
          )}
        </Card>
        {settled && (
          <Button variant="plain" onClick={() => go('F1-6')}>
            查看我的預約
          </Button>
        )}
      </div>
      {page === 'F3-4a' && <Notice>已提醒小雅付款，她會收到 LINE 通知。</Notice>}
      {!!message && <Notice key={message}>{message}</Notice>}
      {settled && (
        <>
          <Confetti />
          <Notice>
            {treat
              ? '大家都到齊了，準備開打！'
              : (team.events[0]?.message === '小雅付款了' ? '小雅付款了，' : '') + '大家都付清了'}
          </Notice>
        </>
      )}
    </Screen>
  )
}

function EmptyGroup({ team }: { team: Team }) {
  const { state, go } = useApp()
  const available = ['paid', 'onsite', 'rescheduled', 'extended'].includes(state.status)
  const refund = totals(team).credit
  return (
    <Screen tab="groups">
      <div className="between">
        <h1 className="group-title">揪團</h1>
        <button className="accent small bold" onClick={() => go('F3-invites')}>
          邀請紀錄
        </button>
      </div>
      <GroupTabs />
      <Card className="gp-empty">
        <Mascot pose="rest" size={116} interactive />
        <h2>目前沒有進行中的揪團</h2>
        <p className="small muted">
          上次的揪團已結束。
          <br />
          {refund
            ? '同伴的 $' + refund + ' 將在 3–5 個工作天內原路退回。'
            : '下次運動，再邀朋友一起來！'}
        </p>
        {available && <Button onClick={() => go('F3-1')}>用現有預約發起揪團</Button>}
        <Button variant={available ? 'plain' : 'primary'} onClick={() => go('F1-2')}>
          找其他時段 →
        </Button>
      </Card>
    </Screen>
  )
}

function JoinedGroup() {
  const { page, state, go, update } = useApp()
  const left = !state.joined
  const [proposal, propose] = useState(false)
  const [history, view] = useState(false)
  return (
    <Screen title="想動就約，約了就動" tab="groups" className="group-joined">
      <h1 className="group-title">揪團</h1>
      <GroupTabs joined />
      {!left ? (
        <Card className="group-card group-current">
          <div className="between">
            <b>阿傑揪的</b>
            <Status text="已付款" />
          </div>
          <Info icon="time">週日 12/20　14:00–15:00</Info>
          <Info icon="venue">信義運動中心・羽球場 A</Info>
          <Info icon="fee">已付 $100</Info>
          <Info icon="people">已付款：阿傑（發起）、你、小雅</Info>
          <Info icon="user">還在等：老周</Info>
          <button className="gp-line between" onClick={() => go('F3-settle')}>
            我的分帳明細
            <ChevronRight size={16} />
          </button>
          <button className="gp-line between" onClick={() => propose(true)}>
            {state.otherProposal ? '修改我的提議' : '提議其他時間'}
            <ChevronRight size={16} />
          </button>
          {state.otherProposal && (
            <div className="gp-note">
              已提議 {state.otherProposal.join('、')}。團主確認前，原時段仍保留。
            </div>
          )}
          <Button variant="plain" onClick={() => go('P8c')}>
            退出這個揪團
          </Button>
        </Card>
      ) : (
        <Card className="gp-empty">
          <Mascot pose="rest" size={96} interactive />
          <h2>還沒參加其他揪團</h2>
          <p className="muted small">
            阿傑的週日羽球團還有空位。
            <br />
            上次的 $100 退款仍會照常處理。
          </p>
          <Button onClick={() => go('F3-rejoin')}>重新查看邀請</Button>
        </Card>
      )}
      <Card className="group-card group-history">
        <p className="muted">過去參加的</p>
        <button className="between" onClick={() => view(true)}>
          12/6 小雅揪的・中正運動中心 桌球
          <ChevronRight size={16} />
        </button>
      </Card>
      {page === 'P8x' && left && <Notice>已退出，退款 $100 處理中</Notice>}
      {proposal && (
        <SuggestTimes
          onCancel={() => propose(false)}
          onSubmit={(otherProposal) => {
            update({ otherProposal })
            propose(false)
          }}
        />
      )}
      {history && (
        <Sheet className="group-sheet" onClose={() => view(false)}>
          <h2>小雅揪的桌球團</h2>
          <Info icon="time">週日 12/6　16:00–17:00</Info>
          <Info icon="venue">中正運動中心・桌球桌 B</Info>
          <Info icon="fee">2 人均分・已付 $100</Info>
          <Button onClick={() => view(false)}>完成</Button>
        </Sheet>
      )}
    </Screen>
  )
}

function GuestSummary() {
  const { page, state, go } = useApp()
  const [pay, processing] = useState(false)
  const ledger = page === 'F3-settle' || state.joined
  return (
    <Screen title={ledger ? '我的分帳明細' : '阿傑的邀請'} tab="groups" back="P8">
      <Card>
        <div className="between">
          <h2>週日來打羽球</h2>
          <Mascot pose="party" size={80} interactive />
        </div>
        <Info icon="time">週日 12/20　14:00–15:00</Info>
        <Info icon="venue">信義運動中心・羽球場 A</Info>
        <Info icon="people">阿傑（發起）、你、小雅、老周</Info>
      </Card>
      <Card>
        <div className="between">
          場地總額<b>$400</b>
        </div>
        <div className="between">
          4 人均分<h2>$100</h2>
        </div>
        {ledger ? (
          <div className="gp-line between">
            <span>{state.guestPayment ?? '12/14 20:00'}</span>
            <Status text={state.joined ? '已付款' : '退款中'} />
          </div>
        ) : (
          <p className="small muted">重新加入需要再次付款，原本的退款不受影響。</p>
        )}
      </Card>
      {ledger ? (
        <Button onClick={() => go('P8')}>回到我參加的</Button>
      ) : (
        <Button onClick={() => processing(true)}>重新加入，付 $100</Button>
      )}
      {pay && <GuestPayment onComplete={() => go('P8', { joined: true, guestPayment: now() }, true)} />}
    </Screen>
  )
}

function LeaveGroup() {
  const { go, back } = useApp()
  return (
    <Sheet className="group-sheet group-leave">
      <h2>退出阿傑揪的週日 14:00？</h2>
      <p className="muted">已付金額會在 3–5 個工作天退回</p>
      <Button onClick={() => go('P8x', { joined: false, otherProposal: undefined })}>確認退出</Button>
      <Button variant="plain" onClick={back}>
        再想想
      </Button>
    </Sheet>
  )
}

export default function Groups() {
  const { state, page } = useApp()
  const team = useMemo(() => teamFor(state, page), [state, page])
  if (page === 'F3-1' || page === 'F3-1t') return <CreateGroup />
  if (page === 'F3-3' || page === 'F3-3s' || page === 'F3-3t') return <Invitation />
  if (page === 'P8' || page === 'P8x') return <JoinedGroup />
  if (page === 'P8c') return <LeaveGroup />
  if (page === 'F3-rejoin' || page === 'F3-settle') return <GuestSummary />
  if (page === 'F3-invites' || page === 'F3-ledger') return <GroupManage team={team} />
  if (team.closed) return <EmptyGroup team={team} />
  if (page === 'F3-2' || page === 'F3-2t') return <ShareInvitation />
  if (page === 'F3-3p') return <SuggestTimes />
  if (page === 'F3-manage') return <GroupManage team={team} />
  return <GroupProgress team={team} />
}
