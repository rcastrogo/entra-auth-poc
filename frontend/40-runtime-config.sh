#!/bin/sh
# Se ejecuta al arrancar el contenedor (antes de nginx): genera /config.js
set -e
cat > /usr/share/nginx/html/config.js <<EOF
window.RUNTIME_CONFIG = {
  VITE_MICROSOFT_CLIENT_ID: "${ENTRA_CLIENT_ID}",
  VITE_MICROSOFT_TENANT_ID: "${ENTRA_TENANT_ID}",
  VITE_GOOGLE_CLIENT_ID: "${GOOGLE_CLIENT_ID}"
};
EOF
