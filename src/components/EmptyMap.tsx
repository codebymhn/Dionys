import { Plus, RotateCcw } from 'lucide-react'
import { STATUSES, STATUS_LABEL } from '../types'
import { StatusGlyph } from './StatusGlyph'

interface EmptyMapProps {
  onAdd: () => void
  onLoadSample: () => void
}

export function EmptyMap({ onAdd, onLoadSample }: EmptyMapProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[18px] border border-dashed border-line-strong bg-surface/50 px-6 py-16 text-center sm:py-24">
      <svg width="164" height="92" viewBox="0 0 164 92" fill="none" aria-hidden="true">
        <rect x="1" y="33" width="48" height="26" rx="6" fill="var(--color-ink)" />
        <rect x="111" y="4" width="52" height="22" rx="5" stroke="var(--color-line-strong)" />
        <rect x="111" y="35" width="52" height="22" rx="5" stroke="var(--color-line-strong)" />
        <rect x="111" y="66" width="52" height="22" rx="5" stroke="var(--color-line-strong)" />
        <g stroke="var(--color-line-strong)" strokeWidth="1.2" strokeLinecap="round">
          <path d="M49 46h22c10 0 14-6 14-16V15" />
          <path d="M49 46h62" />
          <path d="M49 46h22c10 0 14 6 14 16v15" />
        </g>
        <g fill="var(--color-line-strong)">
          <circle cx="88" cy="15" r="2.4" />
          <circle cx="111" cy="46" r="2.4" />
          <circle cx="88" cy="77" r="2.4" />
        </g>
        <path d="M18 46h7M21.5 42.5v7" stroke="var(--color-paper)" strokeWidth="1.3" strokeLinecap="round" />
      </svg>

      <h2 className="mt-7 font-serif text-[32px] font-semibold leading-none tracking-[-0.015em]">
        Nothing on the map yet
      </h2>
      <p className="mt-3 max-w-[380px] text-[13px] leading-relaxed text-muted">
        Add a module and let its courses branch off it. You will see at a glance what is
        done, what is in progress, and what is untouched.
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-[12px] font-medium text-paper transition-colors hover:bg-[#2b2d27]"
        >
          <Plus size={14} />
          Add first module
        </button>
        <button
          type="button"
          onClick={onLoadSample}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 text-[12px] text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
        >
          <RotateCcw size={13} />
          Load sample map
        </button>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-line pt-5">
        {STATUSES.map((status) => (
          <span
            key={status}
            className="inline-flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted"
          >
            <StatusGlyph status={status} size={13} />
            {STATUS_LABEL[status]}
          </span>
        ))}
      </div>
    </div>
  )
}
