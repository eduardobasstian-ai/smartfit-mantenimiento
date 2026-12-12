# Mantenimiento SmartFit Beta para Windows

Aplicación de escritorio independiente creada con Electron. Los roles Técnico y Bodega no ingresan desde esta aplicación: Técnico usa la web o Android y Bodega usa el Catálogo SmartFit. Los perfiles de Mantenimiento se validan contra el mismo inicio de sesión de SmartFit.

## Sincronización

La aplicación usa las vistas de Mantención y el mismo proyecto Supabase que la versión web y Android. Los registros que la aplicación guarda en Supabase quedan disponibles en las otras plataformas. No crea una copia local separada de los datos de operación. Las sesiones, preferencias del navegador y cualquier función configurada solo para almacenamiento local pertenecen a cada dispositivo y no se sincronizan por sí solas.

La aplicación requiere conexión a Internet para autenticarse y consultar o guardar información en Supabase. Los recursos de interfaz se incluyen en el instalador para que los archivos de la versión estén disponibles localmente.

## Compilar en Windows

En esta carpeta:

```powershell
npm ci
npm run build
```

El instalador se genera en `dist/`. Se conserva el perfil de usuario al actualizar o desinstalar y volver a instalar.

## Actualizaciones

El aplicativo comprueba versiones al abrirse y cada diez minutos. El aviso permanece visible hasta que se cierre manualmente; si falla la consulta, muestra un botón para reintentar. La descarga es opcional y se instala tras confirmación y reinicio.

Las versiones se publican como Releases beta con canal independiente `mantenimiento`, separado del canal de Catálogo. Para una nueva versión, aumenta `version` en `package.json`, actualiza `package-lock.json` con `npm install --package-lock-only` y publica desde una rama `release/mantenimiento/<version>` cuyo último segmento coincida exactamente, por ejemplo `release/mantenimiento/0.0.2-mantenimiento.1`. El flujo `mantenimiento-desktop-release.yml` compila en Windows y publica instalador, manifiesto y sumas de verificación. Al publicar una versión, los instaladores existentes reciben la actualización automáticamente.

La versión de paquete `0.0.2-mantenimiento.2` se presenta al usuario como **0.0.2**.

Los informes PDF se generan en una ventana segura del aplicativo y usan el diálogo de impresión de Windows, donde se puede imprimir o guardar como PDF.

## Seguridad y permisos

El contenedor Electron desactiva Node.js en las vistas, aísla el preload y restringe navegación. La cámara se solicita cuando se usa el lector QR. El instalador no está firmado digitalmente; Windows puede mostrar el aviso habitual de aplicación sin firma.
