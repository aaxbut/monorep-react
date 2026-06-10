import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { resolve } from 'path';
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    return {
        plugins: [react()],
        resolve: {
            alias: {
                '@': resolve(__dirname, './src'),
                '@api': resolve(__dirname, './src/api'),
                '@components': resolve(__dirname, './src/components'),
                '@pages': resolve(__dirname, './src/pages'),
                '@stores': resolve(__dirname, './src/stores'),
                '@lib': resolve(__dirname, './src/lib'),
                '@types': resolve(__dirname, './src/types'),
            },
        },
        server: {
            port: 3000,
            proxy: {
                '/api': {
                    target: env.VITE_API_URL || 'http://localhost:4000',
                    changeOrigin: true,
                    rewrite: (path) => path.replace(/^\/api/, ''),
                },
            },
        },
        build: {
            target: 'ES2022',
            rollupOptions: {
                output: {
                    manualChunks: {
                        react: ['react', 'react-dom', 'react-router-dom'],
                        query: ['@tanstack/react-query'],
                        table: ['@tanstack/react-table'],
                        mobx: ['mobx', 'mobx-react-lite'],
                        radix: [
                            '@radix-ui/react-checkbox',
                            '@radix-ui/react-dialog',
                            '@radix-ui/react-dropdown-menu',
                            '@radix-ui/react-label',
                            '@radix-ui/react-select',
                            '@radix-ui/react-slot',
                            '@radix-ui/react-toast',
                        ],
                    },
                },
            },
        },
    };
});
