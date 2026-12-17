import { useState } from 'react'
import { Check, ChevronRight, LockKeyhole, Plus, Target, Trash2 } from 'lucide-react'
import { useApp, type Workout } from './appState'
import { Mascot } from './Mascot'
import { Card, Screen, Sheet, Button } from './ui'
import { awards, streak, type Award } from './personalData'
import { sports } from './venueData'
import { dayLabel } from './schedule'

function Records() {
  const { state, go, update } = useApp()
  const [panel, open] = useState<'add' | 'goal' | number>()
  const [item, set] = useState<Workout>({
    day: 16,
    sport: state.chosenSport,
    minutes: 60,
    place: state.slot.venue,
  })
  const [goal, target] = useState(state.weeklyGoal)
  const list = state.workouts
  const total = list.reduce((sum, row) => sum + row.minutes, 0)
  const minutes = sports.map((s) =>
    list.filter((w) => w.sport === s).reduce((sum, row) => sum + row.minutes, 0),
  )
  const close = () => open(undefined)
  function add() {
    update({
      workouts: [{ ...item, place: item.place.trim() || '自主運動' }, ...list].sort(
        (a, b) => b.day - a.day,
      ),
    })
    close()
  }
  return (
    <Screen
      title="運動紀錄"
      back="P9"
      tab="profile"
      className="me"
      right={
        <button className="row bold accent small" onClick={() => open('add')}>
          <Plus size={17} />
          新增
        </button>
      }
    >
      <div className="between">
        <h2>2026 年 12 月</h2>
        <button className="row small accent bold" onClick={() => open('goal')}>
          <Target size={16} />
          調整目標
        </button>
      </div>
      <Card>
        <div className="stats-top">
          <div>
            <b>{list.length} 次</b>
            <span>本月累計</span>
          </div>
          <div>
            <b>{total} 分</b>
            <span>總時長</span>
          </div>
          <div>
            <b>{streak(list)} 週</b>
            <span>最長連續</span>
          </div>
        </div>
        <div className="between small">
          <b>目標進度</b>
          <span>
            {list.length} / {state.weeklyGoal * 4} 次
          </span>
        </div>
        <span className="goal-line">
          <i style={{ width: Math.min(100, (list.length / (state.weeklyGoal * 4)) * 100) + '%' }} />
        </span>
        <div className="stats-bars">
          {sports.map((s, i) => (
            <div key={s}>
              <span>{s}</span>
              <span>
                <i style={{ width: (100 * minutes[i]) / Math.max(1, ...minutes) + '%' }} />
              </span>
              <b>{minutes[i]} 分</b>
            </div>
          ))}
        </div>
      </Card>
      <button className="between me-awards-link" onClick={() => go('awards')}>
        我的成就
        <ChevronRight size={16} />
      </button>
      <div className="between">
        <h3>本月紀錄</h3>
        <span className="caption muted">點選紀錄可移除</span>
      </div>
      {list.length ? (
        <Card className="me-menu">
          {list.map((row, i) => (
            <button key={i} className="me-item" onClick={() => open(i)}>
              <b>{dayLabel(row.day).slice(1)}</b>
              <span>
                {row.sport}・{row.place}
              </span>
              <b>{row.minutes} 分</b>
            </button>
          ))}
        </Card>
      ) : (
        <Card className="me-empty">
          <Mascot pose="rest" size={95} interactive />
          <b>還沒留下運動紀錄</b>
        </Card>
      )}
      <Button variant="secondary" onClick={() => open('add')}>
        新增運動紀錄
      </Button>
      {panel === 'add' && (
        <Sheet className="me-form" onClose={close}>
          <h2>新增運動紀錄</h2>
          <label>
            運動日期
            <select value={item.day} onChange={(e) => set({ ...item, day: Number(e.target.value) })}>
              {Array.from({ length: 31 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {dayLabel(i + 1)}
                </option>
              ))}
            </select>
          </label>
          <label>
            運動項目
            <select value={item.sport} onChange={(e) => set({ ...item, sport: e.target.value })}>
              {sports.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            地點
            <input
              value={item.place}
              maxLength={18}
              onChange={(e) => set({ ...item, place: e.target.value })}
            />
          </label>
          <label>
            時長（分鐘）
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={480}
              value={item.minutes || ''}
              onChange={(e) => set({ ...item, minutes: Number(e.target.value) })}
            />
          </label>
          <Button
            disabled={item.minutes < 1 || item.minutes > 480 || !Number.isInteger(item.minutes)}
            onClick={add}
          >
            儲存紀錄
          </Button>
          <Button variant="plain" onClick={close}>
            取消
          </Button>
        </Sheet>
      )}
      {typeof panel === 'number' && (
        <Sheet onClose={close}>
          <h2>要刪除這筆紀錄嗎？</h2>
          <p>
            {dayLabel(list[panel].day)}　{list[panel].sport}・{list[panel].minutes} 分鐘
          </p>
          <Button
            onClick={() => {
              update({ workouts: list.filter((_, i) => i !== panel) })
              close()
            }}
          >
            <Trash2 size={17} />
            確認刪除
          </Button>
          <Button variant="plain" onClick={close}>
            保留紀錄
          </Button>
        </Sheet>
      )}
      {panel === 'goal' && (
        <Sheet onClose={close}>
          <h2>每週想運動幾次？</h2>
          <div className="prefs-choices">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <button key={i} aria-pressed={i === goal} onClick={() => target(i)}>
                {i} 次 {goal === i && <Check size={15} />}
              </button>
            ))}
          </div>
          <p className="small muted">以四週計算，這個月的目標是 {goal * 4} 次。</p>
          <Button
            onClick={() => {
              update({ weeklyGoal: goal })
              close()
            }}
          >
            儲存目標
          </Button>
        </Sheet>
      )}
    </Screen>
  )
}
function Badges() {
  const { state, go } = useApp()
  const [selected, show] = useState<Award>()
  const all = awards(state)
  const earned = (a: Award) => state.earned.includes(a.name) || a.current >= a.total
  return (
    <Screen title="我的成就" tab="profile" back="P9" className="me">
      <div className="between">
        <h2>場長的獎章收藏</h2>
        <b>
          {all.filter(earned).length} / {all.length}
        </b>
      </div>
      <div className="award-grid">
        {all.map((a) => (
          <button key={a.name} className="card" onClick={() => show(a)}>
            <span className="award-circle" style={{ background: a.color }}>
              <Mascot pose={a.pose} size={86} />
            </span>
            <b>{a.name}</b>
            {earned(a) ? (
              <span className="row small bold accent">
                <Check size={15} />
                已獲得
              </span>
            ) : (
              <span className="row small muted">
                <LockKeyhole size={14} />
                {a.current} / {a.total}
              </span>
            )}
          </button>
        ))}
      </div>
      <Card className="me-tip">
        <Mascot pose="check" size={64} interactive />
        <p className="small muted">點一下獎章，看看還差幾步。每次運動後記得留下紀錄！</p>
      </Card>
      <Button onClick={() => go('records')}>查看運動紀錄</Button>
      {selected && (
        <Sheet onClose={() => show(undefined)} className="award-info">
          <Mascot size={138} interactive pose={selected.pose} />
          <h1>{selected.name}</h1>
          <p>{selected.goal}</p>
          <p className="small muted">
            {earned(selected)
              ? '已獲得，繼續保持！'
              : '目前進度 ' + selected.current + ' / ' + selected.total}
          </p>
          {!earned(selected) && (
            <Button
              onClick={() =>
                go(selected.pose === 'run' ? 'F1-2' : selected.pose === 'party' ? 'F1-6' : 'records')
              }
            >
              {selected.pose === 'run'
                ? '去找時段'
                : selected.pose === 'party'
                  ? '從預約發起揪團'
                  : '去運動紀錄'}
            </Button>
          )}
          <Button variant="plain" onClick={() => show(undefined)}>
            關閉
          </Button>
        </Sheet>
      )}
    </Screen>
  )
}
export function ActivityPages() {
  return useApp().page === 'records' ? <Records /> : <Badges />
}
