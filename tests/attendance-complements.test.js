import test from 'node:test';
import assert from 'node:assert/strict';
import {seedDemo,createSession} from '../src/domain.js';
import {ensureDemoCare} from '../src/demo-care.js';
import {ensureDemoAnamnesis,saveAnamnesis,reviewAnamnesis} from '../src/anamnesis-demo.js';
import {ensureDemoDocuments,generateDemoDocument,addDemoAttachments,archiveDemoDocument} from '../src/demo-documents.js';
import {ensureDemoStock} from '../src/stock-demo.js';
import {ensureDemoFinance,addProcedureCharge,recordPayment} from '../src/finance-demo.js';
import {ensureClinicalReview,confirmClinicalReview,assertClinicalFinalization,clinicalReviewReport} from '../src/clinical-review.js';
import {sessionComplements,pendingSessionComplements,complementsOverview} from '../src/attendance-complements.js';
const setup=()=>{
 let db=seedDemo(new Date('2026-12-30T12:00:00Z'));
 for(const ensure of [ensureDemoCare,ensureDemoAnamnesis,ensureDemoDocuments,ensureDemoStock,ensureDemoFinance,ensureClinicalReview])db=ensure(db);
 const s=createSession('P-1001','Hidratação facial','2026-12-30','S-COMPL');
 Object.assign(s.data,{checkin:'yes',goal:'Objetivo fictício',assessment:'Avaliação fictícia',reviewStatus:'reviewed',
  procedure:'Hidratação facial',notes:'Procedimento fictício realizado',incidentStatus:'no',
  outcome:'Resultado fictício',instructions:'Orientações fictícias'});
 s.step=3;db.sessions.push(s);
 saveAnamnesis(db,s.patientId,{chiefConcern:'Objetivo fictício',allergies:'no',medication:'no',recentProcedure:'no'});reviewAnamnesis(db,s.patientId);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'200,00'});
 return {db,s};
};
test('documentação e pagamento pendentes são complementos, não bloqueios clínicos',()=>{
 const {db,s}=setup();
 const r=clinicalReviewReport(db,s.id);
 assert.equal(r.blockers.length,0);assert.equal(r.ready,true);
 assert.ok(r.checks.some(c=>c.id==='documents'&&!c.ok&&c.optional));
 confirmClinicalReview(db,s.id);assertClinicalFinalization(db,s.id);
 s.status='completed';
 const c=sessionComplements(db,s.id);
 assert.equal(c.documents.length,1);assert.equal(c.openCents,20000);
 assert.equal(c.missingCount,2);
});
test('documento assinado pode ser anexado e conferido após a finalização sem reabrir sessão',()=>{
 const {db,s}=setup();confirmClinicalReview(db,s.id);s.status='completed';
 const doc=generateDemoDocument(db,{patientId:s.patientId,templateId:'consent',procedureId:'PROC-3',
  sessionId:s.id,professional:'Dra. Fictícia',date:'2026-12-30'});
 db.generatedDocuments.push(doc);
 addDemoAttachments(db,doc.id,[{id:'SCAN',mimeType:'application/pdf',name:'assinatura-ficticia.pdf',size:1000}]);
 archiveDemoDocument(db,doc.id,{allPages:true,signatures:true});
 assert.equal(sessionComplements(db,s.id).documents.length,0);
 assert.equal(clinicalReviewReport(db,s.id).validReview,true);
 assert.equal(s.status,'completed');
});
test('receber pouco a pouco depois do procedimento abate o valor sem reabrir',()=>{
 const {db,s}=setup();confirmClinicalReview(db,s.id);s.status='completed';
 recordPayment(db,{kind:'session',referenceId:s.id,amount:'30',method:'pix',date:'2026-12-30'});
 assert.equal(sessionComplements(db,s.id).openCents,17000);
 recordPayment(db,{kind:'session',referenceId:s.id,amount:'170',method:'cash',date:'2026-12-30'});
 assert.equal(sessionComplements(db,s.id).missingCount,1);
 assert.equal(complementsOverview(db).payment.length,0);
 assert.equal(s.status,'completed');
});
test('pendências permanecem na central após encerramento e por paciente correta',()=>{
 const {db,s}=setup();s.status='completed';
 assert.equal(pendingSessionComplements(db,{completedOnly:true}).length,1);
 assert.equal(pendingSessionComplements(db,{patientId:'P-1002'}).length,0);
 assert.equal(complementsOverview(db).documents.length,1);
 assert.equal(complementsOverview(db).payment.length,1);
});
test('sessão finalizada sem cobrança histórica não cria dívida de valor fictício',()=>{
 const {db,s}=setup();db.procedureCharges=[];s.status='completed';
 const c=sessionComplements(db,s.id);assert.equal(c.openCents,0);
 assert.ok(c.items.some(x=>x.kind==='history'));
});
test('anamnese e registros clínicos seguem protegidos independentemente dos complementos',()=>{
 const {db,s}=setup();s.data.outcome='';
 assert.ok(clinicalReviewReport(db,s.id).blockers.some(x=>x.includes('resultado')));
 assert.throws(()=>confirmClinicalReview(db,s.id),/Pendência/);
});
