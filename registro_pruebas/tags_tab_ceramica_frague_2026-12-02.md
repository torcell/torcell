# Tag de ceramistas/fraguadores en las pestañas · 02-12-2026
Panel 0.73.256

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

## Ajuste 0.73.256: tags a la altura del nombre en PC
Pedido: "no pongas los tags a lo largo, debería estar a la altura de 'Cerámica', en PC al menos; en celular tú lo acomodas". Quedó así:
- **PC (≥1000px de ancho):** el tag izquierdo, el nombre ("Cerámica"/"Frague") y el % quedan los tres en la misma fila, como se pidió.
- **Tablet y celular:** se mantiene apilado (nombre arriba, tags abajo) porque no entran los tres en una sola línea sin cortar texto; en celular angosto (≤480px) el tag izquierdo se abrevia ("3 Cer · 2 act").
- Se logró con flexbox puro (`order` + `flex-wrap`), sin agregar ningún elemento nuevo al HTML.

## Pruebas hechas
| Prueba | Resultado |
|---|---|
| Copia de prueba sin login, con datos simulados (sesión y servidor falsos, un solo archivo autónomo) | Se ve igual que el panel real: la fila de pestañas, los tags, la tabla de departamentos. Cero errores de JS |
| Capturas PC, tablet y celular (claro y oscuro) | El texto completo cabe en PC y tablet; en celular angosto se abrevia a "N Cer · M act" sin cortarse a la mitad |
| Actualización en vivo | Se asignó un trabajador nuevo con partida abierta directamente en el estado (sin pasar por el servidor) y el tag pasó de "0 con partida" a "1 con partida" solo, sin recargar nada |
| Sintaxis de los 4 bloques `<script>` del archivo real | Cero errores |
| (0.73.256) Capturas PC/tablet/celular/celular oscuro con el nuevo layout | PC: todo en una fila a la altura de "Cerámica". Tablet/celular: apilado, sin cortes. Cero errores de JS |
| (0.73.256) Actualización en vivo con la estructura sin wrapper | Se asignó partida directo en `state` y el tag pasó de "0 con partida" a "1 con partida" solo |
| (0.73.256) Copia de prueba realmente autónoma (abre con doble clic, sin servidor) | Antes dependía de 3 archivos vecinos (`carga.js`, `comun.js`, `rendimiento.js`); ahora van incluidos dentro del mismo HTML, probado abriendo el archivo directo con `file://` |

## Pendiente
- No se cambió el PIN de Ismael S. (se deja para el final, como se pidió).
