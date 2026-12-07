# Web en vivo (paso 2) · 02-12-2026
Panel 0.74.0 · script de google versión 155 (obras.gs v0.2.0) · base 0014 · programa v0.12.0

## Qué se pidió
Que el panel web vea al tiro los avances que marcan otras cuentas y el programa, sin cambiar cómo entra la gente (se mantiene el PIN).

## Cómo quedó
| Parte | Qué hace |
|---|---|
| Script (`paseWeb`, `obrasPaseWeb_`) | Revisa la sesión del PIN y deja en la base la huella de un pase de 2 h |
| Base (`avances_web`) | Con el pase devuelve los avances igual que `filaAItem_`, por ID de la hoja |
| Base (aviso `cambio`) | Cada cambio manda un aviso sin datos al canal `web:<obra>` |
| panel.html (`enVivoWeb`, `@@web-en-vivo`) | Junta avisos (300 ms), pide los avances y redibuja solo las celdas que cambiaron, con brillo. No toca lo sin guardar, la fila del aparato ni lo recién enviado (20 s). El pase se renueva cada 1 h y se suelta al cerrar sesión |
| panel.html (`brillarCelda`) | Una sola función de brillo (antes estaba repetida en 2 lugares) |
| Cápsula de arriba | "En vivo" (con Nuevo hasta el 09-12-2026) cuando el canal está conectado; si no, "En línea" como antes |
| vercel.json | connect-src deja conectar a la base del programa (https y wss) |

## Pruebas
- Hoja contra base, fila por fila: 920 de 920 iguales (marcas, horas exactas, m², trabajador, nota).
- Copia sin login con datos reales: llegan los cambios de "otra cuenta", la página no se mueve (PC, tablet, celular), 0 errores.
- Lo sin guardar no se pisa; otra celda sí se actualiza.
- panel.html real servido con los encabezados de vercel.json: conecta, "En vivo", el cambio llega en menos de 1,5 s. Con el vercel.json viejo no se rompe: queda en "En línea".

## Diagrama de flujo
```
PIN ─▶ script revisa sesión ─▶ pase 2 h en la base
                                     │
panel ◀── avances_web(pase) ◀────────┘
  ▲
  └── aviso "cambio" ◀── la base (web, programa o espejo de la hoja)
```

## 0.74.1 · arreglo: dos ventanas con la misma cuenta (`@@vivo-cola`)
Ismael probó con dos sesiones "Ismael S." y la otra no se actualizó.
- Causa: la fila de guardado vive en el navegador y se filtra por nombre de cuenta, así que dos ventanas con la misma cuenta la comparten. El aviso de la base llega antes de que el script le conteste a la ventana que guardó; la otra ventana ve ese cambio en la fila, lo trata como propio sin enviar y lo salta. Como no llega otro aviso, queda atrasada.
- Arreglo (el más chico): si algo se saltó solo por estar en la fila, se vuelve a leer a los 2 s (hasta 15 veces). Lo sin guardar y lo recién enviado se siguen protegiendo igual.
- Prueba: dos ventanas en el mismo navegador. Con 0.74.0 la otra ventana no ve el cambio; con 0.74.1 sí. Las demás pruebas siguen bien (PC, tablet, celular, sin guardar, encabezados de vercel.json).

## 0.74.2 · paso de la ventana del dpto en neon (`@@neon-paso`, 03-12-2026)
Igual que en el programa (v0.12.2): vidrio oscuro, letra y borde con brillo del color del paso, y una luz que da la vuelta al borde cada 2,6 s (CSS: `@property --neon-giro` + `conic-gradient` con máscara de borde). Sin movimiento si el aparato pide menos animación.
- Probado con datos reales en PC, tablet y celular: los 4 pasos se ven bien, la luz gira, la ventana no cambia de tamaño, 0 errores.

## 0.74.11 · medición de lag y un arreglo chico (`@@lag-scroll`, 06-12-2026)
Medido con el panel real (encabezados de vercel.json) y los datos reales, en PC y en celular lento (procesador 4x más lento y 3G):
| | PC | Celular lento |
|---|---|---|
| Abrir hasta poder usarlo | 718 ms | 1.850 ms |
| Cambio en vivo (aviso → celda pintada) | 422 ms | 450 ms |
| Tirones al bajar (>50 ms) | 3 (peor 128 ms) | 14 (peor 437 ms) |
- Pesos: panel.html 807 KB, cada lectura de avances 201 KB (13 KB comprimidos).
- Base de datos: `avances_web` 39 ms de promedio (peor 270), `copiar_hoja` 79 ms (peor 968), `pase_web` 33 ms. La búsqueda de cada fila usa índice (Nested Loop, costo 18). La base no es el problema.
- Dónde está el lag: al bajar se van agregando pisos y ahí se miden y emparejan alturas y nombres (`equalizeRowNameHeights`, `ajustarNombres`). Es trabajo del navegador (layout), no de la base.
- Arreglo chico: `igualarAltoCeldasTrabajador` ahora corta al tiro si no es sesión de trabajador; antes recorría y tocaba todas las celdas de la página en cada tanda de pisos aunque no hubiera nada que igualar.
- Pendiente (cambio grande, hay que consultarlo): emparejar las alturas con CSS (grid/subgrid) en vez de medir con JS. Sacaría casi todo el trabajo de layout al bajar, pero toca el diseño de todas las celdas.
