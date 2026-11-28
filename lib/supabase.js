// Cliente de Supabase Auth para el servidor (Server Actions): la sesión vive en cookies httpOnly.
// Los datos no pasan por aquí: coco consulta la base directo con pg (lib/db.js).
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';

export async function supabaseServidor() {
  const almacen = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll: (lista) => {
        for (const { name, value, options } of lista) almacen.set(name, value, options);
      },
    },
  });
}
