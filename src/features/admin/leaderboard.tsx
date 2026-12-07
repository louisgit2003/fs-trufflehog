import { Medal, Trophy } from 'lucide-react'
import { Progress } from '../../components/shared'
import { requiredMissionCount, statusLabels, type AdminBoard, type AdminTeam } from '../../lib/workshop'

const points = new Intl.NumberFormat('de-DE')

function compareResults(a: AdminTeam, b: AdminTeam) {
  return b.totals.completed - a.totals.completed || b.totals.score - a.totals.score
}

export function Leaderboard({ board, stale }: { board: AdminBoard; stale: boolean }) {
  const { session, teams } = board
  const final = session.status === 'ended' || session.status === 'expired'
  const live = session.status === 'running' && !stale
  const status = stale ? 'Letzter Stand' : final ? 'Endstand' : live ? 'Live' : statusLabels[session.status]
  const ordered = [...teams].sort((a, b) => compareResults(a, b) || a.name.localeCompare(b.name, 'de') || a.id.localeCompare(b.id))
  const ranked: { team: AdminTeam; rank: number }[] = []
  for (const [index, team] of ordered.entries()) {
    const previous = ranked.at(-1)
    const rank = previous && compareResults(previous.team, team) === 0 ? previous.rank : index + 1
    ranked.push({ team, rank })
  }
  const hasResults = teams.some(({ totals }) => totals.completed > 0 || totals.score !== 0)
  const podium = ranked.filter((entry) => entry.rank <= 3)
  const showPodium = hasResults && podium.length === 3 && podium.every((entry, index) => entry.rank === index + 1)

  return <section className="panel padded stack leaderboard" aria-labelledby="leaderboard-heading">
    <div className="section-heading">
      <div className="leaderboard-title"><span className="icon-tile"><Trophy size={22} aria-hidden /></span>
        <h2 id="leaderboard-heading">{final ? 'Abschlussübersicht' : 'Rangliste'}</h2></div>
      <span className="leaderboard-status" data-live={live}>{live && <span className="status-dot" aria-hidden />}{status}</span>
    </div>
    {final && <p>Abgeschlossene Einsätze {teams.filter((team) => team.completedAt).length} von {teams.length}</p>}
    {!ranked.length ? <p className="muted">Sobald jemand der Session beitritt, erscheint die Platzierung hier.</p> : <>
      <p className="muted leaderboard-rule">Zuerst zählen gelöste Pflichtmissionen, dann die Punkte.</p>
      {showPodium && <ol className="leaderboard-podium" aria-label="Die drei Spitzenplätze" role="list">
        {podium.map(({ team, rank }) => <li key={team.id} data-rank={rank}>
          <span className="podium-label">{rank === 1 ? <Trophy size={18} aria-hidden /> : <Medal size={18} aria-hidden />}
            Platz {rank}</span>
          <strong className="podium-name">{team.name}</strong>
          <span className="podium-score"><strong>{points.format(team.totals.score)}</strong> Punkte</span>
          <span className="podium-progress">{team.totals.completed}/{requiredMissionCount} Pflichtmissionen</span>
        </li>)}
      </ol>}
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Platzierungen">
        <table className="leaderboard-table"><thead><tr>
          {['Platz', 'Teilnahme', 'Punkte', 'Pflichtmissionen', 'Hinweise', 'Einsatzzeit'].map((label) => <th key={label} scope="col">{label}</th>)}
        </tr></thead><tbody>
          {ranked.map(({ team, rank }) => <tr key={team.id} data-rank={hasResults ? rank : undefined}>
            <td><span className="rank-badge">{rank}.</span></td>
            <th scope="row"><span className="rank-name">{team.name}</span>
              <span className="rank-mode">{team.mode === 'pair' ? 'Zweierteam' : 'Einzelteilnahme'}</span></th>
            <td className="rank-score">{points.format(team.totals.score)}</td>
            <td><div className="rank-progress"><span>{team.totals.completed}/{requiredMissionCount}</span>
              <div aria-hidden="true"><Progress value={team.totals.completed} max={requiredMissionCount} /></div>
            </div></td>
            <td>{team.totals.hints}</td>
            <td>{team.elapsed === null ? '–' : Math.floor(team.elapsed / 60) + ' Min. ' + team.elapsed % 60 + ' Sek.'}</td>
          </tr>)}
        </tbody></table>
      </div>
    </>}
  </section>
}
