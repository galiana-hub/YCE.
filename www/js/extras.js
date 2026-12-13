/* =========================================================
   YCE — extras (versión 2)
   ---------------------------------------------------------
   Aquí viven las funciones nuevas:
     1. Texto y asignaturas
     2. Ajustes y colores
     3. Escritura rápida ("leer tema 3 historia 45 min mañana")
     4. Repeticiones y exámenes (tareas automáticas)
     5. Foco (pomodoro) y "estoy agobiado"
     6. Progreso y racha
     7. Volcado
     8. Dividir tareas, compartir horario, resumen de la mañana
     9. Clics y teclado de todo lo nuevo

   Este archivo se carga ANTES que app.js y solo define
   funciones. app.js las usa cuando arranca.
   ========================================================= */

/* =========================================================
   1. TEXTO Y ASIGNATURAS
   ========================================================= */

function quitarTildes(s) {
  return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/* "Física", "fisica " y "FÍSICA" son la misma asignatura */
function normMateria(m) {
  return quitarTildes(m).toLowerCase().replace(/\s+/g, " ").trim();
}

function materiasConocidas() {
  const mapa = new Map();
  const ver = (m) => {
    const k = normMateria(m);
    if (k && !mapa.has(k)) mapa.set(k, String(m).trim());
  };
  datos.tareas.forEach((t) => ver(t.materia));
  datos.examenes.forEach((e) => ver(e.materia));
  datos.repetidas.forEach((r) => ver(r.materia));
  datos.logros.forEach((l) => ver(l.materia));
  return [...mapa.values()].sort((a, b) => a.localeCompare(b, "es"));
}

/* Si ya existe "Mates", escribir "mates" lo guarda como "Mates" */
function canonMateria(texto) {
  const limpio = String(texto || "").trim();
  if (!limpio) return "";
  const k = normMateria(limpio);
  return materiasConocidas().find((m) => normMateria(m) === k) || limpio;
}

function mayuscula(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function fmtMMSS(segundos) {
  const s = Math.max(0, Math.round(segundos));
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}

function textoDias(n) {
  if (n === 0) return "hoy";
  if (n === 1) return "mañana";
  return `en ${n} días`;
}

/* =========================================================
   2. AJUSTES Y COLORES
   ========================================================= */

/* Todos son morados. "a" = el normal, "b" = el más fuerte */
const PALETAS = {
  violeta:  { nombre: "Violeta",  a: "167,139,250", b: "139,92,246" },
  lavanda:  { nombre: "Lavanda",  a: "196,181,253", b: "167,139,250" },
  indigo:   { nombre: "Índigo",   a: "129,140,248", b: "99,102,241" },
  orquidea: { nombre: "Orquídea", a: "216,180,254", b: "192,132,252" },
  ciruela:  { nombre: "Ciruela",  a: "200,130,240", b: "162,72,216" },
};

function ajustesPorDefecto() {
  return {
    paleta: "violeta",
    suave: false,          // modo con menos brillo
    inicioDia: "08:00",
    finDia: "23:00",
    foco: 25,              // minutos de foco
    descanso: 5,           // minutos de descanso
    avisoTareas: true,     // avisar cuando toca empezar una tarea
    avisoBloques: true,    // avisar antes de los bloques fijos
    avisoAntes: 5,         // minutos de antelación en los bloques
    avisoHoras: [],        // horas extra de resumen ("08:00", "20:00"…)
    resumen: false,        // aviso de la mañana
    horaResumen: "08:00",
    ultimoResumen: "",
  };
}

function aplicarTema() {
  const a = datos.ajustes;
  const p = PALETAS[a.paleta] || PALETAS.violeta;
  const raiz = document.documentElement;
  const normal = a.suave ? p.b : p.a;
  raiz.style.setProperty("--accent-rgb", normal);
  raiz.style.setProperty("--accent-2-rgb", p.b);
  raiz.style.setProperty("--accent", `rgb(${normal})`);
  raiz.style.setProperty("--accent-2", `rgb(${p.b})`);
  raiz.classList.toggle("suave", !!a.suave);

  DIA_INICIO = aMinutos(a.inicioDia);
  DIA_FIN = aMinutos(a.finDia);
  if (DIA_FIN < DIA_INICIO + 120) { DIA_INICIO = 8 * 60; DIA_FIN = 23 * 60; }
}

function renderAjustes() {
  const a = datos.ajustes;
  $("#sec-desc").textContent = "Hazla tuya.";

  const paletas = Object.entries(PALETAS).map(([k, p]) => `
    <button class="paleta ${a.paleta === k ? "is-on" : ""}" type="button" data-paleta="${k}" style="--c: rgb(${p.a})">
      <span></span>${p.nombre}
    </button>`).join("");

  const selector = (clave, lista, texto) => `
    <select data-ajuste="${clave}">${lista.map((v) => `<option value="${v}" ${Number(a[clave]) === v ? "selected" : ""}>${texto(v)}</option>`).join("")}</select>`;

  const falta = "Notification" in window && Notification.permission !== "granted";

  return `
    <p class="grupo">Color</p>
    <div class="paletas">${paletas}</div>
    <label class="fila-ajuste">
      <span>Modo suave<small>Menos brillo, para usarla de noche</small></span>
      <input type="checkbox" data-ajuste="suave" ${a.suave ? "checked" : ""}>
    </label>

    <p class="grupo">Tu día</p>
    <div class="fila-ajuste">
      <span>Empiezo a estudiar<small>Las tareas se colocan desde esta hora</small></span>
      <input type="time" data-ajuste="inicioDia" value="${esc(a.inicioDia)}">
    </div>
    <div class="fila-ajuste">
      <span>Termino<small>Y hasta esta hora</small></span>
      <input type="time" data-ajuste="finDia" value="${esc(a.finDia)}">
    </div>

    <p class="grupo">Foco</p>
    <div class="fila-ajuste">
      <span>Minutos de foco</span>
      ${selector("foco", [15, 20, 25, 30, 45, 50, 60], (v) => v + " min")}
    </div>
    <div class="fila-ajuste">
      <span>Minutos de descanso</span>
      ${selector("descanso", [3, 5, 10, 15], (v) => v + " min")}
    </div>

    <p class="grupo">Avisos</p>
    <label class="fila-ajuste">
      <span>Avisos de tareas<small>Cuando toca empezar una tarea del plan</small></span>
      <input type="checkbox" data-ajuste="avisoTareas" ${a.avisoTareas ? "checked" : ""}>
    </label>
    <label class="fila-ajuste">
      <span>Avisos de bloques<small>Antes de cada bloque fijo del horario</small></span>
      <input type="checkbox" data-ajuste="avisoBloques" ${a.avisoBloques ? "checked" : ""}>
    </label>
    <div class="fila-ajuste">
      <span>Antelación<small>Cuánto antes te aviso del bloque</small></span>
      <select data-ajuste="avisoAntes">
        ${[0, 5, 10, 15, 30].map((v) => `<option value="${v}" ${Number(a.avisoAntes) === v ? "selected" : ""}>${v ? v + " min antes" : "Al empezar"}</option>`).join("")}
      </select>
    </div>
    <div class="fila-ajuste fila-ajuste--columna">
      <span>Horas de resumen<small>A estas horas te digo lo que tienes pendiente</small></span>
      <div class="horas-aviso">
        ${(Array.isArray(a.avisoHoras) && a.avisoHoras.length)
          ? a.avisoHoras.map((h) => `<button class="chip-hora" type="button" data-quitar-hora="${h}" aria-label="Quitar las ${h}">${h} ✕</button>`).join("")
          : `<span class="ayuda">Todavía no hay horas.</span>`}
      </div>
      <div class="fila">
        <input type="time" id="nueva-hora-aviso" value="08:00">
        <button class="btn btn--ghost" type="button" data-add-hora>Añadir</button>
      </div>
    </div>
    <label class="fila-ajuste">
      <span>Resumen de la mañana<small>Qué toca hoy, a la hora que elijas</small></span>
      <input type="checkbox" data-ajuste="resumen" ${a.resumen ? "checked" : ""}>
    </label>
    ${a.resumen ? `
    <div class="fila-ajuste">
      <span>Hora del resumen</span>
      <input type="time" data-ajuste="horaResumen" value="${esc(a.horaResumen)}">
    </div>` : ""}
    <div class="fila-ajuste">
      <span>Probar<small>Mira cómo se ve un aviso</small></span>
      <button class="btn btn--ghost" type="button" data-probar-aviso>Probar</button>
    </div>
    <p class="nota-pie">Los avisos saltan mientras YCE está abierta o se usó hace poco. Para algo crítico, usa también la alarma del móvil.</p>
    ${falta ? `<button class="btn btn--ghost" type="button" data-pedir-permiso>Activar notificaciones</button>` : ""}

    <p class="grupo">Tus datos</p>
    <button class="btn btn--ghost" type="button" data-accion="compartir-horario">Compartir mi horario (imagen)</button>
    <button class="btn btn--ghost" type="button" data-accion="exportar">Guardar copia de seguridad</button>
    <button class="btn btn--ghost" type="button" data-accion="importar">Cargar copia de seguridad</button>
    <p class="nota-pie">Todo se guarda solo en este teléfono. La copia te sirve si cambias de móvil.</p>
  `;
}

/* =========================================================
   3. ESCRITURA RÁPIDA
   ---------------------------------------------------------
   "leer tema 3 historia 45 min mañana urgente"
        -> tarea, asignatura, duración, fecha y urgencia
   ========================================================= */

const DIAS_SEMANA = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };

function parseRapido(texto) {
  const r = { titulo: "", materia: "", duracion: 0, urgencia: 0, fecha: "" };
  let t = " " + String(texto || "").replace(/\s+/g, " ").trim() + " ";

  const FIN = "(?=[\\s.,;:!?]|$)";
  const re = (src) => new RegExp("(?<=\\s)" + src + FIN, "i");
  const tomar = (regex) => {
    const m = t.match(regex);
    if (m) t = t.replace(regex, " ");
    return m;
  };

  let m;
  const hoy = new Date();
  const dia = (n) => claveFecha(sumarDias(hoy, n));

  /* Urgencia */
  if (tomar(new RegExp("(?<=\\s)(urgente|urgent[ií]simo)" + FIN + "|!{2,}", "i"))) r.urgencia = 3;
  else if (tomar(re("(tranqui|sin prisa)"))) r.urgencia = 1;

  /* Duración */
  if (tomar(re("media hora"))) {
    r.duracion = 30;
  } else if ((m = tomar(re("(\\d+(?:[.,]\\d+)?)\\s*(?:h|hs|horas?)(?:\\s*(\\d{1,2})\\s*(?:min|m)?)?")))) {
    r.duracion = Math.round(parseFloat(m[1].replace(",", ".")) * 60 + (m[2] ? Number(m[2]) : 0));
  } else if ((m = tomar(re("(\\d{1,3})\\s*(?:min|mins|minutos?|m)")))) {
    r.duracion = Number(m[1]);
  }

  /* Fecha */
  if (tomar(re("pasado ma[ñn]ana"))) {
    r.fecha = dia(2);
  } else if (tomar(new RegExp("(?<=\\s)(?<!\\bla\\s)ma[ñn]ana" + FIN, "i"))) {
    r.fecha = dia(1);
  } else if (tomar(re("hoy"))) {
    r.fecha = dia(0);
  } else if ((m = tomar(re("en (\\d{1,2}) d[ií]as?")))) {
    r.fecha = dia(Number(m[1]));
  } else if ((m = tomar(re("(?:el |este |pr[oó]ximo )?(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)")))) {
    const n = DIAS_SEMANA[quitarTildes(m[1]).toLowerCase()];
    let delta = (n - hoy.getDay() + 7) % 7;
    if (delta === 0) delta = 7;
    r.fecha = dia(delta);
  } else if ((m = tomar(re("(\\d{1,2})[/\\-](\\d{1,2})(?:[/\\-](\\d{2,4}))?")))) {
    const d = Number(m[1]);
    const mes = Number(m[2]);
    let a = m[3] ? Number(m[3]) : hoy.getFullYear();
    if (a < 100) a += 2000;
    let f = new Date(a, mes - 1, d);
    const hoy0 = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    if (!m[3] && f < hoy0) f = new Date(a + 1, mes - 1, d);
    if (f.getMonth() === mes - 1) r.fecha = claveFecha(f);
  } else if ((m = tomar(re("(?:para )?el (?:d[ií]a )?(\\d{1,2})")))) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 31) {
      let f = new Date(hoy.getFullYear(), hoy.getMonth(), n);
      if (f < new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())) f = new Date(hoy.getFullYear(), hoy.getMonth() + 1, n);
      r.fecha = claveFecha(f);
    }
  }

  /* Asignatura: "@mates" o una que ya conozcas */
  let antesMateria = t;
  if ((m = tomar(new RegExp("(?<=\\s)[@#]([\\p{L}\\d]+)" + FIN, "iu")))) {
    r.materia = canonMateria(mayuscula(m[1]));
    antesMateria = antesMateria.replace(/(?<=\s)[@#](?=[\p{L}\d])/u, "");   // si queda una sola palabra, sin la @
  } else {
    const norm = quitarTildes(t).toLowerCase();
    const conocidas = materiasConocidas().sort((a, b) => b.length - a.length);
    for (const mat of conocidas) {
      const k = normMateria(mat);
      if (k.length < 2) continue;
      const mm = new RegExp("(?<=\\s)" + escapeRe(k) + FIN).exec(norm);
      if (mm) {
        r.materia = mat;
        if (norm.length === t.length) t = t.slice(0, mm.index) + " " + t.slice(mm.index + mm[0].length);
        break;
      }
    }
  }

  /* Limpiar el título */
  const limpiar = (s) => {
    s = s.replace(/\s+/g, " ").trim();
    for (let i = 0; i < 3; i++) s = s.replace(/\s+(para|el|este|de|del|a|en|por|y)$/i, "");
    return s.replace(/^(para|el)\s+/i, "").replace(/[\s,;:.\-–]+$/, "").trim();
  };
  let titulo = limpiar(t);
  // si al quitar la asignatura queda solo una palabra, la dejamos ("Estudiar historia")
  if (r.materia && titulo.split(" ").filter(Boolean).length < 2) {
    const conMateria = limpiar(antesMateria);
    if (conMateria) titulo = conMateria;
  }
  r.titulo = mayuscula(titulo) || r.materia;
  return r;
}

/* Rellena el formulario de nueva tarea con lo que has escrito */
function aplicarRapido(texto) {
  const form = $("#hoja-form");
  if (!form || !form.elements.titulo) return;
  const r = parseRapido(texto);
  form.elements.titulo.value = r.titulo;
  form.elements.materia.value = r.materia;
  form.elements.fecha.value = r.fecha;

  const dur = r.duracion || 30;
  const radios = form.elements.duracion;
  const propio = form.elements.duracionPropia;
  if ([15, 30, 45, 60, 90, 120].includes(dur)) {
    radios.value = String(dur);
    propio.hidden = true;
  } else {
    radios.value = "otra";
    propio.hidden = false;
    propio.value = dur;
  }
  form.elements.urgencia.value = String(r.urgencia || 2);
}

/* =========================================================
   4. TAREAS AUTOMÁTICAS: REPETICIONES Y EXÁMENES
   ---------------------------------------------------------
   YCE crea solas las tareas de los próximos 7 días.
   Si una automática se queda sin hacer, al día siguiente
   desaparece (sin culpa), y se crea la de ese día.
   ========================================================= */

function generarAutomaticas() {
  let cambio = false;
  const hoy = new Date();
  const hoyClave = claveFecha(hoy);
  const gen = datos.generadas;

  // 1) Las automáticas pendientes de días anteriores caducan
  const antes = datos.tareas.length;
  datos.tareas = datos.tareas.filter((t) => !((t.repetidaId || t.examenId) && !t.hecha && t.desde && t.desde < hoyClave));
  if (datos.tareas.length !== antes) cambio = true;

  // 2) Repeticiones
  for (let i = 0; i < 7; i++) {
    const f = sumarDias(hoy, i);
    const clave = claveFecha(f);
    for (const r of datos.repetidas) {
      if (!r.dias.includes(f.getDay())) continue;
      const k = `r|${r.id}|${clave}`;
      if (gen[k]) continue;
      gen[k] = 1;
      cambio = true;
      datos.tareas.push({
        id: uid(), titulo: r.titulo, materia: r.materia, duracion: r.duracion, urgencia: r.urgencia,
        fecha: clave, desde: clave, hecha: false, hechaEn: null, creada: Date.now(), repetidaId: r.id,
      });
    }
  }

  // 3) Repaso para exámenes
  for (const e of datos.examenes) {
    if (!e.repaso) continue;
    const fe = fechaDesdeClave(e.fecha);
    for (let i = 0; i < 7; i++) {
      const f = sumarDias(hoy, i);
      const faltan = diasEntre(f, fe);
      if (faltan < 1 || faltan > e.repaso) continue;
      const clave = claveFecha(f);
      const k = `e|${e.id}|${clave}`;
      if (gen[k]) continue;
      gen[k] = 1;
      cambio = true;
      datos.tareas.push({
        id: uid(),
        titulo: `Repasar ${e.materia}${e.titulo ? ": " + e.titulo : ""}`,
        materia: e.materia, duracion: e.minutos || 45, urgencia: faltan <= 2 ? 3 : 2,
        fecha: clave, desde: clave, hecha: false, hechaEn: null, creada: Date.now(), examenId: e.id,
      });
    }
  }

  // 4) Orden en la casa: claves viejas fuera
  const limite = claveFecha(sumarDias(hoy, -45));
  for (const k of Object.keys(gen)) {
    if (k.split("|")[2] < limite) { delete gen[k]; cambio = true; }
  }

  return cambio;
}

/* Borra las tareas automáticas pendientes de una repetición o examen
   (para que se vuelvan a crear con los datos nuevos) */
function limpiarAutomaticas(tipo, id) {
  const campo = tipo === "e" ? "examenId" : "repetidaId";
  const yaHechas = new Set(datos.tareas.filter((t) => t[campo] === id && t.hecha).map((t) => t.desde));
  datos.tareas = datos.tareas.filter((t) => !(t[campo] === id && !t.hecha));
  const prefijo = `${tipo}|${id}|`;
  for (const k of Object.keys(datos.generadas)) {
    if (k.startsWith(prefijo) && !yaHechas.has(k.slice(prefijo.length))) delete datos.generadas[k];
  }
}

function repetirHTML(dias) {
  return `
    <div class="campo"><span>Repetir (opcional)</span>
      ${opciones("repetir", ORDEN_DIAS.map((d) => [d, NOMBRES_DIA[d]]), dias, "checkbox")}
      <small class="ayuda">Elige días y YCE la crea sola cada semana.</small>
    </div>`;
}

function formRepetida(id) {
  const r = datos.repetidas.find((x) => x.id === id);
  if (!r) return;
  const duraciones = [15, 30, 45, 60, 90, 120];
  abrirHoja({
    titulo: "Editar repetición",
    campos: `
      <label class="campo"><span>Tarea</span>
        <input type="text" name="titulo" value="${esc(r.titulo)}" required maxlength="120"></label>
      <label class="campo"><span>Asignatura</span>
        <input type="text" name="materia" value="${esc(r.materia)}" list="lista-materias" maxlength="40">
        <datalist id="lista-materias">${materiasConocidas().map((m) => `<option value="${esc(m)}">`).join("")}</datalist></label>
      <div class="campo"><span>Duración</span>${opciones("duracion", duraciones.map((d) => [d, duracionTexto(d)]), r.duracion)}</div>
      <div class="campo"><span>Urgencia</span>${opciones("urgencia", Object.entries(URGENCIAS), r.urgencia)}</div>
      <div class="campo"><span>Días</span>${opciones("repetir", ORDEN_DIAS.map((d) => [d, NOMBRES_DIA[d]]), r.dias, "checkbox")}</div>
    `,
    alGuardar: (f) => {
      const titulo = f.get("titulo").trim();
      const dias = f.getAll("repetir").map(Number);
      if (!titulo) return "Escribe qué hay que hacer.";
      if (!dias.length) return "Elige al menos un día.";
      Object.assign(r, {
        titulo, dias, materia: canonMateria(f.get("materia")),
        duracion: Number(f.get("duracion")) || r.duracion, urgencia: Number(f.get("urgencia")) || 2,
      });
      limpiarAutomaticas("r", r.id);
      avisar("Repetición guardada.");
    },
    alBorrar: () => {
      datos.repetidas = datos.repetidas.filter((x) => x.id !== id);
      limpiarAutomaticas("r", id);
      avisar("Repetición borrada.");
    },
  });
}

/* ---------- Exámenes ---------- */

function proximosExamenes() {
  const hoy = new Date();
  return datos.examenes
    .map((e) => ({ ...e, dias: diasEntre(hoy, fechaDesdeClave(e.fecha)) }))
    .filter((e) => e.dias >= 0)
    .sort((a, b) => a.dias - b.dias);
}

function nombreExamen(e) {
  return `${e.materia || e.titulo}${e.materia && e.titulo ? ": " + e.titulo : ""}`;
}

function htmlExamen(e) {
  const n = diasEntre(new Date(), fechaDesdeClave(e.fecha));
  const pasado = n < 0;
  const grande = pasado ? "—" : n === 0 ? "Hoy" : n;
  const peque = pasado ? "pasó" : n === 0 ? "" : n === 1 ? "día" : "días";
  return `
    <div class="item ${!pasado && n <= 2 ? "item--alerta" : ""} ${pasado ? "item--hecha" : ""}" data-editar-examen="${e.id}" role="button" tabindex="0">
      <span class="cuenta"><b>${grande}</b><small>${peque}</small></span>
      <span class="item__cuerpo">
        <span class="item__titulo">${esc(nombreExamen(e))}</span>
        <span class="item__meta">
          <span>${fmtDiaCorto.format(fechaDesdeClave(e.fecha))}</span>
          ${e.repaso ? `<span class="etiqueta">Repaso ${e.repaso} días</span>` : '<span class="etiqueta etiqueta--gris">Sin repaso</span>'}
        </span>
      </span>
    </div>`;
}

function renderExamenes() {
  $("#sec-desc").textContent = "Pon la fecha y YCE reparte el repaso en los días anteriores.";
  if (!datos.examenes.length) {
    return `<div class="vacio">No hay exámenes.<br>Toca “Examen”, pon la fecha y yo preparo los días de repaso.</div>`;
  }
  const prox = proximosExamenes();
  const pasados = datos.examenes
    .filter((e) => diasEntre(new Date(), fechaDesdeClave(e.fecha)) < 0)
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, 5);
  let html = "";
  if (prox.length) html += `<p class="grupo">Próximos</p>` + prox.map(htmlExamen).join("");
  if (pasados.length) html += `<p class="grupo">Pasados</p>` + pasados.map(htmlExamen).join("");
  return html;
}

