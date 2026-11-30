import type { Config } from 'tailwindcss';
const config: Config = { content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'], theme: { extend: { colors: { brand: '#1769F5', teal: '#12BFC0', ink: '#101B45', muted: '#64748B' }, boxShadow: { soft: '0 12px 35px rgba(40, 100, 190, .10)' } } }, plugins: [] };
export default config;
