# PelotaYa - Módulo de Equipos y Torneos

## 1. Información general

- **Proyecto:** PelotaYa (Sport-I)
- **Curso:** Desarrollo de Aplicaciones Móviles
- **Universidad:** Universidad Ricardo Palma
- **Periodo académico:** 2026-II
- **Responsable:** Integrante 2
- **Módulo:** Equipos y Torneos
- **Rama de desarrollo:** `feat/equipos-torneos`
- **Rama de integración:** `proyecto-final`

## 2. Descripción del módulo

PelotaYa es una plataforma orientada a digitalizar, medir y profesionalizar el deporte amateur e informal en el Perú, convirtiendo las actividades deportivas tradicionales en un ecosistema de datos, equipos, torneos y rendimiento deportivo.

El módulo de Equipos y Torneos permite gestionar equipos permanentes, administrar jugadores, generar invitaciones y organizar competiciones deportivas de fútbol 5 y fútbol 7.

Su implementación busca facilitar la participación de jugadores registrados e invitados, así como proporcionar herramientas de organización y control de inscripciones.

## 3. Objetivos

### 3.1. Objetivo general

Implementar un módulo funcional para la creación, administración y participación de equipos en torneos deportivos, utilizando una arquitectura modular y contratos compartidos.

### 3.2. Objetivos específicos

- Permitir la creación y administración de equipos permanentes.
- Gestionar jugadores registrados e invitados.
- Implementar invitaciones mediante códigos.
- Permitir la transferencia de capitanía.
- Facilitar la creación y publicación de torneos.
- Gestionar las inscripciones de equipos.
- Validar las plantillas de jugadores participantes.
- Proporcionar información al módulo de competición.
- Mantener la persistencia local de los datos.
- Facilitar la integración posterior con Supabase.

## 4. Tecnologías utilizadas

| Tecnología    | Aplicación                           |
| ------------- | ------------------------------------ |
| React Native  | Desarrollo de interfaces móviles     |
| Expo          | Ejecución y pruebas de la aplicación |
| Expo Router   | Navegación entre pantallas           |
| TypeScript    | Tipado y validación del código       |
| AsyncStorage  | Persistencia local de datos          |
| Supabase Auth | Servicio de autenticación existente  |
| Git           | Control de versiones                 |
| GitHub        | Repositorio y trabajo colaborativo   |

## 5. Arquitectura del módulo

El módulo utiliza una arquitectura organizada por funcionalidades, separando las interfaces de usuario, los contratos, los repositorios y la persistencia de datos.

### 5.1. Flujo de comunicación

    Pantallas de usuario
            |
            v
    Hooks de acceso al repositorio
            |
            v
    Contratos compartidos
            |
            v
    Repositorios locales
            |
            v
    Base de datos local
            |
            v
    AsyncStorage

Las pantallas no acceden directamente a AsyncStorage ni a las tablas de Supabase.

Las operaciones se realizan mediante repositorios, permitiendo sustituir posteriormente la implementación local por una implementación remota sin modificar innecesariamente las interfaces de usuario.

### 5.2. Estructura de archivos

    frontend/src/
    |
    |-- contracts/
    |   |-- pelotaya.ts
    |   |-- repositories.ts
    |
    |-- features/
    |   |-- shared/
    |   |   |-- localStorage.ts
    |   |   |-- localDatabase.ts
    |   |
    |   |-- equipos/
    |   |   |-- components/
    |   |   |-- hooks/
    |   |   |-- screens/
    |   |   |-- mockRepository.ts
    |   |   |-- repository.ts
    |   |
    |   |-- torneos/
    |       |-- components/
    |       |   |-- TorneoForm.tsx
    |       |-- hooks/
    |       |-- screens/
    |       |-- mockRepository.ts
    |       |-- repository.ts
    |
    |-- app/
        |-- equipos/
        |-- explorar-torneos/
        |-- gestion-torneos/

## 6. Módulo de equipos

