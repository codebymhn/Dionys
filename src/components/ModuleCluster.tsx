import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import type { CourseStatus, Filter, Module } from '../types'
import { useMapStore } from '../store/mapStore'
import { useToastStore } from '../store/toastStore'
import { cn, pluralize } from '../lib/utils'
import { CourseCard } from './CourseCard'

interface ModuleClusterProps {
  module: Module
  index: number
  filter: Filter
  onCoursesAdded: () => void
  isNew: boolean
}

interface Box {
  x: number
  y: number
  w: number
  h: number
}

interface Edge {
  id: string
  status: CourseStatus
  d: string
  ex: number
  ey: number
}

const round = (value: number) => Math.round(value * 10) / 10

function buildEdge(hub: Box, box: Box): { d: string; ex: number; ey: number } {
  const hubRight = hub.x + hub.w
  const hubBottom = hub.y + hub.h

  // Course sits beside the hub: pipeline leaves the hub's right edge.
  if (box.x >= hubRight - 1) {
    const sx = hubRight
    const sy = hub.y + hub.h / 2
    const ex = box.x
    const ey = box.y + box.h / 2
    const dx = Math.max(20, (ex - sx) * 0.55)
    return {
      d: `M ${round(sx)} ${round(sy)} C ${round(sx + dx)} ${round(sy)} ${round(ex - dx)} ${round(ey)} ${round(ex)} ${round(ey)}`,
      ex,
      ey,
    }
  }

  // Stacked layout (narrow screens): pipeline leaves the hub's bottom edge.
  const sx = hub.x + hub.w / 2
  const sy = hubBottom
  const ex = box.x + box.w / 2
  const ey = box.y
  const dy = Math.max(16, Math.abs(ey - sy) * 0.55)
  return {
    d: `M ${round(sx)} ${round(sy)} C ${round(sx)} ${round(sy + dy)} ${round(ex)} ${round(ey - dy)} ${round(ex)} ${round(ey)}`,
    ex,
    ey,
  }
}

