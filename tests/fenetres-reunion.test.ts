import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { joursDepuis, reunionModifiable, reunionSupprimable } from "../lib/fenetres-reunion.ts"

describe("fenêtres d'une réunion", () => {
  test("jours écoulés entre deux dates AAAA-MM-JJ", () => {
    assert.equal(joursDepuis("2026-11-21", "2026-11-28"), 7)
    assert.equal(joursDepuis("2026-11-28", "2026-11-28"), 0)
    assert.equal(joursDepuis("2026-10-31", "2026-11-01"), 1)
  })
  test("corrections possibles 7 jours", () => {
    assert.equal(reunionModifiable("2026-11-21", "2026-11-28"), true)
    assert.equal(reunionModifiable("2026-11-20", "2026-11-28"), false)
  })
  test("suppression possible 30 jours", () => {
    assert.equal(reunionSupprimable("2026-10-29", "2026-11-28"), true)
    assert.equal(reunionSupprimable("2026-10-28", "2026-11-28"), false)
  })
})