### 6.1. Funcionalidades implementadas

- Listado de equipos del usuario.
- Creación de equipos permanentes.
- Asignación automática del creador como capitán.
- Selección de modalidad de fútbol 5 o fútbol 7.
- Búsqueda de equipos por nombre.
- Filtrado por modalidad.
- Visualización del detalle del equipo.
- Visualización de integrantes activos.
- Registro de jugadores invitados.
- Validación de dorsales duplicados.
- Expulsión y reincorporación de jugadores.
- Edición del nombre del equipo.
- Edición del escudo mediante URL.
- Generación de códigos de invitación.
- Compartición de invitaciones mediante el menú nativo.
- Revocación de invitaciones.
- Historial de invitaciones.
- Incorporación mediante código de invitación.
- Solicitud y respuesta de transferencia de capitanía.
- Visualización del progreso de la plantilla.

### 6.2. Reglas de negocio

1. Un usuario autenticado puede crear un equipo.
2. El creador del equipo se convierte automáticamente en capitán.
3. Un equipo pertenece a una modalidad de fútbol 5 o fútbol 7.
4. La modalidad permanece fija después de la creación.
5. Un usuario puede pertenecer a diferentes equipos.
6. Solo el capitán puede editar y administrar su equipo.
7. Los jugadores invitados pueden participar sin disponer de una cuenta.
8. Los dorsales deben encontrarse entre 1 y 99.
9. No se permiten dorsales duplicados entre integrantes activos.
10. El capitán no puede expulsarse a sí mismo.
11. Las invitaciones pueden ser utilizadas, revocadas o expirar.
12. Los códigos generados tienen una vigencia de siete días y un uso.
13. La transferencia de capitanía requiere la aceptación del nuevo capitán.
14. El nuevo capitán debe ser un integrante activo y registrado.
15. La modificación de un equipo no altera las plantillas históricas de los torneos.

### 6.3. Rutas implementadas

| Ruta                       | Funcionalidad                 |
| -------------------------- | ----------------------------- |
| `/equipos`                 | Listado de equipos            |
| `/equipos/crear`           | Creación de equipos           |
| `/equipos/[id]`            | Detalle del equipo            |
| `/equipos/agregar-jugador` | Registro de jugador invitado  |
| `/equipos/invitaciones`    | Gestión de invitaciones       |
| `/equipos/unirse`          | Incorporación mediante código |
| `/equipos/editar`          | Edición del equipo            |
| `/equipos/capitania`       | Transferencia de capitanía    |

Total: 8 pantallas.

## 7. Módulo de torneos

### 7.1. Funcionalidades del jugador

- Exploración de torneos disponibles.
- Búsqueda por nombre y ubicación.
- Filtrado por modalidad deportiva.
- Visualización del detalle del torneo.
- Consulta de fechas, premios y reglamento.
- Consulta del costo de inscripción.
- Selección de equipos compatibles.
- Selección de jugadores titulares y suplentes.
- Registro de solicitudes de inscripción.
- Consulta del estado de inscripción.
- Visualización de equipos confirmados.

### 7.2. Funcionalidades del organizador

- Listado de torneos propios.
- Creación de torneos.
- Edición de torneos en estado borrador.
- Publicación de torneos.
- Configuración de modalidad deportiva.
- Configuración de cantidad máxima de equipos.
- Configuración de duración de partidos.
- Configuración de cantidad máxima de suplentes.
- Configuración de reglas de desempate.
- Registro de ubicación y fechas.
- Registro de premios y reglamento.
- Gestión de solicitudes de inscripción.
- Aprobación y rechazo de inscripciones.
- Consulta de equipos confirmados.
- Cierre de inscripciones.

### 7.3. Configuración de torneos

