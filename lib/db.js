import pg from 'pg';
import { CA_SUPABASE } from './ca-supabase.js';

// Con Supabase la conexión va cifrada y verificada contra su autoridad raíz. DATABASE_URL va sin
// sslmode: si lo trae, pg lo usa en vez de esta configuración.
const url = process.env.DATABASE_URL ?? '';
const ssl = /\.supabase\.(com|co)[:/]/.test(url) ? { ca: CA_SUPABASE, rejectUnauthorized: true } : undefined;

const globalParaPool = globalThis;
export const pool = globalParaPool.__poolCoco ??= new pg.Pool({ connectionString: url, ssl });
