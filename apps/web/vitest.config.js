import { defineConfig } from 'vitest/config';
import { resolve } from 'path';
export default defineConfig({
    test: {
        environment: 'jsdom',
        globals: true,
        watch: false,
        setupFiles: ['./vitest.setup.ts'],
        coverage: {
            reporter: ['text', 'lcov'],
        },
    },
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
});
