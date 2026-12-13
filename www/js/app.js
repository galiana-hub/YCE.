/* =========================================================
   YCE — el cerebro de la app
   ---------------------------------------------------------
   Partes (en este orden):
     1. Utilidades
     2. Datos: guardar y cargar en el teléfono
     3. Planificador: acomoda tareas en los huecos libres
     4. Pantalla AHORA
     5. Secciones: Hoy, Semana, Horario, Tareas, Tiempo libre, Recordatorios
     6. Formularios (la hoja que sube desde abajo)
     7. Recordatorios y avisos
     8. Navegación y arranque

   La app usa el "#" de la dirección (por ejemplo #menu).
   Eso hace que el botón "atrás" del teléfono funcione solo.
   ========================================================= */

const $  = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------- Ajustes fáciles de cambiar ---------- */

const DURACION_SPLASH = 1500;     // cuánto dura el logo (ms)
let DIA_INICIO = 8 * 60;        // a partir de qué hora se planifican tareas (08:00)
let DIA_FIN    = 23 * 60;       // hasta qué hora (23:00)
const HUECO_MINIMO = 10;          // huecos más cortos que esto se ignoran (min)
const DIAS_PARADA = 3;            // "esto lleva días parado" a partir de N días

const NOMBRES_DIA = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const ORDEN_DIAS  = [1, 2, 3, 4, 5, 6, 0]; // la semana empieza en lunes
const URGENCIAS   = { 1: "Tranqui", 2: "Normal", 3: "Urgente" };

