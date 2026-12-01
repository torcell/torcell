# Horario de conexión · 01-12-2026
Panel 0.73.254 · Admin 1.0.61 · Apps Script versión 153 (constante interna 151)

## Qué se pidió
Bloquear el ingreso al panel fuera de 08:00-18:00, lunes a viernes (hora de Chile), salvo Dev/Admin (Ismael S. e Ignacio S.), con dos tipos de permiso especial que el Admin puede dar (por fecha o permanente), y que a quien ya esté conectado lo saque al index apenas se cierra el horario.

## Cómo quedó
| Parte | Qué hace |
|---|---|
| Apps Script | `leerSesion_` ahora pasa por `puedeConectarseAhora_` (horario o excepción); se separó en `datosSesionCruda_` + `leerSesion_` para que las ~40 acciones existentes queden protegidas sin tocarlas una por una |
| Login (`manejarLogin_`) | Si está fuera de horario y sin excepción, responde `fuera_horario` con mensaje claro, antes de crear sesión |
| Acción nueva `revisarHorario` | La usa el cliente para preguntar si sigue pudiendo seguir conectado; devuelve cuándo es el próximo cambio de horario |
| Expulsión del conectado | El login guarda `proximoCambioHorario`; `carga.js` agenda un solo aviso (sin encuestar) para ese momento exacto y, si corresponde, saca a index.html con mensaje |
| Admin → Seguridad | Tarjeta nueva "Horario de conexión", mismo patrón visual que "Bloquear": por usuario, botón Dar permiso/Quitar permiso, con selector Por fecha o Permanente |
| Excepciones | Se guardan igual que los bloqueos: una sola propiedad en Script Properties (`horarioExc`), no una hoja nueva |

## Pruebas hechas
| Prueba | Resultado |
|---|---|
| `ping` en producción | OK, responde igual que antes |
| `revisarHorario` con token falso | `{ok:false, error:'sin_sesion'}`, como corresponde |
| Cálculo de día/hora/próximo cambio | Verificado con una implementación paralela e independiente (Intl.DateTimeFormat, misma zona horaria), contra la hora real: coincide exacto |
| Carga de las 12 páginas sin sesión | Cero errores de JavaScript (Playwright, con los mismos encabezados de vercel.json) |
| Copia de prueba sin login de admin.html (tarjeta nueva) | Se ve la tarjeta, con la fila de ejemplo con permiso permanente y las demás sin permiso; se probó dar permiso por fecha, dar permiso permanente y quitar permiso: los tres cambian el estado correctamente y sin errores |
| PIN real | No se usó ninguno; no se provocó ningún bloqueo de cuenta real |

| Expulsión del conectado (simulada) | Con una sesión de prueba (ninguna cuenta real) y la hora agendada 1,2 s en el futuro: al llegar la hora, pide `revisarHorario`, muestra la pantalla de error con el mensaje exacto y el botón "Entendido" (igual que cualquier otra sesión vencida), y al apretarlo manda a index.html. Cero errores de JS |
| Bloqueo en producción (en vivo, 01-12-2026 ~19:50, fuera de horario) | Ismael lo probó directamente en torcell.vercel.app: salió la pantalla de "fuera de horario" con el botón "Entendido", y al apretarlo funcionó correctamente |

## Pendiente
- No se cambió el PIN de Ismael S. (se deja para el final, como se pidió).
