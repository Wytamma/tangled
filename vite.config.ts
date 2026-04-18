import { defineConfig } from 'vite';

const repositoryName = 'tangled';

export default defineConfig({
  base: process.env.NODE_ENV === 'production' ? `/${repositoryName}/` : '/',
});
