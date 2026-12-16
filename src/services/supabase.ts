import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const URL_SUPABASE = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const CLAVE_PUBLICA =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_KEY ||
  '';

let cliente: SupabaseClient | null = null;

export function supabaseConfigurado(): boolean {
  return URL_SUPABASE.startsWith('https://') && CLAVE_PUBLICA.length > 0;
}

/**
 * Devuelve el cliente de Supabase, creándolo una sola vez.
 * La sesión de autenticación de la app continúa gestionada por SQLite.
 */
export function obtenerSupabase(): SupabaseClient {
  if (!supabaseConfigurado()) {
    throw new Error('Falta configurar Supabase: revisa las variables EXPO_PUBLIC_* del archivo .env.');
  }

  if (!cliente) {
    cliente = createClient(URL_SUPABASE, CLAVE_PUBLICA, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  return cliente;
}
