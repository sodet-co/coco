// Todo coco (páginas y API) exige haber entrado con un usuario de Supabase, salvo /login.
// getClaims renueva el token de acceso con el de refresco cuando está vencido y verifica su firma
// contra las llaves públicas del proyecto (JWKS): no basta con que exista la cookie.
import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const URL_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL;
const LLAVE_PUBLICA = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

async function usuarioDeLaSesion(peticion) {
  // Cookies renovadas por Supabase: van a la petición (para el resto del servidor) y a la respuesta
  const renovadas = [];
  const supabase = createServerClient(URL_SUPABASE, LLAVE_PUBLICA, {
    cookies: {
      getAll: () => peticion.cookies.getAll(),
      setAll: (lista) => {
        for (const { name, value } of lista) peticion.cookies.set(name, value);
        renovadas.push(...lista);
      },
    },
  });
  const { data, error } = await supabase.auth.getClaims();
  const claims = !error ? data?.claims : null;
  // Solo sesiones de usuarios: los tokens anónimos o de servicio no sirven para entrar
  const usuario = claims?.role === 'authenticated' && claims.sub && !claims.is_anonymous ? claims : null;
  return { usuario, renovadas };
}

export async function middleware(peticion) {
  if (!URL_SUPABASE || !LLAVE_PUBLICA) {
    return new Response('Falta configurar NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en las variables de entorno.', { status: 503 });
  }

  const { pathname, search } = peticion.nextUrl;
  const { usuario, renovadas } = await usuarioDeLaSesion(peticion);
  const conCookies = (respuesta) => {
    for (const { name, value, options } of renovadas) respuesta.cookies.set(name, value, options);
    return respuesta;
  };

  // El servidor sabe quién es el usuario por estos encabezados, que solo pone el middleware tras verificar
  // la firma (lib/usuario.js). Los que vengan del navegador se descartan.
  const encabezados = new Headers(peticion.headers);
  encabezados.delete('x-coco-usuario');
  encabezados.delete('x-coco-email');
  if (usuario) {
    encabezados.set('x-coco-usuario', usuario.sub);
    encabezados.set('x-coco-email', usuario.email ?? '');
  }
  const seguir = () => conCookies(NextResponse.next({ request: { headers: encabezados } }));

  if (pathname === '/login') {
    return usuario ? conCookies(NextResponse.redirect(new URL('/', peticion.url))) : seguir();
  }
  if (usuario) return seguir();

  if (pathname.startsWith('/api/')) {
    return conCookies(NextResponse.json({ error: 'Tu sesión terminó. Vuelve a entrar con tu correo y tu clave.' }, { status: 401 }));
  }
  const destino = new URL('/login', peticion.url);
  if (pathname !== '/') destino.searchParams.set('siguiente', pathname + search);
  return conCookies(NextResponse.redirect(destino));
}

// Los archivos estáticos (incluidos el logo y el ícono que muestra /login) no pasan por aquí
export const config = { matcher: '/((?!_next/static|_next/image|icon.svg|coco-palabra.svg|favicon.ico).*)' };
