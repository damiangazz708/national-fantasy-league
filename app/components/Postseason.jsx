'use client';
import {useState} from 'react';
import league from '../../data/league.json';
import {fmt, summary} from '../../lib/managerStats';

const teamByName = name => league.teams.find(t => t.name === name);

function recordLine(teamName, season) {
  const team = teamByName(teamName);
  if (!team) return null;
  const s = summary(team, season);
  const mark = s.t ? `${s.w}–${s.l}–${s.t}` : `${s.w}–${s.l}`;
  return {team, ...s, mark};
}

function pointsTieNote(seeds, season) {
  const rows = seeds
    .filter(s => s.bracket === 'championship')
    .map(s => ({...s, ...(recordLine(s.team, season) || {})}))
    .filter(s => s.mark);
  const groups = new Map();
  for (const row of rows) {
    const key = `${row.w}-${row.l}-${row.t}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  const notes = [];
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const ordered = [...group].sort((a, b) => b.pf - a.pf || a.seed - b.seed);
    if (ordered.length === 2) {
      notes.push(`${ordered[0].team.name} (${fmt(ordered[0].pf)} PF) is seeded ahead of ${ordered[1].team.name} (${fmt(ordered[1].pf)} PF) on total points for. Both finished ${ordered[0].mark}.`);
    }
  }
  return notes.join(' ');
}

function ScoreRow({name, score, winner, pending}) {
  return (
    <div className={'game-row' + (winner ? ' game-winner' : '')}>
      <span>{name}</span>
      <b className={pending ? 'tbd' : ''}>{score}</b>
    </div>
  );
}

function MatchupCard({game, roundName}) {
  const scored = game.home != null && game.away != null && game.homeScore != null && game.awayScore != null;
  const homeName = game.home ? `${game.homeSeed ? `#${game.homeSeed} ` : ''}${game.home}` : (game.homeLabel || 'TBD');
  const awayName = game.away ? `${game.awaySeed ? `#${game.awaySeed} ` : ''}${game.away}` : (game.awayLabel || 'TBD');
  const status = scored ? 'FINAL' : 'TBD';

  if (!game.home && !game.away) {
    return (
      <article className="game">
        <small>{game.season} · WEEK {game.week} · {String(roundName).toUpperCase()}</small>
        <div className="bracket-pending">{game.matchupLabel || 'TBD'}</div>
      </article>
    );
  }

  return (
    <article className="game">
      <small>{game.season} · WEEK {game.week} · {String(roundName).toUpperCase()} · {status}</small>
      {!scored && game.matchupLabel && <div className="bracket-pending">{game.matchupLabel}</div>}
      <ScoreRow name={homeName} score={scored ? fmt(game.homeScore) : 'TBD'} winner={scored && game.homeScore > game.awayScore} pending={!scored}/>
      <ScoreRow name={awayName} score={scored ? fmt(game.awayScore) : 'TBD'} winner={scored && game.awayScore > game.homeScore} pending={!scored}/>
    </article>
  );
}

function weekPoints(map, week) {
  if (!map) return null;
  const value = map[week] ?? map[String(week)];
  return value == null ? null : value;
}

function combinedTotal(game, side) {
  if (game[`${side}Score`] != null) return Number(game[`${side}Score`]);
  const map = game[`${side}ScoresByWeek`];
  const weeks = game.weeks || [];
  if (!weeks.length || !map) return null;
  const parts = weeks.map(week => weekPoints(map, week));
  if (parts.some(n => n == null)) return null;
  return parts.reduce((sum, n) => sum + Number(n), 0);
}

function championshipTitle(game) {
  const weeks = game.weeks || [];
  const span = weeks.length > 1 ? `${weeks[0]}–${weeks[weeks.length - 1]}` : `${weeks[0] || ''}`;
  return `Toilet Bowl Championship, Weeks ${span} (two-week total)`;
}

function ToiletFinalCard({game}) {
  const weeks = game.weeks || [];
  const homeTotal = combinedTotal(game, 'home');
  const awayTotal = combinedTotal(game, 'away');
  const both = homeTotal != null && awayTotal != null;
  const homeName = game.home ? `${game.homeSeed ? `#${game.homeSeed} ` : ''}${game.home}` : (game.homeLabel || 'Week 15 winner');
  const awayName = game.away ? `${game.awaySeed ? `#${game.awaySeed} ` : ''}${game.away}` : (game.awayLabel || 'TBD');
  return (
    <article className="game">
      <small>{game.season} · WEEKS {weeks.join('–')} · TWO-WEEK TOTAL</small>
      <ScoreRow name={homeName} score={homeTotal == null ? 'TBD' : fmt(homeTotal)} winner={both && homeTotal > awayTotal} pending={homeTotal == null}/>
      <ScoreRow name={awayName} score={awayTotal == null ? 'TBD' : fmt(awayTotal)} winner={both && awayTotal > homeTotal} pending={awayTotal == null}/>
      {weeks.map(week => {
        const home = weekPoints(game.homeScoresByWeek, week);
        const away = weekPoints(game.awayScoresByWeek, week);
        return (
          <div className="mini-game" key={week}>
            <span>Week {week}</span>
            <span className={home == null || away == null ? 'muted' : ''}>{home == null ? 'TBD' : fmt(home)} – {away == null ? 'TBD' : fmt(away)}</span>
          </div>
        );
      })}
    </article>
  );
}

function ByeCard({bye, season}) {
  return (
    <article className="game">
      <small>{season} · WEEK {bye.week} · BYE</small>
      <ScoreRow name={`#${bye.seed} ${bye.team}`} score="BYE" winner pending={false}/>
    </article>
  );
}

