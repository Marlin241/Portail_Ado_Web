import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { fetchAllPages, pageBounds, rangeLabel } from "../lib/pagination.ts"

describe("pageBounds", () => {
  test("first page of 66 items by 25", () => {
    assert.deepEqual(pageBounds({ total: 66, page: 1, pageSize: 25 }), {
      page: 1, pages: 3, offset: 0, start: 1, end: 25, hasPrev: false, hasNext: true,
    })
  })
  test("last partial page", () => {
    const b = pageBounds({ total: 66, page: 3, pageSize: 25 })
    assert.equal(b.offset, 50)
    assert.equal(b.start, 51)
    assert.equal(b.end, 66)
    assert.equal(b.hasNext, false)
    assert.equal(b.hasPrev, true)
  })
  test("exact multiple of the page size", () => {
    const b = pageBounds({ total: 50, page: 2, pageSize: 25 })
    assert.equal(b.pages, 2)
    assert.equal(b.end, 50)
    assert.equal(b.hasNext, false)
  })
  test("an out-of-range page is brought back to the last page", () => {
    assert.equal(pageBounds({ total: 50, page: 9, pageSize: 25 }).page, 2)
  })
  test("a page below 1 is brought back to 1", () => {
    assert.equal(pageBounds({ total: 50, page: 0, pageSize: 25 }).page, 1)
    assert.equal(pageBounds({ total: 50, page: -3, pageSize: 25 }).page, 1)
  })
  test("no result gives one empty page", () => {
    assert.deepEqual(pageBounds({ total: 0, page: 4, pageSize: 25 }), {
      page: 1, pages: 1, offset: 0, start: 0, end: 0, hasPrev: false, hasNext: false,
    })
  })
})

describe("rangeLabel", () => {
  test("formats the visible range", () => {
    assert.equal(rangeLabel({ total: 66, page: 1, pageSize: 25 }), "1–25 sur 66")
    assert.equal(rangeLabel({ total: 66, page: 3, pageSize: 25 }), "51–66 sur 66")
  })
  test("says so when there is nothing", () => {
    assert.equal(rangeLabel({ total: 0, page: 1, pageSize: 25 }), "0 résultat")
  })
})

function fakeBackend(total: number) {
  const calls: { offset: number; limit: number }[] = []
  const fetchPage = async (offset: number, limit: number) => {
    calls.push({ offset, limit })
    const items = Array.from({ length: Math.max(0, Math.min(limit, total - offset)) }, (_, i) => offset + i)
    return { total, items }
  }
  return { calls, fetchPage }
}

describe("fetchAllPages", () => {
  test("collects several pages", async () => {
    const { calls, fetchPage } = fakeBackend(250)
    const all = await fetchAllPages(fetchPage, { limit: 100 })
    assert.equal(all.length, 250)
    assert.deepEqual(calls.map((c) => c.offset), [0, 100, 200])
    assert.ok(calls.every((c) => c.limit === 100))
  })
  test("does not ask for an extra page when the total is a multiple of the limit", async () => {
    const { calls, fetchPage } = fakeBackend(200)
    const all = await fetchAllPages(fetchPage, { limit: 100 })
    assert.equal(all.length, 200)
    assert.equal(calls.length, 2)
  })
  test("returns an empty list when there is nothing", async () => {
    const { calls, fetchPage } = fakeBackend(0)
    assert.deepEqual(await fetchAllPages(fetchPage, { limit: 100 }), [])
    assert.equal(calls.length, 1)
  })
  test("stops on an empty page even if the total is too high", async () => {
    let n = 0
    const fetchPage = async () => ({ total: 999, items: n++ === 0 ? [1, 2] : [] })
    assert.deepEqual(await fetchAllPages(fetchPage, { limit: 100 }), [1, 2])
  })
  test("fails instead of looping forever when the guard is exceeded", async () => {
    const fetchPage = async (offset: number) => ({ total: 1_000_000, items: [offset] })
    await assert.rejects(fetchAllPages(fetchPage, { limit: 1, maxPages: 5 }), /5/)
  })
})
