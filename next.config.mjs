/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/generate-qr',
        destination: '/generate',
      },
      {
        source: '/scan',
        destination: '/',
      },
    ];
  },
};

export default nextConfig;
