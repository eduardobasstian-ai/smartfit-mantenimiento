# SmartFit Mantenimiento

Aplica la [regla de rendimiento del proyecto](.cursor/rules/rendimiento.mdc) en cada modificación de la app Android y de todas las vistas del sitio web.

## Separación de alcance entre Mantención y Catálogo

- Este proyecto y este chat abarcan únicamente Mantención: web, Android de Mantención e instalador de escritorio de Mantención.
- Catálogo es un producto separado y se trabaja en su proyecto y chat propios. No edites sus archivos, recursos, reglas, instaladores ni flujos de publicación desde este proyecto sin autorización explícita del usuario.
- Trata `catalogo/**`, `catalogo-desktop/**` y los flujos dedicados a Catálogo como fuera de alcance. Si un flujo compartido también los empaqueta o publica, no lo ejecutes ni lo modifiques para publicar Mantención hasta que el usuario autorice ese alcance o solicite separar los flujos.
- Algunas funciones pueden compartir Supabase, autenticación, usuarios o datos de inventario. Puedes analizar sus contratos desde Mantención, pero limita los cambios a los clientes y archivos de Mantención. Si una solución requiere cambiar código o publicación de Catálogo, detente, explica la dependencia y solicita autorización antes de tocarlo.
- Antes de publicar, identifica por separado el destino y los archivos de Mantención incluidos. No describas una publicación de Mantención como completa si el destino web compartido, la app Android o el instalador Windows siguen pendientes.

## Rendimiento y monitoreo de Mantención

- Esta regla aplica a las interfaces de Mantención de este proyecto: web, Infraestructura, Inspección, Inventario, escritorio y Android. Catálogo mantiene sus propias reglas en su proyecto.
- Antes y después de cambios de rendimiento, revisa renders innecesarios, carga diferida, peso del bundle, solicitudes y caché, consultas lentas o N+1, imágenes, fuentes y scripts. Mide con el mismo flujo y dispositivo cuando sea posible; no prometas una mejora porcentual sin medición.
- Usa Chrome DevTools para red y renderizado, Playwright para repetir recorridos, y Sentry para contrastar errores y rendimiento de producción cuando esos conectores estén disponibles. No afirmes que un MCP está conectado si no aparece habilitado en el entorno.
- Mantén Sentry configurado en las superficies web y Android con datos personales mínimos, separación de desarrollo y producción, y filtrado de eventos de pruebas automatizadas. Verifica la llegada de eventos antes de afirmar que producción está monitoreada.
- Si falta un conector MCP, informa cuál falta y solicita habilitarlo en el proyecto; mientras tanto, usa solo las herramientas disponibles y declara sus límites.
- Esta política de proyecto no autoriza por sí sola cambios o publicaciones. Respeta el alcance indicado por el usuario para cada tarea.

## Seguridad del inicio de sesión

- Esta regla aplica a los inicios de sesión de Mantención web, escritorio y Android. Centraliza la decisión en el servicio de autenticación; no implementes contadores independientes en cada cliente.
- Tras cinco intentos consecutivos fallidos, bloquea la cuenta hasta que un administrador establezca una contraseña temporal nueva. El cambio de contraseña debe retirar el bloqueo y exigir que el usuario cambie esa clave al volver a entrar.
- Muestra de inmediato los intentos restantes y el estado de bloqueo, sin revelar si una cuenta existe cuando el usuario ingresado no corresponde a una cuenta activa.
- Persiste y actualiza los intentos atómicamente en el servidor; nunca confíes en almacenamiento local o contadores del navegador. No registres contraseñas ni datos de acceso sensibles.
- Verifica los cinco rechazos, el rechazo posterior, el restablecimiento por administrador y el acceso con la nueva clave en cada plataforma antes de publicar.

## Informes PDF y mensajes de guardado

