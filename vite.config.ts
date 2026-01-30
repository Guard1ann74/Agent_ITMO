import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Загружаем переменные окружения. 
  // Третий аргумент '' позволяет загружать переменные без префикса VITE_
  const env = loadEnv(mode, '.', '');

  return {
    plugins: [react()],
    define: {
      // Это заменяет 'process.env.API_KEY' в коде на реальное значение ключа при сборке
      'process.env.API_KEY': JSON.stringify(env.API_KEY),
    },
  };
});