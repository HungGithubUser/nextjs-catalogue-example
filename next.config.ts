import type { NextConfig } from 'next'

// Cache Components stay off: every page reads the role cookie, so every page
// is rendered per request (see LEARN.md, "Caching choice").
const nextConfig: NextConfig = {
  poweredByHeader: false, // do not tell every visitor which framework this is
}

export default nextConfig
