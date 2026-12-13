/* =========================================================
   YCE — TIEMPO LIBRE
   ---------------------------------------------------------
   La primera vez que entras, eliges lo que te gusta
   (deportes uno a uno, videojuegos, música…). A partir de
   ahí YCE te propone ideas hechas a tu medida, según el
   rato que tengas y si quieres estar solo o con gente.

   Para añadir ideas: busca el gusto en CATALOGO y añade una
   línea  [minutos, "texto"]  (y "g" al final si es con gente).
   En los textos de "plantilla", {n} se cambia por el nombre.
   ========================================================= */

const CATALOGO = [
  {
    grupo: "Deportes",
    plantilla: [
      [20, "Mira un vídeo de técnica de {n} y apunta una cosa para probar"],
      [10, "Calienta y estira 10 min antes de tu próxima sesión de {n}"],
      [60, "Busca con quién hacer {n} esta semana y propónselo", "g"],
    ],
    items: [
      ["futbol", "Fútbol", [[30, "Toques y control contra una pared: 30 min sin que se caiga el balón"], [40, "Tiros a puerta: 5 series de 10 y apunta cuántos metes"], [90, "Monta un partido o un 5 contra 5 con amigos", "g"]]],
      ["baloncesto", "Baloncesto", [[25, "50 tiros libres: apunta los aciertos y supera tu marca"], [20, "Bote con las dos manos y cambios de mano, 20 min"], [60, "Un 3 contra 3 o un uno contra uno con alguien", "g"]]],
      ["tenis", "Tenis", [[30, "Peloteo contra una pared: 30 min de derecha y revés"], [25, "Practica el saque: 40 saques buscando las esquinas"], [75, "Reserva pista y juega un partido", "g"]]],
      ["padel", "Pádel", [[20, "Bandejas y víboras contra la pared, 20 min"], [30, "30 saques buscando los ángulos y la pared lateral"], [90, "Reserva pista y juega un partido", "g"]]],
      ["voleibol", "Voleibol", [[15, "Toques de dedos y antebrazos contra la pared, 15 min"], [25, "30 saques apuntando a zonas distintas"], [60, "Juega un partido en la playa o en pista", "g"]]],
      ["balonmano", "Balonmano", [[30, "Lanzamientos con salto: 4 series de 8"], [15, "Pases rápidos contra una pared, 15 min"], [60, "Un partido con amigos o con el equipo", "g"]]],
      ["rugby", "Rugby", [[20, "Pases y recepciones con el balón ovalado, 20 min"], [25, "Carrera con cambios de dirección entre conos"], [60, "Un touch rugby con amigos", "g"]]],
      ["natacion", "Natación", [[30, "20 min de largos suaves, respirando a ambos lados"], [45, "10 series de 50 m con 20 s de descanso"], [30, "Prueba un estilo que no uses: espalda o mariposa"]]],
      ["running", "Correr", [[30, "30 min de trote suave sin mirar el ritmo"], [25, "6 series de 1 min rápido y 1 min suave"], [45, "Corre por una ruta nueva y guárdala"]]],
      ["ciclismo", "Ciclismo", [[60, "Una salida de 1 h por una ruta que no conozcas"], [25, "Intervalos en una cuesta: 6 subidas a buen ritmo"], [15, "Revisa tu bici: presión, cadena y frenos"]]],
      ["gimnasio", "Gimnasio y pesas", [[45, "Rutina de pierna: sentadilla, peso muerto rumano y zancadas"], [45, "Tren superior: pecho, espalda y hombros"], [30, "Prueba un ejercicio nuevo con poco peso y buena técnica"]]],
      ["calistenia", "Calistenia", [[30, "Dominadas y fondos: 5 series sin llegar al fallo"], [20, "Practica una posición estática: plancha, L-sit o parada de manos"], [40, "Entrena con un amigo y retaos en flexiones", "g"]]],
      ["crossfit", "CrossFit y funcional", [[15, "Un WOD corto de 15 min: máximas rondas posibles"], [25, "Técnica con barra vacía: arrancada y envión"], [60, "Entrena en equipo con un compañero", "g"]]],
      ["yoga", "Yoga", [[20, "20 min de flujo suave para despertar el cuerpo"], [15, "Estiramientos de cadera y espalda, 15 min"], [30, "Prueba una postura nueva, como el cuervo o la rueda"]]],
      ["pilates", "Pilates", [[25, "25 min de core en la esterilla"], [15, "Movilidad de columna y hombros, 15 min"], [45, "Una clase completa por vídeo"]]],
      ["boxeo", "Boxeo", [[20, "3 asaltos de 3 min a la sombra"], [30, "Saco: 4 asaltos con combinaciones de 3 golpes"], [10, "10 min de comba para el ritmo y los pies"]]],
      ["artesmarciales", "Artes marciales", [[25, "Repite tus formas o katas 25 min"], [15, "Flexibilidad de piernas, 15 min"], [60, "Un entrenamiento ligero con un compañero", "g"]]],
      ["escalada", "Escalada", [[60, "Una sesión de boulder probando vías nuevas"], [20, "Fuerza de dedos y dominadas, 20 min"], [90, "Ve al rocódromo con alguien y retaos", "g"]]],
      ["senderismo", "Senderismo", [[90, "Camina 90 min por un sendero cercano"], [20, "Busca una ruta nueva en el mapa y guárdala"], [40, "Sal a caminar al atardecer"]]],
      ["skate", "Skate y patines", [[30, "30 min de trucos básicos: repite uno hasta que salga"], [20, "Prueba un truco nuevo con calma"], [60, "Sesión en el parque con amigos", "g"]]],
      ["surf", "Surf", [[15, "Mira el parte de olas: si están buenas, sal"], [15, "Remada y pop-up en seco, 15 min"], [120, "Una sesión de surf con amigos", "g"]]],
      ["baile", "Baile", [[30, "Aprende una coreografía con un tutorial, 30 min"], [15, "Pon tu playlist y baila 15 min sin parar"], [90, "Una clase o quedada de baile", "g"]]],
      ["pingpong", "Ping pong", [[20, "Peloteo de 20 min buscando que no caiga la bola"], [15, "Practica el saque con efectos"], [45, "Un torneo corto con amigos", "g"]]],
      ["badminton", "Bádminton", [[20, "Drops y smashes, 20 min"], [15, "Juego de pies: desplazamientos a las esquinas"], [60, "Un partido de dobles", "g"]]],
      ["golf", "Golf", [[45, "100 golpes en el campo de prácticas"], [20, "Putting: 20 min desde 1, 2 y 3 metros"], [150, "Una vuelta de 9 hoyos", "g"]]],
      ["hockey", "Hockey", [[25, "Control del stick y conducción entre conos"], [20, "Tiros a portería: 4 series de 8"], [60, "Un partido con el equipo", "g"]]],
      ["esqui", "Esquí y snow", [[25, "Sentadillas y zancadas para tener piernas fuertes en la nieve"], [30, "Planifica una escapada: pistas, fecha y presupuesto"], [15, "Revisa el equipo: fijaciones, cantos y ropa"]]],
    ],
  },
  {
    grupo: "Videojuegos",
    plantilla: [
      [25, "Mira una guía o vídeo de {n} y pruébalo en la próxima partida"],
      [15, "Pon un temporizador y juega solo una partida de {n}: cuando suene, la dejas"],
    ],
    items: [
      ["vj-shooters", "Shooters", [[15, "Calienta la puntería en el campo de tiro"], [45, "Tres partidas y revisa solo un error para mejorar"], [60, "Entra en una partida con tu equipo", "g"]]],
      ["vj-rpg", "Aventura y RPG", [[60, "Avanza la historia una hora, sin prisa"], [30, "Explora el mapa buscando secretos"], [20, "Planifica tu equipo o tu build"]]],
      ["vj-deportes", "Deportes y carreras", [[30, "Un campeonato corto o una carrera"], [20, "Mejora tu mejor vuelta en un circuito"], [30, "Una partida contra un amigo", "g"]]],
      ["vj-estrategia", "Estrategia y puzles", [[40, "Una partida de estrategia sin pausar"], [20, "Resuelve puzles hasta pasar de nivel"], [60, "Prueba un modo difícil"]]],
      ["vj-coop", "Con amigos (cooperativo)", [[60, "Quedad en línea y jugad una partida", "g"], [45, "Probad un juego cooperativo nuevo", "g"], [90, "Torneo por rondas entre amigos", "g"]]],
      ["vj-indie", "Indies y relajantes", [[30, "Un juego tranquilo, sin objetivos, 30 min"], [20, "Prueba un indie nuevo: mira reseñas y elige uno"], [45, "Termina un juego corto que tengas pendiente"]]],
      ["vj-retro", "Retro y arcade", [[20, "Supera tu puntuación en un clásico"], [30, "Pasa un nivel de un juego de tu infancia"], [40, "Un duelo de arcade con alguien", "g"]]],
      ["vj-construccion", "Construcción y supervivencia", [[45, "Construye algo pequeño y que te guste"], [30, "Explora y recoge recursos sin objetivo"], [90, "Un proyecto en común con amigos", "g"]]],
      ["vj-lucha", "Lucha", [[20, "Entrena un combo en el modo práctica"], [30, "Partidas online y revisa una derrota"], [40, "Un duelo con un amigo", "g"]]],
      ["vj-movil", "Juegos de móvil", [[15, "Una partida rápida y listo"], [20, "Supera un nivel que se te atragantaba"], [30, "Reta a un amigo en un juego rápido", "g"]]],
    ],
  },
  {
    grupo: "Creatividad",
    plantilla: [
      [15, "Haz algo pequeño de {n} sin buscar que quede perfecto"],
      [30, "Busca inspiración de {n}: guarda tres cosas que te gusten"],
    ],
    items: [
      ["dibujo", "Dibujo", [[20, "Dibuja lo primero que veas en tu mesa"], [40, "Copia un dibujo que te guste para aprender de él"], [15, "Haz 5 bocetos rápidos de 3 min cada uno"]]],
      ["pintura", "Pintura", [[45, "Pinta un paisaje pequeño con pocos colores"], [20, "Practica mezclas de color en una hoja"], [60, "Pinta con alguien y comparad", "g"]]],
      ["foto", "Fotografía", [[30, "Sal 30 min y haz 10 fotos de un mismo tema"], [20, "Edita tus mejores fotos de esta semana"], [60, "Un paseo fotográfico con un amigo", "g"]]],
      ["escritura", "Escribir", [[15, "Escribe sin parar 15 min, sin corregir"], [30, "Empieza un relato corto con un personaje y un problema"], [20, "Apunta lo mejor que te ha pasado esta semana"]]],
      ["instrumento", "Tocar un instrumento", [[20, "Practica 20 min una canción que te guste"], [15, "Escalas y ejercicios de dedos, 15 min"], [60, "Tocad algo juntos", "g"]]],
      ["cantar", "Cantar", [[20, "Calienta la voz y canta tres canciones seguidas"], [30, "Aprende una canción nueva"], [60, "Karaoke con amigos", "g"]]],
      ["produccion", "Producir música", [[45, "Crea un loop de 8 compases"], [30, "Prueba un sonido o efecto nuevo"], [60, "Colabora con otro músico en una idea", "g"]]],
      ["edicion", "Edición de vídeo", [[45, "Monta un vídeo de 30 s con tus mejores clips"], [30, "Aprende un efecto nuevo con un tutorial"], [20, "Ordena tus clips por proyecto"]]],
      ["manualidades", "Manualidades", [[45, "Haz algo con tus manos: pulsera, marco o collage"], [30, "Personaliza algo que ya tengas"], [90, "Un taller en casa con alguien", "g"]]],
      ["moda", "Moda y costura", [[40, "Arregla o customiza una prenda"], [20, "Haz tres combinaciones de ropa nuevas con lo que tienes"], [60, "Salid de tiendas o mercadillo", "g"]]],
    ],
  },
  {
    grupo: "Relax y entretenimiento",
    plantilla: [
      [20, "Dedica 20 min a {n} sin mirar el móvil"],
    ],
    items: [
      ["leer", "Leer", [[30, "30 min de lectura con el móvil lejos"], [20, "Lee un capítulo corto"], [15, "Busca tu próximo libro y apunta tres opciones"]]],
      ["series", "Series", [[45, "Un capítulo de la serie que llevas"], [30, "Busca una serie nueva y mira el primer capítulo"], [120, "Un maratón con amigos", "g"]]],
      ["peliculas", "Películas", [[110, "Una peli que tengas pendiente"], [20, "Elige tres pelis y vota cuál ver"], [120, "Cine o peli en casa con alguien", "g"]]],
      ["anime", "Anime y manga", [[25, "Un capítulo de anime"], [30, "Lee varios capítulos de un manga"], [90, "Un maratón con amigos", "g"]]],
      ["podcasts", "Podcasts", [[30, "Un episodio mientras paseas"], [20, "Busca un podcast nuevo sobre algo que te guste"], [45, "Escucha uno largo mientras cocinas o ordenas"]]],
      ["musica", "Escuchar música", [[20, "Descubre un disco entero sin saltar canciones"], [15, "Prepara una playlist para estudiar"], [30, "Comparte tu playlist con un amigo", "g"]]],
      ["meditar", "Meditar y respirar", [[10, "10 min de respiración tranquila"], [20, "Una meditación guiada"], [5, "5 min en silencio, sin hacer nada"]]],
      ["siesta", "Siesta y descanso", [[20, "Una siesta corta de 20 min"], [30, "Túmbate un rato sin pantallas"], [15, "Cierra los ojos 15 min con música suave"]]],
      ["paseo", "Pasear", [[30, "Un paseo de 30 min sin destino"], [20, "Pasea por un sitio que no conozcas"], [45, "Un paseo con un amigo para ponerse al día", "g"]]],
    ],
  },
  {
    grupo: "Con otras personas",
    plantilla: [],
    items: [
      ["amigos", "Quedar con amigos", [[90, "Proponles un plan sencillo: café o paseo", "g"], [60, "Quedad para estudiar juntos y luego descansar", "g"], [120, "Organiza una cena o una tarde de juegos", "g"]]],
      ["familia", "Familia", [[40, "Come o cena con tu familia sin móviles", "g"], [20, "Pregunta a alguien de casa cómo le ha ido el día", "g"], [90, "Propón un plan para el fin de semana", "g"]]],
      ["llamar", "Llamar a alguien", [[20, "Llama a alguien con quien llevas tiempo sin hablar", "g"], [10, "Manda una nota de voz a un amigo", "g"], [30, "Videollamada con alguien que esté lejos", "g"]]],
      ["mesa", "Juegos de mesa", [[60, "Una partida de tu juego favorito", "g"], [30, "Aprende las reglas de un juego nuevo"], [120, "Una tarde de juegos de mesa", "g"]]],
      ["cartas", "Cartas", [[30, "Unas partidas rápidas", "g"], [20, "Aprende un juego de cartas nuevo"], [15, "Solitario para desconectar"]]],
    ],
  },
  {
    grupo: "En casa",
    plantilla: [],
    items: [
      ["cocinar", "Cocinar", [[45, "Prepara una receta que no hayas hecho"], [30, "Cocina algo rico para ti y guarda para mañana"], [60, "Cocinad juntos entre varios", "g"]]],
      ["reposteria", "Repostería", [[60, "Hornea unas galletas o un bizcocho"], [30, "Prueba una receta fácil con pocos ingredientes"], [90, "Hornead juntos y repartid", "g"]]],
      ["cafe", "Café y té", [[15, "Un café o té tranquilo, sin móvil"], [20, "Prueba una forma nueva de prepararlo"], [45, "Un café con un amigo", "g"]]],
      ["plantas", "Plantas", [[15, "Riega y revisa tus plantas"], [30, "Replanta o cambia de maceta una planta"], [20, "Busca una planta fácil para tu cuarto"]]],
      ["decorar", "Decorar tu espacio", [[30, "Cambia de sitio tres cosas de tu cuarto"], [45, "Haz un rincón agradable para estudiar o leer"], [20, "Busca ideas para decorar y guarda las mejores"]]],
    ],
  },
  {
    grupo: "Aprender por gusto",
    plantilla: [
      [20, "Aprende algo nuevo de {n}, solo por curiosidad"],
    ],
    items: [
      ["idiomas", "Idiomas", [[15, "15 min de una app o de una serie en otro idioma"], [30, "Aprende 10 palabras nuevas y úsalas en frases"], [45, "Practica hablando con alguien", "g"]]],
      ["documentales", "Documentales", [[45, "Un documental sobre algo que no conozcas"], [20, "Un vídeo corto de divulgación"], [60, "Verlo con alguien y comentarlo", "g"]]],
      ["ajedrez", "Ajedrez", [[20, "3 partidas rápidas online"], [15, "Resuelve problemas tácticos"], [45, "Una partida tranquila con alguien", "g"]]],
      ["rubik", "Cubo de Rubik", [[20, "Practica un método y baja tu tiempo"], [30, "Aprende un algoritmo nuevo"], [15, "Cronometra cinco resoluciones"]]],
      ["astronomia", "Astronomía", [[20, "Busca qué planetas se ven esta noche"], [40, "Sal a mirar el cielo con una app de estrellas"], [90, "Una noche de estrellas con amigos", "g"]]],
      ["magia", "Magia y trucos", [[20, "Aprende un truco de cartas"], [30, "Practica un truco hasta que salga limpio"], [15, "Enséñaselo a alguien", "g"]]],
      ["curiosidades", "Historia y curiosidades", [[20, "Lee sobre un hecho histórico que te llame la atención"], [15, "Aprende tres datos raros y cuéntalos"], [45, "Un debate sobre un tema curioso con amigos", "g"]]],
    ],
  },
];

