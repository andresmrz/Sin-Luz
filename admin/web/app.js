// SinLuz admin page. Talks only to the local server started by SinLuzAdmin.
"use strict";

// URL: #<session key>[/<section>]
const [CLAVE, VISTA_INICIAL] = location.hash.slice(1).split("/");
const LIMITE = 250; // rows rendered at once; filters narrow the rest
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sinTildes = (t) => String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

let estado = {};
let catalogo = null;
let pendientes = [];
let cortes = [];
let munSeleccionado = null;

// ---------- server ----------

async function api(ruta, { metodo = "GET", datos, cuerpo, cabeceras = {} } = {}) {
  const r = await fetch(ruta, {
    method: metodo,
    headers: { "X-Clave": CLAVE, ...(datos ? { "Content-Type": "application/json" } : {}), ...cabeceras },
    body: datos ? JSON.stringify(datos) : cuerpo,
  });
  const json = await r.json().catch(() => ({ error: "Respuesta no válida del panel." }));
  if (!r.ok) throw new Error(json.error || `Error ${r.status}`);
  return json;
}

let temporizador;
function aviso(texto, error = false) {
  const el = $("#aviso");
  el.textContent = texto;
  el.className = "aviso" + (error ? " error" : "");
  el.hidden = false;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => (el.hidden = true), error ? 7000 : 4000);
}

async function intentar(fn) {
  try {
    return await fn();
  } catch (e) {
    aviso(e.message, true);
  }
}

// ---------- dialog ----------

function dialogo(titulo, html, okTexto = "Aceptar", alAbrir) {
  const d = $("#dialogo");
  $("#dialogoTitulo").textContent = titulo;
  $("#dialogoCuerpo").innerHTML = html;
  $("#dialogoOk").textContent = okTexto;
  $("#dialogoOk").hidden = !okTexto;
  if (alAbrir) alAbrir($("#dialogoCuerpo"));
  d.showModal();
  return new Promise((resolver) => {
    d.addEventListener("close", () => resolver(d.returnValue === "ok" ? new FormData($("#dialogoForm")) : null), { once: true });
  });
}

const confirmar = (titulo, texto, ok = "Aceptar") => dialogo(titulo, `<p>${esc(texto)}</p>`, ok).then((r) => r !== null);

// ---------- navigation ----------

const cargadores = {
  sincronizar: () => {},
  revisar: cargarPendientes,
  lugares: cargarCatalogo,
  cortes: cargarCortes,
  ajustes: () => {},
};

function mostrar(vista) {
  $$("nav button").forEach((b) => b.classList.toggle("activo", b.dataset.vista === vista));
  $$(".vista").forEach((v) => (v.hidden = v.id !== `vista-${vista}`));
  intentar(cargadores[vista]);
}
$$("nav button").forEach((b) => b.addEventListener("click", () => mostrar(b.dataset.vista)));

// ---------- status ----------

