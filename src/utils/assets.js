export function resolveAssetUrl(url, fallback = '') {
  const value = url || fallback;
  if (!value) return '';
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  const base = import.meta.env.BASE_URL || '/';
  return `${base}${value.replace(/^\/+/, '')}`;
}
