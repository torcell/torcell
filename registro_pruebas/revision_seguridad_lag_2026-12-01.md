# Revisión de seguridad y lag · 01-12-2026
Panel 0.73.253 · Avance de obra 1.0.29 · Apps Script v151 (implementación 152)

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

## Ataque autorizado (pentest propio, 01-12-2026)
Con autorización explícita de Ismael, se intentó entrar y sacar/dañar información del panel, la API (Apps Script) y la base de datos (Sheets/Supabase), desde el navegador apuntando a la página y la API reales en producción, siguiendo OWASP API Security Top 10 y las buenas prácticas de Supabase.

| Prueba | Resultado |
|---|---|
| Inyección en el cuerpo (operadores de MongoDB/SQL, `__proto__`, `constructor.prototype`, HTML/script en campos de texto) | Rechazado o neutralizado por `neutralizarHtml_`; ninguna ejecución, ninguna fuga |
| Cuerpo gigante (> 2.5 MB) | Rechazado antes de intentar leerlo como JSON |
| Acciones sin sesión / con token falso o vencido | Respuesta uniforme de "sin sesión", sin distinguir el motivo |
| Acciones de otra sección/rol sin permiso | Rechazadas (revisión de rol y sección en cada acción) |
| Ráfaga de peticiones (simulando fuerza bruta) | El límite de 90/min cortó la ráfaga y bloqueó la cuenta de prueba, con alerta |
| Login con PIN incorrecto (2 intentos, con un dispositivo de prueba, sin usar el PIN real) | Contado correctamente; no se llegó al bloqueo real para no afectar una cuenta real |
| Saltar el registro de acceso enviando la acción de login por otra vía | No fue posible: el registro ocurre en el mismo flujo del servidor, no hay una puerta que lo evite |
| Supabase (launcher): leer datos de otra obra/subcontrato sin permiso | Bloqueado por las políticas RLS (revisadas las 8 migraciones, sin huecos de permisos) |
| Claves expuestas en el código del launcher | Ninguna; solo la llave pública (anon), protegida por RLS |

Conclusión: no se logró entrar sin sesión, sacar información de otra cuenta/obra, ni dañar datos. Los dos problemas reales que sí aparecieron (el PIN escrito en una función de prueba, y los 3 textos sin esc() en `notaHtml()`) ya están corregidos.

## Revisión HTML/cliente (XSS) — resultado final
- `panel.html`: liquidación (`seguirLiq`, ya corregido antes) y `notaHtml()` (3 usos de `st.nota` sin esc(), corregido ahora: botón, title y texto).
- `avance_obra.html`: revisados los 6 puntos marcados por el barrido; `o.titulo`/`o.detalle` ya estaban protegidos. `d.nombre`, `pa.nombre`, `a.nombre`, `t.nombre`, `tip.nombre` son nombres fijos de la configuración del edificio (no texto libre de usuario), pero se protegieron igual con esc() por si alguna vez se editan.
- Barrido del mismo tipo (nota/obs/detalle/comentario/motivo/mensaje sin esc()) en el resto de páginas (calidad, bodega, oficina_tecnica, administrador_obra, index, jefe_terreno, revision_pre_entrega, generador_qr, molde, generador_documentos): sin hallazgos.

## Cabeceras y almacenamiento
- Se agregó `Strict-Transport-Security` (HSTS) a vercel.json, que faltaba.
- El token de sesión (`hubSesion`) vive en `sessionStorage`/`localStorage`, no hay otra forma práctica de mantener sesión con un backend fuera del dominio (Apps Script). El riesgo real de esto es que, si alguna vez quedara un XSS sin corregir, se podría robar el token; por eso la limpieza de XSS de arriba es la defensa principal. No se encontró ningún XSS sin corregir.

## Pendiente
- Cambiar el PIN de Ismael S. (estuvo escrito en el código; el repositorio del script no es público, pero conviene). **A propósito, dejado para el final, según lo pedido.**
- Medir con sesión real y datos reales (estas medidas fueron con datos de la página sin sesión).