function fechaCorta(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

async function cargarEstado() {
  estado = await api("/api/estado");
  $("#region").textContent = estado.region;
  $("#nPendientes").textContent = estado.pendientes ? `(${estado.pendientes})` : "";
  $("#estadoPublicacion").textContent = estado.cambiosSinPublicar
    ? "Hay cambios sin publicar"
    : estado.publicado ? `Publicado ${fechaCorta(estado.publicado)}` : "Nunca publicado";
  $("#carpetaDatos").textContent = `Este PC guarda su copia en ${estado.carpeta}`;
  const f = $("#formAjustes");
  f.repo.value = estado.repo;
  f.rama.value = estado.rama || "main";
  $("#ayudaToken").textContent = estado.tieneToken ? "Hay un token guardado en este PC." : "No hay token guardado.";
  $("#resumen").innerHTML = `<p>${estado.cortesVigentes} cortes vigentes de ${estado.cortesTotal} importados ·
    ${estado.sectores} lugares en el catálogo ·
    ${estado.pendientes ? `<button class="texto" data-ir="revisar">${estado.pendientes} nombres por revisar</button>` : "nada por revisar"}</p>`;
  $$("[data-ir]").forEach((b) => b.addEventListener("click", () => mostrar(b.dataset.ir)));
}

// ---------- sync (import) ----------

const zona = $("#zona");
zona.addEventListener("dragover", (e) => { e.preventDefault(); zona.classList.add("encima"); });
zona.addEventListener("dragleave", () => zona.classList.remove("encima"));
zona.addEventListener("drop", async (e) => {
  e.preventDefault();
  zona.classList.remove("encima");
  importar(await archivosDeArrastre(e.dataTransfer));
});
$("#archivos").addEventListener("change", (e) => importar([...e.target.files]));
$("#btnCarpeta").addEventListener("click", () => $("#carpeta").click());
$("#carpeta").addEventListener("change", (e) => importar([...e.target.files]));

async function archivosDeArrastre(dt) {
  // Folders dropped on the zone are walked recursively.
  const entradas = [...dt.items].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
  if (!entradas.length) return [...dt.files];
  const salida = [];
  async function recorrer(entrada) {
    if (entrada.isFile) {
      salida.push(await new Promise((ok, mal) => entrada.file(ok, mal)));
    } else if (entrada.isDirectory) {
      const lector = entrada.createReader();
      let lote;
      do {
        lote = await new Promise((ok, mal) => lector.readEntries(ok, mal));
        for (const e of lote) await recorrer(e);
      } while (lote.length);
    }
  }
  for (const e of entradas) await recorrer(e);
  return salida;
}

async function importar(archivos) {
  // Oldest first: a newer file must win over an older one for the same consignment.
  const lista = archivos.filter((f) => /\.xlsx$/i.test(f.name) && !f.name.startsWith("~$"))
    .sort((a, b) => a.lastModified - b.lastModified || a.name.localeCompare(b.name));
  if (!lista.length) return aviso("No encontré archivos .xlsx.", true);
  const tabla = $("#tablaImport");
  const cuerpo = $("tbody", tabla);
  cuerpo.innerHTML = "";
  tabla.hidden = false;
  const barra = $("#progreso");
  barra.hidden = false;
  let hechos = 0, conError = 0;
  for (const f of lista) {
    const fila = document.createElement("tr");
    try {
      const r = await api("/api/importar", { metodo: "POST", cuerpo: await f.arrayBuffer(), cabeceras: { "X-Archivo": encodeURIComponent(f.name) } });
      fila.innerHTML = `<td>${esc(f.name)}</td><td class="num">${r.cortes}</td><td class="num">${r.nuevos}</td>
        <td class="num">${r.modificados}</td><td class="num">${r.iguales}</td><td class="num">${r.cancelados}</td>
        <td class="tenue">${r.avisos.length ? `<details><summary>${r.avisos.length}</summary>${r.avisos.map(esc).join("<br>")}</details>` : ""}</td>`;
    } catch (e) {
      conError++;
      fila.innerHTML = `<td>${esc(f.name)}</td><td colspan="6" class="peligro">${esc(e.message)}</td>`;
    }
    cuerpo.prepend(fila);
    hechos++;
    $("div", barra).style.width = `${(hechos / lista.length) * 100}%`;
  }
  barra.hidden = true;
  aviso(`${hechos - conError} archivos importados${conError ? `, ${conError} con error` : ""}.`, conError > 0);
  pendientes = []; catalogo = null; cortes = [];
  await intentar(cargarEstado);
}

// ---------- pending names ----------

async function cargarPendientes() {
  const todos = $("#revTodos").checked ? 1 : 0;
  $("#tablaRevisar tbody").innerHTML = `<tr><td colspan="6" class="tenue">Cargando…</td></tr>`;
  pendientes = await api(`/api/pendientes?todos=${todos}`);
  if (!catalogo) catalogo = await api("/api/catalogo");
  llenarMunicipios($("#revMunicipio"), [...new Set(pendientes.map((p) => p.municipioId))]);
  pintarPendientes();
}

function llenarMunicipios(select, soloIds) {
  const actual = select.value;
  const muns = catalogo.municipios.filter((m) => !soloIds || soloIds.includes(m.id));
  select.innerHTML = `<option value="">Todos los municipios</option>` +
    muns.map((m) => `<option value="${esc(m.id)}">${esc(m.nombre)}</option>`).join("");
  select.value = muns.some((m) => m.id === actual) ? actual : "";
}

function pintarPendientes() {
  const mun = $("#revMunicipio").value;
  const q = sinTildes($("#revBuscar").value.trim());
  const lista = pendientes.filter((p) => (!mun || p.municipioId === mun) && (!q || sinTildes(p.nombre).includes(q)));
  const cuerpo = $("#tablaRevisar tbody");
  if (!lista.length) {
    cuerpo.innerHTML = `<tr><td colspan="6" class="tenue">${pendientes.length ? "Nada coincide con el filtro." : "Todo está en el catálogo."}</td></tr>`;
  } else {
    cuerpo.innerHTML = lista.slice(0, LIMITE).map((p, i) => `
      <tr data-i="${pendientes.indexOf(p)}">
        <td><input class="nombre" value="${esc(p.nombre)}" aria-label="Nombre">
          ${p.variantes.length > 1 ? `<div class="variantes">También: ${p.variantes.slice(1, 6).map(esc).join(", ")}${p.variantes.length > 6 ? "…" : ""}</div>` : ""}</td>
        <td><select class="tipo" aria-label="Tipo"><option value="barrio"${p.tipo === "barrio" ? " selected" : ""}>Barrio</option><option value="vereda"${p.tipo === "vereda" ? " selected" : ""}>Vereda</option></select></td>
        <td>${esc(p.municipio)}</td>
        <td class="num">${p.veces}</td>
        <td>${p.sugerencias.map((s) => `<button class="chip" data-accion="alias" data-destino="${esc(s.id)}" title="Guardar como otra forma de escribir ${esc(s.nombre)}">${esc(s.nombre)}</button>`).join("")}
          <button class="texto" data-accion="buscar">Otro…</button></td>
        <td class="nw"><button class="secundario" data-accion="crear">Crear</button> <button class="texto" data-accion="ignorar">Ignorar</button></td>
      </tr>`).join("");
  }
  $("#revMas").textContent = lista.length > LIMITE ? `Mostrando ${LIMITE} de ${lista.length}. Filtra por municipio o nombre para ver el resto.` : "";
}

$("#revMunicipio").addEventListener("change", pintarPendientes);
$("#revBuscar").addEventListener("input", pintarPendientes);
$("#revTodos").addEventListener("change", () => intentar(cargarPendientes));

$("#tablaRevisar").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-accion]");
  if (!b) return;
  const fila = b.closest("tr");
  const p = pendientes[+fila.dataset.i];
  intentar(() => resolverPendiente(b.dataset.accion, p, fila, b.dataset.destino));
});