- Esta regla aplica a los informes generados desde Mantención web, Infraestructura, Inspección, escritorio y Android.
- En PDF Full conserva el contenido y las fotografías del informe, pero optimiza cada copia incrustada al exportar: respeta orientación y proporción, limita el lado mayor a 1280 px, elimina metadatos de cámara/ubicación y apunta a un máximo aproximado de 180 KiB por foto. Conserva intactos los originales almacenados en Supabase o en el equipo.
- Los PDF Lite siguen su propósito acordado y no deben incluir fotografías si la vista ya las omite. No vuelvas a incrustar originales de cámara ni cadenas base64 sin reducir.
- Mide el tamaño final antes/después en informes equivalentes. Un informe corto con unas pocas fotos debe acercarse a 1 MB o menos cuando la legibilidad lo permita; el peso total depende de la cantidad de fotos y no se debe prometer un límite fijo para informes extensos.
- Solo después de confirmar el guardado remoto muestra un mensaje breve, específico para la acción y sin encabezado de origen del navegador (por ejemplo, «Vista guardada exitosamente.», «Inspección guardada exitosamente.» o «Ticket registrado exitosamente.»). Si el guardado quedó local o pendiente de sincronizar, informa ese estado con claridad; nunca lo presentes como confirmado por Supabase.
- No cambies la composición visual de los informes ni otras pantallas al aplicar esta regla. Los cambios de presentación se limitan al aviso de éxito solicitado.

## Copia de referencia de Catálogo

- Las copias `AGENTS catálogo.md` y `android-app/AGENTS catálogo.md` son referencias de Catálogo, no reglas operativas de Mantención.
- No abras, sincronices ni modifiques esas copias durante una tarea de Mantención. La fuente canónica y sus actualizaciones se gestionan en el proyecto y chat de Catálogo.
- Si el usuario solicita expresamente sincronizar una copia de referencia desde este proyecto, limita ese trabajo a la copia autorizada, compara SHA-256 y no cambies código, recursos ni publicación de Catálogo.

## Telemetría y diagnóstico de consumo

- Analiza por separado **log ingestion** (eventos que llegan) y **log query** (eventos que se leen o consultan). Un aumento de consultas no demuestra que haya aumentado la ingesta.
- Al comparar métricas, registra proyecto, entorno, periodo, zona horaria, filtros, cuota y hora de actualización. Compara periodos equivalentes e identifica la fuente del pico antes de atribuir causas.
- Usa los paneles o API del proveedor para confirmar valores. No infieras bytes, egreso o número de usuarios cuando el origen no los informe.
- En Sentry, conserva datos personales mínimos, separa desarrollo y producción, filtra pruebas automatizadas y comprueba que el evento llegó al proyecto/entorno esperado antes de afirmar que la superficie está monitoreada.

## Comprobaciones funcionales y permisos por rol

- Antes de publicar, comprueba los flujos y los permisos de Administrador, Supervisor, Técnico, Líder, Coordinador y Bodega en cada plataforma donde ese rol exista. Usa la matriz de permisos vigente del proyecto; no infieras ni amplíes permisos por semejanza con otro rol.
- Para cada rol comprueba inicio de sesión, vistas autorizadas, datos dentro de su alcance y rechazo de operaciones o datos fuera de alcance. Verifica la autorización en Supabase/RLS o en el servicio del servidor; ocultar un botón no cuenta como control de acceso.
- Usa cuentas de prueba en el entorno de prueba. Crea cuentas solo con instrucción expresa del usuario y en el entorno de prueba; nunca uses credenciales de producción ni incluyas claves o datos sensibles en registros, informes o capturas.
- Para el bloqueo de acceso, aplica también la regla de Seguridad del inicio de sesión: valida cinco rechazos, el rechazo posterior, restablecimiento por administrador y acceso con clave temporal en cada plataforma pertinente.

## Cambios y comprobaciones de Supabase

- Mantén el SQL en `supabase/migrations` y sigue `supabase/SETUP.md` y `supabase/sql`. Antes de cambiar, revisa esquema, dependencias, funciones, RLS, grants y compatibilidad con los clientes.
- Antes de ejecutar una migración, confirma el proyecto y el entorno destino y revisa si contiene operaciones destructivas, repetibles o dependientes de otra migración. No edites el esquema remoto manualmente ni vuelvas a modificar una migración aplicada.
- Ejecuta SQL únicamente por el flujo autorizado para esa tarea (CLI, MCP disponible o SQL Editor bajo indicación del usuario). La aprobación para editar código no autoriza por sí sola una migración remota.
- Después de ejecutar, comprueba el historial de migraciones, el esquema resultante, políticas y grants; valida lecturas y escrituras permitidas y rechazadas con los roles afectados. Sin evidencia del destino real, describe la migración como local o pendiente, nunca como aplicada.

