# Android App SmartFit Mantenimiento

Este es el documento canónico de trabajo para la app móvil de Mantención SmartFit. Aplícalo junto con las reglas generales de [`AGENTS.md`](AGENTS.md) y las reglas de rendimiento en [`.cursor/rules/rendimiento.mdc`](.cursor/rules/rendimiento.mdc). Este alcance incluye Android; trabaja en iOS solo cuando el usuario lo solicite expresamente.

## Coordinación con el chat de Mantención

- Mantén este archivo en la raíz del proyecto Mantención para que sirva como referencia compartida entre el trabajo de Mantención y el de App Android.
- Cuando el usuario identifique un cambio de Mantención como necesario para la app, determina si corresponde a una pantalla web remota, recursos web incluidos dentro del paquete, código nativo Android o una combinación. Lleva el cambio a cada superficie móvil pertinente sin alterar los flujos no solicitados.
- Los cambios de páginas remotas llegan a la app después de publicarse y recargar la vista. Los cambios nativos o de recursos empaquetados requieren una nueva APK. Declara por separado qué se actualizó y qué falta.
- Este documento es la fuente canónica de las reglas móviles. Los `AGENTS.md` de carpetas Android deben enlazarlo, no duplicar su contenido. Si la app se mueve a otro repositorio, conserva el archivo y actualiza este enlace y los enlaces de Mantención en el mismo cambio.
- No modifiques Catálogo ni sus paquetes, recursos o flujos desde este proyecto sin autorización explícita. Mantén la separación indicada en `AGENTS.md`.

## Fuente Flutter y respaldos

- Conserva el proyecto Flutter completo y reproducible: `pubspec.yaml`, `pubspec.lock`, `lib/`, `android/`, recursos, pruebas y configuración de compilación. Conserva `ios/` cuando exista o cuando el usuario pida trabajo para Apple.
- Antes de compilar o modificar el paquete móvil, comprueba que existe la fuente Flutter. Una APK o los directorios generados de `build/` no sustituyen el código fuente y no bastan para reproducir una compilación.
- Antes de cambiar el código o compilar una versión, crea un respaldo fechado del código fuente y del artefacto móvil anterior que corresponda. Verifica SHA-256, anota versión/número de compilación y conserva los respaldos previos.
- Incrementa la versión y el número de compilación de forma monotónica. No sobrescribas una entrega anterior con otro contenido. Mantén compatibilidad de identificador de aplicación y firma con las instalaciones existentes; no uses credenciales de firma de producción sin autorización y configuración segura ya disponible.
- La autorización para compilar no significa publicar, distribuir o reemplazar una APK instalada. Publica o distribuye solo cuando el usuario lo solicite expresamente.

## Flujo y comportamiento

- Conserva la autenticación, permisos, datos y autorizaciones por rol existentes. No amplíes permisos porque un rol parecido tenga una acción equivalente.
- Conserva borradores, sesión y contexto de la vista ante interrupciones, vuelta de cámara, pérdida de red y actualización, siempre que el flujo actual permita esa recuperación.
- Los avisos de guardado remoto solo pueden confirmar éxito después de una respuesta remota satisfactoria. Distingue claramente los registros guardados en el dispositivo o pendientes de sincronizar.
- Revisa compatibilidad con Android soportado, navegación Atrás, cámara, selector de archivos, fotos, PDF, enlaces web remotos y accesibilidad móvil. No afirmes que un flujo se validó en teléfono físico si solo se probó en emulador.

## Kilometraje y solicitud de repuestos de Mantención

- Aplica también la regla canónica de [`AGENTS.md`](AGENTS.md), sección «Kilometraje y solicitudes de repuestos (Mantención)»: el Técnico registra y queda como responsable; solo Administración y el Supervisor asignado a la sede modifican o eliminan; el último modificador se conserva separado del responsable.
- Para cambios empaquetados, sincroniza `app/src/main/assets/www` con la fuente web de Mantención y comprueba que incluya las rutas `PATCH` para edición, confirmación del borrado remoto y persistencia del modificador. No copies una versión antigua de `cpsedes.html` o `supabase-data.js` sobre la fuente actual.
- La prueba real autorizada usa únicamente registros artificiales en `SEDE PRUEBA` del Supabase compartido. Confirma creación por Técnico, edición y eliminación por Supervisor asignado, y ausencia remota tras refrescar. Esta sede no es un entorno aislado; no amplíes la prueba a otros datos.
- Conserva la ruta vigente de solicitud de repuestos de Mantención y su contexto; no incorpores catálogo, sus datos, vistas, reglas ni publicación. Comprueba el portal y el retorno a la ficha sin asumir que ese flujo requiere cambios nativos o una APK si no se empaqueta localmente.

## Rendimiento, comprobaciones y monitoreo

- En cada cambio, prioriza la velocidad sin alterar el resultado ni los pasos del usuario. Revisa renders, carga diferida, tamaño de paquete, solicitudes/caché, consultas lentas y N+1, imágenes, fuentes y scripts según la superficie afectada.
- Compara el mismo flujo antes y después con viewport/dispositivo y condiciones de red equivalentes cuando sea posible. Registra medidas observadas y simuladas por separado; no prometas mejoras no medidas.
- Usa Chrome DevTools para red y renderizado, Playwright para recorridos web y Sentry para eventos/performance si los conectores están disponibles. Etiqueta pruebas automatizadas y evita enviar contenido personal. Verifica la llegada del evento y el entorno antes de afirmar que el monitoreo funciona.
- Comprueba compilación, análisis estático y pruebas pertinentes de Flutter. Revisa instalación/actualización del APK y los recorridos de cámara/PDF cuando el entorno lo permita. Si falta fuente, dispositivo, cuenta de prueba o conector, informa el límite y no declares el flujo validado.
- Aplica la matriz de permisos vigente para Administrador, Supervisor, Técnico, Líder, Coordinador y Bodega donde exista cada perfil. Usa cuentas de prueba; nunca expongas credenciales ni datos sensibles en capturas o registros.

## Verificación y entrega

- Antes de entregar, inspecciona el diff y ejecuta `git diff --check`; identifica con precisión los archivos del respaldo, el código y la APK incluidos.
- Informa por separado: cambios web remotos, cambios empaquetados, compilación, firma/versionado, pruebas de emulador, pruebas físicas y publicación. No llames “actualizada” a una APK que no se haya generado y verificado.
- Los cambios de reglas no autorizan por sí solos a publicar. Sigue la instrucción expresa del usuario y las comprobaciones de publicación de `AGENTS.md`.

