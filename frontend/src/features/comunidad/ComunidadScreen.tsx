import { useEffect, useState, useRef } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/components/sport';
import { useSesion } from '@/context/SesionContext';
import { comunidadRepository, modificarComunidad } from '@/features/comunidad/repository';
import { agregarGol, crearJornada, finalizar, idLocal, marcador, ranking, restante, tabla, terminada, vacio, votar, type Comunidad, type Jornada, type Encuentro, type ModalidadSocial } from '@/features/comunidad/model';
import { eloAmigos,nivelTexto,division } from '@/features/competicion/niveles';
import { Preview } from '@/features/competicion/PanelUI';
import { c, Campo, Tarjeta, Opciones } from '@/features/comunidad/ui';

export default function ComunidadScreen({tab=false}:{tab?:boolean}) {
  const { usuario, rolActivo } = useSesion();
  if (!usuario || rolActivo !== 'pelotero') return <View style={[c.page,c.content]}><Text style={c.text}>Disponible en modo pelotero.</Text></View>;
  return <ComunidadLocal key={usuario.id} userId={usuario.id} tab={tab} />;
}
function ComunidadLocal({userId,tab}:{userId:string;tab:boolean}) {
  const [datos,setDatos] = useState(vacio);
  const [cargando,setCargando] = useState(true);
  const [error,setError] = useState('');
  const [ocupado,setOcupado] = useState(false);
  const lock = useRef(false);
  const [grupoId,setGrupoId] = useState('');
  const [jornadaId,setJornadaId] = useState('');
  const [nombre,setNombre] = useState('');
  const [miembros,setMiembros] = useState('');
  const [titulo,setTitulo] = useState('');
  const [excluidos,setExcluidos] = useState<string[]>([]);
  const [modalidad,setModalidad] = useState<ModalidadSocial>(5);
  const [formato,setFormato] = useState<'amistoso'|'triangular'>('amistoso');
  const [regla,setRegla] = useState<Jornada['regla']>('tiempo');
  const [limite,setLimite] = useState('10');
  const [ahora,setAhora] = useState(Date.now());
  const [equipoGol,setEquipoGol] = useState(0);
  const [autor,setAutor] = useState('');
  const [asistencia,setAsistencia] = useState('');
  const [votante,setVotante] = useState('');
  const [candidato,setCandidato] = useState('');
  useEffect(()=>{let activo=true; comunidadRepository.cargar(userId).then(d=>{if(activo)setDatos(d);}).catch(e=>{if(activo)setError(e instanceof Error?e.message:'No se pudo cargar la comunidad.');}).finally(()=>{if(activo)setCargando(false);}); return ()=>{activo=false;};},[userId]);
  useEffect(()=>{const t=setInterval(()=>setAhora(Date.now()),250);return ()=>clearInterval(t);},[]);
  const grupo=datos.grupos.find(g=>g.id===grupoId);
  const jornada=datos.jornadas.find(j=>j.id===jornadaId);
  const partido=jornada?.partidos.find(p=>p.estado!=='finalizado');
  useEffect(()=>{if(partido){setEquipoGol(partido.local);setAutor('');setAsistencia('');}},[partido?.id]);
  const vencido=!!(jornada && partido && jornada.regla==='tiempo' && partido.estado==='en_juego' && restante(partido,ahora)===0);
  async function guardar(fn:(d:Comunidad)=>Comunidad) {
    if(lock.current)return false; lock.current=true;setOcupado(true);setError('');
    try {setDatos(await modificarComunidad(userId,fn));return true;} catch(e){setError(e instanceof Error?e.message:'No se pudo guardar.');return false;} finally{lock.current=false;setOcupado(false);}
  }
  const actualizarPartido = (fn:(j:Jornada,p:Encuentro)=>Encuentro) => {
    if(!jornada||!partido)return Promise.resolve(false);
    return guardar(d=>{
      const jornadas=d.jornadas.map(j=>j.id===jornada.id?{...j,partidos:j.partidos.map(p=>p.id===partido.id?fn(j,p):p)}:j);
      return {...d,jornadas};
    });
  };
  const cerrarPartido=()=>actualizarPartido((_,p)=>finalizar(p,Date.now()));
  const crearGrupo=async()=>{
    const jugadores=miembros.split(/[,\n]/).map(n=>n.trim()).filter(Boolean);
    if(!nombre.trim()||jugadores.length<2||jugadores.length>100||new Set(jugadores.map(n=>n.toLowerCase())).size!==jugadores.length){setError('Ingresa el nombre del grupo y entre 2 y 100 jugadores con nombres únicos.');return;}
    const g={id:idLocal(),nombre:nombre.trim(),jugadores};
    if(await guardar(d=>({...d,grupos:[...d.grupos,g]}))){setGrupoId(g.id);setExcluidos([]);setNombre('');setMiembros('');}
  };
  const nuevaJornada=async()=>{
    if(!grupo)return;
    try{const j=crearJornada({...grupo,jugadores:grupo.jugadores.filter(n=>!excluidos.includes(n))},titulo,modalidad,formato==='triangular',regla,Number(limite));
      if(await guardar(d=>({...d,jornadas:[...d.jornadas,j]}))){setJornadaId(j.id);setTitulo('');setAutor('');setAsistencia('');setVotante('');setCandidato('');}
    }catch(e){setError(e instanceof Error?e.message:'Revisa los datos.');}
  };
  const registrarGol=async()=>{
    if(!autor)return;
    if(await actualizarPartido((j,p)=>agregarGol(j,p,{autor,asistencia:asistencia||null,equipo:equipoGol},Date.now()))){setAutor('');setAsistencia('');}
  };
  const abrirJornada=(id:string)=>{setJornadaId(id);setAutor('');setAsistencia('');setVotante('');setCandidato('');};
  const tiempo=partido?Math.ceil(restante(partido,ahora)/1000):0;
  const jugadoresGol=jornada && partido && [partido.local,partido.visitante].includes(equipoGol)?jornada.equipos[equipoGol]:[];
  return <SafeAreaView style={c.page} edges={tab?['top','left','right']:['left','right','bottom']}><ScrollView contentContainerStyle={c.content} keyboardShouldPersistTaps="handled">
    <Text style={c.title}>Mi comunidad</Text><Text style={c.muted}>Grupos, jornadas, goles y votos sincronizados con Supabase. No afecta ELO oficial.</Text>
    {error!==''&&<Text style={c.error}>{error}</Text>}{ocupado&&<ActivityIndicator color="#BEF829"/>}
    {cargando?<ActivityIndicator color="#BEF829"/>:null}<PrimaryButton label="Actualizar comunidad" variant="secondary" disabled={ocupado||cargando} onPress={()=>{setCargando(true);setError('');void comunidadRepository.cargar(userId).then(setDatos).catch(e=>setError(e instanceof Error?e.message:'No se pudo actualizar.')).finally(()=>setCargando(false));}}/>
    {!cargando&&!grupo&&<><Tarjeta><Text style={c.heading}>Crear grupo de amigos</Text><Campo value={nombre} onChangeText={setNombre} placeholder="Nombre del grupo" maxLength={80}/><Campo value={miembros} onChangeText={setMiembros} placeholder="Jugadores, separados por comas o líneas" multiline/><Text style={c.muted}>Para un amistoso 5v5 agrega 10 nombres; para un triangular 5v5, 15. Usa nombres distintos.</Text><PrimaryButton label="Crear grupo" disabled={ocupado} onPress={()=>void crearGrupo()}/></Tarjeta><Text style={c.heading}>Mis grupos ({datos.grupos.length})</Text><Preview items={datos.grupos.map(g=><Tarjeta key={g.id}><Text style={c.text}>{g.nombre} · {g.jugadores.length} jugadores</Text><PrimaryButton label="Abrir grupo" variant="secondary" onPress={()=>{setGrupoId(g.id);setExcluidos([]);}}/></Tarjeta>)}/></>}
    {grupo&&!jornada&&<><PrimaryButton label="Volver a mis grupos" variant="secondary" onPress={()=>setGrupoId('')}/><Tarjeta><Text style={c.heading}>{grupo.nombre}</Text><Text style={c.muted}>{grupo.jugadores.length} integrantes</Text><Preview key={grupo.id+'-miembros'} items={grupo.jugadores.map(n=><Text key={n} style={c.text}>{n}</Text>)}/><Campo value={miembros} onChangeText={setMiembros} placeholder="Agregar jugadores (separados por comas)"/><PrimaryButton label="Agregar integrantes" disabled={ocupado} onPress={()=>void guardar(d=>{const nuevos=miembros.split(/[,\n]/).map(n=>n.trim()).filter(Boolean);const actual=d.grupos.find(g=>g.id===grupo.id);if(!actual)throw Error('Grupo no encontrado.');const lista=[...actual.jugadores,...nuevos];if(!nuevos.length||lista.length>100||new Set(lista.map(n=>n.toLowerCase())).size!==lista.length)throw Error('Revisa los nombres duplicados o vacíos.');return {...d,grupos:d.grupos.map(g=>g.id===grupo.id?{...g,jugadores:lista}:g)};}).then(ok=>{if(ok)setMiembros('');})}/><PrimaryButton label="Mezclar orden de jugadores" variant="secondary" disabled={ocupado} onPress={()=>void guardar(d=>{const actual=d.grupos.find(g=>g.id===grupo.id);if(!actual)throw Error('Grupo no encontrado.');const lista=[...actual.jugadores];for(let i=lista.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[lista[i],lista[k]]=[lista[k],lista[i]];}return {...d,grupos:d.grupos.map(g=>g.id===grupo.id?{...g,jugadores:lista}:g)};})}/></Tarjeta>
    <Tarjeta><Text style={c.heading}>ELO de amigos · {grupo.nombre}</Text><Text style={c.muted}>Clasificación del grupo (no vinculada a cuentas). Solo partidos finalizados.</Text><Preview key={grupo.id} items={eloAmigos(datos.jornadas,grupo.id,grupo.jugadores).map((r,i)=><View key={r.nombre} style={c.row}><Text style={[c.text,{flex:1}]}>{i+1}. {r.nombre}</Text><Text style={c.heading}>{nivelTexto(r.elo)} / 10</Text><Text style={c.muted}>{division(r.elo)} · {r.partidos} PJ</Text></View>)}/></Tarjeta>
    <Tarjeta><Text style={c.heading}>Nueva jornada</Text><Text style={c.muted}>Selecciona participantes ({grupo.jugadores.length-excluidos.length})</Text><View style={c.row}>{grupo.jugadores.map(n=><PrimaryButton key={n} label={n} variant={excluidos.includes(n)?"secondary":"primary"} onPress={()=>setExcluidos(prev=>prev.includes(n)?prev.filter(x=>x!==n):[...prev,n])}/>)}</View><Campo value={titulo} onChangeText={setTitulo} placeholder="Nombre de la jornada"/><Opciones valores={[5,6,7] as const} valor={modalidad} onChange={setModalidad} label={v=>`${v} vs ${v}`}/><Opciones valores={['amistoso','triangular'] as const} valor={formato} onChange={setFormato}/><Opciones valores={['tiempo','goles'] as const} valor={regla} onChange={v=>{setRegla(v);setLimite(v==='goles'?'2':'10');}}/><Campo value={limite} onChangeText={setLimite} keyboardType="number-pad" placeholder={regla==='tiempo'?'Minutos':'Goles para ganar'}/><Text style={c.muted}>Se requieren {(formato==='triangular'?3:2)*modalidad} jugadores. Se distribuyen por orden entre los seleccionados.</Text><PrimaryButton label="Crear jornada" disabled={ocupado} onPress={()=>void nuevaJornada()}/></Tarjeta>
    <Text style={c.heading}>Historial de jornadas</Text><Preview items={datos.jornadas.filter(j=>j.grupoId===grupo.id).map(j=><Tarjeta key={j.id}><Text style={c.text}>{j.nombre} · {terminada(j)?'Finalizada':'Pendiente'}</Text><PrimaryButton label="Abrir jornada" variant="secondary" onPress={()=>abrirJornada(j.id)}/></Tarjeta>)}/></>}
    {jornada&&<><PrimaryButton label="Volver al grupo" variant="secondary" onPress={()=>setJornadaId('')}/><Text style={c.heading}>{jornada.nombre}</Text>{jornada.equipos.map((e,i)=><Tarjeta key={i}><Text style={c.heading}>Equipo {i+1}</Text><Text style={c.text}>{e.join(' · ')}</Text></Tarjeta>)}
    {jornada.partidos.map((p,i)=><Text key={p.id} style={c.text}>Partido {i+1}: E{p.local+1} {marcador(p,p.local)} — {marcador(p,p.visitante)} E{p.visitante+1} · {p.estado}</Text>)}
    {partido&&<Tarjeta><Text style={c.heading}>Modo cancha · Partido {jornada.partidos.indexOf(partido)+1}</Text><Text style={c.text}>Equipo {partido.local+1} vs Equipo {partido.visitante+1}</Text><Text style={c.score}>{marcador(partido,partido.local)} : {marcador(partido,partido.visitante)}</Text>
    {jornada.regla==='tiempo'?<><Text style={c.score}>{String(Math.floor(tiempo/60)).padStart(2,'0')}:{String(tiempo%60).padStart(2,'0')}</Text><Text style={c.muted}>{vencido?'Tiempo cumplido. Finaliza para avanzar.':partido.venceEn?'Cronómetro en marcha':'Cronómetro detenido'}</Text><PrimaryButton label={partido.venceEn?'Pausar':partido.estado==='pendiente'?'Iniciar partido':'Continuar'} disabled={ocupado||vencido} onPress={()=>void actualizarPartido((_,p)=>{const n=Date.now();return {...p,estado:'en_juego',restanteMs:restante(p,n),venceEn:p.venceEn?null:n+restante(p,n)};})}/></>:<><Text style={c.muted}>Gana el primero en llegar a {jornada.limite} goles.</Text>{partido.estado==='pendiente'&&<PrimaryButton label="Iniciar partido" disabled={ocupado} onPress={()=>void actualizarPartido((_,p)=>({...p,estado:'en_juego'}))}/>}</>}
    {partido.estado==='en_juego'&&!vencido&&(jornada.regla==='goles'||partido.venceEn!==null)&&<><Text style={c.heading}>Registrar gol</Text><Opciones valores={[partido.local,partido.visitante]} valor={equipoGol} onChange={v=>{setEquipoGol(v);setAutor('');setAsistencia('');}} label={v=>`Equipo ${v+1}`}/><Text style={c.muted}>Goleador</Text><Opciones valores={jugadoresGol} valor={autor} onChange={v=>{setAutor(v);setAsistencia('');}}/><Text style={c.muted}>Asistencia (opcional)</Text><Opciones valores={['',...jugadoresGol.filter(n=>n!==autor)]} valor={asistencia} onChange={setAsistencia} label={v=>v||'Sin asistencia'}/><PrimaryButton label="Registrar gol" disabled={!autor||ocupado} onPress={()=>void registrarGol()}/></>}
    {partido.goles.length>0&&<><Text style={c.heading}>Goles y asistencias</Text>{partido.goles.map((g,i)=><Text key={i} style={c.text}>{g.autor} · Equipo {g.equipo+1}{g.asistencia?` · Asist. ${g.asistencia}`:''}</Text>)}</>}
    {partido.estado==='en_juego'&&partido.goles.length>0&&!vencido&&<PrimaryButton label="Deshacer último gol" variant="secondary" disabled={ocupado} onPress={()=>void actualizarPartido((_,p)=>({...p,goles:p.goles.slice(0,-1)}))}/>}
    {partido.estado==='en_juego'&&jornada.regla==='tiempo'&&<PrimaryButton label="Finalizar partido" variant="secondary" disabled={ocupado} onPress={()=>void cerrarPartido()}/>}</Tarjeta>}
    <Tarjeta><Text style={c.heading}>Tabla de posiciones</Text>{tabla(jornada).map((r,i)=><Text key={r.equipo} style={c.text}>{i+1}. Equipo {r.equipo+1} · {r.puntos} pts · PJ {r.pj} · GF {r.gf} · GC {r.gc}</Text>)}</Tarjeta>
    <Tarjeta><Text style={c.heading}>Goleadores</Text><Preview items={ranking(jornada).sort((a,b)=>b.goles-a.goles||a.nombre.localeCompare(b.nombre)).map(r=><Text key={r.nombre} style={c.text}>{r.nombre} · {r.goles}</Text>)}/></Tarjeta><Tarjeta><Text style={c.heading}>Asistidores</Text><Preview items={ranking(jornada).sort((a,b)=>b.asistencias-a.asistencias||a.nombre.localeCompare(b.nombre)).map(r=><Text key={r.nombre} style={c.text}>{r.nombre} · {r.asistencias}</Text>)}/></Tarjeta>
    {terminada(jornada)&&<Tarjeta><Text style={c.heading}>Votación MVP</Text><Text style={c.muted}>Registro presencial de votos en este dispositivo. Un voto por participante, sin votar por sí mismo.</Text><Text style={c.text}>Votante</Text><Opciones valores={jornada.equipos.flat().filter(n=>!Object.prototype.hasOwnProperty.call(jornada.votos,n))} valor={votante} onChange={v=>{setVotante(v);setCandidato('');}}/><Text style={c.text}>Candidato</Text><Opciones valores={jornada.equipos.flat().filter(n=>n!==votante)} valor={candidato} onChange={setCandidato}/><PrimaryButton label="Registrar voto" disabled={!votante||!candidato||ocupado} onPress={()=>void guardar(d=>({...d,jornadas:d.jornadas.map(j=>j.id===jornada.id?votar(j,votante,candidato):j)})).then(ok=>{if(ok){setVotante('');setCandidato('');}})}/><Preview items={ranking(jornada).sort((a,b)=>b.votos-a.votos).map(r=><Text key={r.nombre} style={c.text}>{r.nombre} · {r.votos} votos</Text>)}/><Text style={c.heading}>{Object.keys(jornada.votos).length?`MVP ${Object.keys(jornada.votos).length===jornada.equipos.flat().length?'final':'provisional'}: ${ranking(jornada).filter(r=>r.votos===Math.max(...ranking(jornada).map(x=>x.votos))).map(r=>r.nombre).join(', ')}`:'Aún no hay votos'}</Text></Tarjeta>}
    </>}
  </ScrollView></SafeAreaView>;
}
