# Rendimiento del catálogo

La regla común de SmartFit vive en `../.cursor/rules/rendimiento.mdc` y en el `AGENTS.md` raíz. Esta guía la complementa para el Catálogo; aplica el mismo estándar de rapidez percibida e interacción inmediata en web y escritorio.

- En pruebas con navegador, establecer `window.__SMARTFIT_AUTOMATED_TEST__ = true` mediante `page.addInitScript` antes de navegar y bloquear el envío a Sentry. Algunos navegadores de prueba no exponen `navigator.webdriver`. Los fallos de las pruebas se registran en su resultado, sin generar avisos de producción. El uso normal de archivos locales se monitoriza en `development`; web publicada y ejecutable, en `production`.

- Prioriza la respuesta inmediata al abrir Equipos, Inventario o un plano. Muestra primero la vista y los datos disponibles. Carga los recursos adicionales en segundo plano o al solicitarlos.
- Guardar y leer sesiones únicamente mediante `SmartFitSupabaseAuth.saveSession/readSession/clearSession`. La persistencia principal está en IndexedDB; `localStorage` se conserva como compatibilidad. No escribir tokens directamente desde vistas ni borrar fotos, nombres o inventario para liberar cuota. Comprobar acceso, renovación, recarga y cierre entre pestañas con almacenamiento lleno.
- Mantén el índice inicial liviano. Guarda el despiece, las referencias y los marcadores en el archivo de datos de cada equipo. Actualiza su revisión en el índice si cambian. Carga solo la imagen del plano activo.
- En Inventario, muestra primero los registros guardados y prepara las referencias únicamente de los equipos vinculados o seleccionados. Reutiliza los índices mientras sus datos sigan vigentes.
- Antes de dar por terminado un cambio, comprueba los recursos que descarga la vista inicial, la apertura de un plano y la búsqueda de repuestos en Inventario.
- Mantén la navegación inmediata: responde al clic sin esperar cargas no esenciales; conserva la vista actual y carga datos secundarios en segundo plano, con estados de carga breves y sin bloquear otras acciones.
- Mide los recorridos de inicio de sesión, marcas, apertura/cambio de vistas, búsqueda de referencias, ampliación de planos y apertura de inventario en web y escritorio. Registra duración, solicitudes y bytes transferidos; separa resultados simulados de los medidos en dispositivo.
- Investiga renders repetidos, bundle y scripts descargados, fuentes, imágenes, caché, consultas lentas y N+1 usando Chrome DevTools, Playwright y Sentry cuando estén disponibles. No afirmes que una pantalla es instantánea sin evidencia de medición.
- Evita sondeos frecuentes y recargas de datos completos si no hay cambios. Deduplica solicitudes simultáneas y conserva resultados e imágenes en caché hasta su invalidación por revisión o cambio de sesión.
- Al modificar referencias o agregar modelos, regenera `catalogo-assets/busqueda` con `node scripts/generar-indice-busqueda-inventario.cjs` y actualiza su revisión de caché en `inventario-busqueda.js`. El selector busca piezas solo en las marcas marcadas, con índices ligeros; no descarga planos ni fotos para buscar.
- Los índices de búsqueda se distribuyen como scripts de datos cargados bajo demanda, compatibles con `file://`, HTTP y el ejecutable. No reemplazarlos por `fetch` de archivos JSON sin verificar la apertura directa de `catalogo.html`.
- El portal de acceso y la pantalla de inicio de sesión del Catálogo siempre se muestran en tema oscuro. El tema claro es una preferencia disponible solo dentro de una sesión autenticada; al cerrar sesión o volver al acceso, restablecer el tema oscuro sin borrar la preferencia guardada para la siguiente sesión.
- En el tema claro, los fondos y textos de todas las vistas del Catálogo deben cambiar con contraste legible. Las miniaturas que tengan fondo blanco deben conservar un borde oscuro visible para distinguir su contorno.
- En el tema claro, el panel de marcas/equipos y los submenús flotantes usan fondo claro con texto oscuro. La selección de navegación conserva el resaltado SmartFit oscuro con texto amarillo; el control circular de contraer/expandir es blanco con borde y flecha negros. Los marcadores del plano tienen un contorno oscuro sutil.
- La tarjeta de Illus usa su logotipo completo: letras claras sobre fondo oscuro y letras oscuras sobre fondo claro, conservando el símbolo rojo y sin dejar un bloque negro detrás en el tema claro.
- La hoja compartida `tema-estandar.css` es la fuente de tokens de ambos temas y se carga después de los estilos base. Las vistas nuevas consumen esos tokens; los estilos locales definen estructura y comportamiento, no una segunda paleta.
- Mantener los botones coherentes en ambos temas: neutros y cierres pasan a amarillo SmartFit con borde oscuro en hover y foco visible; los primarios conservan su estilo. En oscuro, los neutros conservan su tratamiento oscuro acordado. No aplicar hover a controles deshabilitados.
- Encabezado, idioma, país, iconos de tema/salida, tarjetas, buscadores, diálogos, menús y submenús conservan contraste y alineación en ambos temas. Mantener leyendas contextuales en vistas autenticadas; no agregarlas al portal de acceso.
- El país detectado por red y el idioma son estados distintos. Mantener selección manual de idioma y detección automática donde ya exista. En web conservar el mecanismo vigente de banderas; en escritorio servir SVG desde `Menu_Lateral_SoftWorld/flags`, incluidos en el instalador junto con su licencia. El render de banderas del escritorio no depende de una CDN.
- Conservar el estado contraído/expandido del menú lateral al cambiar vistas. Cada menú padre y su flecha forman un único botón horizontal. En contraído se oculta la flecha y el submenú aparece como flotante selectivo con contraste glass, filas individuales y ancho ajustado al texto más largo. El hover afecta solo la fila activa. Evitar solapamiento y dejar el espacio mínimo necesario para que el cursor alcance el submenú sin que desaparezca.
- En todas las vistas y hasta 100% de zoom, encajar el contenido en la ventana sin recorte ni desplazamiento innecesario. Sobre 100%, permitir scroll vertical visible. El borde inferior de la barra lateral se alinea con el límite inferior del área de contenido correspondiente.
- El inventario abre por marcas. Crear repuesto parte desde esa vista general; el buscador general cruza marcas y el filtro de marca limita la consulta. Los modelos y códigos de ítem se muestran en el detalle de vínculos.
- La identidad de metadatos usa marca + Reference No. y, si falta, marca + SAP Parts No., conservando ceros iniciales. Cada marca es independiente, incluidas Hammer Strength y Life Fitness. Nombre y foto se reutilizan solo entre equipos de la misma marca con el mismo código. Compartir nombre/foto nunca fusiona stocks ni crea vínculos de inventario automáticamente.

