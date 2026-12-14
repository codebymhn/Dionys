import { useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { NEXT_STATUS, STATUS_LABEL } from '../types'
import type { Course } from '../types'
import { useMapStore } from '../store/mapStore'
import { useToastStore } from '../store/toastStore'
import { cn } from '../lib/utils'
import { StatusGlyph } from './StatusGlyph'

interface CourseCardProps {
  moduleId: string
  course: Course
  dimmed: boolean
}

const STATUS_TEXT_COLOR: Record<Course['status'], string> = {
  untouched: 'text-faint',
  'in-progress': 'text-accent',
  done: 'text-muted',
}

export function CourseCard({ moduleId, course, dimmed }: CourseCardProps) {
  const cycleCourseStatus = useMapStore((state) => state.cycleCourseStatus)
  const renameCourse = useMapStore((state) => state.renameCourse)
  const deleteCourse = useMapStore((state) => state.deleteCourse)
  const restoreCourse = useMapStore((state) => state.restoreCourse)
  const showToast = useToastStore((state) => state.show)

  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(course.title)
  const cancelledRef = useRef(false)

  const label = STATUS_LABEL[course.status]
  const nextLabel = STATUS_LABEL[NEXT_STATUS[course.status]]

  const startEditing = () => {
    if (dimmed) return
    cancelledRef.current = false
    setDraft(course.title)
    setEditing(true)
  }

  const commit = () => {
    if (cancelledRef.current) {
      cancelledRef.current = false
      setEditing(false)
      return
    }
    const next = draft.trim()
    if (next && next !== course.title) renameCourse(moduleId, course.id, next)
    setEditing(false)
  }

  const cancel = () => {
    cancelledRef.current = true
    setEditing(false)
  }

  const handleDelete = () => {
    const removed = deleteCourse(moduleId, course.id)
    if (!removed) return
    showToast(`“${course.title}” removed`, {
      label: 'Undo',
      run: () => restoreCourse(moduleId, removed.course, removed.index),
    })
  }

  return (
    <article
      aria-hidden={dimmed || undefined}
      className={cn(
        'course-card group relative flex items-start gap-2 rounded-[11px] border px-2.5 py-2.5 transition-[opacity,background-color,border-color,box-shadow] duration-200',
        course.status === 'in-progress'
          ? 'border-accent/20 bg-accent-soft/45'
          : 'border-line bg-surface',
        !dimmed && 'hover:border-line-strong hover:bg-white/80 hover:shadow-card',
        dimmed && 'pointer-events-none opacity-[0.16] saturate-0',
      )}
    >
      <button
        type="button"
        disabled={dimmed}
        onClick={() => cycleCourseStatus(moduleId, course.id)}
        aria-label={`Status: ${label}. Mark as ${nextLabel.toLowerCase()}.`}
        title={`${label} — click to mark ${nextLabel.toLowerCase()}`}
        className="grid h-7 w-7 shrink-0 place-items-center rounded-full transition-colors hover:bg-shell"
      >
        <StatusGlyph status={course.status} size={17} />
      </button>

      <div className="course-body min-w-0 flex-1 pt-[3px]">
        {editing ? (
          <input
            autoFocus
            value={draft}
            aria-label="Course name"
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                event.currentTarget.blur()
              }
              if (event.key === 'Escape') {
                event.preventDefault()
                cancel()
              }
            }}
            className="w-full border-b border-accent/50 bg-transparent pb-0.5 text-[12.5px] font-medium leading-[1.35] text-ink outline-none"
          />
        ) : (
          <button
            type="button"
            disabled={dimmed}
            onClick={startEditing}
            title="Rename course"
            className="course-name block w-full text-left"
          >
            <span
              className={cn(
                'line-clamp-2 text-[12.5px] font-medium leading-[1.35]',
                course.status === 'done' ? 'text-ink-soft' : 'text-ink',
              )}
            >
              {course.title}
            </span>
          </button>
        )}

        <span
          className={cn(
            'status-label mt-1 block font-mono text-[9px] uppercase tracking-[0.12em]',
            STATUS_TEXT_COLOR[course.status],
          )}
        >
          {label}
        </span>
      </div>

      <button
        type="button"
        disabled={dimmed}
        onClick={handleDelete}
        aria-label={`Delete ${course.title}`}
        title="Delete course"
        className="card-delete grid h-7 w-7 shrink-0 self-center place-items-center rounded-md text-faint transition-colors hover:bg-shell hover:text-danger"
      >
        <Trash2 size={13} />
      </button>
    </article>
  )
}
