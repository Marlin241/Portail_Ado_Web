// Pure helpers for the admin "create account" form (kept free of imports so they run under node:test).

export const NO_EMAIL_LABEL = "Pas d'e-mail"

export interface CreateUserFormValues {
  email: string
  username: string
  first_name: string
  last_name: string
  birth_date: string
  role: "user" | "moderator" | "admin"
}

export interface CreateUserBody {
  email?: string
  username?: string
  first_name: string
  last_name: string
  birth_date: string | null
  role: CreateUserFormValues["role"]
}

export interface UsernameSuggestionQuery {
  first_name: string
  last_name: string
  birth_date?: string
}

export function displayEmail(email: string | null | undefined): string {
  return email?.trim() ? email : NO_EMAIL_LABEL
}

// Empty email and username are left out so the backend applies its defaults.
export function buildCreateUserBody(form: CreateUserFormValues): CreateUserBody {
  const email = form.email.trim()
  const username = form.username.trim()
  return {
    ...(email ? { email } : {}),
    ...(username ? { username } : {}),
    first_name: form.first_name.trim(),
    last_name: form.last_name.trim(),
    birth_date: form.birth_date || null,
    role: form.role,
  }
}

export function suggestionQuery(
  form: Pick<CreateUserFormValues, "first_name" | "last_name" | "birth_date">,
): UsernameSuggestionQuery | null {
  const first_name = form.first_name.trim()
  const last_name = form.last_name.trim()
  if (!first_name || !last_name) return null
  return { first_name, last_name, ...(form.birth_date ? { birth_date: form.birth_date } : {}) }
}

export function nextUsername(args: { current: string; edited: boolean; suggestion: string | null }): string {
  if (args.edited || args.suggestion === null) return args.current
  return args.suggestion
}