/* Ideas para quien escribe un gusto propio */
const PLANTILLA_PROPIA = [
  [20, "Dedica 20 min a {n}: lo que más te apetezca"],
  [45, "Busca algo nuevo de {n} que no hayas probado"],
  [15, "Mira o lee algo sobre {n} que te inspire"],
  [60, "Comparte {n} con alguien y enséñale lo que sabes", "g"],
];

const LIBRE_TIEMPOS = [[15, "15 min"], [30, "30 min"], [60, "1 h"], [120, "2 h o más"]];
const LIBRE_CON = [["igual", "Da igual"], ["solo", "Solo"], ["gente", "Con gente"]];

let libreTiempo = 30;
let libreCon = "igual";
let libreSemilla = (Date.now() % 100000) + 1;
let libreIdx = 0;
let libreEditando = false;
let gustosSel = null;    // Set de gustos mientras los eliges
let propiosSel = null;   // gustos escritos por ti, mientras los eliges

/* ---------- Datos ---------- */

function libreVacio() {
  return { configurado: false, gustos: [], propios: [], hechas: [] };
}

function mapaGustos() {
  const mapa = new Map();
  for (const g of CATALOGO) {
    for (const [id, nombre, ideas] of g.items) mapa.set(id, { id, nombre, ideas, plantilla: g.plantilla, grupo: g.grupo });
  }
  return mapa;
}

