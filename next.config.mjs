/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.CALC_3D_STATIC === "1" ? "export" : undefined,
};

export default nextConfig;
