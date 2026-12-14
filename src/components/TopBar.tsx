import { useEffect, useRef, useState } from 'react'
import { MoreHorizontal, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { FILTERS } from '../types'
import type { CourseStatus, Filter } from '../types'
import { cn } from '../lib/utils'
import { StatusGlyph } from './StatusGlyph'

interface TopBarProps {
  counts: Record<CourseStatus, number>
  total: number
  filter: Filter
  onFilterChange: (filter: Filter) => void
  onNewModule: () => void
  onResetSample: () => void
  onClearAll: () => void
}

function BrandMark() {
  return (
    <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-ink text-paper">
      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M7.8 11.3 16.6 6.2M7.8 12h8.8M7.8 12.7l8.8 5.1" />
        <circle cx="5.5" cy="12" r="2.3" fill="currentColor" stroke="none" />
        <circle cx="18.5" cy="5.5" r="1.9" fill="currentColor" stroke="none" />
        <circle cx="18.5" cy="12" r="1.9" fill="currentColor" stroke="none" />
        <circle cx="18.5" cy="18.5" r="1.9" fill="currentColor" stroke="none" />
      </svg>
    </span>
  )
}

function AllGlyph({ inverse }: { inverse: boolean }) {
  const color = inverse ? 'currentColor' : 'var(--color-muted)'
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
      <g stroke={color} strokeWidth="1.1" strokeLinecap="round" fill="none">
        <path d="M4.6 7.4 11.4 4.4M4.6 8.6l6.8 3" />
      </g>
      <circle cx="3.2" cy="8" r="1.6" fill={color} />
      <circle cx="12.8" cy="3.8" r="1.5" fill={color} />
      <circle cx="12.8" cy="12.2" r="1.5" fill={color} />
    </svg>
  )
}

function ProgressSummary({ counts, total }: { counts: Record<CourseStatus, number>; total: number }) {
  if (total === 0) return null
  const donePercent = (counts.done / total) * 100
  const activePercent = (counts['in-progress'] / total) * 100

  return (
    <div
      className="hidden items-center gap-3 sm:flex"
      title={`${counts.done} done · ${counts['in-progress']} in progress · ${counts.untouched} untouched`}
    >
      <div className="flex h-1.5 w-[96px] overflow-hidden rounded-full bg-line">
        <span
          className="h-full bg-ink transition-[width] duration-500"
          style={{ width: `${donePercent}%` }}
        />
        <span
          className="h-full bg-accent/70 transition-[width] duration-500"
          style={{ width: `${activePercent}%` }}
        />
      </div>
      <p className="whitespace-nowrap font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted">
        <span className="text-ink">{counts.done}</span>/{total} done
      </p>
    </div>
  )
}

export function TopBar({
  counts,
  total,
  filter,
  onFilterChange,
  onNewModule,
  onResetSample,
  onClearAll,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-8">
        <div className="flex h-[60px] items-center gap-3 sm:h-[64px]">
          <div className="flex items-center gap-2.5">
            <BrandMark />
            <div className="flex items-baseline gap-2.5">
              <span className="font-serif text-[24px] font-semibold leading-none tracking-[-0.015em]">
                Dionys
              </span>
              <span className="hidden font-mono text-[8.5px] uppercase tracking-[0.22em] text-faint sm:inline">
                Study map
              </span>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <ProgressSummary counts={counts} total={total} />

            <button
              type="button"
              onClick={onNewModule}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3 text-[12px] font-medium text-paper transition-colors hover:bg-[#2b2d27] focus-visible:outline-ink"
            >
              <Plus size={14} strokeWidth={2} />
              <span className="hidden sm:inline">New module</span>
              <span className="sm:hidden">Module</span>
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                aria-label="Map options"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface/70 text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
              >
                <MoreHorizontal size={16} />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="animate-pop absolute right-0 top-[calc(100%+8px)] z-50 w-[190px] rounded-xl border border-line bg-surface p-1 shadow-panel"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false)
                      onResetSample()
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] text-ink-soft transition-colors hover:bg-shell hover:text-ink"
                  >
                    <RotateCcw size={13} />
                    Load sample map
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={total === 0}
                    onClick={() => {
                      setMenuOpen(false)
                      onClearAll()
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] text-ink-soft transition-colors hover:bg-shell hover:text-danger disabled:opacity-40"
                  >
                    <Trash2 size={13} />
                    Clear the map
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-3 pt-0.5">
          {FILTERS.map((option) => {
            const active = filter === option.value
            const count = option.value === 'all' ? total : counts[option.value]
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterChange(option.value)}
                title={
                  option.value === 'all'
                    ? `Show all courses (${count})`
                    : `Show ${option.label.toLowerCase()} courses only (${count})`
                }
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11.5px] transition-colors',
                  active
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line bg-surface/70 text-ink-soft hover:border-line-strong hover:text-ink',
                )}
              >
                <span className="hidden min-[480px]:inline-flex">
                  {option.value === 'all' ? (
                    <AllGlyph inverse={active} />
                  ) : (
                    <StatusGlyph status={option.value} size={13} inverse={active} />
                  )}
                </span>
                <span>{option.label}</span>
                <span
                  className={cn(
                    'font-mono text-[9.5px]',
                    active ? 'text-paper/55' : 'text-faint',
                  )}
                >
                  {count}
                </span>
              </button>
            )
          })}

          <span className="ml-auto hidden shrink-0 pl-3 font-mono text-[8.5px] uppercase tracking-[0.14em] text-faint lg:inline">
            Click a marker to cycle status
          </span>
        </div>
      </div>
    </header>
  )
}