function resumenLibre() {
  const L = datos.libre;
  const n = L.gustos.length + L.propios.length;
  return L.configurado ? `${n} gusto${n === 1 ? "" : "s"} elegido${n === 1 ? "" : "s"}` : "Ideas para tu rato";
}

/* Números "al azar" pero repetibles: así la lista no cambia sola */
function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ideasLibres() {
  const L = datos.libre;
  const mapa = mapaGustos();
  const todas = [];
  const agregar = (nombre, lista, plantilla) => {
    const propias = plantilla.map(([min, texto, g]) => [min, texto.replace(/\{n\}/g, nombre.toLowerCase()), g]);
    [...lista, ...propias].forEach(([min, texto, g]) => todas.push({ min, texto, g: g === "g", gusto: nombre }));
  };
  L.gustos.forEach((id) => { const it = mapa.get(id); if (it) agregar(it.nombre, it.ideas, it.plantilla); });
  L.propios.forEach((nombre) => agregar(nombre, [], PLANTILLA_PROPIA));

  const lo = libreTiempo === 120 ? 45 : Math.floor(libreTiempo / 3);
  const hi = libreTiempo === 120 ? 300 : libreTiempo;
  const compania = (i) => libreCon === "igual" || (libreCon === "solo" ? !i.g : i.g);
  let lista = todas.filter((i) => i.min >= lo && i.min <= hi && compania(i));
  if (!lista.length) lista = todas.filter((i) => i.min <= hi && compania(i));

  // mezcla repetible
  const rnd = azar(libreSemilla);
  lista = lista.map((i) => ({ i, k: rnd() })).sort((a, b) => a.k - b.k).map((x) => x.i);

  // las que hiciste hace poco, al final
  const limite = claveFecha(sumarDias(new Date(), -10));
  const recientes = new Set(L.hechas.filter((h) => h.dia >= limite).map((h) => h.texto));
  return [...lista.filter((i) => !recientes.has(i.texto)), ...lista.filter((i) => recientes.has(i.texto))];
}

