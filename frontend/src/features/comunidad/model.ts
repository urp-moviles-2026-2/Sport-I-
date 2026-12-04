export type ModalidadSocial = 5 | 6 | 7;
export type Grupo = { id: string; nombre: string; jugadores: string[] };
export type Gol = { autor: string; asistencia: string | null; equipo: number };
export type Encuentro = { id: string; local: number; visitante: number; goles: Gol[]; estado: 'pendiente' | 'en_juego' | 'finalizado'; restanteMs: number; venceEn: number | null };
export type Jornada = { id: string; grupoId: string; nombre: string; modalidad: ModalidadSocial; equipos: string[][]; regla: 'tiempo' | 'goles'; limite: number; partidos: Encuentro[]; votos: Record<string, string>; creadoEn: string };
export type Aviso = { id: string; titulo: string; mensaje: string; fecha: string; leida: boolean };
export type Comunidad = { grupos: Grupo[]; jornadas: Jornada[]; avisos: Aviso[] };
export const vacio = (): Comunidad => ({ grupos: [], jornadas: [], avisos: [] });
export const idLocal = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
export function crearJornada(grupo: Grupo, nombre: string, modalidad: ModalidadSocial, triangular: boolean, regla: Jornada['regla'], limite: number): Jornada {
  const cantidad = triangular ? 3 : 2;
  if (!nombre.trim() || !Number.isInteger(limite) || limite < 1 || limite > (regla === 'tiempo' ? 120 : 30)) throw Error('Configura un nombre y un límite válido.');
  if (grupo.jugadores.length !== cantidad * modalidad) throw Error(`Necesitas exactamente ${cantidad * modalidad} jugadores para esta modalidad.`);
  if (new Set(grupo.jugadores.map(n => n.toLowerCase())).size !== grupo.jugadores.length) throw Error('Los nombres deben ser únicos.');
  const equipos = Array.from({ length: cantidad }, (_, i) => grupo.jugadores.slice(i * modalidad, (i + 1) * modalidad));
  const cruces = triangular ? [[0, 1], [1, 2], [2, 0]] : [[0, 1]];
  return { id: idLocal(), grupoId: grupo.id, nombre: nombre.trim(), modalidad, equipos, regla, limite, partidos: cruces.map(([local, visitante]) => ({ id: idLocal(), local, visitante, goles: [], estado: 'pendiente', restanteMs: regla === 'tiempo' ? limite * 60000 : 0, venceEn: null })), votos: {}, creadoEn: new Date().toISOString() };
}
export const marcador = (p: Encuentro, equipo: number) => p.goles.filter(g => g.equipo === equipo).length;
export const restante = (p: Encuentro, ahora: number) => Math.max(0, p.venceEn === null ? p.restanteMs : p.venceEn - ahora);
export const terminada = (j: Jornada) => j.partidos.every(p => p.estado === 'finalizado');
export function agregarGol(j: Jornada, p: Encuentro, gol: Gol, ahora: number): Encuentro {
  if (p.estado !== 'en_juego' || (j.regla === 'tiempo' && (p.venceEn === null || restante(p, ahora) === 0))) throw Error('El partido no está disponible para registrar goles.');
  if (![p.local, p.visitante].includes(gol.equipo) || !j.equipos[gol.equipo]?.includes(gol.autor) || (gol.asistencia !== null && (gol.asistencia === gol.autor || !j.equipos[gol.equipo].includes(gol.asistencia)))) throw Error('Selecciona jugadores del mismo equipo.');
  const nuevo = { ...p, goles: [...p.goles, gol] };
  return j.regla === 'goles' && marcador(nuevo, gol.equipo) >= j.limite ? finalizar(nuevo, ahora) : nuevo;
}
export function finalizar(p: Encuentro, ahora: number): Encuentro {
  return { ...p, estado: 'finalizado', restanteMs: restante(p, ahora), venceEn: null };
}
export function ranking(j: Jornada) {
  return j.equipos.flat().map(nombre => {
    const goles = j.partidos.flatMap(p => p.goles);
    return { nombre, goles: goles.filter(g => g.autor === nombre).length, asistencias: goles.filter(g => g.asistencia === nombre).length, votos: Object.values(j.votos).filter(v => v === nombre).length };
  });
}
export function tabla(j: Jornada) {
  return j.equipos.map((_, equipo) => {
    let puntos = 0, gf = 0, gc = 0, pj = 0;
    for (const p of j.partidos) if (p.estado === 'finalizado' && [p.local, p.visitante].includes(equipo)) {
      const a = marcador(p, equipo), b = marcador(p, p.local === equipo ? p.visitante : p.local);
      pj++; gf += a; gc += b; puntos += a > b ? 3 : a === b ? 1 : 0;
    }
    return { equipo, pj, puntos, gf, gc };
  }).sort((a,b) => b.puntos-a.puntos || (b.gf-b.gc)-(a.gf-a.gc) || b.gf-a.gf);
}
export function votar(j: Jornada, votante: string, candidato: string): Jornada {
  const jugadores = j.equipos.flat();
  if (!terminada(j) || !jugadores.includes(votante) || !jugadores.includes(candidato) || votante === candidato || Object.prototype.hasOwnProperty.call(j.votos, votante)) throw Error('Voto no válido o ya registrado.');
  return { ...j, votos: { ...j.votos, [votante]: candidato } };
}
