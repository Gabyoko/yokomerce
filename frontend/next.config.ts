import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Las pruebas en navegador construyen su propia copia en otra carpeta (playwright.config.ts)
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Cabeceras de seguridad en todas las páginas
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Ninguna otra web puede mostrar estas páginas dentro de un marco (evita engaños tipo clickjacking)
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          // El navegador no adivina tipos de archivo
          { key: "X-Content-Type-Options", value: "nosniff" },
          // A otros sitios solo se les dice el dominio, nunca la ruta (los links de pedido llevan su token)
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
