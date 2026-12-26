declare global {
  interface Window { everestOffline?: Record<string, string> }
}

// Inline demo only. The normal build uses the local HTTP server.
const assets = new Map<string,string>();
export function localAsset(url: string): string {
  const bundle = window.everestOffline;
  if (!bundle || url.startsWith('blob:') || url.startsWith('data:')) return url;
  const key = url.startsWith('/') ? url : new URL(url, document.baseURI).pathname;
  if (!Object.hasOwn(bundle, key)) return url;
  const cached = assets.get(key);
  if (cached) return cached;
  const b = Uint8Array.from(atob(bundle[key]), c => c.charCodeAt(0));
  const type = key.endsWith('.webp') ? 'image/webp' : key.endsWith('.png') ? 'image/png' : 'image/jpeg';
  const src = URL.createObjectURL(new Blob([b], {type}));
  assets.set(key, src);
  return src;
}
