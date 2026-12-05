const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,p)=>m._compile(ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,p);
const {nivelTexto,division,eloAmigos}=require('../src/features/competicion/niveles.ts');
assert.equal(nivelTexto(1015.3404),'1.15');assert.equal(nivelTexto(950),'1.00');assert.equal(nivelTexto(2500),'10.00');
assert.deepEqual([1000,1200,1400,1600,1800].map(division),['Bronce','Plata','Oro','Diamante','Pelotero']);
const j={id:'j',grupoId:'a',creadoEn:'2026-12-05',equipos:[['A','B'],['C','D']],partidos:[{id:'m',local:0,visitante:1,estado:'finalizado',goles:[{autor:'A',equipo:0}]}]};
const names=['A','B','C','D'];const a=eloAmigos([j],'a',names);assert.equal(a[0].elo,1016);assert.equal(a[2].elo,984);assert.equal(a[0].partidos,1);assert.equal(a[0].victorias,1);assert.equal(eloAmigos([j],'b',names)[0].elo,1000);assert.deepEqual(eloAmigos([j],'a',names),a);assert.equal(eloAmigos([{...j,partidos:[{...j.partidos[0],estado:'en_juego'}]}],'a',names)[0].partidos,0);
assert.equal(eloAmigos([{...j,partidos:[{...j.partidos[0],goles:[]}]}],'a',names)[0].elo,1000);
console.log('OK: niveles 1–10, divisiones, resultados privados, aislamiento por grupo y cálculo reproducible');
