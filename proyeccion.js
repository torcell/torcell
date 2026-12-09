/* ===== Proyección de término de departamentos (archivo compartido) · panel y oficina técnica usan esta misma copia ===== */
// @@proyeccion-termino
// Entrada: proyMontar(raiz, fuente). fuente() devuelve {datos, cer, nHoy}: datos = trabajadores con asistencia (como rendimientoDatos), cer = partidas {m2, hecho, dia, w, propio}, nHoy = ceramistas de hoy.
// Necesita rendimiento.js (rdHoy, rdJornada) y esc() de la página.
// ===== @@proyeccion-termino: cuándo se terminan los departamentos =====
// Método (el de los profesionales): m² que faltan ÷ m² por día hábil. El ritmo sale de las últimas 4 semanas (20 días hábiles);
// el rango (optimista / pesimista) sale de las semanas buenas y malas de las últimas 8. Fines de semana y feriados no son días de trabajo.
// Fuentes: planificación de obra por cantidades (restante ÷ rendimiento) y promedio móvil de 4 semanas como ventana habitual.
const FERIADOS_CL = ['2026-06-29', '2026-07-16', '2026-09-18', '2026-09-19', '2026-10-12', '2026-10-31', '2026-11-01', '2026-12-08', '2026-12-25', '2027-01-01', '2027-03-26', '2027-03-27', '2027-05-01', '2027-05-21', '2027-06-28', '2027-07-16', '2027-09-18', '2027-09-19', '2027-10-11', '2027-10-31', '2027-11-01', '2027-12-08', '2027-12-25'];   // @@feriados: la misma lista que el servidor (FERIADOS_CL); la usan la proyección y la asistencia
const esFeriado = f => FERIADOS_CL.indexOf(f) >= 0;
const proyEsPropio = n => n === 'No Asignado';   // lo que hace directo el contratista
const proyDMY = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v.split('-').reverse().join('/') : '';
const PROY_OFICIAL = '2027-01-01';   // término oficial de la obra (el mismo que usaba Rendimiento)
const proyFecha = s => new Date(s + 'T00:00:00Z');
const proySuma = (s, n) => { const d = proyFecha(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().substring(0, 10); };
const proyHabil = s => { const w = proyFecha(s).getUTCDay(); return w > 0 && w < 6 && !esFeriado(s); };
const proyLunes = s => proySuma(s, -((proyFecha(s).getUTCDay() + 6) % 7));
const proyHoy = () => rdHoy();   // el mismo "hoy" de rendimiento.js
const proyPct = (arr, q) => { const a = arr.slice().sort((x, y) => x - y), i = (a.length - 1) * q, lo = Math.floor(i); return a[lo] + (a[Math.min(a.length - 1, lo + 1)] - a[lo]) * (i - lo); };
// @@proyeccion-equipo: el ritmo se saca por ceramista presente (m² ÷ jornadas de la asistencia) y se multiplica por los ceramistas que se pongan; así no depende de cuántos eran antes
const PROY_EST = {x: 0, off: {}, datos: null, sab: false, sn: 1, cer: [], nHoy: 0, terr: {on: false, m: 0}};   // terr: se descuenta la terraza de los deptos 4 (m² por depto)   // x: ceramistas extra (con el rendimiento promedio); off: los que se sacan del cálculo   // sab: se trabaja los sábados (medio día, hasta la 1) con sn ceramistas
// @@proy-peso: una sola regla para "se trabaja ese día": lun a vie sin feriado vale 1; el sábado (sin feriado) vale w solo si está el check de sábados; domingo y feriado 0
const proyPeso = (d, w) => proyHabil(d) ? 1 : (PROY_EST.sab && proyFecha(d).getUTCDay() === 6 && !esFeriado(d) ? w : 0);
function proyCalcular(extraM2){
  const hoy = proyHoy(), dia = {}, wdia = {};
  let total = 0, hecho = 0, fechadoTodo = 0, primero = '', sinM2 = 0;
  // cada partida llega como {m2, hecho, dia, w, propio}; el panel y Oficina Técnica la arman cada uno con sus datos, el cálculo es uno solo
  PROY_EST.cer.forEach(c => {
    const m = Number(c.m2) || 0;
    if(!m){ sinM2++; return; }
    total += m;
    if(!c.hecho) return;
    hecho += m;
    if(!c.dia) return;
    const d = c.dia; fechadoTodo += m; if(!primero || d < primero) primero = d;
    if(!c.propio){ dia[d] = (dia[d] || 0) + m; const o = wdia[c.w] || (wdia[c.w] = {}); o[d] = (o[d] || 0) + m; }   // lo que hace directo el contratista no es ritmo del equipo
  });
  total += extraM2 || 0;
  // @@proy-terraza: los deptos 4 (uno por piso) llevan terraza; si se descuenta, se saca del total lo que mide en cada piso. Nunca baja de lo ya terminado
  const nPisos = new Set(PROY_EST.cer.filter(c => Number(c.m2) > 0 && c.piso != null).map(c => c.piso)).size;
  const descTerr = PROY_EST.terr.on && PROY_EST.terr.m > 0 ? Math.max(0, Math.min(PROY_EST.terr.m * nPisos, total - hecho)) : 0;
  total -= descTerr;
  const falta = Math.max(0, total - hecho);
  const suma = (a, b) => { let t = 0; for(let d = a; d <= b; d = proySuma(d, 1)) t += dia[d] || 0; return t; };
  const habiles = (a, b) => { let n = 0; for(let d = a; d <= b; d = proySuma(d, 1)) if(proyHabil(d)) n++; return n; };
  const ayer = proySuma(hoy, -1);
  // ritmo probable: últimos 20 días hábiles cerrados
  let ini = ayer, n20 = 0; while(n20 < 20 && ini > '2026-01-01'){ if(proyHabil(ini)) n20++; if(n20 < 20) ini = proySuma(ini, -1); }
  // @@proyeccion-por-trabajador: cada ceramista aporta con su propio m² por jornada y su propia asistencia; el equipo es la suma
  const D = PROY_EST.datos, hAy = habiles(ini, ayer) || 1;
  const todos = D && Array.isArray(D.trabajadores) ? D.trabajadores.filter(w => w.especialidad !== 'fraguador' && !proyEsPropio(w.nombre)) : [];
  // @@proy-solo-dias-con-asistencia: los m² de un ceramista cuentan solo los días que tiene asistencia registrada (sin eso no hay jornada con qué dividir); la asistencia se mide sobre los días registrados
  const wsum = (w, a, b) => { let t = 0; const o = wdia[w.nombre] || {}; (w.asistencia || []).forEach(x => { if(x.d >= a && x.d <= b) t += o[x.d] || 0; }); return t; };
  const wjor = (w, a, b) => { let t = 0, th = 0, rh = 0; (w.asistencia || []).forEach(x => { if(x.d >= a && x.d <= b){ const v = rdJornada(x); t += v; if(proyHabil(x.d)){ th += v; rh++; } } }); return {t, th, rh}; };
  const escala = todos.some(w => wjor(w, ini, ayer).t > 0);
  const nHoy = PROY_EST.nHoy;
  let trabs = [], mpjProm = 0, pProm = 0, ritmo = 0;
  const semanas = [];
  if(escala){
    const act = todos.filter(w => w.activo !== false && !(w.inicio && w.inicio > hoy) && !(w.fin && w.fin < hoy));
    let sm = 0, sj = 0, sp = 0, np = 0;
    act.forEach(w => { const J = wjor(w, ini, ayer), m = wsum(w, ini, ayer), pw = J.rh ? J.th / J.rh : 0; trabs.push({nombre: w.nombre, m, j: J.t, p: pw, mpj: J.t > 0 ? m / J.t : null}); if(J.t > 0){ sm += m; sj += J.t; sp += pw; np++; } });
    mpjProm = sj ? sm / sj : 0; pProm = np ? sp / np : 0;
    trabs.forEach(t => { t.nuevo = t.mpj == null; if(t.nuevo){ t.mpj = mpjProm; t.p = pProm; } t.on = !PROY_EST.off[t.nombre]; t.dia = t.mpj * t.p; });
    ritmo = trabs.reduce((a, t) => a + (t.on ? t.dia : 0), 0) + PROY_EST.x * mpjProm * pProm;
    // semanas: cuánto se alejó cada semana del ritmo normal por jornada (esa variación se aplica al ritmo del equipo de hoy)
    const mV = todos.reduce((a, w) => a + wsum(w, ini, ayer), 0), jV = todos.reduce((a, w) => a + wjor(w, ini, ayer).t, 0), base0 = jV ? mV / jV : 0;
    for(let l = proySuma(proyLunes(hoy), -7); semanas.length < 8 && primero && l > proyLunes(primero); l = proySuma(l, -7)){
      const l6 = proySuma(l, 6), mw = todos.reduce((a, w) => a + wsum(w, l, l6), 0), jw = todos.reduce((a, w) => a + wjor(w, l, l6).t, 0);
      if(jw > 0 && base0 > 0) semanas.unshift({l, r: ritmo * (mw / jw) / base0});
    }
  } else {
    ritmo = primero && ini >= primero ? suma(ini, ayer) / hAy : 0;
    for(let l = proySuma(proyLunes(hoy), -7); semanas.length < 8 && primero && l > proyLunes(primero); l = proySuma(l, -7)){
      const h = habiles(l, proySuma(l, 4)); if(h) semanas.unshift({l, r: suma(l, proySuma(l, 6)) / h});
    }
  }
  const rs = semanas.map(x => x.r);
  const prob = ritmo, opt = rs.length >= 3 ? Math.max(prob, proyPct(rs, .75)) : prob, pes = rs.length >= 3 ? Math.min(prob, proyPct(rs, .25)) : prob;
  const fin = r => {
    if(!(r > 0)) return null;
    const rSab = PROY_EST.sab ? (escala ? mpjProm * pProm * PROY_EST.sn * 0.5 * (ritmo > 0 ? r / ritmo : 1) : r * PROY_EST.sn * 0.5 / (nHoy || 1)) : 0;   // sábado = medio día por ceramista
    let d = hoy, k = 0, y = hecho; while(y < total - 1e-9 && k < 900){ d = proySuma(d, 1); const pw = proyPeso(d, rSab / r); if(!pw) continue; if(proyHabil(d)) k++; y = Math.min(total, y + r * pw); }
    return {fecha: d, dias: k, r, wsab: rSab / r, serie: [{d: hoy, y: hecho}, {d, y: Math.min(total, y)}]};   // @@proy-recta: la proyección va en línea recta de hoy a la fecha de término
  };
  // línea real: acumulado por día; parte de lo terminado antes de que se guardaran fechas
  const base = hecho - fechadoTodo, real = [];
  if(primero){ let acum = base; real.push({d: proySuma(primero, -1), y: base}); for(let d = primero; d <= hoy; d = proySuma(d, 1)){ acum += dia[d] || 0; if(proyHabil(d) || dia[d]) real.push({d, y: acum}); } if(real[real.length - 1].d < hoy) real.push({d: hoy, y: acum}); }
  return {hoy, total, hecho, falta, sinM2, descTerr, nPisos, primero, ritmo, rs, real, base, escala, trabs, mpjProm, esc: {opt: fin(opt), prob: fin(prob), pes: fin(pes)}};
}
const fm1 = n => (Math.round(n * 10) / 10).toLocaleString('es-CL');
const PROY_DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const proyDiaFecha = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? PROY_DIAS[proyFecha(v).getUTCDay()] + ' ' + proyDMY(v) : '';   // martes 08/12/2026
function proyeccionTermino(datos){
  if(datos !== undefined) PROY_EST.datos = datos;
  const P = proyCalcular(0), fm = n => (Math.round(n * 10) / 10).toLocaleString('es-CL'), f0 = n => Math.round(n).toLocaleString('es-CL');
  const tit = '<h4 style="margin:0 0 8px;font-size:13px;">Proyección de término · departamentos ' + (proyHoy() <= '2026-12-15' ? '<i class="tnuevo">Nuevo</i>' : '') + '</h4>';
  if(!P.total) return tit + '<p style="font-size:12px;color:var(--sub);">Todavía no hay m² registrados en los departamentos.</p>';
  if(!P.falta) return tit + '<p style="font-size:13px;"><b>Todos los departamentos están terminados</b> (' + fm(P.total) + ' m²).</p>';
  if(!(P.ritmo > 0) || !P.esc.prob) return tit + '<p style="font-size:13px;">Faltan <b>' + fm(P.falta) + ' m²</b>, pero en las últimas 4 semanas no hay m² terminados con fecha, así que no se puede calcular el ritmo.</p>';
  const E = P.esc, oficial = PROY_OFICIAL;
  const tarj = (cap, e, col, fuerte) => '<div style="min-width:0;border:1px solid ' + (fuerte ? col : 'var(--border)') + ';border-top:4px solid ' + col + ';background:var(--panel-soft,var(--panel));padding:9px 11px;">'
    + '<div style="font-size:11.5px;color:var(--sub);">' + cap + '</div><div style="font-size:' + (fuerte ? 21 : 17) + 'px;font-weight:700;margin:2px 0;">' + proyDiaFecha(e.fecha) + '</div>'
    + '<div style="font-size:11.5px;color:var(--sub);">' + e.dias + ' días hábiles · ' + fm(e.r) + ' m²/día</div></div>';
  const dif = (() => { let n = 0, a = oficial, b = E.prob.fecha, sg = 1; if(b < a){ const t = a; a = b; b = t; sg = -1; } for(let d = proySuma(a, 1); d <= b; d = proySuma(d, 1)) if(proyHabil(d)) n++; return n * sg; })();
  const frase = dif === 0 ? 'justo en la fecha oficial' : dif > 0 ? dif + ' día' + (dif === 1 ? '' : 's') + ' hábil' + (dif === 1 ? '' : 'es') + ' después de la fecha oficial (' + proyDiaFecha(oficial) + ')' : -dif + ' día' + (dif === -1 ? '' : 's') + ' hábil' + (dif === -1 ? '' : 'es') + ' antes de la fecha oficial (' + proyDMY(oficial) + ')';
  // ----- gráfico -----
  const W = 900, H = 340, L = 58, R = 22, T = 16, B = 38;
  const x0 = proySuma(P.real.length ? P.real[0].d : P.hoy, -2), x1 = proySuma([E.pes.fecha, oficial].sort().pop(), 6);
  const dias = Math.round((proyFecha(x1) - proyFecha(x0)) / 864e5) || 1;
  const X = d => L + (Math.round((proyFecha(d) - proyFecha(x0)) / 864e5)) / dias * (W - L - R), y0 = Math.floor(Math.min.apply(null, P.real.map(q => q.y).concat(P.hecho)) / 500) * 500, paso = P.total - y0 > 4000 ? 1000 : 500;   // el eje no parte en 0: se acerca a la zona donde pasa algo
  const Y = v => T + (1 - (v - y0) / (P.total - y0)) * (H - T - B);
  const pts = a => a.map(q => X(q.d).toFixed(1) + ',' + Y(q.y).toFixed(1)).join(' ');
  const banda = pts(E.opt.serie) + ' ' + pts(E.pes.serie.slice().reverse());
  let g = '<svg id="proySvg" viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;max-width:900px;height:auto;display:block;" role="img" aria-label="Avance acumulado en m² y proyección de término de departamentos">';
  for(let v = y0; v <= P.total + 1; v += paso) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="var(--border)" stroke-width="1"/><text x="' + (L - 6) + '" y="' + (Y(v) + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="var(--sub)">' + f0(v) + '</text>';
  for(let d = proySuma(x0, 0), mes = ''; d <= x1; d = proySuma(d, 1)){ if(d.substring(8) === '01'){ g += '<line x1="' + X(d).toFixed(1) + '" x2="' + X(d).toFixed(1) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--border)" stroke-dasharray="2 4"/><text x="' + (X(d) + 4).toFixed(1) + '" y="' + (H - B + 16) + '" font-size="11" fill="var(--sub)">' + ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][Number(d.substring(5, 7)) - 1] + ' ' + d.substring(0, 4) + '</text>'; } }
  g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(P.total).toFixed(1) + '" y2="' + Y(P.total).toFixed(1) + '" stroke="var(--text)" stroke-width="1.2" stroke-dasharray="5 3"/><text x="' + (L + 4) + '" y="' + (Y(P.total) - 5).toFixed(1) + '" font-size="11" fill="var(--text)">Total ' + f0(P.total) + ' m²</text>';
  g += '<line x1="' + X(oficial).toFixed(1) + '" x2="' + X(oficial).toFixed(1) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--sub)" stroke-width="1.4" stroke-dasharray="1 4"/><text x="' + (X(oficial) - 4).toFixed(1) + '" y="' + (H - B - 6) + '" text-anchor="end" font-size="11" fill="var(--sub)">Fecha oficial ' + proyDMY(oficial) + '</text>';
  g += '<polygon points="' + banda + '" fill="var(--warn,#d99a00)" opacity=".16"/>';
  [['pes', 'var(--bad,#c0392b)', '3 3'], ['prob', 'var(--warn,#d99a00)', '6 3'], ['opt', 'var(--ok,#43a047)', '3 3']].forEach(a => { g += '<polyline points="' + pts(E[a[0]].serie) + '" fill="none" stroke="' + a[1] + '" stroke-width="2" stroke-dasharray="' + a[2] + '"/><circle cx="' + X(E[a[0]].fecha).toFixed(1) + '" cy="' + Y(P.total).toFixed(1) + '" r="4.5" fill="' + a[1] + '" stroke="var(--panel)" stroke-width="2"/>'; });
  g += '<polyline points="' + pts(P.real) + '" fill="none" stroke="var(--accent)" stroke-width="2.4"/>';
  g += '<line x1="' + X(P.hoy).toFixed(1) + '" x2="' + X(P.hoy).toFixed(1) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--accent)" stroke-width="1" opacity=".5"/><text x="' + (X(P.hoy) - 4).toFixed(1) + '" y="' + (H - B - 6) + '" text-anchor="end" font-size="11" fill="var(--accent)">Hoy</text>';
  g += '<line id="proyCl" x1="0" x2="0" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--text)" stroke-width="1" visibility="hidden"/></svg>';
  const ley = (c, d, t) => '<span style="display:inline-flex;align-items:center;gap:6px;font-size:12px;"><svg width="24" height="8" aria-hidden="true"><line x1="0" x2="24" y1="4" y2="4" stroke="' + c + '" stroke-width="2.4"' + (d ? ' stroke-dasharray="' + d + '"' : '') + '/></svg>' + t + '</span>';
  window.__proy = {P, X, x0, x1, W, L, R, dias};
  const nota = '<details style="margin:10px 0 16px;font-size:12px;"><summary style="cursor:pointer;">Cómo se calcula</summary><div style="padding:8px 2px;line-height:1.5;">'
    + '<b>1. Lo que falta.</b> m² totales de los departamentos (pisos 2 al 22, solo piso y muro baño) menos los m² Terminados o Pagados.<br>'
    + '<b>2. El ritmo.</b> Se mide por cada ceramista, con lo suyo: sus m² terminados en los últimos 20 días hábiles (4 semanas) ÷ las jornadas que trabajó (según la asistencia) = sus m² por jornada. Eso se multiplica por su asistencia (los días que realmente va). El ritmo del equipo es la suma de todos los que están activos. Puedes sacar a alguien con el check o agregar ceramistas nuevos, que rinden el promedio del equipo. Si alguien no tiene datos en esas 4 semanas, se le pone el promedio.<br>'
    + '<b>3. La fecha.</b> días hábiles = m² que faltan ÷ ritmo. Se cuentan de lunes a viernes, sin feriados, desde el próximo día hábil. Los sábados no se cuentan, salvo que marques "Trabajar los sábados": ahí cada sábado suma medio día por los ceramistas que pongas.<br>'
    + '<b>4. El rango.</b> Optimista y pesimista usan el ritmo de las semanas buenas (el cuarto superior) y malas (el cuarto inferior) de las últimas ' + P.rs.length + ' semanas completas. Quiere decir: lo normal es la fecha probable; si el ritmo baja como en las peores semanas, se atrasa a la pesimista.<br>'
    + '<b>Terraza de los deptos 4:</b> si marcas "Descontar la terraza", escribes cuánto mide en cada depto 4 y se saca del total de m² (uno por piso, sin bajar de lo ya terminado).<br>'
    + '<b>Lo que no entra todavía:</b> pasillos, muro cocina, subterráneos (se pueden sumar cuando se sepan los m²); fecha en que entra o sale cada trabajador (el equipo es el número de arriba, desde hoy hasta el final), lluvia y retrabajos como hechos aparte. Lo terminado antes de que se guardaran fechas (' + fm(P.base) + ' m²) cuenta como avance, pero no entra al ritmo.' + (P.sinM2 ? '<br><b>Ojo:</b> ' + P.sinM2 + ' partida' + (P.sinM2 === 1 ? '' : 's') + ' sin m² no se cuentan.' : '') + '</div></details>';
  return tit
    + '<p style="margin:0 0 10px;font-size:13px;">Faltan <b>' + fm(P.falta) + ' m²</b> de ' + fm(P.total) + ' m² (llevan <b>' + Math.round(P.hecho / P.total * 100) + '%</b>' + (P.descTerr ? ', sin ' + fm(P.descTerr) + ' m² de terraza' : '') + '). Ritmo del equipo: <b>' + fm(P.ritmo) + ' m² por día hábil</b>' + (P.escala ? ', sumando lo que rinde cada ceramista por separado.' : ' (sin asistencia: es el ritmo de las últimas 4 semanas tal cual).') + '</p>'
    + (P.escala ? '<div style="overflow-x:auto;margin:0 0 8px;"><table style="border-collapse:collapse;font-size:12px;width:100%;"><thead><tr style="text-align:right;color:var(--sub);"><th style="text-align:left;font-weight:normal;padding:3px 3px;">Ceramista</th><th style="font-weight:normal;padding:3px 3px;">m² (4 sem)</th><th style="font-weight:normal;padding:3px 3px;">Jorn.</th><th style="font-weight:normal;padding:3px 3px;">m²/jorn.</th><th style="font-weight:normal;padding:3px 3px;">Asist.</th><th style="font-weight:normal;padding:3px 3px;">m²/día</th></tr></thead><tbody>'
      + P.trabs.map((t, k) => { const pa = String(t.nombre).trim().split(/\s+/), nom = pa[0] + (pa[1] ? ' ' + pa[1].charAt(0).toUpperCase() + '.' : ''); return '<tr style="text-align:right;' + (t.on ? '' : 'opacity:.45;') + '"><td style="text-align:left;padding:3px 3px;white-space:nowrap;"><label style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;"><input type="checkbox" data-proyw="' + k + '"' + (t.on ? ' checked' : '') + '>' + esc(nom) + (t.nuevo ? ' <span style="color:var(--sub);">(promedio)</span>' : '') + '</label></td><td style="padding:3px 3px;">' + (t.nuevo ? '–' : fm1(t.m)) + '</td><td style="padding:3px 3px;">' + (t.nuevo ? '–' : fm1(t.j)) + '</td><td style="padding:3px 3px;">' + fm1(t.mpj) + '</td><td style="padding:3px 3px;">' + Math.round(t.p * 100) + '%</td><td style="padding:3px 3px;"><b>' + fm1(t.dia) + '</b></td></tr>'; }).join('')
      + '</tbody></table></div>'
      + '<div style="display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:12.5px;flex-wrap:wrap;"><span>Agregar ceramistas (rinden el promedio, ' + fm1(P.mpjProm) + ' m² por jornada):</span><button type="button" class="btn small" data-proyx="-1" aria-label="Quitar un ceramista agregado">−</button><b style="min-width:22px;text-align:center;">' + PROY_EST.x + '</b><button type="button" class="btn small" data-proyx="1" aria-label="Agregar un ceramista">+</button></div>' : '')
    + '<div style="display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:12.5px;flex-wrap:wrap;"><label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="proySab"' + (PROY_EST.sab ? ' checked' : '') + '> Sábados (hasta la 1)</label>' + (PROY_EST.sab ? '<button type="button" class="btn small" data-proysn="-1" aria-label="Un ceramista menos los sábados">−</button><b style="min-width:22px;text-align:center;">' + PROY_EST.sn + '</b><button type="button" class="btn small" data-proysn="1" aria-label="Un ceramista más los sábados">+</button><span style="color:var(--sub);">cer.</span>' : '') + '</div>'
    + '<div style="display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:12.5px;flex-wrap:wrap;"><label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="proyTerr"' + (PROY_EST.terr.on ? ' checked' : '') + '> Descontar la terraza de los deptos 4</label>' + (PROY_EST.terr.on ? '<input type="number" inputmode="decimal" min="0" max="200" step="0.1" value="' + (PROY_EST.terr.m || '') + '" data-proyterr="1" aria-label="m² de terraza por depto 4" style="width:70px;font:inherit;padding:3px 6px;border:1px solid var(--border);background:transparent;color:inherit;border-radius:0;"><span style="color:var(--sub);">m² por depto' + (P.nPisos ? ' × ' + P.nPisos + ' pisos' + (P.descTerr ? ' = ' + fm(P.descTerr) + ' m²' : '') : '') + '</span>' : '') + '</div>'
    + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:10px;margin-bottom:6px;">' + tarj('Optimista', E.opt, 'var(--ok,#43a047)') + tarj('Probable', E.prob, 'var(--warn,#d99a00)', true) + tarj('Pesimista', E.pes, 'var(--bad,#c0392b)') + '</div>'
    + '<p style="margin:0 0 10px;font-size:12px;color:var(--sub);">La fecha probable queda ' + frase + '.</p>'
    + '<div id="proyLect" style="min-height:18px;font-size:12px;margin-bottom:4px;color:var(--sub);">Pasa el cursor por el gráfico para ver cada día.</div>'
    + '<div style="overflow-x:auto;overscroll-behavior-x:contain;">' + g.replace('style="width:100%;max-width:900px;', 'style="width:100%;min-width:640px;max-width:900px;') + '</div><div style="display:flex;gap:6px 18px;flex-wrap:wrap;margin:6px 0 0;">' + ley('var(--accent)', '', 'Real (acumulado)') + ley('var(--ok,#43a047)', '3 3', 'Optimista') + ley('var(--warn,#d99a00)', '6 3', 'Probable') + ley('var(--bad,#c0392b)', '3 3', 'Pesimista') + '</div><p style="margin:4px 0 0;font-size:11px;color:var(--sub);">El eje de m² parte en ' + f0(y0) + ' (no en 0) para ver mejor el tramo reciente.</p>' + nota;
}
function proyEnlazar(raiz){
  const svg = raiz.querySelector('#proySvg'), lect = raiz.querySelector('#proyLect'), cl = raiz.querySelector('#proyCl'), Q = window.__proy;
  if(!svg || !Q) return;
  const caja = svg.parentElement; if(caja) caja.scrollLeft = Math.max(0, Q.X(Q.P.hoy) / Q.W * caja.scrollWidth - caja.clientWidth * 0.4);   // en celular el gráfico se deja mirando el día de hoy, con la línea real a la izquierda
  const fm = n => (Math.round(n) ).toLocaleString('es-CL'), valor = (serie, d) => { let y = null, a = null; for(const q of serie){ if(q.d <= d){ y = q.y; a = q; } else { if(a && q.d > a.d){ const t = (proyFecha(d) - proyFecha(a.d)) / (proyFecha(q.d) - proyFecha(a.d)); y = a.y + (q.y - a.y) * t; } break; } } return y; };
  // @@proy-solo-dias-de-trabajo: el cursor salta solo entre días que se trabajan (sin sábado, domingo ni feriado; el sábado solo si está el check) y la proyección avanza por esos días
  const P0 = Q.P, fechasReal = new Set(P0.real.map(q => q.d));
  const peso = (d, w) => d <= P0.hoy ? 0 : proyPeso(d, w);
  const sirve = d => d <= P0.hoy ? fechasReal.has(d) : peso(d, 1) > 0;
  const acum = (d, w) => { let t = 0; for(let x = proySuma(P0.hoy, 1); x <= d; x = proySuma(x, 1)) t += peso(x, w); return t; };
  svg.addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect(), vx = (e.clientX - r.left) / r.width * Q.W;
    let k = Math.round((vx - Q.L) / (Q.W - Q.L - Q.R) * Q.dias); k = Math.max(0, Math.min(Q.dias, k));
    let d = proySuma(Q.x0, k); for(let o = 1; !sirve(d) && o < 8; o++){ const a = proySuma(Q.x0, Math.max(0, k - o)), b2 = proySuma(Q.x0, Math.min(Q.dias, k + o)); if(sirve(a)) d = a; else if(sirve(b2)) d = b2; }
    const px = Q.X(d), P = P0;
    cl.setAttribute('x1', px); cl.setAttribute('x2', px); cl.setAttribute('visibility', 'visible');
    const real = d <= P.hoy ? valor(P.real, d) : null;
    const proy = c => { const E = P.esc[c]; if(!E) return P.total; const ND = acum(E.fecha, E.wsab), nd = acum(d, E.wsab); return ND > 0 ? P.hecho + (P.total - P.hecho) * Math.min(1, nd / ND) : P.total; };
    lect.innerHTML = '<b>' + proyDiaFecha(d) + '</b> · ' + (real != null ? 'real: <b>' + fm(real) + ' m²</b>' : ['opt', 'prob', 'pes'].map(c => ({opt: 'optimista', prob: 'probable', pes: 'pesimista'}[c]) + ': <b>' + fm(proy(c)) + ' m²</b>').join(' · '));
  });
  svg.addEventListener('pointerleave', () => { cl.setAttribute('visibility', 'hidden'); lect.textContent = 'Pasa el cursor por el gráfico para ver cada día.'; });
}