async function resolverPendiente(accion, p, fila, destinoId) {
  const base = { municipioId: p.municipioId, nombre: p.nombre, variantes: p.variantes };
  if (accion === "buscar") {
    const mun = catalogo.municipios.find((m) => m.id === p.municipioId);
    const r = await dialogo(`¿"${p.nombre}" es el mismo lugar que…?`, selectorLugar(mun, "destino"), "Guardar");
    if (!r) return;
    destinoId = idDesdeSelector(mun, r.get("destino"));
    if (!destinoId) return aviso("Elige un lugar de la lista.", true);
    accion = "alias";
  }
  if (accion === "alias") await api("/api/pendiente", { metodo: "POST", datos: { ...base, accion, destinoId } });
  if (accion === "crear") await api("/api/pendiente", { metodo: "POST", datos: { ...base, accion, nuevoNombre: $(".nombre", fila).value, tipo: $(".tipo", fila).value } });
  if (accion === "ignorar") await api("/api/pendiente", { metodo: "POST", datos: { ...base, accion } });
  pendientes.splice(pendientes.indexOf(p), 1);
  catalogo = await api("/api/catalogo");
  pintarPendientes();
  aviso({ alias: "Guardado como otra forma de escribirlo.", crear: "Lugar creado.", ignorar: "Ignorado." }[accion]);
  cargarEstado();
}

function selectorLugar(mun, nombre) {
  const opciones = mun.sectores.map((s) => `<option value="${esc(s.nombre)} · ${s.tipo}"></option>`).join("");
  return `<label>Lugar en ${esc(mun.nombre)}<input name="${nombre}" list="lugares-${nombre}" autocomplete="off" required></label>
    <datalist id="lugares-${nombre}">${opciones}</datalist>`;
}

