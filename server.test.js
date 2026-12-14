import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { openDatabase } from './database.js'
import { createApiServer } from './server.js'

async function start(path) {
  const db = openDatabase(path)
  const server = createApiServer(db)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}`
  async function request(path, method = 'GET', body) {
    const response = await fetch(base + path, {
      method,
      ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    })
    return { status: response.status, body: await response.json() }
  }
  async function close() { await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); db.close() }
  return { db, request, close, base }
}

test('module and course CRUD persists across restarts, scoped to the parent and cascades on delete', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dionys-test-'))
  const path = join(dir, 'map.sqlite')
  let app
  try {
    app = await start(path)
    assert.deepEqual((await app.request('/api/map')).body, { modules: [] })
    const module = await app.request('/api/modules', 'POST', { title: '  Mathematics  ' })
    assert.equal(module.status, 201)
    assert.equal(module.body.title, 'Mathematics')
    const id = module.body.id
    const other = (await app.request('/api/modules', 'POST', { title: 'Other' })).body.id
    const course = await app.request(`/api/modules/${id}/courses`, 'POST', { title: 'Algebra' })
    assert.equal(course.status, 201)
    assert.equal(course.body.status, 'untouched')
    const cid = course.body.id
    assert.equal((await app.request(`/api/modules/${other}/courses/${cid}`, 'PATCH', { status: 'done' })).status, 404)
    assert.equal((await app.request(`/api/modules/${id}/courses/${cid}`, 'PATCH', { title: 'Linear algebra', status: 'in-progress' })).body.status, 'in-progress')
    assert.equal((await app.request(`/api/modules/${id}`, 'PATCH', { title: 'Maths' })).body.title, 'Maths')
    await app.close()
    app = await start(path)
    const map = (await app.request('/api/map')).body.modules
    assert.deepEqual(map[0], { id, title: 'Maths', courses: [{ id: cid, title: 'Linear algebra', status: 'in-progress' }] })
    assert.equal((await app.request(`/api/modules/${id}`, 'DELETE')).status, 200)
    assert.equal((await app.request(`/api/modules/${id}/courses/${cid}`)).status, 404)
    // The cascaded course ID can be reused in an import.
    const imported = [{ id: other, title: 'Other', courses: [{ id: cid, title: 'Reused', status: 'done' }] }]
    assert.equal((await app.request('/api/map', 'PUT', { modules: imported })).status, 200)
    assert.equal((await app.request(`/api/modules/${other}/courses/${cid}`, 'DELETE')).status, 200)
    assert.equal((await app.request(`/api/modules/${other}/courses/${cid}`, 'DELETE')).status, 404)
  } finally {
    if (app) await app.close()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('map import preserves ids and order, rejects invalid data, and rolls back on database errors', async () => {
  const app = await start(':memory:')
  try {
    const modules = [
      { id: 'm2', title: 'Second', courses: [{ id: 'c2', title: 'B', status: 'done' }, { id: 'c1', title: 'A', status: 'untouched' }] },
      { id: 'm1', title: 'First', courses: [] },
    ]
    assert.deepEqual((await app.request('/api/map', 'PUT', { modules })).body, { modules })
    assert.equal((await app.request('/api/map', 'PUT', { modules: [{ ...modules[0], courses: [{ ...modules[0].courses[0], status: 'invalid' }] }] })).status, 400)
    assert.equal((await app.request('/api/map', 'PUT', { modules: [modules[0], modules[0]] })).status, 400)
    assert.equal((await app.request('/api/modules/m2/courses/c2', 'PATCH', { status: null })).status, 400)
    assert.equal((await app.request('/api/modules', 'POST', { title: '   ' })).status, 400)
    assert.throws(() => app.db.replaceMap([{ id: 'duplicate', title: 'One', courses: [] }, { id: 'duplicate', title: 'Two', courses: [] }]))
    assert.deepEqual((await app.request('/api/map')).body, { modules })
    assert.deepEqual((await app.request('/api/map', 'PUT', { modules: [] })).body, { modules: [] })
  } finally { await app.close() }
})

test('rejects malformed requests and unknown routes', async () => {
  const app = await start(':memory:')
  try {
    const wrongType = await fetch(`${app.base}/api/modules`, { method: 'POST', body: '{}' })
    assert.equal(wrongType.status, 415)
    const invalidJson = await fetch(`${app.base}/api/modules`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' })
    assert.equal(invalidJson.status, 400)
    assert.equal((await app.request('/api/modules/missing')).status, 404)
    assert.equal((await app.request('/api/modules/missing/courses', 'POST', { title: 'Missing' })).status, 404)
    assert.equal((await app.request('/api/unknown')).status, 404)
    const tooLarge = await app.request('/api/map', 'PUT', { data: 'a'.repeat(1024 * 1024) })
    assert.equal(tooLarge.status, 413)
  } finally { await app.close() }
})
