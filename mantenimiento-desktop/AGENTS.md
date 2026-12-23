# Mantenimiento SmartFit para Windows

Aplica las reglas generales del [`../AGENTS.md`](../AGENTS.md). El ejecutable empaqueta las vistas web con `preparar.cjs`; no mantengas una implementación distinta para los informes si ya existe una compartida.

- Al generar PDF Full, optimiza las copias de las fotografías incrustadas al exportar y conserva los originales. Respeta orientación, proporción y legibilidad, elimina metadatos y apunta a 180 KiB por foto.
- Conserva el contenido y formato acordados de PDF Full y PDF Lite. No cambies visualmente las vistas al optimizar informes.
- Tras confirmar un guardado remoto muestra exactamente «Vista guardada exitosamente.» con el mensaje propio acordado, sin encabezado de dominio. Los borradores pendientes no cuentan como guardados en Supabase.
- Comprueba el paquete de Windows y el tamaño de un PDF equivalente después de cualquier cambio de exportación.

## Kilometraje y solicitud de repuestos

- Aplica la sección «Kilometraje y solicitudes de repuestos (Mantención)» del [`../AGENTS.md`](../AGENTS.md). Administración y el Supervisor asignado pueden modificar o eliminar kilometraje; el Técnico queda como responsable original y no recibe permisos de gestión por esta regla.
- Para editar un registro existente usa `PATCH` al ID remoto, preserva el registrador y guarda el último modificador por separado. Para altas, el `registered_by` remoto debe ser el actor autenticado; el técnico responsable se conserva en sus campos propios.
- Confirma la eliminación con una fila devuelta por Supabase. Si queda pendiente o RLS la rechaza, no presentes el borrado como exitoso.
- Comprueba los recursos web empaquetados con la fuente actual de Mantención y conserva la ruta funcional de solicitud de repuestos. No empaquetes, enlaces ni publiques Catálogo desde este flujo.