## Roles y alcance

- Los filtros usan únicamente `catalogo_pedidos_contexto`, que verifica la identidad y las asignaciones en el servidor. No enviar roles ni listas de sedes del navegador como autorización.
- Supervisor: sedes con asignación de Supervisor y técnicos activos asignados a esas sedes. Administrador: todas las sedes y técnicos activos. Bodega: perfil propio con las mismas acciones de Catálogo y Pedidos que Supervisor, y alcance global para ver todas las sedes y técnicos como Administrador.
- Bodega puede editar el Catálogo y exportar Pedidos según los permisos vigentes de Supervisor. Su alcance global no concede datos de Mantenimiento ni otros módulos. No asignarle sedes ni incluirlo en roles de asignación. Conservar la concesión específica `repuestos.accesos_pedidos` para cuentas antiguas; no crear concesiones antiguas automáticamente.
- Mantener Pedidos vacío hasta conectar su fuente. Al implementar lectura, detalle y exportación de pedidos, exigir el mismo alcance en cada operación del servidor; el contexto de filtros no sustituye esa autorización.
- Limpiar filtros y caché al cerrar/cambiar sesión. Sin validación del servidor, bloquear los filtros y no reutilizar opciones de otra sesión. Cargar el módulo bajo demanda y compartir la lectura del contexto por un minuto.

## Skeletons y estabilidad visual

- Cada carga dibuja la estructura final de la vista: barra superior, navegación, tarjetas/filas, plano y panel de información. No sustituir una pantalla completa por un skeleton pequeño centrado.
- Reservar desde el primer render ancho, alto, columnas, márgenes, radios y proporciones finales. Mantener plano, marcadores y fotos en su encuadre; al cargar datos o imágenes reemplazar el placeholder dentro de la misma geometría, sin mover scroll, alterar altura ni provocar saltos.
- Mostrar skeleton en fotos de marcadores cuando la demora sea perceptible y en datos/vistas que estén realmente cargando. Los placeholders son estáticos, usan tokens `--catalog-skeleton-*` y no cambian la composición. No dejar skeletons permanentes cuando ya no haya una operación pendiente.
- Probar F5, navegación entre marcas/equipos/vistas, cambio de tema y apertura de marcador. Comparar posiciones y tamaños durante y después de la carga.

## Incorporación de equipos, planos y BOM

