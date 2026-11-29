import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { buildProfileUpdate } from "../lib/users/profile-form.ts"

const user = { first_name: "Marie", last_name: "Diallo", username: "marie.diallo", email: "marie@mail.sn" }
const form = { first: "Marie", last: "Diallo", username: "marie.diallo", email: "marie@mail.sn", password: "" }

describe("buildProfileUpdate", () => {
  test("email inchangé : pas d'email ni de mot de passe envoyés", () => {
    const r = buildProfileUpdate(user, { ...form, first: "Marie-Anne" })
    assert.equal(r.emailChanged, false)
    assert.deepEqual(r.body, { first_name: "Marie-Anne", last_name: "Diallo", username: "marie.diallo" })
  })

  test("email changé : email normalisé et mot de passe envoyés", () => {
    const r = buildProfileUpdate(user, { ...form, email: "  Marie.D@Mail.SN ", password: "MonMdp123!" })
    assert.equal(r.emailChanged, true)
    assert.equal(r.body.email, "marie.d@mail.sn")
    assert.equal(r.body.current_password, "MonMdp123!")
  })

  test("email vidé : null envoyé pour le retirer", () => {
    const r = buildProfileUpdate(user, { ...form, email: "  ", password: "MonMdp123!" })
    assert.equal(r.emailChanged, true)
    assert.equal(r.body.email, null)
  })

  test("email changé sans mot de passe : erreur à afficher", () => {
    const r = buildProfileUpdate(user, { ...form, email: "x@mail.sn" })
    assert.equal(r.error, "Tape ton mot de passe actuel pour changer d'e-mail.")
  })

  test("email mal formé : erreur à afficher", () => {
    const r = buildProfileUpdate(user, { ...form, email: "pas-un-email", password: "x" })
    assert.equal(r.error, "Adresse e-mail invalide.")
  })

  test("compte sans email au départ : ajouter un email demande le mot de passe", () => {
    const r = buildProfileUpdate({ ...user, email: null }, { ...form, email: "" })
    assert.equal(r.emailChanged, false)
    const r2 = buildProfileUpdate({ ...user, email: null }, { ...form, email: "a@b.co", password: "p" })
    assert.equal(r2.emailChanged, true)
    assert.equal(r2.body.email, "a@b.co")
  })
})
