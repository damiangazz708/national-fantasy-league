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
assert(league.playoffs.filter(g => g.season === 2026).every(g => g.homeScore == null && g.awayScore == null), '2026 playoff scores are blank');
assert(league.toiletBowl.every(g => g.homeScore == null && g.awayScore == null), 'Toilet Bowl scores are blank');
assert(!league.matchups.some(g => g.week > 14), 'regular-season matchups stop at week 14');
assert(league.champions.length === 1 && league.champions[0].champion === 'Tampa Torta Pounders' && league.champions[0].season === 2025, 'Tampa remains the only champion');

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

const semis = league.playoffs.filter(g => g.season === 2026 && g.round === 'Semifinal').map(g => g.matchupLabel);
assert(semis.includes('Winner of #4/#5 vs #1 Portland') && semis.includes('Winner of #3/#6 vs #2 Jersey City'), 'semifinal labels');

const week15 = league.toiletBowl.filter(g => g.season === 2026 && g.week === 15 && !g.bye)[0];
assert(new Set([week15.home, week15.away]).size === 2 && [week15.home, week15.away].includes('Alabama Windchimes') && [week15.home, week15.away].includes('Pennsylvania Penny Pinchers'), 'Toilet Bowl week 15 is Alabama vs Pennsylvania');
const bagBye = league.toiletBowl.find(g => g.bye);
assert(bagBye && bagBye.home === 'Baghdad Bombers' && bagBye.away == null && bagBye.week === 15, 'Baghdad has the week 15 bye');
assert(!league.toiletBowl.some(g => g.round === 'Round 2' || g.round === 'Round 3'), 'Toilet Bowl is not split into separate week 16 and 17 rounds');
const toiletFinal = league.toiletBowl.find(g => g.round === 'Championship');
assert(toiletFinal && JSON.stringify(toiletFinal.weeks) === JSON.stringify([16, 17]), 'Toilet Bowl Championship covers weeks 16 and 17');
assert(toiletFinal.home == null && toiletFinal.away === 'Baghdad Bombers', 'Championship is the Week 15 winner vs Baghdad');
assert(toiletFinal.homeScore == null && toiletFinal.awayScore == null, 'Championship total is blank');
assert(toiletFinal.homeScoresByWeek['16'] == null && toiletFinal.homeScoresByWeek['17'] == null && toiletFinal.awayScoresByWeek['16'] == null && toiletFinal.awayScoresByWeek['17'] == null, 'each championship week is blank');

const page = readFileSync(new URL('../app/page.jsx', import.meta.url), 'utf8');
assert(page.includes("x.name!=='Michigan Mooncrickets'"), 'All-time standings still hide Michigan');
assert(!page.includes('.slice(0,3)'), 'recent results are not capped at 3');
const statsSrc = readFileSync(new URL('../lib/managerStats.js', import.meta.url), 'utf8');
assert(!statsSrc.includes('toiletBowl'), 'stats module does not read the Toilet Bowl');

const transformed = statsSrc.replace(
  "import league from '../data/league.json';",
  `const league = ${JSON.stringify(league)};`
);
const dir = mkdtempSync(join(tmpdir(), 'nfl-'));
const file = join(dir, 'managerStats.mjs');
writeFileSync(file, transformed);
const mod = await import(pathToFileURL(file).href);

const tampa = mod.summary(mod.teams.find(t => t.id === 'ttp'));
assert(tampa.playoffGames.length === 3 && tampa.playoffW === 3 && tampa.playoffL === 0, 'Tampa playoff record is the three 2025 wins');
const portland = mod.summary(mod.teams.find(t => t.id === 'por'), 2026);
assert(portland.w === 10 && portland.l === 2 && round2(portland.pf) === 1789.32 && portland.scored === 12, 'Portland summary excludes byes and blank playoff games');
assert(portland.byes.length === 2, 'Portland bye weeks are still stored');
const baghdad = mod.summary(mod.teams.find(t => t.id === 'bag'), 2026);
assert(baghdad.playoffGames.length === 0 && baghdad.playoffW === 0 && baghdad.w === 0 && baghdad.l === 12 && round2(baghdad.pf) === 1046.76, 'Baghdad 2026 is 0-12 and the Toilet Bowl is not a playoff win');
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

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}
console.log('\nAll standings and postseason checks passed.');
