'use client';
import {useMemo, useState} from 'react';
import league from '../../data/league.json';
import {buildPlayoffBracket, formatScore, isScoredGame, playoffSeasons} from '../../lib/playoffBracket';
import {isChampionshipPathGame} from '../../lib/managerStats';

function slateFor(season) {
  const playoffs = (league.playoffs || [])
    .filter(game => game.season === season && game.week != null && !isChampionshipPathGame(game))
    .map(game => ({...game, source: 'consolation'}));
  const toilet = (league.toiletBowl || [])
    .filter(game => game.season === season)
    .map(game => ({...game, source: 'toilet'}));
  return [...playoffs, ...toilet].sort((a, b) => (a.week || 0) - (b.week || 0) || (a.slot ?? 99) - (b.slot ?? 99));
}

function extraLabel(game) {
  if (game.source === 'toilet') return game.bye ? 'TOILET BOWL BYE' : 'TOILET BOWL';
  return String(game.round || 'CONSOLATION').toUpperCase();
}

function ExtraCard({game}) {
  if (game.bye) {
    return (
      <article className="game">
        <small>{game.season} · WEEK {game.week} · {extraLabel(game)}</small>
        <div className="game-row game-winner">
          <span>{game.homeSeed ? `#${game.homeSeed} ` : ''}{game.home}</span>
          <b>{game.homeScore != null ? formatScore(game.homeScore) : 'BYE'}</b>
        </div>
      </article>
    );
  }
  const scored = isScoredGame(game);
  return (
    <article className="game">
      <small>{game.season} · WEEK {game.week} · {extraLabel(game)} · {scored ? 'FINAL' : 'TBD'}</small>
      {[[game.home, game.homeSeed, game.homeScore, scored && game.homeScore > game.awayScore], [game.away, game.awaySeed, game.awayScore, scored && game.awayScore > game.homeScore]].map(([name, seed, score, winner], index) => (
        <div className={'game-row ' + (winner ? 'game-winner' : '')} key={index}>
          <span>{seed ? `#${seed} ` : ''}{name}</span>
          <b className={scored ? '' : 'tbd'}>{scored ? formatScore(score) : 'TBD'}</b>
        </div>
      ))}
    </article>
  );
}

function seedLabel(seed) {
  return seed != null ? `#${seed}` : '';
}

function TeamSide({side}) {
  return (
    <div className={'pb-team' + (side.winner ? ' winner' : '') + (side.pending ? ' pending' : '')}>
      <span className="pb-seed">{seedLabel(side.seed)}</span>
      <span className="pb-id">
        <span className="pb-name">{side.name}</span>
        {side.manager ? <span className="pb-manager">{side.manager}</span> : null}
      </span>
      <b className={'pb-score' + (side.score == null ? ' tbd' : '')}>{formatScore(side.score)}</b>
    </div>
  );
}

function MatchCard({match, featured}) {
  return (
    <article className={'pb-match' + (featured ? ' featured' : '')}>
      {match.sides.map((side, index) => <TeamSide key={`${side.name}-${index}`} side={side}/>)}
    </article>
  );
}

function ByeCard({bye}) {
  return (
    <article className="pb-match pb-bye">
      <div className="pb-team">
        <span className="pb-seed">{seedLabel(bye.seed)}</span>
        <span className="pb-id">
          <span className="pb-name">{bye.name || 'TBD'}</span>
          {bye.manager ? <span className="pb-manager">{bye.manager}</span> : null}
        </span>
        <b className="pb-score bye-mark">
          BYE
          {bye.score != null ? <small>{formatScore(bye.score)}</small> : null}
        </b>
      </div>
    </article>
  );
}

function RoundHeader({kicker, name, week}) {
  return (
    <header className="pb-round-head">
      <span>{kicker}</span>
      <strong>{name}</strong>
      <small>Week {week}</small>
    </header>
  );
}

