const $ = (s) => document.querySelector(s);
const ES = document.documentElement.lang === "es";
const L = (en, es) => ES ? es : en;  // texto según el idioma de la página (index.html o es.html)
const LOC = L("en", "es");
// [nombre en inglés (el de las zonas de ligas.json), variable de color, nombre en español]
const CONT = { EU: ["Europe", "--eu", "Europa"], AF: ["Africa", "--af", "África"], AM: ["America", "--am", "América"], AS: ["Asia & Oceania", "--as", "Asia y Oceanía"], "": ["World", "--world", "Mundo"] };
const PAIS_ES = { "gb-eng": "Inglaterra", "gb-sct": "Escocia", "gb-wls": "Gales", xc: "Crimea", xz: "Zanzíbar", ci: "Costa de Marfil", hk: "Hong Kong", mo: "Macao", mm: "Myanmar" };
const REGION = ES && new Intl.DisplayNames(["es"], { type: "region" });
function nombrePais(cc, p) {  // ligas.json trae el país en inglés; en es.html se traduce por el código
  if (!ES || !cc) return p;
  if (PAIS_ES[cc]) return PAIS_ES[cc];
  try { const n = REGION.of(cc.toUpperCase()); return n === cc.toUpperCase() ? p : n; } catch { return p; }
}
const RONDA_ES = {
  "First Qualifying Round": "Primera ronda previa", "Second Qualifying Round": "Segunda ronda previa", "Third Qualifying Round": "Tercera ronda previa",
  "Fourth Qualifying Round": "Cuarta ronda previa", "Fifth Qualifying Round": "Quinta ronda previa", "Sixth Qualifying Round": "Sexta ronda previa",
  "First Round": "Primera ronda", "Second Round": "Segunda ronda", "Third Round": "Tercera ronda", "Fourth Round": "Cuarta ronda", "Fifth Round": "Quinta ronda",
  "Round of 128": "Ronda de 128", "Round of 64": "Treintaidosavos de final", "Round of 32": "Dieciseisavos de final", "Round of 16": "Octavos de final",
  "Quarter Final": "Cuartos de final", "Semi Final": "Semifinal", "Final": "Final",
};
const ronda = (r) => (ES && RONDA_ES[r.nombre]) || r.nombre || r.id || "—";
const NIVEL = { 1: "Immortal", 2: "Titan", 3: "Legend", 4: "Hero", 5: "Valiant", 6: "Vanguard", 7: "Crown D1", 8: "Crown D2", 9: "Regional D1", 10: "Regional D2", 11: "Local D1", 12: "Local D2" };
const BANDERA_PNG = { xc: "logos/bandera_xc.png", xz: "logos/bandera_xz.png" };
let LIGAS = [], POR_ID = {}, CLUBS = [];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m]);
const contDe = (l) => CONT[l.cont] || CONT[""];
const plano = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();  // búsqueda sin acentos
const emblema = (t) => `logos/emblema_${String(t).padStart(2, "0")}.png`;

function bandera(cc, pais) {
  if (BANDERA_PNG[cc]) return `<img class="flag" src="${BANDERA_PNG[cc]}" alt="${esc(pais)}" title="${esc(pais)}">`;
  let e = "🏳️";
  if (cc && cc.startsWith("gb-")) e = "🏴" + [...("gb" + cc.slice(3))].map((ch) => String.fromCodePoint(0xE0000 + ch.charCodeAt(0))).join("") + "\u{E007F}";
  else if (cc) e = [...cc.toUpperCase()].map((ch) => String.fromCodePoint(0x1F1E6 + ch.charCodeAt(0) - 65)).join("");
  return `<span class="flag" role="img" aria-label="${esc(pais)}" title="${esc(pais)}">${e}</span>`;
}

