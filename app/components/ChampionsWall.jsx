'use client';
import {fmt} from '../../lib/managerStats';
import {wallOfFame} from '../../lib/champions';

const headshots = {
  'Dontae Salvatore': '/Managers/Dontae.png',
  'Jaeson Puleo': '/Managers/Jaeson.png',
  'Holden Axelrod': '/Managers/Holden.png',
  'Ayman Mohammed': '/Managers/Ayman.png',
  'Jake Romano': '/Managers/Jake.png',
  'Anthony Peschell': '/Managers/Anthony.png',
  'Damian Gazzaneo': '/Managers/Damian.png',
  'Dylan Supan': '/Managers/Dylan.png',
  'Isaiah Wyatt': '/Managers/Isaiah.png',
  'Lorenzo Espinal': '/Managers/Lorenzo.png',
};

const initials = name => name ? name.split(' ').map(part => part.charAt(0)).slice(0, 2).join('').toUpperCase() : '?';

export default function ChampionsWall() {
  const entries = wallOfFame();
  if (!entries.length) return <p>No champions are on file yet.</p>;

  return (
    <section className="wall-of-fame">
      {entries.map(entry => (
        <article className="fame-card" key={entry.season}>
          <div className="fame-year">{entry.season}</div>
          <div className="fame-body">
            <div className="fame-portrait">
              {headshots[entry.manager] ? (
                <img src={headshots[entry.manager]} alt={`${entry.manager} headshot`}/>
              ) : (
                <span>{initials(entry.manager)}</span>
              )}
            </div>
            <div className="fame-copy">
              <div className="eyebrow">{entry.season} CHAMPION</div>
              <h2>{entry.champion}</h2>
              <p className="fame-manager">{entry.manager}</p>
              <div className="fame-meta">
                <span>{entry.w}–{entry.l} regular season</span>
                {entry.championScore != null && entry.runnerUpScore != null ? (
                  <span>Title game {fmt(entry.championScore)}–{fmt(entry.runnerUpScore)}</span>
                ) : null}
              </div>
              <p className="fame-writeup">{entry.writeup}</p>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
