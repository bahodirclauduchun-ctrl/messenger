import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { handleAssistant } from './server/assistant';

/** AI yordamchi uchun /api/assistant endpointi (dev va preview serverlarida). API kalit brauzerga chiqmaydi. */
function assistantApi(): Plugin {
  const mount = (middlewares: Connect.Server) => {
    middlewares.use('/api/assistant', (req, res) => void handleAssistant(req, res));
  };
  return {
    name: 'suhbat-assistant-api',
    configureServer: (server) => mount(server.middlewares),
    configurePreviewServer: (server) => mount(server.middlewares),
  };
}

export default defineConfig(({ mode }) => {
  // .env dagi ANTHROPIC_API_KEY ni server tomoniga yuklash (VITE_ prefiksi yo'q — brauzerga tushmaydi)
  const env = loadEnv(mode, process.cwd(), 'ANTHROPIC_');
  for (const [key, value] of Object.entries(env)) process.env[key] ??= value;

  return {
    plugins: [react(), tailwindcss(), assistantApi()],
  };
});