function idDesdeSelector(mun, texto) {
  const s = mun.sectores.find((x) => `${x.nombre} · ${x.tipo}` === texto);
  return s && s.id;
}

$("#btnCrearTodos").addEventListener("click", () => intentar(async () => {
  const min = Math.max(1, +$("#revMin").value || 3);
  const todos = $("#revTodos").checked;
  const ok = await confirmar("Crear lugares automáticamente",
    `Se crearán los nombres que aparecen ${min} veces o más${todos ? " en todo el historial" : " en los cortes vigentes"}. Puede tardar un minuto con un año de datos.`, "Crear");
  if (!ok) return;
  $("#btnCrearTodos").disabled = true;
  aviso("Creando lugares…");
  try {
    const r = await api("/api/pendiente", { metodo: "POST", datos: { accion: "crear_todos", todos, minVeces: min } });
    aviso(`${r.creados} lugares creados y ${r.alias} nombres guardados como otra forma de escribir uno existente.`);
  } finally {
    $("#btnCrearTodos").disabled = false;
  }
  catalogo = null;
  await cargarPendientes();
  cargarEstado();
}));

// ---------- places (catalog) ----------

async function cargarCatalogo() {
  catalogo = await api("/api/catalogo");
  if (!munSeleccionado || !catalogo.municipios.some((m) => m.id === munSeleccionado)) {
    munSeleccionado = (catalogo.municipios.find((m) => m.id === "popayan") || catalogo.municipios[0])?.id;
  }
  pintarMunicipios();
  pintarSectores();
}

function pintarMunicipios() {
  const q = sinTildes($("#munBuscar").value.trim());
  $("#listaMunicipios").innerHTML = catalogo.municipios
    .filter((m) => !q || sinTildes(m.nombre).includes(q))
    .map((m) => `<li><button data-id="${esc(m.id)}" class="${m.id === munSeleccionado ? "activo" : ""} ${m.activo ? "" : "inactivo"}">
      <span>${esc(m.nombre)}${m.activo ? "" : " (inactivo)"}</span><span class="tenue">${m.sectores.length}</span></button></li>`).join("");
}

$("#munBuscar").addEventListener("input", pintarMunicipios);
$("#listaMunicipios").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-id]");
  if (!b) return;
  munSeleccionado = b.dataset.id;
  pintarMunicipios();
  pintarSectores();
});

function municipioActual() {
  return catalogo.municipios.find((m) => m.id === munSeleccionado);
}

function pintarSectores() {
  const mun = municipioActual();
  if (!mun) return;
  $("#munCabecera").innerHTML = `
    <div class="fila-acciones">
      <h2 style="margin:0">${esc(mun.nombre)}</h2>
      <span class="${mun.activo ? "tenue" : "peligro"}">${mun.activo ? "Activo" : "Inactivo: no aparece en la app"}</span>
      <button class="texto" data-mun="renombrar">Cambiar nombre</button>
      <button class="texto" data-mun="activar">${mun.activo ? "Desactivar" : "Activar"}</button>
      <button class="texto peligro" data-mun="eliminar">Eliminar</button>
    </div>`;
  const q = sinTildes($("#secBuscar").value.trim());
  const tipo = $("#secTipo").value;
  const act = $("#secActivo").value;
  const lista = mun.sectores.filter((s) =>
    (!tipo || s.tipo === tipo) && (act === "" || String(+s.activo) === act) &&
    (!q || sinTildes(s.nombre).includes(q) || s.alias.some((a) => sinTildes(a).includes(q))));
  $("#tablaSectores tbody").innerHTML = lista.length
    ? lista.slice(0, LIMITE).map((s) => `<tr class="clic ${s.activo ? "" : "inactivo"}" data-id="${esc(s.id)}">
        <td>${esc(s.nombre)}</td><td>${s.tipo === "barrio" ? "Barrio" : "Vereda"}</td>
        <td class="num">${s.alias.length}</td><td>${s.activo ? "Activo" : "Inactivo"}</td></tr>`).join("")
    : `<tr><td colspan="4" class="tenue">${mun.sectores.length ? "Nada coincide con el filtro." : "Este municipio todavía no tiene lugares."}</td></tr>`;
  $("#secMas").textContent = lista.length > LIMITE ? `Mostrando ${LIMITE} de ${lista.length}. Usa el buscador para ver el resto.` : "";
}