function formExamen(id) {
  const e = datos.examenes.find((x) => x.id === id) || { materia: "", titulo: "", fecha: "", repaso: 5, minutos: 45 };
  abrirHoja({
    titulo: id ? "Editar examen" : "Nuevo examen",
    campos: `
      <label class="campo"><span>Asignatura</span>
        <input type="text" name="materia" value="${esc(e.materia)}" placeholder="Ej: Física" list="lista-materias" required maxlength="40">
        <datalist id="lista-materias">${materiasConocidas().map((m) => `<option value="${esc(m)}">`).join("")}</datalist></label>
      <label class="campo"><span>Qué entra (opcional)</span>
        <input type="text" name="titulo" value="${esc(e.titulo)}" placeholder="Ej: Temas 1 al 4" maxlength="80"></label>
      <label class="campo"><span>Fecha del examen</span>
        <input type="date" name="fecha" value="${esc(e.fecha)}" required></label>
      <div class="campo"><span>Días de repaso antes del examen</span>
        ${opciones("repaso", [[0, "Ninguno"], [3, "3"], [5, "5"], [7, "7"]], e.repaso)}</div>
      <div class="campo"><span>Minutos por sesión de repaso</span>
        ${opciones("minutos", [[30, "30"], [45, "45"], [60, "1 h"], [90, "1 h 30"]], e.minutos)}</div>
    `,
    alGuardar: (f) => {
      const materia = canonMateria(f.get("materia"));
      if (!materia) return "Pon la asignatura.";
      if (!f.get("fecha")) return "Pon la fecha del examen.";
      const valores = {
        materia, titulo: f.get("titulo").trim(), fecha: f.get("fecha"),
        repaso: Number(f.get("repaso")) || 0, minutos: Number(f.get("minutos")) || 45,
      };
      let examenId = id;
      if (id) Object.assign(datos.examenes.find((x) => x.id === id), valores);
      else { examenId = uid(); datos.examenes.push({ id: examenId, ...valores }); }
      limpiarAutomaticas("e", examenId);
      avisar(valores.repaso ? "Examen guardado. Ya preparé los días de repaso." : "Examen guardado.");
    },
    alBorrar: id ? () => {
      datos.examenes = datos.examenes.filter((x) => x.id !== id);
      limpiarAutomaticas("e", id);
      avisar("Examen borrado.");
    } : null,
  });
}

