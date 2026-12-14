import { useEffect } from 'react'
import { X } from 'lucide-react'
import { useToastStore } from '../store/toastStore'

export function Toaster() {
  const toast = useToastStore((state) => state.toast)
  const dismiss = useToastStore((state) => state.dismiss)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(dismiss, 7000)
    return () => window.clearTimeout(timer)
  }, [toast, dismiss])

  if (!toast) return null

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4">
      <div
        role="status"
        className="animate-toast pointer-events-auto flex max-w-[92vw] items-center gap-3 rounded-xl bg-ink px-3.5 py-2.5 text-paper shadow-lift"
      >
        <span className="text-[12.5px] leading-snug">{toast.message}</span>
        {toast.action && (
          <button
            type="button"
            onClick={() => {
              toast.action?.run()
              dismiss()
            }}
            className="shrink-0 rounded font-mono text-[9px] uppercase tracking-[0.14em] text-paper/70 underline decoration-paper/30 underline-offset-2 transition-colors hover:text-paper"
          >
            {toast.action.label}
          </button>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss"
          className="grid h-6 w-6 shrink-0 place-items-center rounded text-paper/40 transition-colors hover:bg-paper/10 hover:text-paper"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  )
}
