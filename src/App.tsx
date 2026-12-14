import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { STATUS_LABEL } from './types'
import type { CourseStatus, Filter } from './types'
import { useMapStore } from './store/mapStore'
import { useToastStore } from './store/toastStore'
import { TopBar } from './components/TopBar'
import { ModuleCluster } from './components/ModuleCluster'
import { NewModuleDialog } from './components/NewModuleDialog'
import { EmptyMap } from './components/EmptyMap'
import { Toaster } from './components/Toaster'

const FILTER_KEYS: Record<string, Filter> = {
  '1': 'all',
  '2': 'untouched',
  '3': 'in-progress',
  '4': 'done',
}

export default function App() {
  const modules = useMapStore((state) => state.modules)
  const addModule = useMapStore((state) => state.addModule)
  const setModules = useMapStore((state) => state.setModules)
  const resetSample = useMapStore((state) => state.resetSample)
  const clearAll = useMapStore((state) => state.clearAll)
  const showToast = useToastStore((state) => state.show)

  const [filter, setFilter] = useState<Filter>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [recentId, setRecentId] = useState<string | null>(null)
  const recentTimer = useRef<number | null>(null)

  const counts = useMemo(() => {
    const next: Record<CourseStatus, number> = { untouched: 0, 'in-progress': 0, done: 0 }
    for (const module of modules) {
      for (const course of module.courses) next[course.status] += 1
    }
    return next
  }, [modules])

  const total = counts.untouched + counts['in-progress'] + counts.done
  const noMatches = total > 0 && filter !== 'all' && counts[filter] === 0
  const closeDialog = useCallback(() => setDialogOpen(false), [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (dialogOpen || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return

      if (event.key === 'n' || event.key === 'N') {
        event.preventDefault()
        setDialogOpen(true)
        return
      }

      const nextFilter = FILTER_KEYS[event.key]
      if (nextFilter) {
        event.preventDefault()
        setFilter(nextFilter)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dialogOpen])

  useEffect(
    () => () => {
      if (recentTimer.current !== null) window.clearTimeout(recentTimer.current)
    },
    [],
  )

  const flashModule = (id: string) => {
    setRecentId(id)
    if (recentTimer.current !== null) window.clearTimeout(recentTimer.current)
    recentTimer.current = window.setTimeout(() => setRecentId(null), 1600)
  }

  const handleCreateModule = (title: string, courses: string) => {
    const id = addModule(title, courses)
    setDialogOpen(false)
    setFilter('all')
    flashModule(id)
    window.requestAnimationFrame(() => {
      document.getElementById(`module-${id}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    })
  }

  const handleResetSample = () => {
    const previous = modules
    resetSample()
    setFilter('all')
    showToast('Sample map loaded', { label: 'Undo', run: () => setModules(previous) })
  }

  const handleClearAll = () => {
    const previous = modules
    clearAll()
    setFilter('all')
    showToast('Map cleared', { label: 'Undo', run: () => setModules(previous) })
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar
        counts={counts}
        total={total}
        filter={filter}
        onFilterChange={setFilter}
        onNewModule={() => setDialogOpen(true)}
        onResetSample={handleResetSample}
        onClearAll={handleClearAll}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-8 pt-5 sm:px-8 sm:pt-6">
        {noMatches && (
          <div className="animate-rise mb-4 flex flex-col gap-2 rounded-xl border border-line bg-surface/80 px-4 py-2.5 text-[12.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
            <span>
              Nothing is marked{' '}
              <strong className="font-medium text-ink">
                {STATUS_LABEL[filter].toLowerCase()}
              </strong>
              . The map is still shown faintly for context.
            </span>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="shrink-0 self-start font-mono text-[9px] uppercase tracking-[0.14em] text-ink underline decoration-line-strong underline-offset-2 hover:decoration-ink sm:self-auto"
            >
              Show everything
            </button>
          </div>
        )}

        {modules.length === 0 ? (
          <EmptyMap onAdd={() => setDialogOpen(true)} onLoadSample={handleResetSample} />
        ) : (
          <div className="grid grid-cols-1 items-start gap-4 min-[960px]:grid-cols-2 min-[1380px]:grid-cols-3">
            {modules.map((module, index) => (
              <ModuleCluster
                key={module.id}
                module={module}
                index={index}
                filter={filter}
                onCoursesAdded={() => setFilter('all')}
                isNew={recentId === module.id}
              />
            ))}
          </div>
        )}
      </main>

      <footer className="mx-auto w-full max-w-[1440px] px-4 pb-7 pt-2 sm:px-8">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-t border-line pt-4 font-mono text-[8.5px] uppercase tracking-[0.14em] text-faint">
          <span>Click a marker to cycle status</span>
          <span aria-hidden="true">·</span>
          <span>Click a name to rename</span>
          <span aria-hidden="true">·</span>
          <span>1–4 filter</span>
          <span aria-hidden="true">·</span>
          <span>N new module</span>
          <span className="ml-auto normal-case tracking-[0.02em]">Saved on this device</span>
        </div>
      </footer>

      {dialogOpen && (
        <NewModuleDialog
          onClose={closeDialog}
          onCreate={handleCreateModule}
        />
      )}

      <Toaster />
    </div>
  )
}