/* Aviso en HOY cuando se acerca un examen */
function bannerExamenes() {
  return proximosExamenes()
    .filter((e) => e.dias <= 7)
    .slice(0, 2)
    .map((e) => `<a class="aviso aviso--examen" href="#examenes"><strong>Examen de ${esc(nombreExamen(e))}</strong> · ${textoDias(e.dias)}</a>`)
    .join("");
}

/* =========================================================
   5. FOCO (POMODORO) Y "ESTOY AGOBIADO"
   ---------------------------------------------------------
   El tiempo se calcula con la hora de fin, así que sigue
   bien aunque cierres la app o el teléfono se duerma.
   ========================================================= */

const CLAVE_FOCO = "yce-foco-v1";
const CIRCUNFERENCIA = 339.292;   // 2 · π · 54

function cargarFoco() {
  try {
    const f = JSON.parse(localStorage.getItem(CLAVE_FOCO) || "null");
    return f && f.fase ? f : null;
  } catch (error) {
    return null;
  }
}

let foco = cargarFoco();
let focoSeleccion;          // undefined = la tarea de AHORA
let focoMinElegido = null;  // null = el de ajustes
let wake = null;

function guardarFoco() {
  try {
    if (foco) localStorage.setItem(CLAVE_FOCO, JSON.stringify(foco));
    else localStorage.removeItem(CLAVE_FOCO);
  } catch (error) { /* sin guardar, pero sigue funcionando */ }
}

