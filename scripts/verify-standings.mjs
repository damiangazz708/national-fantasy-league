import {mkdtempSync, readFileSync, writeFileSync} from 'fs';
import {tmpdir} from 'os';
import {join} from 'path';
import {pathToFileURL} from 'url';

const league = JSON.parse(readFileSync(new URL('../data/league.json', import.meta.url), 'utf8'));
let failed = 0;

function assert(cond, msg) {
  if (!cond) {
    console.error('FAIL:', msg);
    failed++;
  } else {
    console.log('ok:', msg);
  }
}

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function isScored(g) {
  return g != null && g.home != null && g.away != null && g.homeScore != null && g.awayScore != null;
}

function standings(season) {
  const rows = {};
  for (const t of league.teams) rows[t.name] = {name: t.name, w: 0, l: 0, t: 0, pf: 0, pa: 0, g: 0};
  for (const m of league.matchups) {
    if (season !== 'All' && m.season !== season) continue;
    if (!isScored(m)) continue;
    const a = rows[m.home];
    const b = rows[m.away];
    a.g++; b.g++;
    a.pf += m.homeScore; b.pf += m.awayScore;
    a.pa += m.awayScore; b.pa += m.homeScore;
    if (m.homeScore > m.awayScore) { a.w++; b.l++; }
    else if (m.homeScore < m.awayScore) { b.w++; a.l++; }
    else { a.t++; b.t++; }
  }
  return Object.values(rows)
    .filter(x => x.g || x.pf)
    .map(x => ({...x, winPct: x.g ? (x.w + x.t / 2) / x.g : 0}))
    .sort((a, b) => b.winPct - a.winPct || b.w - a.w || b.pf - a.pf);
}

const expected = {
  'Portland Predators': {w: 10, l: 2, t: 0, pf: 1789.32, pa: 1357.36},
  'Tampa Torta Pounders': {w: 10, l: 2, t: 0, pf: 1762.80, pa: 1310.24},
  'Jersey City Jigaboos': {w: 9, l: 4, t: 0, pf: 1704.58, pa: 1471.84},
  "PUTNUM'S PEACOCK'S": {w: 7, l: 6, t: 0, pf: 1440.28, pa: 1438.76},
  'Palestinian Cities': {w: 6, l: 7, t: 0, pf: 1490.14, pa: 1673.98},
  'Alabama Windchimes': {w: 5, l: 8, t: 0, pf: 1447.98, pa: 1559.36},
  'Southside scratch and sniff': {w: 5, l: 7, t: 0, pf: 1311.00, pa: 1520.66},
  'Pennsylvania Penny Pinchers': {w: 4, l: 8, t: 0, pf: 1321.54, pa: 1423.58},
  'Baghdad Bombers': {w: 0, l: 12, t: 0, pf: 1046.76, pa: 1558.62}
};

// Win percentage, then wins, then points for. Southside is 5-7 and Alabama is 5-8,
// so Southside ranks higher. That is also why Southside is the No. 6 seed.
const order = [
  'Portland Predators',
  'Tampa Torta Pounders',
  'Jersey City Jigaboos',
  "PUTNUM'S PEACOCK'S",
  'Palestinian Cities',
  'Southside scratch and sniff',
  'Alabama Windchimes',
  'Pennsylvania Penny Pinchers',
  'Baghdad Bombers'
];

const rows = standings(2026);
assert(rows.map(r => r.name).join('|') === order.join('|'), '2026 standings order\n  got ' + rows.map(r => `${r.name} ${r.w}-${r.l}`).join(', '));
for (const row of rows) {
  const want = expected[row.name];
  assert(!!want, `${row.name} is a 2026 franchise`);
  if (!want) continue;
  assert(row.w === want.w && row.l === want.l && row.t === want.t && round2(row.pf) === want.pf && round2(row.pa) === want.pa,
    `${row.name} ${row.w}-${row.l} ${round2(row.pf)}/${round2(row.pa)}`);
}
assert(!rows.some(r => r.name === 'Michigan Mooncrickets'), 'Michigan has no 2026 regular-season games');
assert(league.teams.some(t => t.id === 'mic' && t.name === 'Michigan Mooncrickets'), 'Michigan stays in the data');