/* ---------- Pantalla: elegir gustos ---------- */

function renderGustos() {
  const L = datos.libre;
  if (!gustosSel) gustosSel = new Set(L.gustos);
  if (!propiosSel) propiosSel = [...L.propios];
  const primera = !L.configurado;

  $("#sec-desc").textContent = primera
    ? "Cuéntame qué te gusta y te propongo ideas para tus ratos libres. Marca todo lo que quieras."
    : "Cambia lo que te gusta cuando quieras.";

  const n = gustosSel.size + propiosSel.length;
  const grupos = CATALOGO.map((g) => `
    <p class="grupo">${esc(g.grupo)}</p>
    <div class="gustos">
      ${g.items.map(([id, nombre]) => `<button type="button" class="filtro ${gustosSel.has(id) ? "is-on" : ""}" data-gusto="${id}">${esc(nombre)}</button>`).join("")}
    </div>`).join("");

  return `
    ${grupos}
    <p class="grupo">Algo que no está en la lista</p>
    <form class="rapido" data-form-gusto autocomplete="off">
      <input type="text" name="texto" placeholder="Ej: Ajedrez, Fotografía…" maxlength="40" enterkeyhint="done">
      <button class="btn btn--primary" type="submit" aria-label="Añadir">+</button>
    </form>
    ${propiosSel.length ? `<div class="gustos">${propiosSel.map((p) => `<button type="button" class="filtro is-on" data-gusto-propio="${esc(p)}">${esc(p)} ✕</button>`).join("")}</div>` : ""}
    <div class="libre-guardar">
      <button class="btn btn--primary" type="button" data-libre-guardar>${primera ? "Ver mis ideas" : "Guardar"} (<span id="gustos-n">${n}</span>)</button>
      ${primera ? "" : '<button class="btn btn--ghost" type="button" data-libre-cancelar>Cancelar</button>'}
    </div>`;
}