function restanteDe(f) {
  if (!f || f.fase === "fin") return 0;
  if (f.pausadoRest != null) return f.pausadoRest;
  return Math.max(0, Math.ceil((f.fin - Date.now()) / 1000));
}

function focoRestante() {
  return restanteDe(foco);
}

function minutosFocoElegido() {
  return focoMinElegido != null ? focoMinElegido : datos.ajustes.foco;
}

function empezarFoco({ min, tareaId = "", modo = "pomodoro", ciclo = 1 }) {
  const total = Math.max(1, Math.round(min * 60));
  foco = { fase: "foco", total, fin: Date.now() + total * 1000, pausadoRest: null, tareaId, modo, ciclo };
  guardarFoco();
  pedirPermiso(true);
  renderFoco();
}

function registrarSesion(min, tareaId) {
  min = Math.round(min);
  if (min < 1) return;
  const t = tareaId ? datos.tareas.find((x) => x.id === tareaId) : null;
  datos.sesiones.push({ id: uid(), dia: claveFecha(new Date()), materia: t ? t.materia || "" : "", min, tareaId: tareaId || "" });
  guardar();
}

/* Pasa de foco a descanso (o termina) cuando se acaba el tiempo */
function revisarFoco() {
  if (!foco || foco.fase === "fin" || foco.pausadoRest != null) return;
  if (Date.now() < foco.fin) return;

  const f = foco;
  const tarde = Date.now() - f.fin > 120000;   // si volviste tarde, solo aviso dentro de la app
  const aviso = (titulo, cuerpo) => (tarde ? avisar(`${titulo}. ${cuerpo}`) : notificar(titulo, cuerpo));

  if (f.fase === "foco") {
    if (f.modo === "arranque") {
      foco = { ...f, fase: "fin", fin: 0, msg: "arranque" };
      aviso("Ya empezaste", "Lo difícil ya pasó. ¿Sigues un poco más?");
    } else {
      const largo = f.ciclo % 4 === 0;
      const min = largo ? Math.max(15, datos.ajustes.descanso * 3) : datos.ajustes.descanso;
      foco = { fase: "descanso", total: min * 60, fin: Date.now() + min * 60000, pausadoRest: null, tareaId: f.tareaId, modo: f.modo, ciclo: f.ciclo, largo };
      aviso("Foco terminado", `Descansa ${min} min. Buen trabajo.`);
    }
    guardarFoco();
    registrarSesion(f.total / 60, f.tareaId);   // el estado ya cambió, no hay bucle
  } else {
    foco = { ...f, fase: "fin", fin: 0, msg: "descanso" };
    guardarFoco();
    aviso("Descanso terminado", "¿Otro foco?");
  }

  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (error) { /* nada */ }
  if (rutaActual() === "foco") renderFoco();
  else refrescar();
}

function pararFoco() {
  const f = foco;
  foco = null;
  guardarFoco();
  if (f && f.fase === "foco") {
    const hecho = (f.total - restanteDe(f)) / 60;
    if (hecho >= 5) registrarSesion(hecho, f.tareaId);   // menos de 5 min no cuenta
  }
  renderFoco();
}

async function mantenerPantalla(activar) {
  try {
    if (activar && !wake && "wakeLock" in navigator) {
      wake = await navigator.wakeLock.request("screen");
      wake.addEventListener("release", () => { wake = null; });
    } else if (!activar && wake) {
      await wake.release();
      wake = null;
    }
  } catch (error) { /* si no se puede, da igual */ }
}

