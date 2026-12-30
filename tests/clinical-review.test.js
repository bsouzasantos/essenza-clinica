import test from 'node:test';
import assert from 'node:assert/strict';
import {seedDemo,createSession} from '../src/domain.js';
import {ensureDemoCare} from '../src/demo-care.js';
import {ensureDemoAnamnesis,saveAnamnesis,reviewAnamnesis} from '../src/anamnesis-demo.js';
import {ensureDemoDocuments,generateDemoDocument,addDemoAttachments,archiveDemoDocument} from '../src/demo-documents.js';
import {ensureDemoStock,recordConsumption} from '../src/stock-demo.js';
import {ensureDemoFinance,addProcedureCharge} from '../src/finance-demo.js';
import {ensureClinicalReview,clinicalReviewReport,confirmClinicalReview,assertClinicalFinalization,clinicalPatientSummary} from '../src/clinical-review.js';
const make=()=>{
 let db=seedDemo(new Date('2026-12-30T12:00:00Z'));
 db=ensureDemoCare(db);
 db=ensureDemoAnamnesis(db);
 db=ensureDemoDocuments(db);
 db=ensureDemoStock(db);
 db=ensureDemoFinance(db);
 return ensureClinicalReview(db);
};
const prepared=()=>{
 const db=make();const s=createSession('P-1001','Hidratação facial','2026-12-30','SESS-V16');db.sessions.push(s);s.step=3;
 Object.assign(s.data,{checkin:'yes',goal:'Hidratação de demonstração',assessment:'Avaliação fictícia realizada',
  reviewStatus:'reviewed',procedure:'Hidratação facial',notes:'Procedimento de demonstração',
  incidentStatus:'no',outcome:'Resultado demonstrativo',instructions:'Orientações demonstrativas'});
 const ans={chiefConcern:'Objetivo fictício',allergies:'no',medication:'no',recentProcedure:'no'};
 saveAnamnesis(db,s.patientId,ans);reviewAnamnesis(db,s.patientId);
 const doc=generateDemoDocument(db,{patientId:s.patientId,templateId:'consent',procedureId:'PROC-3',sessionId:s.id,
  professional:'Dra. Exemplo',date:'2026-12-30'});
 db.generatedDocuments.push(doc);
 addDemoAttachments(db,doc.id,[{id:'SCAN-V16',mimeType:'application/pdf',name:'termo-ficticio.pdf',size:2048}]);
 archiveDemoDocument(db,doc.id,{allPages:true,signatures:true});
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'120,00'});
 return {db,s,doc};
};
test('revisão da sessão lista pendências reais sem fabricar dados',()=>{
 const db=make(),s=createSession('P-1001','Hidratação facial','2026-12-30','S1');db.sessions.push(s);
 const r=clinicalReviewReport(db,s.id);
 assert.ok(r.blockers.length>=5);
 assert.equal(r.validReview,false);assert.equal(r.docsArchived,0);
});
test('com anamnese, documentos físicos e preço explícito a conferência final é permitida',()=>{
 const {db,s}=prepared();
 const r=clinicalReviewReport(db,s.id);assert.equal(r.ready,true);
 confirmClinicalReview(db,s.id);
 assert.equal(assertClinicalFinalization(db,s.id).validReview,true);
 assert.equal(s.events.some(e=>e.type==='clinical_review'),true);
});
test('mudança no atendimento após revisão invalida aprovação anterior',()=>{
 const {db,s}=prepared();confirmClinicalReview(db,s.id);
 s.data.outcome='Resultado revisado e ampliado';assert.equal(clinicalReviewReport(db,s.id).staleReview,true);
 assert.throws(()=>assertClinicalFinalization(db,s.id),/Confirme novamente/);
 confirmClinicalReview(db,s.id);assert.equal(assertClinicalFinalization(db,s.id).validReview,true);
});
test('troca de valor cobrado ou termo físico muda a conferência',()=>{
 const {db,s,doc}=prepared();confirmClinicalReview(db,s.id);
 db.procedureCharges[0].unitPriceCents=14000;
 assert.throws(()=>assertClinicalFinalization(db,s.id),/Confirme novamente/);
 confirmClinicalReview(db,s.id);
 doc.status='awaiting_review';assert.ok(clinicalReviewReport(db,s.id).administrativePending.some(x=>x.includes('Termo')));
 assert.equal(clinicalReviewReport(db,s.id).validReview,true);
});
test('anamnese alterada requer nova revisão pela profissional',()=>{
 const {db,s}=prepared();confirmClinicalReview(db,s.id);
 saveAnamnesis(db,s.patientId,{chiefConcern:'Novo objetivo fictício'});
 assert.ok(clinicalReviewReport(db,s.id).blockers.some(x=>x.includes('Anamnese')));
});
test('registros de consumo e comparativos da sessão invalidam conferência anterior',()=>{
 const {db,s}=prepared();confirmClinicalReview(db,s.id);
 recordConsumption(db,{productId:'SKU-104',procedureId:'PROC-3',quantity:1,sessionId:s.id},'2026-12-30');
 assert.ok(clinicalReviewReport(db,s.id).staleReview);
});
test('não é possível conferir antes da etapa final ou depois de concluído',()=>{
 const {db,s}=prepared();s.step=2;
 assert.throws(()=>confirmClinicalReview(db,s.id),/última etapa/);
 s.step=3;s.status='completed';
 assert.throws(()=>confirmClinicalReview(db,s.id),/última etapa/);
});
test('não modifica sessões históricas, mantendo estado anterior como legado',()=>{
 const {db,s}=prepared();s.status='completed';
 const next=ensureClinicalReview(db),old=next.sessions.find(x=>x.id===s.id);
 assert.equal(old.clinicalReview,null);
 assert.equal(clinicalReviewReport(next,old.id).validReview,false);
});
test('resumo por paciente não mistura dados de pacientes diferentes',()=>{
 const {db,s}=prepared();
 const other=createSession('P-1002','Limpeza de pele','2026-12-30','S-OTHER');db.sessions.push(other);
 const items=clinicalPatientSummary(db,'P-1001');
 assert.equal(items.length,1);assert.equal(items[0].session.id,s.id);
});
