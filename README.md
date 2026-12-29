# National Fantasy League — Website Starter

A data-driven Next.js public-readonly fantasy football league archive.

## Start locally

1. Install Node.js 20+.
2. Open a terminal inside this folder.
3. Run `npm install`.
4. Run `npm run dev`.
5. Visit http://localhost:3000.

## What is working

- ESPN-inspired white desktop/mobile layout and horizontal navigation.
- Eight functional page sections.
- Historical matchups: 70 in 2025 and a full 56-game 2026 regular season. Weeks 15–17 also list playoff, consolation, and Toilet Bowl games.
- Automatic regular-season standings. Official points count head-to-head games only. Bye weeks are stored and shown, and left out of wins, losses, points for, and points per game.
- Head-to-head comparisons, high-score records, historical team directory.
- Standings are grouped by division when a season has East and West assignments.
- Records page shows the top 5 regular-season weekly scores, three all-time lowlights, and the lowest 5 regular-season weekly scores.
- Teams page marks championship winners with a trophy badge.
- Champions page is a Wall of Fame with one entry per title season.
- 2026 championship bracket, 5th-place consolation, Winner's Consolation, and Toilet Bowl. Unplayed games keep blank scores. Week 16 results are final. Week 17 championship and consolation matchups are set. Baghdad Bombers won the 2026 Toilet Bowl and the No. 1 overall pick. No 2026 league champion is recorded yet.
- All data in `data/league.json`.

## Data conventions

Matchups, byes, and postseason results are separate. Bye-week scores are kept for history but do not count as wins, losses, or official points. Playoff and Toilet Bowl games do not count toward regular-season standings. Toilet Bowl games and the 5th-place consolation game do not count as playoff wins. Blank scores (`null`) stay out of every stat until both totals are filled in. Inactive franchises remain in league history. The 2026 newcomer manager name is pending confirmation.

To record a postseason score, edit `data/league.json`. Championship games are in `playoffs`. The Week 16 5th-place game and Week 17 Winner's Consolation games are also in `playoffs`. Toilet Bowl games, including the Week 17 consolation matchup, are in `toiletBowl`. Every game uses `homeScore` and `awayScore`. Leave both null until the game is played. Playoff bye scores live on `postseason.byes` and on Toilet Bowl bye rows. The Toilet Bowl winner is stored on `postseason.toiletBowlWinner`.

## Deployment

The site is **not deployed yet**. It can be deployed later to Vercel through a Git repository after user approval. Public pages have no login; changes require source/deployment access. The website currently reads static JSON, not ESPN live updates.

## Accuracy note

Data is imported from the previous archive based on ESPN screenshots. Before publishing, verify all historical results and member names against ESPN. Future automated imports or a secured admin interface can be added separately.
