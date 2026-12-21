import React, { useState } from 'react';
import { motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { Brand } from './Brand';
import { roles } from './model';
import './press.css';
const verbs = [
  'Open registration, check entries and publish standings.',
  'Form a team, link a repository and submit the final build.',
  'Review assigned projects and score each criterion.',
  'Manage members and check the organization’s events.',
];
const steps = [
  [
    'Open registration',
    'Set the dates and tracks. Review applications and help builders find a team.',
    'Registrations',
    0,
  ],
  [
    'Submit a build',
    'The team links its GitHub repository. Stride records the commit at submission so everyone reviews the same code.',
    'Submissions',
    1,
  ],
  [
    'Review the work',
    'Assign judges to projects. Each judge scores the same criteria and leaves feedback for the team.',
    'Judging',
    2,
  ],
  [
    'Release results',
    'Check the rankings before publication. Teams can then see feedback and share verifiable certificates.',
    'Results',
    0,
  ],
] as const;
const faq = [
  [
    'Can I try each role?',
    'Yes. Choose a role to enter the demo. Switch roles from the top bar without losing your work.',
  ],
  [
    'Where are demo changes saved?',
    'This browser stores the sample events. Use Settings to reset them. Sign in to work with shared events.',
  ],
  [
    'Does the demo need my GitHub account?',
    'No. The demo uses example repositories. In the connected app the team captain links a repository before final submission.',
  ],
  [
    'When can teams see scores?',
    'The organizer reviews and publishes the rankings. Participants can then open their score breakdown, feedback and any awards.',
  ],
];
function Sample({ step }: { step: number }) {
  return (
    <div className="sample">
      <div>
        <Brand />
        <span>Buildspace / {steps[step][2]}</span>
      </div>
      {step === 0 ? (
        <>
          <h3>Application received</h3>
          <p>Mira Shah · Developer tools</p>
          <div>
            <span>Studio North</span>
            <strong>Registered</strong>
          </div>
        </>
      ) : step === 1 ? (
        <>
          <h3>Orbit AI</h3>
          <p>studio-north / orbit</p>
          <div>
            <span>8c64a1f</span>
            <strong>Submitted</strong>
          </div>
        </>
      ) : step === 2 ? (
        <>
          <h3>Orbit AI</h3>
          {['Innovation', 'Execution', 'Impact'].map((name, i) => (
            <div key={i}>
              <span>{name}</span>
              <motion.b
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: i * 0.08, duration: 0.4 }}
                style={{ width: [42, 37, 42][i] + '%' }}
              />
              {[9, 8, 9][i]} / 10
            </div>
          ))}
        </>
      ) : (
        <>
          <h3>Final standings</h3>
          {['Orbit AI', 'Civic Lens', 'Tidal'].map((name, i) => (
            <div key={name}>
              <span>
                0{i + 1}　{name}
              </span>
              <strong>{[8.65, 8.4, 8.1][i]}</strong>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

// Parallel lanes share two bend centres. Each successive radius changes by one lane width.
function Track() {
  const reduced = useReducedMotion();
  return (
    <svg viewBox="0 0 720 600" className="raceway" fill="none" aria-hidden="true">
      <g transform="translate(350 300) rotate(-13) skewX(-10) translate(-350 -300)">
        {Array.from({ length: 7 }, (_, i) => {
          const offset = (i - 3) * 22,
            a = 105 - offset,
            b = 105 + offset;
          const d = [
            'M 920',
            90 + offset,
            'H 254 A',
            a,
            a,
            0,
            0,
            0,
            254,
            300 - offset,
            'H 482 A',
            b,
            b,
            0,
            0,
            1,
            482,
            510 + offset,
            'H -30',
          ].join(' ');
          return (
            <g key={i}>
              <motion.path
                d={d}
                stroke="#295eff"
                strokeWidth="20.5"
                initial={reduced ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.12, delay: 0.04 * i, ease: [0.25, 0.65, 0.2, 1] }}
              />
              <motion.path
                d={d}
                stroke="#eeeede"
                strokeWidth="20.5"
                strokeDasharray="42 3800"
                initial={{ strokeDashoffset: 0 }}
                animate={{ strokeDashoffset: -(810 + i * 108) }}
                transition={{
                  duration: reduced ? 0 : 1.75,
                  delay: reduced ? 0 : 0.3 + i * 0.04,
                  ease: [0.24, 0.68, 0.22, 1],
                }}
              />
            </g>
          );
        })}
      </g>
    </svg>
  );
}
export function Landing({
  enter,
  offline,
}: {
  enter: (i?: number, page?: string, index?: number) => void;
  offline: boolean;
}) {
  const [step, setStep] = useState(0);
  const reduced = useReducedMotion();
  const jump = (id: string) =>
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });
  return (
    <MotionConfig reducedMotion="user">
      <div className="press">
        <header>
          <Brand />
          <nav>
            <button onClick={() => jump('workflow')}>How it works</button>
            <button onClick={() => jump('roles')}>Workspaces</button>
            <button onClick={() => jump('faq')}>FAQ</button>
          </nav>
          <div>
            {offline ? (
              <button className="solid" onClick={() => enter()}>
                Open demo
              </button>
            ) : (
              <>
                <a href="/login">Sign in</a>
                <a className="solid" href="/register">
                  Get started
                </a>
              </>
            )}
          </div>
        </header>
        <main>
          <section className="lead">
            <div>
              <h1>
                Run your
                <br />
                hackathon.
              </h1>
              <p>
                Bring teams, GitHub submissions and judging into one workspace, from registration to
                final scores.
              </p>
              <div className="primaryLinks">
                <button className="solid" onClick={() => enter()}>
                  Explore dashboard <span aria-hidden="true">→</span>
                </button>
                <button onClick={() => jump('workflow')}>
                  How it works <span aria-hidden="true">↓</span>
                </button>
              </div>
            </div>
            <Track />
          </section>
          <section id="roles">
            <h2>Try a workspace</h2>
            <p>Choose a role to explore the demo. Your changes stay in this browser.</p>
            <div className="roleLines">
              {roles.map((role, i) => (
                <button key={role} onClick={() => enter(i)}>
                  <small>0{i + 1}</small>
                  <b>{role}</b>
                  <span>{verbs[i]}</span>
                  <span aria-hidden="true">↗</span>
                </button>
              ))}
            </div>
          </section>
          <section id="workflow">
            <div>
              <h2>Follow a project</h2>
              {steps.map(([title, description], i) => (
                <div className="chapter" key={title}>
                  <button onClick={() => setStep(i)} aria-expanded={step === i}>
                    <small>0{i + 1}</small>
                    {title}
                  </button>
                  {step === i && (
                    <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
                      {description}
                    </motion.p>
                  )}
                </div>
              ))}
            </div>
            <div className="scene">
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
              >
                <Sample step={step} />
                <button
                  onClick={() =>
                    enter(steps[step][3], steps[step][2], step === 3 ? 2 : step === 2 ? 1 : 0)
                  }
                >
                  Explore {steps[step][2].toLowerCase()} <span aria-hidden="true">→</span>
                </button>
              </motion.div>
            </div>
          </section>
          <section id="faq">
            <h2>Questions</h2>
            <div>
              {faq.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>
        </main>
        <footer>
          <Brand />
          <button onClick={() => enter()}>Open demo →</button>
          <button onClick={() => window.scrollTo({ top: 0 })}>Back to top ↑</button>
        </footer>
      </div>
    </MotionConfig>
  );
}