/* =========================================================
   1. UTILIDADES
   ========================================================= */

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/* Evita que un texto raro rompa la página */
function esc(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

/* "2026-10-29" a partir de una fecha (hora local) */
function claveFecha(fecha) {
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, "0");
  const d = String(fecha.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function fechaDesdeClave(clave) {
  const [y, m, d] = clave.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function sumarDias(fecha, n) {
  const f = new Date(fecha);
  f.setDate(f.getDate() + n);
  return f;
}

function diasEntre(a, b) {
  const una = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const otra = new Date(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((otra - una) / 86400000);
}

/* "14:30" -> 870 minutos */
function aMinutos(hhmm) {
  const [h, m] = String(hhmm || "0:0").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/* 870 -> "14:30" */
function aHora(minutos) {
  const total = ((Math.round(minutos) % 1440) + 1440) % 1440;
  return String(Math.floor(total / 60)).padStart(2, "0") + ":" + String(total % 60).padStart(2, "0");
}

/* 95 -> "1 h 35 min" */
function duracionTexto(min) {
  min = Math.round(min);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}

function minutosAhora() {
  const a = new Date();
  return a.getHours() * 60 + a.getMinutes();
}

const fmtDiaLargo = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long" });
const fmtDiaCorto = new Intl.DateTimeFormat("es-ES", { weekday: "short", day: "numeric", month: "short" });
const fmtHora     = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit" });

/* "hoy", "mañana", "vie 31 oct"... */
function fechaAmigable(clave) {
  if (!clave) return "";
  const n = diasEntre(new Date(), fechaDesdeClave(clave));
  if (n === 0) return "hoy";
  if (n === 1) return "mañana";
  if (n === -1) return "ayer";
  if (n < 0) return `hace ${-n} días`;
  if (n < 7) return `en ${n} días`;
  return fmtDiaCorto.format(fechaDesdeClave(clave));
}

/* Aviso pequeño abajo de la pantalla */
let temporizadorToast;
function avisar(mensaje) {
  const toast = $("#toast");
  toast.textContent = mensaje;
  toast.classList.add("is-visible");
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(() => toast.classList.remove("is-visible"), 3200);
}

/* =========================================================
   2. DATOS — se guardan en el teléfono (localStorage)
   ========================================================= */

const CLAVE_DATOS = "yce-datos-v1";

function datosVacios() {
  return {
    tareas: [], bloques: [], recordatorios: [],
    examenes: [],    // exámenes con fecha
    repetidas: [],   // tareas que se repiten cada semana
    volcado: [],     // apuntes sueltos para ordenar después
    logros: [],      // tareas terminadas (para racha y progreso)
    sesiones: [],    // sesiones de foco
    generadas: {},   // para no crear dos veces la misma tarea automática
    libre: libreVacio(),   // gustos y ratos libres
    apuntes: [],     // apuntes resumidos para estudiar
    avisosEnviados: {},    // para no repetir el mismo aviso
    ajustes: ajustesPorDefecto(),
  };
}

function cargar() {
  try {
    const crudo = localStorage.getItem(CLAVE_DATOS);
    if (!crudo) return datosVacios();
    const d = JSON.parse(crudo);
    return normalizarDatos(d);
  } catch (error) {
    return datosVacios();
  }
}

/* Completa lo que falte (sirve para copias y datos de versiones anteriores) */
function normalizarDatos(d) {
  const r = { ...datosVacios(), ...d };
  r.ajustes = { ...ajustesPorDefecto(), ...(d && d.ajustes) };
  r.libre = { ...libreVacio(), ...(d && d.libre) };
  if (!d || !Array.isArray(d.logros)) {
    r.logros = r.tareas
      .filter((t) => t.hecha && t.hechaEn)
      .map((t) => ({ id: t.id, dia: claveFecha(new Date(t.hechaEn)), materia: t.materia || "", min: Number(t.duracion) || 30, titulo: t.titulo }));
  }
  return r;
}

let datos = cargar();

function guardar() {
  generarAutomaticas();
  try {
    localStorage.setItem(CLAVE_DATOS, JSON.stringify(datos));
  } catch (error) {
    avisar("No se pudo guardar. ¿El navegador está en modo incógnito?");
  }
  refrescar();
}

/* Tareas que tocaste "Ahora no" en esta sesión: van al final de la fila */
let saltadas = [];

/* =========================================================
   3. PLANIFICADOR
   ---------------------------------------------------------
   Toma tus bloques fijos y mete las tareas pendientes en los
   huecos que quedan, de la más importante a la menos.
   ========================================================= */

/* Bloques fijos que caen en un día (incluye los que cruzan medianoche) */
function bloquesDelDia(fecha) {
  const dia = fecha.getDay();
  const ayer = (dia + 6) % 7;
  const lista = [];

  for (const b of datos.bloques) {
    const ini = aMinutos(b.inicio);
    const fin = aMinutos(b.fin);
    const cruza = fin <= ini; // ej: dormir 23:00 -> 07:00

    if (b.dias.includes(dia)) {
      lista.push({ tipo: "bloque", bloque: b, inicio: ini, fin: cruza ? 1440 : fin });
    }
    if (cruza && b.dias.includes(ayer) && fin > 0) {
      lista.push({ tipo: "bloque", bloque: b, inicio: 0, fin });
    }
  }

  return lista.sort((a, b) => a.inicio - b.inicio);
}

/* Huecos libres entre "desde" y "hasta", quitando los bloques */
function huecosLibres(bloques, desde, hasta) {
  const huecos = [];
  let cursor = desde;
  for (const b of bloques) {
    if (b.fin <= cursor) continue;
    if (b.inicio >= hasta) break;
    if (b.inicio > cursor) huecos.push([cursor, Math.min(b.inicio, hasta)]);
    cursor = Math.max(cursor, b.fin);
    if (cursor >= hasta) break;
  }
  if (cursor < hasta) huecos.push([cursor, hasta]);
  return huecos.filter(([a, b]) => b - a >= HUECO_MINIMO);
}

/* Huecos que le quedan libres a un día después de colocar bloques Y tareas */
function huecosDelDia(items, desde) {
  const ocupados = items.map((it) => ({ inicio: it.inicio, fin: it.fin })).sort((a, b) => a.inicio - b.inicio);
  return huecosLibres(ocupados, desde, DIA_FIN);
}

/* Cuanto más bajo, antes va. Mezcla fecha límite y urgencia. */
function prioridad(t) {
  const dias = t.fecha ? diasEntre(new Date(), fechaDesdeClave(t.fecha)) : 10;
  return dias * 2 - (Number(t.urgencia) || 2) * 3;
}

function tareasPendientes() {
  return datos.tareas
    .filter((t) => !t.hecha)
    .sort((a, b) => {
      const sa = saltadas.indexOf(a.id);
      const sb = saltadas.indexOf(b.id);
      if (sa !== sb) return sa - sb; // las saltadas, al final y en orden
      return prioridad(a) - prioridad(b) || a.creada - b.creada;
    });
}

/* Plan de los próximos N días: { "2026-10-29": [items...], ... } */
function planificar(nDias = 7) {
  const hoy = new Date();
  const restante = new Map(tareasPendientes().map((t) => [t.id, Math.max(5, Number(t.duracion) || 30)]));
  const fila = tareasPendientes();
  const plan = {};

  for (let i = 0; i < nDias; i++) {
    const fecha = sumarDias(hoy, i);
    const clave = claveFecha(fecha);
    const bloques = bloquesDelDia(fecha);
    const desde = i === 0 ? Math.max(DIA_INICIO, Math.ceil(minutosAhora() / 5) * 5) : DIA_INICIO;
    const items = [...bloques];

    for (const [a, b] of huecosLibres(bloques, desde, DIA_FIN)) {
      let cursor = a;
      for (const t of fila) {
        if (cursor >= b) break;
        const falta = restante.get(t.id);
        if (!falta) continue;
        if (t.desde && t.desde > clave) continue;   // todavía no toca
        const usa = Math.min(falta, b - cursor);
        if (usa < HUECO_MINIMO && usa < falta) continue;
        items.push({ tipo: "tarea", tarea: t, inicio: cursor, fin: cursor + usa, parte: usa < falta || falta < (Number(t.duracion) || 30) });
        restante.set(t.id, falta - usa);
        cursor += usa;
      }
    }

    plan[clave] = items.sort((x, y) => x.inicio - y.inicio);
  }

  return plan;
}

/* =========================================================
   4. PANTALLA AHORA
   ========================================================= */

let itemActual = null;

function renderAhora() {
  const ahora = minutosAhora();

  const saludo = $("#ahora-hola");
  if (saludo) {
    const h = new Date().getHours();
    saludo.textContent = h < 6 ? "Es de noche. Sin prisa." : h < 13 ? "Buenos días" : h < 20 ? "Buenas tardes" : "Buenas noches";
  }

  const plan = planificar(2);
  const hoyClave = claveFecha(new Date());
  const mananaClave = claveFecha(sumarDias(new Date(), 1));
  const deHoy = plan[hoyClave] || [];

  const enCurso = deHoy.find((it) => it.inicio <= ahora && it.fin > ahora);
  const tareaAhora = !enCurso && deHoy.find((it) => it.tipo === "tarea" && it.inicio <= ahora + 5);
  const actual = enCurso || tareaAhora || null;
  itemActual = actual;

  const tipo = $("#ahora-tipo");
  const titulo = $("#ahora-titulo");
  const sub = $("#ahora-sub");
  const progreso = $("#ahora-progreso");
  const hecho = $("#btn-hecho");
  const ahoraNo = $("#btn-ahora-no");

  progreso.hidden = true;
  hecho.disabled = false;
  ahoraNo.disabled = false;
  hecho.textContent = "Hecho";

  if (actual && actual.tipo === "bloque") {
    tipo.textContent = "Bloque fijo";
    titulo.textContent = actual.bloque.nombre;
    sub.textContent = `De ${aHora(actual.inicio)} a ${aHora(actual.fin)}. Céntrate solo en esto.`;
    progreso.hidden = false;
    const pct = ((ahora - actual.inicio) / (actual.fin - actual.inicio)) * 100;
    $("#ahora-barra").style.width = Math.min(100, Math.max(2, pct)) + "%";
    $("#ahora-restante").textContent = `Quedan ${duracionTexto(actual.fin - ahora)}`;
    hecho.disabled = true;
    ahoraNo.disabled = true;
  } else if (actual && actual.tipo === "tarea") {
    const t = actual.tarea;
    tipo.textContent = t.materia ? `Ahora · ${t.materia}` : "Ahora";
    titulo.textContent = t.titulo;
    const partes = [];
    partes.push(actual.parte ? `${duracionTexto(actual.fin - actual.inicio)} ahora (en total ${duracionTexto(t.duracion)})` : duracionTexto(actual.fin - actual.inicio));
    partes.push(`hasta las ${aHora(actual.fin)}`);
    if (t.fecha) partes.push(`entrega ${fechaAmigable(t.fecha)}`);
    sub.textContent = partes.join(" · ");
  } else if (datos.tareas.some((t) => !t.hecha)) {
    tipo.textContent = "Ahora";
    if (ahora >= DIA_FIN || ahora < DIA_INICIO) {
      titulo.textContent = "A descansar";
      sub.textContent = "Por hoy ya está. Lo pendiente sigue guardado para mañana.";
    } else {
      titulo.textContent = "Hueco libre";
      sub.textContent = "No hay sitio para tareas ahora mismo. Respira.";
    }
    hecho.disabled = true;
    ahoraNo.disabled = true;
  } else {
    tipo.textContent = "Ahora";
    titulo.textContent = "Nada pendiente";
    sub.textContent = datos.tareas.length
      ? "Lo terminaste todo. Eso se llama acabar. 💜"
      : "Empieza añadiendo una tarea con “+ Tarea”. YCE la mete en tu horario.";
    hecho.disabled = true;
    ahoraNo.disabled = true;
  }

  // Lo que viene después
  const siguientes = [...deHoy, ...(plan[mananaClave] || []).map((it) => ({ ...it, manana: true }))]
    .filter((it) => it !== actual && (it.manana || it.inicio > ahora) && !(actual && it.tipo === "tarea" && actual.tipo === "tarea" && it.tarea.id === actual.tarea.id));
  const sig = siguientes[0];
  $("#ahora-despues").textContent = sig
    ? `${sig.manana ? "Mañana " : ""}${aHora(sig.inicio)} · ${sig.tipo === "bloque" ? sig.bloque.nombre : sig.tarea.titulo}`
    : "Sin nada pendiente";

  pintarExtrasAhora();
}

function marcarHecha(id) {
  const t = datos.tareas.find((x) => x.id === id);
  if (!t) return;
  t.hecha = !t.hecha;
  t.hechaEn = t.hecha ? Date.now() : null;
  saltadas = saltadas.filter((s) => s !== id);
  datos.logros = datos.logros.filter((l) => l.id !== id);
  if (t.hecha) {
    datos.logros.push({ id, dia: claveFecha(new Date()), materia: t.materia || "", min: Number(t.duracion) || 30, titulo: t.titulo });
  }
  guardar();
  if (t.hecha) {
    const frase = FRASES_HECHO[Math.floor(Math.random() * FRASES_HECHO.length)];
    const hoyN = datos.logros.filter((l) => l.dia === claveFecha(new Date())).length;
    const racha = calcularRacha().n;
    avisar(hoyN === 1 && racha >= 2 ? `${frase} Racha: ${racha} días.` : frase);
  }
}

const FRASES_HECHO = [
  "Hecho. Una menos. 💜",
  "Bien ahí. Siguiente.",
  "Eso ya no está en tu cabeza.",
  "Terminado. Tú puedes acabarlo.",
  "Perfecto. Sigue así.",
];

/* =========================================================
   5. SECCIONES
   ========================================================= */

const SECCIONES = {
  hoy:           { titulo: "Hoy",           boton: "Tarea",  render: renderHoy,           nuevo: () => formTarea() },
  semana:        { titulo: "Semana",        boton: "Tarea",  render: renderSemana,        nuevo: () => formTarea() },
  horario:       { titulo: "Horario",       boton: "Bloque", render: renderHorario,       nuevo: () => formBloque() },
  tareas:        { titulo: "Tareas",        boton: "Tarea",  render: renderTareas,        nuevo: () => formTarea() },
  libre:         { titulo: "Tiempo libre",  boton: "",       render: renderLibre,         nuevo: null },
  recordatorios: { titulo: "Recordatorios", boton: "Aviso",  render: renderRecordatorios, nuevo: () => formRecordatorio() },
  examenes:      { titulo: "Exámenes",      boton: "Examen", render: renderExamenes,      nuevo: () => formExamen() },
  apuntes:       { titulo: "Apuntes",       boton: "Apunte", render: renderApuntes,       nuevo: () => formApunte() },
  progreso:      { titulo: "Progreso",      boton: "",       render: renderProgreso,      nuevo: null },
  volcado:       { titulo: "Volcado",       boton: "",       render: renderVolcado,       nuevo: null },
  ajustes:       { titulo: "Ajustes",       boton: "",       render: renderAjustes,       nuevo: null },
};

let seccionActual = null;

function renderSeccion(clave) {
  const s = SECCIONES[clave];
  seccionActual = clave;
  $("#sec-eyebrow").textContent = s.titulo;
  $("#sec-titulo").textContent = s.titulo;
  $("#sec-desc").textContent = "";
  $("#btn-agregar").hidden = !s.nuevo;
  $("#btn-agregar-txt").textContent = s.boton;
  $("#vista").innerHTML = s.render();
}

const ICONO_CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7"/></svg>';

function htmlTarea(t, extra = "") {
  const meta = [];
  if (t.materia) meta.push(`<span class="etiqueta">${esc(t.materia)}</span>`);
  meta.push(`<span>${duracionTexto(t.duracion || 30)}</span>`);
  if (t.fecha) {
    const vencida = !t.hecha && diasEntre(new Date(), fechaDesdeClave(t.fecha)) < 0;
    meta.push(`<span class="${vencida ? "etiqueta etiqueta--roja" : ""}">${vencida ? "Vencida " : "Entrega "}${fechaAmigable(t.fecha)}</span>`);
  }
  if (Number(t.urgencia) === 3) meta.push('<span class="etiqueta">Urgente</span>');
  if (t.repetidaId) meta.push('<span class="etiqueta etiqueta--gris">Repite</span>');
  if (t.examenId) meta.push('<span class="etiqueta etiqueta--gris">Repaso</span>');
  if (t.padre) meta.push(`<span>paso de “${esc(t.padre)}”</span>`);
  if (extra) meta.push(extra);

  return `
    <div class="item ${t.hecha ? "item--hecha" : ""}" data-editar-tarea="${t.id}" role="button" tabindex="0">
      <button class="check ${t.hecha ? "is-on" : ""}" type="button" data-check="${t.id}" aria-label="${t.hecha ? "Desmarcar" : "Marcar como hecha"}">${ICONO_CHECK}</button>
      <span class="item__cuerpo">
        <span class="item__titulo">${esc(t.titulo)}</span>
        <span class="item__meta">${meta.join("")}</span>
      </span>
    </div>`;
}

/* ---------- HOY ---------- */

function renderHoy() {
  $("#sec-desc").textContent = fmtDiaLargo.format(new Date());
  const ahora = minutosAhora();
  const items = planificar(1)[claveFecha(new Date())] || [];
  const hoyClave = claveFecha(new Date());
  const hechasHoy = datos.tareas.filter((t) => t.hecha && t.hechaEn && claveFecha(new Date(t.hechaEn)) === hoyClave);

  let html = "";

  if (!items.length && !hechasHoy.length) {
    return `<div class="vacio">Tu día está vacío.<br>Añade tareas o tus bloques fijos en <a href="#horario" style="color:var(--accent)">Horario</a>.</div>`;
  }

  html += bannerExamenes();

  if (items.length) {
    html += `<p class="grupo">Plan</p>`;
    for (const it of items) {
      const esAhora = it.inicio <= ahora && it.fin > ahora;
      const pasada = it.fin <= ahora;
      const clases = ["linea", it.tipo === "bloque" ? "linea--bloque" : "", esAhora ? "linea--ahora" : "", pasada ? "linea--pasada" : ""].join(" ");
      let tarjeta;
      if (it.tipo === "bloque") {
        tarjeta = `
          <div class="item" data-editar-bloque="${it.bloque.id}" role="button" tabindex="0">
            <span class="item__cuerpo">
              <span class="item__titulo">${esc(it.bloque.nombre)}</span>
              <span class="item__meta"><span>${aHora(it.inicio)} – ${it.fin >= 1440 ? esc(it.bloque.fin) : aHora(it.fin)}</span><span>Bloque fijo</span></span>
            </span>
          </div>`;
      } else {
        tarjeta = htmlTarea(it.tarea, `<span>${aHora(it.inicio)} – ${aHora(it.fin)}${it.parte ? " (una parte)" : ""}</span>`);
      }
      html += `<div class="${clases}"><span class="linea__hora">${aHora(it.inicio)}</span>${tarjeta}</div>`;
    }
  }

  const huecosHoy = huecosDelDia(items, Math.max(DIA_INICIO, Math.ceil(ahora / 5) * 5));
  if (huecosHoy.length) {
    html += `<p class="grupo">Libre hoy</p>` + huecosHoy.map(([a, b]) =>
      `<div class="aviso aviso--libre"><strong>${aHora(a)}–${aHora(b)}</strong> · ${duracionTexto(b - a)}</div>`).join("");
  }

  const quedanFuera = tareasPendientes().filter((t) => disponibleHoy(t) && !items.some((it) => it.tipo === "tarea" && it.tarea.id === t.id));
  if (quedanFuera.length && items.length) {
    html += `<p class="grupo">No caben hoy (${quedanFuera.length})</p>`;
    html += `<div class="aviso">No pasa nada: YCE las mueve a los próximos días. Míralo en <a href="#semana" style="color:var(--accent)">Semana</a>.</div>`;
  }

  if (hechasHoy.length) {
    html += `<p class="grupo">Hecho hoy (${hechasHoy.length})</p>`;
    html += hechasHoy.map((t) => htmlTarea(t)).join("");
  }

  return html;
}

/* ---------- SEMANA ---------- */

function renderSemana() {
  $("#sec-desc").textContent = "Cada día: tus bloques, tus tareas y los huecos que te quedan libres.";
  const plan = planificar(7);
  let html = "";
  let i = 0;

  for (const [clave, items] of Object.entries(plan)) {
    const fecha = fechaDesdeClave(clave);
    const bloques = bloquesDelDia(fecha);
    const desde = i === 0 ? Math.max(DIA_INICIO, Math.ceil(minutosAhora() / 5) * 5) : DIA_INICIO;
    const libreAntes = huecosLibres(bloques, desde, DIA_FIN).reduce((s, [a, b]) => s + (b - a), 0);
    const huecos = huecosDelDia(items, desde);
    const libreTotal = huecos.reduce((s, [a, b]) => s + (b - a), 0);
    const ocupado = items.filter((it) => it.tipo === "tarea").reduce((s, it) => s + (it.fin - it.inicio), 0);
    const pct = libreAntes ? Math.min(100, (ocupado / libreAntes) * 100) : (ocupado ? 100 : 0);
    const nombre = i === 0 ? "Hoy" : i === 1 ? "Mañana" : fmtDiaCorto.format(fecha);

    // una sola lista en orden: bloques, tareas y huecos libres
    const filas = [
      ...items
        .filter((it) => it.tipo === "tarea" || it.fin > DIA_INICIO)
        .map((it) => ({
          inicio: it.inicio,
          html: it.tipo === "bloque"
            ? `<li class="es-bloque"><time>${aHora(it.inicio)}</time>${esc(it.bloque.nombre)} <span>hasta ${it.fin >= 1440 ? esc(it.bloque.fin) : aHora(it.fin)}</span></li>`
            : `<li><time>${aHora(it.inicio)}</time>${esc(it.tarea.titulo)}${it.parte ? " (parte)" : ""} <span>hasta ${aHora(it.fin)}</span></li>`,
        })),
      ...huecos.map(([a, b]) => ({
        inicio: a,
        html: `<li class="es-libre"><time>${aHora(a)}</time>Libre hasta las ${aHora(b)} <span>${duracionTexto(b - a)}</span></li>`,
      })),
    ].sort((x, y) => x.inicio - y.inicio);

    html += `
      <article class="dia ${i === 0 ? "dia--hoy" : ""}">
        <div class="dia__cab">
          <p class="dia__nombre">${nombre}</p>
          <p class="dia__carga">${ocupado ? duracionTexto(ocupado) + " de tareas · " : ""}${libreTotal ? duracionTexto(libreTotal) + " libres" : "Sin huecos"}</p>
        </div>
        <div class="dia__barra"><span class="${pct >= 90 ? "is-lleno" : ""}" style="width:${pct}%"></span></div>
        ${filas.length ? `<ul class="dia__lista">${filas.map((f) => f.html).join("")}</ul>` : ""}
      </article>`;
    i++;
  }

  const sinSitio = tareasPendientes().filter((t) => !Object.values(plan).flat().some((it) => it.tipo === "tarea" && it.tarea.id === t.id));
  if (sinSitio.length) {
    html = `<div class="aviso">Hay ${sinSitio.length} tarea${sinSitio.length > 1 ? "s" : ""} que no cabe${sinSitio.length > 1 ? "n" : ""} esta semana. Prueba a acortarlas o liberar algún bloque.</div>` + html;
  }

  return html;
}

/* ---------- HORARIO ---------- */

function renderHorario() {
  $("#sec-desc").textContent = `Tus bloques fijos: clases, dormir, entreno… Las tareas se colocan entre ${aHora(DIA_INICIO)} y ${aHora(DIA_FIN)}, en lo que quede libre.`;

  if (!datos.bloques.length) {
    return `<div class="vacio">Todavía no hay bloques.<br>Toca “Bloque” y añade, por ejemplo, tus clases.</div>`;
  }

  let html = "";
  for (const dia of ORDEN_DIAS) {
    const delDia = datos.bloques
      .filter((b) => b.dias.includes(dia))
      .sort((a, b) => aMinutos(a.inicio) - aMinutos(b.inicio));
    if (!delDia.length) continue;
    html += `<p class="grupo">${["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"][dia]}</p>`;
    html += delDia.map((b) => `
      <div class="item" data-editar-bloque="${b.id}" role="button" tabindex="0">
        <span class="item__cuerpo">
          <span class="item__titulo">${esc(b.nombre)}</span>
          <span class="item__meta"><span>${esc(b.inicio)} – ${esc(b.fin)}</span><span>${duracionTexto(((aMinutos(b.fin) - aMinutos(b.inicio)) + 1440) % 1440 || 1440)}</span></span>
        </span>
      </div>`).join("");
  }
  html += `<button class="btn btn--ghost" type="button" data-accion="compartir-horario" style="margin-top:14px">Compartir horario (imagen)</button>`;
  return html;
}

/* ---------- TAREAS ---------- */

/* Una tarea está disponible si ya llegó su día (las automáticas de días futuros esperan) */
function disponibleHoy(t) {
  return !t.desde || t.desde <= claveFecha(new Date());
}

function renderTareas() {
  const todas = tareasPendientes().sort((a, b) => prioridad(a) - prioridad(b));
  const pendientes = todas.filter(disponibleHoy);
  const futuras = todas.filter((t) => !disponibleHoy(t));
  const hechas = datos.tareas.filter((t) => t.hecha).sort((a, b) => (b.hechaEn || 0) - (a.hechaEn || 0));
  const totalMin = pendientes.reduce((s, t) => s + (Number(t.duracion) || 30), 0);

  $("#sec-desc").textContent = pendientes.length
    ? `${pendientes.length} pendiente${pendientes.length > 1 ? "s" : ""} · unas ${duracionTexto(totalMin)} de trabajo. Ordenadas por lo que más corre prisa.`
    : "";

  if (!datos.tareas.length && !datos.repetidas.length) {
    return `<div class="vacio">No hay tareas.<br>Toca “Tarea” y apunta lo primero que tengas en la cabeza.</div>`;
  }

  let html = "";
  if (pendientes.length) {
    html += `<p class="grupo">Pendientes</p>` + pendientes.map((t) => htmlTarea(t)).join("");
  } else {
    html += `<div class="vacio">Todo hecho por ahora. 💜</div>`;
  }
  if (futuras.length) {
    html += `<p class="grupo">Más adelante (${futuras.length})</p>` + futuras.map((t) => htmlTarea(t)).join("");
  }
  if (datos.repetidas.length) {
    html += `<p class="grupo">Repeticiones (${datos.repetidas.length})</p>` + datos.repetidas.map((r) => `
      <div class="item" data-editar-repetida="${r.id}" role="button" tabindex="0">
        <span class="item__cuerpo">
          <span class="item__titulo">${esc(r.titulo)}</span>
          <span class="item__meta">
            <span class="etiqueta etiqueta--gris">Cada ${ORDEN_DIAS.filter((d) => r.dias.includes(d)).map((d) => NOMBRES_DIA[d]).join(", ")}</span>
            <span>${duracionTexto(r.duracion)}</span>
            ${r.materia ? `<span class="etiqueta">${esc(r.materia)}</span>` : ""}
          </span>
        </span>
      </div>`).join("");
  }
  if (hechas.length) {
    html += `<p class="grupo">Hechas (${hechas.length})</p>` + hechas.slice(0, 15).map((t) => htmlTarea(t)).join("");
    if (hechas.length > 3) html += `<button class="link" type="button" data-limpiar-hechas>Borrar las hechas</button>`;
  }
  return html;
}

/* ---------- RECORDATORIOS ---------- */

function renderRecordatorios() {
  let html = "";

  if ("Notification" in window && Notification.permission !== "granted") {
    html += `
      <div class="aviso">
        Para que el teléfono te avise, YCE necesita permiso de notificaciones.
        <br><button class="btn btn--primary" type="button" data-pedir-permiso style="height:44px;width:100%">Activar avisos</button>
      </div>`;
  }

  const ahora = Date.now();
  const proximos = datos.recordatorios.filter((r) => new Date(r.cuando).getTime() >= ahora - 3600000).sort((a, b) => a.cuando.localeCompare(b.cuando));
  const pasados = datos.recordatorios.filter((r) => new Date(r.cuando).getTime() < ahora - 3600000).sort((a, b) => b.cuando.localeCompare(a.cuando));

  const htmlRec = (r) => {
    const f = new Date(r.cuando);
    return `
      <div class="item" data-editar-rec="${r.id}" role="button" tabindex="0">
        <span class="item__cuerpo">
          <span class="item__titulo">${esc(r.texto)}</span>
          <span class="item__meta">
            <span>${fechaAmigable(claveFecha(f))} · ${fmtHora.format(f)}</span>
            ${Number(r.antes) ? `<span class="etiqueta etiqueta--gris">aviso ${duracionTexto(r.antes)} antes</span>` : ""}
            ${r.avisado ? `<span class="etiqueta etiqueta--gris">avisado</span>` : ""}
          </span>
        </span>
      </div>`;
  };

  html += `<p class="grupo">Próximos</p>`;
  html += proximos.length ? proximos.map(htmlRec).join("") : `<div class="vacio">Nada programado. Toca “Aviso” para crear uno.</div>`;

  const paradas = datos.tareas.filter((t) => !t.hecha && !t.repetidaId && !t.examenId && diasEntre(new Date(t.creada), new Date()) >= DIAS_PARADA);
  if (paradas.length) {
    html += `<p class="grupo">Llevan días paradas</p>`;
    html += paradas.map((t) => htmlTarea(t, `<span>creada hace ${diasEntre(new Date(t.creada), new Date())} días</span>`)).join("");
    html += `<div class="aviso">¿Siguen siendo importantes? Si no, bórralas sin culpa. Si sí, quizá conviene partirlas en trozos más pequeños.</div>`;
  }

  if (pasados.length) {
    html += `<p class="grupo">Pasados</p>` + pasados.slice(0, 10).map(htmlRec).join("");
  }

  return html;
}

/* Resumen pequeño debajo de cada cuadro del menú */
function renderResumenMenu() {
  const pendientes = datos.tareas.filter((t) => !t.hecha);
  const pendientesHoy = pendientes.filter(disponibleHoy);
  const hoyClave = claveFecha(new Date());
  const hechasHoy = datos.tareas.filter((t) => t.hecha && t.hechaEn && claveFecha(new Date(t.hechaEn)) === hoyClave).length;
  const proximos = datos.recordatorios.filter((r) => !r.avisado && new Date(r.cuando) > new Date()).length;

  const textos = {
    hoy: hechasHoy ? `${hechasHoy} hecha${hechasHoy > 1 ? "s" : ""} hoy` : "Tu día, en orden",
    semana: "Los próximos 7 días",
    horario: datos.bloques.length ? `${datos.bloques.length} bloque${datos.bloques.length > 1 ? "s" : ""} fijo${datos.bloques.length > 1 ? "s" : ""}` : "Tus bloques fijos",
    tareas: pendientes.length ? `${pendientes.length} pendiente${pendientes.length > 1 ? "s" : ""}` : "Lo que falta hacer",
    recordatorios: proximos ? `${proximos} próximo${proximos > 1 ? "s" : ""}` : "Avisos antes de tiempo",
  };

  const extras = { ...resumenExtras() };
  if (typeof resumenApuntes === "function") Object.assign(extras, resumenApuntes());

  for (const [clave, texto] of Object.entries({ ...textos, ...extras })) {
    const el = $(`[data-resumen="${clave}"]`);
    if (el) el.textContent = texto;
  }

  /* Tarjeta grande del menú: qué toca ahora mismo */
  const plan = planificar(1)[hoyClave] || [];
  const ahora = minutosAhora();
  const actual = plan.find((it) => it.inicio <= ahora && it.fin > ahora) || plan.find((it) => it.fin > ahora);
  const heroTitulo = $("#menu-hero-titulo");
  const heroSub = $("#menu-hero-sub");

  if (heroTitulo) {
    heroTitulo.textContent = actual
      ? (actual.tipo === "bloque" ? actual.bloque.nombre : actual.tarea.titulo)
      : (pendientesHoy.length ? "Hueco libre" : "Nada pendiente");
  }
  if (heroSub) {
    if (actual) {
      const fin = actual.fin >= 1440 ? "medianoche" : aHora(actual.fin);
      const que = actual.tipo === "bloque" ? "Bloque fijo" : (actual.tarea.materia || "Tarea");
      heroSub.textContent = `${aHora(actual.inicio)} – ${fin} · ${que}`;
    } else {
      heroSub.textContent = pendientesHoy.length
        ? `${pendientesHoy.length} tarea${pendientesHoy.length > 1 ? "s" : ""} esperando. YCE las reparte sola.`
        : "Todo en orden. Disfruta el rato.";
    }
  }

  /* Mini resumen del menú */
  const stats = $("#menu-stats");
  if (stats) {
    const racha = typeof calcularRacha === "function" ? calcularRacha().n : 0;
    const ex = typeof proximosExamenes === "function" ? proximosExamenes()[0] : null;
    stats.innerHTML = `
      <a class="menu-stat" href="#tareas"><b>${pendientes.length}</b><span>pendientes</span></a>
      <a class="menu-stat" href="#progreso"><b>${racha}</b><span>racha</span></a>
      <a class="menu-stat" href="#examenes"><b>${ex ? (ex.dias === 0 ? "Hoy" : ex.dias) : "—"}</b><span>${ex ? (ex.dias === 0 ? "examen" : "días al examen") : "sin exámenes"}</span></a>`;
  }
}

/* =========================================================
   6. FORMULARIOS — la hoja que sube desde abajo
   ========================================================= */

let alGuardarHoja = null;
let alBorrarHoja = null;

function abrirHoja({ titulo, campos, alGuardar, alBorrar }) {
  $("#hoja-titulo").textContent = titulo;
  $("#hoja-campos").innerHTML = campos;
  alGuardarHoja = alGuardar;
  alBorrarHoja = alBorrar || null;
  $("#hoja-borrar").hidden = !alBorrar;
  $("#hoja").showModal();
  const primero = $("#hoja-campos input[type=text], #hoja-campos textarea");
  if (primero && !primero.value) setTimeout(() => primero.focus(), 60);
}

function cerrarHoja() {
  $("#hoja").close();
}

function opciones(nombre, lista, elegido, tipo = "radio") {
  return `<div class="opciones">${lista.map(([valor, texto]) => `
    <label class="opcion">
      <input type="${tipo}" name="${nombre}" value="${valor}" ${(Array.isArray(elegido) ? elegido.map(String).includes(String(valor)) : String(elegido) === String(valor)) ? "checked" : ""}>
      <span>${texto}</span>
    </label>`).join("")}</div>`;
}

/* ---------- Tarea ---------- */

function formTarea(id, inicial) {
  const existente = datos.tareas.find((x) => x.id === id);
  const t = existente || { titulo: "", materia: "", duracion: 30, urgencia: 2, fecha: "", ...(inicial || {}) };
  if (!t.duracion) t.duracion = 30;
  if (!t.urgencia) t.urgencia = 2;

  const materias = materiasConocidas();
  const duraciones = [15, 30, 45, 60, 90, 120];
  const durPropia = !duraciones.includes(Number(t.duracion));
  const repetida = existente && existente.repetidaId ? datos.repetidas.find((r) => r.id === existente.repetidaId) : null;

  abrirHoja({
    titulo: id ? "Editar tarea" : "Nueva tarea",
    campos: `
      ${id ? "" : `<label class="campo campo--rapido"><span>Escritura rápida</span>
        <input type="text" id="rapido" placeholder="Ej: leer tema 3 historia 45 min mañana" maxlength="160" enterkeyhint="done">
        <small class="ayuda">Escribe todo en una línea: YCE rellena lo de abajo. Prueba con “urgente” o “@mates”.</small></label>`}
      <label class="campo"><span>¿Qué hay que hacer?</span>
        <input type="text" name="titulo" value="${esc(t.titulo)}" placeholder="Ej: Ejercicios tema 4" required maxlength="120"></label>
      <label class="campo"><span>Asignatura (opcional)</span>
        <input type="text" name="materia" value="${esc(t.materia)}" placeholder="Ej: Mates" list="lista-materias" maxlength="40">
        <datalist id="lista-materias">${materias.map((m) => `<option value="${esc(m)}">`).join("")}</datalist></label>
      <div class="campo"><span>¿Cuánto tiempo te lleva?</span>
        ${opciones("duracion", [...duraciones.map((d) => [d, duracionTexto(d)]), ["otra", "Otra"]], durPropia ? "otra" : t.duracion)}
        <input type="number" name="duracionPropia" min="5" max="600" step="5" placeholder="Minutos" value="${durPropia ? esc(t.duracion) : ""}" ${durPropia ? "" : "hidden"}></div>
      <div class="campo"><span>¿Qué tan urgente?</span>
        ${opciones("urgencia", Object.entries(URGENCIAS), t.urgencia)}</div>
      <label class="campo"><span>Fecha de entrega (opcional)</span>
        <input type="date" name="fecha" value="${esc(t.fecha)}"></label>
      ${id ? "" : repetirHTML([])}
      ${repetida ? `<p class="ayuda">Esta tarea viene de una repetición. <button type="button" class="link" data-editar-repetida="${repetida.id}">Editar la repetición</button></p>` : ""}
      ${id ? `<button class="btn btn--ghost" type="button" data-dividir="${id}">Dividir en pasos pequeños</button>` : ""}
    `,
    alGuardar: (f) => {
      const titulo = f.get("titulo").trim();
      if (!titulo) return "Escribe qué hay que hacer.";
      let duracion = f.get("duracion") === "otra" ? Number(f.get("duracionPropia")) : Number(f.get("duracion"));
      if (!duracion || duracion < 5) duracion = 30;
      const valores = {
        titulo,
        materia: canonMateria(f.get("materia")),
        duracion: Math.min(600, duracion),
        urgencia: Number(f.get("urgencia")) || 2,
        fecha: f.get("fecha") || "",
      };
      if (id) {
        Object.assign(datos.tareas.find((x) => x.id === id), valores);
        avisar("Tarea guardada.");
        return;
      }
      const dias = f.getAll("repetir").map(Number);
      if (dias.length) {
        const { fecha, ...sinFecha } = valores;
        datos.repetidas.push({ id: uid(), ...sinFecha, dias });
        avisar("Listo. Se repetirá sola esos días.");
      } else {
        datos.tareas.push({ id: uid(), ...valores, hecha: false, hechaEn: null, creada: Date.now() });
        avisar("Apuntada. YCE ya la metió en tu horario.");
      }
      if (inicial && inicial.volcadoId) datos.volcado = datos.volcado.filter((v) => v.id !== inicial.volcadoId);
    },
    alBorrar: id ? () => {
      datos.tareas = datos.tareas.filter((x) => x.id !== id);
      avisar("Tarea borrada.");
    } : null,
  });
}

/* ---------- Bloque fijo ---------- */

function formBloque(id) {
  const b = datos.bloques.find((x) => x.id === id) || { nombre: "", dias: [1, 2, 3, 4, 5], inicio: "09:00", fin: "14:00" };

  abrirHoja({
    titulo: id ? "Editar bloque" : "Nuevo bloque fijo",
    campos: `
      <label class="campo"><span>Nombre</span>
        <input type="text" name="nombre" value="${esc(b.nombre)}" placeholder="Ej: Clases, Dormir, Entreno" required maxlength="60"></label>
      <div class="campo"><span>Días</span>
        ${opciones("dias", ORDEN_DIAS.map((d) => [d, NOMBRES_DIA[d]]), b.dias, "checkbox")}</div>
      <div class="fila">
        <label class="campo"><span>Empieza</span><input type="time" name="inicio" value="${esc(b.inicio)}" required></label>
        <label class="campo"><span>Termina</span><input type="time" name="fin" value="${esc(b.fin)}" required></label>
      </div>
    `,
    alGuardar: (f) => {
      const nombre = f.get("nombre").trim();
      const dias = f.getAll("dias").map(Number);
      if (!nombre) return "Ponle un nombre al bloque.";
      if (!dias.length) return "Elige al menos un día.";
      if (f.get("inicio") === f.get("fin")) return "La hora de inicio y fin no pueden ser iguales.";
      const valores = { nombre, dias, inicio: f.get("inicio"), fin: f.get("fin") };
      if (id) Object.assign(datos.bloques.find((x) => x.id === id), valores);
      else datos.bloques.push({ id: uid(), ...valores });
      avisar("Bloque guardado.");
    },
    alBorrar: id ? () => {
      datos.bloques = datos.bloques.filter((x) => x.id !== id);
      avisar("Bloque borrado.");
    } : null,
  });
}

/* ---------- Recordatorio ---------- */

function formRecordatorio(id) {
  const manana = sumarDias(new Date(), 1);
  const r = datos.recordatorios.find((x) => x.id === id) || { texto: "", cuando: `${claveFecha(manana)}T09:00`, antes: 15 };
  const [fecha, hora] = r.cuando.split("T");

  abrirHoja({
    titulo: id ? "Editar aviso" : "Nuevo aviso",
    campos: `
      <label class="campo"><span>¿De qué te aviso?</span>
        <input type="text" name="texto" value="${esc(r.texto)}" placeholder="Ej: Examen de historia" required maxlength="120"></label>
      <div class="fila">
        <label class="campo"><span>Día</span><input type="date" name="fecha" value="${esc(fecha)}" required></label>
        <label class="campo"><span>Hora</span><input type="time" name="hora" value="${esc(hora)}" required></label>
      </div>
      <div class="campo"><span>Avisarme antes</span>
        ${opciones("antes", [[0, "Justo"], [5, "5 min"], [15, "15 min"], [30, "30 min"], [60, "1 h"], [1440, "1 día"]], r.antes)}</div>
    `,
    alGuardar: (f) => {
      const texto = f.get("texto").trim();
      if (!texto) return "Escribe de qué te aviso.";
      if (!f.get("fecha") || !f.get("hora")) return "Elige día y hora.";
      const valores = { texto, cuando: `${f.get("fecha")}T${f.get("hora")}`, antes: Number(f.get("antes")) || 0, avisado: false };
      if (id) Object.assign(datos.recordatorios.find((x) => x.id === id), valores);
      else datos.recordatorios.push({ id: uid(), ...valores });
      avisar("Aviso guardado.");
      pedirPermiso(true);
    },
    alBorrar: id ? () => {
      datos.recordatorios = datos.recordatorios.filter((x) => x.id !== id);
      avisar("Aviso borrado.");
    } : null,
  });
}

/* =========================================================
   7. RECORDATORIOS Y AVISOS
   ---------------------------------------------------------
   Ojo: una web sólo puede avisar mientras la app está abierta
   o en segundo plano reciente. Ver LEEME.md.
   ========================================================= */

function pedirPermiso(silencioso = false) {
  if (!("Notification" in window)) {
    if (!silencioso) avisar("Este navegador no permite notificaciones.");
    return;
  }
  if (Notification.permission === "granted") return;
  Notification.requestPermission().then((p) => {
    if (!silencioso) avisar(p === "granted" ? "Avisos activados." : "Sin permiso, te aviso solo dentro de la app.");
    refrescar();
  });
}

async function notificar(titulo, cuerpo, tag) {
  avisar(`${titulo}: ${cuerpo}`);
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : null;
    const opciones = { body: cuerpo, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: tag || (titulo + cuerpo) };
    if (reg) reg.showNotification(titulo, opciones);
    else new Notification(titulo, opciones);
  } catch (error) { /* si falla, ya salió el aviso dentro de la app */ }
}

/* ---------- Control de avisos ya enviados ---------- */

function avisoEnviado(clave) {
  return !!(datos.avisosEnviados && datos.avisosEnviados[clave]);
}

function marcarAviso(clave) {
  if (!datos.avisosEnviados) datos.avisosEnviados = {};
  datos.avisosEnviados[clave] = Date.now();
  const limite = Date.now() - 4 * 86400000;
  for (const k of Object.keys(datos.avisosEnviados)) {
    if (datos.avisosEnviados[k] < limite) delete datos.avisosEnviados[k];
  }
}

/* Lo que te digo a las horas de aviso que elijas */
function resumenParaAviso() {
  const partes = [];
  const pend = tareasPendientes().filter(disponibleHoy);

  if (pend.length) {
    const min = pend.reduce((s, t) => s + (Number(t.duracion) || 30), 0);
    partes.push(`${pend.length} tarea${pend.length > 1 ? "s" : ""} pendiente${pend.length > 1 ? "s" : ""} (${duracionTexto(min)}).`);
    partes.push(`Empieza por: ${pend[0].titulo}.`);
  } else {
    partes.push("No tienes tareas pendientes.");
  }

  const plan = planificar(1)[claveFecha(new Date())] || [];
  const min = minutosAhora();
  const siguiente = plan.find((it) => it.fin > min);
  if (siguiente) {
    const que = siguiente.tipo === "bloque" ? siguiente.bloque.nombre : siguiente.tarea.titulo;
    const fin = siguiente.fin >= 1440 ? "medianoche" : aHora(siguiente.fin);
    partes.push(`Ahora: ${que} (${aHora(siguiente.inicio)}–${fin}).`);
  }

  const ex = typeof proximosExamenes === "function" ? proximosExamenes()[0] : null;
  if (ex && ex.dias <= 7) partes.push(`Examen de ${ex.materia || ex.titulo} ${textoDias(ex.dias)}.`);

  return partes.join(" ");
}

/* Revisa cada poco si toca avisar algo */
function revisarAvisos() {
  const ahora = Date.now();
  const min = minutosAhora();
  const hoy = claveFecha(new Date());
  const a = datos.ajustes || {};
  let cambio = false;

  /* 1. Recordatorios que creaste tú */
  for (const r of datos.recordatorios) {
    if (r.avisado) continue;
    const momento = new Date(r.cuando).getTime() - (Number(r.antes) || 0) * 60000;
    if (ahora >= momento) {
      r.avisado = true;
      cambio = true;
      // si ya pasó hace mucho (el móvil estuvo apagado), no molestamos
      if (ahora - momento < 6 * 3600000) {
        const f = new Date(r.cuando);
        notificar("YCE · Aviso", Number(r.antes) && f > new Date() ? `${r.texto} — a las ${fmtHora.format(f)}` : r.texto, `rec-${r.id}`);
      }
    }
  }

  /* 2. Bloques fijos: aviso antes y al empezar */
  if (a.avisoBloques !== false) {
    const antes = Math.max(0, Number(a.avisoAntes) || 0);
    for (const b of bloquesDelDia(new Date())) {
      const fin = b.fin >= 1440 ? "medianoche" : aHora(b.fin);
      const objetivos = [];
      if (antes) objetivos.push({ tipo: "antes", cuando: b.inicio - antes, texto: `En ${antes} min: ${b.bloque.nombre} (${aHora(b.inicio)})` });
      objetivos.push({ tipo: "inicio", cuando: b.inicio, texto: `Empieza ${b.bloque.nombre} · ${aHora(b.inicio)}–${fin}` });

      for (const o of objetivos) {
        const clave = `b|${hoy}|${b.bloque.id}|${b.inicio}|${o.tipo}`;
        if (min >= o.cuando && min - o.cuando <= 10 && !avisoEnviado(clave)) {
          marcarAviso(clave);
          notificar("YCE · Horario", o.texto, clave);
          cambio = true;
        }
      }
    }
  }

  /* 3. Tareas del plan: cuando toca empezarlas */
  if (a.avisoTareas !== false) {
    for (const it of (planificar(1)[hoy] || [])) {
      if (it.tipo !== "tarea") continue;
      const clave = `t|${hoy}|${it.tarea.id}`;
      if (min >= it.inicio && min - it.inicio <= 5 && !avisoEnviado(clave)) {
        marcarAviso(clave);
        notificar("YCE · Tarea", `${it.tarea.titulo} · hasta ${aHora(it.fin)}`, clave);
        cambio = true;
      }
    }
  }

  /* 4. Horas de resumen que hayas elegido en Ajustes */
  for (const hora of (Array.isArray(a.avisoHoras) ? a.avisoHoras : [])) {
    const objetivo = aMinutos(hora);
    const clave = `h|${hoy}|${hora}`;
    if (min >= objetivo && min - objetivo <= 30 && !avisoEnviado(clave)) {
      marcarAviso(clave);
      notificar("YCE · Resumen", resumenParaAviso(), clave);
      cambio = true;
    }
  }

  if (cambio) guardar();
}

/* ---------- Copia de seguridad ---------- */

function exportar() {
  const blob = new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" });
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(blob);
  enlace.download = `yce-copia-${claveFecha(new Date())}.json`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 2000);
  avisar("Copia descargada.");
}

function importar(archivo) {
  const lector = new FileReader();
  lector.onload = () => {
    try {
      const d = JSON.parse(lector.result);
      if (!d || !Array.isArray(d.tareas)) throw new Error("formato");
      if (!confirmarSuave("¿Reemplazar todo lo actual por la copia?")) return;
      datos = normalizarDatos(d);
      aplicarTema();
      guardar();
      avisar("Copia cargada.");
    } catch (error) {
      avisar("Ese archivo no es una copia de YCE.");
    }
  };
  lector.readAsText(archivo);
}

/* confirm() bloquea la página, pero aquí es una acción rara y seria */
function confirmarSuave(texto) {
  return window.confirm(texto);
}

/* =========================================================
   8. NAVEGACIÓN Y ARRANQUE
   ========================================================= */

function rutaActual() {
  return location.hash.replace(/^#\/?/, "");
}

function fijarRuta(nombre) {
  try {
    history.replaceState(null, "", "#" + nombre);
  } catch (error) {
    location.hash = nombre;
  }
}

function mostrar(nombre) {
  $$(".screen:not(.screen--splash)").forEach((pantalla) => {
    pantalla.hidden = pantalla.dataset.screen !== nombre;
  });

  const activa = $(`.screen[data-screen="${nombre}"]`);
  if (activa) {
    activa.style.animation = "none";
    void activa.offsetWidth;
    activa.style.animation = "";
  }

  window.scrollTo(0, 0);
}

/* Vuelve a pintar lo que se está viendo (sin animación) */
function refrescar() {
  const ruta = rutaActual();
  renderResumenMenu();
  if (ruta === "" || ruta === "ahora") renderAhora();
  else if (ruta === "foco") renderFoco();
  else if (SECCIONES[ruta]) {
    const y = window.scrollY;
    renderSeccion(ruta);
    window.scrollTo(0, y);
  }
}

function aplicarRuta() {
  const ruta = rutaActual();
  if ($("#hoja").open) cerrarHoja();

  if (ruta === "" || ruta === "ahora") {
    renderAhora();
    mostrar("ahora");
    return;
  }

  if (ruta === "menu") {
    renderResumenMenu();
    mostrar("menu");
    return;
  }

  if (ruta === "foco") {
    renderFoco();
    mostrar("foco");
    return;
  }

  if (SECCIONES[ruta]) {
    renderSeccion(ruta);
    mostrar("seccion");
    return;
  }

  fijarRuta("ahora");
  renderAhora();
  mostrar("ahora");
}

/* ---------- Salida del logo ---------- */

let yaSalioDelSplash = false;
let temporizadorSplash;

function salirDelSplash() {
  if (yaSalioDelSplash) return;
  yaSalioDelSplash = true;
  clearTimeout(temporizadorSplash);
  if (rutaActual() === "") fijarRuta("ahora");
  aplicarRuta();
  const splash = $(".screen--splash");
  splash.classList.add("is-hiding");
  setTimeout(() => { splash.hidden = true; }, 400);
}

/* ---------- Reloj de la barra superior ---------- */

function actualizarReloj() {
  const ahora = new Date();
  $("#dia").textContent  = fmtDiaLargo.format(ahora);
  $("#hora").textContent = fmtHora.format(ahora);
}

/* ---------- Clics en toda la app (un solo "escuchador") ---------- */

function alHacerClic(e) {
  const el = e.target.closest("[data-check], [data-editar-tarea], [data-editar-bloque], [data-editar-rec], [data-pedir-permiso], [data-limpiar-hechas]");
  if (!el) return;

  if (el.dataset.check) { e.stopPropagation(); marcarHecha(el.dataset.check); return; }
  if (el.dataset.editarTarea) { formTarea(el.dataset.editarTarea); return; }
  if (el.dataset.editarBloque) { formBloque(el.dataset.editarBloque); return; }
  if (el.dataset.editarRec) { formRecordatorio(el.dataset.editarRec); return; }
  if (el.hasAttribute("data-pedir-permiso")) { pedirPermiso(); return; }
  if (el.hasAttribute("data-limpiar-hechas")) {
    datos.tareas = datos.tareas.filter((t) => !t.hecha);
    guardar();
    avisar("Limpio.");
  }
}

function iniciar() {
  aplicarTema();
  guardar();   // crea las tareas automáticas de hoy y los próximos días
  actualizarReloj();
  setInterval(() => {
    actualizarReloj();
    revisarAvisos();
    const ruta = rutaActual();
    if ((ruta === "" || ruta === "ahora" || ruta === "hoy") && !$("#hoja").open) refrescar();
  }, 20000);

  aplicarRuta();
  temporizadorSplash = setTimeout(salirDelSplash, DURACION_SPLASH);
  $(".screen--splash").addEventListener("click", salirDelSplash);
  window.addEventListener("hashchange", aplicarRuta);

  // Al volver a la app (desde otra app), actualiza todo
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) { actualizarReloj(); revisarAvisos(); refrescar(); }
  });

  // Botones de AHORA
  $("#btn-hecho").addEventListener("click", () => {
    if (itemActual && itemActual.tipo === "tarea") marcarHecha(itemActual.tarea.id);
  });
  $("#btn-ahora-no").addEventListener("click", () => {
    if (itemActual && itemActual.tipo === "tarea") {
      saltadas = saltadas.filter((s) => s !== itemActual.tarea.id);
      saltadas.push(itemActual.tarea.id);
      renderAhora();
      avisar("Sin culpa. La paso para después.");
    }
  });
  $("#btn-nueva").addEventListener("click", () => formTarea());
  $("#btn-agregar").addEventListener("click", () => SECCIONES[seccionActual]?.nuevo());

  // Clics dentro de las listas
  document.addEventListener("click", alHacerClic);
  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("[role=button]")) {
      e.preventDefault();
      alHacerClic(e);
    }
  });

  // La hoja de formularios
  const hoja = $("#hoja");
  $("#hoja-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!alGuardarHoja) return cerrarHoja();
    const error = alGuardarHoja(new FormData(e.target));
    if (error) { avisar(error); return; }
    cerrarHoja();
    guardar();
  });
  $("#hoja-cancelar").addEventListener("click", cerrarHoja);
  $("#hoja-borrar").addEventListener("click", () => {
    if (alBorrarHoja) { alBorrarHoja(); cerrarHoja(); guardar(); }
  });
  // tocar fuera de la hoja la cierra
  hoja.addEventListener("click", (e) => { if (e.target === hoja) cerrarHoja(); });
  // mostrar el campo de minutos si eliges "Otra" duración
  hoja.addEventListener("change", (e) => {
    if (e.target.name === "duracion") {
      const propio = $("[name=duracionPropia]", hoja);
      propio.hidden = e.target.value !== "otra";
      if (!propio.hidden) propio.focus();
    }
  });

  // Copia de seguridad (los botones están en Ajustes)
  $("#archivo-importar").addEventListener("change", (e) => {
    if (e.target.files[0]) importar(e.target.files[0]);
    e.target.value = "";
  });

  revisarAvisos();
  iniciarExtras();
  if (typeof iniciarApuntes === "function") iniciarApuntes();

  // Registra la app para que funcione sin internet (solo si se abrió con servidor)
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }
}

iniciar();
