
import league from '../data/league.json';

export const teams = league.teams;
export const established = league.league.established;
// A scored game has both teams and both point totals. Blank postseason
// games stay in the data and are ignored here.
export const isScored = g => g != null && g.home != null && g.away != null && g.homeScore != null && g.awayScore != null;
export const CHAMPIONSHIP_PATH_ROUNDS = new Set(['Quarterfinal', 'Semifinal', 'Championship']);
export const isChampionshipPathGame = g => g != null && CHAMPIONSHIP_PATH_ROUNDS.has(g.round);
export const seasons = [...new Set([
  ...league.matchups.map(g => g.season),
  ...league.byes.map(g => g.season)
])].sort((a, b) => a - b);
export const latestSeason = seasons[seasons.length - 1];
export const fmt = (n) => (Math.round((Number(n) + Number.EPSILON) * 100) / 100).toFixed(2);

export function latestRegularWeek(year = latestSeason) {
  const weeks = league.matchups.filter(g => g.season === Number(year) && isScored(g)).map(g => g.week);
  return weeks.length ? Math.max(...weeks) : null;
}

export function seriesRecord(matchups, teamA, teamB) {
  const games = matchups.filter(g => isScored(g) && ((g.home === teamA && g.away === teamB) || (g.home === teamB && g.away === teamA)));
  const winsFor = team => games.filter(g => {
    const mine = g.home === team ? g.homeScore : g.awayScore;
    const theirs = g.home === team ? g.awayScore : g.homeScore;
    return mine > theirs;
  }).length;
  return {
    games,
    winsA: winsFor(teamA),
    winsB: winsFor(teamB),
    ties: games.filter(g => g.homeScore === g.awayScore).length
  };
}

export function mostRegularSeasonWins() {
  const wins = {};
  for (const g of league.matchups) {
    if (!isScored(g)) continue;
    if (g.homeScore > g.awayScore) wins[g.home] = (wins[g.home] || 0) + 1;
    else if (g.awayScore > g.homeScore) wins[g.away] = (wins[g.away] || 0) + 1;
  }
  const names = teams.map(t => t.name).filter(name => Object.prototype.hasOwnProperty.call(wins, name));
  if (!names.length) return {wins: 0, names: []};
  const most = Math.max(...names.map(name => wins[name]));
  return {wins: most, names: names.filter(name => wins[name] === most)};
}
export const percentage = (w, l, t = 0) => (w + l + t ? `${((w + t / 2) / (w + l + t) * 100).toFixed(1)}%` : '—');
export const getManager = id => teams.find(t => t.id === id);
export const activeSeasons = team => seasons.filter(y => league.matchups.some(g => g.season === y && (g.home === team.name || g.away === team.name)) || league.byes.some(g => g.season === y && g.team === team.name));

export function summary(team, year = 'All') {
  const filtered = year === 'All' ? () => true : g => g.season === Number(year);

  const games = league.matchups.filter(g => isScored(g) && filtered(g) && (g.home === team.name || g.away === team.name)).map(g => ({
    season: g.season,
    week: g.week,
    opponent: g.home === team.name ? g.away : g.home,
    score: g.home === team.name ? g.homeScore : g.awayScore,
    against: g.home === team.name ? g.awayScore : g.homeScore,
  })).map(g => ({
    ...g,
    result: g.score > g.against ? 'W' : g.score < g.against ? 'L' : 'T',
    margin: g.score - g.against
  }));

  const byes = league.byes.filter(b => filtered(b) && b.team === team.name);

  const w = games.filter(g => g.result === 'W').length;
  const l = games.filter(g => g.result === 'L').length;
  const t = games.filter(g => g.result === 'T').length;

  // Exclude bye-week scores from official PF to match ESPN.
  const pf = games.reduce((s, g) => s + g.score, 0);
  const pa = games.reduce((s, g) => s + g.against, 0);

  // Preserve bye-week scores in historical scoring records.
  const weeklyScores = [
    ...games.map(g => ({
      season: g.season,
      week: g.week,
      score: g.score,
      bye: false,
      opponent: g.opponent
    })),
    ...byes.map(b => ({
      season: b.season,
      week: b.week,
      score: b.score,
      bye: true,
      opponent: null
    }))
  ].sort((a, b) => b.season - a.season || b.week - a.week);

  // Championship-path games only. 5th-place, Winner's Consolation, and
  // Toilet Bowl games stay out of the playoff record.
  const playoffGames = league.playoffs.filter(g => isScored(g) && filtered(g) && isChampionshipPathGame(g) && (g.home === team.name || g.away === team.name)).map(g => {
    const isHome = g.home === team.name;
    const score = isHome ? g.homeScore : g.awayScore;
    const against = isHome ? g.awayScore : g.homeScore;

    return {
      ...g,
      score,
      against,
      opponent: isHome ? g.away : g.home,
      result: score > against ? 'W' : score < against ? 'L' : 'T'
    };
  });

  const titles = league.champions.filter(c => filtered(c) && c.champion === team.name).length;
  const finals = league.champions.filter(c => filtered(c) && (c.champion === team.name || c.runnerUp === team.name)).length;

  // Only completed head-to-head games count toward scoring averages.
  const scored = games.length;

  return {
    team,
    games,
    byes,
    weeklyScores,
    w,
    l,
    t,
    pf,
    pa,
    pointDiff: pf - pa,
    avg: scored ? pf / scored : 0,
    scored,
    high: weeklyScores.length ? [...weeklyScores].sort((a, b) => b.score - a.score)[0] : null,
    bestWin: games.filter(g => g.result === 'W').sort((a, b) => b.margin - a.margin)[0] || null,
    playoffGames,
    playoffW: playoffGames.filter(g => g.result === 'W').length,
    playoffL: playoffGames.filter(g => g.result === 'L').length,
    titles,
    finals,
    seasons: activeSeasons(team)
  };
}

