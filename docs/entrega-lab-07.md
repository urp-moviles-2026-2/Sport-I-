# LAB-07 – PelotaYa

## Implementación
Se conserva Supabase Auth, Redux, navegación Expo Router y los formularios anteriores. Se amplía el catálogo y el chat Firebase AI Logic. Se incorporan torneos compartidos en Supabase, permisos de administrador, inscripción, llaves, resultados y estadísticas.

## Configuración (una vez por equipo)
1. En Supabase SQL Editor ejecutar `supabase/torneos.sql`. Mantener también la migración anterior `supabase/actividades_privadas.sql` si aún no se aplicó.
2. Crear cuentas mediante Registro. Para asignar administrador, ejecutar en SQL Editor, sustituyendo el correo:
   ```sql
   update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data,'{}'::jsonb) || '{"rol":"admin"}'::jsonb where email='CORREO_ADMIN';
   ```
   Cerrar sesión y volver a entrar. Las cuentas normales son jugadores. No se permite autoasignarse admin.
3. Firebase Console > AI Logic > Comenzar > Gemini Developer API. Para Expo Go, desactivar aplicación obligatoria de App Check en Firebase AI Logic durante el laboratorio; reactivar con proveedor apropiado para producción.
4. En `frontend`, copiar `.env.example` a `.env` y completar valores públicos reales de Supabase y Firebase. No introducir clave de Gemini ni service_role. El modelo predeterminado es el indicado por el profesor; si no existe, elegir un flash-lite disponible.
5. En terminal VS Code: `cd frontend`, `npm ci`, `npx expo start -c`. Escanear QR con Expo Go compatible con el SDK 58 del proyecto. Si LAN falla, `npx expo start --tunnel -c`.

## Pruebas manuales
- Registrar dos o más cuentas, asignar una como admin, verificar que el jugador no puede crear/publicar.
- Admin crea torneo y publica. Jugadores buscan por distrito y registran equipos (2, 4 u 8). Cada capitán puede añadir correos de compañeros registrados con su autorización o nombres de invitados; los invitados no tienen estadísticas vinculadas a una cuenta.
- Admin genera llaves; registra goles y tarjetas, deshace un evento, finaliza partido sin empate. El ganador avanza. Jugador consulta resultados y estadísticas. Actualizar para ver cambios de otros dispositivos.
- Chat: sugerencia inicial, respuesta real de Gemini, seguimiento, solicitud fuera de catálogo, bloqueo de envío vacío/doble, error sin Wi-Fi. Revisar pichangas, perfil y actividades privadas.
- `npm run test:chat`, `node tests/pichangas.cjs`, `npx tsc --noEmit`, `npm run lint`.

## Entrega en GitHub
Copiar archivos modificados a un clon de la rama lab-07, sin sustituir .git ni .env. Revisar cambios de compañeros antes de resolver conflictos. `git status`, `git add frontend/src supabase/torneos.sql docs/entrega-lab-07.md README.md`, `git commit -m "LAB-07: mejoras IA y gestión de torneos"`, `git push origin lab-07`. No integrar a main. Cada integrante debe realizar sus propios commits.

Sub-issue del hilo #25: título `LAB-07 - PelotaYa`; integrantes (nombre, correo, GitHub y aporte real), captura real del chat desde teléfono y enlace a rama lab-07. Cerrar cuando esté completo.

## Alcance y validación
Llaves de eliminación directa, sin empates ni penales, 2/4/8 equipos. Búsqueda por zona escrita, no GPS. No hay edición de resultados finalizados. Los datos de equipos y eventos son visibles para usuarios autenticados en torneos publicados; no se muestran correos. La prueba de chat con proveedor simulado pasó; no se verificó Firebase real, SQL remoto ni Expo Go. La instalación offline no pudo completarse por dependencias no disponibles en caché. No se hicieron commits ni cambios remotos.