// escudo provisional: iniciales sobre los colores del club o un color fijo por id
function iniciales(n) {
  const w = n.replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter((x) => x && !/^(FC|CF|SC|AC|CD|SD|CA|FK|SK|AFC|CLUB|DE|DEL|LA|EL|THE)$/i.test(x));
  return (w.length ? w.slice(0, 3).map((x) => x[0]) : [n[0] || "?"]).join("").toUpperCase();
}
function provisional(c) {
  let h = 0; for (const ch of c.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [k1, k2] = c.k || [`hsl(${h % 360} 45% 38%)`, `hsl(${(h >> 9) % 360} 30% 82%)`];
  return `<span class="prov" style="--k1:${esc(k1)};--k2:${esc(k2)}" aria-hidden="true">${esc(iniciales(c.n))}</span>`;
}
function escudo(c) {
  const prov = provisional(c);
  if (!c.s) return prov;
  return `<img class="escudo" src="${esc(c.s)}" alt="" loading="lazy" width="30" height="30" onerror="this.replaceWith(document.createRange().createContextualFragment(this.dataset.p))" data-p="${esc(prov)}">`;
}
const etiqueta = (c) => c.x === 1 ? `<span class="tag created" title="${L("Created for the GOL", "Creado para la GOL")}">${L("Created", "Creado")}</span>`
  : c.x === 2 ? `<span class="tag added" title="${L("Real club added to FM27 for the GOL", "Club real añadido a FM27 para la GOL")}">${L("Added", "Añadido")}</span>` : "";

function pintarPiramide(actual) {
  const filas = [];
  for (let t = 1; t <= 12; t++) {
    const ls = LIGAS.filter((l) => l.t === t);
    const casillas = ls.map((l) => `<button class="casilla" style="--c:var(${contDe(l)[1]})" data-id="${esc(l.id)}" title="${esc(l.nombre)}" aria-label="${esc(l.nombre)}" aria-current="${l.id === actual}">${t <= 3 ? esc(l.zona) : ""}</button>`).join("");
    filas.push(`<div class="nivel"><div class="etq"><img src="${emblema(t)}" alt=""><span>T${t} · ${NIVEL[t]}<small>${ls.length} ${ls.length === 1 ? L("league", "liga") : L("leagues", "ligas")}</small></span></div><div class="casillas">${casillas}</div></div>`);
  }
  $("#pyramid").innerHTML = filas.join("");
}

function fila(c, i, liga) {
  return `<tr>
    <td class="pos">${i + 1}</td>
    <td class="esc">${escudo(c)}</td>
    ${liga ? "" : `<td>${bandera(c.b, nombrePais(c.b, c.p))}</td>`}
    <td class="club">${esc(c.n)}${etiqueta(c)}${c.a ? `<span class="apodo">${esc(c.a)}</span>` : ""}</td>
    ${liga ? `<td><a href="#${esc(liga.id)}">${esc(liga.nombre)}</a></td>` : ""}
    <td class="ciudad${liga ? " ocultable" : ""}">${esc(c.c)}</td>
    <td class="estadio ocultable">${esc(c.e)}</td>
    ${liga ? "" : `<td class="pais ocultable">${esc(nombrePais(c.b, c.p))}</td>`}
  </tr>`;
}

function pintarLiga(l) {
  const [contNombre, contVar, contEs] = contDe(l);
  const padre = l.padre ? `<b>${L("Promotion to", "Asciende a")}</b><a href="#${esc(l.padre)}">${esc(POR_ID[l.padre].nombre)}</a>` : `<b>${L("Top of the pyramid", "Cima de la pirámide")}</b>`;
  const hijos = l.hijos.length ? `<b>${L("Relegation to", "Desciende a")}</b>${l.hijos.map((h) => `<a href="#${esc(h)}">${esc(POR_ID[h].nombre)}</a>`).join("")}` : `<b>${L("Bottom tier", "Último nivel")}</b>`;
  const creados = l.clubs.filter((c) => c.x).length;
  $("#liga").style.setProperty("--c", `var(${contVar})`);
  $("#liga").innerHTML = `<div class="liga-cab">
      <img src="${emblema(l.t)}" alt="">
      <div class="txt"><h2>${esc(l.nombre)}</h2>
      <div class="meta"><span>T${l.t} · ${NIVEL[l.t]}</span><span>${esc(l.zona)}</span>${l.zona === contNombre ? "" : `<span>${L(contNombre, contEs)}</span>`}
        <span>${l.clubs.length} clubs${creados ? ` · ${creados} ${L("created or added", "creados o añadidos")}` : ""}</span></div>
      <div class="nav">${padre}</div><div class="nav">${hijos}</div></div>
    </div>
    <div class="tabla"><table>
      <thead><tr><th>#</th><th></th><th></th><th>Club</th><th>${L("City", "Ciudad")}</th><th class="ocultable">${L("Stadium", "Estadio")}</th><th class="ocultable">${L("Country", "País")}</th></tr></thead>
      <tbody>${l.clubs.map((c, i) => fila(c, i)).join("")}</tbody></table></div>`;
  pintarPiramide(l.id);
}

function pintarPais(p) {
  const cs = CLUBS.filter((c) => c.p === p).sort((a, b) => POR_ID[a.liga].t - POR_ID[b.liga].t || a.n.localeCompare(b.n));
  $("#liga").style.setProperty("--c", "var(--accent)");
  $("#liga").innerHTML = `<div class="liga-cab"><div class="txt"><h2>${esc(cs.length ? nombrePais(cs[0].b, p) : p)}</h2>
      <div class="meta"><span>${cs.length} clubs</span><span>${new Set(cs.map((c) => c.liga)).size} ${L("leagues", "ligas")}</span></div></div></div>
    ${cs.length ? `<div class="tabla"><table>
      <thead><tr><th>#</th><th></th><th>Club</th><th>${L("League", "Liga")}</th><th class="ocultable">${L("City", "Ciudad")}</th><th class="ocultable">${L("Stadium", "Estadio")}</th></tr></thead>
      <tbody>${cs.map((c, i) => fila(c, i, POR_ID[c.liga])).join("")}</tbody></table></div>` : `<p class="vacio">${L("No clubs.", "Sin clubs.")}</p>`}`;
  pintarPiramide(null);
}

function irA() {
  let h; try { h = decodeURIComponent(location.hash.slice(1)); } catch { h = ""; }
  if (["pyramid", "competitions", "olympus", "cups", "youth", "rules", "download", "faq"].includes(h)) {  // secciones: no cambian la liga, solo mueven
    if (!$("#liga").innerHTML) pintarLiga(POR_ID["T1"]);
    if (h === "pyramid") { scrollTo(0, 0); return; }
    document.documentElement.style.setProperty("--cab", $("header.bar").offsetHeight + 8 + "px");
    $("#" + h).scrollIntoView({ block: "start" }); return;
  }
  if (h.startsWith("country:")) { const p = h.slice(8); $("#pais").value = p; pintarPais(p); return; }
  $("#pais").value = "";
  pintarLiga(POR_ID[h] || POR_ID["T1"]);
}

function irALiga(id) {  // pone la liga y baja hasta ella, por debajo de la cabecera fija
  if (location.hash.slice(1) === id) irA(); else location.hash = id;
  document.documentElement.style.setProperty("--cab", $("header.bar").offsetHeight + 8 + "px");
  $("#liga").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}
$("#pyramid").addEventListener("click", (e) => {
  const b = e.target.closest(".casilla"); if (b) irALiga(b.dataset.id);
});
$("#pais").addEventListener("change", (e) => { location.hash = e.target.value ? "country:" + e.target.value : "T1"; });
$("#buscar").addEventListener("input", (e) => {
  const q = plano(e.target.value.trim()), caja = $("#resultados");
  if (q.length < 2) { caja.hidden = true; return; }
  const hits = CLUBS.filter((c) => c.q.includes(q)).slice(0, 30);
  caja.innerHTML = hits.length ? hits.map((c) => `<button data-id="${esc(c.liga)}">${escudo(c)}<span>${esc(c.n)}<br><small>${esc(c.c)} · ${esc(POR_ID[c.liga].nombre)}</small></span></button>`).join("")
    : `<button disabled>${L("No club matches", "Ningún club coincide con")} “${esc(q)}”</button>`;
  caja.hidden = false;
});
$("#resultados").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-id]"); if (!b) return;
  $("#resultados").hidden = true; $("#buscar").value = ""; irALiga(b.dataset.id);
});
document.addEventListener("click", (e) => { if (!e.target.closest(".buscar")) $("#resultados").hidden = true; });
window.addEventListener("hashchange", irA);
document.addEventListener("click", (e) => {  // pulsar otra vez el enlace de la sección en la que estás: vuelve a ir
  const a = e.target.closest('a[href^="#"]');
  if (a && a.getAttribute("href") === location.hash) { e.preventDefault(); irA(); }
});
const vigia = new IntersectionObserver(([v]) => { $("#arriba").hidden = v.isIntersecting || v.boundingClientRect.top > 0; });
vigia.observe($("#pyramid"));

