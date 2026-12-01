# Cat�logo SmartFit Beta para Windows

La beta usa Electron y se distribuye mediante un instalador NSIS para Windows x64.

Ejecuta `npm ci` y despu�s `npm run build` en esta carpeta. El instalador queda en `dist/Catalogo-SmartFit-Beta-0.1.15-beta.1-Setup.exe`.

El paquete incluye el cat�logo local, sus planos, marcadores y miniaturas. El acceso a Supabase y las fotograf�as externas requiere conexi�n.

La aplicaci�n guarda la sesi�n y las fotos locales en su propio perfil de Windows. El inventario se guarda en Supabase y se consulta desde la web y la aplicaci�n. Los registros de inventario de la primera beta se publican autom�ticamente al iniciar sesi�n como administrador o supervisor. Las modificaciones de versiones antiguas del mismo registro se detectan antes de sobrescribirlo.

Esta beta carece de certificado de firma de c�digo. La autenticaci�n con una cuenta real debe verificarse al probarla.

Administradores y supervisores pueden editar las referencias y los marcadores del cat�logo. Usa clic derecho en un marcador o una referencia para abrir el men�. El bot�n **Editar referencias** abre la edici�n en lote de la vista. Para mover varios marcadores, selecci�nalos con May�s + clic, abre el men� y elige **Mover marcadores**. Arrastra y presiona **Guardar posiciones**; Cancelar restaura las posiciones anteriores. En pantallas t�ctiles, mant�n pulsado un marcador para abrir el men�.

Las ediciones se guardan en Supabase por equipo, sin cambiar los c�digos de otras marcas. Los conflictos con cambios de otro dispositivo se notifican antes de sobrescribirlos. La aplicaci�n consulta los cambios de la vista activa al recuperar el foco y cada 5 segundos. Estos permisos se aplican al cat�logo; no modifican los perfiles de mantenimiento.

La beta 0.1.3 actualiza los nombres y referencias de todas las marcas del inventario al recibir los registros compartidos, al volver a la ventana y mientras est� visible. Recupera en segundo plano los nombres, marcadores y fotos locales de versiones anteriores, sin reemplazar datos compartidos existentes ni restaurar fotos eliminadas. Las im�genes locales se transfieren con sus bytes originales. Actualizar el instalador conserva el perfil del usuario.

La beta 0.1.4 comparte el nombre t�cnico por marca y referencia (SAP si no hay referencia). Conserva el �tem y la vista de cada equipo. Los nombres antiguos de manuales se reconocen por referencia cuando no son contradictorios. Una asignaci�n expl�cita o su eliminaci�n prevalece sobre esos nombres antiguos. Si no existe referencia ni SAP, el nombre permanece asociado a su �tem original.

La beta 0.1.5 mantiene el aviso de recuperaci�n dentro del contenido principal, sin agregar columnas ni desplazar el men� durante la sincronizaci�n.

La beta 0.1.6 muestra los avisos de sincronizaci�n como mensajes flotantes en una esquina, con bot�n para cerrar. El �xito se oculta despu�s de cinco segundos. El aviso no participa en la distribuci�n del men� ni del contenido.

Carga el c�digo de planos, edici�n e inventario al abrir cada vista. Las tarjetas de marcas usan im�genes derivadas de 144 p�xeles, conservando los originales. Las lecturas sin cambios mantienen sus �ndices y evitan reconstruir el plano; los nombres compartidos se consultan una vez por marca en cada actualizaci�n del inventario. La telemetr�a del cat�logo a�ade tiempos de apertura de vistas y peticiones al cliente Sentry existente, sin registrar c�digos, nombres de usuarios ni contenido de las piezas.

La beta 0.1.7 muestra el nombre t�cnico asignado junto al �tem en cada coincidencia de b�squeda: �Vista general � 1 - Pantalla�. Mantiene la descripci�n original debajo.

La beta 0.1.8 agrega el boton Copiar SAP dentro de la fila SAP, alineado a la derecha, con aviso al pasar el cursor y confirmacion al copiar.

La beta 0.1.9 permite copiar Item No., Reference No., SAP y Description desde la ficha. El inventario usa filas compactas con miniaturas ampliables de las fotos vinculadas. Las miniaturas se cargan cuando son visibles y se reutilizan dentro de la sesion; la ampliacion conserva la foto original.

