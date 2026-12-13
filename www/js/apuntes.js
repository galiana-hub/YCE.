/* =========================================================
   YCE — Apuntes
   ---------------------------------------------------------
   Subes los apuntes de una asignatura (texto pegado o un
   archivo .txt/.md) y YCE los convierte en:
     · un resumen visual con ideas clave y definiciones
     · un mapa conceptual
     · tarjetas para memorizar
     · un test para comprobar lo aprendido
   Todo se calcula en el teléfono, sin internet y sin cuenta.
   ========================================================= */

/* Palabras que no aportan nada al resumen */
const STOPWORDS_APUNTES = new Set((
  "a al algo algun alguna algunas alguno algunos ante antes aquel aquella aquellas aquello aquellos aqui asi " +
  "bajo bastante bien cada casi como con contra cual cuales cuando de del demas dentro desde donde dos durante " +
  "e el ella ellas ello ellos en encima entonces entre era eran eres es esa esas ese eso esos esta estaba estan " +
  "este esto estos estoy fin fue fueron ha habia han hasta hay incluso ir junto la las le les lo los mas me " +
  "mediante menos mi mientras misma mismo mucha muchas mucho muchos muy nada ni no nos nosotros nueva nuevo o " +
  "otra otras otro otros para pero poco por porque puede pueden pues que quien quienes se sea segun ser si sido " +
  "siempre sin sobre sola solo son su sus tal tambien tan tanto te tener tiene tienen todo todos tras tu tus " +
  "un una unas uno unos usted ustedes va vamos van varias varios ver y ya yo"
).split(/\s+/));

/* Palabras comodín que no aportan al resumen */
["encargado", "encargada", "encargan", "distinto", "distinta", "distintos", "distintas", "diferente", "diferentes",
  "ocurre", "ocurren", "produce", "producen", "utiliza", "utilizan", "forma", "forman", "contiene", "contienen",
  "obtiene", "obtienen", "obtener", "hace", "hacen", "realiza", "realizan", "depende", "deja", "dejan", "crece",
  "crecen", "fabrica", "fabrican", "capta", "absorbe", "transforma", "resume", "distinguen", "encuentra",
  "encuentran", "permite", "permiten", "considerado", "considerada", "través", "vez", "veces",
  "baso", "basada", "basado", "basa", "basan", "caracterizo", "permitio", "concentraron", "provoco",
  "trajo", "gano", "empezo", "tuvo", "depender", "depende",
  "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"]
  .forEach((p) => STOPWORDS_APUNTES.add(p));

/* Estado de la sección (se pierde al cerrar la app, como el resto de vistas) */
let apVisto = "";
let apPestana = "resumen";
let apTarjetaIdx = 0;
let apTarjetaVolteada = false;
let apTestIdx = 0;
let apTestElegida = null;
let apTestComprobada = false;
let apTestAciertos = 0;
let apTestHechas = 0;

/* Texto corto para las etiquetas del mapa */
function apRecortar(texto, max) {
  const t = String(texto || "");
  return t.length > max ? t.slice(0, max - 1).trim() + "…" : t;
}

/* =========================================================
   1. LEER LOS APUNTES
   ========================================================= */

/* Palabras que ya están en singular aunque acaben en "s" */
const AP_SIN_PLURAL = new Set([
  "lunes", "martes", "miercoles", "jueves", "viernes", "autobus", "compas", "anis",
  "gratis", "atlas", "virus", "campus", "caos", "dios", "dos", "tres", "seis", "diez", "pais", "mes",
]);

/* Une "células" con "célula" para no repetir el mismo concepto */
function apNorm(bruto) {
  let n = quitarTildes(bruto).toLowerCase();
  if (n.length > 5 && n.endsWith("s") && !n.endsWith("sis") && !AP_SIN_PLURAL.has(n)) n = n.slice(0, -1);
  return n;
}

function apTokens(texto) {
  const lista = [];
  const re = /[\p{L}][\p{L}\p{N}-]{2,}/gu;
  let m;
  while ((m = re.exec(String(texto || "")))) {
    const bruto = m[0];
    const norm = apNorm(bruto);
    if (norm.length < 3 || STOPWORDS_APUNTES.has(norm)) continue;
    lista.push({ norm, bruto });
  }
  return lista;
}

