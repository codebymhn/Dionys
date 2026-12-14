export type CourseStatus = 'untouched' | 'in-progress' | 'done'

export interface Course {
  id: string
  title: string
  status: CourseStatus
}

export interface Module {
  id: string
  title: string
  courses: Course[]
}

export type Filter = 'all' | CourseStatus

export const STATUSES: CourseStatus[] = ['untouched', 'in-progress', 'done']

export const STATUS_LABEL: Record<CourseStatus, string> = {
  untouched: 'Untouched',
  'in-progress': 'In progress',
  done: 'Done',
}

export const NEXT_STATUS: Record<CourseStatus, CourseStatus> = {
  untouched: 'in-progress',
  'in-progress': 'done',
  done: 'untouched',
}

export const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'untouched', label: 'Untouched' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
]
