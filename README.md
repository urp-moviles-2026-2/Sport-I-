# PelotaYa ⚽

**Fútbol amateur, nivel profesional.**

PelotaYa es una aplicación móvil que conecta jugadores, equipos, organizadores y árbitros para digitalizar el fútbol amateur. Integra competiciones oficiales, encuentros privados entre amigos y seguimiento del rendimiento deportivo en una sola plataforma.

![React Native](https://img.shields.io/badge/React_Native-Mobile-61DAFB) ![Expo](https://img.shields.io/badge/Expo-EAS-000020) ![TypeScript](https://img.shields.io/badge/TypeScript-Frontend-3178C6) ![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E)

## Descargar la aplicación

**[Descargar PelotaYa para Android (APK)](https://expo.dev/accounts/diego_cm/projects/frontend/builds/ad802ac6-efda-451f-92fb-d9c9b2be7f1c)**

El enlace abre la página de compilación de Expo EAS proporcionada por el equipo. Si la compilación está disponible, descarga el APK desde dicha página, permite la instalación desde esa fuente cuando Android lo solicite y abre la aplicación. Se necesita Internet para utilizar los servicios remotos.

El APK es exclusivo de Android. En iPhone puede utilizarse Expo Go con el proyecto en ejecución y una versión compatible de Expo. También existe una versión web para facilitar la administración y las demostraciones.

## Índice

- [Problema y propuesta de valor](#problema-y-propuesta-de-valor)
- [Funcionalidades principales](#funcionalidades-principales)
- [Sistema de clasificación](#sistema-de-clasificación)
- [Flujos de uso](#flujos-de-uso)
- [Arquitectura y tecnologías](#arquitectura-y-tecnologías)
- [Instalación para desarrolladores](#instalación-para-desarrolladores)
- [Base de datos y seguridad](#base-de-datos-y-seguridad)
- [Compilación y pruebas](#compilación-y-pruebas)
- [Alcance y limitaciones](#alcance-y-limitaciones)

## Problema y propuesta de valor

En el fútbol amateur, las inscripciones, los sorteos, los resultados y las estadísticas suelen administrarse por separado mediante mensajes, hojas de cálculo o registros manuales. Esto dificulta el seguimiento de una competición y hace que los jugadores pierdan su historial deportivo.

PelotaYa propone centralizar ese ciclo: **formar equipos → inscribirse → competir → registrar resultados → mejorar el rendimiento**.

| Necesidad | Solución de PelotaYa |
| --- | --- |
| Coordinar equipos e inscripciones | Plantillas, invitaciones y solicitudes de inscripción centralizadas. |
| Administrar campeonatos | Panel de gestión, aprobación de participantes y llaves de eliminación directa. |
| Registrar resultados | Arbitraje digital con marcador, cronómetro y acontecimientos del partido. |
| Conocer el rendimiento | Clasificación ELO, estadísticas, rankings y reconocimientos. |
| Organizar fútbol entre amigos | Grupos privados, triangulares, reglas configurables y votación MVP. |

Su valor diferenciado es combinar la gestión competitiva con la comunidad y la progresión deportiva, manteniendo separados los resultados oficiales y recreativos.

## Funcionalidades principales

### Pelotero

- Registro e inicio de sesión; perfil editable con fotografía y zona de juego.
- Exploración de torneos, consulta de información e inscripciones como capitán.
- Creación de equipos permanentes, gestión de jugadores, dorsales e invitaciones.
- Pertenencia a uno o varios equipos; transferencia de capitanía.
- Consulta del estado de las inscripciones y del historial deportivo.
- Estadísticas oficiales: partidos, goles, asistencias, victorias y títulos.
- Clasificación ELO, rankings e insignias.
- Creación de grupos privados y jornadas entre amigos.
- Solicitud de autorización para convertirse en organizador y cambio de rol una vez autorizado.

### Organizador

- Creación, edición y publicación de torneos de fútbol 5 y 7.
- Configuración de modalidad, cupos, fechas, ubicación, precio informativo, premio y reglas.
- Administración de inscripciones: aprobación, rechazo y cierre.
- Sorteo de llaves de eliminación directa e inicio del campeonato.
- Asignación de árbitros a encuentros específicos.
- Consulta de partidos, marcadores y resultados registrados.
- Cuadro de honor: campeón, capitán, subcampeón, MVP, goleador y asistidor.
- Estadísticas de cada competición y administración centralizada del torneo seleccionado.

### Árbitro

El arbitraje es una autorización por partido, no un tercer rol permanente. Un usuario registrado puede recibir una asignación del organizador mediante su correo electrónico.

- Consulta de partidos asignados y acceso desde las notificaciones internas o Estadísticas.
- Registro de participantes, goles, asistencias y tarjetas.
- Cronómetro persistente, pausa, reanudación, descanso y segundo tiempo.
- Finalización del encuentro y desempate por penales cuando corresponda.
- Consulta compartida del resultado por el organizador mediante actualizaciones periódicas.

### Comunidad privada

Pensada para grupos de amigos que practican fútbol con regularidad, independientemente de los campeonatos oficiales.

- Creación de grupos y registro de integrantes.
- Jornadas de fútbol 5, 6 y 7, partidos y triangulares.
- Selección de participantes y distribución de equipos.
- Reglas configurables, incluyendo duración y modalidad de dos goles para ganar.
- Modo cancha con cronómetro, marcador, goles y asistencias.
- Tabla de posiciones, historial, rankings y votación presencial del MVP.
- Clasificación privada independiente para cada grupo.

### Funcionalidades complementarias

- Notificaciones internas y estados de lectura.
- Asistente de inteligencia artificial Gemini, orientado a las funciones del rol activo.
- Selección de distrito para priorizar torneos de la zona, sin depender de GPS.
- Navegación diferenciada según el rol y diseño deportivo oscuro con acentos verde lima.

## Sistema de clasificación

PelotaYa utiliza dos clasificaciones independientes, presentadas en una escala de **1 a 10**.

| División | Nivel mostrado |
| --- | --- |
| Bronce | 1 a menos de 3 |
| Plata | 3 a menos de 5 |
| Oro | 5 a menos de 7 |
| Diamante | 7 a menos de 9 |
| Pelotero | 9 a 10 |

### ELO global (oficial)

Representa el desempeño en partidos de torneos oficiales. El cálculo interno conserva el ELO del servidor, con valor inicial de 1000. La interfaz convierte ese valor a la escala deportiva mediante `max(1, min(10, 1 + (ELO - 1000) / 100))`.

El resultado y la expectativa de victoria frente al rival influyen en el cambio del puntaje. Los goles, asistencias y reconocimientos se registran como estadísticas adicionales; no deben confundirse con el cálculo ELO. Los invitados sin cuenta no reciben ELO oficial personal.

### ELO privado (amigos)

Se calcula por grupo a partir de los partidos privados finalizados. Cada integrante comienza con un valor interno de 1000 y el cálculo considera los resultados y la fuerza relativa de los equipos. Se presenta con la misma escala y divisiones, pero no altera el ELO global.

En esta versión, los integrantes privados se identifican por nombre dentro del grupo; su clasificación no se vincula automáticamente con una cuenta oficial.

## Flujos de uso

### Campeonato oficial

1. El organizador crea y publica el torneo.
2. El capitán ingresa como pelotero, selecciona el campeonato, elige su equipo y confirma la plantilla.
3. El organizador aprueba las inscripciones, las cierra y genera las llaves.
4. Inicia el campeonato y asigna al árbitro mediante su correo registrado.
5. El árbitro inicia sesión como pelotero y accede a **Estadísticas → Mis partidos como árbitro**, o a la notificación interna de asignación.
6. Registra participantes, tiempo y acontecimientos; finaliza el partido.
7. Los resultados permiten avanzar las llaves y determinar el campeón, las estadísticas y los reconocimientos.

### Triangular privado

1. Entrar a **Comunidad** y crear o seleccionar un grupo.
2. Crear una jornada, seleccionar quince jugadores para fútbol 5 y distribuir tres equipos.
3. Configurar las reglas e iniciar el modo cancha.
4. Registrar los acontecimientos y completar los encuentros.
5. Consultar las posiciones, votar por el MVP y revisar la clasificación privada.

## Arquitectura y tecnologías

| Componente | Tecnología y responsabilidad |
| --- | --- |
| Interfaz móvil y web | React Native, Expo, Expo Router y TypeScript. |
| Estado y formularios | React, Redux Toolkit, React Hook Form y Zod. |
| Backend | Supabase y PostgreSQL; funciones RPC para operaciones de negocio. |
| Identidad y permisos | Supabase Auth y políticas Row Level Security (RLS). |
| Archivos | Supabase Storage para fotografías de perfil. |
| Asistente inteligente | Firebase AI Logic y Gemini. |
| Distribución | Expo Application Services (EAS Build). |

La aplicación utiliza repositorios y contratos compartidos para separar las pantallas de la lógica de acceso a datos. Los repositorios locales se conservan para pruebas; los flujos remotos utilizan Supabase.

```text
Sport-I-/
├── frontend/
│   ├── assets/              # Recursos visuales
│   ├── src/
│   │   ├── app/             # Pantallas y rutas Expo Router
│   │   ├── components/      # Componentes reutilizables
│   │   ├── contracts/       # Tipos y contratos de repositorios
│   │   ├── features/        # Equipos, torneos, competición y comunidad
│   │   └── services/        # Integración con servicios
│   ├── tests/               # Pruebas automatizadas
│   ├── app.json
│   └── package.json
└── supabase/
    └── migrations/          # Esquema, seguridad y RPC
```

## Instalación para desarrolladores

### Requisitos

- Git, Node.js compatible con el SDK de Expo del repositorio y npm.
- Expo Go compatible o un dispositivo/emulador Android; navegador para web.
- Acceso autorizado al proyecto Supabase y configuración pública de Firebase.

```bash
git clone https://github.com/urp-moviles-2026-2/Sport-I-.git
cd Sport-I-
git switch demo_final
cd frontend
npm ci
```

Crear `frontend/.env` con los valores públicos del entorno correspondiente:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_APP_ID=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_GEMINI_MODEL=
```

No publicar `.env`, contraseñas, claves administrativas ni `service_role`. Las variables `EXPO_PUBLIC_*` son accesibles desde la aplicación compilada y no deben contener secretos.

```bash
npx expo start -c
```

Escanear el QR con Expo Go o pulsar `w` para abrir la versión web. Si la red local impide la conexión, utilizar `npx expo start --tunnel`.

## Base de datos y seguridad

El esquema contempla usuarios y roles, equipos e invitaciones, torneos e inscripciones, plantillas oficiales, partidos, acontecimientos, movimientos ELO, insignias, grupos privados, jornadas y notificaciones.

Para un entorno nuevo, aplicar las migraciones numeradas 001–015 disponibles en el repositorio en su orden correspondiente, utilizando la versión corregida de cada migración. Revisar los requisitos y el estado de la base antes de aplicarlas. Para conectarse al entorno compartido existente, **no es necesario volver a ejecutar las migraciones** si ya están instaladas.

Las operaciones sensibles se validan mediante RPC y permisos del servidor. RLS restringe el acceso a los datos. La autorización del organizador y la asignación arbitral no dependen únicamente de ocultar botones en la interfaz.

Los scripts de preparación de escenarios de exposición son datos ficticios de prueba, no migraciones permanentes. No ejecutarlos en una base productiva sin autorización.

## Compilación y pruebas

### Generar APK con EAS

Configurar un perfil `preview` en `frontend/eas.json` con `distribution: internal`, `environment: preview` y `android.buildType: apk`. Registrar las variables públicas correspondientes en el entorno de EAS.

```bash
cd frontend
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

El mismo APK puede instalarse en varios dispositivos Android. Cada integrante debe iniciar sesión con su propia cuenta. Si todos utilizan el mismo backend y tienen Internet, comparten los datos de la competición sin necesidad de estar en la misma red local. Expo Go, en cambio, requiere que el servidor de desarrollo esté accesible.

### Validación

Desde `frontend`, con las dependencias instaladas y los tipos de Expo Router generados:

```bash
npx tsc --noEmit
npm run lint
node tests/integracion-local.cjs
node tests/integracion-remota-adaptadores.cjs
node tests/reloj-oficial.cjs
node tests/niveles-demo.cjs
node tests/chat.cjs
```

Las pruebas locales y simuladas no sustituyen la validación de extremo a extremo contra Supabase. Verificar inscripción, arbitraje entre cuentas, cronómetro, finalización, ELO y comunidad en dispositivos reales.

## Alcance y limitaciones

- El motor competitivo oficial utiliza eliminación directa y desempate por penales; no contempla volver a sortear llaves ya generadas.
- La clasificación privada es independiente por grupo y la votación MVP privada es presencial.
- Las notificaciones son internas, no push; pueden requerir actualizar la pantalla.
- La consulta de marcadores entre dispositivos utiliza actualización periódica, no una garantía de sincronización instantánea.
- La selección de distrito no es un mapa GPS. Las fotografías de torneos son genéricas y el catálogo de pichangas públicas contiene ejemplos ilustrativos.
- Google, Apple y recuperación de contraseña se incluyeron como interfaces de demostración; no deben considerarse integraciones operativas completas sin su configuración y validación.
- El arbitraje remoto requiere que las migraciones correspondientes estén instaladas y que el usuario esté asignado al partido.

## Proyecto académico

Desarrollado como proyecto final del curso **Sistemas Móviles y Plataformas Menores**, Ingeniería Informática, Universidad Ricardo Palma (2026-II), por un equipo de tres integrantes.

**Repositorio:** [Sport-I-](https://github.com/urp-moviles-2026-2/Sport-I-) · **Rama de entrega:** `demo_final`

---

**PelotaYa — Organiza. Compite. Comparte. Mejora.**