const managerFor = name => teams.find(t => t.name === name)?.manager || 'Manager to be confirmed';

function scoredSides(games, kind) {
  return games.filter(isScored).flatMap(g => ([
    {
      team: g.home,
      opponent: g.away,
      score: g.homeScore,
      against: g.awayScore,
      season: g.season,
      week: g.week ?? null,
      round: g.round || null,
      kind,
      manager: managerFor(g.home)
    },
    {
      team: g.away,
      opponent: g.home,
      score: g.awayScore,
      against: g.homeScore,
      season: g.season,
      week: g.week ?? null,
      round: g.round || null,
      kind,
      manager: managerFor(g.away)
    }
  ]));
}

function lowestScore(rows) {
  if (!rows.length) return null;
  return [...rows].sort((a, b) => a.score - b.score || a.season - b.season || (a.week || 0) - (b.week || 0) || a.team.localeCompare(b.team))[0];
}

function biggestLoss(rows) {
  const losses = rows.filter(r => r.score < r.against);
  if (!losses.length) return null;
  return [...losses].sort((a, b) => (b.against - b.score) - (a.against - a.score) || a.season - b.season || (a.week || 0) - (b.week || 0))[0];
}

function seasonStandings() {
  const rows = [];
  for (const season of seasons) {
    const table = {};
    for (const t of teams) table[t.name] = {team: t.name, manager: t.manager || 'Manager to be confirmed', season, w: 0, l: 0, t: 0, pf: 0, pa: 0, g: 0};
    for (const m of league.matchups.filter(g => g.season === season && isScored(g))) {
      const a = table[m.home];
      const b = table[m.away];
      if (!a || !b) continue;
      a.g++; b.g++;
      a.pf += m.homeScore; b.pf += m.awayScore;
      a.pa += m.awayScore; b.pa += m.homeScore;
      if (m.homeScore > m.awayScore) { a.w++; b.l++; }
      else if (m.homeScore < m.awayScore) { b.w++; a.l++; }
      else { a.t++; b.t++; }
    }
    for (const row of Object.values(table).filter(r => r.g)) {
      rows.push({
        ...row,
        winPct: (row.w + row.t / 2) / row.g,
        ppg: row.pf / row.g
      });
    }
  }
  return rows;
}

function losingStreaks({crossSeason}) {
  const found = [];
  for (const t of teams) {
    const games = league.matchups
      .filter(g => isScored(g) && (g.home === t.name || g.away === t.name))
      .sort((a, b) => a.season - b.season || a.week - b.week);
    let len = 0;
    let start = null;
    let best = null;
    let lastSeason = null;
    for (const g of games) {
      if (!crossSeason && lastSeason != null && g.season !== lastSeason) {
        len = 0;
        start = null;
      }
      lastSeason = g.season;
      const score = g.home === t.name ? g.homeScore : g.awayScore;
      const against = g.home === t.name ? g.awayScore : g.homeScore;
      if (score < against) {
        if (len === 0) start = g;
        len++;
        if (!best || len > best.length) {
          best = {
            team: t.name,
            manager: t.manager || 'Manager to be confirmed',
            length: len,
            startSeason: start.season,
            startWeek: start.week,
            endSeason: g.season,
            endWeek: g.week,
            crossSeason: start.season !== g.season
          };
        }
      } else {
        len = 0;
        start = null;
      }
    }
    if (best) found.push(best);
  }
  return found.sort((a, b) => b.length - a.length || a.team.localeCompare(b.team));
}

export function lowlights() {
  const regular = scoredSides(league.matchups, 'regular');
  const playoff = scoredSides(league.playoffs, 'playoff');
  const toilet = scoredSides(league.toiletBowl || [], 'toilet');
  const postseason = [...playoff, ...toilet];
  const standings = seasonStandings();
  const worstRecord = [...standings].sort((a, b) => a.winPct - b.winPct || a.w - b.w || a.pf - b.pf)[0] || null;
  const lowestPf = [...standings].sort((a, b) => a.pf - b.pf || a.ppg - b.ppg)[0] || null;
  const lowestPpg = [...standings].sort((a, b) => a.ppg - b.ppg || a.pf - b.pf)[0] || null;
  const seasonStreak = losingStreaks({crossSeason: false})[0] || null;
  const allTimeStreak = losingStreaks({crossSeason: true})[0] || null;
  const lowestBye = [...league.byes].sort((a, b) => a.score - b.score || a.season - b.season || a.week - b.week)[0] || null;

  return {
    lowestOverall: lowestScore([...regular, ...postseason]),
    lowestRegular: lowestScore(regular),
    lowestPostseason: lowestScore(postseason),
    lowestRegularScores: [...regular].sort((a, b) => a.score - b.score || a.season - b.season || a.week - b.week).slice(0, 5),
    seasonStreak,
    allTimeStreak,
    worstRecord,
    lowestPf,
    lowestPpg,
    biggestRegularLoss: biggestLoss(regular),
    biggestPostseasonLoss: biggestLoss(postseason),
    lowestBye: lowestBye ? {...lowestBye, manager: managerFor(lowestBye.team)} : null
  };
}

export function opponentBreakdown(team) {
  return teams.filter(t => t.id !== team.id).map(other => {
    const h2h = summary(team).games.filter(g => g.opponent === other.name);

    return {
      other,
      games: h2h.length,
      w: h2h.filter(g => g.result === 'W').length,
      l: h2h.filter(g => g.result === 'L').length,
      t: h2h.filter(g => g.result === 'T').length
    };
  }).filter(t => t.games).sort((a, b) => b.games - a.games || b.w - a.w);
}
