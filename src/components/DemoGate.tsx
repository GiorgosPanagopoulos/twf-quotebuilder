import { useState, type ReactNode } from 'react';
import twfLogo from '../assets/twf-logo.png';
import { Butterfly } from './Butterfly';

const DEMO_KEY = 'twf_demo_session';
const EXIT_MS = 280;

const STEPS = [
  { title: 'Φωτογραφίες & Excel', text: 'Ανεβάζετε τις εικόνες των σειρών και τον τιμοκατάλογο.' },
  { title: 'Τιμή & ποσότητα', text: 'Συμπληρώνετε μόνο ό,τι αλλάζει ανά προσφορά.' },
  { title: 'Πρόταση σε PDF', text: 'Έτοιμη, ίδια με το πρότυπο της TWF.' },
];

function hasSession() {
  try {
    return sessionStorage.getItem(DEMO_KEY) === '1';
  } catch {
    return false;
  }
}

export function DemoGate({ children }: { children: ReactNode }) {
  const [entered, setEntered] = useState(hasSession);
  const [leaving, setLeaving] = useState(false);

  if (entered) return <>{children}</>;

  const enter = () => {
    if (leaving) return;
    try {
      sessionStorage.setItem(DEMO_KEY, '1');
    } catch {
      // storage blocked: still let the user in for this page view
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setEntered(true);
      return;
    }
    setLeaving(true);
    window.setTimeout(() => setEntered(true), EXIT_MS);
  };

  return (
    <main className="gate-bg relative grid min-h-dvh place-items-center overflow-hidden px-5 py-10 text-text">
      <div aria-hidden="true" className="gate-glow gate-glow-a" />
      <div aria-hidden="true" className="gate-glow gate-glow-b" />
      <div aria-hidden="true" className="gate-grid" />

      <section
        className={`gate-card relative w-full max-w-md overflow-hidden rounded-2xl border border-border bg-surface/80 shadow-2xl backdrop-blur-xl ${
          leaving ? 'gate-leave' : 'gate-enter'
        }`}
        aria-labelledby="gate-title"
      >
        <div aria-hidden="true" className="brand-gradient absolute inset-x-0 top-0 h-px" />

        <div className="px-7 pt-7 pb-8 sm:px-9">
          <div className="flex items-center justify-between">
            <span className="flex h-11 items-center rounded-control bg-white px-2.5">
              <img src={twfLogo} alt="The Writing Fields" className="h-8 w-auto" />
            </span>
            <span className="rounded-full border border-accent/40 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-accent uppercase">
              Demo
            </span>
          </div>

          <div className="mt-9 flex flex-col items-center text-center">
            <div className="gate-butterfly relative grid place-items-center">
              <Butterfly size={64} />
            </div>
            <h1 id="gate-title" className="mt-5 mb-0 text-2xl font-semibold tracking-tight">
              TWF QuoteBuilder
            </h1>
            <p className="mt-2 mb-0 text-sm leading-relaxed text-balance text-text-muted">
              Προτάσεις συνεργασίας σε PDF, σε λίγα λεπτά.
            </p>
          </div>

          <ol className="mt-8 mb-0 list-none space-y-3 p-0">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex items-start gap-3 rounded-card border border-border/70 bg-surface-2/60 px-4 py-3">
                <span className="tabular mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-accent/50 text-xs font-semibold text-accent">
                  {i + 1}
                </span>
                <span>
                  <span className="block text-sm font-medium text-text">{s.title}</span>
                  <span className="block text-xs leading-relaxed text-text-muted">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>

          <button
            type="button"
            onClick={enter}
            className="btn-primary group mt-8 flex w-full items-center justify-center gap-2 rounded-control px-4 py-3 text-sm font-semibold text-bg transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            Είσοδος στο demo
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 transition-transform group-hover:translate-x-0.5">
              <path d="M4 10h11m-4-4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <p className="mt-4 mb-0 flex items-center justify-center gap-1.5 text-center text-xs text-balance text-text-muted">
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0">
              <path d="M6 9V7a4 4 0 1 1 8 0v2m-9 0h10v8H5z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
            Τα αρχεία μένουν στον browser σας, δεν ανεβαίνει τίποτα.
          </p>
        </div>
      </section>
    </main>
  );
}
