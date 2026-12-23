# SmartFit Mantenimiento

Aplica la [regla de rendimiento del proyecto](.cursor/rules/rendimiento.mdc) en cada modificación de la app Android y de todas las vistas del sitio web.

## Rendimiento y monitoreo en todo SmartFit

- Esta regla aplica a todas las interfaces de este proyecto: sitios web, Catálogo, Mantenimiento, Infraestructura, Inspección, Inventario, escritorio y Android. Consérvala al iniciar cualquier chat nuevo dentro del proyecto.
- Antes y después de cambios de rendimiento, revisa renders innecesarios, carga diferida, peso del bundle, solicitudes y caché, consultas lentas o N+1, imágenes, fuentes y scripts. Mide con el mismo flujo y dispositivo cuando sea posible; no prometas una mejora porcentual sin medición.
- Usa Chrome DevTools para red y renderizado, Playwright para repetir recorridos, y Sentry para contrastar errores y rendimiento de producción cuando esos conectores estén disponibles. No afirmes que un MCP está conectado si no aparece habilitado en el entorno.
- Mantén Sentry configurado en las superficies web y Android con datos personales mínimos, separación de desarrollo y producción, y filtrado de eventos de pruebas automatizadas. Verifica la llegada de eventos antes de afirmar que producción está monitoreada.
- Si falta un conector MCP, informa cuál falta y solicita habilitarlo en el proyecto; mientras tanto, usa solo las herramientas disponibles y declara sus límites.
- Esta política de proyecto no autoriza por sí sola cambios o publicaciones. Respeta el alcance indicado por el usuario para cada tarea.

## Seguridad del inicio de sesión

- Esta regla aplica a todos los inicios de sesión de SmartFit: Mantenimiento, Catálogo, escritorio y Android. Centraliza la decisión en el servicio de autenticación; no implementes contadores independientes en cada cliente.
- Tras cinco intentos consecutivos fallidos, bloquea la cuenta hasta que un administrador establezca una contraseña temporal nueva. El cambio de contraseña debe retirar el bloqueo y exigir que el usuario cambie esa clave al volver a entrar.
- Muestra de inmediato los intentos restantes y el estado de bloqueo, sin revelar si una cuenta existe cuando el usuario ingresado no corresponde a una cuenta activa.
- Persiste y actualiza los intentos atómicamente en el servidor; nunca confíes en almacenamiento local o contadores del navegador. No registres contraseñas ni datos de acceso sensibles.
- Verifica los cinco rechazos, el rechazo posterior, el restablecimiento por administrador y el acceso con la nueva clave en cada plataforma antes de publicar.

## Informes PDF y mensajes de guardado

- Esta regla aplica a todos los informes generados desde Mantenimiento, Infraestructura, Inspección, Catálogo, escritorio y Android.
- En PDF Full conserva el contenido y las fotografías del informe, pero optimiza cada copia incrustada al exportar: respeta orientación y proporción, limita el lado mayor a 1280 px, elimina metadatos de cámara/ubicación y apunta a un máximo aproximado de 180 KiB por foto. Conserva intactos los originales almacenados en Supabase o en el equipo.
- Los PDF Lite siguen su propósito acordado y no deben incluir fotografías si la vista ya las omite. No vuelvas a incrustar originales de cámara ni cadenas base64 sin reducir.
- Mide el tamaño final antes/después en informes equivalentes. Un informe corto con unas pocas fotos debe acercarse a 1 MB o menos cuando la legibilidad lo permita; el peso total depende de la cantidad de fotos y no se debe prometer un límite fijo para informes extensos.
- Solo después de confirmar el guardado remoto muestra un mensaje breve, específico para la acción y sin encabezado de origen del navegador (por ejemplo, «Vista guardada exitosamente.», «Inspección guardada exitosamente.» o «Ticket registrado exitosamente.»). Si el guardado quedó local o pendiente de sincronizar, informa ese estado con claridad; nunca lo presentes como confirmado por Supabase.
- No cambies la composición visual de los informes ni otras pantallas al aplicar esta regla. Los cambios de presentación se limitan al aviso de éxito solicitado.

## Copia de referencia de Catálogo

- La fuente canónica de las reglas de Catálogo es `catalogo/AGENTS.md`.
- Mantén una copia exacta en `AGENTS catálogo.md` y otra en `android-app/AGENTS catálogo.md`. Cada vez que se modifique `catalogo/AGENTS.md`, sincroniza ambas copias en el mismo cambio y comprueba que sus SHA-256 sean iguales al de la fuente.
- No edites las copias por separado ni extraigas reglas de ellas directamente a las reglas generales o Android. Las reglas se incorporan a esos archivos solo cuando el usuario lo solicite.