| Parámetro                  | Valores admitidos                            |
| -------------------------- | -------------------------------------------- |
| Modalidad                  | Fútbol 5 o fútbol 7                          |
| Formato                    | Eliminación directa                          |
| Cantidad máxima de equipos | 4, 8, 16 o 32                                |
| Desempate                  | Penales, tiempo extra o gol de oro           |
| Duración                   | Configurable en minutos                      |
| Suplentes                  | Cantidad configurable                        |
| Precio                     | Importe informativo                          |
| Ubicación                  | Distrito, dirección y coordenadas opcionales |
| Premio                     | Configurable                                 |
| Reglamento                 | Configurable                                 |

El precio de inscripción tiene carácter informativo. El módulo no realiza transacciones económicas.

### 7.4. Reglas de negocio

1. Solo un usuario autorizado puede crear y administrar torneos.
2. Todo torneo nuevo se crea en estado borrador.
3. El organizador puede editar un torneo mientras se encuentre en estado borrador.
4. Un torneo debe publicarse antes de recibir inscripciones.
5. Solo el capitán puede inscribir su equipo.
6. La modalidad del equipo debe coincidir con la modalidad del torneo.
7. La cantidad de titulares debe coincidir con la modalidad.
8. La cantidad de suplentes no puede superar el máximo configurado.
9. Solo pueden seleccionarse integrantes activos del equipo.
10. No se permiten inscripciones duplicadas activas del mismo equipo.
11. Un jugador registrado no puede representar a dos equipos con inscripciones pendientes o aprobadas dentro del mismo torneo.
12. Las inscripciones requieren aprobación del organizador.
13. Solo los equipos aprobados pueden participar en la competición.
14. No se puede superar la cantidad máxima de equipos aprobados.
15. La plantilla inscrita se almacena como una copia independiente del equipo original.
16. No se permiten nuevas inscripciones después del cierre.
17. La gestión de inscripciones se restringe cuando comienza el torneo.

### 7.5. Estados del torneo

| Estado                   | Descripción                              |
| ------------------------ | ---------------------------------------- |
| `borrador`               | Torneo creado y pendiente de publicación |
| `inscripciones_abiertas` | Permite registrar equipos                |
| `inscripciones_cerradas` | No permite nuevas inscripciones          |
| `llaves_generadas`       | Llaves de competición generadas          |
| `en_competicion`         | Competición en desarrollo                |
| `finalizado`             | Competición concluida                    |
| `cancelado`              | Torneo cancelado                         |

El módulo del integrante 2 administra principalmente la creación, publicación, inscripción y cierre de inscripciones.

La generación de llaves, ejecución de partidos y finalización de la competición corresponden al módulo del integrante 3.

### 7.6. Estados de inscripción

| Estado      | Descripción                     |
| ----------- | ------------------------------- |
| `pendiente` | Solicitud registrada            |
| `aprobada`  | Equipo autorizado para competir |
| `rechazada` | Solicitud no aceptada           |

### 7.7. Rutas implementadas

| Ruta                             | Funcionalidad                        |
| -------------------------------- | ------------------------------------ |
| `/explorar-torneos`              | Exploración de torneos               |
| `/explorar-torneos/[id]`         | Detalle del torneo                   |
| `/explorar-torneos/inscribir`    | Inscripción y selección de plantilla |
| `/gestion-torneos`               | Panel del organizador                |
| `/gestion-torneos/crear`         | Creación de torneo                   |
| `/gestion-torneos/editar`        | Edición de torneo                    |
| `/gestion-torneos/inscripciones` | Gestión de inscripciones             |
| `/gestion-torneos/confirmados`   | Equipos confirmados                  |

Total: 8 pantallas.

## 8. Contratos compartidos

El módulo utiliza los contratos oficiales del proyecto:

- `frontend/src/contracts/pelotaya.ts`
- `frontend/src/contracts/repositories.ts`

Estos archivos permiten mantener una estructura de datos común entre los integrantes del proyecto.

### 8.1. Entidades principales

