// Pure pagination helpers (kept free of imports so they run under node:test).

export interface PageBounds {
  page: number
  pages: number
  offset: number
  start: number
  end: number
  hasPrev: boolean
  hasNext: boolean
}

export function pageBounds(args: { total: number; page: number; pageSize: number }): PageBounds {
  const { total, pageSize } = args
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(Math.max(1, Math.trunc(args.page) || 1), pages)
  const offset = (page - 1) * pageSize
  return {
    page,
    pages,
    offset,
    start: total === 0 ? 0 : offset + 1,
    end: Math.min(offset + pageSize, total),
    hasPrev: page > 1,
    hasNext: page < pages,
  }
}

export function rangeLabel(args: { total: number; page: number; pageSize: number }): string {
  if (args.total === 0) return "0 résultat"
  const { start, end } = pageBounds(args)
  return `${start}–${end} sur ${args.total}`
}

// Walks every page of a limit/offset endpoint. The page cap protects against a backend that never ends.
export async function fetchAllPages<T>(
  fetchPage: (offset: number, limit: number) => Promise<{ total: number; items: T[] }>,
  { limit, maxPages = 50 }: { limit: number; maxPages?: number },
): Promise<T[]> {
  const all: T[] = []
  for (let i = 0; i < maxPages; i++) {
    const { total, items } = await fetchPage(all.length, limit)
    all.push(...items)
    if (items.length === 0 || all.length >= total) return all
  }
  throw new Error(`Trop de pages à récupérer (plus de ${maxPages})`)
}
