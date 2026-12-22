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

function isScoredGame(game) {
  return game.home != null && game.away != null && game.homeScore != null && game.awayScore != null;
}

function winnerName(game) {
  if (!isScoredGame(game) || game.homeScore === game.awayScore) return null;
  return game.homeScore > game.awayScore ? game.home : game.away;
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
  const scored = isScoredGame(game);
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
      {!scored && game.matchupLabel && (!game.home || !game.away) && <div className="bracket-pending">{game.matchupLabel}</div>}
      <ScoreRow name={homeName} score={scored ? fmt(game.homeScore) : 'TBD'} winner={scored && game.homeScore > game.awayScore} pending={!scored}/>
      <ScoreRow name={awayName} score={scored ? fmt(game.awayScore) : 'TBD'} winner={scored && game.awayScore > game.homeScore} pending={!scored}/>
    </article>
  );
}

function byeScore(bye) {
  if (bye.score != null) return bye.score;
  if (bye.homeScore != null) return bye.homeScore;
  return null;
}

function ByeCard({bye, season}) {
  const score = byeScore(bye);
  return (
    <article className="game">
      <small>{season} · WEEK {bye.week} · BYE</small>
      <ScoreRow name={`#${bye.seed} ${bye.team}`} score={score != null ? fmt(score) : 'BYE'} winner pending={false}/>
    </article>
  );
}

function roundItems(ps, round) {
  const byes = (ps.byes || []).filter(b => b.week === round.week).map(bye => ({slot: bye.slot ?? 0, kind: 'bye', bye}));
  const games = (league.playoffs || []).filter(g => g.season === ps.season && g.round === round.round).map(game => ({slot: game.slot ?? 99, kind: 'game', game}));
  return [...byes, ...games].sort((a, b) => a.slot - b.slot);
}

function toiletNote(week15Bye, week15Game, championship, week16Bye) {
  if (!week15Bye || !week15Game) return '';
  const champWeek = championship?.week || 16;
  if (isScoredGame(week15Game)) {
    const winner = winnerName(week15Game);
    const loser = winner === week15Game.home ? week15Game.away : week15Game.home;
    const winnerScore = winner === week15Game.home ? week15Game.homeScore : week15Game.awayScore;
    const loserScore = winner === week15Game.home ? week15Game.awayScore : week15Game.homeScore;
    const byeScoreText = byeScore(week15Bye) != null ? ` (${fmt(byeScore(week15Bye))})` : '';
    const eliminated = week16Bye?.home || loser;
    return ` ${winner} defeated ${loser} ${fmt(winnerScore)}–${fmt(loserScore)}. ${week15Bye.home} had the Week ${week15Bye.week} bye${byeScoreText}. ${winner} plays ${championship?.away || week15Bye.home} in Week ${champWeek}. ${eliminated} is eliminated. Nothing in the Toilet Bowl is played in Week 17.`;
  }
  return ` ${week15Bye.home} has the Week ${week15Bye.week} bye. ${week15Game.home} and ${week15Game.away} play that week. The winner plays ${championship?.away || 'the bye team'} in Week ${champWeek}. Nothing in the Toilet Bowl is played in Week 17.`;
}

export default function PostseasonView() {
  const entries = [...(league.postseason || [])].sort((a, b) => b.season - a.season);
  const [season, setSeason] = useState(entries[0]?.season ?? null);
  const ps = entries.find(p => p.season === season) || entries[0];

  if (!ps) return <p>No postseason is on file yet.</p>;

  const seeds = [...(ps.seeds || [])].sort((a, b) => a.seed - b.seed);
  const semis = (league.playoffs || []).filter(g => g.season === ps.season && g.round === 'Semifinal');
  const fifthPlace = (league.playoffs || []).filter(g => g.season === ps.season && g.round === '5th Place').sort((a, b) => (a.slot ?? 0) - (b.slot ?? 0));
  const bowl = (league.toiletBowl || []).filter(g => g.season === ps.season);
  const week15Games = bowl.filter(g => g.week === 15).sort((a, b) => (a.slot ?? 0) - (b.slot ?? 0));
  const championships = bowl.filter(g => g.round === 'Championship' && !g.bye).sort((a, b) => a.week - b.week);
  const week16Byes = bowl.filter(g => g.week === 16 && g.bye);
  const week15Bye = week15Games.find(g => g.bye);
  const week15Game = week15Games.find(g => !g.bye);
  const tieNote = pointsTieNote(seeds, ps.season);
  const semiNote = semis
    .filter(g => g.home && g.away)
    .map(g => `${g.home} vs ${g.away}`)
    .join('. ');
  const pendingSemiNote = semis
    .filter(g => g.matchupLabel && (!g.home || !g.away))
    .map(g => g.matchupLabel)
    .join('. ');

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
        {semiNote ? ` Week 16: ${semiNote}.` : pendingSemiNote ? ` ${pendingSemiNote}.` : ''}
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

      {fifthPlace.length > 0 && (
        <section className="panel">
          <div className="eyebrow">CONSOLATION</div>
          <h2>5th Place, Week {fifthPlace[0].week}</h2>
          <p>The quarterfinal losers play for 5th place. This game does not count as a playoff win and does not affect the championship.</p>
          <div className="toilet-grid">
            {fifthPlace.map((g, i) => <MatchupCard key={`fifth-${i}`} game={g} roundName="5th Place"/>)}
          </div>
        </section>
      )}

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
          {toiletNote(week15Bye, week15Game, championships[0], week16Byes[0])}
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
            <h3>Toilet Bowl Championship, Week {g.week}</h3>
            <MatchupCard game={g} roundName="Championship"/>
          </div>
        ))}
        {week16Byes.length > 0 && (
          <div>
            <h3>Week 16 bye</h3>
            <div className="toilet-grid">
              {week16Byes.map((g, i) => (
                <ByeCard key={`w16-bye-${i}`} bye={{...g, seed: g.homeSeed, team: g.home}} season={ps.season}/>
              ))}
            </div>
          </div>
        )}
        <p className="footnote">Toilet Bowl games never count as playoff wins, and no postseason game counts toward the regular-season record.</p>
      </section>

      <section className="panel">
        <h2>Entering scores</h2>
        <p>
          There is no score form. After a game is played, edit <strong>data/league.json</strong>.
          Championship games are in <strong>playoffs</strong>. The 5th-place consolation game is also in <strong>playoffs</strong>, with round 5th Place.
          Toilet Bowl games are in <strong>toiletBowl</strong>.
          Put the points in that game&apos;s homeScore and awayScore.
          Week 16 is set: Portland Predators vs PUTNUM&apos;S PEACOCK&apos;S, Jersey City Jigaboos vs Tampa Torta Pounders, Palestinian Cities vs Southside scratch and sniff for 5th place, and Pennsylvania Penny Pinchers vs Baghdad Bombers in the Toilet Bowl Championship.
          Leave both scores null until Week 16 is played.
          Blank games show as TBD and are left out of standings, averages, and playoff records.
        </p>
      </section>
    </>
  );
}
