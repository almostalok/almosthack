import React from 'react';

export type Task = {
  label: string;
  title: string;
  detail: string;
  cta: string;
  act: () => void;
  variant?: number;
};
export function Focus({ label, title, detail, cta, act }: Task) {
  return (
    <section className="brief">
      <div>
        <span className="eyebrow">{label}</span>
        <h2>{title}</h2>
        <p>{detail}</p>
      </div>
      <button type="button" onClick={act}>
        {cta}
        <span aria-hidden="true">→</span>
      </button>
    </section>
  );
}
type LinkItem = { name: string; info: string; act: () => void; done?: boolean; tag?: string };
export function WorkList({
  title,
  items,
  more,
  empty,
}: {
  title: string;
  items: LinkItem[];
  more?: { title: string; act: () => void };
  empty?: string;
}) {
  return (
    <section className="ledger">
      <div>
        <h3>{title}</h3>
        {more && (
          <button onClick={more.act}>
            {more.title} <span aria-hidden="true">↗</span>
          </button>
        )}
      </div>
      {items.length ? (
        items.map((item, i) => (
          <button
            key={i}
            className={item.tag ? 'withTag' : ''}
            aria-label={item.name}
            onClick={item.act}
          >
            <span aria-hidden="true">{item.done ? '✓' : String(i + 1).padStart(2, '0')}</span>
            <b>{item.name}</b>
            <span>{item.info}</span>
            {item.tag && <span data-state={item.tag}>{item.tag}</span>}
            <span aria-hidden="true">→</span>
          </button>
        ))
      ) : (
        <p>{empty || 'Nothing waiting for review.'}</p>
      )}
    </section>
  );
}
type DeskProps = {
  task: Task;
  dates: string[];
  current: number;
  go: (to: string) => void;
  children: React.ReactNode;
  totals: number[];
};
export function EventDesk({ task, dates, current, go, children, totals }: DeskProps) {
  const labels = ['Setup', 'Registration', 'Submissions', 'Judging', 'Results'];
  const destinations = ['Configuration', 'Registrations', 'Submissions', 'Judging', 'Results'];
  return (
    <div className="eventDesk">
      <nav className="stages" aria-label="Event timeline">
        {labels.map((label, i) => (
          <button
            key={label}
            aria-current={i === current ? 'step' : undefined}
            onClick={() => go(destinations[i])}
          >
            <span>0{i + 1}</span>
            {label}
          </button>
        ))}
      </nav>
      <div className="eventWork">
        <Focus {...task} />
        {children}
      </div>
      <section className="eventNotes">
        <h3>Event dates</h3>
        <dl>
          {['Starts', 'Ends'].map((name, i) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{dates[i]}</dd>
            </div>
          ))}
        </dl>
        <h3>Participation</h3>
        {['Registrations', 'Teams', 'Submissions'].map((name, i) => (
          <button key={name} onClick={() => go(name)}>
            {name}
            <b>{totals[i]}</b>
          </button>
        ))}
        <button className="reportLink" onClick={() => go('Analytics')}>
          Open analytics <span aria-hidden="true">↗</span>
        </button>
      </section>
    </div>
  );
}
