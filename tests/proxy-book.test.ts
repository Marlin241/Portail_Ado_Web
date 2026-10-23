import assert from "node:assert/strict"
import { afterEach, beforeEach, describe, test } from "node:test"
import { NextRequest } from "next/server"
import { GET } from "../app/api/proxy/book/route.ts"

const BACKEND = "https://apibethel.digitalko.space"
const realFetch = globalThis.fetch
let fetched: { url: string; init?: RequestInit }[] = []
let upstream: (url: string) => Response

function call(target: string) {
  const req = new NextRequest(`http://localhost:3000/api/proxy/book?url=${encodeURIComponent(target)}`)
  return GET(req)
}

beforeEach(() => {
  process.env.NEXT_PUBLIC_API_BASE_URL = BACKEND
  fetched = []
  upstream = () => new Response("%PDF-1.7", { status: 200, headers: { "content-type": "application/pdf" } })
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    fetched.push({ url, init })
    return upstream(url)
  }) as typeof fetch
})

afterEach(() => {
  globalThis.fetch = realFetch
})

describe("GET /api/proxy/book", () => {
  const refused = [
    "https://example.com/x",
    "http://127.0.0.1:8000/",
    "http://localhost:8000/api/v1/health",
    "https://apibethel.digitalko.space.evil.com/api/v1/livres/lecture/1/pdf",
    "https://apibethel.digitalko.space@evil.com/x",
    "https://evil.com/apibethel.digitalko.space",
    "ftp://apibethel.digitalko.space/x",
  ]
  for (const target of refused) {
    test(`refuses ${target}`, async () => {
      const res = await call(target)
      assert.ok(res.status === 400 || res.status === 403, `status ${res.status}`)
      assert.equal(fetched.length, 0, "must not fetch a disallowed target")
    })
  }

  test("refuses everything when no backend is configured", async () => {
    process.env.NEXT_PUBLIC_API_BASE_URL = ""
    const res = await call("https://example.com/x")
    assert.ok(res.status === 400 || res.status === 403)
    assert.equal(fetched.length, 0)
  })

  test("serves the backend host over https", async () => {
    const res = await call(`${BACKEND}/api/v1/livres/lecture/1/pdf?token=abc`)
    assert.equal(res.status, 200)
    assert.equal(fetched[0]?.url, `${BACKEND}/api/v1/livres/lecture/1/pdf?token=abc`)
  })

  test("refetches an http backend URL over https", async () => {
    const res = await call("http://apibethel.digitalko.space/api/v1/livres/lecture/1/pdf?token=abc")
    assert.equal(res.status, 200)
    assert.equal(fetched[0]?.url, `${BACKEND}/api/v1/livres/lecture/1/pdf?token=abc`)
  })

  test("does not follow a redirect to another host", async () => {
    upstream = () => new Response(null, { status: 302, headers: { location: "https://example.com/stolen" } })
    const res = await call(`${BACKEND}/api/v1/livres/lecture/1/pdf`)
    assert.notEqual(res.status, 200)
    assert.equal(fetched.length, 1)
    assert.equal(fetched[0]?.init?.redirect, "manual")
  })
})
