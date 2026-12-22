'use client';
import {useMemo, useState} from 'react';
import {buildPlayoffBracket, formatScore, playoffSeasons} from '../../lib/playoffBracket';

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

  if (!bracket) return <p>No playoff bracket is on file yet.</p>;

  const [bye1, qfTop, bye2, qfBottom] = bracket.quarterfinals;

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
            {bracket.champion && (
              <aside className="pb-champion">
                <div className="eyebrow">{bracket.season} CHAMPION</div>
                <strong>{bracket.champion.name}</strong>
                {bracket.champion.manager ? <span>{bracket.champion.manager}</span> : null}
                {bracket.champion.score != null && bracket.champion.runnerUpScore != null ? (
                  <b>{formatScore(bracket.champion.score)} – {formatScore(bracket.champion.runnerUpScore)}</b>
                ) : null}
              </aside>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
