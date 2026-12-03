import { useEffect } from "react";
import type { Toast } from "../types";
import { AlertIcon, CheckIcon, CloseIcon, RefreshIcon } from "./Icons";

interface ToastsProps {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}

export function Toasts({ toasts, onDismiss }: ToastsProps) {
  if (toasts.length === 0) return null;
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  useEffect(() => {
    const timer = window.setTimeout(
      () => onDismiss(toast.id),
      toast.action ? 7000 : toast.kind === "error" ? 6000 : 3800,
    );
    return () => window.clearTimeout(timer);
  }, [toast.id, toast.kind, toast.action, onDismiss]);

  return (
    <div className={`toast toast-${toast.kind}`}>
      <span className="toast-icon">
        {toast.kind === "success" && <CheckIcon size={15} />}
        {toast.kind === "error" && <AlertIcon size={15} />}
        {toast.kind === "info" && <RefreshIcon size={15} />}
      </span>
      <span className="toast-message">{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          className="toast-action"
          onClick={() => {
            toast.action?.run();
            onDismiss(toast.id);
          }}
        >
          {toast.action.label}
        </button>
      )}
      <button
        type="button"
        className="toast-close"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
      >
        <CloseIcon size={13} />
      </button>
    </div>
  );
}
