import type { Jornada } from '../comunidad/model';
// Presentation scale only: original server Elo remains untouched.
export const nivel = (elo: number) => Math.max(1, Math.min(10, 1+(elo-1000)/100));
export const nivelTexto = (elo: number) => nivel(elo).toFixed(2);
export const division = (elo: number) => {const n=nivel(elo);return n<3?'Bronce':n<5?'Plata':n<7?'Oro':n<9?'Diamante':'Pelotero';};
export function eloAmigos(jornadas: Jornada[], grupoId: string, nombres: string[]) {
 const scores=new Map<string,{elo:number;partidos:number;victorias:number}>(nombres.map(n=>[n,{elo:1000,partidos:0,victorias:0}]));
 const get=(n:string)=>{let r=scores.get(n);if(!r){r={elo:1000,partidos:0,victorias:0};scores.set(n,r);}return r;};
 const orden=[...jornadas].filter(j=>j.grupoId===grupoId).sort((a,b)=>a.creadoEn.localeCompare(b.creadoEn)||a.id.localeCompare(b.id));
 for(const j of orden) for(const p of j.partidos) if(p.estado==='finalizado'){
   const a=j.equipos[p.local],b=j.equipos[p.visitante];if(!a?.length||!b?.length)continue;
   const avg=(t:string[])=>t.reduce((s,n)=>s+get(n).elo,0)/t.length;
   const ga=p.goles.filter(g=>g.equipo===p.local).length,gb=p.goles.filter(g=>g.equipo===p.visitante).length;
   const resultado=ga>gb?1:ga<gb?0:0.5;const esperado=1/(1+10**((avg(b)-avg(a))/400));const delta=32*(resultado-esperado);
   for(const [t,d,win] of [[a,delta,resultado===1],[b,-delta,resultado===0]] as const) for(const n of t){const r=get(n);r.elo+=d;r.partidos++;if(win)r.victorias++;}
 }
 return [...scores].filter(([n])=>nombres.includes(n)).map(([nombre,r])=>({nombre,...r})).sort((a,b)=>b.elo-a.elo||a.nombre.localeCompare(b.nombre));
}