| Entidad                | Responsabilidad                                  |
| ---------------------- | ------------------------------------------------ |
| PerfilUsuario          | Información básica del usuario                   |
| Jugador                | Representación del jugador registrado o invitado |
| Equipo                 | Información general del equipo                   |
| EquipoDetalle          | Equipo con sus integrantes                       |
| IntegranteEquipo       | Relación entre equipo y jugador                  |
| InvitacionEquipo       | Invitaciones de incorporación                    |
| TransferenciaCapitania | Solicitudes de cambio de capitán                 |
| Torneo                 | Configuración de la competición                  |
| Inscripcion            | Registro de participación del equipo             |
| InscripcionDetalle     | Inscripción con plantilla de jugadores           |
| ParticipanteTorneo     | Jugador inscrito en una competición              |
| Notificacion           | Información de eventos relevantes                |

## 9. Repositorio de equipos

Archivo:

`frontend/src/features/equipos/mockRepository.ts`

### 9.1. Operaciones del contrato oficial

| Método                | Descripción                                 |
| --------------------- | ------------------------------------------- |
| `listarMisEquipos`    | Obtiene los equipos del usuario             |
| `obtenerEquipo`       | Obtiene el detalle del equipo               |
| `crearEquipo`         | Registra un nuevo equipo                    |
| `agregarInvitado`     | Incorpora un jugador invitado               |
| `expulsarIntegrante`  | Desactiva la participación de un integrante |
| `generarInvitacion`   | Genera un código de invitación              |
| `validarInvitacion`   | Comprueba la validez de un código           |
| `aceptarInvitacion`   | Incorpora un usuario registrado             |
| `aceptarComoInvitado` | Incorpora un jugador invitado               |
| `revocarInvitacion`   | Invalida una invitación                     |

### 9.2. Operaciones extendidas

| Método                            | Descripción                          |
| --------------------------------- | ------------------------------------ |
| `editarEquipo`                    | Actualiza nombre y escudo            |
| `listarInvitaciones`              | Obtiene el historial de invitaciones |
| `solicitarTransferenciaCapitania` | Solicita un cambio de capitán        |
| `listarTransferenciasCapitania`   | Consulta las transferencias          |
| `responderTransferenciaCapitania` | Acepta o rechaza una transferencia   |

Las operaciones adicionales se implementaron mediante una interfaz extendida, sin modificar los contratos oficiales compartidos.

La búsqueda e incorporación directa de jugadores registrados requiere una operación adicional y su coordinación con el módulo de usuarios. Actualmente se contempla su incorporación mediante invitaciones.

## 10. Repositorio de torneos

Archivo:

`frontend/src/features/torneos/mockRepository.ts`

| Método                      | Descripción                         |
| --------------------------- | ----------------------------------- |
| `listarTorneosDisponibles`  | Consulta torneos abiertos           |
| `listarMisTorneos`          | Consulta torneos del organizador    |
| `obtenerTorneo`             | Obtiene el detalle del torneo       |
| `crearTorneo`               | Registra un torneo en borrador      |
| `editarTorneo`              | Modifica un torneo en borrador      |
| `publicarTorneo`            | Abre las inscripciones              |
| `cerrarInscripciones`       | Finaliza el periodo de inscripción  |
| `inscribirEquipo`           | Registra un equipo y su plantilla   |
| `listarInscripciones`       | Consulta solicitudes de inscripción |
| `aprobarInscripcion`        | Aprueba la participación del equipo |
| `rechazarInscripcion`       | Rechaza una solicitud               |
| `obtenerEquiposConfirmados` | Obtiene las inscripciones aprobadas |

La operación `editarTorneo` se incorpora mediante una extensión del contrato oficial.

## 11. Persistencia local

La implementación utiliza AsyncStorage para conservar los datos después de cerrar y volver a abrir la aplicación.

Archivos responsables:

- `frontend/src/features/shared/localStorage.ts`
- `frontend/src/features/shared/localDatabase.ts`

La base de datos local almacena:

