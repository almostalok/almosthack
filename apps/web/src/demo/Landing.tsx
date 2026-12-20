import React, { useState, useRef } from 'react';
import {
  motion,
  MotionConfig,
  useReducedMotion,
  useScroll,
  useTransform,
  AnimatePresence,
} from 'framer-motion';
import {
  ArrowUpRight,
  ArrowRight,
  ArrowDown,
  ChevronRight,
  ChevronLeft,
  Check,
  GitBranch,
  GitCommitHorizontal,
  Plus,
} from 'lucide-react';
import { Brand } from './Brand';
import { Print } from './Print';
import { roles, names } from './model';
import './press.css';

const passes = ['#b4a2ff', '#e2f778', '#f7ae77', '#92d9ce'];
const verbs = ['Run an event', 'Join a team', 'Review projects', 'Manage access'];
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
    'Yes. Choose an event pass to enter the demo. Switch roles from the top bar without losing your work.',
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
            <strong>
              <Check /> Registered
            </strong>
          </div>
        </>
      ) : step === 1 ? (
        <>
          <h3>Orbit AI</h3>
          <p>
            <GitBranch /> studio-north / orbit
          </p>
          <div>
            <span>
              <GitCommitHorizontal /> 8c64a1f
            </span>
            <strong>
              <Check /> Submitted
            </strong>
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
export function Landing({
  enter,
  offline,
}: {
  enter: (i?: number, page?: string) => void;
  offline: boolean;
}) {
  const [role, setRole] = useState(0),
    [step, setStep] = useState(0);
  const reduced = useReducedMotion();
  const hero = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: hero, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 36]);
  const jump = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' });
  const cycle = (d: number) => setRole((r) => (r + d + roles.length) % roles.length);
  return (
    <MotionConfig reducedMotion="user">
      <div className="press">
        <header>
          <Brand />
          <nav>
            <button onClick={() => jump('tour')}>How it works</button>
            <button onClick={() => jump('roles')}>Roles</button>
            <button onClick={() => jump('faq')}>FAQ</button>
          </nav>
          <div>
            {!offline && <a href="/login">Sign in</a>}
            {offline ? (
              <button className="solid" onClick={() => enter()}>
                Open demo <ArrowUpRight />
              </button>
            ) : (
              <a className="solid" href="/register">
                Get started <ArrowUpRight />
              </a>
            )}
          </div>
        </header>
        <section ref={hero} className="printHero">
          <div>
            <div className="caption">
              <i /> Hackathon management
            </div>
            <h1>
              {['Run the event.', 'Make room', 'for the build.'].map((s, i) => (
                <span key={s}>
                  <motion.span
                    initial={reduced ? false : { y: '105%' }}
                    animate={{ y: 0 }}
                    transition={{ delay: 0.06 * i, duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {i === 2 ? <em>{s}</em> : s}
                  </motion.span>
                </span>
              ))}
            </h1>
            <p>
              Bring teams, GitHub submissions and judging into one place. Take your hackathon from
              first signup to final score.
            </p>
            <div className="printActions">
              <button className="solid" onClick={() => enter()}>
                Explore dashboard <ArrowRight />
              </button>
              <button onClick={() => jump('tour')}>
                How it works <ArrowDown />
              </button>
            </div>
          </div>
          <div className="stage">
            <motion.div
              className="ticketStage"
              style={{ y: reduced ? 0 : y }}
              initial={reduced ? false : { rotate: -9, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              transition={{ duration: 0.65 }}
            >
              <div className="shadowPass" />
              <div className="shadowPass second" />
              <AnimatePresence mode="wait" initial={false}>
                <motion.button
                  key={role}
                  className="admit"
                  aria-label={'Enter demo as ' + roles[role]}
                  style={{ backgroundColor: passes[role] }}
                  onClick={() => enter(role)}
                  initial={{ opacity: 0, rotate: 18, x: 65 }}
                  animate={{ opacity: 1, rotate: 8, x: 0 }}
                  exit={{ opacity: 0, x: -80, rotate: -15 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  whileHover={{ rotate: 3, y: -10 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <span className="passTop">
                    <Brand />
                    <span>BS—26　/　0{role + 1}</span>
                  </span>
                  <Print variant={role} />
                  <span className="passName">
                    {roles[role]} <ArrowUpRight />
                  </span>
                  <span className="passBottom">
                    <span>
                      {names[role]}
                      <small>Buildspace 2026</small>
                    </span>
                    <svg width="86" height="34" aria-hidden="true">
                      {Array.from({ length: 26 }, (_, i) => (
                        <rect
                          key={i}
                          x={i * 3.25}
                          width={i % 4 === 1 ? 2.8 : i % 3 === 0 ? 2 : 1}
                          height="34"
                        />
                      ))}
                    </svg>
                  </span>
                </motion.button>
              </AnimatePresence>
            </motion.div>
            <div className="passControls">
              <button aria-label="Previous role" onClick={() => cycle(-1)}>
                <ChevronLeft />
              </button>
              <span aria-live="polite">Try the {roles[role].toLowerCase()} pass</span>
              <button aria-label="Next role" onClick={() => cycle(1)}>
                <ChevronRight />
              </button>
            </div>
          </div>
        </section>
        <section id="tour" className="walk">
          <div>
            <div className="caption">01　/　The workflow</div>
            <h2>
              One project,
              <br />
              <em>start to finish.</em>
            </h2>
            {steps.map(([title, description], i) => (
              <div className="chapter" key={title}>
                <button aria-expanded={i === step} onClick={() => setStep(i)}>
                  <small>0{i + 1}</small>
                  {title}
                  <ArrowRight />
                </button>
                {step === i && (
                  <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                    {description}
                  </motion.p>
                )}
              </div>
            ))}
          </div>
          <div className="scene">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 32, rotate: -4 }}
              whileInView={{ opacity: 1, y: 0, rotate: 0 }}
              viewport={{ once: true }}
            >
              <Sample step={step} />
              <button onClick={() => enter(steps[step][3], steps[step][2])}>
                Explore {steps[step][2].toLowerCase()} <ArrowUpRight />
              </button>
            </motion.div>
          </div>
        </section>
        <section id="roles">
          <div className="caption">02　/　Choose a workspace</div>
          <h2>
            Find your <em>role.</em>
          </h2>
          <div className="roleTray">
            {roles.map((name, i) => (
              <motion.button
                key={name}
                style={{ backgroundColor: passes[i] }}
                initial={{ y: 25, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.06 * i }}
                whileHover={{ y: -9 }}
                onClick={() => enter(i)}
              >
                <span>
                  0{i + 1}
                  <ArrowUpRight />
                </span>
                <Print variant={i} />
                <b>{name}</b>
                {verbs[i]}
              </motion.button>
            ))}
          </div>
        </section>
        <section id="faq">
          <h2>Questions</h2>
          <div>
            {faq.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <Plus />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <footer>
          <Brand />
          <button onClick={() => enter()}>
            Open the demo <ArrowRight />
          </button>
          <button onClick={() => window.scrollTo({ top: 0 })}>Back to top ↑</button>
        </footer>
      </div>
    </MotionConfig>
  );
}
