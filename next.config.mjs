/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { unoptimized: true },
  async redirects() {
    return [
      { source: '/guides', destination: '/study-guides/index.html', permanent: false },
      { source: '/study-guides', destination: '/study-guides/index.html', permanent: false },
    ];
  },
};

export default nextConfig;
