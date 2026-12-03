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
