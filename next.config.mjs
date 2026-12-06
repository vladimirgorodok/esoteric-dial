/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  devIndicators: false,
  trailingSlash: true,
  logging: {
    browserToTerminal: 'error',
  },
}

export default nextConfig