## Comprobaciones visuales y de rendimiento

- Antes y después de un cambio de rendimiento, repite los mismos recorridos con igual viewport y dispositivo cuando sea posible. Registra duración, solicitudes, bytes, caché y errores; separa mediciones reales de simulaciones.
- Usa Playwright para repetir los flujos y comprobar capturas, consola, red, navegación, formularios, foco/teclado, estados de carga, scroll y comportamiento responsive en móvil y escritorio. Activa `window.__SMARTFIT_AUTOMATED_TEST__ = true` antes de navegar cuando el proyecto lo contemple y bloquea el envío de telemetría de prueba.
- Usa Chrome DevTools para contrastar red, caché, renderizado y rendimiento. Usa Sentry para errores y rendimiento de producción solo cuando el conector esté disponible y los datos correspondan al entorno correcto.
- Si falta MCP, herramienta, cuenta, dispositivo o dato de producción, declara esa limitación y limita la conclusión a las comprobaciones ejecutadas. No declares el flujo visual o funcional como exitoso por una mera inspección del código.
- No alteres la composición visual fuera del alcance pedido. Los cambios de interfaz deben pasar sus comprobaciones visuales en tamaños y roles pertinentes.

## Respaldo y publicación en GitHub

- Antes de modificar archivos de producción o publicar, crea una copia fechada de los archivos afectados y verifica sus SHA-256. Revisa `git diff --check`, el diff final y las pruebas pertinentes.
- Publica solo con solicitud expresa. Confirma la rama y el estado remoto antes de actualizarla; prepara y sube únicamente las rutas autorizadas, nunca uses `git add .` en este repositorio.
- Para GitHub Pages, exige que el respaldo anterior y todos los jobs de compilación y despliegue terminen correctamente. Después abre la URL publicada y verifica que entregue la versión esperada y sus recursos actualizados.
- Distingue los destinos: Pages actualiza la web y las apps que cargan esas páginas remotas; una APK con recursos locales requiere empaquetarse y publicarse por separado. El instalador de Mantenimiento para Windows usa su flujo de release/versionado propio. No afirmes que esos paquetes se actualizaron si no se generaron y verificaron.
- Si falla una comprobación, un job o la verificación en la URL, informa el punto exacto y no marques la publicación como exitosa ni inicies un release adicional sin revisar el fallo.

## Publicación del instalador de Mantención para Windows

- Esta pauta aplica únicamente a `mantenimiento-desktop`; aquí no se generan ni publican instaladores de Catálogo.
- Antes de cada publicación, compara esta pauta con `.github/workflows/mantenimiento-desktop-release.yml`, `mantenimiento-desktop/package.json` y `mantenimiento-desktop/preparar.cjs`. Si cambia el flujo, adapta primero esta pauta a la ruta de Mantención y comprueba el diff; no copies el flujo de Catálogo sin ajustarlo.
- Antes de compilar, consulta la última versión estable de `electron-builder` con `npm view electron-builder version`, revisa `npm audit` y `npm ls electron-builder app-builder-lib minimatch plist tar semver` en `mantenimiento-desktop`. Mantén versiones estables compatibles en `package.json` y `package-lock.json`. Si el registro no está disponible o quedan vulnerabilidades conocidas sin mitigación compatible, no publiques el instalador; informa la limitación.
- Si `npm audit` señala dependencias transitivas fijadas por el constructor, identifica la cadena y confirma rangos y versiones con `npm view`; usa overrides dirigidos solo si `npm ci`, `npm ls`, `npm audit` y el build los validan en conjunto. Referencia comprobada el 2026-12-22: la versión estable `electron-builder` 26.18.1 todavía declara pins antiguos en `app-builder-lib`, pero el patrón de overrides `{ "tar": "^8.0.2", "app-builder-lib": { "semver@^7.0.0": "^7.8.6" }, "electron-updater": { "semver@^7.6.3": "^7.8.6" }, "minimatch": "^11.0.21", "plist": "^5.0.1" }` funciona con este instalador de Mantención. Con `electron-builder` 26.18.1, `npm ci` instaló 270 paquetes y reportó 0 vulnerabilidades; `npm ls electron-builder app-builder-lib @electron/universal minimatch plist tar semver --depth=3` no marcó dependencias inválidas; `npm audit` reportó 0 vulnerabilidades; `npm run build` produjo correctamente el instalador NSIS x64 0.0.5, `mantenimiento.yml` y `.blockmap`. No omitas esos pasos ni copies el override a otro paquete sin repetir las comprobaciones. Mantén esta evidencia actualizada si cambia el árbol de dependencias.
- Para una versión nueva, incrementa `mantenimiento-desktop/package.json` y el lockfile; nunca reutilices una etiqueta ya publicada con contenido distinto. La rama debe llamarse `release/mantenimiento/<versión exacta>` y coincidir exactamente con el campo `version`.
  - En Windows, ejecuta `npm ci`, `npm ls electron-builder app-builder-lib @electron/universal minimatch plist tar semver --depth=3`, `npm audit --audit-level=moderate` y `npm run build` desde `mantenimiento-desktop`. Confirma que `preparar.cjs` empaquete las vistas de Mantención esperadas y excluya Catálogo.
