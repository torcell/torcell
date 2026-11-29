/* ===== funciones comunes (panel, Oficina, Calidad, Administrador, Pre-Entrega): una sola copia · v3 ===== */
// @@comun
function moneyReal(n){ if(n===null||n===undefined) return '—'; const r = Math.round(n); return (r < 0 ? '-' : '') + '$' + Math.abs(r).toLocaleString('es-CL'); }
// tipo de pago: con AFP = fin de mes y finiquito
const liqTipoEtiqueta = t => t === 'finiquito' ? 'Finiquito' : t === 'finmes' ? 'Fin de mes' : 'Quincena';
// fecha 2026-11-20 -> 20/11/2026 (siempre con cero)
const fechaCL = s => String(s || '').split('-').reverse().join('/');

// ===== @@nuevo-etiqueta: la etiqueta "Nuevo" se saca sola. data-desde="AAAA-MM-DD" dura 7 días; data-hasta="AAAA-MM-DD" dura hasta ese día =====
window.limpiarNuevos = function(raiz){
  (raiz || document).querySelectorAll('.tnuevo[data-desde], .tnuevo[data-hasta]').forEach(e => {
    let fin = 0;
    if(e.dataset.desde){ const f = String(e.dataset.desde).split('-').map(Number); fin = f[0] ? new Date(f[0], (f[1] || 1) - 1, (f[2] || 1) + 7).getTime() : 0; }
    else fin = new Date(e.dataset.hasta + 'T23:59:59').getTime() + 1;
    if(!fin || Date.now() >= fin) e.remove();
  });
};
// ===== @@pedidos-fecha: fecha y hora de un momento guardado (ts), siempre con cero y en hora de Chile: 29/11/2026 14:05 =====
window.fechaHoraCL = function(ts){
  if(!ts) return '';
  const o = {}; new Intl.DateTimeFormat('es-CL', {timeZone: 'America/Santiago', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).formatToParts(new Date(ts)).forEach(p => { o[p.type] = p.value; });
  return o.day + '/' + o.month + '/' + o.year + ' ' + o.hour + ':' + o.minute;
};