["#secBuscar", "#secTipo", "#secActivo"].forEach((s) => $(s).addEventListener("input", pintarSectores));

$("#munCabecera").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-mun]");
  if (b) intentar(() => accionMunicipio(b.dataset.mun));
});

async function accionMunicipio(accion) {
  const mun = municipioActual();
  if (accion === "renombrar") {
    const r = await dialogo("Cambiar nombre", `<label>Nombre<input name="nombre" value="${esc(mun.nombre)}" required></label>`, "Guardar");
    if (!r) return;
    await api("/api/municipio", { metodo: "POST", datos: { accion: "editar", id: mun.id, nombre: r.get("nombre") } });
  } else if (accion === "activar") {
    await api("/api/municipio", { metodo: "POST", datos: { accion: "editar", id: mun.id, activo: !mun.activo } });
  } else if (accion === "eliminar") {
    if (!(await confirmar("Eliminar municipio", `¿Eliminar ${mun.nombre}? Solo se puede si no tiene lugares; si no, desactívalo.`, "Eliminar"))) return;
    await api("/api/municipio", { metodo: "POST", datos: { accion: "eliminar", id: mun.id } });
    munSeleccionado = null;
  }
  await cargarCatalogo();
  cargarEstado();
}

$("#btnNuevoMun").addEventListener("click", () => intentar(async () => {
  const r = await dialogo("Nuevo municipio", `<label>Nombre<input name="nombre" required></label>`, "Crear");
  if (!r) return;
  const res = await api("/api/municipio", { metodo: "POST", datos: { accion: "crear", nombre: r.get("nombre") } });
  munSeleccionado = res.id;
  await cargarCatalogo();
  cargarEstado();
}));

$("#btnNuevoSec").addEventListener("click", () => intentar(async () => {
  const mun = municipioActual();
  const r = await dialogo(`Nuevo lugar en ${mun.nombre}`, `
    <label>Nombre<input name="nombre" required></label>
    <label>Tipo<select name="tipo"><option value="barrio">Barrio</option><option value="vereda">Vereda</option></select></label>`, "Crear");
  if (!r) return;
  await api("/api/sector", { metodo: "POST", datos: { accion: "crear", municipioId: mun.id, nombre: r.get("nombre"), tipo: r.get("tipo") } });
  await cargarCatalogo();
  cargarEstado();
}));

$("#tablaSectores").addEventListener("click", (e) => {
  const fila = e.target.closest("tr[data-id]");
  if (fila) intentar(() => editarSector(fila.dataset.id));
});

