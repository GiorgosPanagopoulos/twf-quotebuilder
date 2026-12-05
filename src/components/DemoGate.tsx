import { useState, type ReactNode } from 'react';
import twfLogo from '../assets/twf-logo.png';
import { Butterfly } from './Butterfly';

const DEMO_KEY = 'twf_demo_session';

function hasSession() {
  try {
    return sessionStorage.getItem(DEMO_KEY) === '1';
  } catch {
    return false;
  }
}

export function DemoGate({ children }: { children: ReactNode }) {
  const [entered, setEntered] = useState(hasSession);

  if (entered) return <>{children}</>;

  const enter = () => {
    try {
      sessionStorage.setItem(DEMO_KEY, '1');
    } catch {
      // storage blocked: still let the user in for this page view
    }
    setEntered(true);
  };

  return (
    <main className="grid min-h-screen place-items-center bg-bg px-6 text-text">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-8 text-center shadow-2xl">
        <span className="mx-auto mb-6 flex h-12 w-fit items-center rounded-control bg-white px-3">
          <img src={twfLogo} alt="The Writing Fields" className="h-9 w-auto" />
        </span>
        <div className="mb-3 flex items-center justify-center gap-2.5">
          <Butterfly size={34} />
          <h1 className="m-0 text-xl font-semibold tracking-tight">TWF QuoteBuilder</h1>
        </div>
        <p className="mb-6 text-sm text-text-muted">
          Demo έκδοση. Τα αρχεία σας επεξεργάζονται μόνο στον browser και δεν αποθηκεύονται πουθενά.
        </p>
        <button
          type="button"
          onClick={enter}
          className="w-full rounded-control bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-2"
        >
          Είσοδος στο demo
        </button>
      </div>
    </main>
  );
}