function renderFoco() {
  const fase = $("#foco-fase");
  if (!fase) return;
  const tarea = $("#foco-tarea"), msg = $("#foco-msg"), cfg = $("#foco-config"), acc = $("#foco-acciones"), ciclo = $("#foco-ciclo");
  const t = foco && foco.tareaId ? datos.tareas.find((x) => x.id === foco.tareaId) : null;

  cfg.innerHTML = "";
  msg.textContent = "";
  ciclo.textContent = "";
  $(".screen--foco").dataset.fase = foco ? foco.fase : "idle";

  if (!foco) {
    const sel = focoSeleccion !== undefined ? focoSeleccion : (itemActual && itemActual.tipo === "tarea" ? itemActual.tarea.id : "");
    const mins = [...new Set([15, 25, 45, 60, datos.ajustes.foco])].sort((a, b) => a - b);
    fase.textContent = "Foco";
    tarea.textContent = "Una cosa, sin distracciones";
    cfg.innerHTML = `
      <label class="campo"><span>¿En qué te enfocas?</span>
        <select id="foco-sel">
          <option value="">Foco libre</option>
          ${tareasPendientes().filter(disponibleHoy).map((x) => `<option value="${x.id}" ${x.id === sel ? "selected" : ""}>${esc(x.titulo)}</option>`).join("")}
        </select></label>
      <div class="campo"><span>Minutos</span>
        ${opciones("focomin", mins.map((m) => [m, m]), minutosFocoElegido())}</div>`;
    acc.innerHTML = `<button class="btn btn--primary" type="button" data-foco="empezar">Empezar</button>`;
  } else if (foco.fase === "foco") {
    fase.textContent = foco.modo === "arranque" ? "Arranque" : "Foco";
    ciclo.textContent = foco.modo === "arranque" ? "" : `Ciclo ${foco.ciclo}`;
    tarea.textContent = t ? t.titulo : "Foco libre";
    msg.textContent = foco.pausadoRest != null ? "En pausa." : "Solo esto. Lo demás puede esperar.";
    acc.innerHTML = `
      <button class="btn btn--primary" type="button" data-foco="${foco.pausadoRest != null ? "reanudar" : "pausar"}">${foco.pausadoRest != null ? "Reanudar" : "Pausar"}</button>
      ${t && !t.hecha ? '<button class="btn btn--ghost" type="button" data-foco="terminar">Terminé la tarea</button>' : ""}
      <button class="btn btn--ghost" type="button" data-foco="parar">Parar</button>`;
  } else if (foco.fase === "descanso") {
    fase.textContent = foco.largo ? "Descanso largo" : "Descanso";
    ciclo.textContent = `Ciclo ${foco.ciclo}`;
    tarea.textContent = "Respira. Bebe agua.";
    msg.textContent = "Levántate un momento. Aquí te espero.";
    acc.innerHTML = `
      <button class="btn btn--primary" type="button" data-foco="otro">Saltar descanso</button>
      <button class="btn btn--ghost" type="button" data-foco="parar">Parar</button>`;
  } else if (foco.msg === "arranque") {
    fase.textContent = "Ya empezaste";
    tarea.textContent = t ? t.titulo : "Buen arranque";
    msg.textContent = "Lo difícil ya pasó. ¿Sigues un poco más?";
    acc.innerHTML = `
      <button class="btn btn--primary" type="button" data-foco="seguir">Seguir 10 min</button>
      ${t && !t.hecha ? '<button class="btn btn--ghost" type="button" data-foco="terminar">Terminé la tarea</button>' : ""}
      <button class="btn btn--ghost" type="button" data-foco="cerrar">Por hoy está bien</button>`;
  } else {
    fase.textContent = "Descanso terminado";
    tarea.textContent = "¿Otro foco?";
    acc.innerHTML = `
      <button class="btn btn--primary" type="button" data-foco="otro">Otro foco · ${datos.ajustes.foco} min</button>
      <button class="btn btn--ghost" type="button" data-foco="cerrar">Terminar</button>`;
  }

  pintarFoco();
  mantenerPantalla(!!foco && foco.fase !== "fin" && rutaActual() === "foco" && !document.hidden);
}

/* Solo mueve el reloj y el anillo (se llama cada medio segundo) */
function pintarFoco() {
  const tiempo = $("#foco-tiempo"), anillo = $("#foco-anillo");
  if (!tiempo || !anillo) return;
  let rest, total;
  if (!foco) {
    total = minutosFocoElegido() * 60;
    rest = total;
  } else {
    total = foco.total;
    rest = focoRestante();
  }
  tiempo.textContent = fmtMMSS(rest);
  const lleno = !foco ? 0 : foco.fase === "fin" ? CIRCUNFERENCIA : CIRCUNFERENCIA * (1 - rest / total);
  anillo.style.strokeDashoffset = String(lleno);
}

function accionFoco(accion) {
  const id = foco ? foco.tareaId : "";
  switch (accion) {
    case "empezar": {
      const sel = $("#foco-sel");
      empezarFoco({ min: minutosFocoElegido(), tareaId: sel ? sel.value : "" });
      break;
    }
    case "pausar":
      foco.pausadoRest = focoRestante();
      foco.fin = 0;
      guardarFoco();
      renderFoco();
      break;
    case "reanudar":
      foco.fin = Date.now() + foco.pausadoRest * 1000;
      foco.pausadoRest = null;
      guardarFoco();
      renderFoco();
      break;
    case "parar":
      pararFoco();
      break;
    case "terminar": {
      pararFoco();
      const t = datos.tareas.find((x) => x.id === id);
      if (t && !t.hecha) marcarHecha(id);
      break;
    }
    case "otro":
      empezarFoco({ min: datos.ajustes.foco, tareaId: id, ciclo: (foco && foco.ciclo ? foco.ciclo : 0) + 1 });
      break;
    case "seguir":
      empezarFoco({ min: 10, tareaId: id, modo: "arranque" });
      break;
    case "cerrar":
      foco = null;
      guardarFoco();
      renderFoco();
      break;
  }
}

/* ---------- Estoy agobiado ---------- */

let agobioIdx = 0;

function abrirModal(html) {
  $("#modal-cuerpo").innerHTML = `<div class="hoja__asa" aria-hidden="true"></div>${html}`;
  if (!$("#modal").open) $("#modal").showModal();
}

function cerrarModal() {
  if ($("#modal").open) $("#modal").close();
}

function abrirAgobio() {
  const pend = tareasPendientes()
    .filter(disponibleHoy)
    .sort((a, b) => (Number(a.duracion) || 30) - (Number(b.duracion) || 30) || prioridad(a) - prioridad(b));

  if (!pend.length) {
    abrirModal(`
      <h2 class="hoja__titulo">Tranquilo.</h2>
      <p class="modal__sub">No tienes nada pendiente ahora mismo. Respira: inhala 4 segundos, sostén 4, saca el aire en 6. Repítelo tres veces.</p>
      <div class="hoja__botones"><button class="btn btn--primary" type="button" data-cerrar-modal>Vale</button></div>`);
    return;
  }

  const t = pend[agobioIdx % pend.length];
  abrirModal(`
    <h2 class="hoja__titulo">Tranquilo. Solo una cosa.</h2>
    <p class="modal__grande">${esc(t.titulo)}</p>
    <p class="modal__sub">Solo 5 minutos. Si después quieres parar, paras. Empezar es lo único que cuenta.</p>
    <div class="hoja__botones">
      <button class="btn btn--primary" type="button" data-agobio-empezar="${t.id}">Empezar 5 minutos</button>
      ${pend.length > 1 ? '<button class="btn btn--ghost" type="button" data-agobio-otra>Otra tarea</button>' : ""}
      <button class="btn btn--ghost" type="button" data-cerrar-modal>Cerrar</button>
    </div>`);
}

/* =========================================================
   6. PROGRESO Y RACHA
   ========================================================= */

function diasConActividad() {
  const dias = new Set(datos.logros.map((l) => l.dia));
  datos.sesiones.forEach((s) => { if (s.min >= 10) dias.add(s.dia); });
  return dias;
}

/* La racha no se rompe hasta que pasa un día entero sin hacer nada */
function calcularRacha() {
  const dias = diasConActividad();
  const hoy = new Date();
  let d = dias.has(claveFecha(hoy)) ? hoy : sumarDias(hoy, -1);
  let n = 0;
  while (dias.has(claveFecha(d))) { n++; d = sumarDias(d, -1); }
  return { n, hoy: dias.has(claveFecha(hoy)) };
}

function mejorRacha() {
  const dias = [...diasConActividad()].sort();
  let mejor = 0, actual = 0, prev = null;
  for (const d of dias) {
    actual = prev && diasEntre(fechaDesdeClave(prev), fechaDesdeClave(d)) === 1 ? actual + 1 : 1;
    mejor = Math.max(mejor, actual);
    prev = d;
  }
  return mejor;
}

