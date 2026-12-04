import { useEffect } from "react";
import { CircleCheck, X } from "lucide-react";

export default function TaskToast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => {
      onDismiss(null);
    }, 3500);

    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div className="taskbloom-toast">
      <div
        className="flex items-center gap-3 bg-base-100 border border-base-300 rounded-2xl p-4 shadow-xl"
        role="status"
        aria-live="polite"
      >
        <div className="w-11 h-11 shrink-0 rounded-full bg-green-100 text-green-700 flex items-center justify-center">
          <CircleCheck size={24} />
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-bold text-sm">
            {toast.title}
          </p>

          {toast.message && (
            <p className="text-xs opacity-60 mt-1">
              {toast.message}
            </p>
          )}
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-sm btn-square"
          onClick={() => onDismiss(null)}
          aria-label="Dismiss notification"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
