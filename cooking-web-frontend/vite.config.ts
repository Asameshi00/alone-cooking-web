import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [react()],
    server: {
        // CRA 時代と同じポートを使い、バックエンドの ALLOWED_ORIGINS や手順書を変えずに済むようにする
        port: 3000,
        strictPort: true,
        watch: {
            // Docker のボリューム越しではファイル変更を検知できないため、必要なときだけポーリングする
            usePolling: process.env.CHOKIDAR_USEPOLLING === 'true',
        },
    },
    preview: {
        port: 3000,
        strictPort: true,
    },
    test: {
        environment: 'jsdom',
        globals: true,
        setupFiles: './src/setupTests.ts',
    },
});
