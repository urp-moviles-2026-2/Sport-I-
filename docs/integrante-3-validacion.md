# Integrante 3 — integración y validación

Aplicar sobre la actualización Integrante3_Integracion. No modifica contratos, navegación global, autenticación ni Supabase. Conserva almacenamiento local por cuenta. Los árbitros de otras cuentas no comparten datos en esta demo; la integración remota deberá aplicar autorización por organizador/árbitro asignado, transacciones de finalización y unicidad de movimientos ELO e insignias. El desempate implementado es por penales, contabilizado como victoria/derrota sin sumar goles individuales. Las plantillas son de solo lectura.

Rutas: /competicion, /competicion/estadisticas, /competicion/rankings, /competicion/campeon, /competicion/rendimiento, /competicion/insignias. El panel competitivo contiene equipos, sorteo, llaves por rondas y detalle/registro de partido. Los accesos globales ya incorporados deben coordinarse con integrante 1.

Desde frontend en PowerShell:

```powershell
npx tsc --noEmit
npx tsc --strict --target es2020 --module commonjs --outDir "$env:TEMP\pelotaya-tests" src/features/competicion/repository.ts
node tests/competicion.cjs "$env:TEMP\pelotaya-tests\features\competicion\repository.js"
node tests/competicion-avanzada.cjs "$env:TEMP\pelotaya-tests\features\competicion\repository.js"
npx expo start -c
```

Pruebas locales realizadas: compilación estricta del repositorio y motor; dos suites Node. Pendiente compilación completa y Expo Go/web en el dispositivo. Para ELO e insignias seleccionar el jugador marcado «tu cuenta», del Equipo 1. Completar ambos torneos ganando cinco partidos consecutivos con dicho jugador permite probar la racha. No borrar datos locales para aplicar este parche.
