/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // epubjs utilise des dépendances CJS qui nécessitent une transpilation explicite
  transpilePackages: ["epubjs"],
  // Essai depuis un téléphone sur le Wi-Fi : DEV_LAN_IP=<ip du PC> fait passer l'API par ce serveur.
  ...(process.env.DEV_LAN_IP
    ? {
        allowedDevOrigins: [process.env.DEV_LAN_IP],
        async rewrites() {
          return [{ source: "/api/v1/:path*", destination: "http://localhost:8000/api/v1/:path*" }]
        },
      }
    : {}),
}

export default nextConfig
