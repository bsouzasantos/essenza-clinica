import test from 'node:test';
import assert from 'node:assert/strict';
import {seedDemo,createSession} from '../src/domain.js';
import {ensureDemoCare} from '../src/demo-care.js';
import {ensureDemoStock} from '../src/stock-demo.js';
import {ensureDemoPortal,portalProjection,publishPortalGuidance,shareDemoPlan,
 unshareDemoPlan,submitPortalProductRequest,submitPortalAppointmentRequest,changePortalRequestStatus,clinicPortalQueue} from '../src/portal-demo.js';
const setup=()=>ensureDemoPortal(ensureDemoStock(ensureDemoCare(seedDemo(new Date('2026-12-30T12:00:00Z')))));
test('portal inicial traz apenas exemplos fictícios previamente liberados',()=>{
 const db=setup(),x=portalProjection(db,'P-1001');
 assert.equal(x.patient.name,'Marina Oliveira');assert.ok(x.guidance.length===1);
 assert.ok(x.plans.length===1);assert.ok(x.products.length>0);
});
test('projeção não revela dados clínicos, contatos, documentos, fotos nem custo interno',()=>{
 const db=setup();const s=createSession('P-1001','Peeling');s.status='completed';s.data.notes='DADO CLÍNICO NÃO PUBLICADO';
 db.sessions.push(s);db.anamnesisRecords=[{patientId:'P-1001',answers:{allergies:'yes'}}];
 db.generatedDocuments=[{patientId:'P-1001',body:'TERMO NÃO PUBLICADO'}];
 db.photoPairs=[{patientId:'P-1001',image:'FOTO NÃO PUBLICADA'}];
 const text=JSON.stringify(portalProjection(db,'P-1001'));
 for(const privateText of ['DADO CLÍNICO NÃO PUBLICADO','allergies','TERMO NÃO PUBLICADO','FOTO NÃO PUBLICADA','costCents','phone','email','notes','bodySnapshot'])
  assert.equal(text.includes(privateText),false,privateText);
});
test('paciente só enxerga sua própria projeção',()=>{
 const db=setup();const m=portalProjection(db,'P-1001'),c=portalProjection(db,'P-1002');
 assert.ok(m.guidance.length>0);assert.equal(c.guidance.length,0);
 assert.equal(c.plans.length,0);assert.ok(m.appointments.every(x=>x.service));
});
test('orientações profissionais são publicadas intencionalmente',()=>{
 const db=setup();const g=publishPortalGuidance(db,{patientId:'P-1002',title:'Orientação de teste',body:'Conteúdo fictício aprovado para visualizar.'});
 assert.equal(g.patientId,'P-1002');assert.equal(portalProjection(db,'P-1002').guidance.length,1);
 assert.equal(portalProjection(db,'P-1001').guidance.some(x=>x.id===g.id),false);
});
test('plano só aparece depois de compartilhado e pode ser retirado',()=>{
 const db=setup();unshareDemoPlan(db,{patientId:'P-1001',planId:'PLAN-DEMO-1'});
 assert.equal(portalProjection(db,'P-1001').plans.length,0);
 shareDemoPlan(db,{patientId:'P-1001',planId:'PLAN-DEMO-1'});
 assert.equal(portalProjection(db,'P-1001').plans.length,1);
 assert.throws(()=>shareDemoPlan(db,{patientId:'P-1001',planId:'PLAN-DEMO-1'}),/já foi/);
});
test('solicitação de produto não movimenta estoque nem cria venda',()=>{
 const db=setup(),before=JSON.stringify(db.stockLots),sales=db.retailSales.length;
 const request=submitPortalProductRequest(db,{patientId:'P-1001',productId:'SKU-101',quantity:2});
 assert.equal(request.status,'pending');assert.equal(JSON.stringify(db.stockLots),before);
 assert.equal(db.retailSales.length,sales);
 assert.equal(portalProjection(db,'P-1001').requests[0].title,'Sérum hidratante 30 ml');
});
test('quantidades fora de estoque são recusadas sem registrar pedido',()=>{
 const db=setup();assert.throws(()=>submitPortalProductRequest(db,{patientId:'P-1001',productId:'SKU-101',quantity:9}),/insuficiente/);
 assert.equal(db.portalRequests.length,0);
});
test('solicitar consulta não cria automaticamente agendamento',()=>{
 const db=setup(),count=db.appointments.length;
 const x=submitPortalAppointmentRequest(db,{patientId:'P-1002',service:'Hidratação facial',preferredDate:'2027-01-04'});
 assert.equal(x.status,'pending');assert.equal(db.appointments.length,count);
 assert.equal(portalProjection(db,'P-1002').requests[0].kind,'appointment');
 assert.throws(()=>submitPortalAppointmentRequest(db,{patientId:'P-1002',service:'Hidratação facial',preferredDate:'2025-01-01'}),/data/);
});
test('equipe acompanha solicitações e mudança de status',()=>{
 const db=setup();const req=submitPortalProductRequest(db,{patientId:'P-1001',productId:'SKU-101'});
 changePortalRequestStatus(db,{requestId:req.id,status:'contacted'});
 assert.equal(clinicPortalQueue(db)[0].status,'contacted');
 changePortalRequestStatus(db,{requestId:req.id,status:'resolved'});
 assert.throws(()=>changePortalRequestStatus(db,{requestId:req.id,status:'pending'}),/encerrada/);
});
test('persistência posterior não repovoa compartilhamentos removidos',()=>{
 const db=setup();db.portalGuidance=[];db.portalSharedPlans=[];db.portalRequests=[];
 const next=ensureDemoPortal(db);assert.equal(next.portalGuidance.length,0);assert.equal(next.portalSharedPlans.length,0);
});