export function ModuleCluster({
  module,
  index,
  filter,
  onCoursesAdded,
  isNew,
}: ModuleClusterProps) {
  const renameModule = useMapStore((state) => state.renameModule)
  const deleteModule = useMapStore((state) => state.deleteModule)
  const restoreModule = useMapStore((state) => state.restoreModule)
  const addCourses = useMapStore((state) => state.addCourses)
  const showToast = useToastStore((state) => state.show)

  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState(module.title)
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')
  const [hovered, setHovered] = useState<string | null>(null)
  const [edges, setEdges] = useState<Edge[]>([])

  const nameCancelledRef = useRef(false)
  const mapRef = useRef<HTMLDivElement>(null)
  const hubRef = useRef<HTMLDivElement>(null)
  const composerRef = useRef<HTMLInputElement>(null)
  const frameRef = useRef<number | null>(null)
  const cardRefs = useRef(new Map<string, HTMLDivElement>())

  const total = module.courses.length
  const done = module.courses.filter((course) => course.status === 'done').length
  const percent = total === 0 ? 0 : Math.round((done / total) * 100)
  const matches = module.courses.filter(
    (course) => filter === 'all' || course.status === filter,
  ).length
  const hubDimmed = filter !== 'all' && matches === 0

  const recompute = useCallback(() => {
    const mapEl = mapRef.current
    const hubEl = hubRef.current
    if (!mapEl || !hubEl) return

    const mapRect = mapEl.getBoundingClientRect()
    const hubRect = hubEl.getBoundingClientRect()
    const hub: Box = {
      x: hubRect.left - mapRect.left,
      y: hubRect.top - mapRect.top,
      w: hubRect.width,
      h: hubRect.height,
    }

    const next: Edge[] = []
    for (const course of module.courses) {
      const el = cardRefs.current.get(course.id)
      if (!el) continue
      const rect = el.getBoundingClientRect()
      const box: Box = {
        x: rect.left - mapRect.left,
        y: rect.top - mapRect.top,
        w: rect.width,
        h: rect.height,
      }
      const edge = buildEdge(hub, box)
      next.push({ id: course.id, status: course.status, ...edge })
    }
    setEdges(next)
  }, [module.courses])

  const schedule = useCallback(() => {
    if (frameRef.current !== null) return
    frameRef.current = window.requestAnimationFrame(() => {
      frameRef.current = null
      recompute()
    })
  }, [recompute])

  useLayoutEffect(() => {
    const elements: HTMLElement[] = []
    if (mapRef.current) elements.push(mapRef.current)
    if (hubRef.current) elements.push(hubRef.current)
    module.courses.forEach((course) => {
      const el = cardRefs.current.get(course.id)
      if (el) elements.push(el)
    })

    const observer = new ResizeObserver(schedule)
    elements.forEach((element) => observer.observe(element))
    schedule()

    return () => {
      observer.disconnect()
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current)
        frameRef.current = null
      }
    }
  }, [module.courses, schedule])

  useEffect(() => {
    if (adding) composerRef.current?.focus()
  }, [adding])

  useEffect(() => {
    setHovered(null)
  }, [filter])

  const startNameEdit = () => {
    nameCancelledRef.current = false
    setNameDraft(module.title)
    setEditingName(true)
  }

  const commitName = () => {
    if (nameCancelledRef.current) {
      nameCancelledRef.current = false
      setEditingName(false)
      return
    }
    renameModule(module.id, nameDraft)
    setEditingName(false)
  }

  const cancelName = () => {
    nameCancelledRef.current = true
    setEditingName(false)
  }

  const handleDelete = () => {
    const removed = deleteModule(module.id)
    if (!removed) return
    const courseCount = removed.module.courses.length
    showToast(
      courseCount > 0
        ? `“${removed.module.title}” and ${pluralize(courseCount, 'course')} removed`
        : `“${removed.module.title}” removed`,
      { label: 'Undo', run: () => restoreModule(removed.module, removed.index) },
    )
  }

  const openComposer = () => {
    setAdding(true)
    window.requestAnimationFrame(() => composerRef.current?.focus())
  }

  const closeComposer = () => {
    setAdding(false)
    setDraft('')
  }

  const handleAddCourses = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const count = addCourses(module.id, draft)
    if (count === 0) return
    setDraft('')
    onCoursesAdded()
    composerRef.current?.focus()
  }

  return (
    <section
      id={`module-${module.id}`}
      className={cn(
        'cluster relative scroll-mt-32 rounded-[18px] border border-line bg-surface/80 p-4',
        isNew && 'cluster-new',
      )}
    >
      <div ref={mapRef} className="cluster-map">
        <svg className="cluster-edges" aria-hidden="true">
          {edges.map((edge) => {
            const edgeDimmed = filter !== 'all' && edge.status !== filter
            return (
              <g
                key={edge.id}
                data-status={edge.status}
                className={cn(
                  'edge-group',
                  edgeDimmed && 'is-dim',
                  hovered === edge.id && !edgeDimmed && 'is-hot',
                )}
              >
                <path d={edge.d} className="edge" />
                <circle cx={edge.ex} cy={edge.ey} r="2.2" className="edge-dot" />
              </g>
            )
          })}
        </svg>

        <div
          ref={hubRef}
          className={cn(
            'cluster-hub group rounded-[14px] bg-ink p-4 text-paper shadow-panel transition-opacity duration-300',
            hubDimmed && 'opacity-30',
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[8.5px] uppercase tracking-[0.22em] text-paper/40">
              Module {String(index + 1).padStart(2, '0')}
            </span>
            <div className="hub-actions">
              <button
                type="button"
                onClick={handleDelete}
                aria-label={`Delete module ${module.title}`}
                title="Delete module"
                className="grid h-6 w-6 place-items-center rounded text-paper/40 transition-colors hover:bg-paper/10 hover:text-paper focus-visible:outline-paper"
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>

          {editingName ? (
            <input
              autoFocus
              value={nameDraft}
              aria-label="Module name"
              onFocus={(event) => event.currentTarget.select()}
              onChange={(event) => setNameDraft(event.target.value)}
              onBlur={commitName}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  event.currentTarget.blur()
                }
                if (event.key === 'Escape') {
                  event.preventDefault()
                  cancelName()
                }
              }}
              className="mt-3 w-full border-b border-paper/30 bg-transparent pb-1 font-serif text-[22px] font-semibold leading-[1.08] tracking-[-0.01em] text-paper outline-none focus:border-paper/60"
            />
          ) : (
            <button
              type="button"
              onClick={startNameEdit}
              title="Rename module"
              className="mt-3 block w-full rounded text-left font-serif text-[22px] font-semibold leading-[1.08] tracking-[-0.01em] text-paper transition-colors hover:text-paper/80 focus-visible:outline-paper"
            >
              {module.title}
            </button>
          )}

          <div className="mt-4 flex items-baseline justify-between gap-2 font-mono text-[8.5px] uppercase tracking-[0.14em] text-paper/45">
            <span>{total === 0 ? 'No courses' : `${done} / ${total} done`}</span>
            {total > 0 && <span>{percent}%</span>}
          </div>
          <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-paper/15">
            <div
              className="h-full rounded-full bg-paper/75 transition-[width] duration-500"
              style={{ width: `${percent}%` }}
            />
          </div>

          <button
            type="button"
            onClick={openComposer}
            className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-md border border-paper/15 py-1.5 text-[11px] font-medium text-paper/75 transition-colors hover:border-paper/30 hover:bg-paper/10 hover:text-paper focus-visible:outline-paper"
          >
            <Plus size={12} strokeWidth={2} />
            Add course
          </button>
        </div>

        <div className="cluster-courses">
          {total === 0 ? (
            <button
              type="button"
              onClick={openComposer}
              className="flex min-h-[64px] w-full items-center justify-center gap-2 rounded-[11px] border border-dashed border-line-strong bg-surface/40 px-3 py-4 text-[12px] text-muted transition-colors hover:border-accent/40 hover:text-ink"
            >
              <Plus size={14} />
              Add the first course
            </button>
          ) : (
            module.courses.map((course) => {
              const dimmed = filter !== 'all' && course.status !== filter
              return (
                <div
                  key={course.id}
                  ref={(element) => {
                    if (element) cardRefs.current.set(course.id, element)
                    else cardRefs.current.delete(course.id)
                  }}
                  onMouseEnter={() => {
                    if (!dimmed) setHovered(course.id)
                  }}
                  onMouseLeave={() =>
                    setHovered((current) => (current === course.id ? null : current))
                  }
                >
                  <CourseCard moduleId={module.id} course={course} dimmed={dimmed} />
                </div>
              )
            })
          )}
        </div>
      </div>

      {adding && (
        <form
          onSubmit={handleAddCourses}
          className="mt-3 animate-rise rounded-lg border border-dashed border-line-strong bg-paper/70 p-2"
        >
          <div className="flex items-center gap-2">
            <Plus size={13} className="shrink-0 text-muted" />
            <input
              ref={composerRef}
              value={draft}
              aria-label="New course names"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault()
                  closeComposer()
                }
              }}
              placeholder="Course name — commas add several"
              className="min-w-0 flex-1 bg-transparent text-[12.5px] text-ink outline-none placeholder:text-faint"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="rounded bg-ink px-2.5 py-1 font-mono text-[8.5px] uppercase tracking-[0.14em] text-paper transition-opacity disabled:opacity-30"
            >
              Add
            </button>
            <button
              type="button"
              onClick={closeComposer}
              aria-label="Close add course"
              className="grid h-6 w-6 place-items-center rounded text-muted transition-colors hover:bg-shell hover:text-ink"
            >
              <X size={13} />
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
