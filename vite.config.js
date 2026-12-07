import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site from /LeagueLore/.
export default defineConfig({
  base: '/LeagueLore/',
  plugins: [react()],
});
