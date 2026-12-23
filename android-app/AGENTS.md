# App Android SmartFit

Aplica las reglas generales de [`../AGENTS.md`](../AGENTS.md) a los recursos web y nativos de esta app. Mantén sincronizados los recursos que se empaquetan en `app/src/main/assets/www` con las vistas web que sirven como fuente.

## Reglas canónicas de la app móvil

- Consulta [`../Android.App.Agents.md`](../Android.App.Agents.md) para el alcance, coordinación con el chat de Mantención, conservación de la fuente Flutter, respaldos, compilación y verificación. Ese documento es canónico; no copies sus reglas aquí.
- Para kilometraje y solicitudes de repuestos, aplica además la sección homónima de [`../AGENTS.md`](../AGENTS.md) y su detalle Android en [`../Android.App.Agents.md`](../Android.App.Agents.md). No mantengas una matriz de permisos distinta en los recursos empaquetados.

## Exportación y guardado

- Los informes PDF de la app siguen las mismas reglas de `../AGENTS.md`: comprime solo las copias incrustadas, respeta orientación/proporción, elimina metadatos de cámara/ubicación y conserva originales. Comprueba el informe con el mismo flujo y un dispositivo Android cuando sea posible.
- Después de confirmar el guardado remoto, muestra «Vista guardada exitosamente.» mediante diálogo propio, sin el encabezado de origen del navegador. Los guardados locales que esperan reconexión deben seguir avisándose como pendientes.
- No cambies la interfaz fuera de los avisos de éxito pedidos y el tratamiento de fotografías dentro del PDF.

## Copia de referencia de Catálogo

- `AGENTS catálogo.md` en esta carpeta debe ser una copia exacta de `../catalogo/AGENTS.md`.
- Si cambia `../catalogo/AGENTS.md`, actualiza esta copia y también `../AGENTS catálogo.md` en el mismo cambio. Comprueba los tres archivos por SHA-256.
- No conviertas automáticamente las reglas de la copia en reglas de Android. Incorpora una regla a este `AGENTS.md` solo cuando el usuario lo indique.

