/* Copia la app web a www/ para que Capacitor la meta dentro del APK.
   Uso: npm run web  (o npm run android:sync) */

const fs = require("fs");
const path = require("path");

const raiz = path.resolve(__dirname, "..");
const destino = path.join(raiz, "www");
const copiar = ["index.html", "manifest.webmanifest", "sw.js", "css", "js", "icons"];

fs.rmSync(destino, { recursive: true, force: true });
fs.mkdirSync(destino, { recursive: true });

for (const nombre of copiar) {
  const origen = path.join(raiz, nombre);
  if (!fs.existsSync(origen)) continue;
  fs.cpSync(origen, path.join(destino, nombre), { recursive: true });
}

console.log("App web copiada a www/");
