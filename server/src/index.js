import 'dotenv/config';
import { createApp } from './app.js';
import { isSupabaseConfigured } from './config/supabase.js';

const PORT = Number(process.env.PORT) || 5000;
const app = createApp();

app.listen(PORT, () => {
  console.log(`FreshCart API server running on http://localhost:${PORT}`);
  if (!isSupabaseConfigured()) {
    console.warn(
      'Supabase env vars missing in server/.env. Copy server/.env.example -> server/.env and add your Supabase credentials.'
    );
  }
});