La beta 0.1.11 organiza el inventario por marcas, con b�squeda general y creaci�n de repuestos desde la pantalla principal. Permite seleccionar marcas y buscar equipos por nombre t�cnico, referencia o SAP mediante �ndices ligeros compatibles con la apertura directa de archivos locales. Nombre y foto se reutilizan por marca y c�digo; no se comparten autom�ticamente entre marcas ni se fusionan existencias. Los planos derivados WebP conservan dimensiones y p�xeles. La cach� de fotograf�as se a�sla por sesi�n y revisi�n.

El bloqueo de edici�n, las reservas y la recuperaci�n duradera de borradores del prototipo `catalogo/preview` no forman parte de esta distribuci�n.

Desde 0.1.12-beta.1 el aplicativo comprueba actualizaciones despu�s de abrir y cada diez minutos. Si hay una versi�n disponible muestra un aviso flotante peque�o durante doce segundos; vuelve a recordarlo cada diez minutos mientras siga pendiente. Actualizar inicia la descarga en segundo plano. Reiniciar y actualizar pide confirmaci�n y ejecuta el instalador conservando el perfil. Cerrar normalmente la aplicaci�n no instala una actualizaci�n pendiente. Si falla la conexi�n, el trabajo contin�a y se vuelve a comprobar m�s adelante.

Las versiones 0.1.11 y anteriores requieren instalar manualmente esta versi�n una sola vez para incorporar el actualizador. Las siguientes se distribuyen desde Releases del mismo repositorio, sin credenciales en el aplicativo. Electron Updater verifica la descarga usando el SHA-512 del manifiesto beta.yml; el certificado de firma digital contin�a pendiente.

Para publicar una versi�n siguiente: incrementar version en package.json y package-lock.json, ejecutar npm run test:updates, confirmar los cambios y subir una etiqueta v seguida exactamente de la versi�n (por ejemplo v0.1.15-beta.1). El flujo catalogo-desktop-release.yml compila en Windows y publica el instalador, su blockmap, el manifiesto beta.yml y SHA-256. La versi�n permanece como borrador hasta que est�n todos los archivos. No cambiar un instalador ya publicado sin incrementar versi�n. El mismo identificador de aplicaci�n y perfil se conserva entre versiones.

La beta 0.1.13 incorpora la ventana Pedidos vac�a, filtros de sedes/t�cnicos autorizados por sesi�n, acceso de consulta de Bodega y el bot�n Volver a marcas alineado a la derecha en Inventario. Las pruebas autom�ticas del cat�logo no env�an eventos a Sentry; el uso normal local se identifica como development y la web y el ejecutable como production. No incluye el prototipo pendiente de bloqueo de edici�n.

La beta 0.1.14 incorpora Escaladora Matrix C-ES-F (18 vistas y 276 filas de BOM) y Consola LED Endurance LED-C (5 vistas y 62 filas), con miniaturas, planos WebP sin p�rdida, marcadores e �ndice local de repuestos. Las referencias sin ubicaci�n confirmada permanecen disponibles en el listado. La consola usa una previsualizaci�n del plano, identificada como tal; la escaladora reutiliza la fotograf�a de Mantenimiento.

La sesi�n se guarda en IndexedDB mediante SmartFitSupabaseAuth y conserva compatibilidad con el formato anterior. No se borran fotos, nombres, marcadores ni inventario para liberar localStorage. La renovaci�n usa el mismo almac�n y el cierre se comunica entre pesta�as. Se prob� inicio, renovaci�n, recarga y cierre con la cuota completa de localStorage y sessionStorage, usando sesiones simuladas en un contexto aislado. La prueba de navegador est� en scripts/verificar-sesion-cuota.playwright.js; ejecutar desde una p�gina del cat�logo con la herramienta Playwright browser_run_code (filename). El prototipo de bloqueo de edici�n sigue excluido.


La beta 0.1.15 difiere la carga del m�dulo de equipos hasta iniciar sesi�n y obliga a cambiar la contrase�a provisoria antes de entrar al cat�logo. El paquete Windows incluye la pantalla de cambio de clave.

