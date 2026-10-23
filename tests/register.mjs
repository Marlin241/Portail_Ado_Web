// Lets plain Node resolve the extensionless "next/server" import used by route handlers.
import { register } from "node:module"

register("data:text/javascript," + encodeURIComponent(`
export async function resolve(specifier, context, next) {
  if (specifier === "next/server") return next("next/server.js", context)
  return next(specifier, context)
}
`))
