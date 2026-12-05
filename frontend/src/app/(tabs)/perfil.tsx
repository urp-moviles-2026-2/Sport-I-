
import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';

import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';

import { SafeAreaView } from
  'react-native-safe-area-context';

import Ionicons from '@/components/PelotaIcon';

import { PrimaryButton } from '@/components/sport';
import { useSesion } from '@/context/SesionContext';

import { createRepository } from '@/features/competicion/remoteRepository';
import { nivelTexto,division } from '@/features/competicion/niveles';
import { crearEquiposRemoto } from '@/features/equipos/remoteRepository';
import { Preview } from '@/features/competicion/PanelUI';
import { resumenOrganizador } from '@/features/torneos/remoteRepository';
import type { EstadisticasPerfil, InsigniaUsuario, EquipoDetalle } from '@/contracts/pelotaya';
import { actualizarPerfil } from '@/services/usuarios';
import { elegirYSubirAvatar, quitarAvatar } from '@/services/avatar';

export default function PerfilScreen() {
  const router = useRouter();

  const {
    usuario,
    perfil,
    rolActivo,
    puedeOrganizar,
    cargandoPerfil,
    errorPerfil,
    cambiarRol,
    refrescarPerfil,
    cerrarSesion,
  } = useSesion();

  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorEdicion, setErrorEdicion] = useState('');
  const [guardandoFoto, setGuardandoFoto] = useState(false);
  const [errorFoto, setErrorFoto] = useState('');

  const esOrganizador =
    rolActivo === 'organizador' && puedeOrganizar;

  const [rendimiento, setRendimiento] = useState<EstadisticasPerfil | null>(null);
  const [logros, setLogros] = useState<InsigniaUsuario[]>([]);
  const [resumen, setResumen] = useState<Awaited<ReturnType<typeof resumenOrganizador>> | null>(null);
  const [errorStats, setErrorStats] = useState('');
  const [equipos,setEquipos]=useState<EquipoDetalle[]>([]);
  const [errorEquipos,setErrorEquipos]=useState('');
  const [confirmarSalida,setConfirmarSalida]=useState(false);
  const userId = usuario?.id;
  useFocusEffect(useCallback(() => {
    let activo = true;
    setRendimiento(null); setLogros([]); setResumen(null); setErrorStats('');
    if (!userId) return;
    setEquipos([]);setErrorEquipos('');
    if (!esOrganizador) crearEquiposRemoto(userId).listarMisEquipos(userId).then(v=>{if(activo)setEquipos(v)}).catch(e=>{if(activo)setErrorEquipos(e instanceof Error?e.message:String(e))});
    const repo = createRepository(userId, esOrganizador);
    const cargar = async () => {
      if (esOrganizador) {
        const datos = await resumenOrganizador(userId);
        if (activo) setResumen(datos);
      } else {
        const [datos, insignias] = await Promise.all([repo.obtenerEstadisticasPerfil(userId), repo.obtenerInsignias(userId)]);
        if (activo) { setRendimiento(datos); setLogros(insignias); }
      }
    };
    cargar().catch(e => { if (activo) setErrorStats(e instanceof Error ? e.message : String(e)); });
    return () => { activo = false; };
  }, [userId, esOrganizador]));

  const nombreActual =
    perfil?.nombre ?? usuario?.nombre ?? 'Pelotero';

  // ==========================================
  // EDITAR PERFIL
  // ==========================================

  const abrirEdicion = () => {
    setNombre(nombreActual);
    setErrorEdicion('');
    setEditando(true);
  };

  const cancelarEdicion = () => {
    setEditando(false);
    setErrorEdicion('');
  };

  const guardarPerfil = async () => {
    if (!usuario?.id || guardando) return;

    const nuevoNombre = nombre.trim();

    if (nuevoNombre.length < 3) {
      setErrorEdicion(
        'El nombre debe tener al menos 3 caracteres.'
      );
      return;
    }

    setGuardando(true);
    setErrorEdicion('');

    try {
      await actualizarPerfil(
        usuario.id,
        nuevoNombre
      );

      await refrescarPerfil();

      setEditando(false);

      Alert.alert(
        'Perfil actualizado',
        'Tu nombre se ha guardado correctamente.'
      );

    } catch (error) {
      console.warn('Error al editar perfil:', error);

      setErrorEdicion(
        'No se pudo actualizar tu perfil.'
      );

    } finally {
      setGuardando(false);
    }
  };

  const cambiarFoto = async () => {
    if (!usuario?.id || !perfil || guardandoFoto) return;
    setGuardandoFoto(true);
    setErrorFoto('');
    try {
      if (await elegirYSubirAvatar(usuario.id, perfil.avatar_url)) {
        await refrescarPerfil();
      }
    } catch (e) {
      setErrorFoto(e instanceof Error ? e.message : 'No se pudo subir la foto.');
    } finally {
      setGuardandoFoto(false);
    }
  };

  const eliminarFoto = async () => {
    if (!usuario?.id || !perfil?.avatar_url || guardandoFoto) return;
    setGuardandoFoto(true);
    setErrorFoto('');
    try {
      await quitarAvatar(usuario.id, perfil.avatar_url);
      await refrescarPerfil();
    } catch (e) {
      setErrorFoto(e instanceof Error ? e.message : 'No se pudo quitar la foto.');
    } finally {
      setGuardandoFoto(false);
    }
  };

  // ==========================================
  // CERRAR SESION
  // ==========================================

  const confirmarCerrarSesion = () => setConfirmarSalida(true);

  // ==========================================
  // COMPONENTES INTERNOS
  // ==========================================

  const opcion = (
    icono: keyof typeof Ionicons.glyphMap,
    titulo: string,
    accion: () => void
  ) => (
    <TouchableOpacity
      style={styles.menuItem}
      onPress={accion}
      accessibilityRole="button"
    >
      <View style={styles.menuIcon}>
        <Ionicons
          name={icono}
          size={22}
          color="#BEF829"
        />
      </View>

      <Text style={styles.menuText}>
        {titulo}
      </Text>

      <Ionicons
        name="chevron-forward"
        size={18}
        color="#89928B"
      />
    </TouchableOpacity>
  );

  const indicadores: [string, number | undefined][] = esOrganizador
    ? [['Torneos',resumen?.torneos],['Equipos',resumen?.equipos],['Partidos',resumen?.partidos]]
    : [['Partidos',rendimiento?.partidos],['Goles',rendimiento?.goles],['Asistencias',rendimiento?.asistencias],['Victorias',rendimiento?.victorias],['Torneos',rendimiento?.torneosParticipados],['Títulos',rendimiento?.titulos]];

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <SafeAreaView
      style={styles.page}
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >

        {/* ENCABEZADO */}

        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>
              PELOTAYA
            </Text>

            <Text style={styles.title}>
              Mi perfil
            </Text>
          </View>

          <TouchableOpacity
            style={styles.settingsButton}
            onPress={abrirEdicion}
            accessibilityRole="button"
            accessibilityLabel="Editar perfil"
          >
            <Ionicons
              name="settings-outline"
              size={25}
              color="#BEF829"
            />
          </TouchableOpacity>
        </View>

        {cargandoPerfil && (
          <ActivityIndicator color="#BEF829" />
        )}

        {!!errorPerfil && (
          <Text style={styles.error}>
            {errorPerfil}
          </Text>
        )}

        {/* TARJETA DE PERFIL */}

        <View style={styles.profileCard}>

          <View style={styles.avatar}>
            {perfil?.avatar_url ? (
              <Image
                source={{ uri: perfil.avatar_url }}
                style={styles.avatarImage}
              />
            ) : (
              <Ionicons
                name={
                  esOrganizador
                    ? 'shield-checkmark-outline'
                    : 'person-outline'
                }
                size={46}
                color="#BEF829"
              />
            )}
          </View>

          <Text style={styles.profileName}>
            {nombreActual}
          </Text>

          <Text style={styles.info}>
            Foto opcional y pública para quien tenga el enlace. Máximo 2 MB.
          </Text>
          <PrimaryButton
            label={guardandoFoto ? 'Procesando foto...' : 'Cambiar foto de perfil'}
            variant="secondary"
            disabled={guardandoFoto || cargandoPerfil || !perfil}
            onPress={() => { void cambiarFoto(); }}
          />
          {!!perfil?.avatar_url && (
            <PrimaryButton
              label="Quitar foto"
              variant="secondary"
              disabled={guardandoFoto || cargandoPerfil}
              onPress={() => { void eliminarFoto(); }}
            />
          )}
          {!!errorFoto && <Text style={styles.error}>{errorFoto}</Text>}

          <View style={styles.roleBadge}>
            <Ionicons
              name={
                esOrganizador
                  ? 'checkmark-circle'
                  : 'football-outline'
              }
              size={16}
              color="#BEF829"
            />

            <Text style={styles.roleText}>
              {esOrganizador
                ? 'ORGANIZADOR VERIFICADO'
                : 'PELOTERO'}
            </Text>
          </View>

          {!esOrganizador && (
            <>
              <Text style={styles.elo}>
                {rendimiento ? nivelTexto(rendimiento.elo) : "—"} / 10
              </Text>

              <Text style={styles.subtitle}>
                {rendimiento ? `ELO oficial · ${division(rendimiento.elo)}` : "ELO oficial · torneos"}
              </Text>
            </>
          )}

          {esOrganizador && (
            <Text style={styles.subtitle}>
              Gestión de competiciones deportivas
            </Text>
          )}

          <PrimaryButton
            label="Editar perfil"
            variant="secondary"
            onPress={abrirEdicion}
          />

        </View>

        {/* FORMULARIO DE EDICION */}

        {editando && (
          <View style={styles.card}>

            <Text style={styles.sectionTitle}>
              Editar información
            </Text>

            <Text style={styles.label}>
              Nombre de usuario
            </Text>

            <TextInput
              style={styles.input}
              value={nombre}
              onChangeText={setNombre}
              placeholder="Tu nombre"
              placeholderTextColor="#89928B"
              maxLength={100}
              autoCapitalize="words"
              editable={!guardando}
            />

            {!!errorEdicion && (
              <Text style={styles.error}>
                {errorEdicion}
              </Text>
            )}

            <PrimaryButton
              label={
                guardando
                  ? 'Guardando...'
                  : 'Guardar cambios'
              }
              disabled={guardando}
              onPress={() => {
                void guardarPerfil();
              }}
            />

            <PrimaryButton
              label="Cancelar"
              variant="secondary"
              disabled={guardando}
              onPress={cancelarEdicion}
            />

          </View>
        )}

        {!esOrganizador&&<View style={styles.card}>
          <Text style={styles.sectionTitle}>Mis equipos ({equipos.length})</Text>
          {!!errorEquipos&&<Text style={styles.error}>{errorEquipos}</Text>}
          <Preview items={equipos.map(e=><TouchableOpacity key={e.id} style={styles.menuItem} onPress={()=>router.push({pathname:'/equipos/[id]',params:{id:e.id}})}><Ionicons name="shield-outline" color="#BEF829" size={24}/><View style={{flex:1}}><Text style={styles.menuText}>{e.nombre}</Text><Text style={styles.info}>{e.capitanId===userId?'Capitán':'Integrante'} · Fútbol {e.modalidad} · {e.integrantes.length} jugadores</Text></View><Ionicons name="chevron-forward" size={18} color="#89928B"/></TouchableOpacity>)} empty="Todavía no perteneces a un equipo."/>
          <PrimaryButton label="Gestionar mis equipos" variant="secondary" onPress={()=>router.push('/equipos')}/>
          <PrimaryButton label="Mis inscripciones" variant="secondary" onPress={()=>router.push('/mis-inscripciones')}/>
        </View>}
        {!esOrganizador&&<View style={styles.card}><Text style={styles.sectionTitle}>ELO de amigos</Text><Text style={styles.info}>Clasificación independiente, calculada por grupo a partir de sus encuentros finalizados.</Text><PrimaryButton label="Consultar clasificación privada" variant="secondary" onPress={()=>router.push('/actividad')}/></View>}
        {/* ESTADISTICAS */}

        <Text style={styles.sectionTitle}>
          {esOrganizador
            ? 'Resumen de organización'
            : 'Estadísticas oficiales'}
        </Text>

        <View style={styles.statsGrid}>
          {indicadores.slice(0,4).map(([item, valor]) => (
            <View
              key={item}
              style={styles.statCard}
            >
              <Text style={styles.statValue}>
                {valor ?? "—"}
              </Text>

              <Text style={styles.statLabel}>
                {item}
              </Text>
            </View>
          ))}
        </View>

        {!esOrganizador&&<PrimaryButton label="Ver todo mi rendimiento" variant="secondary" onPress={()=>router.push('/competicion/rendimiento')}/>}
        <Text style={styles.info}>
          {errorStats || "Datos oficiales de Supabase. Las jornadas privadas no afectan el ELO."}
        </Text>

        {/* INSIGNIAS DEL PELOTERO */}

        {!esOrganizador && (
          <>
            <Text style={styles.sectionTitle}>
              Mis insignias
            </Text>

            <View style={styles.card}>
              {logros.length ? logros.slice(0,4).map(logro => (
                <View key={logro.id} style={styles.menuItem}>
                  <Ionicons name="medal-outline" color="#BEF829" size={25}/>
                  <Text style={styles.menuText}>{logro.nombre}</Text>
                </View>
              )) : <Text style={styles.info}>Participa en torneos oficiales para conseguir tus primeros logros.</Text>}
              {logros.length>4&&<PrimaryButton label="Ver todas las insignias" variant="secondary" onPress={()=>router.push('/competicion/insignias')}/>}
            </View>
          </>
        )}

        {/* MENU PRINCIPAL */}

        <Text style={styles.sectionTitle}>
          Mi cuenta
        </Text>

        <View style={styles.menuCard}>

          {opcion('location-outline', usuario?.distrito ? `Zona: ${usuario.distrito}` : 'Elegir zona de juego', () => router.push('/zona'))}
          {opcion('notifications-outline','Notificaciones',() => router.push('/notificaciones'))}

          {opcion(
            'calendar-outline',
            'Mis actividades privadas',
            () => router.push('/mis-actividades')
          )}

          {opcion(
            'chatbubble-ellipses-outline',
            'Contacto y comentarios',
            () => router.push('/contacto')
          )}

        </View>

        {/* CAMBIO DE ROL */}

        <Text style={styles.sectionTitle}>
          Tipo de cuenta
        </Text>

        <View style={styles.card}>

          <Text style={styles.cardTitle}>
            {esOrganizador
              ? 'Modo organizador'
              : 'Modo pelotero'}
          </Text>

          <Text style={styles.subtitle}>
            {esOrganizador
              ? 'Administra tus competiciones deportivas.'
              : 'Participa, compite y mejora tu rendimiento.'}
          </Text>

          {!cargandoPerfil && (
            puedeOrganizar ? (
              <PrimaryButton
                label={
                  esOrganizador
                    ? 'Cambiar a pelotero'
                    : 'Cambiar a organizador'
                }
                onPress={() =>
                  cambiarRol(
                    esOrganizador
                      ? 'pelotero'
                      : 'organizador'
                  )
                }
              />
            ) : (
              <PrimaryButton
                label="Solicitar ser organizador"
                onPress={() =>
                  router.push('/solicitar-organizador')
                }
              />
            )
          )}

          <PrimaryButton
            label="Actualizar permisos"
            variant="secondary"
            disabled={cargandoPerfil}
            onPress={() => {
              void refrescarPerfil();
            }}
          />

        </View>

        {/* CERRAR SESION */}
        {confirmarSalida&&<View style={styles.card}><Text style={styles.sectionTitle}>¿Cerrar sesión?</Text><PrimaryButton label="Confirmar salida" onPress={()=>{setConfirmarSalida(false);void cerrarSesion();}}/><PrimaryButton label="Cancelar" variant="secondary" onPress={()=>setConfirmarSalida(false)}/></View>}

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={confirmarCerrarSesion}
          accessibilityRole="button"
        >
          <Ionicons
            name="log-out-outline"
            color="#F87171"
            size={23}
          />

          <Text style={styles.logoutText}>
            Cerrar sesión
          </Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          PelotaYa · Proyecto final
        </Text>

      </ScrollView>
    </SafeAreaView>
  );
}

