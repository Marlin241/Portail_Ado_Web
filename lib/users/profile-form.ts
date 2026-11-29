// Profil de l'ado (web) : quels champs envoyer à PATCH /auth/me. Changer ou retirer son
// e-mail demande le mot de passe actuel (le serveur le vérifie aussi).

export interface ProfileUser {
  first_name: string
  last_name: string
  username: string
  email?: string | null
}

export interface ProfileForm {
  first: string
  last: string
  username: string
  email: string
  password: string
}

export interface ProfileUpdateBody {
  first_name: string
  last_name: string
  username: string
  email?: string | null
  current_password?: string
}

export interface ProfileUpdate {
  body: ProfileUpdateBody
  emailChanged: boolean
  error?: string
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export function buildProfileUpdate(user: ProfileUser, form: ProfileForm): ProfileUpdate {
  const body: ProfileUpdateBody = { first_name: form.first, last_name: form.last, username: form.username }
  const email = form.email.trim().toLowerCase()
  const emailChanged = email !== (user.email ?? "").trim().toLowerCase()
  if (!emailChanged) return { body, emailChanged }
  if (email && !EMAIL.test(email)) return { body, emailChanged, error: "Adresse e-mail invalide." }
  if (!form.password) {
    return { body, emailChanged, error: "Tape ton mot de passe actuel pour changer d'e-mail." }
  }
  return { body: { ...body, email: email || null, current_password: form.password }, emailChanged }
}
