import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [react()],
    build: {
        lib: {
            entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
            formats: ['es'],
            fileName: 'index'
        },
        rollupOptions: {
            // 产物自包含：核心逻辑打进单文件；React / xyflow 由宿主提供
            external: ['react', 'react-dom', 'react/jsx-runtime', '@xyflow/react']
        }
    }
});