// ==========================================
// ESTILOS
// ==========================================

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#0D1115',
  },

  content: {
    padding: 20,
    gap: 18,
    paddingBottom: 96,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  brand: {
    color: '#BEF829',
    fontSize: 12,
    letterSpacing: 2,
    fontWeight: '900',
  },

  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 4,
  },

  settingsButton: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#1C2520',
  },

  profileCard: {
    backgroundColor: '#1C2520',
    borderRadius: 22,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#344330',
  },

  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: '#303D25',
    borderWidth: 2,
    borderColor: '#BEF829',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  avatarImage: {
    width: '100%',
    height: '100%',
  },

  profileName: {
    fontSize: 25,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 30,
    backgroundColor: '#303D25',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },

  roleText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#BEF829',
    letterSpacing: 0.7,
  },

  elo: {
    fontSize: 34,
    color: '#BEF829',
    fontWeight: '900',
  },

  subtitle: {
    color: '#A7B1A9',
    fontSize: 14,
    lineHeight: 21,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  statCard: {
    flexBasis: '30%',
    flexGrow: 1,
    backgroundColor: '#1C2025',
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 6,
  },

  statValue: {
    color: '#BEF829',
    fontSize: 26,
    fontWeight: '800',
  },

  statLabel: {
    fontSize: 11,
    color: '#A7B1A9',
  },

  card: {
    backgroundColor: '#1C2025',
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },

  cardTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },

  info: {
    color: '#89928B',
    fontSize: 12,
    lineHeight: 18,
  },

  badgesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },

  badge: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#292F2C',
    paddingVertical: 15,
    borderRadius: 12,
    gap: 6,
  },

  menuCard: {
    backgroundColor: '#1C2025',
    borderRadius: 16,
    paddingHorizontal: 14,
  },

  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#343B36',
  },

  menuIcon: {
    backgroundColor: '#283525',
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  menuText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },

  label: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },

  input: {
    backgroundColor: '#101511',
    borderWidth: 1,
    borderColor: '#414D40',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#FFFFFF',
  },

  error: {
    color: '#F87171',
    fontSize: 13,
  },

  logoutButton: {
    backgroundColor: '#2B1D20',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    gap: 10,
  },

  logoutText: {
    color: '#F87171',
    fontSize: 15,
    fontWeight: '700',
  },

  footer: {
    color: '#707A70',
    textAlign: 'center',
    fontSize: 12,
  },
});