/* Minutos por asignatura entre dos días (incluidos).
   Si una tarea tuvo sesiones de foco, cuentan esas; si no, su duración. */
function tiempoPorMateria(desde, hasta) {
  const ses = datos.sesiones.filter((s) => s.dia >= desde && s.dia <= hasta);
  const conSesion = new Set(ses.filter((s) => s.tareaId).map((s) => s.tareaId));
  const mapa = new Map();
  const sumar = (materia, min) => {
    const k = normMateria(materia) || "_";
    const previo = mapa.get(k) || { nombre: materia || "Sin asignatura", min: 0 };
    previo.min += min;
    mapa.set(k, previo);
  };
  ses.forEach((s) => sumar(s.materia, s.min));
  datos.logros.filter((l) => l.dia >= desde && l.dia <= hasta && !conSesion.has(l.id)).forEach((l) => sumar(l.materia, l.min));
  return [...mapa.values()].sort((a, b) => b.min - a.min);
}

function renderProgreso() {
  $("#sec-desc").textContent = "Sin juzgar. Solo para que veas lo que ya has hecho.";
  const hoy = new Date();
  const dia = (n) => claveFecha(sumarDias(hoy, -n));
  const entre = (l, a, b) => l.dia >= a && l.dia <= b;

  const hechas7 = datos.logros.filter((l) => entre(l, dia(6), dia(0)));
  const hechasAntes = datos.logros.filter((l) => entre(l, dia(13), dia(7)));
  const racha = calcularRacha();
  const materias = tiempoPorMateria(dia(6), dia(0));
  const totalMin = materias.reduce((s, m) => s + m.min, 0);
  const ses7 = datos.sesiones.filter((s) => s.dia >= dia(6) && s.dia <= dia(0));
  const minFoco = ses7.reduce((s, x) => s + x.min, 0);

  const letras = ["D", "L", "M", "X", "J", "V", "S"];
  const cols = [];
  for (let i = 6; i >= 0; i--) {
    const f = sumarDias(hoy, -i);
    cols.push({ n: hechas7.filter((l) => l.dia === claveFecha(f)).length, letra: letras[f.getDay()], hoy: i === 0 });
  }
  const max = Math.max(1, ...cols.map((c) => c.n));

  let mensaje;
  if (!hechas7.length && !hechasAntes.length) mensaje = "Aquí irá apareciendo lo que vayas terminando.";
  else if (hechas7.length > hechasAntes.length) mensaje = `Llevas ${hechas7.length - hechasAntes.length} más que la semana pasada.`;
  else if (hechas7.length === hechasAntes.length) mensaje = "Igual que la semana pasada. Constancia.";
  else mensaje = "Esta semana va más tranquila. Nada pasa: empieza por una pequeña.";

  const pendientes = datos.tareas.filter((t) => !t.hecha && disponibleHoy(t));
  const vencidas = pendientes.filter((t) => t.fecha && diasEntre(hoy, fechaDesdeClave(t.fecha)) < 0).length;
  const maxMat = Math.max(1, ...materias.map((m) => m.min));

  return `
    <div class="stats">
      <div class="stat"><b>${racha.n}</b><span>${racha.n === 1 ? "día de racha" : "días de racha"}</span></div>
      <div class="stat"><b>${hechas7.length}</b><span>tareas en 7 días</span></div>
      <div class="stat"><b>${duracionTexto(totalMin)}</b><span>dedicados</span></div>
      <div class="stat"><b>${mejorRacha()}</b><span>mejor racha</span></div>
    </div>
    <p class="aviso">${mensaje}</p>

    <p class="grupo">Tareas terminadas por día</p>
    <div class="cols">
      ${cols.map((c) => `
        <div class="col ${c.hoy ? "col--hoy" : ""}">
          <span class="col__n">${c.n || ""}</span>
          <span class="col__barra" style="height:${c.n ? Math.max(8, (c.n / max) * 100) : 3}%"></span>
          <span class="col__letra">${c.letra}</span>
        </div>`).join("")}
    </div>

    <p class="grupo">Tiempo por asignatura (7 días)</p>
    ${materias.length ? `<div class="barras">${materias.slice(0, 6).map((m) => `
      <div class="barra">
        <div class="barra__cab"><span>${esc(m.nombre)}</span><span>${duracionTexto(m.min)}</span></div>
        <div class="barra__pista"><span style="width:${(m.min / maxMat) * 100}%"></span></div>
      </div>`).join("")}</div>` : `<div class="vacio">Todavía no hay datos. Termina una tarea o usa el foco.</div>`}

    <p class="grupo">Foco</p>
    <div class="item"><span class="item__cuerpo">
      <span class="item__titulo">${ses7.length ? `${ses7.length} sesión${ses7.length > 1 ? "es" : ""} · ${duracionTexto(minFoco)}` : "Sin sesiones esta semana"}</span>
      <span class="item__meta"><a href="#foco" style="color:var(--accent)">Empezar un foco</a></span>
    </span></div>

    <p class="grupo">Pendiente</p>
    <div class="item"><span class="item__cuerpo">
      <span class="item__titulo">${pendientes.length} tarea${pendientes.length === 1 ? "" : "s"} por hacer</span>
      <span class="item__meta">${vencidas ? `<span>${vencidas} con la fecha pasada. Muévelas o bórralas sin culpa.</span>` : "<span>Al día.</span>"}</span>
    </span></div>
  `;
}

/* Lo de arriba de AHORA: racha, examen, foco en marcha */
function pintarExtrasAhora() {
  const cont = $("#ahora-chips");
  if (!cont) return;
  const chips = [];
  if (foco) {
    const txt = foco.fase === "fin" ? "Foco terminado" : `${foco.fase === "descanso" ? "Descanso" : "Foco"} ${fmtMMSS(focoRestante())}`;
    chips.push(`<a class="chip chip--foco" href="#foco">${txt}</a>`);
  }
  if (!itemActual) chips.push(`<a class="chip" href="#libre">Ideas para tu rato libre</a>`);
  const r = calcularRacha();
  if (r.n > 0) chips.push(`<a class="chip" href="#progreso">Racha ${r.n} ${r.n === 1 ? "día" : "días"}</a>`);
  const ex = proximosExamenes().find((e) => e.dias <= 14);
  if (ex) chips.push(`<a class="chip ${ex.dias <= 2 ? "chip--alerta" : ""}" href="#examenes">Examen ${esc(ex.materia || ex.titulo)} · ${textoDias(ex.dias)}</a>`);
  cont.innerHTML = chips.join("");
}

/* Lo que se ve debajo de cada cuadro del menú */
function resumenExtras() {
  const prox = proximosExamenes()[0];
  const n = datos.volcado.length;
  const r = calcularRacha();
  return {
    examenes: prox ? `${esc(prox.materia || prox.titulo)} ${textoDias(prox.dias)}` : "Fechas y repaso",
    foco: foco ? "En marcha" : "Pomodoro",
    progreso: r.n ? `Racha de ${r.n} ${r.n === 1 ? "día" : "días"}` : "Lo que llevas hecho",
    volcado: n ? `${n} cosa${n > 1 ? "s" : ""} por ordenar` : "Vacía la cabeza",
    libre: resumenLibre(),
  };
}

/* =========================================================
   7. VOLCADO
   ========================================================= */

/* ---------- Volcado: vaciar la cabeza ---------- */