const ids = {
  por: 'Portland Predators',
  ttp: 'Tampa Torta Pounders',
  jcj: 'Jersey City Jigaboos',
  pal: 'Palestinian Cities',
  ala: 'Alabama Windchimes',
  pen: 'Pennsylvania Penny Pinchers',
  sss: 'Southside scratch and sniff',
  bag: 'Baghdad Bombers',
  mic: 'Michigan Mooncrickets',
  njk: 'New Jersey Knuckledraggers',
  pea: "PUTNUM'S PEACOCK'S"
};
for (const [id, name] of Object.entries(ids)) {
  assert(league.teams.some(t => t.id === id && t.name === name), `team id ${id} still ${name}`);
}

assert(league.playoffs.filter(g => g.season === 2025 && isScored(g)).length === 5, '2025 still has 5 completed playoff games');
assert(!league.matchups.some(g => g.week > 14), 'regular-season matchups stop at week 14');
assert(league.champions.length === 1 && league.champions[0].champion === 'Tampa Torta Pounders' && league.champions[0].season === 2025, 'Tampa remains the only champion');

const qfPea = league.playoffs.find(g => g.season === 2026 && g.round === 'Quarterfinal' && g.home === "PUTNUM'S PEACOCK'S");
assert(qfPea && qfPea.away === 'Palestinian Cities' && qfPea.homeScore === 133.24 && qfPea.awayScore === 47.06, 'Week 15 QF: PUTNUM 133.24 def. Palestinian Cities 47.06');
const qfTtp = league.playoffs.find(g => g.season === 2026 && g.round === 'Quarterfinal' && g.home === 'Tampa Torta Pounders');
assert(qfTtp && qfTtp.away === 'Southside scratch and sniff' && qfTtp.homeScore === 170.96 && qfTtp.awayScore === 133.24, 'Week 15 QF: Tampa 170.96 def. Southside 133.24');
assert(league.playoffs.filter(g => g.season === 2026 && g.week === 17).every(g => g.homeScore == null && g.awayScore == null), '2026 Week 17 games stay blank');

const seeds = league.postseason.find(p => p.season === 2026).seeds;
const expectedSeeds = [
  [1, 'Portland Predators', 'championship', true],
  [2, 'Jersey City Jigaboos', 'championship', true],
  [3, 'Tampa Torta Pounders', 'championship', false],
  [4, "PUTNUM'S PEACOCK'S", 'championship', false],
  [5, 'Palestinian Cities', 'championship', false],
  [6, 'Southside scratch and sniff', 'championship', false],
  [7, 'Alabama Windchimes', 'toilet', false],
  [8, 'Pennsylvania Penny Pinchers', 'toilet', false],
  [9, 'Baghdad Bombers', 'toilet', true]
];
assert(JSON.stringify(seeds.map(s => [s.seed, s.team, s.bracket, s.bye])) === JSON.stringify(expectedSeeds), '2026 seeds');

const divisions = league.postseason[0].divisionChampions;
assert(divisions.find(d => d.division === 'West').team === 'Portland Predators', 'West champion');
assert(divisions.find(d => d.division === 'East').team === 'Jersey City Jigaboos', 'East champion');

const playoffByes = league.postseason.find(p => p.season === 2026).byes;
assert(playoffByes.find(b => b.team === 'Portland Predators')?.score === 99.08, 'Portland Week 15 bye score is 99.08');
assert(playoffByes.find(b => b.team === 'Jersey City Jigaboos')?.score === 139.8, 'Jersey City Week 15 bye score is 139.8');

const semis = league.playoffs.filter(g => g.season === 2026 && g.round === 'Semifinal');
assert(semis.some(g => g.home === 'Portland Predators' && g.away === "PUTNUM'S PEACOCK'S" && g.homeSeed === 1 && g.awaySeed === 4 && g.homeScore === 117.74 && g.awayScore === 100.90), 'Week 16 SF: Portland 117.74 def. PUTNUM 100.90');
assert(semis.some(g => g.home === 'Jersey City Jigaboos' && g.away === 'Tampa Torta Pounders' && g.homeSeed === 2 && g.awaySeed === 3 && g.homeScore === 94.20 && g.awayScore === 144.14), 'Week 16 SF: Tampa 144.14 def. Jersey City 94.20');

