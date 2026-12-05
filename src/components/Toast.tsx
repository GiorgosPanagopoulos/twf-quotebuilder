import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';

export interface ToastHandle {
  show: (message: string, tone?: 'success' | 'error') => void;
}

/** Self-contained toast: showing it re-renders only this component. */
export function Toast({ ref }: { ref?: Ref<ToastHandle> }) {
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);
  const [visible, setVisible] = useState(false);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  useImperativeHandle(ref, () => ({
    show: (message, tone = 'success') => {
      clearTimers();
      setToast({ message, tone });
      setVisible(true);
      timers.current.push(window.setTimeout(() => setVisible(false), 3000));
      timers.current.push(window.setTimeout(() => setToast(null), 3300));
    },
  }));

  useEffect(() => clearTimers, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed right-6 bottom-24 z-50 flex justify-end"
    >
      {toast && (
        <div
          className={`flex items-center gap-2.5 rounded-control border bg-surface-2 px-4 py-3 text-sm font-medium text-text shadow-lg transition-[opacity,transform] duration-200 motion-reduce:transition-none ${
            visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
          } ${toast.tone === 'success' ? 'border-success/50' : 'border-danger/60'}`}
        >
          <span aria-hidden="true" className={toast.tone === 'success' ? 'text-success' : 'text-danger'}>
            {toast.tone === 'success' ? '✓' : '!'}
          </span>
          {toast.message}
        </div>
      )}
    </div>
  );
}