function renderVolcado() {
  $("#sec-desc").textContent = "Escribe lo que sea y sigue. Ordenarlo viene después.";
  const items = [...datos.volcado].sort((a, b) => b.creada - a.creada);
  return `
    <form class="rapido" data-form-volcado autocomplete="off">
      <input type="text" name="texto" placeholder="Lo que tengas en la cabeza…" maxlength="200" enterkeyhint="done">
      <button class="btn btn--primary" type="submit" aria-label="Añadir">+</button>
    </form>
    ${items.length ? items.map((v) => `
      <div class="item" data-editar-volcado="${v.id}" role="button" tabindex="0">
        <span class="item__cuerpo">
          <span class="item__titulo">${esc(v.texto)}</span>
          <span class="item__meta"><span>${fechaAmigable(claveFecha(new Date(v.creada)))}</span></span>
        </span>
        <button class="chip-btn" type="button" data-volcado-tarea="${v.id}">→ Tarea</button>
      </div>`).join("") : `<div class="vacio">Vacío. Cuando algo te dé vueltas en la cabeza, apúntalo aquí.</div>`}`;
}

function formVolcado(id) {
  const v = datos.volcado.find((x) => x.id === id);
  if (!v) return;
  abrirHoja({
    titulo: "Editar apunte",
    campos: `
      <label class="campo"><span>Apunte</span><textarea name="texto" required maxlength="400">${esc(v.texto)}</textarea></label>
      <button class="btn btn--ghost" type="button" data-volcado-tarea="${v.id}">Convertir en tarea</button>`,
    alGuardar: (f) => {
      const texto = f.get("texto").trim();
      if (!texto) return "Escribe algo.";
      v.texto = texto;
    },
    alBorrar: () => {
      datos.volcado = datos.volcado.filter((x) => x.id !== id);
      avisar("Borrado.");
    },
  });
}

/* =========================================================
   8. DIVIDIR TAREAS, COMPARTIR HORARIO, RESUMEN DE LA MAÑANA
   ========================================================= */

const PASOS_EJEMPLO = [
  "Reunir lo que necesito",
  "Empezar: solo la primera parte",
  "Seguir con el resto",
  "Revisar y terminar",
];

function formDividir(id) {
  const t = datos.tareas.find((x) => x.id === id);
  if (!t) return;
  abrirHoja({
    titulo: "Dividir en pasos",
    campos: `
      <p class="ayuda">Una tarea grande asusta. Escríbela en pasos pequeños, uno por línea. “${esc(t.titulo)}” se reemplaza por ellos.</p>
      <label class="campo"><span>Pasos (uno por línea)</span>
        <textarea name="pasos" required placeholder="Reunir apuntes&#10;Hacer la primera parte&#10;Revisar"></textarea></label>
      <button class="btn btn--ghost" type="button" data-pasos-ejemplo>Usar pasos de ejemplo</button>`,
    alGuardar: (f) => {
      const pasos = f.get("pasos").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 12);
      if (pasos.length < 2) return "Escribe al menos 2 pasos, uno por línea.";
      const dur = Math.max(10, Math.round((Number(t.duracion) || 30) / pasos.length / 5) * 5);
      const nuevas = pasos.map((paso, i) => ({
        id: uid(), titulo: paso, materia: t.materia, duracion: dur, urgencia: t.urgencia,
        fecha: t.fecha || "", desde: t.desde || "", padre: t.titulo,
        hecha: false, hechaEn: null, creada: Date.now() + i,
      }));
      datos.tareas = datos.tareas.filter((x) => x.id !== t.id);
      datos.tareas.push(...nuevas);
      avisar(`Listo: ${pasos.length} pasos pequeños.`);
    },
  });
}

async function compartirHorario() {
  if (!datos.bloques.length) { avisar("Primero añade tus bloques en Horario."); return; }

  const lunes = sumarDias(new Date(), -((new Date().getDay() + 6) % 7));
  const dias = ORDEN_DIAS.map((_, i) => sumarDias(lunes, i));
  const porDia = dias.map((d) => bloquesDelDia(d));

  let minIni = 1440, maxFin = 0;
  porDia.forEach((l) => l.forEach((b) => { minIni = Math.min(minIni, b.inicio); maxFin = Math.max(maxFin, b.fin); }));
  minIni = Math.max(0, Math.floor((minIni - 30) / 60) * 60);
  maxFin = Math.min(1440, Math.ceil((maxFin + 30) / 60) * 60);
  if (maxFin - minIni < 360) maxFin = Math.min(1440, minIni + 360);

  const horas = (maxFin - minIni) / 60;
  const W = 1080, mx = 40, colEt = 90, top = 260;
  const alto = Math.max(40, Math.min(84, Math.floor(1500 / horas)));
  const H = top + horas * alto + 110;
  const colW = (W - mx * 2 - colEt) / 7;

  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d");
  const rgb = getComputedStyle(document.documentElement).getPropertyValue("--accent-rgb").trim() || "167,139,250";
  const fuente = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

  const caja = (x, y, w, h, r) => {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  };
  const recortar = (txt, ancho) => {
    if (c.measureText(txt).width <= ancho) return txt;
    while (txt.length > 1 && c.measureText(txt + "…").width > ancho) txt = txt.slice(0, -1);
    return txt + "…";
  };

  c.fillStyle = "#000";
  c.fillRect(0, 0, W, H);

  c.fillStyle = "#F2F0EA";
  c.font = `800 76px ${fuente}`;
  c.fillText("Mi horario", mx, 120);
  c.fillStyle = `rgb(${rgb})`;
  c.fillText(".", mx + c.measureText("Mi horario").width, 120);
  c.fillStyle = "#8E8C93";
  c.font = `600 28px ${fuente}`;
  c.fillText("YCE · You Can End It", mx, 170);

  // días
  c.textAlign = "center";
  c.font = `700 30px ${fuente}`;
  ORDEN_DIAS.forEach((d, i) => {
    c.fillStyle = `rgb(${rgb})`;
    c.fillText(NOMBRES_DIA[d], mx + colEt + i * colW + colW / 2, top - 28);
  });

  // horas
  c.font = `500 22px ${fuente}`;
  for (let h = 0; h <= horas; h++) {
    const y = top + h * alto;
    c.strokeStyle = "#1c1c20";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(mx + colEt, y);
    c.lineTo(W - mx, y);
    c.stroke();
    if (h < horas) {
      c.fillStyle = "#77757d";
      c.textAlign = "right";
      c.fillText(aHora(minIni + h * 60), mx + colEt - 14, y + 26);
    }
  }

  // bloques
  porDia.forEach((lista, i) => {
    lista.forEach((b) => {
      const ini = Math.max(b.inicio, minIni), fin = Math.min(b.fin, maxFin);
      if (fin <= ini) return;
      const x = mx + colEt + i * colW + 4;
      const y = top + ((ini - minIni) / 60) * alto + 2;
      const w = colW - 8;
      const h = ((fin - ini) / 60) * alto - 4;
      caja(x, y, w, h, 12);
      c.fillStyle = `rgba(${rgb},0.22)`;
      c.fill();
      c.strokeStyle = `rgba(${rgb},0.75)`;
      c.lineWidth = 2;
      c.stroke();
      c.save();
      caja(x, y, w, h, 12);
      c.clip();
      c.textAlign = "left";
      c.fillStyle = "#F2F0EA";
      c.font = `700 22px ${fuente}`;
      c.fillText(recortar(b.bloque.nombre, w - 18), x + 10, y + 30);
      if (h > 62) {
        c.fillStyle = "#B8B5C0";
        c.font = `500 16px ${fuente}`;
        c.fillText(`${aHora(b.inicio)}–${aHora(b.fin)}`, x + 10, y + 54);
      }
      c.restore();
    });
  });

  c.textAlign = "center";
  c.fillStyle = "#55535A";
  c.font = `600 22px ${fuente}`;
  c.fillText("Hecho con YCE", W / 2, H - 40);

  const blob = await new Promise((ok) => cv.toBlob(ok, "image/png"));
  if (!blob) { avisar("No se pudo crear la imagen."); return; }
  const archivo = new File([blob], "mi-horario-yce.png", { type: "image/png" });

  try {
    if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
      await navigator.share({ files: [archivo], title: "Mi horario" });
      return;
    }
  } catch (error) {
    if (error && error.name === "AbortError") return;   // cerró el menú de compartir
  }
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(blob);
  enlace.download = "mi-horario-yce.png";
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 3000);
  avisar("Imagen descargada.");
}

