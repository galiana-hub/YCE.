/* =========================================================
   YCE — service worker
   ---------------------------------------------------------
   Guarda una copia de la app en el teléfono para que abra
   sin internet. Cuando hay internet, siempre baja la última
   versión (así no te quedas con una app vieja).
   ========================================================= */

const VERSION = "yce-v6";

const ARCHIVOS = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./js/libre.js",
  "./js/extras.js",
  "./js/apuntes.js",
  "./js/app.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
];

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(ARCHIVOS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (evento) => {
  const peticion = evento.request;
  if (peticion.method !== "GET") return;

  evento.respondWith(
    fetch(peticion)
      .then((respuesta) => {
        const copia = respuesta.clone();
        caches.open(VERSION).then((cache) => cache.put(peticion, copia)).catch(() => {});
        return respuesta;
      })
      .catch(() =>
        caches.match(peticion).then((guardada) => guardada || caches.match("./index.html"))
      )
  );
});

/* Al tocar una notificación, abre (o trae al frente) la app */
self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  evento.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ventanas) => {
      if (ventanas.length) return ventanas[0].focus();
      return self.clients.openWindow("./");
    })
  );
});
