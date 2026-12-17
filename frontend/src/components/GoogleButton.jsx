// import { useEffect, useRef } from 'react';
// import { googleClientId } from '../authConfig';

// const GSI_SRC = 'https://accounts.google.com/gsi/client';

// /**
//  * Botón "Sign in with Google" (Google Identity Services).
//  *
//  * Qué pasa por dentro:
//  *  1. Cargamos el script de Google.
//  *  2. initialize({client_id, callback}) y renderButton() pintan el botón (un iframe de Google).
//  *  3. Al elegir cuenta, Google llama a `callback` con { credential } -> es un ID token (JWT firmado por Google).
//  *  4. Se lo pasamos a onCredential, que lo manda al backend (POST /api/auth/google).
//  *
//  * No hay redirect ni client secret. Google comprueba que el ORIGEN de la página
//  * (http://localhost:3000) esté en "Authorized JavaScript origins".
//  */
// export default function GoogleButton({ onCredential }) {
//   const ref = useRef(null);
//   const cb = useRef(onCredential);
//   cb.current = onCredential;

//   useEffect(() => {
//     function init() {
//       window.google.accounts.id.initialize({
//         client_id: googleClientId,
//         callback: (resp) => cb.current(resp.credential),
//       });
//       window.google.accounts.id.renderButton(ref.current, {
//         theme: 'outline', size: 'large', text: 'signin_with', width: 320,
//       });
//     }

//     if (window.google?.accounts?.id) {
//       init();
//       return;
//     }
//     let script = document.querySelector(`script[src="${GSI_SRC}"]`);
//     if (!script) {
//       script = document.createElement('script');
//       script.src = GSI_SRC;
//       script.async = true;
//       document.head.appendChild(script);
//     }
//     script.addEventListener('load', init);
//     return () => script.removeEventListener('load', init);
//   }, []);

//   return <div ref={ref} className="mt-3 flex justify-center" />;
// }


import { useEffect, useRef } from 'react';
import { googleClientId } from '../authConfig';

const GSI_SRC = 'https://accounts.google.com/gsi/client';
let gsiPromise;
const loadGsi = () =>
  (gsiPromise ??= new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve(window.google.accounts.id);
    const script = document.createElement('script');
    script.src = GSI_SRC;
    script.async = true;
    script.onload = () => resolve(window.google.accounts.id);
    script.onerror = () => {
      gsiPromise = undefined; // permite reintentar
      reject(new Error('No se pudo cargar Google Identity Services'));
    };
    document.head.appendChild(script);
  }));

const DEFAULTS = { theme: 'outline', size: 'large', text: 'signin_with' };

/**
 * Botón "Sign in with Google".
 * Las opciones de renderButton se pasan como props:
 *   <GoogleButton onCredential={fn} theme="filled_blue" shape="pill" text="continue_with" />
 * Opciones: type, theme, size, text, shape, logo_alignment, width (200-400), locale.
 * Si no se indica `width`, se adapta al ancho del contenedor.
 */
export default function GoogleButton({ onCredential, className = 'flex justify-center', ...options }) {
  const ref = useRef(null);
  const cb = useRef(onCredential);
  cb.current = onCredential;

  const optionsKey = JSON.stringify(options); // vuelve a pintar solo si cambian las opciones

  useEffect(() => {
    let cancelled = false;

    loadGsi()
      .then((gsi) => {
        if (cancelled || !ref.current) return;
        gsi.initialize({
          client_id: googleClientId,
          callback: (resp) => cb.current(resp.credential),
        });
        const width = Math.min(400, Math.max(200, ref.current.offsetWidth));
        ref.current.replaceChildren(); // evita duplicar el botón al repintar
        gsi.renderButton(ref.current, { ...DEFAULTS, width, ...JSON.parse(optionsKey) });
      })
      .catch((err) => console.error('[GOOGLE]', err));

    return () => { cancelled = true; };
  }, [optionsKey]);

  return <div ref={ref} className={className} />;
}