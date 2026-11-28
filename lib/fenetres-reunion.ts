// Une réunion se corrige (retirer, ajouter, renommer) pendant 7 jours après sa date, et se
// supprime pendant 30 jours ; ensuite elle est verrouillée. Le serveur fait respecter ces
// délais ; ces fonctions évitent d'afficher un bouton qui serait refusé.

export const DELAI_CORRECTION_JOURS = 7
export const DELAI_SUPPRESSION_JOURS = 30

function enJours(jour: string): number {
  const [a, m, j] = jour.split("-").map(Number)
  return Date.UTC(a, m - 1, j) / 86_400_000
}

/** Jours écoulés entre deux dates « AAAA-MM-JJ ». */
export function joursDepuis(jour: string, aujourdhui: string): number {
  return Math.round(enJours(aujourdhui) - enJours(jour))
}

/** Aujourd'hui à Dakar, « AAAA-MM-JJ » (jour des réunions). */
export function aujourdhuiDakar(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Dakar" })
}

export function reunionModifiable(jour: string, aujourdhui: string = aujourdhuiDakar()): boolean {
  return joursDepuis(jour, aujourdhui) <= DELAI_CORRECTION_JOURS
}

export function reunionSupprimable(jour: string, aujourdhui: string = aujourdhuiDakar()): boolean {
  return joursDepuis(jour, aujourdhui) <= DELAI_SUPPRESSION_JOURS
}
