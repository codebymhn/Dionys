import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import type { FormEvent, MouseEvent } from 'react'

interface NewModuleDialogProps {
  onClose: () => void
  onCreate: (title: string, courses: string) => void
}

export function NewModuleDialog({ onClose, onCreate }: NewModuleDialogProps) {
  const [title, setTitle] = useState('')
  const [courses, setCourses] = useState('')

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    const regions = Array.from(document.querySelectorAll('header, main, footer'))
    regions.forEach((element) => element.setAttribute('inert', ''))

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      regions.forEach((element) => element.removeAttribute('inert'))
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
      if (previouslyFocused?.isConnected) previouslyFocused.focus()
    }
  }, [onClose])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next = title.trim()
    if (!next) return
    onCreate(next, courses)
  }

  const handleBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/25 backdrop-blur-[2px] sm:items-center sm:p-6"
      onMouseDown={handleBackdrop}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-module-title"
        aria-describedby="new-module-description"
        className="animate-rise max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-2xl border border-line bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-lift sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[8.5px] uppercase tracking-[0.22em] text-muted">
              New node
            </p>
            <h2
              id="new-module-title"
              className="mt-1 font-serif text-[27px] font-semibold leading-none tracking-[-0.01em]"
            >
              Add a module
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-shell hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        <p
          id="new-module-description"
          className="mt-2.5 text-[12.5px] leading-relaxed text-muted"
        >
          A module sits at the centre of its own map. Its courses branch off it.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <label className="block">
            <span className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted">
              Module name
            </span>
            <input
              autoFocus
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Algorithms & Complexity"
              className="mt-1.5 w-full rounded-lg border border-line bg-paper/60 px-3 py-2.5 text-[13.5px] text-ink outline-none transition-colors placeholder:text-faint focus:border-ink/40 focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="flex items-baseline gap-1.5">
              <span className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted">
                Courses
              </span>
              <span className="font-mono text-[8.5px] text-faint">optional</span>
            </span>
            <textarea
              rows={3}
              value={courses}
              onChange={(event) => setCourses(event.target.value)}
              placeholder={'One per line, or separate with commas'}
              className="mt-1.5 w-full resize-none rounded-lg border border-line bg-paper/60 px-3 py-2.5 text-[13px] leading-relaxed text-ink outline-none transition-colors placeholder:text-faint focus:border-ink/40 focus:bg-white"
            />
            <span className="mt-1.5 block font-mono text-[8.5px] uppercase tracking-[0.12em] text-faint">
              Each course starts as untouched.
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-line px-3.5 text-[12px] text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="h-9 rounded-lg bg-ink px-3.5 text-[12px] font-medium text-paper transition-opacity hover:bg-[#2b2d27] disabled:opacity-30"
            >
              Create module
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