const fifth = league.playoffs.find(g => g.season === 2026 && g.round === '5th Place');
assert(fifth && fifth.week === 16 && fifth.home === 'Palestinian Cities' && fifth.away === 'Southside scratch and sniff' && fifth.homeSeed === 5 && fifth.awaySeed === 6, 'Week 16 5th place is Palestinian Cities vs Southside');
assert(fifth.homeScore === 69.44 && fifth.awayScore === 105.44, 'Week 16 5th place: Southside 105.44 def. Palestinian Cities 69.44');

const championship = league.playoffs.find(g => g.season === 2026 && g.round === 'Championship');
assert(championship && championship.week === 17 && championship.home === 'Portland Predators' && championship.away === 'Tampa Torta Pounders' && championship.homeSeed === 1 && championship.awaySeed === 3, 'Week 17 championship is Portland vs Tampa');
assert(championship.homeScore == null && championship.awayScore == null, 'championship scores stay blank');

const consolation = league.playoffs.filter(g => g.season === 2026 && g.round === "Winner's Consolation");
assert(consolation.some(g => g.week === 17 && g.home === 'Jersey City Jigaboos' && g.away === "PUTNUM'S PEACOCK'S" && g.homeScore == null && g.awayScore == null), 'Week 17 consolation is Jersey City vs PUTNUM');
assert(consolation.some(g => g.week === 17 && g.home === 'Palestinian Cities' && g.away === 'Southside scratch and sniff' && g.homeScore == null && g.awayScore == null), 'Week 17 consolation is Palestinian Cities vs Southside');

const week15 = league.toiletBowl.filter(g => g.season === 2026 && g.week === 15 && !g.bye)[0];
assert(week15.home === 'Alabama Windchimes' && week15.away === 'Pennsylvania Penny Pinchers' && week15.homeScore === 98.28 && week15.awayScore === 98.78, 'Toilet Bowl week 15: Pennsylvania 98.78 def. Alabama 98.28');
const bagBye = league.toiletBowl.find(g => g.bye && g.week === 15);
assert(bagBye && bagBye.home === 'Baghdad Bombers' && bagBye.away == null && bagBye.homeScore === 91.28, 'Baghdad Week 15 bye score is 91.28');
const alaBye = league.toiletBowl.find(g => g.bye && g.week === 16);
assert(alaBye && alaBye.home === 'Alabama Windchimes' && alaBye.away == null && alaBye.homeScore === 88.50, 'Alabama Week 16 bye score is 88.50');
assert(!league.toiletBowl.some(g => g.weeks || g.homeScoresByWeek || g.awayScoresByWeek), 'Toilet Bowl has no weekly-split or total fields');
const toiletFinal = league.toiletBowl.find(g => g.round === 'Championship' && !g.bye);
assert(toiletFinal && toiletFinal.season === 2026 && toiletFinal.week === 16 && toiletFinal.home === 'Pennsylvania Penny Pinchers' && toiletFinal.homeSeed === 8 && toiletFinal.away === 'Baghdad Bombers' && toiletFinal.awaySeed === 9, 'Week 16 championship is Pennsylvania vs Baghdad');
assert(toiletFinal.homeScore === 91.88 && toiletFinal.awayScore === 95.22, 'Toilet Bowl Championship: Baghdad 95.22 def. Pennsylvania 91.88');
const toiletWinner = league.postseason.find(p => p.season === 2026).toiletBowlWinner;
assert(toiletWinner && toiletWinner.team === 'Baghdad Bombers' && toiletWinner.runnerUp === 'Pennsylvania Penny Pinchers' && toiletWinner.prize === 'No. 1 overall pick', 'Baghdad is the 2026 Toilet Bowl winner');
const week17Toilet = league.toiletBowl.find(g => g.week === 17 && !g.bye);
assert(week17Toilet && week17Toilet.home === 'Alabama Windchimes' && week17Toilet.away === 'Baghdad Bombers' && week17Toilet.homeScore == null && week17Toilet.awayScore == null, 'Week 17 consolation is Alabama vs Baghdad with blank scores');
const pennBye = league.toiletBowl.find(g => g.bye && g.week === 17);
assert(pennBye && pennBye.home === 'Pennsylvania Penny Pinchers' && pennBye.away == null && pennBye.homeScore == null, 'Pennsylvania has the Week 17 bye');