/* ---------- Pantalla: ideas ---------- */

function renderLibre() {
  if (!datos.libre.configurado || libreEditando) return renderGustos();

  const L = datos.libre;
  const ideas = ideasLibres();
  const semana = L.hechas.filter((h) => h.dia >= claveFecha(sumarDias(new Date(), -6)));
  const minSemana = semana.reduce((s, h) => s + (h.min || 0), 0);

  $("#sec-desc").textContent = "Ideas para tu rato libre, según lo que te gusta.";

  const chips = (lista, actual, atributo) => `<div class="fila-chips">${lista.map(([v, t]) =>
    `<button type="button" class="filtro ${String(actual) === String(v) ? "is-on" : ""}" ${atributo}="${v}">${t}</button>`).join("")}</div>`;

  let html = `
    <p class="grupo">¿Cuánto tiempo tienes?</p>
    ${chips(LIBRE_TIEMPOS, libreTiempo, "data-libre-tiempo")}
    <p class="grupo">¿Con quién?</p>
    ${chips(LIBRE_CON, libreCon, "data-libre-con")}`;

  if (!ideas.length) {
    html += `<div class="vacio" style="margin-top:14px">No tengo ideas con ese tiempo y esa compañía.<br>Prueba otra combinación o añade más gustos.</div>`;
  } else {
    const k = libreIdx % ideas.length;
    const a = ideas[k];
    html += `
      <div class="idea" style="margin-top:14px">
        <p class="idea__gusto">${esc(a.gusto)}</p>
        <p class="idea__texto">${esc(a.texto)}</p>
        <p class="idea__meta">${duracionTexto(a.min)}${a.g ? " · con gente" : " · solo o acompañado"}</p>
        <div class="idea__acciones">
          <button class="btn btn--primary" type="button" data-libre-hecho>Lo hago</button>
          <button class="btn btn--ghost" type="button" data-libre-otra>Otra idea</button>
        </div>
      </div>`;

    const mas = [];
    for (let j = 1; j < ideas.length && mas.length < 4; j++) mas.push((k + j) % ideas.length);
    if (mas.length) {
      html += `<p class="grupo">Más ideas</p>` + mas.map((idx) => `
        <div class="item" data-libre-ir="${idx}" role="button" tabindex="0">
          <span class="item__cuerpo">
            <span class="item__titulo">${esc(ideas[idx].texto)}</span>
            <span class="item__meta"><span class="etiqueta">${esc(ideas[idx].gusto)}</span><span>${duracionTexto(ideas[idx].min)}</span>${ideas[idx].g ? "<span>con gente</span>" : ""}</span>
          </span>
        </div>`).join("");
    }
  }

  html += semana.length
    ? `<p class="aviso" style="margin-top:6px">Esta semana te has dado ${semana.length} rato${semana.length > 1 ? "s" : ""} libre${semana.length > 1 ? "s" : ""} (${duracionTexto(minSemana)}). Descansar también cuenta.</p>`
    : "";

  const nombres = [...L.gustos.map((id) => (mapaGustos().get(id) || {}).nombre).filter(Boolean), ...L.propios];
  html += `
    <p class="grupo">Tus gustos (${nombres.length})</p>
    <div class="gustos">${nombres.map((n) => `<span class="etiqueta etiqueta--gris">${esc(n)}</span>`).join("")}</div>
    <button class="btn btn--ghost" type="button" data-libre-editar style="margin-top:6px">Cambiar mis gustos</button>`;
  return html;
}

