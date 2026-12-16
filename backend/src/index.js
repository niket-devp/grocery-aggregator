import 'dotenv/config';
import { createApp } from './app.js';
import { getEnvConfig } from './config/env.js';
import { isSupabaseConfigured } from './config/supabase.js';

const { port } = getEnvConfig();
const app = createApp();

app.listen(port, () => {
  console.log(`FreshCart API server running on http://localhost:${port}`);
  if (!isSupabaseConfigured()) {
    console.warn(
      'Supabase env vars missing in backend/.env. Copy backend/.env.example -> backend/.env and add your Supabase credentials.'
    );
  }
});