const page = readFileSync(new URL('../app/page.jsx', import.meta.url), 'utf8');
assert(page.includes("x.name!=='Michigan Mooncrickets'"), 'All-time standings still hide Michigan');
assert(!page.includes('.slice(0,3)'), 'recent results are not capped at 3');
const statsSrc = readFileSync(new URL('../lib/managerStats.js', import.meta.url), 'utf8');
assert(statsSrc.includes('isChampionshipPathGame(g)'), 'playoff records stay on championship-path games');

const transformed = statsSrc.replace(
  "import league from '../data/league.json';",
  `const league = ${JSON.stringify(league)};`
);
const dir = mkdtempSync(join(tmpdir(), 'nfl-'));
const file = join(dir, 'managerStats.mjs');
writeFileSync(file, transformed);
const mod = await import(pathToFileURL(file).href);

const tampa = mod.summary(mod.teams.find(t => t.id === 'ttp'));
assert(tampa.playoffGames.length === 5 && tampa.playoffW === 5 && tampa.playoffL === 0, 'Tampa playoff record is three 2025 wins plus the 2026 quarterfinal and semifinal');
const pea = mod.summary(mod.teams.find(t => t.id === 'pea'), 2026);
assert(pea.playoffGames.length === 2 && pea.playoffW === 1 && pea.playoffL === 1 && pea.w === 7 && pea.l === 6 && round2(pea.pf) === 1440.28, 'PUTNUM 2026 playoff games do not change the regular-season record');
const pal = mod.summary(mod.teams.find(t => t.id === 'pal'), 2026);
assert(pal.playoffGames.length === 1 && pal.playoffW === 0 && pal.playoffL === 1 && pal.w === 6 && pal.l === 7 && round2(pal.pf) === 1490.14, 'Palestinian Cities 2026 playoff loss stays out of the regular season');
const sss = mod.summary(mod.teams.find(t => t.id === 'sss'), 2026);
assert(sss.playoffGames.length === 1 && sss.playoffW === 0 && sss.playoffL === 1 && sss.w === 5 && sss.l === 7, 'Southside 2026 playoff loss stays out of the regular season');
const portland = mod.summary(mod.teams.find(t => t.id === 'por'), 2026);
assert(portland.w === 10 && portland.l === 2 && round2(portland.pf) === 1789.32 && portland.scored === 12, 'Portland summary excludes byes and blank playoff games');
assert(portland.playoffGames.length === 1 && portland.playoffW === 1 && portland.playoffL === 0, 'Portland Week 16 semifinal counts as a playoff win and the Week 15 bye does not');
assert(portland.byes.length === 2, 'Portland regular-season bye weeks are still stored');
const jcj = mod.summary(mod.teams.find(t => t.id === 'jcj'), 2026);
assert(jcj.playoffGames.length === 1 && jcj.playoffW === 0 && jcj.playoffL === 1 && jcj.w === 9 && jcj.l === 4 && round2(jcj.pf) === 1704.58, 'Jersey City Week 16 semifinal loss stays out of the regular season');
const baghdad = mod.summary(mod.teams.find(t => t.id === 'bag'), 2026);
assert(baghdad.playoffGames.length === 0 && baghdad.playoffW === 0 && baghdad.w === 0 && baghdad.l === 12 && round2(baghdad.pf) === 1046.76, 'Baghdad 2026 is 0-12 and the Toilet Bowl is not a playoff win');
const penn = mod.summary(mod.teams.find(t => t.id === 'pen'), 2026);
assert(penn.playoffGames.length === 0 && penn.w === 4 && penn.l === 8 && round2(penn.pf) === 1321.54, 'Pennsylvania Toilet Bowl games are not playoff games and do not change PF');
const alabama = mod.summary(mod.teams.find(t => t.id === 'ala'), 2026);
assert(alabama.playoffGames.length === 0 && alabama.w === 5 && alabama.l === 8 && round2(alabama.pf) === 1447.98, 'Alabama Toilet Bowl loss is not a playoff loss and does not change PF');
const leaders = mod.mostRegularSeasonWins();
assert(leaders.wins === 20 && leaders.names.length === 1 && leaders.names[0] === 'Tampa Torta Pounders', `most wins is Tampa with 20 (got ${leaders.wins}: ${leaders.names.join(', ')})`);
const tied = mod.seriesRecord([
  {home: 'A', away: 'B', homeScore: 10, awayScore: 10},
  {home: 'B', away: 'A', homeScore: 5, awayScore: 7},
  {home: 'A', away: 'B', homeScore: 3, awayScore: 9}
], 'A', 'B');
assert(tied.winsA === 1 && tied.winsB === 1 && tied.ties === 1, 'a tie is not awarded to the other franchise');
assert(JSON.stringify(mod.seasons) === JSON.stringify([2025, 2026]), 'seasons come from the data');
assert(mod.latestRegularWeek() === 14, 'latest completed week is 14');