- Usuarios.
- Equipos.
- Jugadores.
- Integrantes.
- Invitaciones.
- Transferencias de capitanía.
- Torneos.
- Inscripciones.
- Notificaciones.

Los registros utilizan identificadores de tipo string con formato compatible con UUID.

Las fechas se almacenan en formato ISO.

Las operaciones de modificación de la base local se procesan de forma serializada para reducir conflictos entre escrituras.

El almacenamiento utiliza el espacio de nombres:

    @pelotaya/integrante2/v1/

Esta implementación corresponde a una capa de persistencia local de desarrollo y pruebas.

No constituye una base de datos centralizada ni proporciona sincronización entre dispositivos.

## 12. Integración con autenticación

El módulo reutiliza el contexto de sesión existente:

`frontend/src/context/SesionContext.tsx`

El usuario autenticado proporciona la información necesaria para identificar al creador del equipo, al capitán y al organizador.

Los hooks responsables son:

- `useEquiposRepository`
- `useTorneosRepository`

No se modifica el servicio de autenticación existente.

### 12.1. Permisos del organizador

Durante el desarrollo local se utiliza provisionalmente la condición:

    usuario.rol === 'admin'

Esta condición permite habilitar las funcionalidades del organizador utilizando los roles disponibles en la implementación actual.

La integración definitiva debe utilizar los permisos y roles establecidos por el módulo de usuarios, incluyendo `rolActivo` y `puedeOrganizar`.

Las validaciones locales no sustituyen las políticas de seguridad de Supabase.

## 13. Diseño de interfaces

Las interfaces mantienen una identidad visual deportiva coherente con PelotaYa.

Características:

- Fondos oscuros.
- Color verde lima para acciones principales.
- Tarjetas de información.
- Indicadores de progreso.
- Formularios validados.
- Estados de carga.
- Estados vacíos.
- Mensajes de error.
- Confirmaciones de operaciones.
- Componentes reutilizables.
- Navegación interna entre pantallas.

La implementación reutiliza componentes existentes del proyecto, como `PrimaryButton`, y mantiene estilos específicos dentro de sus funcionalidades.

## 14. Pruebas funcionales

### 14.1. Pruebas del módulo de equipos

| ID    | Prueba                               | Resultado |
| ----- | ------------------------------------ | --------- |
| EQ-01 | Acceder al módulo de equipos         | Aprobado  |
| EQ-02 | Crear un equipo                      | Aprobado  |
| EQ-03 | Asignar automáticamente al capitán   | Aprobado  |
| EQ-04 | Visualizar el detalle del equipo     | Aprobado  |
| EQ-05 | Agregar jugadores invitados          | Aprobado  |
| EQ-06 | Completar plantilla de fútbol 5      | Aprobado  |
| EQ-07 | Generar código de invitación         | Aprobado  |
| EQ-08 | Abrir menú para compartir invitación | Aprobado  |
| EQ-09 | Revocar invitación                   | Aprobado  |
| EQ-10 | Editar nombre del equipo             | Aprobado  |
| EQ-11 | Validar dorsal duplicado             | Aprobado  |
| EQ-12 | Expulsar integrante                  | Aprobado  |
| EQ-13 | Reincorporar jugador                 | Aprobado  |
| EQ-14 | Filtrar equipos por modalidad        | Aprobado  |
| EQ-15 | Buscar equipos por nombre            | Aprobado  |
| EQ-16 | Verificar persistencia de equipos    | Aprobado  |
| EQ-17 | Editar escudo mediante URL           | Aprobado  |
| EQ-18 | Aceptar invitación con otra cuenta   | Pendiente |
| EQ-19 | Transferir capitanía                 | Pendiente |

Resumen:

- Pruebas realizadas satisfactoriamente: 17.
- Pruebas pendientes: 2.
- Total de pruebas definidas: 19.
- Porcentaje de pruebas aprobadas: 89.47 %.

