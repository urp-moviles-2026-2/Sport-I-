# PelotaYa — Comunidad local (patch acelerado)

## Alcance
La sesión, el nombre del perfil, los roles y las solicitudes siguen utilizando Supabase existente. Los grupos, jornadas y avisos se guardan en AsyncStorage por ID de cuenta. No hay sincronización entre dispositivos, invitaciones remotas, notificaciones push ni controles de seguridad remotos para estos datos. El voto MVP es presencial, registrado por el usuario que controla el dispositivo. No cambia el ELO ni las estadísticas oficiales. El sistema competitivo oficial pertenece a otros integrantes y no se modifica.

## Archivos
- `frontend/src/features/comunidad/model.ts`: entidades y reglas puras.
- `frontend/src/features/comunidad/repository.ts`: almacenamiento por usuario, mutaciones serializadas.
- `frontend/src/features/comunidad/ui.tsx`: controles reutilizables.
- `frontend/src/app/comunidad.tsx`: grupos, selección de participantes, jornadas, partidos y MVP.
- `frontend/src/app/notificaciones.tsx`: avisos locales y consulta del estado real de solicitudes.
- `frontend/src/app/_layout.tsx`, `(tabs)/index.tsx`, `(tabs)/perfil.tsx`: acceso protegido y enlaces.
- `frontend/src/ai/funcionalidades.js`, `services/asistente.js`, `screens/ChatScreen.js`: catálogo actualizado y contexto por rol, sin modificar configuración de Firebase.

## Pruebas
Desde `frontend`:
```powershell
npx tsc --noEmit
npm run test:chat
npx tsc --ignoreConfig --strict --target es2022 --module commonjs --outDir .comunidad-test src/features/comunidad/model.ts
node tests/comunidad.cjs .comunidad-test/model.js
Remove-Item .comunidad-test -Recurse -Force
npx expo start -c
```
El ZIP usa TypeScript 6, que requiere `--ignoreConfig` para compilar archivos individuales con un tsconfig presente. Regenera las rutas iniciando Expo antes de tsc si aparece TS2345 por `/comunidad`.

Prueba manual: iniciar sesión como pelotero, abrir Mis grupos y triangulares, crear grupo con 15 nombres distintos, crear triangular 5v5 con regla de 2 goles, iniciar cada uno de los tres partidos y registrar dos goles a un equipo en cada partido. Verificar tabla, goleadores, asistencias y MVP; votar con dos jugadores distintos, comprobar que no se puede repetir voto. Cerrar y reabrir la app, comprobar persistencia y abrir Notificaciones. Crear otro amistoso con 10 jugadores y regla de tiempo, probar pausa y reanudación. Cambiar a organizador, comprobar que desaparece el acceso social y que el asistente indica módulos oficiales pendientes.

## Esquema futuro (propuesta, no ejecutado)
- `social_groups`: id UUID, owner_id, nombre, created_at.
- `social_group_members`: id UUID, group_id, nombre, user_id nullable.
- `social_sessions`: id UUID, group_id, nombre, modalidad, regla, limite, created_at.
- `social_session_teams`, `social_session_players`: plantillas históricas, ID del miembro y nombre snapshot.
- `social_matches`: id, session_id, equipos, estado, restante_ms, vence_en.
- `social_goals`: match_id, scorer_id, assist_id nullable, team_id.
- `social_votes`: session_id, voter_id, candidate_id; unique(session_id,voter_id).
- `notifications`: id, user_id, tipo, titulo, mensaje, referencia_id, leida, created_at.

Los IDs locales no son UUID; al migrar se requiere generar UUID y mantener una tabla de equivalencias. Los nombres de jugadores son etiquetas locales, no identidades verificadas. La API remota debe usar IDs de participantes, autenticación, RLS, validación transaccional de goles y votos, y tiempo de servidor. No trasladar el método `guardar` de documento completo directamente a una tabla pública; reemplazar mutaciones locales con operaciones específicas y atómicas. Las tablas oficiales y contratos compartidos permanecen sin cambios.
