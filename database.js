import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

export function openDatabase(path) {
  const db = new DatabaseSync(path)
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;')
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))

  const listModules = db.prepare('SELECT id, title FROM modules ORDER BY position, rowid')
  const listCourses = db.prepare('SELECT id, title, status FROM courses WHERE module_id = ? ORDER BY position, rowid')
  const findModule = db.prepare('SELECT id, title FROM modules WHERE id = ?')
  const findCourse = db.prepare('SELECT id, title, status FROM courses WHERE module_id = ? AND id = ?')
  const insertModule = db.prepare('INSERT INTO modules (id, title, position) VALUES (?, ?, ?)')
  const insertCourse = db.prepare('INSERT INTO courses (id, module_id, title, status, position) VALUES (?, ?, ?, ?, ?)')

  function getModule(id) {
    const module = findModule.get(id)
    return module ? { ...module, courses: listCourses.all(id).map((course) => ({ ...course })) } : null
  }
  function getMap() {
    return listModules.all().map((module) => ({ ...module, courses: listCourses.all(module.id).map((course) => ({ ...course })) }))
  }
  function replaceMap(modules) {
    db.exec('BEGIN IMMEDIATE')
    try {
      db.exec('DELETE FROM modules')
      modules.forEach((module, modulePosition) => {
        insertModule.run(module.id, module.title, modulePosition)
        module.courses.forEach((course, coursePosition) => {
          insertCourse.run(course.id, module.id, course.title, course.status, coursePosition)
        })
      })
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    return getMap()
  }
  return {
    close: () => db.close(),
    getMap,
    getModule,
    getCourse: (moduleId, courseId) => {
      const course = findCourse.get(moduleId, courseId)
      return course ? { ...course } : null
    },
    replaceMap,
    createModule: (title) => {
      const id = randomUUID()
      const { position } = db.prepare('SELECT COALESCE(MAX(position) + 1, 0) AS position FROM modules').get()
      insertModule.run(id, title, position)
      return getModule(id)
    },
    updateModule: (id, title) => {
      db.prepare('UPDATE modules SET title = ? WHERE id = ?').run(title, id)
      return getModule(id)
    },
    deleteModule: (id) => db.prepare('DELETE FROM modules WHERE id = ?').run(id).changes > 0,
    createCourse: (moduleId, title, status) => {
      if (!findModule.get(moduleId)) return null
      const id = randomUUID()
      const { position } = db.prepare('SELECT COALESCE(MAX(position) + 1, 0) AS position FROM courses WHERE module_id = ?').get(moduleId)
      insertCourse.run(id, moduleId, title, status, position)
      return { id, title, status }
    },
    updateCourse: (moduleId, courseId, updates) => {
      const existing = findCourse.get(moduleId, courseId)
      if (!existing) return null
      const title = updates.title ?? existing.title
      const status = updates.status ?? existing.status
      db.prepare('UPDATE courses SET title = ?, status = ? WHERE module_id = ? AND id = ?').run(title, status, moduleId, courseId)
      return { id: courseId, title, status }
    },
    deleteCourse: (moduleId, courseId) => db.prepare('DELETE FROM courses WHERE module_id = ? AND id = ?').run(moduleId, courseId).changes > 0,
  }
}
