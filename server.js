import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { openDatabase } from './database.js'

const STATUSES = new Set(['untouched', 'in-progress', 'done'])
const MAX_BODY_BYTES = 1024 * 1024

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status }
}
const badRequest = (message) => { throw new HttpError(400, message) }
function object(value, name = 'body') {
  if (!value || typeof value !== 'object' || Array.isArray(value)) badRequest(`${name} must be an object`)
  return value
}
function title(value) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 255) badRequest('title must be a non-empty string of at most 255 characters')
  return value.trim()
}
function id(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 200) badRequest('id must be a non-empty string of at most 200 characters')
  return value
}
function status(value) {
  if (!STATUSES.has(value)) badRequest('status must be untouched, in-progress, or done')
  return value
}
function validateMap(value) {
  const { modules } = object(value)
  if (!Array.isArray(modules)) badRequest('modules must be an array')
  const moduleIds = new Set()
  const courseIds = new Set()
  return modules.map((entry) => {
    const module = object(entry, 'module')
    const moduleId = id(module.id)
    if (moduleIds.has(moduleId)) badRequest('duplicate module id')
    moduleIds.add(moduleId)
    if (!Array.isArray(module.courses)) badRequest('courses must be an array')
    return {
      id: moduleId, title: title(module.title),
      courses: module.courses.map((entry) => {
        const course = object(entry, 'course')
        const courseId = id(course.id)
        if (courseIds.has(courseId)) badRequest('duplicate course id')
        courseIds.add(courseId)
        return { id: courseId, title: title(course.title), status: status(course.status) }
      }),
    }
  })
}
async function readJson(req) {
  if (!/^application\/json(?:\s*;|\s*$)/i.test(req.headers['content-type'] ?? '')) throw new HttpError(415, 'Content-Type must be application/json')
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'Request body is too large')
    chunks.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { throw new HttpError(400, 'Invalid JSON') }
}
function send(res, statusCode, body) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
  res.end(JSON.stringify(body))
}

// The caller owns the database and closes it after the server stops.
export function createApiServer(db) {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost')
      const parts = url.pathname.split('/').filter(Boolean).map((part) => {
        try { return decodeURIComponent(part) } catch { throw new HttpError(400, 'Invalid URL encoding') }
      })
      const method = req.method
      if (parts.length === 2 && parts[0] === 'api' && parts[1] === 'map') {
        if (method === 'GET') return send(res, 200, { modules: db.getMap() })
        if (method === 'PUT') return send(res, 200, { modules: db.replaceMap(validateMap(await readJson(req))) })
      }
      if (parts[0] === 'api' && parts[1] === 'modules') {
        if (parts.length === 2) {
          if (method === 'GET') return send(res, 200, { modules: db.getMap() })
          if (method === 'POST') return send(res, 201, db.createModule(title(object(await readJson(req)).title)))
        }
        const moduleId = parts[2]
        if (parts.length === 3) {
          if (method === 'GET') return send(res, 200, db.getModule(moduleId) ?? notFound())
          if (method === 'PATCH') return send(res, 200, db.updateModule(moduleId, title(object(await readJson(req)).title)) ?? notFound())
          if (method === 'DELETE') return db.deleteModule(moduleId) ? send(res, 200, { deleted: true }) : notFound()
        }
        if (parts[3] === 'courses') {
          if (parts.length === 4 && method === 'POST') {
            const body = object(await readJson(req))
            return send(res, 201, db.createCourse(moduleId, title(body.title), body.status === undefined ? 'untouched' : status(body.status)) ?? notFound())
          }
          const courseId = parts[4]
          if (parts.length === 5) {
            if (method === 'GET') return send(res, 200, db.getCourse(moduleId, courseId) ?? notFound())
            if (method === 'PATCH') {
              const body = object(await readJson(req))
              if (body.title === undefined && body.status === undefined) badRequest('provide title or status')
              const updates = {}
              if (body.title !== undefined) updates.title = title(body.title)
              if (body.status !== undefined) updates.status = status(body.status)
              return send(res, 200, db.updateCourse(moduleId, courseId, updates) ?? notFound())
            }
            if (method === 'DELETE') return db.deleteCourse(moduleId, courseId) ? send(res, 200, { deleted: true }) : notFound()
          }
        }
      }
      notFound()
    } catch (error) {
      if (!(error instanceof HttpError)) console.error(error)
      if (!res.headersSent) send(res, error instanceof HttpError ? error.status : 500, { error: error instanceof HttpError ? error.message : 'Internal server error' })
      else res.destroy()
    }
  })
}
function notFound() { throw new HttpError(404, 'Not found') }

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000)
  const host = process.env.HOST ?? '127.0.0.1'
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT must be an integer between 0 and 65535')
  const db = openDatabase(process.env.DATABASE_PATH ?? './dionys.sqlite')
  const server = createApiServer(db)
  server.listen(port, host, () => console.log(`Dionys API listening on http://${host}:${server.address().port}`))
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => server.close(() => { db.close(); process.exit(0) }))
  }
}