function apOraciones(texto) {
  const oraciones = [];
  const parrafos = String(texto || "").replace(/\r/g, "").split(/\n{2,}/);

  for (const parrafo of parrafos) {
    const plano = parrafo.replace(/\s+/g, " ").trim();
    if (!plano) continue;
    const partes = plano.split(/(?<=[.!?;:])\s+(?=[A-ZÁÉÍÓÚÜÑ¿¡0-9"«(])|(?<=[.!?])\s+/);
    for (let s of partes) {
      s = s.trim();
      if (s.length < 20) continue;
      if (s.length > 400) {
        let resto = s;
        while (resto.length > 400) {
          let corte = resto.lastIndexOf(",", 380);
          if (corte < 200) corte = resto.lastIndexOf(" ", 380);
          if (corte <= 0) break;
          oraciones.push(resto.slice(0, corte + 1).trim());
          resto = resto.slice(corte + 1).trim();
        }
        if (resto.length >= 20) oraciones.push(resto);
      } else {
        oraciones.push(s);
      }
    }
  }

  if (!oraciones.length) {
    return String(texto || "").split(/\n+/).map((s) => s.trim()).filter((s) => s.length >= 20);
  }
  return oraciones.slice(0, 600);
}

function apFrecuencias(oraciones) {
  const mapa = new Map();
  for (const o of oraciones) {
    for (const { norm, bruto } of apTokens(o)) {
      const previo = mapa.get(norm);
      if (previo) {
        previo.n++;
        if (bruto.length < previo.forma.length || (bruto.length === previo.forma.length && /^[A-ZÁÉÍÓÚÜÑ]/.test(bruto) && !/^[A-ZÁÉÍÓÚÜÑ]/.test(previo.forma))) {
          previo.forma = bruto;
        }
      } else {
        mapa.set(norm, { n: 1, forma: bruto });
      }
    }
  }
  return mapa;
}

function apPuntuarOracion(oracion, freq, i = 99) {
  const palabras = apTokens(oracion);
  if (!palabras.length) return 0;
  let suma = 0;
  const vistas = new Set();
  for (const { norm } of palabras) {
    if (vistas.has(norm)) continue;
    vistas.add(norm);
    suma += Math.log(1 + (freq.get(norm)?.n || 0));
  }
  let puntos = suma / Math.sqrt(palabras.length + 3);
  if (/(es|son|consiste|significa|se define|porque|por lo tanto|en resumen|importante|clave|principal)/i.test(oracion)) puntos += 0.8;
  if (/^\s*(en resumen|conclusi|por lo tanto|en definitiva)/i.test(oracion)) puntos += 0.6;
  if (oracion.length > 60 && oracion.length < 240) puntos += 0.25;
  if (i < 2) puntos += 0.7;   // la primera frase suele presentar el tema
  return puntos;
}

function apElegirIdeas(oraciones, freq, max = 8) {
  if (!oraciones.length) return [];
  const puntuadas = oraciones.map((o, i) => ({ o, i, p: apPuntuarOracion(o, freq, i) }));
  const objetivo = Math.min(max, Math.max(4, Math.round(oraciones.length * 0.35)));
  const elegidas = [];
  const usadas = [];

  for (const cand of [...puntuadas].sort((a, b) => b.p - a.p)) {
    if (elegidas.length >= objetivo) break;
    const pal = new Set(apTokens(cand.o).map((t) => t.norm));
    const repetida = usadas.some((u) => {
      const inter = [...pal].filter((x) => u.has(x)).length;
      return inter / Math.max(1, Math.min(pal.size, u.size)) > 0.55;
    });
    if (repetida) continue;
    usadas.push(pal);
    elegidas.push(cand);
  }

  return elegidas.sort((a, b) => a.i - b.i).map((x) => x.o);
}

function apTerminos(freq, max = 12) {
  const lista = [...freq.entries()]
    .map(([norm, v]) => ({ norm, nombre: v.forma, n: v.n }))
    .sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre, "es"));
  const repetidos = lista.filter((t) => t.n >= 2);
  const base = (repetidos.length >= 5 ? repetidos : lista).slice(0, max + 4);

  /* "célula" y "celular" son la misma familia: deja la forma corta */
  return base
    .filter((t) => !base.some((v) => v !== t && v.norm.length < t.norm.length && t.norm.startsWith(v.norm) && t.norm.length - v.norm.length <= 4))
    .slice(0, max);
}

function apMapa(titulo, terminos, oraciones) {
  const ramas = terminos.slice(0, 5).map((t) => {
    const relacionadas = new Map();
    for (const o of oraciones) {
      const norms = new Set(apTokens(o).map((x) => x.norm));
      if (!norms.has(t.norm)) continue;
      for (const otro of terminos) {
        if (otro.norm === t.norm || !norms.has(otro.norm)) continue;
        relacionadas.set(otro.norm, (relacionadas.get(otro.norm) || 0) + 1);
      }
    }
    const hijos = [...relacionadas.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([norm]) => terminos.find((x) => x.norm === norm)?.nombre || norm);
    return { nombre: t.nombre, hijos };
  });
  return { centro: apRecortar(titulo || "Tema", 30), ramas };
}

function apDefiniciones(oraciones, max = 5) {
  const salida = [];
  const vistos = new Set();
  const re = /^(.{2,70}?)\s+(?:es|son|se define como|consiste en|significa|se refiere a|hace referencia a)\s+(.{15,240})$/i;

  for (const o of oraciones) {
    const m = o.match(re);
    if (!m) continue;
    let termino = m[1].replace(/^(la|el|los|las|un|una|unos|unas)\s+/i, "").replace(/[.,;:]$/, "").trim();
    if (termino.length < 2 || termino.length > 60) continue;
    if (termino.split(/\s+/).length > 5 || /[,;]/.test(termino)) continue;
    const k = normMateria(termino);
    if (vistos.has(k)) continue;
    vistos.add(k);
    salida.push({ termino: mayuscula(termino), definicion: mayuscula(m[2].trim()) });
    if (salida.length >= max) break;
  }
  return salida;
}

function apTarjetas(ideas, definiciones, terminos, oraciones, freq, max = 12) {
  const cartas = [];
  const vistos = new Set();
  const meter = (p, r) => {
    if (cartas.length >= max) return;
    const k = (normMateria(p) + "|" + normMateria(r)).slice(0, 140);
    if (vistos.has(k)) return;
    vistos.add(k);
    cartas.push({ p, r });
  };

  for (const d of definiciones) meter(`¿Qué es «${d.termino}»?`, d.definicion);

  for (const t of terminos) {
    const o = ideas.find((x) => apTokens(x).some((y) => y.norm === t.norm));
    if (o) meter(`¿Qué idea va con «${t.nombre}»?`, o);
  }

  for (const idea of ideas) {
    const tokensIdea = apTokens(idea);
    const pals = [...new Set(tokensIdea.map((x) => x.norm))];
    if (!pals.length) continue;
    const clave = pals.sort((a, b) => (freq.get(b)?.n || 0) - (freq.get(a)?.n || 0))[0];
    const forma = (tokensIdea.find((x) => x.norm === clave) || {}).bruto || freq.get(clave)?.forma || clave;
    const pregunta = idea.replace(new RegExp(escapeRe(forma), "i"), "_____");
    if (pregunta !== idea) meter(pregunta, `Se completa con: ${forma}`);
  }

  return cartas;
}

function apTest(ideas, terminos, freq, max = 5) {
  const preguntas = [];
  const pool = terminos.map((t) => t.nombre);

  for (const idea of ideas) {
    if (preguntas.length >= max) break;
    const tokensIdea = apTokens(idea);
    const pals = [...new Set(tokensIdea.map((x) => x.norm))];
    if (!pals.length) continue;

    const clave = pals.sort((a, b) => (freq.get(b)?.n || 0) - (freq.get(a)?.n || 0))[0];
    const correcta = (tokensIdea.find((x) => x.norm === clave) || {}).bruto || freq.get(clave)?.forma || clave;
    const pregunta = idea.replace(new RegExp(escapeRe(correcta), "i"), "_____");
    if (pregunta === idea) continue;

    /* Distractores que no se parezcan demasiado a la respuesta buena */
    const kBuena = apNorm(correcta);
    const vistos = new Set([kBuena]);
    const otros = [];
    for (const x of pool) {
      const k = apNorm(x);
      if (vistos.has(k) || k.slice(0, 5) === kBuena.slice(0, 5)) continue;
      vistos.add(k);
      otros.push(x);
      if (otros.length === 3) break;
    }
    while (otros.length < 3) otros.push(["concepto", "ejemplo", "proceso", "idea"][otros.length % 4]);

    const opciones = [correcta, ...otros].sort(() => Math.random() - 0.5);
    preguntas.push({ pregunta, opciones, correcta });
  }
  return preguntas;
}

function apMnemotecnia(terminos) {
  const cortos = terminos.slice(0, 5).map((t) => t.nombre);
  if (!cortos.length) return { sigla: "", historia: "", terminos: [] };
  const sigla = cortos.map((n) => quitarTildes(n).charAt(0).toUpperCase()).join("");
  const historia = cortos.length >= 3
    ? `Imagina una escena exagerada: ${cortos[0]} entra en ${cortos[1]}, y dentro encuentra ${cortos[2]}${cortos[3] ? `; de ahí sale ${cortos[3]}` : ""}${cortos[4] ? ` y termina en ${cortos[4]}` : ""}. Cuanto más rara la imagen, mejor se recuerda.`
    : "";
  return { sigla, historia, terminos: cortos };
}

function apPlan(nTarjetas, nTest) {
  return [
    ["4 min", "Lee el resumen visual y subraya mentalmente las ideas clave."],
    ["5 min", "Tapa el resumen y recita las ideas en voz alta."],
    [`${Math.max(5, Math.ceil(nTarjetas * 0.7))} min`, `Repasa las ${nTarjetas} tarjetas hasta que salgan sin mirar.`],
    [`${Math.max(4, nTest)} min`, `Haz el test de ${nTest} preguntas y apunta tus fallos.`],
    ["Mañana", "Repite solo las tarjetas y preguntas que fallaste."],
  ];
}

function analizarApunte(texto, titulo, materia) {
  const oraciones = apOraciones(texto);
  const freq = apFrecuencias(oraciones);
  const terminos = apTerminos(freq, 12);
  const ideas = apElegirIdeas(oraciones, freq, 8);
  const definiciones = apDefiniciones(oraciones);
  const mapa = apMapa(titulo || materia || "Tema", terminos, oraciones);
  const tarjetas = apTarjetas(ideas, definiciones, terminos, oraciones, freq, 12);
  const test = apTest(ideas, terminos, freq, 5);

  return {
    ideas,
    terminos: terminos.map((t) => t.nombre),
    definiciones,
    mapa,
    tarjetas,
    test,
    mnemotecnia: apMnemotecnia(terminos),
    plan: apPlan(tarjetas.length, test.length),
    palabras: (String(texto).match(/\S+/g) || []).length,
  };
}

/* =========================================================
   2. PANTALLA
   ========================================================= */

function resumenApuntes() {
  const n = datos.apuntes.length;
  return { apuntes: n ? `${n} apunte${n > 1 ? "s" : ""} resumido${n > 1 ? "s" : ""}` : "Resúmenes para estudiar" };
}

function renderApuntes() {
  if (apVisto) {
    const a = datos.apuntes.find((x) => x.id === apVisto);
    if (a) {
      $("#sec-desc").textContent = a.materia ? `${a.materia} · resumen, mapa, tarjetas y test.` : "Resumen, mapa, tarjetas y test.";
      return htmlApunte(a);
    }
    apVisto = "";
  }

  $("#sec-desc").textContent = "Sube tus apuntes y YCE los convierte en resumen, mapa, tarjetas y test.";

  if (!datos.apuntes.length) {
    return `<div class="vacio">Todavía no hay apuntes.<br>Toca “Apunte”, pega el texto de una asignatura (o sube un .txt/.md) y YCE lo resume para estudiar.</div>`;
  }

  const lista = [...datos.apuntes].sort((a, b) => (b.creada || 0) - (a.creada || 0));
  return `
    <p class="grupo">Tus apuntes (${lista.length})</p>
    ${lista.map((a) => {
      const r = a.resumen || {};
      const nIdeas = (r.ideas || []).length;
      const nCartas = (r.tarjetas || []).length;
      return `
        <button class="item apunte-item" type="button" data-apunte-abrir="${a.id}">
          <span class="apunte-item__icono" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/><path d="M9 8h6"/></svg>
          </span>
          <span class="item__cuerpo">
            <span class="item__titulo">${esc(a.titulo)}</span>
            <span class="item__meta">
              ${a.materia ? `<span class="etiqueta">${esc(a.materia)}</span>` : ""}
              <span>${nIdeas} ideas · ${nCartas} tarjetas</span>
              <span>${fechaAmigable(claveFecha(new Date(a.creada || Date.now())))}</span>
            </span>
          </span>
          <span class="apunte-item__flecha" aria-hidden="true">→</span>
        </button>`;
    }).join("")}
    <p class="nota-pie">Se guardan solo en este teléfono, como todo lo demás.</p>`;
}

function htmlApunte(a) {
  const r = a.resumen || analizarApunte(a.texto || "", a.titulo, a.materia);
  const tabs = [["resumen", "Resumen"], ["mapa", "Mapa"], ["tarjetas", "Tarjetas"], ["test", "Test"]];
  const cuerpo = apPestana === "mapa" ? htmlMapaApunte(r)
    : apPestana === "tarjetas" ? htmlTarjetasApunte(r)
    : apPestana === "test" ? htmlTestApunte(r)
    : htmlResumenApunte(a, r);

  return `
    <div class="apunte-visor">
      <div class="apunte-barra">
        <button class="pill" type="button" data-apunte-volver>← Todos</button>
        <button class="pill" type="button" data-apunte-editar="${a.id}">Editar</button>
      </div>
      <header class="apunte-cab">
        ${a.materia ? `<span class="etiqueta">${esc(a.materia)}</span>` : ""}
        <h2 class="apunte-cab__titulo">${esc(a.titulo)}</h2>
        <p class="apunte-cab__meta">${r.palabras || 0} palabras · ${r.ideas.length} ideas · ${r.tarjetas.length} tarjetas</p>
      </header>
      <nav class="apunte-tabs" aria-label="Partes del apunte">
        ${tabs.map(([k, t]) => `<button class="filtro ${apPestana === k ? "is-on" : ""}" type="button" data-apunte-tab="${k}">${t}</button>`).join("")}
      </nav>
      <div class="apunte-cuerpo">${cuerpo}</div>
    </div>`;
}

function htmlResumenApunte(a, r) {
  const ideas = r.ideas.length
    ? `<ol class="ideas">${r.ideas.map((i) => `<li>${esc(i)}</li>`).join("")}</ol>`
    : `<div class="vacio">Pega un texto un poco más largo para sacar ideas clave.</div>`;

  const terminos = r.terminos.length
    ? `<div class="gustos">${r.terminos.map((t) => `<span class="etiqueta">${esc(t)}</span>`).join("")}</div>`
    : "";

  const definiciones = r.definiciones.length
    ? `<p class="grupo">Definiciones</p>${r.definiciones.map((d) => `<div class="definicion"><b>${esc(d.termino)}</b><span>${esc(d.definicion)}</span></div>`).join("")}`
    : "";

  const m = r.mnemotecnia || { sigla: "", historia: "", terminos: [] };
  const mnemo = m.sigla
    ? `<p class="grupo">Truco para memorizar</p>
       <div class="mnemo">
         <p class="mnemo__sigla">${esc(m.sigla)}</p>
         ${m.historia ? `<p class="mnemo__historia">${esc(m.historia)}</p>` : ""}
         <p class="ayuda">Sigla con las iniciales de tus conceptos clave: ${esc((m.terminos || []).join(" · "))}.</p>
       </div>`
    : "";

  return `
    <div class="resumen-hero">
      <p class="eyebrow"><span class="dot"></span>Resumen visual</p>
      <p class="resumen-hero__titulo">${esc(a.titulo)}</p>
      <p class="resumen-hero__meta">${r.ideas.length} ideas clave · ${r.terminos.length} conceptos · ${r.definiciones.length} definiciones</p>
    </div>

    <p class="grupo">Idea clave</p>
    ${ideas}

    ${terminos ? `<p class="grupo">Conceptos que más salen</p>${terminos}` : ""}
    ${definiciones}
    ${mnemo}

    <p class="grupo">Plan de estudio</p>
    <ol class="plan-estudio">
      ${(r.plan || []).map(([tiempo, texto]) => `<li><b>${esc(tiempo)}</b><span>${esc(texto)}</span></li>`).join("")}
    </ol>

    <button class="btn btn--ghost" type="button" data-apunte-exportar>Descargar resumen (.md)</button>`;
}

function svgMapa(mapa) {
  const W = 440, H = 360, cx = W / 2, cy = H / 2;
  const ramas = mapa.ramas || [];
  const n = Math.max(1, ramas.length);
  const partes = [];

  ramas.forEach((r, i) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const bx = cx + Math.cos(ang) * 110;
    const by = cy + Math.sin(ang) * 92;
    partes.push(`<line x1="${cx}" y1="${cy}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" class="mapa-linea"/>`);
    partes.push(`<g class="mapa-rama"><rect x="${(bx - 48).toFixed(1)}" y="${(by - 14).toFixed(1)}" width="96" height="28" rx="14"/><text x="${bx.toFixed(1)}" y="${(by + 4).toFixed(1)}">${esc(apRecortar(r.nombre, 14))}</text></g>`);

    r.hijos.forEach((hijo, j) => {
      const ang2 = ang + (j - (r.hijos.length - 1) / 2) * 0.34;
      const hx = cx + Math.cos(ang2) * 178;
      const hy = cy + Math.sin(ang2) * 150;
      partes.push(`<line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" class="mapa-linea mapa-linea--fina"/>`);
      partes.push(`<g class="mapa-hoja"><rect x="${(hx - 36).toFixed(1)}" y="${(hy - 11).toFixed(1)}" width="72" height="22" rx="11"/><text x="${hx.toFixed(1)}" y="${(hy + 3.5).toFixed(1)}">${esc(apRecortar(hijo, 11))}</text></g>`);
    });
  });

  partes.push(`<g class="mapa-centro"><rect x="${cx - 70}" y="${cy - 24}" width="140" height="48" rx="16"/><text x="${cx}" y="${cy + 5}">${esc(apRecortar(mapa.centro, 18))}</text></g>`);

  return `<svg viewBox="0 0 ${W} ${H}" class="mapa-svg" role="img" aria-label="Mapa conceptual de ${esc(mapa.centro)}">${partes.join("")}</svg>`;
}