/* ---------- Resumen de la mañana ---------- */

function resumenDelDia() {
  const hoyClave = claveFecha(new Date());
  const pend = tareasPendientes().filter(disponibleHoy);
  const delDia = pend.filter((t) => !t.fecha || t.fecha <= hoyClave);
  const partes = [];

  if (!pend.length) partes.push("Hoy no tienes tareas pendientes.");
  else {
    const min = pend.reduce((s, t) => s + (Number(t.duracion) || 30), 0);
    partes.push(`${pend.length} tarea${pend.length > 1 ? "s" : ""} (${duracionTexto(min)}).`);
    partes.push(`Empieza por: ${pend[0].titulo}.`);
  }
  const ex = proximosExamenes().find((e) => e.dias <= 7);
  if (ex) partes.push(`Examen de ${ex.materia || ex.titulo} ${textoDias(ex.dias)}.`);
  const primero = bloquesDelDia(new Date())[0];
  if (primero) partes.push(`${primero.bloque.nombre} a las ${aHora(primero.inicio)}.`);
  void delDia;
  return partes.join(" ");
}

function revisarResumen() {
  const a = datos.ajustes;
  if (!a.resumen) return;
  const hoyClave = claveFecha(new Date());
  if (a.ultimoResumen === hoyClave) return;
  const min = minutosAhora();
  const objetivo = aMinutos(a.horaResumen);
  if (min < objetivo) return;
  a.ultimoResumen = hoyClave;
  if (min - objetivo <= 240) notificar("Buenos días", resumenDelDia());   // si abres tarde, no molesta
  guardar();
}

/* =========================================================
   9. CLICS, TECLADO Y ARRANQUE DE LO NUEVO
   ========================================================= */

const SELECTORES_EXTRAS = [
  "[data-paleta]", "[data-accion]", "[data-editar-examen]", "[data-editar-repetida]",
  "[data-editar-volcado]", "[data-volcado-tarea]", "[data-dividir]", "[data-pasos-ejemplo]",
  "[data-agobio-empezar]", "[data-agobio-otra]", "[data-cerrar-modal]", "[data-foco]",
  "[data-quitar-hora]", "[data-add-hora]", "[data-probar-aviso]",
].join(",");

function clicExtras(e) {
  const el = e.target.closest ? e.target.closest(SELECTORES_EXTRAS) : null;
  if (!el) return;
  const d = el.dataset;

  if (d.quitarHora) {
    datos.ajustes.avisoHoras = (Array.isArray(datos.ajustes.avisoHoras) ? datos.ajustes.avisoHoras : []).filter((h) => h !== d.quitarHora);
    guardar();
  } else if (el.hasAttribute("data-add-hora")) {
    const input = $("#nueva-hora-aviso");
    const hora = input ? input.value : "";
    if (!hora) return;
    const lista = new Set(Array.isArray(datos.ajustes.avisoHoras) ? datos.ajustes.avisoHoras : []);
    lista.add(hora);
    datos.ajustes.avisoHoras = [...lista].sort();
    pedirPermiso(true);
    guardar();
  } else if (el.hasAttribute("data-probar-aviso")) {
    notificar("YCE · Prueba", "Así se verá un aviso. A las horas que elijas te resumo lo pendiente.", "prueba");
  } else if (d.paleta) {
    datos.ajustes.paleta = d.paleta;
    aplicarTema();
    guardar();
  } else if (d.accion) {
    if (d.accion === "exportar") exportar();
    else if (d.accion === "importar") $("#archivo-importar").click();
    else if (d.accion === "compartir-horario") compartirHorario();
  } else if (d.editarExamen) {
    formExamen(d.editarExamen);
  } else if (d.editarRepetida) {
    if ($("#hoja").open) cerrarHoja();
    formRepetida(d.editarRepetida);
  } else if (d.volcadoTarea) {
    const v = datos.volcado.find((x) => x.id === d.volcadoTarea);
    if (!v) return;
    if ($("#hoja").open) cerrarHoja();
    formTarea(null, { ...parseRapido(v.texto), volcadoId: v.id });
  } else if (d.editarVolcado) {
    formVolcado(d.editarVolcado);
  } else if (d.dividir) {
    cerrarHoja();
    formDividir(d.dividir);
  } else if (el.hasAttribute("data-pasos-ejemplo")) {
    const caja = $("[name=pasos]");
    if (caja) caja.value = PASOS_EJEMPLO.join("\n");
  } else if (d.agobioEmpezar) {
    cerrarModal();
    empezarFoco({ min: 5, tareaId: d.agobioEmpezar, modo: "arranque" });
    location.hash = "foco";
  } else if (el.hasAttribute("data-agobio-otra")) {
    agobioIdx++;
    abrirAgobio();
  } else if (el.hasAttribute("data-cerrar-modal")) {
    cerrarModal();
  } else if (d.foco) {
    accionFoco(d.foco);
  }
}

function iniciarExtras() {
  iniciarLibre();
  document.addEventListener("click", clicExtras);

  document.addEventListener("keydown", (e) => {
    if (e.target.id === "rapido" && e.key === "Enter") {
      e.preventDefault();
      e.target.blur();
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("[role=button]")) {
      e.preventDefault();
      clicExtras(e);
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target.id === "rapido") aplicarRapido(e.target.value);
  });

  document.addEventListener("change", (e) => {
    const aj = e.target.closest ? e.target.closest("[data-ajuste]") : null;
    if (aj) {
      const clave = aj.dataset.ajuste;
      let valor = aj.type === "checkbox" ? aj.checked : aj.value;
      if (clave === "foco" || clave === "descanso" || clave === "avisoAntes") valor = Number(valor);
      if ((clave === "inicioDia" || clave === "finDia" || clave === "horaResumen") && !valor) return;
      datos.ajustes[clave] = valor;
      if (clave === "resumen" && valor) pedirPermiso(true);
      aplicarTema();
      guardar();
      return;
    }
    if (e.target.name === "focomin") {
      focoMinElegido = Number(e.target.value);
      pintarFoco();
    }
    if (e.target.id === "foco-sel") focoSeleccion = e.target.value;
  });

  document.addEventListener("submit", (e) => {
    const form = e.target.closest ? e.target.closest("[data-form-volcado]") : null;
    if (!form) return;
    e.preventDefault();
    const texto = form.elements.texto.value.trim();
    if (!texto) return;
    datos.volcado.push({ id: uid(), texto, creada: Date.now() });
    guardar();
    setTimeout(() => { const i = $("[data-form-volcado] input"); if (i) i.focus(); }, 60);
  });

  // Botones fijos de AHORA
  $("#btn-foco").addEventListener("click", () => { focoSeleccion = undefined; location.hash = "foco"; });
  $("#btn-agobio").addEventListener("click", () => { agobioIdx = 0; abrirAgobio(); });

  // Ventana de avisos
  $("#modal").addEventListener("click", (e) => { if (e.target === $("#modal")) cerrarModal(); });

  window.addEventListener("hashchange", () => {
    if (rutaActual() !== "foco") mantenerPantalla(false);
    cerrarModal();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    revisarFoco();
    revisarResumen();
    if (rutaActual() === "foco") renderFoco();
  });

  // El reloj del foco se mueve cada medio segundo (solo si lo estás viendo)
  setInterval(() => {
    if (rutaActual() === "foco") { revisarFoco(); pintarFoco(); }
  }, 500);

  // Lo demás, cada pocos segundos
  setInterval(() => {
    revisarFoco();
    revisarResumen();
    const ruta = rutaActual();
    if (ruta === "" || ruta === "ahora") pintarExtrasAhora();
  }, 5000);

  revisarFoco();
  revisarResumen();
}
