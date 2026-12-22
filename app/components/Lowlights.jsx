'use client';
import {fmt, lowlights} from '../../lib/managerStats';

function whenLabel(row) {
  if (!row) return '';
  if (row.week != null) return `${row.season} Week ${row.week}`;
  if (row.round) return `${row.season} ${row.round}`;
  return String(row.season);
}

function kindLabel(row) {
  if (!row) return '';
  if (row.kind === 'playoff') return row.round ? `Playoffs · ${row.round}` : 'Playoffs';
  if (row.kind === 'toilet') return row.round ? `Toilet Bowl · ${row.round}` : 'Toilet Bowl';
  return 'Regular season';
}

function scoreDetail(row) {
  if (!row) return 'No scored games yet';
  return `${row.team} · ${row.manager} · ${whenLabel(row)} · vs ${row.opponent} · ${kindLabel(row)}`;
}

function lossDetail(row) {
  if (!row) return 'No losses yet';
  const margin = row.against - row.score;
  return `${row.team} · ${row.manager} · ${fmt(row.score)}–${fmt(row.against)} vs ${row.opponent} · ${whenLabel(row)} · lost by ${fmt(margin)}`;
}

function streakDetail(streak) {
  if (!streak) return 'No losing streaks yet';
  const span = streak.startSeason === streak.endSeason
    ? `${streak.startSeason} Weeks ${streak.startWeek}–${streak.endWeek}`
    : `${streak.startSeason} Week ${streak.startWeek} through ${streak.endSeason} Week ${streak.endWeek}`;
  return `${streak.team} · ${streak.manager} · ${span}`;
}

function seasonDetail(row, extra) {
  if (!row) return 'No completed seasons yet';
  return `${row.team} · ${row.manager} · ${row.season} · ${row.w}–${row.l}${extra ? ` · ${extra}` : ''}`;
}

export default function Lowlights() {
  const lows = lowlights();
  const cards = [
    {label: 'Lowest single-week score', value: lows.lowestOverall ? fmt(lows.lowestOverall.score) : '—', detail: scoreDetail(lows.lowestOverall)},
    {label: 'Lowest regular-season score', value: lows.lowestRegular ? fmt(lows.lowestRegular.score) : '—', detail: scoreDetail(lows.lowestRegular)},
    {label: 'Lowest postseason score', value: lows.lowestPostseason ? fmt(lows.lowestPostseason.score) : '—', detail: scoreDetail(lows.lowestPostseason)},
    {label: 'Longest single-season losing streak', value: lows.seasonStreak ? `${lows.seasonStreak.length}` : '—', detail: streakDetail(lows.seasonStreak)},
    {label: 'Longest all-time losing streak', value: lows.allTimeStreak ? `${lows.allTimeStreak.length}` : '—', detail: `${streakDetail(lows.allTimeStreak)}${lows.allTimeStreak?.crossSeason ? ' · crossed seasons' : ''}`},
    {label: 'Worst single-season record', value: lows.worstRecord ? `${lows.worstRecord.w}–${lows.worstRecord.l}` : '—', detail: seasonDetail(lows.worstRecord)},
    {label: 'Biggest regular-season loss', value: lows.biggestRegularLoss ? fmt(lows.biggestRegularLoss.against - lows.biggestRegularLoss.score) : '—', detail: lossDetail(lows.biggestRegularLoss)},
    {label: 'Biggest postseason loss', value: lows.biggestPostseasonLoss ? fmt(lows.biggestPostseasonLoss.against - lows.biggestPostseasonLoss.score) : '—', detail: lossDetail(lows.biggestPostseasonLoss)},
    {label: 'Lowest season PPG', value: lows.lowestPpg ? fmt(lows.lowestPpg.ppg) : '—', detail: seasonDetail(lows.lowestPpg, `${lows.lowestPpg?.g || 0} games`)},
    {label: 'Lowest regular-season PF', value: lows.lowestPf ? fmt(lows.lowestPf.pf) : '—', detail: seasonDetail(lows.lowestPf, `${lows.lowestPf?.g || 0} games`)}
  ];

  return (
    <section className="lowlights">
      <div className="panel-heading">
        <div>
          <div className="eyebrow">HALL OF SHAME</div>
          <h2>All-Time Lowlights</h2>
        </div>
      </div>
      <p className="footnote lowlight-lead">
        Regular-season lows use head-to-head games only. Bye weeks stay out of records, points for, and points per game.
        Postseason lows include scored playoff and Toilet Bowl games. Blank scores are ignored.
      </p>
      <div className="record-grid lowlight-grid">
        {cards.map(card => (
          <div className="metric" key={card.label}>
            <small>{card.label.toUpperCase()}</small>
            <b>{card.value}</b>
            <span>{card.detail}</span>
          </div>
        ))}
      </div>
      <div className="panel">
        <h2>Lowest 10 Regular-Season Weekly Scores</h2>
        <div className="table-wrap lowlight-table-wrap">
          <table className="lowlight-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Franchise</th>
                <th>Points</th>
                <th>Opponent</th>
                <th>Season</th>
                <th>Week</th>
              </tr>
            </thead>
            <tbody>
              {lows.lowestRegularScores.map((row, i) => (
                <tr key={`${row.team}-${row.season}-${row.week}-${i}`}>
                  <td>{i + 1}</td>
                  <td>
                    <span className="strong">{row.team}</span>
                    <div className="muted">{row.manager}</div>
                  </td>
                  <td><b>{fmt(row.score)}</b></td>
                  <td>{row.opponent}</td>
                  <td>{row.season}</td>
                  <td>{row.week}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {lows.lowestBye && (
          <p className="footnote">
            Lowest bye-week score on file: {lows.lowestBye.team} ({lows.lowestBye.manager}) scored {fmt(lows.lowestBye.score)} in {lows.lowestBye.season} Week {lows.lowestBye.week}. Bye scores are stored for history and left out of the official regular-season lows above.
          </p>
        )}
      </div>
    </section>
  );
}
