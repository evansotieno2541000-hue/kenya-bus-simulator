
import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
    root: '.',

    base: '/',

    publicDir: 'public',

    server: {
        host: '0.0.0.0',
        port: 5173,
        strictPort: true,
        open: true
    },

    preview: {
        host: '0.0.0.0',
        port: 4173,
        strictPort: true
    },

    resolve: {
        alias: {
            '@': resolve(__dirname, 'src'),
            '@styles': resolve(__dirname, 'styles'),
            '@assets': resolve(__dirname, 'assets')
        }
    },

    build: {
        outDir: 'dist',
        assetsDir: 'assets',
        sourcemap: false,
        minify: 'esbuild',
        target: 'es2022',
        cssCodeSplit: true,

        rollupOptions: {
            output: {
                manualChunks: {
                    three: ['three']
                }
            }
        }
    },

    optimizeDeps: {
        include: ['three']
    }
});
