import league from '../data/league.json';
import {fmt, isScored, summary} from './managerStats';

const ROUND_ORDER = {Quarterfinal: 1, Semifinal: 2, Championship: 3};

function ordinal(n) {
  const value = n % 100;
  if (value >= 11 && value <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
}

function seasonTable(season) {
  return league.teams
    .map(team => {
      const stats = summary(team, season);
      return {
        name: team.name,
        division: team[`division${season}`] || null,
        w: stats.w,
        l: stats.l,
        t: stats.t,
        pf: stats.pf,
        g: stats.scored,
        winPct: stats.scored ? (stats.w + stats.t / 2) / stats.scored : 0
      };
    })
    .filter(row => row.g)
    .sort((a, b) => b.winPct - a.winPct || b.w - a.w || b.pf - a.pf);
}

function championGames(season, teamName) {
  return (league.playoffs || [])
    .filter(game => game.season === season && isScored(game) && (game.round === 'Quarterfinal' || game.round === 'Semifinal' || game.round === 'Championship') && (game.home === teamName || game.away === teamName))
    .sort((a, b) => (ROUND_ORDER[a.round] || 99) - (ROUND_ORDER[b.round] || 99) || (a.week || 0) - (b.week || 0))
    .map(game => {
      const home = game.home === teamName;
      return {
        round: game.round,
        opponent: home ? game.away : game.home,
        score: home ? game.homeScore : game.awayScore,
        against: home ? game.awayScore : game.homeScore
      };
    });
}

function writeup(entry) {
  const finish = entry.division && entry.divisionRank
    ? `${ordinal(entry.divisionRank)} in the ${entry.division} and ${ordinal(entry.overallRank)} overall`
    : `${ordinal(entry.overallRank)} in the league`;
  const sentences = [
    `${entry.manager} and the ${entry.champion} finished the ${entry.season} regular season ${entry.w}–${entry.l}, ${finish}.`
  ];

  const quarterfinal = entry.games.find(game => game.round === 'Quarterfinal');
  const semifinal = entry.games.find(game => game.round === 'Semifinal');
  const championship = entry.games.find(game => game.round === 'Championship');
  const playoffBits = [];
  if (!quarterfinal && semifinal) {
    playoffBits.push(`After a first-round bye, they beat ${semifinal.opponent} ${fmt(semifinal.score)}–${fmt(semifinal.against)} in the semifinal`);
  } else {
    if (quarterfinal) playoffBits.push(`They beat ${quarterfinal.opponent} ${fmt(quarterfinal.score)}–${fmt(quarterfinal.against)} in the quarterfinal`);
    if (semifinal) playoffBits.push(`${quarterfinal ? 'then beat' : 'They beat'} ${semifinal.opponent} ${fmt(semifinal.score)}–${fmt(semifinal.against)} in the semifinal`);
  }
  if (playoffBits.length) sentences.push(`${playoffBits.join(', ')}.`);

  if (championship) {
    sentences.push(`In the championship they defeated ${championship.opponent} ${fmt(championship.score)}–${fmt(championship.against)}.`);
  } else if (entry.championScore != null && entry.runnerUpScore != null) {
    sentences.push(`They won the ${entry.season} championship ${fmt(entry.championScore)}–${fmt(entry.runnerUpScore)} over ${entry.runnerUp}.`);
  }

  return sentences.join(' ');
}

export function wallOfFame() {
  return [...(league.champions || [])]
    .sort((a, b) => b.season - a.season)
    .map(champ => {
      const team = league.teams.find(row => row.name === champ.champion);
      const stats = team ? summary(team, champ.season) : {w: 0, l: 0, t: 0};
      const table = seasonTable(champ.season);
      const overallRank = table.findIndex(row => row.name === champ.champion) + 1;
      const division = team?.[`division${champ.season}`] || null;
      const divisionTable = division ? table.filter(row => row.division === division) : [];
      const divisionRank = division ? divisionTable.findIndex(row => row.name === champ.champion) + 1 : null;
      const games = championGames(champ.season, champ.champion);
      const entry = {
        season: champ.season,
        champion: champ.champion,
        runnerUp: champ.runnerUp,
        championScore: champ.championScore,
        runnerUpScore: champ.runnerUpScore,
        manager: team?.manager || 'Manager to be confirmed',
        teamId: team?.id || null,
        w: stats.w,
        l: stats.l,
        t: stats.t,
        overallRank: overallRank || null,
        division,
        divisionRank: divisionRank || null,
        games
      };
      return {...entry, writeup: writeup(entry)};
    });
}
