import type { CourseStatus } from '../types'
import { cn } from '../lib/utils'

interface StatusGlyphProps {
  status: CourseStatus
  size?: number
  inverse?: boolean
  className?: string
}

/**
 * Three distinguishable marks, so status is never conveyed by colour alone:
 * untouched = dashed hollow ring · in progress = half-filled ring · done = filled + check.
 */
export function StatusGlyph({ status, size = 18, inverse = false, className }: StatusGlyphProps) {
  const tone = inverse
    ? 'text-paper'
    : status === 'done'
      ? 'text-ink'
      : status === 'in-progress'
        ? 'text-accent'
        : 'text-faint'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={cn(tone, 'shrink-0', className)}
    >
      {status === 'untouched' && (
        <circle
          cx="10"
          cy="10"
          r="7.1"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeDasharray="2.1 2.9"
          strokeLinecap="round"
        />
      )}

      {status === 'in-progress' && (
        <>
          <circle cx="10" cy="10" r="7.1" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M10 2.9a7.1 7.1 0 0 1 0 14.2Z" fill="currentColor" opacity="0.9" />
        </>
      )}

      {status === 'done' && (
        <>
          <circle cx="10" cy="10" r="8" fill="currentColor" />
          <path
            d="m6.2 10.3 2.4 2.3 5.2-5.2"
            fill="none"
            stroke={inverse ? 'var(--color-ink)' : 'var(--color-surface)'}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  )
}
