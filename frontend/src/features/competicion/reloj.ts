export type FaseReloj='primer_tiempo'|'medio_tiempo'|'segundo_tiempo'|'penales'|'finalizado';
export type DatosReloj={relojSegundos?:number;relojDesde?:string|null;relojFase?:FaseReloj;estado:string};
export function segundosReloj(m:DatosReloj,duracion:number,ahora=Date.now()){
 const limite=m.relojFase==='primer_tiempo'||!m.relojFase?Math.floor(duracion*30):duracion*60;
 const inicio=m.relojDesde?Date.parse(m.relojDesde):NaN;
 const extra=m.estado==='en_juego'&&Number.isFinite(inicio)?Math.max(0,Math.floor((ahora-inicio)/1000)):0;
 return Math.max(0,Math.min(limite,(m.relojSegundos??0)+extra));
}
export const formatoReloj=(seg:number)=>`${String(Math.floor(seg/60)).padStart(2,'0')}:${String(seg%60).padStart(2,'0')}`;
