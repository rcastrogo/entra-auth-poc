import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3000,
    // Solo para `npm run dev` fuera de Docker: /api/* -> FastAPI (sin CORS)
    proxy: { '/api': 'http://localhost:8000' },
  },
});