async function editarSector(id) {
  const mun = municipioActual();
  const s = mun.sectores.find((x) => x.id === id);
  const enviar = (datos) => api("/api/sector", { metodo: "POST", datos: { municipioId: mun.id, id: s.id, ...datos } });
  let cambiosAlias = false;
  const r = await dialogo(s.nombre, `
    <label>Nombre que ve la gente<input name="nombre" value="${esc(s.nombre)}" required></label>
    <label>Tipo<select name="tipo"><option value="barrio"${s.tipo === "barrio" ? " selected" : ""}>Barrio</option><option value="vereda"${s.tipo === "vereda" ? " selected" : ""}>Vereda</option></select></label>
    <label class="check"><input type="checkbox" name="activo"${s.activo ? " checked" : ""}> Activo (aparece en la app para elegirlo)</label>
    <h2>Formas de escribirlo en los Excel</h2>
    <ul class="alias">${s.alias.map((a) => `<li><span>${esc(a)}</span>${a === s.nombre ? '<span class="tenue">principal</span>' : `<button type="button" class="texto" data-quitar="${esc(a)}">Quitar</button>`}</li>`).join("")}</ul>
    <div class="fila-acciones"><input name="nuevoAlias" placeholder="Otra forma de escribirlo" aria-label="Otra forma de escribirlo"><button type="button" class="texto" id="btnAlias">Agregar</button></div>
    <h2>Más acciones</h2>
    <div class="fila-acciones">
      <button type="button" class="texto" id="btnUnir">Unir con otro lugar</button>
      <button type="button" class="texto peligro" id="btnEliminarSec">Eliminar</button>
    </div>
    <p class="ayuda">El identificador no cambia al renombrar, así los teléfonos suscritos siguen recibiendo avisos. Si dejas de necesitarlo, mejor desactívalo que eliminarlo.</p>`,
    "Guardar", (cuerpo) => {
      cuerpo.addEventListener("click", async (e) => {
        const quitar = e.target.closest("[data-quitar]");
        try {
          if (quitar) {
            await enviar({ accion: "alias_quitar", alias: quitar.dataset.quitar });
            quitar.closest("li").remove();
            cambiosAlias = true;
          } else if (e.target.id === "btnAlias") {
            const v = $("[name=nuevoAlias]", cuerpo).value.trim();
            if (!v) return;
            await enviar({ accion: "alias_agregar", alias: v });
            $(".alias", cuerpo).insertAdjacentHTML("beforeend", `<li><span>${esc(v)}</span><span class="tenue">nueva</span></li>`);
            $("[name=nuevoAlias]", cuerpo).value = "";
            cambiosAlias = true;
          } else if (e.target.id === "btnUnir") {
            $("#dialogo").close("cancelar");
            setTimeout(() => intentar(() => unirSector(mun, s)), 0);
          } else if (e.target.id === "btnEliminarSec") {
            $("#dialogo").close("cancelar");
            setTimeout(() => intentar(async () => {
              if (!(await confirmar("Eliminar lugar", `¿Eliminar ${s.nombre}? Quien lo tenga elegido en la app dejará de recibir avisos. Desactivarlo es más seguro.`, "Eliminar"))) return;
              await enviar({ accion: "eliminar" });
              await cargarCatalogo();
              cargarEstado();
            }), 0);
          }
        } catch (err) {
          aviso(err.message, true);
        }
      });
    });
  if (r) await enviar({ accion: "editar", nombre: r.get("nombre"), tipo: r.get("tipo"), activo: r.get("activo") === "on" });
  if (r || cambiosAlias) {
    await cargarCatalogo();
    cargarEstado();
  }
}

async function unirSector(mun, s) {
  const r = await dialogo(`Unir "${s.nombre}" con…`,
    `<p class="tenue">"${esc(s.nombre)}" desaparece y todas sus formas de escribirlo pasan al lugar que elijas.</p>${selectorLugar({ ...mun, sectores: mun.sectores.filter((x) => x.id !== s.id) }, "destino")}`, "Unir");
  if (!r) return;
  const destinoId = idDesdeSelector(mun, r.get("destino"));
  if (!destinoId) return aviso("Elige un lugar de la lista.", true);
  await api("/api/sector", { metodo: "POST", datos: { accion: "unir", municipioId: mun.id, id: s.id, destinoId } });
  aviso("Lugares unidos.");
  await cargarCatalogo();
  cargarEstado();
}

// ---------- cuts ----------

async function cargarCortes() {
  const todos = $("#corTodos").checked ? 1 : 0;
  cortes = await api(`/api/cortes?todos=${todos}`);
  if (!catalogo) catalogo = await api("/api/catalogo");
  llenarMunicipios($("#corMunicipio"), [...new Set(cortes.map((c) => c.municipioId))]);
  pintarCortes();
}