// --- competiciones (site/competiciones.json) ---
function euros(n) {
  if (!n) return "—";
  const k = n < 1e6, v = String(k ? +(n / 1e3).toFixed(n < 1e5 ? 1 : 0) : (n / 1e6).toFixed(1).replace(/\.0$/, ""));
  return ES ? `${v.replace(".", ",")} ${k ? "mil €" : "M€"}` : `€${v}${k ? "K" : "M"}`;
}
function embudo(rondas, color) {
  const max = Math.sqrt(Math.max(...rondas.map((r) => r.clubs), 1));
  let fase = rondas[0] && rondas[0].fase;
  return `<div class="embudo" style="--c:${color}">${rondas.map((r) => {
    const sep = r.fase !== fase ? `<div class="sep">${r.fase === "world" ? L("World rounds", "Rondas mundiales") : ""}</div>` : "";
    fase = r.fase;
    return `${sep}<div class="fila"><span class="rot">${esc(ronda(r))} <small>${esc(r.id)}</small></span>
      <span class="bar"><i style="--k:${(Math.sqrt(r.clubs) / max).toFixed(3)}"></i><b>${r.clubs.toLocaleString(LOC)}</b>${r.entran.length ? `<span class="ent">+ ${esc(r.entran.join(", "))}</span>` : ""}</span>
      <span class="eur">${L("Win", "Gana")} ${euros(r.gana)} · ${L("Lose", "Pierde")} ${euros(r.pierde)}</span></div>`;
  }).join("")}</div>`;
}
function cuadro(rondas, color, nota) {
  const cols = rondas.map((r, i) => {
    const fin = i === rondas.length - 1;
    const caja = `<div class="cruce${fin ? " final" : ""}"><span>—</span><span>—</span></div>`;
    return `<div class="col"><header>${esc(ronda(r))}${r.neutral ? " · GOL Stadium" : ""}${r.gana ? `<small>${L("Win", "Gana")} ${euros(r.gana)}</small>` : ""}</header>
      <div class="cruces">${caja.repeat(Math.max(1, r.clubs / 2))}</div></div>`;
  }).join("");
  return `${nota ? `<p class="nota">${esc(nota)}</p>` : ""}<div class="cuadro" style="--c:${color}"><div class="cols">${cols}</div></div>`;
}
function pintarOlympus(o) {
  const final = o.rondas.filter((r) => r.clubs <= 16);
  $("#olympus .nota").outerHTML = `<h4>${L("Every round", "Todas las rondas")} · ${o.partidos.toLocaleString(LOC)} ${L("matches", "partidos")}</h4>${embudo(o.rondas, "var(--world)")}<h4>${L("From the last 16", "Desde octavos")}</h4>${cuadro(final, "var(--world)")}`;
}
function pintarCopa(copas, i) {
  const k = copas[i];
  $("#cups .pestanas").querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-selected", j === i));
  $("#copa-logo").src = "logos/" + k.logo;
  const g = k.grupos, letras = "ABCDEFGH".slice(0, g.grupos).split("");
  const t = k.niveles.length > 1 ? `${L("Tiers", "Niveles")} ${k.niveles[0]}–${k.niveles.at(-1)}` : `${L("Tier", "Nivel")} ${k.niveles[0]}`;
  $("#copa").innerHTML = `<h4>${esc(k.nombre)} · ${t} · ${k.clubs} clubs · ${k.partidos} ${L("matches", "partidos")}</h4>
    ${embudo(k.rondas, "var(--accent)")}
    <h4>${L(`Group stage · top ${g.pasan} advance`, `Fase de grupos · pasan los ${g.pasan} primeros`)}</h4>
    <p class="nota">${L(`Win ${euros(g.victoria)} · Draw ${euros(g.empate)} · Loss ${euros(g.derrota)} per match · ${euros(g.bonus)} for reaching the last 16`,
      `Victoria ${euros(g.victoria)} · Empate ${euros(g.empate)} · Derrota ${euros(g.derrota)} por partido · ${euros(g.bonus)} por llegar a octavos`)}</p>
    <div class="grupos">${letras.map((l) => `<div class="grupo"><b>${L("Group", "Grupo")} ${l}</b>${"<span>—</span>".repeat(g.por_grupo)}</div>`).join("")}</div>
    <h4>${L("From the last 16", "Desde octavos")}</h4>${cuadro(k.finales, "var(--accent)")}`;
}
function pintarCopas(copas) {
  $("#cups .pestanas").innerHTML = copas.map((k, i) => `<button role="tab" data-i="${i}" aria-selected="${i === 0}"><img src="logos/${esc(k.logo)}" alt="">${esc(k.nombre)}</button>`).join("");
  $("#cups .pestanas").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pintarCopa(copas, +b.dataset.i); });
  pintarCopa(copas, 0);
}
function pintarJuveniles(j) {
  $("#juv").innerHTML = ES ? `<div class="flujo">
      <div><b>Temporada 1</b><small>cada grupo ${j.edades.join(" y ")} tiene los equipos juveniles de los clubs de su liga absoluta</small></div>
      <div><b>Una vuelta</b><small>19 partidos, la U21 los lunes y la U18 los viernes</small></div>
      <div><b>Ascensos y descensos</b><small>las mismas plazas directas que la liga absoluta, sin promoción; los que bajan van al grupo de su zona</small></div>
      <div><b>Desde la temporada 2</b><small>los juveniles suben y bajan por su cuenta, aparte del primer equipo</small></div></div>
    <p class="nota">Cada campeón de grupo recibe además un ${j.campeon_pct}% de su subvención de cantera. Los niveles 9–10 se dividen en dos (Europa y África, América y Asia) y los 11–12 en uno por continente; los ascensos y descensos se quedan dentro de cada uno.</p>`
    : `<div class="flujo">
      <div><b>Season 1</b><small>each ${j.edades.join(" & ")} group has the youth teams of the clubs in its senior league</small></div>
      <div><b>Single round-robin</b><small>19 matches, U21 on Mondays and U18 on Fridays</small></div>
      <div><b>Up and down</b><small>the same direct places as the senior league, no play-offs; relegated teams go to the group of their zone</small></div>
      <div><b>From season 2</b><small>youth teams climb and fall on their own, apart from the first team</small></div></div>
    <p class="nota">Every group winner gets ${j.campeon_pct}% of its youth grant on top. Tiers 9–10 split in two (Europe &amp; Africa, America &amp; Asia) and Tiers 11–12 into one per continent; promotion and relegation stay inside each one.</p>`;
  $("#juv").innerHTML += `
    <div class="tabla"><table class="tniv"><thead><tr><th>${L("Tier", "Nivel")}</th><th>${L("Groups", "Grupos")}</th><th>${L("Competitions", "Competiciones")}</th><th>${L("U21 grant", "Subvención U21")}</th><th>${L("U18 grant", "Subvención U18")}</th></tr></thead>
      <tbody>${j.niveles.map((n) => `<tr><td>T${n.t}<span class="ocultable"> · ${NIVEL[n.t]}</span></td><td>${n.ligas}</td><td>${n.competiciones}</td><td>${euros(n.u21)}</td><td>${euros(n.u18)}</td></tr>`).join("")}</tbody></table></div>`;
}

