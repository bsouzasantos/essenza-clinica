import test from 'node:test';
import assert from 'node:assert/strict';
import {seedDemo,createSession} from '../src/domain.js';
import {ensureDemoCare} from '../src/demo-care.js';
import {ensureDemoPhotos,photoPairsForPatient,createDemoPhotoPair,photoTimeline} from '../src/demo-photos.js';
const fresh=()=>ensureDemoPhotos(ensureDemoCare(seedDemo(new Date('2026-12-29T12:00:00Z'))));
const valid={patientId:'P-1001',procedureId:'PROC-3',title:'Evolução demonstrativa',dateBefore:'2026-11-11',dateAfter:'2026-12-29',palette:'rose'};
test('prévia contém apenas comparativos de ilustrações fictícias',()=>{
 const db=fresh();assert.equal(db.photoPairs.length,3);assert.equal(db.photoPairs.every(x=>x.shared===false),true);
 assert.equal(db.photoPairs.every(x=>!x.dataUrl&&!x.imageBefore&&!x.imageAfter),true);
});
test('comparativos isolados por paciente',()=>{
 const db=fresh();assert.equal(photoPairsForPatient(db,'P-1001').length,2);
 assert.equal(photoPairsForPatient(db,'P-1003').length,1);
 assert.equal(photoPairsForPatient(db,'P-1002').length,0);
});
test('não repovoa galeria que foi deliberadamente esvaziada',()=>{
 const db=fresh();db.photoPairs=[];assert.deepEqual(ensureDemoPhotos(db).photoPairs,[]);
});
test('valida paciente e procedimento existentes',()=>{
 const db=fresh();
 assert.throws(()=>createDemoPhotoPair(db,{...valid,patientId:'P-inexistente'}),/Paciente/);
 assert.throws(()=>createDemoPhotoPair(db,{...valid,procedureId:'PROC-inexistente'}),/procedimento/);
});
test('impede datas invertidas e títulos muito curtos',()=>{
 const db=fresh();assert.throws(()=>createDemoPhotoPair(db,{...valid,dateBefore:'2026-12-30'}),/datas/);
 assert.throws(()=>createDemoPhotoPair(db,{...valid,title:'Oi'}),/Título/);
});
test('a sessão vinculada deve pertencer à mesma paciente',()=>{
 const db=fresh();const session=createSession('P-1003','Limpeza de pele');db.sessions.push(session);
 assert.throws(()=>createDemoPhotoPair(db,{...valid,sessionId:session.id}),/sessão/);
});
test('criação gera registro sem conteúdo clínico e sem compartilhamento',()=>{
 const db=fresh();const x=createDemoPhotoPair(db,valid);
 assert.equal(x.patientId,'P-1001');assert.equal(x.shared,false);
 assert.equal(x.palette,'rose');assert.equal('imageBefore' in x,false);
});
test('timeline ordenada conforme o segundo registro',()=>{
 const db=fresh();const list=photoTimeline(db,'P-1001');
 assert.equal(list.length,2);assert.ok(list[0].date>=list[1].date);
});
