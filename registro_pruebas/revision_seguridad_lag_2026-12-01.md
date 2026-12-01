# Revisión de seguridad y lag · 01-12-2026
Panel 0.73.252 · Avance de obra 1.0.28 · Apps Script v151 (implementación 152)

## Seguridad
| Revisado | Resultado |
|---|---|
| Cabeceras (vercel.json): CSP, X-Frame, nosniff, referrer, permisos | OK. Solo queda 'unsafe-inline' en scripts, porque las páginas llevan el código dentro |
| eval, new Function, document.write | Ninguno en el código del proyecto |
| Enlaces target=_blank sin noopener | Ninguno |
| postMessage del panel | Valida el origen (e.source) y solo acepta acciones de una lista |
| Textos del usuario mostrados como HTML | 2 sin proteger en el panel (observaciones de la liquidación). Corregido con esc() |
| Apps Script: entrada | Tamaño máximo, JSON validado, < y > neutralizados, claves peligrosas (__proto__) descartadas |
| Apps Script: sesión | Token con formato fijo, rol y sección revisados en cada acción |
| Apps Script: login | Intentos contados antes de revisar el PIN y con candado; bloqueo y alerta |
| Apps Script: acciones sin sesión | Solo login, alertaAcceso y avisoSitio, con tope por hora |
| PIN escrito en el código | Había una función (miPinNuevo) con un PIN. Borrada y publicada la v152 |
| Cierre de quincena | Protegido (ver cierre_2026-11-30.md) |

## Lag
| Página | Nodos | Carga | Tareas largas (>50 ms) |
|---|---|---|---|
| panel | 713 | 603 ms | 76 ms |
| calidad | 539 | 126 ms | ninguna |
| avance_obra (antes) | 4384 | 364 ms | 247 ms |
| avance_obra (ahora) | 4384 | 478 ms* | 120 ms |
| oficina_tecnica, administrador_obra, proyeccion_logica, bodega | 84 a 405 | 54 a 117 ms | ninguna |
*La carga total varía entre corridas; lo que importa es la tarea larga, que bajó a la mitad.
Causa del lag en avance_obra: regsDe() recorría todo el registro en cada llamada, dentro de cálculos por fecha. Ahora usa un índice armado una vez.
Temporizadores del panel: todos de 30 s o más y los de pantalla se saltan si la pestaña está oculta.

## Pendiente
- Cambiar el PIN de Ismael S. (estuvo escrito en el código; el repositorio del script no es público, pero conviene).
- Medir con sesión real y datos reales (estas medidas fueron con datos de la página sin sesión).
