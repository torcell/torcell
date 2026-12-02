# Tag de ceramistas/fraguadores en las pestañas · 02-12-2026
Panel 0.73.255

## Qué se pidió
En las pestañas Cerámica y Frague (arriba de la tabla de departamentos), agregar a la izquierda cuántos ceramistas/fraguadores hay y cuántos de esos tienen partida abierta ahora mismo (ej: "7 Ceramistas · 3 con partida"), y a la derecha el % de avance. Pasillos queda igual, sin esos datos.

## Cómo quedó
| Parte | Qué hace |
|---|---|
| `statsDeCategoria(cat)` | Ahora también junta en `r.trabProceso` quién tiene una celda con partida abierta (partida sí, terminado no), reutilizando el mismo recorrido que ya hacía para las estadísticas |
| `activosDelArea(cat)` | Se reutiliza tal cual (ya existía) para el total de ceramistas/fraguadores activos de cada especialidad |
| `datosTagTab(cat)` (nueva) | Junta ambas cosas: total, cuántos con partida, y el % de avance (entregado+pagado / total celdas) |
| `pintarTagsTab()` (nueva) | Escribe el texto en los dos tags de cada pestaña. En Cerámica/Frague muestra el texto largo en PC/tablet y uno abreviado en celular angosto (≤480px), igual que se abrevian los nombres cuando no caben |
| `markCellDirty(id)` | Ahora también pide repintar los tags (juntando varios cambios seguidos en un solo repintado con requestAnimationFrame, para no generar lag) |
| `poblarResto()` | Arma las pestañas con los dos tags vacíos y los llena al tiro, para que no haya parpadeo |

## Pruebas hechas
| Prueba | Resultado |
|---|---|
| Copia de prueba sin login, con datos simulados (sesión y servidor falsos, un solo archivo autónomo) | Se ve igual que el panel real: la fila de pestañas, los tags, la tabla de departamentos. Cero errores de JS |
| Capturas PC, tablet y celular (claro y oscuro) | El texto completo cabe en PC y tablet; en celular angosto se abrevia a "N Cer · M act" sin cortarse a la mitad |
| Actualización en vivo | Se asignó un trabajador nuevo con partida abierta directamente en el estado (sin pasar por el servidor) y el tag pasó de "0 con partida" a "1 con partida" solo, sin recargar nada |
| Sintaxis de los 4 bloques `<script>` del archivo real | Cero errores |

## Pendiente
- No se cambió el PIN de Ismael S. (se deja para el final, como se pidió).
