import {supabase} from '@/lib/supabase';
// Adaptación explícita de nombres SQL a contratos TS. Las RPC ya camelCase se conservan.
export function camel<T>(value: unknown): T {
  if (Array.isArray(value)) return value.map(v=>camel(v)) as T;
  if (value !== null && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k,v])=>[k.replace(/_([a-z])/g,(_,c:string)=>c.toUpperCase()),camel(v)])) as T;
  return value as T;
}
export async function rpc<T>(name:string,args:Record<string,unknown>={}):Promise<T>{
 const {data,error}=await supabase.rpc(name,args);
 if(error) throw new Error(error.message);
 return camel<T>(data);
}
export async function rows<T>(table:string, filters:Record<string,string>={}):Promise<T[]>{
 let q=supabase.from(table).select('*');
 for(const [k,v] of Object.entries(filters)) q=q.eq(k,v);
 const {data,error}=await q;
 if(error) throw new Error(error.message);
 return camel<T[]>(data??[]);
}
export function required<T>(v:T|undefined,message='Registro inexistente o sin permiso'):T{if(v===undefined)throw new Error(message);return v;}

export async function rpcRow<T>(name:string,args:Record<string,unknown>):Promise<T>{
 const value=await rpc<T|T[]>(name,args);
 if(value===null)throw new Error('Respuesta vacía');
 return Array.isArray(value)?required(value[0]):value;
}
