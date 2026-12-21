import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [vue()],
    resolve: {
        alias: {
            '@huihuangex/canvas-core': fileURLToPath(new URL('./packages/core/src/index.ts', import.meta.url)),
            '@huihuangex/canvas-vue': fileURLToPath(new URL('./packages/vue/src/index.ts', import.meta.url)),
            '@huihuangex/canvas-react': fileURLToPath(new URL('./packages/react/src/index.ts', import.meta.url))
        }
    },
    test: {
        include: ['packages/**/tests/**/*.spec.ts'],
        environment: 'node'
    }
});