- Antes de publicar, verifica el instalador NSIS `Mantenimiento-SmartFit-Beta-<versión>-Setup.exe`, `mantenimiento.yml`, su `.blockmap` y el SHA-256. Comprueba que el canal y las rutas de datos correspondan a Mantención; prueba instalación y actualización desde una versión anterior cuando el entorno lo permita.
- El workflow autorizado publica un release beta de Mantención. Revisa por separado todos sus jobs, los assets y sus hashes, y que el manifiesto apunte a la versión recién creada. Un build local exitoso no cuenta como release publicado.

## Sincronización y limpieza del espacio local

- Al iniciar una tarea de mantenimiento, comprueba `git status`, la rama y el commit local frente a `origin/main`; actualiza referencias remotas antes de afirmar que el checkout está vigente. Distingue cambios locales, commits remotos pendientes y recursos realmente publicados.
- Antes de considerar el checkout sincronizado, ejecuta `git fetch origin` correctamente y compara `HEAD` con la referencia remota prevista (normalmente `origin/main`); un árbol limpio que apunte a un commit antiguo no está actualizado. Si falla la consulta remota, indícalo y no publiques desde una base que no se haya verificado.
- Si el árbol tiene cambios locales, conserva y clasifica cada cambio antes de igualarlo a GitHub. Para compilar o publicar, usa una copia limpia basada en el commit remoto vigente y aplica solo los archivos autorizados; no mezcles ni sobrescribas trabajo local para evitar que una publicación omita cambios o incluya archivos ajenos.
- Contrasta Supabase con el proyecto configurado en `supabase-auth.js` / `supabase-data.js`: revisa en modo de lectura el proyecto activo, historial remoto de migraciones y esquema relevante, y compáralos con `supabase/migrations`. La presencia de tablas no demuestra que sus migraciones estén registradas; anota discrepancias por nombre y versión. Nunca apliques migraciones, alteres datos ni cambies el proyecto remoto durante una limpieza local.
- Antes de igualar el checkout a GitHub, restaurar archivos o quitar artefactos, respalda los cambios locales afectados y verifica SHA-256. No uses `reset --hard`, `clean -fdx` ni borres carpetas recursivamente sin identificar cada ruta y clasificar su contenido.
- Mantén Catálogo separado: no actualices, muevas ni elimines sus fuentes, respaldos, artefactos o cambios locales desde una tarea de Mantención sin autorización expresa. Si hay copias o versiones de Catálogo en este repositorio, identifícalas y déjalas intactas; informa si impiden que el árbol completo coincida con GitHub.
- Clasifica cada archivo no versionado como respaldo, fuente de trabajo, instalador, resultado de prueba o artefacto generado. Conserva respaldos e instaladores verificables; retira únicamente artefactos temporales regenerables, después de respaldarlos. No borres trabajo sin publicar sin indicarlo y conservar una copia recuperable.
- Tras sincronizar, comprueba de nuevo rama, commit, estado y hashes. Si quedan cambios locales autorizados o archivos separados de Catálogo, enuméralos y no describas el proyecto completo como idéntico a GitHub. Mantén esta sección actualizada cuando cambien las rutas o los procedimientos de sincronización.
