import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const counter = useRef(0);

  const dismiss = useCallback((id) => setToasts((current) => current.filter((toast) => toast.id !== id)), []);

  const toast = useCallback((message, type = 'success') => {
    counter.current += 1;
    const id = counter.current;
    setToasts((current) => [...current, { id, message, type }].slice(-5));
    window.setTimeout(() => dismiss(id), 4500);
  }, [dismiss]);

  const value = useMemo(() => ({
    toast,
    success: (message) => toast(message, 'success'),
    error: (message) => toast(message, 'error'),
    info: (message) => toast(message, 'info'),
  }), [toast]);

  const icons = { success: CheckCircle2, error: AlertCircle, info: Info };
  const styles = {
    success: 'border-emerald-500/30 text-emerald-700 dark:text-emerald-300',
    error: 'border-rose-500/30 text-rose-700 dark:text-rose-300',
    info: 'border-sky-500/30 text-sky-700 dark:text-sky-300',
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[min(92vw,360px)] flex-col gap-2" aria-live="polite">
        {toasts.map((item) => {
          const Icon = icons[item.type] || Info;
          return (
            <div key={item.id} className={`pointer-events-auto flex animate-slide-in items-start gap-3 rounded-lg border bg-panel px-4 py-3 shadow-lg ${styles[item.type]}`}>
              <Icon size={18} className="mt-0.5 shrink-0" />
              <p className="flex-1 text-sm font-medium text-ink">{item.message}</p>
              <button type="button" onClick={() => dismiss(item.id)} className="text-muted hover:text-ink" aria-label="Dismiss notification">
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}
