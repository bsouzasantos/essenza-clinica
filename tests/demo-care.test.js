import test from 'node:test';
import assert from 'node:assert/strict';
import {seedDemo,createSession} from '../src/domain.js';
import {ensureDemoCare,createDemoProcedure,createDemoPlan,progressForPlan,timelineForPatient} from '../src/demo-care.js';
test('inicialização conserva os dados locais existentes',()=>{
 const stored=seedDemo(new Date('2026-12-29T12:00:00'));stored.patients.push({id:'P-custom',name:'Teste'});
 const ready=ensureDemoCare(stored);assert.equal(ready.patients.length,5);assert.equal(ready.procedures.length,6);
 assert.equal(ready.treatmentPlans.length,1);assert.equal(stored.treatmentPlans,undefined);
});
test('não repovoa catálogo nem planos já existentes',()=>{
 const data=ensureDemoCare(seedDemo());data.procedures=[];data.treatmentPlans=[];
 const ready=ensureDemoCare(data);assert.equal(ready.procedures.length,0);assert.equal(ready.treatmentPlans.length,0);
});
test('catálogo usa nomes únicos e duração válida',()=>{
 const db=ensureDemoCare(seedDemo());assert.throws(()=>createDemoProcedure(db,{name:'Peeling',duration:45}),/existe/);
 assert.throws(()=>createDemoProcedure(db,{name:'Novo',duration:5}),/duração/);
 const p=createDemoProcedure(db,{name:'  Tratamento fictício  ',duration:75,category:'Facial'});
 assert.equal(p.name,'Tratamento fictício');assert.equal(p.duration,75);assert.equal(p.active,true);
});
test('plano pertence a paciente e procedimento cadastrado',()=>{
 const db=ensureDemoCare(seedDemo());
 assert.throws(()=>createDemoPlan(db,{patientId:'P-xyz',procedureId:'PROC-1',title:'Plano',totalSessions:2}),/Paciente/);
 assert.throws(()=>createDemoPlan(db,{patientId:'P-1001',procedureId:'PROC-xyz',title:'Plano',totalSessions:2}),/procedimento/);
 const p=createDemoPlan(db,{patientId:'P-1001',procedureId:'PROC-2',title:'  Tratamento ',totalSessions:3});
 assert.equal(p.patientId,'P-1001');assert.equal(p.totalSessions,3);
});
test('limita quantidade de sessões a uma faixa segura',()=>{
 const db=ensureDemoCare(seedDemo());const b={patientId:'P-1001',procedureId:'PROC-2',title:'Plano'};
 assert.throws(()=>createDemoPlan(db,{...b,totalSessions:0}),/sessões/);
 assert.throws(()=>createDemoPlan(db,{...b,totalSessions:25}),/sessões/);
});
test('progresso considera exclusivamente sessões concluídas daquele plano e paciente',()=>{
 const db=ensureDemoCare(seedDemo());const plan=db.treatmentPlans[0];
 const a=createSession('P-1001','Hidratação facial');a.planId=plan.id;a.status='completed';
 const b=createSession('P-1001','Hidratação facial');b.planId=plan.id;b.status='paused';
 const c=createSession('P-1002','Hidratação facial');c.planId=plan.id;c.status='completed';
 const p=progressForPlan(plan,[a,b,c]);assert.deepEqual(p,{completed:1,remaining:3,inProgress:1,percent:25});
});
test('linha do tempo mantém separados os pacientes',()=>{
 const db=ensureDemoCare(seedDemo());const s=createSession('P-1001','Peeling');
 s.events.push({type:'completed',details:'Sessão fictícia',at:'2026-12-30T12:00:00Z'});
 db.sessions.push(s);
 assert.ok(timelineForPatient(db,'P-1001').some(e=>e.title==='Atendimento concluído'));
 assert.ok(!timelineForPatient(db,'P-1002').some(e=>e.title==='Atendimento concluído'));
 assert.deepEqual(timelineForPatient(db,'P-inexistente'),[]);
});
