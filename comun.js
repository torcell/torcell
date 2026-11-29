/* ===== funciones comunes (panel y Oficina Técnica): una sola copia ===== */
// @@comun
function moneyReal(n){ if(n===null||n===undefined) return '—'; const r = Math.round(n); return (r < 0 ? '-' : '') + '$' + Math.abs(r).toLocaleString('es-CL'); }
// tipo de pago: con AFP = fin de mes y finiquito
const liqTipoEtiqueta = t => t === 'finiquito' ? 'Finiquito' : t === 'finmes' ? 'Fin de mes' : 'Quincena';
// fecha 2026-11-20 -> 20/11/2026 (siempre con cero)
const fechaCL = s => String(s || '').split('-').reverse().join('/');
