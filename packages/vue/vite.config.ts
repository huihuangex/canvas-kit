import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [vue()],
    build: {
        lib: {
            entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
            formats: ['es'],
            fileName: 'index'
        },
        rollupOptions: {
            // 产物自包含：核心逻辑打进单文件，项目只安装 canvas-vue 即可；Vue/xyflow 由宿主提供
            external: ['vue', '@xyflow/vue']
        }
    }
});