Las pruebas pendientes requieren una segunda cuenta autenticada.

### 14.2. Pruebas del módulo de torneos

| ID    | Prueba                              | Resultado |
| ----- | ----------------------------------- | --------- |
| TR-01 | Acceder a la exploración de torneos | Aprobado  |
| TR-02 | Crear torneo                        | Pendiente |
| TR-03 | Editar torneo                       | Pendiente |
| TR-04 | Publicar torneo                     | Pendiente |
| TR-05 | Inscribir equipo                    | Pendiente |
| TR-06 | Seleccionar titulares y suplentes   | Pendiente |
| TR-07 | Aprobar inscripción                 | Pendiente |
| TR-08 | Rechazar inscripción                | Pendiente |
| TR-09 | Visualizar equipos confirmados      | Pendiente |
| TR-10 | Cerrar inscripciones                | Pendiente |

Las funcionalidades se encuentran implementadas, pero su validación integral requiere una cuenta autorizada como organizador y la generación de datos de prueba.

### 14.3. Validación técnica

Comando ejecutado desde el directorio frontend:

    npx tsc --noEmit

Resultado: ejecución sin errores de TypeScript en el entorno local al 4 de diciembre de 2026.

La validación incluye una corrección local preexistente en `src/app/crear.tsx`, pendiente de coordinación con el responsable de dicho archivo.

## 15. Evidencias

Las pruebas funcionales se realizaron utilizando Expo Go.

Equipo utilizado durante las pruebas:

- Nombre inicial: Los Galácticos FC.
- Nombre actualizado: Los Galácticos Perú FC.
- Modalidad: Fútbol 5.
- Plantilla: cinco jugadores.
- Jugadores registrados: uno.
- Jugadores invitados: cuatro.

Evidencias obtenidas:

1. Listado inicial de equipos.
2. Creación de equipo.
3. Visualización del capitán.
4. Incorporación de jugadores invitados.
5. Plantilla completa.
6. Generación de código de invitación.
7. Menú nativo de compartición.
8. Revocación de invitación.
9. Edición del nombre del equipo.
10. Exploración de torneos.
11. Persistencia de datos después del reinicio.
12. Visualización del escudo actualizado.

Las capturas deben adjuntarse al conjunto de evidencias de la entrega final.

## 16. Integración con el módulo de usuarios

Responsable: Integrante 1.

Se requiere coordinar:

- Autenticación definitiva.
- Identificación del usuario.
- Permisos del organizador.
- Gestión de perfiles.
- Incorporación directa de jugadores registrados.
- Persistencia remota de equipos y torneos.
- Validación de permisos mediante políticas de seguridad.
- Navegación principal.
- Protección de las nuevas rutas.
- Integración de notificaciones.

Los repositorios locales deben sustituirse o adaptarse a los repositorios conectados con Supabase, respetando los contratos compartidos.

## 17. Integración con el módulo de competición

Responsable: Integrante 3.

El módulo de competición debe consumir los equipos aprobados mediante:

    obtenerEquiposConfirmados(tournamentId)

Esta operación devuelve las inscripciones aprobadas y sus respectivas plantillas.

### 17.1. Información del equipo inscrito

- Identificador de inscripción.
- Identificador del torneo.
- Identificador del equipo.
- Nombre del equipo.
- Escudo.
- Modalidad.
- Estado de inscripción.
- Plantilla oficial.

### 17.2. Información de los participantes

- Identificador del participante.
- Identificador de inscripción.
- Identificador del jugador.
- Identificador de usuario, cuando corresponda.
- Nombre del jugador.
- Dorsal.
- Condición de titular o suplente.

La plantilla inscrita debe utilizarse como referencia para la generación de llaves, registro de partidos y estadísticas.

No se debe reemplazar la plantilla oficial por la lista actual de integrantes del equipo, debido a que esta última puede modificarse posteriormente.

### 17.3. Responsabilidades del módulo de competición