function roundItems(ps, round) {
  const byes = (ps.byes || []).filter(b => b.week === round.week).map(bye => ({slot: bye.slot ?? 0, kind: 'bye', bye}));
  const games = (league.playoffs || []).filter(g => g.season === ps.season && g.round === round.round).map(game => ({slot: game.slot ?? 99, kind: 'game', game}));
  return [...byes, ...games].sort((a, b) => a.slot - b.slot);
}

export default function PostseasonView() {
  const entries = [...(league.postseason || [])].sort((a, b) => b.season - a.season);
  const [season, setSeason] = useState(entries[0]?.season ?? null);
  const ps = entries.find(p => p.season === season) || entries[0];

  if (!ps) return <p>No postseason is on file yet.</p>;

  const seeds = [...(ps.seeds || [])].sort((a, b) => a.seed - b.seed);
  const semis = (league.playoffs || []).filter(g => g.season === ps.season && g.round === 'Semifinal' && g.matchupLabel);
  const bowl = (league.toiletBowl || []).filter(g => g.season === ps.season);
  const week15Games = bowl.filter(g => g.week === 15).sort((a, b) => (a.slot ?? 0) - (b.slot ?? 0));
  const championships = bowl.filter(g => Array.isArray(g.weeks));
  const week15Bye = week15Games.find(g => g.bye);
  const week15Game = week15Games.find(g => !g.bye);
  const byeRecord = week15Bye ? recordLine(week15Bye.home, ps.season) : null;
  const tieNote = pointsTieNote(seeds, ps.season);

  return (
    <>
      {entries.length > 1 && (
        <div className="filters">
          <label>Season
            <select value={season} onChange={e => setSeason(Number(e.target.value))}>
              {entries.map(entry => <option key={entry.season} value={entry.season}>{entry.season}</option>)}
            </select>
          </label>
        </div>
      )}

      <section className="double">
        {(ps.divisionChampions || []).map(d => {
          const seed = seeds.find(s => s.team === d.team);
          const rec = recordLine(d.team, ps.season);
          return (
            <div className="metric" key={d.division}>
              <small>{ps.season} {String(d.division).toUpperCase()} CHAMPION</small>
              <b className="smaller">{d.team}</b>
              <span>
                {rec?.team.manager || 'Manager to be confirmed'}
                {rec ? ` · ${rec.mark}` : ''}
                {seed ? ` · No. ${seed.seed} seed` : ''}
                {seed?.bye ? ' · First-round bye' : ''}
              </span>
            </div>
          );
        })}
      </section>

      <p className="footnote bracket-note">
        Division champions are the No. 1 and No. 2 seeds and take a first-round bye. Wild cards fill seeds 3–6.
        {' '}One week per round{ps.reseeding ? ', reseeding after each round.' : ', no reseeding.'}
        {semis.length ? ` ${semis.map(g => g.matchupLabel).join('. ')}.` : ''}
        {tieNote ? ` ${tieNote}` : ''}
      </p>

      <div className="bracket">
        {(ps.rounds || []).map(round => (
          <div className="bracket-col" key={round.round}>
            <h2>
              {round.kicker}
              <span>{round.name}</span>
              <small>Week {round.week}</small>
            </h2>
            {roundItems(ps, round).map(item => item.kind === 'bye'
              ? <ByeCard key={`bye-${item.bye.seed}`} bye={item.bye} season={ps.season}/>
              : <MatchupCard key={`${item.game.round}-${item.slot}`} game={item.game} roundName={round.name}/>
            )}
          </div>
        ))}
      </div>

      <section className="panel">
        <div className="panel-heading"><h2>{ps.season} seeds</h2></div>
        <div className="table-wrap">
          <table className="seed-table">
            <thead>
              <tr><th>Seed</th><th>Franchise</th><th>Record</th><th>PF</th><th>Bracket</th><th>Week {ps.rounds?.[0]?.week || 15}</th></tr>
            </thead>
            <tbody>
              {seeds.map(s => {
                const rec = recordLine(s.team, ps.season);
                return (
                  <tr key={s.seed}>
                    <td>{s.seed}</td>
                    <td><span className="strong">{s.team}</span></td>
                    <td>{rec ? rec.mark : '—'}</td>
                    <td>{rec ? fmt(rec.pf) : '—'}</td>
                    <td>{s.bracket === 'toilet' ? 'Toilet Bowl' : 'Championship'}</td>
                    <td>{s.bye ? 'Bye' : 'Plays'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="footnote">No {ps.season} champion is on file yet, so the defending champion does not change.</p>
      </section>

      <section className="panel toilet-bowl">
        <div className="eyebrow">CONSOLATION LADDER</div>
        <h2>Toilet Bowl</h2>
        <p className="toilet-lead">Three teams. One draft pick. Zero effect on the championship.</p>
        <p>
          The teams that missed the playoffs play their own bracket.
          {week15Bye && week15Game
            ? ` ${week15Bye.home} finished ${byeRecord ? byeRecord.mark : 'the regular season'} and has the Week ${week15Bye.week} bye. ${week15Game.home} and ${week15Game.away} play that week. The winner then plays ${championships[0]?.away || 'the bye team'} across Weeks ${(championships[0]?.weeks || [16, 17]).join(' and ')}, and the higher two-week total wins.`
            : ''}
          {' '}The winner gets the No. 1 overall draft pick.
        </p>
        <div className="manager-title-award">Prize · No. 1 overall draft pick</div>
        {week15Games.length > 0 && (
          <div>
            <h3>Week {week15Games[0].week}</h3>
            <div className="toilet-grid">
              {week15Games.map((g, i) => g.bye
                ? <ByeCard key={`bye-${i}`} bye={{...g, seed: g.homeSeed, team: g.home}} season={ps.season}/>
                : <MatchupCard key={`w15-${i}`} game={g} roundName={g.round || 'Round 1'}/>
              )}
            </div>
          </div>
        )}
        {championships.map((g, i) => (
          <div key={`champ-${i}`}>
            <h3>{championshipTitle(g)}</h3>
            <ToiletFinalCard game={g}/>
          </div>
        ))}
        <p className="footnote">Toilet Bowl games never count as playoff wins, and no postseason game counts toward the regular-season record.</p>
      </section>

      <section className="panel">
        <h2>Entering scores</h2>
        <p>
          There is no score form. After a game is played, edit <strong>data/league.json</strong>.
          Championship games are in <strong>playoffs</strong>. Toilet Bowl games are in <strong>toiletBowl</strong>.
          For a one-week game, put the points in homeScore and awayScore.
          The Toilet Bowl Championship is one matchup over Weeks 16 and 17: enter each week in homeScoresByWeek and awayScoresByWeek, and the two-week total in homeScore and awayScore.
          The home side is the Week 15 winner. Leave that name null until the winner is known, then use the franchise&apos;s exact name. The away side is Baghdad Bombers.
          The higher total wins. Leave any score null until that week is played.
          Blank games show as TBD and are left out of standings, averages, and playoff records.
          When a playoff semifinal team is known, replace the empty side with that franchise&apos;s exact name.
        </p>
      </section>
    </>
  );
}