function htmlMapaApunte(r) {
  return `
    <div class="mapa-contenedor">${svgMapa(r.mapa)}</div>
    <p class="ayuda">El centro es el tema; las ramas, los conceptos que más se repiten; las hojas, lo que aparece junto a ellos.</p>
    <button class="btn btn--ghost" type="button" data-apunte-exportar>Descargar resumen (.md)</button>`;
}

function htmlTarjetasApunte(r) {
  const n = r.tarjetas.length;
  if (!n) return `<div class="vacio">Este apunte no tiene suficientes frases para sacar tarjetas.<br>Prueba a añadir más texto.</div>`;

  const idx = ((apTarjetaIdx % n) + n) % n;
  const c = r.tarjetas[idx];

  return `
    <p class="apunte-progreso">Tarjeta ${idx + 1} de ${n}</p>
    <button class="tarjeta-estudio ${apTarjetaVolteada ? "is-volteada" : ""}" type="button" data-tarjeta-voltear>
      <span class="tarjeta-estudio__etiqueta">${apTarjetaVolteada ? "Respuesta" : "Pregunta"}</span>
      <span class="tarjeta-estudio__texto">${esc(apTarjetaVolteada ? c.r : c.p)}</span>
      <span class="tarjeta-estudio__pie">${apTarjetaVolteada ? "Toca para volver a la pregunta" : "Toca para ver la respuesta"}</span>
    </button>
    <div class="fila">
      <button class="btn btn--ghost" type="button" data-tarjeta-ir="-1">← Anterior</button>
      <button class="btn btn--ghost" type="button" data-tarjeta-ir="1">Siguiente →</button>
    </div>
    <p class="ayuda">Consejo: di la respuesta en voz alta antes de girar la tarjeta.</p>`;
}

