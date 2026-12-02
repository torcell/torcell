# Proyección 3 (prueba): fecha efectiva · 02-12-2026
Panel 0.73.257 · rendimiento.js v28

## Qué se pidió
En la proyección de cerámica (Rendimiento 2, la misma que usa Oficina Técnica), dos problemas reales:
1. Un depto que el viernes queda 80% y se termina el lunes: el 100% de los m² se carga al lunes, aunque la mayoría del trabajo fue el viernes.
2. Ismael suele marcar "Terminado"/"Partida" un día después (llega, marca en la mañana lo de ayer), lo que corre el ritmo real un día.

Pidió un cálculo por "porcentaje dentro de la semana" usando la hora real de cuando se marca (no inventar días que no se registraron).

## Cómo quedó
| Parte | Qué hace |
|---|---|
| `rdDiaYHora(ts)` (nueva, rendimiento.js) | Saca el día y la hora local de `terminadoTs` |
| `rdHabilAntes(d)` (nueva) | El día hábil anterior a uno dado (salta sábado y domingo) |
| `rdDiaEfectivo(c)` (nueva) | Si se marcó antes de las 12:00, cuenta como el día hábil anterior; si no, el mismo día; sin `ts` usa `c.dia` tal cual |
| `cerDatos()` (panel.html) | Ahora también manda `ts` (la hora real de `terminadoTs`), además de `dia` |
| `renderRendimiento2(raiz, datos, esc, opts)` | Nuevo 4° parámetro `opts.efectivo`; si viene en `true`, usa `rdDiaEfectivo(c)` en vez de `c.dia` para armar las semanas. Sin ese parámetro (como siguen llamándola Oficina Técnica y Admin) todo sigue exactamente igual que antes |
| Botón "Proyección 3" (panel.html, ventana Rendimiento) | Llama a la misma función de siempre, solo que con `{efectivo: true}`; se nota con un aviso arriba del cuadro |

Nada de esto toca pagos, liquidaciones ni el cierre de quincena: la fecha real guardada (`terminadoTs`) no se modifica, solo se usa una fecha "de prueba" aparte para este cálculo.

## Diagrama de flujo
```
terminadoTs (hora real de cuando se marcó)
        │
        ▼
  ¿hora < 12:00?
   │           │
  sí           no
   │           │
   ▼           ▼
día hábil     mismo
anterior       día
   │           │
   └─────┬─────┘
         ▼
  se agrupa por semana (lunes a viernes)
         │
         ▼
  mismo cálculo de ritmo y término estimado de siempre
```

## Pruebas hechas
| Prueba | Resultado |
|---|---|
| `rdDiaEfectivo` con distintas horas (en Node, sin navegador) | Lunes 9:00 → viernes anterior; lunes 14:00 → se queda lunes; miércoles 11:59 → martes anterior; sin `ts` → usa el día tal cual |
| Dos celdas de prueba: 10 m² el viernes 31/07 16:00 y 10 m² el lunes 03/08 09:00, en el panel real con datos simulados | "Rendimiento 2" (normal): 10 m² en la semana del viernes y 10 m² en la del lunes, separados. "Proyección 3": los 20 m² quedan juntos en la semana del viernes |
| Sintaxis de panel.html, oficina_tecnica.html, admin.html y rendimiento.js | Cero errores |
| Oficina Técnica y Admin siguen llamando `renderRendimiento2` sin el 4° parámetro | Siguen mostrando exactamente lo mismo que antes (no se tocó su comportamiento) |

## Pendiente
- Esto solo se puede probar hoy en el Panel de Cerámica y Frague (botón "Proyección 3" en la ventana de Rendimiento), porque ahí se tiene la hora real de cada partida. Para que Oficina Técnica también la vea hecha con fecha efectiva, habría que sumar la hora en la base de datos/Apps Script (hoy esa página solo recibe el día, no la hora).
- Si a Ismael le gusta cómo se ve, falta decidir si reemplaza al cálculo normal o se deja aparte.
