# Mantenimiento SmartFit Beta para Windows

Aplicaci�n de escritorio independiente creada con Electron. Primera versi�n: **Mantenimiento SmartFit Beta 0.0.1**. El rol T�cnico no puede ingresar desde esta aplicaci�n; conserva su acceso habitual desde la web y Android. Los dem�s perfiles se validan contra el mismo inicio de sesi�n de SmartFit.

## Sincronizaci�n

La aplicaci�n usa las vistas de Mantenci�n y el mismo proyecto Supabase que la versi�n web y Android. Los registros que la aplicaci�n guarda en Supabase quedan disponibles en las otras plataformas. No crea una copia local separada de los datos de operaci�n. Las sesiones, preferencias del navegador y cualquier funci�n configurada solo para almacenamiento local pertenecen a cada dispositivo y no se sincronizan por s� solas.

La aplicaci�n requiere conexi�n a Internet para autenticarse y consultar o guardar informaci�n en Supabase. Los recursos de interfaz se incluyen en el instalador para que los archivos de la versi�n est�n disponibles localmente.

## Compilar en Windows

En esta carpeta:

```powershell
npm ci
npm run build
```

El instalador se genera en `dist/`. Se conserva el perfil de usuario al actualizar o desinstalar y volver a instalar.

## Actualizaciones

El aplicativo comprueba versiones al abrirse y cada diez minutos. El aviso permanece visible hasta que se cierre manualmente; si falla la consulta, aparece un botón para reintentar. La descarga es opcional y se instala tras confirmación y reinicio.

Las versiones se publican como Releases beta con canal independiente `mantenimiento`, separado del canal de Cat�logo. Para una nueva versi�n, aumenta `version` en `package.json`, actualiza `package-lock.json` con `npm install --package-lock-only` y publica desde una rama `release/mantenimiento/<version>` cuyo �ltimo segmento coincida exactamente, por ejemplo `release/mantenimiento/0.0.2-mantenimiento.2`. El flujo `mantenimiento-desktop-release.yml` compila en Windows y publica instalador, manifiesto y sumas de verificaci�n. Al publicar una versi�n, los instaladores existentes reciben la actualizaci�n autom�ticamente.

La versión de paquete `0.0.2-mantenimiento.1` se presenta al usuario como **0.0.2**.

## Seguridad y permisos

El contenedor Electron desactiva Node.js en las vistas, a�sla el preload y restringe navegaci�n. La c�mara se solicita cuando se usa el lector QR. El instalador no est� firmado digitalmente; Windows puede mostrar el aviso habitual de aplicaci�n sin firma.

