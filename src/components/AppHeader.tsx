import { useId, type Ref } from 'react';
import twfLogo from '../assets/twf-logo.png';
import flexbookLogo from '../assets/flexbook-logo.png';
import { Butterfly } from './Butterfly';

interface Props {
  quoteNumber: string;
  onQuoteNumberChange: (v: string) => void;
  /** Wrapper of the small butterfly: flight target and pulse element. */
  butterflyRef: Ref<HTMLSpanElement>;
}

export function AppHeader({ quoteNumber, onQuoteNumberChange, butterflyRef }: Props) {
  const quoteId = useId();
  return (
    <header className="relative shrink-0 bg-surface">
      <div className="flex h-16 items-center gap-2 px-3 sm:gap-4 sm:px-6">
        <span className="flex h-10 shrink-0 items-center rounded-control bg-white px-2">
          <img src={twfLogo} alt="The Writing Fields" className="h-7 w-auto sm:h-8" />
        </span>
        <div className="flex min-w-0 items-center gap-2.5 sm:pl-2">
          <span ref={butterflyRef} className="inline-flex">
            <Butterfly size={30} />
          </span>
          <h1 className="m-0 hidden truncate text-lg font-semibold tracking-tight text-text sm:block">TWF QuoteBuilder</h1>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <label htmlFor={quoteId} className="hidden text-xs font-medium text-text-muted sm:inline">
            Αριθ. προσφοράς
          </label>
          <input
            id={quoteId}
            value={quoteNumber}
            onChange={(e) => onQuoteNumberChange(e.target.value)}
            aria-label="Αριθμός προσφοράς"
            className="tabular w-20 rounded-control sm:w-28 border border-border bg-surface-2 px-2.5 py-1.5 text-sm text-text focus:outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent"
          />
        </div>
        <span className="hidden h-10 shrink-0 items-center rounded-control bg-white px-2 md:flex">
          <img src={flexbookLogo} alt="Flexbook" className="h-8 w-auto" />
        </span>
      </div>
      <div aria-hidden="true" className="brand-gradient absolute inset-x-0 bottom-0 h-px" />
    </header>
  );
}