function htmlTestApunte(r) {
  const total = r.test.length;
  if (!total) return `<div class="vacio">Este apunte no tiene suficientes frases para hacer un test.<br>Añade más texto y vuelve a crearlo.</div>`;

  if (apTestIdx >= total) {
    const pct = apTestHechas ? Math.round((apTestAciertos / apTestHechas) * 100) : 0;
    const mensaje = pct >= 80 ? "Lo tienes. Repasa mañana y listo." : pct >= 50 ? "Vas bien: apunta los fallos y repite solo esos." : "Toca repasar las tarjetas otra vuelta. Sin prisa.";
    return `
      <div class="test-final">
        <p class="test-final__nota">${apTestAciertos} / ${apTestHechas}</p>
        <p>${mensaje}</p>
        <button class="btn btn--primary" type="button" data-test-reiniciar>Repetir el test</button>
      </div>`;
  }

  const q = r.test[apTestIdx];
  const elegida = apTestElegida;
  const opciones = q.opciones.map((o, i) => {
    let clase = "";
    if (apTestComprobada) {
      if (o === q.correcta) clase = "is-ok";
      else if (i === elegida) clase = "is-mal";
    } else if (i === elegida) {
      clase = "is-on";
    }
    return `<button class="test-opcion ${clase}" type="button" data-test-opcion="${i}" ${apTestComprobada ? "disabled" : ""}>${esc(o)}</button>`;
  }).join("");

  const acierto = elegida != null && q.opciones[elegida] === q.correcta;
  const feedback = apTestComprobada
    ? `<p class="test-feedback ${acierto ? "is-ok" : "is-mal"}">${acierto ? "Correcto. Una menos." : `Casi. La respuesta era «${esc(q.correcta)}».`}</p>
       <button class="btn btn--primary" type="button" data-test-siguiente>${apTestIdx + 1 >= total ? "Ver resultado" : "Siguiente"}</button>`
    : `<button class="btn btn--primary" type="button" data-test-comprobar ${elegida == null ? "disabled" : ""}>Comprobar</button>`;

  return `
    <p class="apunte-progreso">Pregunta ${apTestIdx + 1} de ${total} · ${apTestAciertos} acierto${apTestAciertos === 1 ? "" : "s"}</p>
    <p class="test-pregunta">${esc(q.pregunta)}</p>
    <div class="test-opciones">${opciones}</div>
    ${feedback}`;
}

