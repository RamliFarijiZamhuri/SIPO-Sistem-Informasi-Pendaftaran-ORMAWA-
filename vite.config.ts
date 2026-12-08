import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true; otherwise ignore SQLite/WAL & server files
      // so database writes (e.g. login audit log) never trigger an unwanted browser full-reload.
      watch:
        process.env.DISABLE_HMR === 'true'
          ? null
          : {
              ignored: [
                '**/*.sqlite',
                '**/*.sqlite-wal',
                '**/*.sqlite-shm',
                '**/*.sqlite-journal',
                '**/*.db',
                '**/superadmin_config.json',
                '**/server/**',
                '**/dist/**',
              ],
            },
    },
  };
});
