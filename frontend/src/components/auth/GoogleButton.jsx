
import { useEffect, useRef } from 'react';
import { googleClientId } from '@/authConfig';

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