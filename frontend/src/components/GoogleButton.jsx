import { useEffect, useRef } from 'react';
import { googleClientId } from '../authConfig';

const GSI_SRC = 'https://accounts.google.com/gsi/client';

/**
 * Botón "Sign in with Google" (Google Identity Services).
 *
 * Qué pasa por dentro:
 *  1. Cargamos el script de Google.
 *  2. initialize({client_id, callback}) y renderButton() pintan el botón (un iframe de Google).
 *  3. Al elegir cuenta, Google llama a `callback` con { credential } -> es un ID token (JWT firmado por Google).
 *  4. Se lo pasamos a onCredential, que lo manda al backend (POST /api/auth/google).
 *
 * No hay redirect ni client secret. Google comprueba que el ORIGEN de la página
 * (http://localhost:3000) esté en "Authorized JavaScript origins".
 */
export default function GoogleButton({ onCredential }) {
  const ref = useRef(null);
  const cb = useRef(onCredential);
  cb.current = onCredential; // siempre la última versión del callback

  useEffect(() => {
    function init() {
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: (resp) => cb.current(resp.credential),
      });
      window.google.accounts.id.renderButton(ref.current, {
        theme: 'outline', size: 'large', text: 'signin_with', width: 320,
      });
    }

    if (window.google?.accounts?.id) {
      init();
      return;
    }
    let script = document.querySelector(`script[src="${GSI_SRC}"]`);
    if (!script) {
      script = document.createElement('script');
      script.src = GSI_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener('load', init);
    return () => script.removeEventListener('load', init);
  }, []);

  return <div ref={ref} className="mt-3 flex justify-center" />;
}
