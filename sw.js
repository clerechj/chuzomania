/* Chuzomanía: permite abrir la app sin internet. Va en la misma carpeta que la página de la app.
   Con señal siempre se usa la versión publicada; la copia del celular solo se usa si no hay señal.
   Nunca toca las ventas ni la base de datos. */
const CACHE = 'chuzomania-app-v1';
self.addEventListener('install', ()=>self.skipWaiting());
self.addEventListener('activate', e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message', e=>{
  // la app avisa qué página es, para dejarla guardada desde la primera visita
  if(e.data && e.data.guardar) e.waitUntil(fetch(e.data.guardar, {cache:'no-cache'}).then(r=>guardar(clave(e.data.guardar), r)).catch(()=>{}));
});
function clave(url){ const u = new URL(url); return u.origin + u.pathname; }
async function guardar(k, r){
  if(r && r.ok && !r.redirected) await (await caches.open(CACHE)).put(k, r.clone());
}
async function pagina(e){
  const k = clave(e.request.url), c = await caches.open(CACHE);
  const red = fetch(e.request).then(async r=>{ if(r.ok) await guardar(k, r); return r; });
  e.waitUntil(red.catch(()=>{}));
  const copia = await c.match(k);
  if(!copia) return red;
  // con señal muy mala no se espera más de 5 segundos
  const espera = new Promise(res=>setTimeout(()=>res(null), 5000));
  try{ const r = await Promise.race([red, espera]); return (r && r.status<500) ? r : copia; }catch(err){ return copia; }
}
async function letras(e){
  const c = await caches.open(CACHE), m = await c.match(e.request);
  if(m) return m;
  const r = await fetch(e.request);
  if(r.ok || r.type==='opaque') await c.put(e.request, r.clone());
  return r;
}
self.addEventListener('fetch', e=>{
  if(e.request.method!=='GET') return;
  const h = new URL(e.request.url).hostname;
  if(e.request.mode==='navigate') e.respondWith(pagina(e));
  else if(h==='fonts.googleapis.com' || h==='fonts.gstatic.com') e.respondWith(letras(e));
});
