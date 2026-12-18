/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production';

// CSP عملية مع Next: السكريبتات اللي الإطار بيحقنها inline، والستايلات كمان.
// ممنوع أي مصدر خارجي، والإطار نفسه مقفول.
const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${isProd ? '' : ' ws: wss:'}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    poweredByHeader: false,
    async headers() {
        const security = [
            { key: 'Content-Security-Policy', value: csp },
            { key: 'X-Content-Type-Options', value: 'nosniff' },
            { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
            { key: 'X-Frame-Options', value: 'DENY' },
            { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
            { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
            { key: 'X-DNS-Prefetch-Control', value: 'off' },
        ];
        if (isProd) {
            security.push({ key: 'Strict-Transport-Security', value: 'max-age=15552000' });
        }
        return [{ source: '/:path*', headers: security }];
    },
};

export default nextConfig;
