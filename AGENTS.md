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

