import league from '../data/league.json';
import {fmt, summary} from './managerStats';

const ROUND_WEEKS = {Quarterfinal: 15, Semifinal: 16, Championship: 17};
const CHAMPIONSHIP_ROUNDS = new Set(['Quarterfinal', 'Semifinal', 'Championship']);

const teamByName = name => league.teams.find(t => t.name === name);

export function isScoredGame(game) {
  return game != null && game.home != null && game.away != null && game.homeScore != null && game.awayScore != null;
}

export function playoffSeasons() {
  const years = new Set([
    ...(league.postseason || []).map(entry => entry.season),
    ...(league.playoffs || []).filter(game => CHAMPIONSHIP_ROUNDS.has(game.round)).map(game => game.season)
  ]);
  return [...years].sort((a, b) => b - a);
}

function postseasonFor(season) {
  return (league.postseason || []).find(entry => entry.season === season) || null;
}

function championshipGames(season) {
  return (league.playoffs || []).filter(game => game.season === season && CHAMPIONSHIP_ROUNDS.has(game.round));
}

function divisionOf(team, season) {
  if (!team) return null;
  return team[`division${season}`] || team.division || null;
}

function seasonTable(season) {
  return league.teams
    .map(team => {
      const stats = summary(team, season);
      return {
        team,
        name: team.name,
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

function inferSeeds(season) {
  const table = seasonTable(season);
  const games = championshipGames(season);
  const names = new Set();
  for (const game of games) {
    if (game.home) names.add(game.home);
    if (game.away) names.add(game.away);
  }
  const playoffRows = table.filter(row => names.has(row.name));
  const pool = playoffRows.length ? playoffRows : table.slice(0, 6);
  const divisions = [...new Set(table.map(row => divisionOf(row.team, season)).filter(Boolean))];
  const champs = divisions
    .map(division => table.find(row => divisionOf(row.team, season) === division))
    .filter(row => row && (!playoffRows.length || names.has(row.name)))
    .sort((a, b) => b.winPct - a.winPct || b.w - a.w || b.pf - a.pf);
  const champNames = new Set(champs.map(row => row.name));
  const wildcards = pool.filter(row => !champNames.has(row.name));
  const ordered = [...champs, ...wildcards].slice(0, 6);
  const seeds = {};
  ordered.forEach((row, index) => {
    seeds[row.name] = index + 1;
  });
  return seeds;
}

function seedMap(season) {
  const explicit = postseasonFor(season)?.seeds?.filter(seed => seed.bracket === 'championship') || [];
  if (explicit.length) {
    return Object.fromEntries(explicit.map(seed => [seed.team, seed.seed]));
  }
  return inferSeeds(season);
}

function seedOf(seeds, name, fallback) {
  if (name && seeds[name] != null) return seeds[name];
  return fallback ?? null;
}

function managerOf(name) {
  return teamByName(name)?.manager || null;
}

function sideFromTeam(name, seed, score, pendingLabel) {
  if (!name) {
    return {name: pendingLabel || 'TBD', seed: seed ?? null, manager: null, score: null, pending: true, winner: false};
  }
  return {
    name,
    seed: seed ?? null,
    manager: managerOf(name),
    score: score ?? null,
    pending: false,
    winner: false
  };
}

function withWinners(home, away, scored) {
  if (!scored || home.score == null || away.score == null || home.score === away.score) {
    return [home, away];
  }
  return [
    {...home, winner: home.score > away.score},
    {...away, winner: away.score > home.score}
  ];
}

function orderBySeed(a, b) {
  if (a.seed != null && b.seed != null && a.seed !== b.seed) return a.seed - b.seed;
  if (a.pending !== b.pending) return a.pending ? 1 : -1;
  return 0;
}

function matchFromGame(game, seeds, pendingAway, pendingHome) {
  const scored = isScoredGame(game);
  let home = sideFromTeam(game?.home, seedOf(seeds, game?.home, game?.homeSeed), scored ? game.homeScore : null, game?.homeLabel || pendingHome);
  let away = sideFromTeam(game?.away, seedOf(seeds, game?.away, game?.awaySeed), scored ? game.awayScore : null, game?.awayLabel || pendingAway);
  [home, away] = withWinners(home, away, scored);
  const sides = [home, away].sort(orderBySeed);
  return {kind: 'game', scored, sides, week: game?.week ?? null};
}

function byeSlot(bye, seeds) {
  const name = bye.team;
  return {
    kind: 'bye',
    seed: bye.seed ?? seedOf(seeds, name),
    name,
    manager: managerOf(name),
    score: bye.score ?? bye.homeScore ?? null,
    week: bye.week ?? ROUND_WEEKS.Quarterfinal
  };
}

function winnerName(game) {
  if (!isScoredGame(game) || game.homeScore === game.awayScore) return null;
  return game.homeScore > game.awayScore ? game.home : game.away;
}

function teamsIn(game) {
  return [game?.home, game?.away].filter(Boolean);
}

function findGame(games, predicate) {
  return games.find(predicate) || null;
}

function gameHasSeed(game, seeds, seed) {
  return seedOf(seeds, game.home, game.homeSeed) === seed || seedOf(seeds, game.away, game.awaySeed) === seed;
}

function roundWeek(season, round, game) {
  if (game?.week) return game.week;
  const meta = postseasonFor(season)?.rounds?.find(entry => entry.round === round);
  return meta?.week || ROUND_WEEKS[round];
}

function inferredByes(season, seeds, quarterfinals, semifinals) {
  const explicit = postseasonFor(season)?.byes || [];
  if (explicit.length) return explicit;
  const qfTeams = new Set(quarterfinals.flatMap(teamsIn));
  const laterTeams = [...new Set(semifinals.flatMap(teamsIn))];
  return laterTeams
    .filter(name => !qfTeams.has(name))
    .map(name => ({
      week: ROUND_WEEKS.Quarterfinal,
      seed: seedOf(seeds, name),
      team: name,
      score: null
    }))
    .sort((a, b) => (a.seed ?? 99) - (b.seed ?? 99));
}

function pendingChampionLabel(semi, index) {
  if (!semi) return `Winner of SF${index}`;
  const names = teamsIn(semi);
  if (names.length === 2) return `Winner of SF${index}`;
  return semi.matchupLabel || `Winner of SF${index}`;
}

export function buildPlayoffBracket(season) {
  const seeds = seedMap(season);
  const games = championshipGames(season);
  const quarterfinals = games.filter(game => game.round === 'Quarterfinal');
  const semifinals = games.filter(game => game.round === 'Semifinal');
  const championship = findGame(games, game => game.round === 'Championship');
  const byes = inferredByes(season, seeds, quarterfinals, semifinals);

  const bye1 = byes.find(bye => (bye.seed ?? seedOf(seeds, bye.team)) === 1) || byes[0] || null;
  const bye2 = byes.find(bye => (bye.seed ?? seedOf(seeds, bye.team)) === 2) || byes.find(bye => bye !== bye1) || null;

  const qfTop = findGame(quarterfinals, game => gameHasSeed(game, seeds, 4) || gameHasSeed(game, seeds, 5))
    || quarterfinals[0]
    || null;
  const qfBottom = findGame(quarterfinals, game => game !== qfTop && (gameHasSeed(game, seeds, 3) || gameHasSeed(game, seeds, 6)))
    || quarterfinals.find(game => game !== qfTop)
    || null;

  const sfTop = findGame(semifinals, game => (bye1 && teamsIn(game).includes(bye1.team)) || gameHasSeed(game, seeds, 1))
    || semifinals[0]
    || null;
  const sfBottom = findGame(semifinals, game => game !== sfTop && ((bye2 && teamsIn(game).includes(bye2.team)) || gameHasSeed(game, seeds, 2)))
    || semifinals.find(game => game !== sfTop)
    || null;

  const qfTopWinner = winnerName(qfTop);
  const qfBottomWinner = winnerName(qfBottom);
  const sfTopMatch = matchFromGame(
    sfTop || {home: bye1?.team || null, away: qfTopWinner, homeSeed: 1, awaySeed: seedOf(seeds, qfTopWinner)},
    seeds,
    qfTopWinner ? null : 'Winner of #4/#5',
    bye1 ? null : '#1'
  );
  const sfBottomMatch = matchFromGame(
    sfBottom || {home: bye2?.team || null, away: qfBottomWinner, homeSeed: 2, awaySeed: seedOf(seeds, qfBottomWinner)},
    seeds,
    qfBottomWinner ? null : 'Winner of #3/#6',
    bye2 ? null : '#2'
  );

  const champHome = championship?.home || winnerName(sfTop);
  const champAway = championship?.away || winnerName(sfBottom);
  const championshipMatch = matchFromGame(
    {
      ...(championship || {}),
      home: champHome,
      away: champAway,
      homeSeed: seedOf(seeds, champHome, championship?.homeSeed),
      awaySeed: seedOf(seeds, champAway, championship?.awaySeed)
    },
    seeds,
    pendingChampionLabel(sfBottomMatch && sfBottom, 2),
    pendingChampionLabel(sfTopMatch && sfTop, 1)
  );

  const crowned = (league.champions || []).find(entry => entry.season === season) || null;
  const champWinner = winnerName({
    home: champHome,
    away: champAway,
    homeScore: championship?.homeScore,
    awayScore: championship?.awayScore
  });
  const championName = crowned?.champion || champWinner;
  const champion = championName
    ? {
        name: championName,
        manager: managerOf(championName),
        score: crowned?.championScore ?? (champWinner === championship?.home ? championship?.homeScore : championship?.awayScore) ?? null,
        runnerUp: crowned?.runnerUp || (champWinner === champHome ? champAway : champHome),
        runnerUpScore: crowned?.runnerUpScore ?? (champWinner === championship?.home ? championship?.awayScore : championship?.homeScore) ?? null
      }
    : null;

  return {
    season,
    weeks: {
      quarterfinal: roundWeek(season, 'Quarterfinal', qfTop || qfBottom),
      semifinal: roundWeek(season, 'Semifinal', sfTop || sfBottom),
      championship: roundWeek(season, 'Championship', championship)
    },
    quarterfinals: [
      bye1 ? byeSlot(bye1, seeds) : byeSlot({team: null, seed: 1}, seeds),
      matchFromGame(qfTop || {}, seeds, '#5', '#4'),
      bye2 ? byeSlot(bye2, seeds) : byeSlot({team: null, seed: 2}, seeds),
      matchFromGame(qfBottom || {}, seeds, '#6', '#3')
    ],
    semifinals: [sfTopMatch, sfBottomMatch],
    championship: championshipMatch,
    champion
  };
}

export function formatScore(score) {
  return score == null ? 'TBD' : fmt(score);
}