- Generación de llaves.
- Programación de partidos.
- Registro de resultados.
- Avance de equipos.
- Estadísticas deportivas.
- Determinación del campeón.
- Actualización de estados de competición.

La comunicación definitiva entre ambos módulos requiere una fuente de datos compartida.

## 18. Control de versiones

Rama:

    feat/equipos-torneos

Principales commits:

| Commit    | Descripción                                          |
| --------- | ---------------------------------------------------- |
| `50bc776` | Incorporación de contratos compartidos               |
| `8c10f19` | Repositorio local y almacenamiento persistente       |
| `fc9127e` | Integración de sesión, listado y creación de equipos |
| `90e9bd2` | Detalle, jugadores e invitaciones                    |
| `acf6eae` | Edición, invitaciones y transferencia de capitanía   |
| `9857494` | Ingreso por código, edición e historial              |
| `0b1cbb0` | Repositorio de torneos y reglas de inscripción       |
| `3842a3f` | Sesión y permisos de organizador                     |
| `2e8c41b` | Exploración, detalle y panel del organizador         |
| `ac2f4cb` | Formularios de creación y edición                    |
| `2bd5667` | Inscripción de equipos y selección de plantilla      |
| `8d4c3cb` | Gestión de inscripciones y equipos confirmados       |

La rama se encuentra publicada en GitHub.

La integración en `proyecto-final` debe ser realizada por el responsable de la integración general del proyecto.

## 19. Instrucciones de ejecución

Desde la raíz del repositorio:

    git fetch origin
    git switch feat/equipos-torneos
    git pull origin feat/equipos-torneos

Ingresar al frontend:

    cd frontend
    npm ci

Configurar las variables de entorno de acuerdo con las instrucciones del proyecto y las credenciales autorizadas de Supabase.

Validar TypeScript:

    npx tsc --noEmit

Ejecutar la aplicación:

    npx expo start -c

Escanear el código QR utilizando Expo Go.

Para acceder a las nuevas pantallas se requiere incorporar las rutas correspondientes en la navegación principal definitiva.

Los accesos temporales utilizados durante las pruebas locales no forman parte de los commits del módulo.

## 20. Limitaciones y pendientes

- Integración definitiva de los repositorios con Supabase.
- Sincronización de datos entre dispositivos.
- Validación de invitaciones entre cuentas diferentes.
- Validación funcional de transferencia de capitanía.
- Validación integral del flujo del organizador.
- Incorporación directa de jugadores registrados.
- Integración con el sistema general de notificaciones.
- Integración con el módulo de competición.
- Protección definitiva de rutas y permisos.
- Carga de imágenes mediante un servicio de almacenamiento.
- Unificación de detalles visuales menores.
- Integración de la rama en `proyecto-final`.

Los códigos de invitación actuales se almacenan localmente y no pueden garantizar su funcionamiento entre dispositivos distintos.

Los escudos e imágenes se configuran mediante URL. No se implementa todavía la carga directa de archivos.

La implementación local permite desarrollar y probar las funcionalidades sin depender de la disponibilidad de una base de datos remota, pero no representa una solución definitiva de producción.

## 21. Conclusiones

Se implementaron 16 pantallas correspondientes a los módulos de Equipos y Torneos, utilizando contratos compartidos, repositorios especializados y persistencia local.

El módulo permite administrar equipos, jugadores, invitaciones, capitanías, torneos e inscripciones, incorporando validaciones de negocio orientadas al deporte amateur.

Las pruebas realizadas verificaron satisfactoriamente 17 de las 19 funcionalidades evaluadas del módulo de equipos, incluyendo la persistencia local de datos.

La implementación proporciona una base modular para la integración con los servicios de autenticación, almacenamiento remoto y competición desarrollados por los demás integrantes del proyecto.

El código se encuentra publicado en la rama `feat/equipos-torneos`, preparado para su revisión e integración, sujeto a las pruebas y conexiones pendientes descritas en este documento.