(async () => {
  try { LIGAS = await (await fetch("ligas.json")).json(); }
  catch { $("#pyramid").innerHTML = `<p>${L("Could not load the leagues.", "No se pudieron cargar las ligas.")}</p>`; return; }
  LIGAS.forEach((l) => { POR_ID[l.id] = l; l.clubs.forEach((c) => CLUBS.push({ ...c, liga: l.id, q: plano(c.n + " " + c.c) })); });
  const paises = [...new Map(CLUBS.map((c) => [c.p, nombrePais(c.b, c.p)]))].sort((a, b) => a[1].localeCompare(b[1], LOC));
  $("#pais").insertAdjacentHTML("beforeend", paises.map(([p, n]) => `<option value="${esc(p)}">${esc(n)}</option>`).join(""));
  irA();
})();
(async () => {
  let c;
  try { c = await (await fetch("competiciones.json")).json(); } catch { $("#olympus .nota").textContent = L("Could not load the competitions.", "No se pudieron cargar las competiciones."); return; }
  pintarOlympus(c.olympus); pintarCopas(c.copas); pintarJuveniles(c.juveniles);
})();
$(".idioma").addEventListener("click", (e) => { const a = e.target.closest("a[href]"); if (a) a.hash = location.hash; });  // cambiar de idioma sin perder la liga
