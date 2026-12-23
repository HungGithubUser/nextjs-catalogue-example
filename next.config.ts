import type { NextConfig } from 'next'

// No options needed. Cache Components stay off: every page reads the role
// cookie, so every page is rendered per request (see LEARN.md, "Caching").
const nextConfig: NextConfig = {}

export default nextConfig
