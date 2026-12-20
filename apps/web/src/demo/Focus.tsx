import React from 'react';
import { ArrowUpRight, ArrowRight, Check, ChevronRight, Clock3, CalendarDays } from 'lucide-react';
import { Print } from './Print';

export type Task = {
  label: string;
  title: string;
  detail: string;
  cta: string;
  act: () => void;
  variant?: number;
};
export function Focus({ label, title, detail, cta, act, variant = 0 }: Task) {
  return (
    <section className="focusTask">
      <Print variant={variant} />
      <div>
        <span className="micro">
          <i />
          {label}
        </span>
        <h2>{title}</h2>
        <p>{detail}</p>
        <button onClick={act}>
          {cta}
          <ArrowRight />
        </button>
      </div>
    </section>
  );
}
type LinkItem = { name: string; info: string; act: () => void; done?: boolean };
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
    <section className="workList">
      <div>
        <h3>{title}</h3>
        {more && (
          <button onClick={more.act}>
            {more.title}
            <ArrowUpRight />
          </button>
        )}
      </div>
      {items.length ? (
        items.map((item, i) => (
          <button key={i} aria-label={item.name} title={item.info} onClick={item.act}>
            <span className={item.done ? 'complete' : ''}>
              {item.done ? <Check /> : String(i + 1).padStart(2, '0')}
            </span>
            <span>
              {item.name}
              <small>{item.info}</small>
            </span>
            <ChevronRight />
          </button>
        ))
      ) : (
        <p>{empty || 'Nothing waiting for review.'}</p>
      )}
    </section>
  );
}
export function Roadmap({
  current,
  dates,
  go,
}: {
  current: number;
  dates: string[];
  go: (target: string) => void;
}) {
  return (
    <section className="roadmap">
      <h3>Event timeline</h3>
      {['Setup', 'Registration', 'Submissions', 'Judging', 'Results'].map((name, i) => (
        <button
          key={name}
          onClick={() =>
            go(['Configuration', 'Registrations', 'Submissions', 'Judging', 'Results'][i])
          }
          aria-current={current === i ? 'step' : undefined}
          className={i < current ? 'done' : ''}
        >
          <i>{i < current && <Check />}</i>
          {name}
          <ChevronRight />
        </button>
      ))}
      <div>
        <CalendarDays />
        <span>
          Starts<b>{dates[0]}</b>
        </span>
      </div>
      <div>
        <Clock3 />
        <span>
          Ends<b>{dates[1]}</b>
        </span>
      </div>
    </section>
  );
}
export function EventDesk({
  task,
  dates,
  current,
  go,
  children,
  totals,
}: {
  task: Task;
  dates: string[];
  current: number;
  go: (to: string) => void;
  children: React.ReactNode;
  totals: number[];
}) {
  return (
    <div className="eventDesk">
      <Focus {...task} />
      <Roadmap dates={dates} current={current} go={go} />
      {children}
      <div className="recap">
        {['Registrations', 'Teams', 'Submissions'].map((name, i) => (
          <button key={name} onClick={() => go(name)}>
            <b>{totals[i]}</b>
            {name}
          </button>
        ))}
        <button onClick={() => go('Analytics')}>
          Analytics <ArrowUpRight />
        </button>
      </div>
    </div>
  );
}
