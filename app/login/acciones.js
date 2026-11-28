'use server';
// Entrar y salir corren en el servidor: así el token de refresco queda en una cookie httpOnly
import { redirect } from 'next/navigation';
import { supabaseServidor } from '@/lib/supabase.js';

// Por código de error de Supabase Auth: invalid_credentials sirve tanto si el correo no existe como si la clave está mal
const MENSAJES = {
  invalid_credentials: 'El correo o la clave no coinciden. Revísalos e intenta de nuevo.',
  email_not_confirmed: 'Ese correo todavía no está verificado. Pide a quien administra coco que lo active.',
  over_request_rate_limit: 'Demasiados intentos. Espera un momento y vuelve a intentar.',
  user_banned: 'Ese usuario está bloqueado. Pide a quien administra coco que lo revise.',
};

// Solo se vuelve a rutas internas: evita que ?siguiente= mande a otro sitio
const destinoSeguro = (v) => (typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') && !v.startsWith('/\\') ? v : '/');

export async function iniciarSesion(_estado, form) {
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const password = String(form.get('password') ?? '');
  if (!email || !password) return { error: 'Escribe tu correo y tu clave.', email };

  const supabase = await supabaseServidor();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data?.user) {
    const mensaje = MENSAJES[error?.code] ?? (error?.status === 429 ? MENSAJES.over_request_rate_limit : null);
    if (mensaje) return { error: mensaje, email };
    return { error: `No se pudo entrar${error?.message ? `: ${error.message}` : ''}. Intenta de nuevo en un momento.`, email };
  }
  redirect(destinoSeguro(form.get('siguiente')));
}

export async function cerrarSesion() {
  const supabase = await supabaseServidor();
  await supabase.auth.signOut();
  redirect('/login');
}
