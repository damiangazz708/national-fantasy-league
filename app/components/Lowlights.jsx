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
    {label: 'Longest all-time losing streak', value: lows.allTimeStreak ? `${lows.allTimeStreak.length}` : '—', detail: `${streakDetail(lows.allTimeStreak)}${lows.allTimeStreak?.crossSeason ? ' · crossed seasons' : ''}`},
    {label: 'Worst single-season record', value: lows.worstRecord ? `${lows.worstRecord.w}–${lows.worstRecord.l}` : '—', detail: seasonDetail(lows.worstRecord)}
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
        <h2>Lowest 5 Regular-Season Weekly Scores</h2>
        <div className="table-wrap">
          <table>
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
                  <td>{row.team}</td>
                  <td><b>{fmt(row.score)}</b></td>
                  <td>{row.opponent}</td>
                  <td>{row.season}</td>
                  <td>{row.week}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