const fmtDia = new Intl.DateTimeFormat("es-CO", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const fmtHora = new Intl.DateTimeFormat("es-CO", { hour: "numeric", minute: "2-digit" });

function pintarCortes() {
  const mun = $("#corMunicipio").value;
  const lista = cortes.filter((c) => !mun || c.municipioId === mun);
  const ordenada = $("#corTodos").checked ? [...lista].reverse() : lista;
  $("#tablaCortes tbody").innerHTML = ordenada.length ? ordenada.slice(0, LIMITE).map((c) => {
    const ini = new Date(c.inicio), fin = new Date(c.fin);
    const sect = c.sectores.slice(0, 6).join(", ") + (c.sectores.length > 6 ? ` y ${c.sectores.length - 6} más` : "");
    return `<tr data-id="${esc(c.id)}">
      <td class="nw">${fmtDia.format(ini)}</td><td class="num nw">${fmtHora.format(ini)} – ${fmtHora.format(fin)}</td>
      <td>${esc(c.municipio)}</td><td>${esc(sect)}</td>
      <td class="estado-${c.estado}">${{ programado: "Programado", modificado: "Modificado", cancelado: "Cancelado" }[c.estado]}</td>
      <td class="nw">${c.estado === "cancelado" ? `<button class="texto" data-accion="restaurar">Restaurar</button>` : `<button class="texto" data-accion="cancelar">Cancelar</button>`}
        <button class="texto peligro" data-accion="eliminar">Eliminar</button></td></tr>`;
  }).join("") : `<tr><td colspan="6" class="tenue">No hay cortes${mun ? " en este municipio" : ""}. Importa los Excel en Sincronizar.</td></tr>`;
  $("#corMas").textContent = lista.length > LIMITE ? `Mostrando ${LIMITE} de ${lista.length}. Filtra por municipio para ver el resto.` : "";
}

$("#corMunicipio").addEventListener("change", pintarCortes);
$("#corTodos").addEventListener("change", () => intentar(cargarCortes));
$("#tablaCortes").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-accion]");
  if (!b) return;
  intentar(async () => {
    const id = b.closest("tr").dataset.id;
    if (b.dataset.accion === "eliminar" && !(await confirmar("Eliminar corte", "Desaparece de la app. Si vuelves a importar el Excel donde está, reaparece.", "Eliminar"))) return;
    await api("/api/corte", { metodo: "POST", datos: { accion: b.dataset.accion, id } });
    await cargarCortes();
    cargarEstado();
  });
});

// ---------- settings and publishing ----------

$("#formAjustes").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  intentar(async () => {
    await api("/api/config", { metodo: "POST", datos: { repo: f.repo.value, rama: f.rama.value, token: f.token.value } });
    f.token.value = "";
    aviso("Ajustes guardados.");
    cargarEstado();
  });
});

$("#btnBorrarToken").addEventListener("click", () => intentar(async () => {
  if (!(await confirmar("Borrar token", "Para publicar desde este PC tendrás que pegarlo otra vez.", "Borrar"))) return;
  await api("/api/config", { metodo: "POST", datos: { borrarToken: true } });
  aviso("Token borrado de este PC.");
  cargarEstado();
}));

$("#btnTraer").addEventListener("click", () => intentar(async () => {
  if (!(await confirmar("Traer datos publicados", "El catálogo de este PC se reemplaza por el publicado en GitHub.", "Traer"))) return;
  await api("/api/traer", { metodo: "POST", datos: {} });
  catalogo = null;
  aviso("Datos traídos de GitHub.");
  cargarEstado();
}));

$("#btnPublicar").addEventListener("click", () => intentar(async () => {
  if (!estado.tieneToken || !estado.repo) {
    aviso("Primero configura el repositorio y el token en Ajustes.", true);
    return mostrar("ajustes");
  }
  const extra = estado.pendientes ? ` Hay ${estado.pendientes} nombres por revisar: sus cortes se publican igual, pero nadie puede suscribirse a esos nombres hasta que estén en el catálogo.` : "";
  if (!(await confirmar("Publicar", `Se suben el catálogo y ${estado.cortesVigentes} cortes vigentes a ${estado.repo}. La app los verá en pocos minutos.${extra}`, "Publicar"))) return;
  const b = $("#btnPublicar");
  b.disabled = true;
  b.textContent = "Publicando…";
  try {
    const r = await api("/api/publicar", { metodo: "POST", datos: {} });
    aviso(`Publicado: ${r.cortes} cortes vigentes.`);
  } finally {
    b.disabled = false;
    b.textContent = "Publicar";
  }
  cargarEstado();
}));

// ---------- start ----------

if (!CLAVE) {
  document.body.innerHTML = "<main><h1>Abre el panel desde SinLuzAdmin</h1><p>Esta página necesita la dirección completa que muestra la ventana del programa.</p></main>";
} else {
  intentar(cargarEstado);
  if (VISTA_INICIAL && cargadores[VISTA_INICIAL]) mostrar(VISTA_INICIAL);
}
