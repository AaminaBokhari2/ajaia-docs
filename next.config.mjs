/** @type {import('next').NextConfig} */
export default {
  // mammoth reads files with Node APIs, so keep it out of the webpack bundle.
  experimental: { serverComponentsExternalPackages: ["mammoth"] },
};
