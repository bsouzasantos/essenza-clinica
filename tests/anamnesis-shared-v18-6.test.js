import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {seedDemo,createSession} from '../src/domain.js';
import {ensureDemoCare} from '../src/demo-care.js';
import {ensureDemoAnamnesis,getAnamnesisRecord,getAnamnesisStatus,saveAnamnesis,reviewAnamnesis,sendAnamnesisRequest,cancelAnamnesisRequest,savePortalAnamnesisDraft,submitPortalAnamnesis,resolveAnamnesisReceipt,portalAnamnesisProjection,pendingAnamnesisSignatures,anamnesisWorkflowStatus,makeAnamnesisQuestion} from '../src/anamnesis-demo.js';
import {ensureDemoPhotos} from '../src/demo-photos.js';
import {ensureDemoDocuments,generateAnamnesisDocument,addDemoAttachments,archiveDemoDocument,documentPages,documentAttachmentLimit,pendingMandatoryDocuments} from '../src/demo-documents.js';
import {printableDocumentMarkup} from '../src/documents-view.js';
import {ensureAgendaPro} from '../src/agenda-pro.js';
import {ensureDemoStock} from '../src/stock-demo.js';
import {ensureDemoPortal,portalProjection} from '../src/portal-demo.js';
import {ensureDemoAdministration} from '../src/admin-demo.js';
import {ensureDemoFinance,addProcedureCharge} from '../src/finance-demo.js';
import {ensureDemoCommunications} from '../src/communications-demo.js';
import {ensureClinicalReview,confirmClinicalReview,clinicalReviewReport} from '../src/clinical-review.js';
import {finishIntegratedAttendance,integratedConsistencyReport,setIntegratedCheckin} from '../src/workflow-integration.js';
import {operationsAlerts,filterOperationsAlerts} from '../src/operations-demo.js';
const day='2026-12-31',pid='P-1001',other='P-1002',answers={chiefConcern:'Resposta da paciente fictícia',allergies:'no',medication:'no',recentProcedure:'no'};
function setup(){let db=seedDemo(new Date(day+'T12:00:00Z'));for(const fn of [ensureDemoCare,ensureDemoAnamnesis,ensureDemoPhotos,ensureDemoDocuments,ensureAgendaPro,ensureDemoStock,ensureDemoPortal,ensureDemoAdministration,ensureDemoFinance,ensureDemoCommunications,ensureClinicalReview])db=fn(db);return db;}
function receive(db,raw=answers){const r=sendAnamnesisRequest(db,pid);submitPortalAnamnesis(db,pid,r.id,raw);return r;}
function generate(db){reviewAnamnesis(db,pid);return generateAnamnesisDocument(db,{patientId:pid,professionalId:'PRO-01',date:day});}
const pdf={id:'F-test',name:'assinatura-ficticia.pdf',mimeType:'application/pdf',size:1024};
test('V18.6 convite individual usa perguntas existentes, sem ficha profissional ou outras pacientes',()=>{
 const db=setup();saveAnamnesis(db,pid,{...answers,chiefConcern:'INFORMAÇÃO INTERNA',medicationNotes:'SOMENTE CLÍNICA'});
 const req=sendAnamnesisRequest(db,pid);assert.equal(anamnesisWorkflowStatus(db,pid).state,'sent');
 assert.equal(req.questions.length,db.anamnesisTemplate.length);assert.throws(()=>sendAnamnesisRequest(db,pid),/em aberto/);
 const form=portalProjection(db,pid,{today:day}).anamnesisForm;assert.equal(form.id,req.id);assert.deepEqual(form.answers,{});
 assert.doesNotMatch(JSON.stringify(form),/INFORMAÇÃO INTERNA|SOMENTE CLÍNICA/);assert.equal(portalAnamnesisProjection(db,other),null);
 assert.throws(()=>savePortalAnamnesisDraft(db,other,req.id,answers),/não localizado/);
 assert.throws(()=>submitPortalAnamnesis(db,other,req.id,answers),/não localizado/);
});
test('V18.6 rascunho parcial permanece na paciente e envio incompleto é rejeitado sem alterar prontuário',()=>{
 const db=setup(),req=sendAnamnesisRequest(db,pid);
 savePortalAnamnesisDraft(db,pid,req.id,{chiefConcern:'Rascunho'});assert.equal(req.status,'draft');
 assert.equal(portalAnamnesisProjection(db,pid).answers.chiefConcern,'Rascunho');assert.equal(getAnamnesisRecord(db,pid),null);
 assert.throws(()=>submitPortalAnamnesis(db,pid,req.id,{allergies:'no'}),/obrigatórias/);assert.equal(req.status,'draft');
 assert.throws(()=>savePortalAnamnesisDraft(db,pid,req.id,{allergies:'invalid'}),/Resposta inválida/);
});
test('V18.6 envio incorpora automaticamente e exige nova revisão, respostas originais não mudam',()=>{
 const db=setup();saveAnamnesis(db,pid,{...answers,chiefConcern:'Versão anterior',medicationNotes:'Nota antiga'});reviewAnamnesis(db,pid);
 const req=receive(db);const record=getAnamnesisRecord(db,pid);
 assert.equal(record.source,'patient');assert.equal(record.answers.chiefConcern,answers.chiefConcern);assert.equal(record.answers.medicationNotes,'');assert.equal(record.version,2);
 assert.equal(getAnamnesisStatus(db,pid).reviewed,false);assert.equal(req.resolution,'applied');
 assert.throws(()=>submitPortalAnamnesis(db,pid,req.id,answers),/encerrado/);
 saveAnamnesis(db,pid,{chiefConcern:'Complemento profissional'});
 assert.equal(req.submittedAnswers.chiefConcern,answers.chiefConcern);assert.equal(getAnamnesisRecord(db,pid).history.at(-1).answers.chiefConcern,answers.chiefConcern);
 assert.equal(portalAnamnesisProjection(db,pid).answers,undefined);
 assert.ok(operationsAlerts(db,day).items.some(x=>x.id==='anamnesis-review:'+req.id));reviewAnamnesis(db,pid);
 assert.equal(operationsAlerts(db,day).items.some(x=>x.id==='anamnesis-review:'+req.id),false);
});
test('V18.6 conflito não sobrescreve ficha, ambas as opções conservam originais e invalidam revisão',()=>{
 for(const decision of ['apply','keep']){
  const db=setup(),req=sendAnamnesisRequest(db,pid);
  saveAnamnesis(db,pid,{...answers,chiefConcern:'Profissional preencheu enquanto aguardava'});reviewAnamnesis(db,pid);
  submitPortalAnamnesis(db,pid,req.id,answers);
  assert.equal(getAnamnesisRecord(db,pid).answers.chiefConcern,'Profissional preencheu enquanto aguardava');
  assert.equal(getAnamnesisStatus(db,pid).awaitingResolution,true);assert.throws(()=>reviewAnamnesis(db,pid),/escolha/);
  assert.throws(()=>sendAnamnesisRequest(db,pid),/em aberto/);
  resolveAnamnesisReceipt(db,pid,req.id,decision);assert.equal(req.submittedAnswers.chiefConcern,answers.chiefConcern);
  assert.equal(getAnamnesisRecord(db,pid).answers.chiefConcern,decision==='apply'?answers.chiefConcern:'Profissional preencheu enquanto aguardava');
  assert.equal(getAnamnesisStatus(db,pid).reviewed,false);reviewAnamnesis(db,pid);assert.equal(getAnamnesisStatus(db,pid).reviewed,true);
 }
});
test('V18.6 retirada do convite permite profissional preencher e reenviar sem liberar rascunho antigo',()=>{
 const db=setup(),req=sendAnamnesisRequest(db,pid);
 savePortalAnamnesisDraft(db,pid,req.id,{chiefConcern:'Rascunho antigo'});cancelAnamnesisRequest(db,pid,req.id);
 assert.equal(portalAnamnesisProjection(db,pid),null);assert.throws(()=>submitPortalAnamnesis(db,pid,req.id,answers),/encerrado/);
 saveAnamnesis(db,pid,answers);const doc=generate(db);assert.equal(doc.anamnesisSnapshot.source,'professional');assert.equal(doc.sessionId,null);
 const next=sendAnamnesisRequest(db,pid);assert.notEqual(next.id,req.id);assert.deepEqual(portalAnamnesisProjection(db,pid).answers,{});
});
test('V18.6 documento imutável, impressão de todas as páginas, assinatura por versão sem afetar termos',()=>{
 const db=setup();receive(db,{...answers,chiefConcern:'Longa resposta '.repeat(92)});
 assert.throws(()=>generateAnamnesisDocument(db,{patientId:pid,professionalId:'PRO-01'}),/revise/);
 const doc=generate(db),body=doc.body;assert.ok(doc.pageCount>1);assert.equal(documentPages(doc).length,doc.pageCount);
 assert.equal((printableDocumentMarkup(doc).match(/Paciente ou responsável/g)||[]).length,doc.pageCount);
 assert.equal((printableDocumentMarkup(doc).match(/Profissional responsável<\/strong>/g)||[]).length,doc.pageCount);
 assert.equal(generateAnamnesisDocument(db,{patientId:pid,professionalId:'PRO-02'}).id,doc.id);
 assert.equal(pendingAnamnesisSignatures(db,pid).length,1);assert.equal(filterOperationsAlerts(operationsAlerts(db,day).items,{opsFilter:'anamnesis'}).filter(x=>x.category==='documents').length,1);
 addDemoAttachments(db,doc.id,[pdf]);assert.throws(()=>archiveDemoDocument(db,doc.id,{allPages:true,signatures:false}),/assinaturas/);
 archiveDemoDocument(db,doc.id,{allPages:true,signatures:true});assert.equal(pendingAnamnesisSignatures(db,pid).length,0);
 assert.equal(anamnesisWorkflowStatus(db,pid).state,'archived');
 saveAnamnesis(db,pid,{chiefConcern:'Nova versão'});const next=generate(db);
 assert.notEqual(next.id,doc.id);assert.equal(doc.body,body);assert.equal(doc.status,'archived');assert.equal(next.anamnesisVersion,doc.anamnesisVersion+1);
 assert.equal(pendingAnamnesisSignatures(db,pid).length,1);
 assert.equal(integratedConsistencyReport(db).issues.filter(x=>x.type==='document'||x.type==='anamnesis').length,0);
});
test('V18.6 fotos insuficientes não arquivam documento; todas as páginas têm espaço de assinatura',()=>{
 const db=setup();saveAnamnesis(db,pid,{...answers,chiefConcern:'Texto longo '.repeat(120),expectations:'Expectativa '.repeat(120),allergyNotes:'Detalhes '.repeat(150),medicationNotes:'Detalhes '.repeat(150),routine:'Rotina '.repeat(180)});
 const doc=generate(db),photos=Array.from({length:doc.pageCount},(_,i)=>({id:'IMG-'+i,name:'pagina-'+i+'.png',mimeType:'image/png',size:512}));
 assert.ok(documentAttachmentLimit(doc)>=doc.pageCount);addDemoAttachments(db,doc.id,photos.slice(0,1));
 assert.throws(()=>archiveDemoDocument(db,doc.id,{allPages:true,signatures:true}),/Faltam fotos/);
 addDemoAttachments(db,doc.id,photos.slice(1));archiveDemoDocument(db,doc.id,{allPages:true,signatures:true});assert.equal(doc.status,'archived');
});
test('V18.6 nova pergunta depois de convite fica no modelo profissional e exige revisão da versão',()=>{
 const db=setup(),req=sendAnamnesisRequest(db,pid);
 const q=makeAnamnesisQuestion(db,{label:'Nova pergunta fictícia obrigatória?',type:'yesno',required:'yes'});db.anamnesisTemplate.push(q);
 assert.equal(portalAnamnesisProjection(db,pid).questions.some(x=>x.id===q.id),false);
 submitPortalAnamnesis(db,pid,req.id,answers);assert.throws(()=>reviewAnamnesis(db,pid),/obrigatorias/);
 saveAnamnesis(db,pid,{[q.id]:'no'});const a=generate(db);
 db.anamnesisTemplate.push(makeAnamnesisQuestion(db,{label:'Nova pergunta opcional fictícia?',type:'textarea'}));
 assert.equal(getAnamnesisStatus(db,pid).reviewed,false);const b=generate(db);assert.notEqual(a.id,b.id);assert.ok(b.anamnesisVersion>a.anamnesisVersion);
});
test('V18.6 finalização clínica exige revisão mas não assinatura física ou documento de anamnese',()=>{
 const db=setup(),s=createSession(pid,'Hidratação facial',day);db.sessions.push(s);setIntegratedCheckin(db,s.id,true);
 Object.assign(s.data,{checkin:'yes',goal:'Objetivo fictício',assessment:'Avaliação fictícia',reviewStatus:'reviewed',procedure:'Hidratação facial',notes:'Procedimento fictício',incidentStatus:'no',outcome:'Resultado fictício',instructions:'Orientações fictícias'});
 s.step=3;addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'100,00'});receive(db);
 assert.ok(clinicalReviewReport(db,s.id).blockers.some(x=>x.includes('Anamnese')));assert.throws(()=>confirmClinicalReview(db,s.id),/Pendência/);
 reviewAnamnesis(db,pid);confirmClinicalReview(db,s.id);finishIntegratedAttendance(db,s.id);
 assert.equal(s.status,'completed');assert.equal(pendingAnamnesisSignatures(db,pid).length,1);assert.equal(pendingMandatoryDocuments(db,s.id).length,1);
 const old=s.clinicalReview.snapshot.anamnesis.record.answers.chiefConcern;saveAnamnesis(db,pid,{chiefConcern:'Alteração posterior'});assert.equal(s.clinicalReview.snapshot.anamnesis.record.answers.chiefConcern,old);
});
function load(){
 const program=readFileSync(new URL('../preview.html',import.meta.url),'utf8').match(/<script>([\s\S]+)<\/script>/)[1],events={},stored=new Map(),nodes={};
 const app={innerHTML:'',querySelector(q){return nodes[q]||null},addEventListener(k,fn){events[k]=fn},append(){}};
 const ctx=vm.createContext({console,crypto:webcrypto,FormData:class{constructor(form){this.entries=Object.entries(form.values||{})}*[Symbol.iterator](){yield* this.entries}},document:{querySelector(q){return q==='#app'?app:null},createElement(){return {dataset:{}}}},localStorage:{getItem(k){return stored.get(k)||null},setItem(k,v){stored.set(k,v)}},window:{scrollTo(){},addEventListener(){}},navigator:{},location:{hostname:''},setTimeout(){return 0},clearTimeout(){},confirm(){return true}});
 vm.runInContext(program,ctx,{timeout:3000});
 vm.runInContext("enterDemoAccess({profile:'professional',identifier:db.demoAccess.owner.cpf,password:DEMO_LOGIN_PASSWORD})",ctx);
 const run=code=>vm.runInContext(code,ctx,{timeout:3000}),act=(action,fields={})=>run('handleAction({dataset:'+JSON.stringify({action,...fields})+'})');
 const submit=(id,values,value)=>events.submit({target:{id,values,dataset:{}},submitter:{value},preventDefault(){}});
 return {app,run,act,submit,nodes,stored,events};
}
test('V18.6 HTML independente: clínica envia, portal salva e envia, clínica revisa e gera documento',()=>{
 const {app,run,act,submit,nodes}=load();
 act('open-patient',{id:pid});act('patient-tab',{tab:'anamnesis'});assert.match(app.innerHTML,/Enviar formulário ao portal/);
 act('anam-send');assert.match(app.innerHTML,/Enviada/);const id=run('latestAnamnesisRequest(db,ui.patientId).id');
 act('anam-preview-portal');assert.equal(run('ui.portalMode'),'patient');assert.match(app.innerHTML,/portal-anamnesis-form/);
 submit('portal-anamnesis-form',{requestId:id,'ans:chiefConcern':'Rascunho'},'draft');assert.match(app.innerHTML,/Rascunho/);
 submit('portal-anamnesis-form',{requestId:id,...Object.fromEntries(Object.entries(answers).map(([k,v])=>['ans:'+k,v]))},'send');
 assert.match(app.innerHTML,/Formulário recebido/);act('portal-team');assert.equal(run('ui.patientTab'),'anamnesis');
 assert.match(app.innerHTML,/Respostas originais/);act('review-anamnesis');act('anam-generate-document');
 assert.match(app.innerHTML,/anamnesis-document-form/);submit('anamnesis-document-form',{professionalId:'PRO-01'});
 assert.equal(run('ui.patientTab'),'documents');assert.match(app.innerHTML,/Anamnese · versão 1/);
 const docId=run('currentDoc().id');run('addDemoAttachments(db,'+JSON.stringify(docId)+','+JSON.stringify([pdf])+')');nodes['#doc-confirm-pages']={checked:true};nodes['#doc-confirm-signatures']={checked:true};act('doc-archive');
 assert.equal(run('currentDoc().status'),'archived');act('patient-tab',{tab:'anamnesis'});assert.match(app.innerHTML,/Arquivada/);
});
