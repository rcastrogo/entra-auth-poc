export function Show({ when, children, fallback = null }) {
  return Boolean(when) ? children : fallback;
}