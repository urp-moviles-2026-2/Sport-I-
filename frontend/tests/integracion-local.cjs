// Executes the actual TS repositories using the installed TypeScript compiler and an in-memory AsyncStorage.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require('typescript');
const storage = new Map();
const oldLoad = Module._load;
Module._load = function(name,...args){if(name==='@react-native-async-storage/async-storage') return {__esModule:true, default:{getItem:async k=>storage.get(k)??null,setItem:async(k,v)=>{storage.set(k,v)},removeItem:async k=>{storage.delete(k)}}};return oldLoad.call(this,name,...args);};
require.extensions['.ts'] = (mod,path)=>mod._compile(ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,path);
const {registrarUsuarioLocal}=require('../src/features/shared/localDatabase.ts');
const {crearMockEquiposRepository}=require('../src/features/equipos/mockRepository.ts');
const {crearMockTorneosRepository}=require('../src/features/torneos/mockRepository.ts');
const {createRepository}=require('../src/features/competicion/mockRepository.ts');
(async()=>{
 const owner='organizador-prueba';
 await registrarUsuarioLocal({id:owner,nombre:'Organizador',avatarUrl:null});
 const tr=crearMockTorneosRepository(()=>owner,()=>true);
 const comp=createRepository(owner,true);
 assert.equal((await comp.listarTorneos()).length,0,'Sin torneos ficticios');
 const t=await tr.crearTorneo({organizadorId:owner,nombre:'Copa Integrada',descripcion:'Torneo de prueba integrada',imagenUrl:null,modalidad:5,formato:'eliminacion_directa',maxEquipos:4,maxSuplentes:0,duracionMinutos:20,reglaDesempate:'penales',distrito:'Lima',direccion:'Cancha de prueba',latitud:null,longitud:null,precioInscripcion:0,premio:'Copa',reglamento:'Penales en empate',fechaInicio:new Date(Date.now()+86400000*3).toISOString(),cierreInscripciones:new Date(Date.now()+86400000).toISOString()});
 await tr.publicarTorneo(t.id);
 for(let i=1;i<=4;i++){
  const user='capitan-'+i;
  await registrarUsuarioLocal({id:user,nombre:'Capitán '+i,avatarUrl:null});
  const er=crearMockEquiposRepository(()=>user);
  const team=await er.crearEquipo({nombre:'Equipo '+i,modalidad:5,escudoUrl:null,capitanId:user});
  for(let j=2;j<=5;j++) await er.agregarInvitado(team.id,'Invitado '+i+'-'+j,j);
  const d=await er.obtenerEquipo(team.id);
  const p=crearMockTorneosRepository(()=>user,()=>false);
  const reg=await p.inscribirEquipo(t.id,team.id,d.integrantes.map(x=>({playerId:x.playerId,esTitular:true})));
  await tr.aprobarInscripcion(reg.id);
 }
 await tr.cerrarInscripciones(t.id);
 assert.equal((await comp.obtenerEquipos(t.id)).length,4);
 await assert.rejects(createRepository('capitan-1',false).generarLlaves(t.id));
 await comp.generarLlaves(t.id);assert.equal((await tr.obtenerTorneo(t.id)).estado,'llaves_generadas');
 await comp.iniciarTorneo(t.id);
 const teams=await comp.obtenerEquipos(t.id);
 for(const m of await comp.obtenerPartidos(t.id)){
  const x=await comp.obtenerPartido(m.id);await comp.iniciarPartido(x.id);
  const a=teams.find(e=>e.id===x.localRegistrationId).jugadores[0],b=teams.find(e=>e.id===x.visitanteRegistrationId).jugadores[0];
  for(const p of [a,b])await comp.registrarParticipacion(x.id,p.id,true);
  await comp.registrarEvento({matchId:x.id,registrationId:a.registrationId,registrationPlayerId:a.id,tipo:'gol',minuto:1,asistidorRegistrationPlayerId:null,registradoPor:owner});
  await comp.finalizarPartido(x.id);
 }
 const st=await comp.obtenerEstadisticasTorneo(t.id);
 assert.equal(st.partidosJugados,3);assert.equal(st.golesTotales,3);assert.ok(st.campeonRegistrationId);
 assert.equal((await tr.obtenerTorneo(t.id)).estado,'finalizado');
 assert.deepEqual(await createRepository('capitan-1',false).obtenerEstadisticasTorneo(t.id),st);
 const champ=teams.find(e=>e.id===st.campeonRegistrationId).jugadores[0];
 assert.ok((await createRepository(champ.userId,false).obtenerEstadisticasPerfil(champ.userId)).elo>1000);
 console.log('OK: equipos → inscripciones → aprobación → llaves → partidos → campeón → ELO compartido');
})().catch(e=>{console.error(e);process.exitCode=1});