/* =========================================================
   3. FORMULARIO Y EXPORTAR
   ========================================================= */

function formApunte(id) {
  const existente = id ? datos.apuntes.find((x) => x.id === id) : null;
  const a = existente || { materia: "", titulo: "", texto: "" };

  abrirHoja({
    titulo: id ? "Editar apunte" : "Nuevo apunte",
    campos: `
      <label class="campo"><span>Asignatura (opcional)</span>
        <input type="text" name="materia" value="${esc(a.materia)}" list="lista-materias" placeholder="Ej: Biología" maxlength="40">
        <datalist id="lista-materias">${materiasConocidas().map((m) => `<option value="${esc(m)}">`).join("")}</datalist></label>
      <label class="campo"><span>Título</span>
        <input type="text" name="titulo" value="${esc(a.titulo)}" placeholder="Ej: Tema 4 — La célula" required maxlength="80"></label>
      <label class="campo"><span>Tus apuntes</span>
        <textarea name="texto" required maxlength="120000" placeholder="Pega aquí tus apuntes…">${esc(a.texto)}</textarea></label>
      <label class="campo"><span>O sube un archivo</span>
        <input type="file" id="apunte-archivo" accept=".txt,.md,.markdown,text/plain,text/markdown">
        <small class="ayuda">De momento .txt y .md. Para PDF o Word haría falta una librería extra.</small></label>
      <p class="ayuda">YCE saca las ideas clave, un mapa, tarjetas y un test. Todo se queda en tu teléfono.</p>
    `,
    alGuardar: (f) => {
      const titulo = f.get("titulo").trim();
      const texto = f.get("texto").trim();
      if (!titulo) return "Ponle un título al apunte.";
      if (texto.length < 40) return "Pega un poco más de texto (al menos unas frases).";
      const materia = canonMateria(f.get("materia"));
      const resumen = analizarApunte(texto, titulo, materia);
      if (id) {
        Object.assign(existente, { materia, titulo, texto, resumen });
      } else {
        const nuevo = { id: uid(), materia, titulo, texto, creada: Date.now(), resumen };
        datos.apuntes.unshift(nuevo);
        apVisto = nuevo.id;
      }
      apPestana = "resumen";
      apTarjetaIdx = 0;
      apTarjetaVolteada = false;
      apTestIdx = 0;
      apTestElegida = null;
      apTestComprobada = false;
      avisar("Apunte resumido. Ya puedes estudiarlo.");
    },
    alBorrar: id ? () => {
      datos.apuntes = datos.apuntes.filter((x) => x.id !== id);
      apVisto = "";
      avisar("Apunte borrado.");
    } : null,
  });
}

