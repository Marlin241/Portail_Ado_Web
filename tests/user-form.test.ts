import assert from "node:assert/strict"
import { describe, test } from "node:test"
import {
  buildCreateUserBody,
  displayEmail,
  nextUsername,
  suggestionQuery,
} from "../lib/users/user-form.ts"

const base = {
  email: "",
  username: "",
  first_name: "Esther",
  last_name: "Mbala",
  birth_date: "",
  role: "user" as const,
}

describe("displayEmail", () => {
  test("shows the address when there is one", () => {
    assert.equal(displayEmail("a@b.co"), "a@b.co")
  })
  for (const missing of [null, undefined, "", "   "]) {
    test(`shows a placeholder for ${JSON.stringify(missing)}`, () => {
      assert.equal(displayEmail(missing), "Pas d'e-mail")
    })
  }
})

describe("buildCreateUserBody", () => {
  test("omits the email key when the field is empty or blank", () => {
    for (const email of ["", "   "]) {
      const body = buildCreateUserBody({ ...base, email })
      assert.equal("email" in body, false)
    }
  })
  test("omits the username key when it is empty so the backend generates it", () => {
    assert.equal("username" in buildCreateUserBody(base), false)
  })
  test("keeps trimmed email and username when provided", () => {
    const body = buildCreateUserBody({ ...base, email: " a@b.co ", username: " esther.mbala " })
    assert.equal(body.email, "a@b.co")
    assert.equal(body.username, "esther.mbala")
  })
  test("sends birth_date as null when empty", () => {
    assert.equal(buildCreateUserBody(base).birth_date, null)
    assert.equal(buildCreateUserBody({ ...base, birth_date: "2008-05-01" }).birth_date, "2008-05-01")
  })
})

describe("suggestionQuery", () => {
  test("needs both first and last name", () => {
    assert.equal(suggestionQuery({ ...base, first_name: "" }), null)
    assert.equal(suggestionQuery({ ...base, last_name: "  " }), null)
  })
  test("omits birth_date when empty and includes it otherwise", () => {
    assert.deepEqual(suggestionQuery(base), { first_name: "Esther", last_name: "Mbala" })
    assert.deepEqual(suggestionQuery({ ...base, birth_date: "2008-05-01" }), {
      first_name: "Esther",
      last_name: "Mbala",
      birth_date: "2008-05-01",
    })
  })
})

describe("nextUsername", () => {
  test("fills the suggestion while the admin has not edited the field", () => {
    assert.equal(nextUsername({ current: "", edited: false, suggestion: "esther.mbala" }), "esther.mbala")
    assert.equal(nextUsername({ current: "old.name", edited: false, suggestion: "esther.mbala08" }), "esther.mbala08")
  })
  test("never overwrites a manual edit", () => {
    assert.equal(nextUsername({ current: "mine", edited: true, suggestion: "esther.mbala" }), "mine")
  })
  test("keeps the current value when the suggestion failed", () => {
    assert.equal(nextUsername({ current: "", edited: false, suggestion: null }), "")
  })
})