const lows = mod.lowlights();
assert(lows.lowestOverall.team === 'Palestinian Cities' && lows.lowestOverall.score === 47.06 && lows.lowestOverall.week === 15 && lows.lowestOverall.kind === 'playoff', 'lowest overall score is Palestinian Cities 47.06 in the 2026 playoffs');
assert(lows.lowestRegular.team === 'Baghdad Bombers' && lows.lowestRegular.score === 56.8 && lows.lowestRegular.week === 12 && lows.lowestRegular.season === 2026, 'lowest regular-season score is Baghdad 56.80 in 2026 Week 12');
assert(lows.lowestPostseason.score === 47.06 && lows.lowestPostseason.opponent === "PUTNUM'S PEACOCK'S", 'lowest postseason score is the Week 15 playoff game');
assert(lows.seasonStreak.team === 'Baghdad Bombers' && lows.seasonStreak.length === 12 && lows.seasonStreak.startSeason === 2026, 'longest single-season losing streak is Baghdad 12 in 2026');
assert(lows.allTimeStreak.team === 'Baghdad Bombers' && lows.allTimeStreak.length === 13 && lows.allTimeStreak.crossSeason === true, 'longest all-time losing streak is Baghdad 13 across 2025-2026');
assert(lows.worstRecord.team === 'Baghdad Bombers' && lows.worstRecord.season === 2026 && lows.worstRecord.w === 0 && lows.worstRecord.l === 12, 'worst single-season record is Baghdad 0-12 in 2026');
assert(round2(lows.biggestRegularLoss.against - lows.biggestRegularLoss.score) === 125.7 && lows.biggestRegularLoss.team === 'Baghdad Bombers' && lows.biggestRegularLoss.opponent === 'Tampa Torta Pounders', 'biggest regular-season loss is Baghdad by 125.70 to Tampa');
assert(round2(lows.biggestPostseasonLoss.against - lows.biggestPostseasonLoss.score) === 86.18 && lows.biggestPostseasonLoss.team === 'Palestinian Cities', 'biggest postseason loss is Palestinian Cities by 86.18');
assert(round2(lows.lowestPf.pf) === 1046.76 && lows.lowestPf.team === 'Baghdad Bombers' && lows.lowestPf.season === 2026, 'lowest regular-season PF is Baghdad 1046.76 in 2026');
assert(round2(lows.lowestPpg.ppg) === 87.23 && lows.lowestPpg.team === 'Baghdad Bombers', 'lowest season PPG is Baghdad 87.23 in 2026');
assert(lows.lowestBye.team === "PUTNUM'S PEACOCK'S" && lows.lowestBye.score === 49.3, 'lowest bye score stays labeled as a bye');
assert(lows.lowestRegular.score !== lows.lowestBye.score, 'regular-season lowest score excludes bye weeks');

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}
console.log('\nAll standings and postseason checks passed.');
