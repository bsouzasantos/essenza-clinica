import test from 'node:test';
import assert from 'node:assert/strict';
import {makeClinicalRepository,ENCOUNTER_STAGES} from '../src/clinical-core.js';

const clinic='clinica-teste';
const admin={userId:'admin-1',clinicId:clinic,role:'admin'};
const professional={userId:'prof-1',clinicId:clinic,role:'professional'};
const reception={userId:'recepcao-1',clinicId:clinic,role:'reception'};
const outsider={userId:'prof-externa',clinicId:'outra-clinica',role:'professional'};
function setup(){
  const db=makeClinicalRepository();
  const p=db.registerPatient(reception,{name:'Paciente Ficticia',email:'p@exemplo.test'});
  const proc=db.registerProcedure(professional,{name:'Limpeza de pele',durationMinutes:50});
  return {db,p,proc};
}
function begin(){
  const x=setup(),plan=x.db.createPlan(professional,{patientId:x.p.id,title:'Plano demonstrativo'});
  const visit=x.db.openVisit(professional,{patientId:x.p.id,procedureId:x.proc.id,planId:plan.id});
  return {...x,visit};
}
function fill(db,visit){
  const patch={checkin:'yes',goal:'Hidratacao',assessment:'Avaliacao ficticia',reviewStatus:'reviewed',
    procedure:'Limpeza de pele',notes:'Etapas simuladas sem paciente real',incidentStatus:'no',
    outcome:'Exemplo de resultado',instructions:'Orientacoes ficticias'};
  return db.updateVisitData(professional,visit.id,patch,visit.version);
}
test('registro pertence a uma clinica e mantem id separado do nome',()=>{
 const {db,p}=setup();assert.equal(db.listPatients(admin).length,1);
 assert.equal(db.listPatients(outsider).length,0);assert.ok(p.id!==p.name);
});
test('recepcao cria cadastro, mas nao registra procedimento',()=>{
 const {db}=setup();assert.throws(()=>db.registerProcedure(reception,{name:'Peeling'}),/permissao/);
});
test('impede plano de tratamento de outra clinica',()=>{
 const {db,p,proc}=setup();assert.throws(()=>db.openVisit(outsider,{patientId:p.id,procedureId:proc.id}),/Registro/);
});
test('impede associar plano a paciente diferente',()=>{
 const {db,p,proc}=setup();const other=db.registerPatient(admin,{name:'Outra Paciente'});
 const plan=db.createPlan(professional,{patientId:other.id,title:'Plano de teste'});
 assert.throws(()=>db.openVisit(professional,{patientId:p.id,procedureId:proc.id,planId:plan.id}),/Plano/);
});
test('atendimento inicia com quatro etapas e evento de origem',()=>{
 const {db,visit,p}=begin();assert.equal(ENCOUNTER_STAGES.length,4);
 assert.equal(visit.step,0);assert.equal(visit.version,0);
 assert.equal(db.getPatientTimeline(professional,p.id)[0].type,'started');
});
test('versao impede sobrescrever rascunho antigo',()=>{
 const {db,visit}=begin();const updated=db.updateVisitData(professional,visit.id,{checkin:'yes'},0);
 assert.equal(updated.version,1);
 assert.throws(()=>db.updateVisitData(professional,visit.id,{goal:'Outro'},0),/Versao desatualizada/);
});
test('rejeita campos desconhecidos e tipos nao textuais',()=>{
 const {db,visit}=begin();
 assert.throws(()=>db.updateVisitData(professional,visit.id,{role:'admin'},0),/Campo clinico/);
 assert.throws(()=>db.updateVisitData(professional,visit.id,{checkin:123},0),/invalido/);
});
test('nao permite pular etapa sem preparacao',()=>{
 const {db,visit}=begin();
 assert.throws(()=>db.navigateStage(professional,visit.id,2,0),/Etapa bloqueada/);
});
test('permite avancar de etapa quando completa',()=>{
 const {db,visit}=begin();let v=db.updateVisitData(professional,visit.id,{checkin:'yes'},0);
 v=db.navigateStage(professional,visit.id,1,v.version);assert.equal(v.step,1);
 assert.throws(()=>db.navigateStage(professional,visit.id,2,v.version),/Etapa bloqueada/);
});
test('pausa e retomada conservam o registro',()=>{
 const {db,visit}=begin();let v=db.updateVisitData(professional,visit.id,{checkin:'yes'},0);
 v=db.pauseVisit(professional,visit.id,'Aguardar material',v.version);
 assert.equal(v.status,'paused');assert.equal(v.data.checkin,'yes');
 assert.throws(()=>db.updateVisitData(professional,visit.id,{goal:'Nao'},v.version),/andamento/);
 v=db.resumeVisit(professional,visit.id,v.version);
 assert.equal(v.status,'in_progress');assert.equal(v.data.checkin,'yes');
});
test('conclusao bloqueada antes da ultima etapa',()=>{
 const {db,visit}=begin();const v=fill(db,visit);
 assert.throws(()=>db.completeVisit(professional,visit.id,v.version),/pendencias/);
});
test('finalizacao exige todos os registros',()=>{
 const {db,visit}=begin();let v=fill(db,visit);
 for(let i=1;i<4;i++)v=db.navigateStage(professional,visit.id,i,v.version);
 v=db.completeVisit(professional,visit.id,v.version);
 assert.equal(v.status,'completed');assert.ok(v.completedAt);
 assert.throws(()=>db.updateVisitData(professional,visit.id,{notes:'alterado'},v.version),/andamento/);
});
test('recepcao enxerga status mas nao observa a ficha clinica',()=>{
 const {db,visit}=begin();const limited=db.getVisit(reception,visit.id);
 assert.equal(limited.status,'in_progress');assert.equal(limited.data,undefined);
});
test('paciente ve apenas informacao deliberadamente publicada',()=>{
 const {db,visit,p}=begin();let v=fill(db,visit);
 for(let i=1;i<4;i++)v=db.navigateStage(professional,v.id,i,v.version);
 v=db.completeVisit(professional,v.id,v.version);
 const patient={userId:'conta-1',clinicId:clinic,role:'patient',patientId:p.id};
 assert.deepEqual(db.getPatientTimeline(patient,p.id),[]);
 const shared=db.publishFollowup(professional,{visitId:v.id,summary:'Orientacoes aprovadas para compartilhar'});
 const timeline=db.getPatientTimeline(patient,p.id);assert.equal(timeline.length,1);
 assert.equal(timeline[0].summary,shared.summary);
 assert.equal(timeline[0].actorId,undefined);
});
test('paciente nao pode visualizar outro paciente',()=>{
 const {db,p}=begin();
 const patient={userId:'conta-1',clinicId:clinic,role:'patient',patientId:'outro'};
 assert.throws(()=>db.getPatientTimeline(patient,p.id),/sem acesso/);
});
test('snapshots de leitura nao podem alterar memoria interna',()=>{
 const {db,visit}=begin();
 const got=db.getVisit(professional,visit.id);got.data.checkin='yes';
 assert.equal(db.getVisit(professional,visit.id).data.checkin,'');
});