## Telemetría y diagnóstico de consumo

- Analiza por separado **log ingestion** (eventos que llegan) y **log query** (eventos que se leen o consultan). Un aumento de consultas no demuestra que haya aumentado la ingesta.
- Al comparar métricas, registra proyecto, entorno, periodo, zona horaria, filtros, cuota y hora de actualización. Compara periodos equivalentes e identifica la fuente del pico antes de atribuir causas.
- Usa los paneles o API del proveedor para confirmar valores. No infieras bytes, egreso o número de usuarios cuando el origen no los informe.
- En Sentry, conserva datos personales mínimos, separa desarrollo y producción, filtra pruebas automatizadas y comprueba que el evento llegó al proyecto/entorno esperado antes de afirmar que la superficie está monitoreada.

## Comprobaciones funcionales y permisos por rol

- Antes de publicar, comprueba los flujos y los permisos de Administrador, Supervisor, Técnico, Líder, Coordinador y Bodega en cada plataforma donde ese rol exista. Usa la matriz de permisos vigente del proyecto; no infieras ni amplíes permisos por semejanza con otro rol.
- Para cada rol comprueba inicio de sesión, vistas autorizadas, datos dentro de su alcance y rechazo de operaciones o datos fuera de alcance. Verifica la autorización en Supabase/RLS o en el servicio del servidor; ocultar un botón no cuenta como control de acceso.
- Usa cuentas de prueba en el entorno de prueba y crea cuentas solo con instrucción expresa. Para la validación real de kilometraje autorizada por el usuario, limita las operaciones a registros artificiales creados para ese fin en `SEDE PRUEBA`; nunca uses credenciales ni datos ajenos a la prueba, ni incluyas claves o datos sensibles en registros, informes o capturas.
- Para el bloqueo de acceso, aplica también la regla de Seguridad del inicio de sesión: valida cinco rechazos, el rechazo posterior, restablecimiento por administrador y acceso con clave temporal en cada plataforma pertinente.

## Kilometraje y solicitudes de repuestos (Mantención)

- El Técnico registra kilometraje y permanece como técnico responsable. El Supervisor asignado a la sede puede modificar y eliminar el registro; Administración conserva sus permisos administrativos. No concedas esas acciones a Técnico, Líder, Coordinador ni Bodega por similitud de rol.
- Una edición de un registro existente debe usar `UPDATE`/`PATCH` por el ID remoto, no `upsert`: el `INSERT` RLS exige que `registered_by` sea la sesión actual y puede rechazar a un Supervisor que modifica un registro creado por un Técnico. Conserva la atribución original y al técnico responsable; guarda por separado identidad/rol/fecha de la última modificación.
- Las altas nuevas deben guardar como `registered_by` al actor autenticado. El responsable técnico se guarda en `technician_id`/`technician_name`, separado de quién efectuó el alta.
- Una eliminación se considera confirmada solo si Supabase devuelve al menos una fila borrada. Si RLS o la red impiden confirmarla, conserva el cambio en la cola pendiente, informa que falta confirmación y no muestres éxito. Tras sincronizar, vuelve a hidratar y comprueba que el registro borrado ya no aparece.
- Mantén autorización remota y alcance de sede: RLS debe permitir UPDATE/DELETE a Administración y al Supervisor que tenga esa sede asignada, y denegarlos a los demás roles. Antes de cambiar políticas, inspecciona el esquema y las políticas remotas; no pruebes borrados sobre registros ajenos a la prueba.
- La solicitud de repuestos validada desde la vista local conserva su ruta actual y el contexto de sede/técnico/equipo. Trátala como flujo de Mantención; no cambies ni publiques el producto o el catálogo de Catálogo. Verifica por separado que el portal abre y que la navegación de regreso mantiene la ficha.
- Para validar el flujo real autorizado, crea un kilometraje artificial en `SEDE PRUEBA` con Técnico, edítalo con el Supervisor asignado y confirma que sigue atribuido al técnico y muestra al Supervisor como última persona que modificó; luego elimina ese mismo registro de prueba y verifica el borrado remoto. No uses datos ajenos a la prueba.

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
- Para cada nueva compilación o publicación del instalador de Catálogo, aplica la comprobación de versión estable y auditoría de dependencias descrita en `catalogo/AGENTS.md`. No publiques el instalador si la auditoría no pudo consultarse o si conserva vulnerabilidades conocidas sin una mitigación compatible comprobada.