function exportarApunte(a) {
  const r = a.resumen || analizarApunte(a.texto || "", a.titulo, a.materia);
  const lineas = [
    `# ${a.titulo}`,
    a.materia ? `Asignatura: ${a.materia}` : "",
    "",
    "## Ideas clave",
    ...r.ideas.map((i, n) => `${n + 1}. ${i}`),
    "",
    "## Conceptos",
    r.terminos.join(" · "),
    "",
    "## Definiciones",
    ...r.definiciones.map((d) => `- **${d.termino}**: ${d.definicion}`),
    "",
    "## Tarjetas",
    ...r.tarjetas.map((c, n) => `${n + 1}. P: ${c.p}\n   R: ${c.r}`),
    "",
    "## Test",
    ...r.test.map((q, n) => `${n + 1}. ${q.pregunta}\n   Opciones: ${q.opciones.join(" / ")}\n   Respuesta: ${q.correcta}`),
    "",
    "## Plan de estudio",
    ...r.plan.map(([t, x]) => `- (${t}) ${x}`),
    "",
    "Hecho con YCE.",
  ].filter((l) => l !== null);

  const blob = new Blob([lineas.join("\n")], { type: "text/markdown;charset=utf-8" });
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(blob);
  enlace.download = `apunte-${normMateria(a.titulo).replace(/[^a-z0-9]+/g, "-").slice(0, 40) || "yce"}.md`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 2000);
  avisar("Resumen descargado.");
}