- Tratar cada equipo como datos trazables por marca y modelo. Antes de importar, revisar el formato de un equipo vigente; no sobrescribir datos funcionales ni completar campos por inferencia.
- Registrar cada vista con nombre, archivo, orden y revisión coherentes. Conservar originales y proporciones; cambiar de vista debe cargar solo el plano activo.
- Importar del BOM Item No., Reference No., SAP Parts No., descripción y cantidad tal como aparecen en la fuente, conservando ceros iniciales y llamadas repetidas. Relacionar cada marcador con su vista y coordenada. No combinar datos de inventario entre marcas ni transformar metadatos compartidos en vínculos de stock.
- Mantener los datos en la fuente propia del equipo y actualizar índice/revisión. Si cambian referencias, modelos o códigos, regenerar `catalogo-assets/busqueda` con `node scripts/generar-indice-busqueda-inventario.cjs` y actualizar `inventario-busqueda.js` según el flujo vigente.
- Conciliar cantidades con el BOM; revisar referencias sin marcador, marcadores sin referencia, duplicados, vistas sin plano, rutas y búsqueda por Item/Reference/SAP. Abrir el equipo en web y escritorio y revisar al menos un detalle de marcador. Mantener esta estructura reutilizable por módulos futuros, sin acoplarla a la interfaz.

## Comprobaciones y observabilidad

- Antes de modificar archivos, crear copia fechada de los que se cambiarán y verificar igualdad con SHA-256. Luego ejecutar pruebas pertinentes: `node scripts/verificar-utf8-catalogo.cjs`; `node scripts/verificar-catalogo-identidad.cjs` para identidad; `node scripts/verificar-pedidos-sesion.cjs` y, cuando corresponda, `psql -f scripts/verificar-pedidos-acceso.sql` para acceso; `node scripts/verificar-telemetria-catalogo.cjs`; `node scripts/verificar-actualizaciones-catalogo.cjs`; `node scripts/verificar-matrix-nuevos.cjs` para nuevas cargas Matrix; y los scripts `verificar-catalogo-rendimiento.cjs` / `verificar-catalogo-fotos-cache.cjs` para los flujos descritos por ellos. Para cambios del instalador, ejecutar `npm ci` y `npm run build` en `catalogo-desktop`.
- Pruebas locales no verifican producción. No afirmar que un rol, evento de Sentry, migración remota o publicación se comprobó sin evidencia del destino real. No guardar secretos, claves ni datos personales en logs, pruebas o capturas.
- En Playwright, establecer `window.__SMARTFIT_AUTOMATED_TEST__ = true` antes de navegar y bloquear el envío de eventos a Sentry. Revisar tema claro/oscuro, sidebar contraído/expandido, submenús, búsqueda, plano, marcador y diálogos; además consola, solicitudes, teclado/foco, capturas y geometría del layout durante cargas. Usar Chrome DevTools para medir red, caché, bytes, tiempos y renders. Comparar el mismo recorrido antes/después.
- Sentry se considera verificado en producción solo después de observar un evento de prueba en el proyecto y entorno esperados, con datos mínimos y separación dev/prod. Filtrar pruebas automatizadas. Si no está disponible Playwright, DevTools, MCP de Sentry u otro conector, dejar constancia y limitar las conclusiones a lo que sí se ejecutó.
- Revisar por separado **log ingestion** (eventos recibidos) y **log query** (volumen leído/consultado). Registrar proyecto, periodo, zona horaria, filtros, cuota y hora de refresco; comparar periodos equivalentes e identificar la fuente del pico. Un aumento de consultas no demuestra aumento de ingesta; no atribuir causas sin evidencia del panel/API del proveedor.

## Supabase: datos y permisos

- Mantener SQL versionado en `supabase/migrations`; consultar `supabase/SETUP.md` y `supabase/sql`. Antes de cambiar, revisar dependencias, esquema, funciones, RLS y grants. No reemplazar una migración ya aplicada ni editar el esquema remoto manualmente.
- Aplicar migraciones solo por el flujo aprobado (Supabase CLI o MCP disponible), confirmando proyecto y entorno antes de ejecutarlas y revisando el historial después. Sin conexión al proyecto, validar el SQL local pero no decir que se cargó a Supabase.
- Probar permisos del lado servidor con cuentas de cada rol y datos conocidos: Administrador global; Supervisor según asignaciones; Bodega global para sedes/técnicos y con acciones de Supervisor en Catálogo/Pedidos; y roles restantes con acceso al Catálogo. Comprobar operaciones permitidas y rechazo fuera del alcance. No usar listas ni roles del navegador como autorización.
- Para lockout, cumplir además la regla raíz: probar cinco rechazos, el siguiente rechazo, restablecimiento por administrador y acceso con clave temporal nueva en cada plataforma antes de publicar, cuando el alcance incluya ese flujo.

## Publicación web y aplicación Windows

