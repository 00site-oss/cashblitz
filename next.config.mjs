/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['pg', '@electric-sql/pglite'],
  outputFileTracingIncludes: { '/api/**': ['./node_modules/pg/**', './node_modules/pg-*/**', './node_modules/pgpass/**', './node_modules/postgres-*/**', './node_modules/split2/**', './node_modules/xtend/**'] },
  images: { unoptimized: true }
};
export default nextConfig;
