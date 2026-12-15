
import league from '../data/league.json';

export const teams = league.teams;
export const established = league.league.established;
// A scored game has both teams and both point totals. Blank postseason
// games stay in the data and are ignored here.
export const isScored = g => g != null && g.home != null && g.away != null && g.homeScore != null && g.awayScore != null;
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

  const playoffGames = league.playoffs.filter(g => isScored(g) && filtered(g) && (g.home === team.name || g.away === team.name)).map(g => {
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