- Publicar únicamente con solicitud expresa y tras pasar las comprobaciones obligatorias del `AGENTS.md` raíz. Revisar cambios locales y preparar commits solo con archivos autorizados; nunca usar `git add .` en este repositorio.
- La web se publica mediante `.github/workflows/pages.yml`. Confirmar que `_site` incluya `tema-estandar.css`, `Menu_Lateral_SoftWorld/region.js`, imágenes, equipos y `catalogo-assets`. Revisar el resultado completo de GitHub Actions y abrir la URL desplegada; iniciar un workflow no equivale a publicación exitosa.
- El instalador usa `.github/workflows/catalogo-desktop-release.yml`, `catalogo-desktop/package.json` y `catalogo-desktop/preparar.cjs`. `preparar.cjs` empaqueta Catálogo, `region.js` y banderas locales. Conservar licencia y comprobar cobertura de países.
- Antes de cada compilación de escritorio, consultar el registro npm y comprobar la última versión estable de `electron-builder` (`npm view electron-builder version`) y sus dependencias; no usar versiones alpha, beta o RC para el empaquetador salvo que el usuario lo solicite expresamente y se valide su migración.
- Mantener `electron-builder` actualizado en `catalogo-desktop/package.json` y `package-lock.json`. Ejecutar `npm ci` y `npm audit` con acceso al registro; revisar también `npm ls electron-builder app-builder-lib minimatch plist tar semver`. Confirmar versiones corregidas en el árbol instalado y que la auditoría completa reporte cero vulnerabilidades conocidas antes de publicar.
- No ejecutar `npm audit fix --force` ni degradar el empaquetador a ciegas. Si el arreglo automático propone una versión mayor incompatible o una dependencia parcheada rompe Node, CommonJS/ESM o el empaquetado, probar una corrección compatible de forma controlada. Si no existe una solución estable compatible, no declarar el instalador libre de vulnerabilidades ni publicarlo; informar los avisos y la limitación.
- Para paquete nuevo, incrementar la versión y etiqueta beta; no reutilizar una versión publicada con contenido diferente. En Windows ejecutar `npm ci`, las comprobaciones del workflow y `npm run build`. Revisar NSIS, `beta.yml`, `.blockmap`, SHA-256, instalación/actualización y aviso de versión nueva con una versión de prueba. Confirmar canal beta y rutas de datos.
- Ambos workflows guardan el SHA anterior en un artefacto de respaldo con retención de 90 días. Verificar que se creó. Revisar los jobs completos de Pages y Desktop Release y verificar sus resultados por separado.
- Último lanzamiento confirmado: Catálogo `v0.1.26-beta.1`, commit `396fd0b85cb4e8247474c21d5a0dbbd4753347d3`, con banderas locales de escritorio. Es una referencia histórica, no confirma que el estado local actual esté publicado. Consultar release, assets y ejecuciones reales antes de repetir o describir una publicación.

## Imágenes del catálogo

- Conserva las dimensiones, los píxeles, la transparencia y los perfiles de color de las imágenes originales.
- En las tarjetas de equipos usa miniaturas derivadas de 240 y 384 píxeles según la densidad de pantalla. Carga la foto original al pulsar **Ampliar imagen**. Si la única fuente ya es una miniatura, usa esa imagen.
- Para optimizar un original, usa compresión sin pérdida y conserva el archivo existente cuando el resultado pese igual o más.
- Para planos PNG indexados, `scripts/optimizar-planos-catalogo.py` crea derivados WebP sin pérdida únicamente si son menores y verifica dimensiones, píxeles y perfiles antes de enlazarlos. Conserva los originales.
- Para imágenes generadas o copiadas al catálogo, usa `python scripts/optimizar-imagenes.py catalogo` desde la raíz. En JPEG, pasa también `--turbojpeg ruta-a-la-biblioteca`.

## Informes PDF del Catálogo

- Si una vista del Catálogo genera un PDF con fotografías, optimiza solo las copias incrustadas en el informe: conserva su orientación y proporción, limita el lado mayor a 1280 px, quita metadatos de cámara/ubicación y apunta a un máximo aproximado de 180 KiB por foto. Nunca reduzcas ni reemplaces la foto original guardada en el catálogo.
- Mide el peso final en informes equivalentes. Un informe breve con pocas fotos debe acercarse a 1 MB o menos si mantiene legibilidad; el peso total depende de la cantidad de fotos.
- Conserva el contenido de PDF Full y las reglas actuales de PDF Lite. No agregues cambios visuales a las vistas por optimizar la exportación.
- Los avisos equivalentes de guardado remoto confirmado usan exactamente «Vista guardada exitosamente.» y un diálogo propio sin encabezado de dominio. Los guardados locales pendientes deben seguir identificándose como pendientes.
