
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },

  // TEMPORARY: Avoid TypeScript OOM during Vercel deployment.
  typescript: {
    ignoreBuildErrors: true,
  },
}

export default nextConfig