// ===== pone la proyección en un contenedor y engancha sus controles; devuelve la función que la vuelve a dibujar =====
function proyMontar(raiz, fuente){
  const pintar = () => { const f = fuente(); PROY_EST.cer = f.cer || []; PROY_EST.nHoy = f.nHoy || 0; raiz.innerHTML = proyeccionTermino(f.datos || null); proyEnlazar(raiz); };
  raiz.onchange = e => { if(e.target.id === 'proySab'){ PROY_EST.sab = e.target.checked; pintar(); } else if(e.target.id === 'proyTerr'){ PROY_EST.terr.on = e.target.checked; pintar(); } else if(e.target.hasAttribute('data-proyterr')){ const v = Number(String(e.target.value).replace(',', '.')); PROY_EST.terr.m = isFinite(v) && v > 0 ? Math.min(200, v) : 0; pintar(); } else if(e.target.hasAttribute('data-proyw')){ const t = window.__proy.P.trabs[Number(e.target.getAttribute('data-proyw'))]; if(t) PROY_EST.off[t.nombre] = !e.target.checked; pintar(); } };
  raiz.onclick = e => { const sb = e.target.closest('[data-proysn]'); if(sb){ PROY_EST.sn = Math.max(1, Math.min(20, PROY_EST.sn + Number(sb.getAttribute('data-proysn')))); pintar(); return; } const xb = e.target.closest('[data-proyx]'); if(xb){ PROY_EST.x = Math.max(0, Math.min(20, PROY_EST.x + Number(xb.getAttribute('data-proyx')))); pintar(); } };
  PROY_EST.x = 0; PROY_EST.off = {}; PROY_EST.sab = false; PROY_EST.sn = 1; PROY_EST.terr = {on: false, m: 0};
  pintar(); return pintar;
}
