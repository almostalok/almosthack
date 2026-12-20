import React, { useState } from 'react';
import {
  ArrowUpRight,
  Box,
  Code2,
  Leaf,
  HeartPulse,
  Orbit,
  Cpu,
  CircleDot,
  UsersRound,
  ChevronRight,
} from 'lucide-react';

const spectrum = ['#b69eff', '#ffc344', '#24ceab', '#4295ff', '#d8ed6a'];
const icons = [Cpu, Code2, Leaf, HeartPulse, Orbit, Box];
type Track = { name: string; entries: number; detail: string; value: string };
type Group = { label: string; count: number };
type Props = {
  stats: Group[];
  tracks: Track[];
  charts: { name: string; items: Group[]; total: number }[];
  onVisit: (label: string) => void;
  rows: Group[];
};
function Bars({ chart, alt }: { chart: Props['charts'][number]; alt: boolean }) {
  const max = Math.max(1, ...chart.items.map((g) => g.count));
  const [current, select] = useState<number | null>(null);
  const active = current === null ? null : chart.items[current];
  return (
    <div className="st-chart st-ticket">
      <span>{chart.name}</span>
      <div className="st-count">
        {active ? active.count : chart.total} <small>{active?.label ?? 'Total'}</small>
      </div>
      <div className="st-bars" onPointerLeave={() => select(null)}>
        {chart.items.length ? (
          chart.items.map((g, i) => (
            <span
              key={i}
              tabIndex={0}
              role="img"
              aria-label={g.label + ' · ' + g.count}
              onFocus={() => select(i)}
              onBlur={() => select(null)}
              onPointerEnter={() => select(i)}
            >
              <i
                style={{
                  height: (100 * g.count) / max + '%',
                  background: [alt ? '#d8ec65' : '#b29eff', alt ? '#ffb741' : '#60d3f4'][
                    i % 4 === 2 ? 1 : 0
                  ],
                }}
              />
            </span>
          ))
        ) : (
          <small>No activity yet</small>
        )}
      </div>
    </div>
  );
}
export function Overview({ stats, tracks, charts, onVisit, rows }: Props) {
  const [selected, choose] = useState(1);
  const tickets = React.useRef<HTMLDivElement>(null);
  const index = tracks.length > selected ? selected : 0;
  const track = tracks[index];
  const total = tracks.reduce((n, t) => n + t.entries, 0);
  // Allocate whole percentage points to the largest remainders, keeping the legend at 100%.
  const shares = tracks.map((t) => (total ? (t.entries * 100) / total : 0));
  const percents = shares.map(Math.floor);
  if (total) {
    const remaining = 100 - percents.reduce((a, b) => a + b, 0);
    shares
      .map((value, i) => ({ i, fraction: value - percents[i] }))
      .sort((a, b) => b.fraction - a.fraction)
      .slice(0, remaining)
      .forEach(({ i }) => {
        percents[i]++;
      });
  }
  return (
    <div className="st-overview">
      <div className="st-stats">
        {stats.map((s) => (
          <button key={s.label} onClick={() => onVisit(s.label)}>
            <span>
              {s.label} <ArrowUpRight />
            </span>
            <b>{s.count.toLocaleString('en-US')}</b>
          </button>
        ))}
      </div>
      {tracks.length > 0 && (
        <div className="st-distribution">
          <div className="st-ribbon" aria-label="Submissions by track">
            {tracks.map((t, i) => (
              <i
                key={i}
                style={{
                  flex: total ? t.entries : 1,
                  background: spectrum[i % 5],
                  color: spectrum[i % 5],
                  opacity: total ? 1 : 0.25,
                }}
              />
            ))}
          </div>
          <div className="st-key">
            {tracks.map((t, i) => (
              <button
                key={i}
                aria-pressed={index === i}
                onClick={() => {
                  choose(i);
                  if (window.innerWidth < 720) {
                    tickets.current?.children[i]?.scrollIntoView({
                      block: 'nearest',
                      inline: 'center',
                    });
                  }
                }}
              >
                <span>
                  <i style={{ background: spectrum[i % 5] }} />
                  {t.name}
                </span>
                <b>{percents[i]}%</b>
              </button>
            ))}
          </div>
        </div>
      )}
      <section className="st-slab">
        <div className="st-line">
          <h2>Tracks</h2>
          <button className="st-jump" onClick={() => onVisit('Tracks')}>
            View tracks <ArrowUpRight />
          </button>
        </div>
        {track ? (
          <div ref={tickets} className="st-tickets">
            {tracks.map((t, i) => {
              const Icon = icons[i % icons.length];
              return (
                <button
                  key={i}
                  onClick={() => {
                    choose(i);
                  }}
                  className="st-ticket"
                  aria-pressed={i === index}
                >
                  <b>
                    {t.entries} <span>submitted</span>
                  </b>
                  <span className="st-detail">
                    {t.detail}
                    <strong>{t.value}</strong>
                  </span>
                  <span className="st-title">
                    <Icon />
                    {t.name}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <button className="st-jump" onClick={() => onVisit('Tracks')}>
            Set up your first track <ChevronRight />
          </button>
        )}
      </section>
      <section className="st-slab st-bottom">
        <div className="st-summary">
          <div className="st-line">
            <h2>Summary</h2>
            <button className="st-jump" onClick={() => onVisit('Analytics')}>
              Analytics <ArrowUpRight />
            </button>
          </div>
          {track && (
            <div className="st-focus">
              <CircleDot />
              {track.name}
              <b>{track.entries} submitted</b>
            </div>
          )}
          {rows.map((row, i) => (
            <button className="st-focus" key={i} onClick={() => onVisit(row.label)}>
              <UsersRound />
              {row.label}
              <b>{row.count}</b>
              <ChevronRight />
            </button>
          ))}
        </div>
        {charts.map((c, i) => (
          <Bars key={c.name} chart={c} alt={!!i} />
        ))}
      </section>
    </div>
  );
}
