import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import tailwindcss from '@tailwindcss/vite';
import svgr from 'vite-plugin-svgr';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';

export default defineConfig({
	resolve: {
		alias: {
			'@': path.resolve(__dirname, './src'),
			'@app': path.resolve(__dirname, './src/app'),
			'@entities': path.resolve(__dirname, './src/entities'),
			'@features': path.resolve(__dirname, './src/features'),
			'@pages': path.resolve(__dirname, './src/pages'),
			'@shared': path.resolve(__dirname, './src/shared'),
			'@widgets': path.resolve(__dirname, './src/widgets'),
			'@types': path.resolve(__dirname, './src/types'),
		},
	},

	preview: {
		host: false,
		allowedHosts: ['chatflowonline.ru'],
	},

	plugins: [
		tanstackRouter({
			target: 'react',
			autoCodeSplitting: true,
			routesDirectory: 'src/app/routes',
		}),
		tailwindcss(),
		react(),
		svgr(),
		VitePWA({
			registerType: 'autoUpdate',
			injectRegister: null,
			includeAssets: ['apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png', 'vite.svg'],
			manifest: {
				name: 'Chatflow',
				short_name: 'Chatflow',
				description: 'Мессенджер Chatflow — чаты и группы',
				theme_color: '#f8fafc',
				background_color: '#f8fafc',
				display: 'standalone',
				display_override: ['standalone', 'browser'],
				orientation: 'portrait-primary',
				scope: '/',
				start_url: '/',
				lang: 'ru',
				dir: 'ltr',
				categories: ['social', 'communication'],
				icons: [
					{
						src: 'pwa-192x192.png',
						sizes: '192x192',
						type: 'image/png',
					},
					{
						src: 'pwa-512x512.png',
						sizes: '512x512',
						type: 'image/png',
					},
					{
						src: 'pwa-512x512.png',
						sizes: '512x512',
						type: 'image/png',
						purpose: 'maskable',
					},
				],
			},
			workbox: {
				globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,webmanifest}'],
				navigateFallback: '/index.html',
				navigateFallbackDenylist: [/^\/api\//],
				maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
			},
			devOptions: {
				enabled: false,
			},
		}),
	],
});