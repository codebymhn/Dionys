import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { NEXT_STATUS } from '../types'
import type { Course, CourseStatus, Module } from '../types'
import { createSeedModules } from '../lib/seed'
import { splitCourseTitles, uid } from '../lib/utils'

export interface RemovedModule {
  module: Module
  index: number
}

export interface RemovedCourse {
  course: Course
  index: number
}

interface MapStore {
  modules: Module[]
  addModule: (title: string, courses: string) => string
  renameModule: (moduleId: string, title: string) => void
  deleteModule: (moduleId: string) => RemovedModule | null
  restoreModule: (module: Module, index: number) => void
  addCourses: (moduleId: string, raw: string) => number
  renameCourse: (moduleId: string, courseId: string, title: string) => void
  deleteCourse: (moduleId: string, courseId: string) => RemovedCourse | null
  restoreCourse: (moduleId: string, course: Course, index: number) => void
  setCourseStatus: (moduleId: string, courseId: string, status: CourseStatus) => void
  cycleCourseStatus: (moduleId: string, courseId: string) => void
  setModules: (modules: Module[]) => void
  resetSample: () => void
  clearAll: () => void
}

function mapCourse(
  modules: Module[],
  moduleId: string,
  courseId: string,
  update: (course: Course) => Course,
): Module[] {
  return modules.map((module) =>
    module.id !== moduleId
      ? module
      : {
          ...module,
          courses: module.courses.map((course) =>
            course.id === courseId ? update(course) : course,
          ),
        },
  )
}

export const useMapStore = create<MapStore>()(
  persist(
    (set, get) => ({
      modules: createSeedModules(),

      addModule: (title, courses) => {
        const id = uid('module')
        const parsed = splitCourseTitles(courses).map((courseTitle) => ({
          id: uid('course'),
          title: courseTitle,
          status: 'untouched' as const,
        }))
        set((state) => ({
          modules: [...state.modules, { id, title: title.trim(), courses: parsed }],
        }))
        return id
      },

      renameModule: (moduleId, title) => {
        const next = title.trim()
        if (!next) return
        set((state) => ({
          modules: state.modules.map((module) =>
            module.id === moduleId ? { ...module, title: next } : module,
          ),
        }))
      },

      deleteModule: (moduleId) => {
        const index = get().modules.findIndex((module) => module.id === moduleId)
        if (index < 0) return null
        const module = get().modules[index]
        set((state) => ({ modules: state.modules.filter((entry) => entry.id !== moduleId) }))
        return { module, index }
      },

      restoreModule: (module, index) => {
        if (get().modules.some((entry) => entry.id === module.id)) return
        set((state) => {
          const modules = [...state.modules]
          modules.splice(Math.min(Math.max(index, 0), modules.length), 0, module)
          return { modules }
        })
      },

      addCourses: (moduleId, raw) => {
        const titles = splitCourseTitles(raw)
        if (titles.length === 0) return 0
        const courses = titles.map((title) => ({
          id: uid('course'),
          title,
          status: 'untouched' as const,
        }))
        set((state) => ({
          modules: state.modules.map((module) =>
            module.id === moduleId
              ? { ...module, courses: [...module.courses, ...courses] }
              : module,
          ),
        }))
        return courses.length
      },

      renameCourse: (moduleId, courseId, title) => {
        const next = title.trim()
        if (!next) return
        set((state) => ({
          modules: mapCourse(state.modules, moduleId, courseId, (course) => ({
            ...course,
            title: next,
          })),
        }))
      },

      deleteCourse: (moduleId, courseId) => {
        const module = get().modules.find((entry) => entry.id === moduleId)
        if (!module) return null
        const index = module.courses.findIndex((course) => course.id === courseId)
        if (index < 0) return null
        const course = module.courses[index]
        set((state) => ({
          modules: state.modules.map((entry) =>
            entry.id === moduleId
              ? { ...entry, courses: entry.courses.filter((item) => item.id !== courseId) }
              : entry,
          ),
        }))
        return { course, index }
      },

      restoreCourse: (moduleId, course, index) => {
        set((state) => ({
          modules: state.modules.map((module) => {
            if (module.id !== moduleId) return module
            if (module.courses.some((entry) => entry.id === course.id)) return module
            const courses = [...module.courses]
            courses.splice(Math.min(Math.max(index, 0), courses.length), 0, course)
            return { ...module, courses }
          }),
        }))
      },

      setCourseStatus: (moduleId, courseId, status) => {
        set((state) => ({
          modules: mapCourse(state.modules, moduleId, courseId, (course) => ({
            ...course,
            status,
          })),
        }))
      },

      cycleCourseStatus: (moduleId, courseId) => {
        const module = get().modules.find((entry) => entry.id === moduleId)
        const course = module?.courses.find((entry) => entry.id === courseId)
        if (!course) return
        get().setCourseStatus(moduleId, courseId, NEXT_STATUS[course.status])
      },

      setModules: (modules) => set({ modules }),
      resetSample: () => set({ modules: createSeedModules() }),
      clearAll: () => set({ modules: [] }),
    }),
    {
      name: 'dionys-map-v1',
      version: 1,
      partialize: (state) => ({ modules: state.modules }),
    },
  ),
)
