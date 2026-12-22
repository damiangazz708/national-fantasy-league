
'use client';
import {useMemo, useState} from 'react';
import {teams, summary, percentage, fmt} from '../../lib/managerStats';

const initials = name => name ? name.split(' ').map(x=>x.charAt(0)).slice(0,2).join('').toUpperCase() : '?';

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

const wallOfShame = {
  'Lorenzo Espinal': {
    years: '2025',
    departed: '2026',
    distinction: '2025 Championship Runner-Up',
    description: "Made it to the championship. Couldn't make it to Season 2.",
  },
};

export default function ManagerDirectory() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');

  const items = useMemo(() => teams.filter(t =>
    !wallOfShame[t.manager] &&
    (filter === 'All' ||
      (filter === 'Active'
        ? t.status === 'Active'
        : t.status !== 'Active')) &&
    `${t.name} ${t.manager || ''}`.toLowerCase().includes(query.toLowerCase())
  ).sort((a,b) => {
    const sa = summary(a), sb = summary(b);
    return sb.w - sa.w || sb.pf - sa.pf;
  }), [query, filter]);

  const deserters = teams.filter(t => wallOfShame[t.manager]);

  return (
    <div className="manager-directory">

      <div className="manager-intro">
        <div>
          <h2>Meet the managers</h2>
          <p>
            {teams.length} franchises have been part of the NFL since the
            inaugural 2025 season. Tap a profile to explore its full history.
          </p>
        </div>
        <span className="manager-count">
          {teams.length} historical franchises
        </span>
      </div>

      <div className="manager-toolbar">
        <input
          aria-label="Search managers or teams"
          placeholder="Search manager or franchise..."
          value={query}
          onChange={e => setQuery(e.target.value)}
        />

        <div className="manager-filter" aria-label="Status filter">
          {['All','Active','Inactive'].map(x => (
            <button
              type="button"
              key={x}
              className={filter === x ? 'selected' : ''}
              onClick={() => setFilter(x)}
            >
              {x}
            </button>
          ))}
        </div>
      </div>

      <div className="manager-cards">
        {items.map(t => {
          const s = summary(t);

          return (
            <a
              key={t.id}
              className="manager-profile-card"
              href={`/managers/${t.id}`}
            >
              <div className="manager-profile-card-top">
                <div className="manager-placeholder">
                  {headshots[t.manager] ? (
                    <img
                      src={headshots[t.manager]}
                      alt={`${t.manager} headshot`}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        objectPosition: 'center 25%',
                        borderRadius: '50%'
                      }}
                    />
                  ) : (
                    initials(t.manager)
                  )}
                </div>

                <div className="manager-identity">
                  <h3>{t.manager || 'Manager to be confirmed'}</h3>
                  <p>{t.name}</p>
                  {s.titles > 0 ? (
                    <span className="champ-trophy" title={`${s.titles} championship${s.titles === 1 ? '' : 's'}`}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M7 4h10v2.2c0 2.7-1.7 5-4.1 5.8V15h2.2c.6 0 1 .4 1 1v1H7.9v-1c0-.6.4-1 1-1H11v-3c-2.4-.8-4.1-3.1-4.1-5.8V4zm-2.2.8H3.5c0 2.4 1.3 4.4 3.2 5.3C6.2 9.4 6 8.5 6 7.6V4.8zM20.5 4.8H19v2.8c0 .9-.2 1.8-.7 2.5 1.9-.9 3.2-2.9 3.2-5.3zM8 19h8v1.6H8V19z"/>
                      </svg>
                      {s.titles > 1 ? <span>×{s.titles}</span> : null}
                    </span>
                  ) : null}
                </div>
              </div>

              <span className={`manager-status ${t.status === 'Active' ? 'status-active' : ''}`}>
                {t.status}
              </span>

              <div className="manager-card-stats">
                <div>
                  <b>{s.w}–{s.l}</b>
                  <span>CAREER RECORD</span>
                </div>
                <div>
                  <b>{percentage(s.w,s.l,s.t)}</b>
                  <span>WIN %</span>
                </div>
                <div>
                  <b>{s.titles}</b>
                  <span>TITLES</span>
                </div>
              </div>

              <span className="manager-profile-link">
                View full profile <span aria-hidden="true">→</span>
              </span>
            </a>
          );
        })}
      </div>

      {!items.length && (
        <p className="manager-empty">No managers match your search.</p>
      )}

      {/* WALL OF SHAME */}

      {deserters.length > 0 && (
        <section className="wall-of-shame">

          <div className="shame-header">
            <div className="shame-eyebrow">
              NATIONAL FANTASY LEAGUE · HALL OF INFAMY
            </div>
            <h2>WALL OF SHAME</h2>
            <p>Forever remembered. Never forgiven.</p>
          </div>

          <div className="shame-grid">
            {deserters.map(t => {
              const s = summary(t);
              const shame = wallOfShame[t.manager];

              return (
                <a
                  key={t.id}
                  href={`/managers/${t.id}`}
                  className="shame-card"
                >
                  <div className="shame-photo">
                    {headshots[t.manager] ? (
                      <img
                        src={headshots[t.manager]}
                        alt={`${t.manager} fictional prison portrait`}
                      />
                    ) : (
                      <div className="shame-initials">
                        {initials(t.manager)}
                      </div>
                    )}

                    <div className="shame-stamp">
                      DESERTER
                    </div>
                  </div>

                  <div className="shame-details">
                    <span className="shame-badge">
                      LEAGUE DESERTER
                    </span>

                    <h3>{t.manager}</h3>
                    <p className="shame-team">{t.name}</p>

                    <div className="shame-tenure">
                      ACTIVE: {shame.years} · DEPARTED: {shame.departed}
                    </div>

                    <div className="shame-distinction">
                      {shame.distinction}
                    </div>

                    <p className="shame-description">
                      "{shame.description}"
                    </p>

                    <div className="shame-stats">
                      <div>
                        <b>{s.w}–{s.l}</b>
                        <span>CAREER RECORD</span>
                      </div>
                      <div>
                        <b>{percentage(s.w,s.l,s.t)}</b>
                        <span>WIN %</span>
                      </div>
                      <div>
                        <b>{s.titles}</b>
                        <span>TITLES</span>
                      </div>
                    </div>

                    <span className="shame-link">
                      View historical profile →
                    </span>
                  </div>
                </a>
              );
            })}
          </div>

          <div className="shame-footer">
            ONCE A MEMBER. FOREVER A TRAITOR.
          </div>

          <p className="shame-disclaimer">
            A satirical tribute to former fantasy league members.
          </p>
        </section>
      )}

      <style jsx>{`
        .wall-of-shame {
          margin-top: 48px;
          padding: 30px;
          border-radius: 14px;
          background: #141414;
          border: 1px solid #542525;
          color: #f5f5f5;
        }

        .shame-header {
          text-align: center;
          padding: 12px 0 28px;
        }

        .shame-eyebrow {
          color: #b87b7b;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .shame-header h2 {
          color: #ef4444;
          font-size: clamp(28px, 5vw, 42px);
          font-weight: 900;
          letter-spacing: 3px;
          margin: 12px 0 8px;
        }

        .shame-header p {
          color: #a3a3a3;
          font-size: 14px;
          font-style: italic;
          margin: 0;
        }

        .shame-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 400px), 1fr));
          gap: 20px;
        }

        .shame-card {
          display: flex;
          overflow: hidden;
          background: #202020;
          border: 1px solid #484040;
          border-radius: 10px;
          color: #f5f5f5;
          text-decoration: none;
          transition: border-color 0.2s, transform 0.2s;
        }

        .shame-card:hover {
          border-color: #ef4444;
          transform: translateY(-3px);
        }

        .shame-photo {
          position: relative;
          width: 38%;
          min-width: 140px;
          background: #111;
          overflow: hidden;
        }

        .shame-photo img {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          object-position: center;
          filter: grayscale(100%);
        }

        .shame-initials {
          display: grid;
          place-items: center;
          height: 100%;
          min-height: 200px;
          font-size: 48px;
          font-weight: 800;
          color: #777;
        }

        .shame-stamp {
          position: absolute;
          bottom: 20px;
          left: 50%;
          transform: translateX(-50%) rotate(-8deg);
          color: #ef4444;
          border: 3px solid #ef4444;
          background: rgba(0,0,0,0.65);
          padding: 5px 10px;
          font-weight: 900;
          font-size: 16px;
          letter-spacing: 2px;
        }

        .shame-details {
          flex: 1;
          min-width: 0;
          padding: 24px;
        }

        .shame-badge {
          display: inline-block;
          color: #f87171;
          background: #431c1c;
          border: 1px solid #7f2929;
          border-radius: 4px;
          padding: 5px 9px;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .shame-details h3 {
          color: #ffffff;
          font-size: 24px;
          margin: 12px 0 4px;
        }

        .shame-team {
          color: #c4c4c4;
          font-size: 14px;
          margin: 0 0 14px;
        }

        .shame-tenure {
          font-size: 10px;
          color: #a3a3a3;
          font-weight: 700;
          letter-spacing: 0.5px;
        }

        .shame-distinction {
          margin-top: 8px;
          color: #d4b47c;
          font-size: 12px;
        }

        .shame-description {
          font-size: 14px;
          color: #bdbdbd;
          font-style: italic;
          line-height: 1.5;
          margin: 16px 0;
        }

        .shame-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
          border-top: 1px solid #3d3d3d;
          padding-top: 16px;
          margin-bottom: 18px;
        }

        .shame-stats div {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .shame-stats b {
          color: #fff;
          font-size: 19px;
        }

        .shame-stats span {
          color: #999;
          font-size: 9px;
          font-weight: 700;
        }

        .shame-link {
          color: #f87171;
          font-size: 12px;
          font-weight: 700;
        }

        .shame-footer {
          text-align: center;
          border-top: 1px solid #3d2929;
          margin-top: 28px;
          padding-top: 22px;
          color: #b94a4a;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .shame-disclaimer {
          color: #888;
          font-size: 10px;
          text-align: center;
          margin: 10px 0 0;
        }

        @media (max-width: 600px) {
          .wall-of-shame {
            padding: 18px;
            margin-top: 30px;
          }

          .shame-card {
            flex-direction: column;
          }

          .shame-photo {
            width: 100%;
            height: auto;
            aspect-ratio: 1 / 1;
          }

          .shame-details {
            padding: 20px;
          }

          .shame-header h2 {
            letter-spacing: 1px;
          }
        }
      `}</style>

    </div>
  );
}
