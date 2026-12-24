const security = [
  { key: "X-Content-Type-Options", value: "nosniff" }, { key: "X-Frame-Options", value: "SAMEORIGIN" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" }, // camera cho trang quét vé của Staff
];
export default { outputFileTracingIncludes: { "/**": ["./node_modules/.prisma/client/query_compiler_bg.wasm"], "/api/tickets/**": ["./assets/fonts/**", "./assets/brand/**"] }, async headers() { return [{ source: "/:path*", headers: security }]; } };
