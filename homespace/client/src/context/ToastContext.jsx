import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "../utils/format.js";

const ToastCtx = createContext(null);

const STYLES = {
  success: { icon: CheckCircle2, ring: "border-emerald-200", iconCls: "text-emerald-600 bg-emerald-50" },
  error: { icon: AlertCircle, ring: "border-red-200", iconCls: "text-red-600 bg-red-50" },
  info: { icon: Info, ring: "border-primary-200", iconCls: "text-primary-600 bg-primary-50" },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const push = useCallback(
    (type, message, title) => {
      const id = ++idRef.current;
      setToasts((t) => [...t.slice(-3), { id, type, message, title }]);
      window.setTimeout(() => dismiss(id), 3800);
    },
    [dismiss]
  );

  const toast = {
    success: (message, title) => push("success", message, title),
    error: (message, title) => push("error", message, title),
    info: (message, title) => push("info", message, title),
  };

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[110] flex w-[min(92vw,380px)] flex-col gap-2">
        {toasts.map((t) => {
          const s = STYLES[t.type] || STYLES.info;
          const Icon = s.icon;
          return (
            <div
              key={t.id}
              className={cn(
                "anim-toast pointer-events-auto flex items-start gap-3 rounded-2xl border bg-white p-3.5 shadow-lift",
                s.ring
              )}
              role="status"
            >
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", s.iconCls)}>
                <Icon className="size-4.5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                {t.title && <p className="text-sm font-bold text-ink">{t.title}</p>}
                <p className="text-sm leading-snug text-mist">{t.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 text-mist transition hover:bg-ink/5 hover:text-ink"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