function BracketHalf({bye, quarterfinal, semifinal}) {
  return (
    <div className="pb-half">
      <div className="pb-feed">
        <ByeCard bye={bye}/>
        <MatchCard match={quarterfinal}/>
      </div>
      <div className="pb-join" aria-hidden="true"/>
      <div className="pb-advance">
        <MatchCard match={semifinal}/>
      </div>
    </div>
  );
}

export default function PostseasonView() {
  const seasons = useMemo(() => playoffSeasons(), []);
  const [season, setSeason] = useState(seasons[0] ?? null);
  const bracket = season != null ? buildPlayoffBracket(season) : null;
  const extras = season != null ? slateFor(season) : [];
  const toiletWinner = (league.postseason || []).find(entry => entry.season === season)?.toiletBowlWinner || null;

  if (!bracket) return <p>No playoff bracket is on file yet.</p>;

  const [bye1, qfTop, bye2, qfBottom] = bracket.quarterfinals;
  const extraWeeks = [...new Set(extras.map(game => game.week).filter(Boolean))];

  return (
    <section className="playoff-page">
      <div className="playoff-toolbar">
        <div>
          <div className="eyebrow">CHAMPIONSHIP</div>
          <h2>Playoff Bracket</h2>
        </div>
        <div className="season-switch" role="tablist" aria-label="Playoff season">
          {seasons.map(year => (
            <button
              key={year}
              type="button"
              role="tab"
              aria-selected={year === season}
              className={year === season ? 'active' : ''}
              onClick={() => setSeason(year)}
            >
              {year}
            </button>
          ))}
        </div>
      </div>

      {bracket.champion && (
        <aside className="pb-champion pb-champion-banner">
          <div className="eyebrow">{bracket.season} CHAMPION</div>
          <strong>{bracket.champion.name}</strong>
          {bracket.champion.manager ? <span>{bracket.champion.manager}</span> : null}
          {bracket.champion.score != null && bracket.champion.runnerUpScore != null ? (
            <b>{formatScore(bracket.champion.score)} – {formatScore(bracket.champion.runnerUpScore)}</b>
          ) : null}
        </aside>
      )}

      <div className="playoff-board">
        <div className="pb-heads">
          <RoundHeader kicker="Round 1" name="Quarterfinals" week={bracket.weeks.quarterfinal}/>
          <RoundHeader kicker="Round 2" name="Semifinals" week={bracket.weeks.semifinal}/>
          <RoundHeader kicker="Final" name="Championship" week={bracket.weeks.championship}/>
        </div>

        <div className="pb-tree">
          <div className="pb-path">
            <BracketHalf bye={bye1} quarterfinal={qfTop} semifinal={bracket.semifinals[0]}/>
            <BracketHalf bye={bye2} quarterfinal={qfBottom} semifinal={bracket.semifinals[1]}/>
          </div>
          <div className="pb-join pb-join-final" aria-hidden="true"/>
          <div className="pb-final">
            <MatchCard match={bracket.championship} featured/>
          </div>
        </div>
      </div>

      {toiletWinner && (
        <aside className="pb-champion pb-toilet-winner">
          <div className="eyebrow">{bracket.season} TOILET BOWL WINNER</div>
          <strong>{toiletWinner.team}</strong>
          <span>{toiletWinner.prize || 'No. 1 overall pick'}</span>
          {toiletWinner.winnerScore != null && toiletWinner.runnerUpScore != null ? (
            <b>{formatScore(toiletWinner.winnerScore)} – {formatScore(toiletWinner.runnerUpScore)}</b>
          ) : null}
        </aside>
      )}

      {extraWeeks.map(week => (
        <section className="panel postseason-slate" key={week}>
          <div className="panel-heading">
            <h2>Week {week} consolation and Toilet Bowl</h2>
          </div>
          <p className="footnote">These games stay out of the championship bracket, playoff records, and regular-season standings.</p>
          <div className="game-grid">
            {extras.filter(game => game.week === week).map((game, index) => <ExtraCard game={game} key={`${game.round}-${game.home}-${index}`}/>)}
          </div>
        </section>
      ))}
    </section>
  );
}
