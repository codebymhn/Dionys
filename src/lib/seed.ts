import type { CourseStatus, Module } from '../types'
import { uid } from './utils'

type SeedCourse = readonly [title: string, status: CourseStatus]
type SeedModule = readonly [title: string, courses: readonly SeedCourse[]]

const SAMPLE: readonly SeedModule[] = [
  [
    'Algorithms & Complexity',
    [
      ['Graph traversal', 'done'],
      ['Dynamic programming', 'in-progress'],
      ['Greedy methods', 'done'],
      ['NP-completeness', 'untouched'],
      ['Amortised analysis', 'untouched'],
    ],
  ],
  [
    'Linear Algebra',
    [
      ['Vector spaces', 'done'],
      ['Linear maps', 'in-progress'],
      ['Eigenvalues & eigenvectors', 'untouched'],
      ['Inner product spaces', 'done'],
    ],
  ],
  [
    'Operating Systems',
    [
      ['Processes & scheduling', 'done'],
      ['Memory management', 'in-progress'],
      ['File systems', 'untouched'],
      ['Concurrency', 'untouched'],
      ['I/O & devices', 'done'],
    ],
  ],
  [
    'Probability & Statistics',
    [
      ['Random variables', 'done'],
      ['Limit theorems', 'in-progress'],
      ['Hypothesis testing', 'untouched'],
      ['Regression basics', 'untouched'],
    ],
  ],
  [
    'Academic Writing',
    [
      ['Argument structure', 'done'],
      ['Literature review', 'in-progress'],
      ['Citation practice', 'untouched'],
    ],
  ],
]

export function createSeedModules(): Module[] {
  return SAMPLE.map(([title, courses]) => ({
    id: uid('module'),
    title,
    courses: courses.map(([courseTitle, status]) => ({
      id: uid('course'),
      title: courseTitle,
      status,
    })),
  }))
}
