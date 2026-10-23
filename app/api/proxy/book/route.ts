import { type NextRequest, NextResponse } from "next/server"

// Hostname of the backend, the only upstream this proxy may reach.
function allowedHostname(): string | null {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL
  if (!base) return null
  try {
    return new URL(base).hostname.toLowerCase()
  } catch {
    return null
  }
}

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("url")
  if (!raw) return new NextResponse("Paramètre url manquant", { status: 400 })

  let parsed: URL
  try {
    parsed = new URL(raw)
  } catch {
    return new NextResponse("URL invalide", { status: 400 })
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return new NextResponse("Protocole non autorisé", { status: 400 })
  }

  const allowed = allowedHostname()
  if (!allowed || parsed.hostname.toLowerCase() !== allowed || parsed.username || parsed.password || parsed.port) {
    return new NextResponse("Hôte non autorisé", { status: 403 })
  }

  // The backend may advertise http:// behind a TLS-terminating proxy; always fetch over https.
  parsed.protocol = "https:"

  try {
    const upstream = await fetch(parsed.toString(), { cache: "no-store", redirect: "manual" })
    if (upstream.status >= 300 && upstream.status < 400) {
      return new NextResponse("Redirection refusée", { status: 502 })
    }
    if (!upstream.ok) {
      return new NextResponse("Impossible de récupérer la ressource", { status: upstream.status })
    }

    const contentType = upstream.headers.get("content-type") ?? "application/octet-stream"

    return new NextResponse(upstream.body, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": "inline",
        "Cache-Control": "private, max-age=600",
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch {
    return new NextResponse("Erreur lors de la récupération de la ressource", { status: 502 })
  }
}