/* ---------- Clics ---------- */

const SELECTORES_LIBRE = "[data-gusto],[data-gusto-propio],[data-libre-guardar],[data-libre-cancelar],[data-libre-tiempo],[data-libre-con],[data-libre-otra],[data-libre-hecho],[data-libre-ir],[data-libre-editar]";

function guardarGustos() {
  if (!gustosSel.size && !propiosSel.length) { avisar("Elige al menos una cosa que te guste."); return; }
  const L = datos.libre;
  L.gustos = [...gustosSel];
  L.propios = [...propiosSel];
  L.configurado = true;
  libreEditando = false;
  libreIdx = 0;
  libreSemilla = (Date.now() % 100000) + 1;
  gustosSel = null;
  propiosSel = null;
  guardar();
  avisar("Listo. Aquí tienes ideas para ti.");
}

function clicLibre(e) {
  const el = e.target.closest ? e.target.closest(SELECTORES_LIBRE) : null;
  if (!el) return;
  const L = datos.libre;

  if (el.hasAttribute("data-gusto")) {
    const id = el.dataset.gusto;
    if (gustosSel.has(id)) gustosSel.delete(id); else gustosSel.add(id);
    el.classList.toggle("is-on", gustosSel.has(id));
    const n = $("#gustos-n");
    if (n) n.textContent = gustosSel.size + propiosSel.length;
  } else if (el.hasAttribute("data-gusto-propio")) {
    propiosSel = propiosSel.filter((p) => p !== el.dataset.gustoPropio);
    refrescar();
  } else if (el.hasAttribute("data-libre-guardar")) {
    guardarGustos();
  } else if (el.hasAttribute("data-libre-cancelar")) {
    libreEditando = false; gustosSel = null; propiosSel = null;
    refrescar();
  } else if (el.hasAttribute("data-libre-editar")) {
    libreEditando = true; gustosSel = null; propiosSel = null;
    refrescar();
    window.scrollTo(0, 0);
  } else if (el.hasAttribute("data-libre-tiempo")) {
    libreTiempo = Number(el.dataset.libreTiempo); libreIdx = 0; refrescar();
  } else if (el.hasAttribute("data-libre-con")) {
    libreCon = el.dataset.libreCon; libreIdx = 0; refrescar();
  } else if (el.hasAttribute("data-libre-otra")) {
    libreIdx++; refrescar();
  } else if (el.hasAttribute("data-libre-ir")) {
    libreIdx = Number(el.dataset.libreIr); refrescar(); window.scrollTo(0, 0);
  } else if (el.hasAttribute("data-libre-hecho")) {
    const ideas = ideasLibres();
    if (!ideas.length) return;
    const a = ideas[libreIdx % ideas.length];
    L.hechas.push({ dia: claveFecha(new Date()), texto: a.texto, min: a.min, gusto: a.gusto });
    L.hechas = L.hechas.slice(-80);
    libreIdx++;
    guardar();
    avisar("Disfrútalo. Descansar también es parte del plan.");
  }
}

function iniciarLibre() {
  document.addEventListener("click", clicLibre);

  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("[data-libre-ir]")) {
      e.preventDefault();
      clicLibre(e);
    }
  });

  document.addEventListener("submit", (e) => {
    const form = e.target.closest ? e.target.closest("[data-form-gusto]") : null;
    if (!form) return;
    e.preventDefault();
    const texto = form.elements.texto.value.trim();
    if (!texto) return;
    const k = normMateria(texto);
    const yaEnLista = [...mapaGustos().values()].find((g) => normMateria(g.nombre) === k);
    if (yaEnLista) gustosSel.add(yaEnLista.id);
    else if (!propiosSel.some((p) => normMateria(p) === k)) propiosSel.push(mayuscula(texto));
    refrescar();
    setTimeout(() => { const i = $("[data-form-gusto] input"); if (i) i.focus(); }, 60);
  });
}