/* =========================================================
   4. CLICS Y ARRANQUE
   ========================================================= */

const SELECTORES_APUNTES = [
  "[data-apunte-abrir]", "[data-apunte-volver]", "[data-apunte-editar]", "[data-apunte-tab]", "[data-apunte-exportar]",
  "[data-tarjeta-voltear]", "[data-tarjeta-ir]", "[data-test-opcion]", "[data-test-comprobar]",
  "[data-test-siguiente]", "[data-test-reiniciar]",
].join(",");

function abrirApunte(id) {
  apVisto = id;
  apPestana = "resumen";
  apTarjetaIdx = 0;
  apTarjetaVolteada = false;
  apTestIdx = 0;
  apTestElegida = null;
  apTestComprobada = false;
  apTestAciertos = 0;
  apTestHechas = 0;
  refrescar();
  window.scrollTo(0, 0);
}

function clicApuntes(e) {
  const el = e.target.closest ? e.target.closest(SELECTORES_APUNTES) : null;
  if (!el) return;
  const d = el.dataset;
  const a = apVisto ? datos.apuntes.find((x) => x.id === apVisto) : null;
  const r = a ? (a.resumen || analizarApunte(a.texto || "", a.titulo, a.materia)) : null;

  if (d.apunteAbrir) {
    abrirApunte(d.apunteAbrir);
  } else if (d.apunteEditar) {
    formApunte(d.apunteEditar);
  } else if (el.hasAttribute("data-apunte-volver")) {
    apVisto = "";
    refrescar();
    window.scrollTo(0, 0);
  } else if (d.apunteTab) {
    apPestana = d.apunteTab;
    apTarjetaIdx = 0;
    apTarjetaVolteada = false;
    apTestIdx = 0;
    apTestElegida = null;
    apTestComprobada = false;
    apTestAciertos = 0;
    apTestHechas = 0;
    refrescar();
  } else if (el.hasAttribute("data-apunte-exportar")) {
    if (a) exportarApunte(a);
  } else if (el.hasAttribute("data-tarjeta-voltear")) {
    apTarjetaVolteada = !apTarjetaVolteada;
    refrescar();
  } else if (d.tarjetaIr) {
    const n = r ? r.tarjetas.length : 0;
    if (!n) return;
    apTarjetaIdx = (apTarjetaIdx + Number(d.tarjetaIr) + n) % n;
    apTarjetaVolteada = false;
    refrescar();
  } else if (d.testOpcion != null) {
    if (!apTestComprobada) {
      apTestElegida = Number(d.testOpcion);
      refrescar();
    }
  } else if (el.hasAttribute("data-test-comprobar")) {
    if (r && apTestElegida != null && !apTestComprobada) {
      apTestComprobada = true;
      apTestHechas++;
      const q = r.test[apTestIdx];
      if (q && q.opciones[apTestElegida] === q.correcta) apTestAciertos++;
      refrescar();
    }
  } else if (el.hasAttribute("data-test-siguiente")) {
    apTestIdx++;
    apTestElegida = null;
    apTestComprobada = false;
    refrescar();
  } else if (el.hasAttribute("data-test-reiniciar")) {
    apTestIdx = 0;
    apTestElegida = null;
    apTestComprobada = false;
    apTestAciertos = 0;
    apTestHechas = 0;
    refrescar();
  }
}

function iniciarApuntes() {
  document.addEventListener("click", clicApuntes);

  /* Leer el .txt/.md que subas y meterlo en la caja de texto */
  document.addEventListener("change", (e) => {
    if (e.target.id !== "apunte-archivo") return;
    const archivo = e.target.files && e.target.files[0];
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = () => {
      const caja = $("[name=texto]", $("#hoja-campos"));
      if (caja) {
        caja.value = String(lector.result || "").slice(0, 120000);
        caja.dispatchEvent(new Event("input", { bubbles: true }));
      }
      avisar(`Cargado: ${archivo.name}`);
    };
    lector.readAsText(archivo);
  });
}
