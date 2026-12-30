import test from 'node:test';
import assert from 'node:assert/strict';
import {seedDemo,createSession} from '../src/domain.js';
import {ensureDemoCare} from '../src/demo-care.js';
import {ensureDemoStock,stockCounts} from '../src/stock-demo.js';
import {ensureAgendaPro} from '../src/agenda-pro.js';
import {ensureDemoPortal,portalProjection} from '../src/portal-demo.js';
import {ensureDemoDocuments} from '../src/demo-documents.js';
import {operationsOverview,seedOperationsScenario,completeAppointmentRequest,completeProductRequest,operationsRequestDetail} from '../src/operations-demo.js';
const setup=()=>ensureDemoPortal(ensureDemoDocuments(ensureAgendaPro(ensureDemoStock(ensureDemoCare(seedDemo(new Date('2026-12-30T12:00:00Z')))))));
test('cenário de exemplo é explícito, não duplica pedidos ao tentar de novo',()=>{
 const db=setup();assert.equal(db.portalRequests.length,0);
 assert.equal(seedOperationsScenario(db,'2026-12-30'),2);
 assert.equal(seedOperationsScenario(db,'2026-12-30'),0);
 assert.equal(operationsOverview(db,'2026-12-30').pendingRequests.length,2);
});
test('pedido de agendamento cria reserva somente após seleção válida pela equipe',()=>{
 const db=setup();seedOperationsScenario(db,'2026-12-30');
 const req=db.portalRequests.find(x=>x.kind==='appointment');
 const before=db.appointments.length;
 assert.throws(()=>completeAppointmentRequest(db,{requestId:req.id,professionalId:'PRO-01',date:'2027-01-04',time:'12:00'}),/almoço/);
 assert.equal(db.appointments.length,before);assert.equal(req.status,'pending');
 const appointment=completeAppointmentRequest(db,{requestId:req.id,professionalId:'PRO-01',date:'2027-01-04',time:'15:00'});
 assert.equal(db.appointments.length,before+1);assert.equal(req.linkedAppointmentId,appointment.id);
 assert.equal(req.status,'resolved');assert.equal(portalProjection(db,req.patientId,{today:'2026-12-30'}).appointments.some(a=>a.id===appointment.id),true);
 assert.throws(()=>completeAppointmentRequest(db,{requestId:req.id,professionalId:'PRO-02',date:'2027-01-04',time:'16:00'}),/já concluída/);
});
test('agendamento com conflito não resolve pedido',()=>{
 const db=setup();seedOperationsScenario(db,'2026-12-30');
 const req=db.portalRequests.find(x=>x.kind==='appointment');
 const form={requestId:req.id,professionalId:'PRO-01',date:'2027-01-04',time:'15:00'};
 completeAppointmentRequest(db,form);
 const second={...req,id:'REQ-SECOND',status:'pending',linkedAppointmentId:null};
 db.portalRequests.push(second);
 assert.throws(()=>completeAppointmentRequest(db,{...form,requestId:second.id}),/já possui/);
 assert.equal(second.status,'pending');
});
test('produto exige entrega física e usa somente estoque para venda',()=>{
 const db=setup();seedOperationsScenario(db,'2026-12-30');
 const request=db.portalRequests.find(x=>x.kind==='product'),before=stockCounts(db,request.productId,'retail').available;
 const internal=stockCounts(db,request.productId,'internal').available;
 const count=db.retailSales.length;
 assert.throws(()=>completeProductRequest(db,{requestId:request.id}),/Confirme a entrega/);
 assert.equal(db.retailSales.length,count);assert.equal(request.status,'pending');
 const sale=completeProductRequest(db,{requestId:request.id,confirmDelivery:true},'2026-12-30');
 assert.equal(request.linkedSaleId,sale.id);assert.equal(request.status,'resolved');
 assert.equal(stockCounts(db,request.productId,'retail').available,before-2);
 assert.equal(stockCounts(db,request.productId,'internal').available,internal);
 assert.throws(()=>completeProductRequest(db,{requestId:request.id,confirmDelivery:true}),/já concluída/);
});
test('venda com estoque insuficiente não altera status ou vendas',()=>{
 const db=setup();seedOperationsScenario(db,'2026-12-30');
 const req=db.portalRequests.find(x=>x.kind==='product');
 req.quantity=100;const before=JSON.stringify(db.stockLots),sales=db.retailSales.length;
 assert.throws(()=>completeProductRequest(db,{requestId:req.id,confirmDelivery:true},'2026-12-30'),/Saldo insuficiente/);
 assert.equal(req.status,'pending');assert.equal(db.retailSales.length,sales);assert.equal(JSON.stringify(db.stockLots),before);
});
test('fila de pendências diferencia sessão em andamento e termos físicos',()=>{
 const db=setup();const s=createSession('P-1001','Hidratação facial');db.sessions.push(s);
 const o=operationsOverview(db,'2026-12-30');
 assert.equal(o.activeSessions.length,1);assert.equal(o.docPending.length,1);
 assert.ok(o.docPending[0].missing.includes('Termo de consentimento'));
});
test('a mesma pessoa não visualiza pedidos de outra na projeção',()=>{
 const db=setup();seedOperationsScenario(db,'2026-12-30');
 const one=portalProjection(db,'P-1001',{today:'2026-12-30'});
 const two=portalProjection(db,'P-1002',{today:'2026-12-30'});
 assert.equal(one.requests.length,1);assert.equal(one.requests[0].kind,'product');
 assert.equal(two.requests.length,1);assert.equal(two.requests[0].kind,'appointment');
});
test('detalhes de solicitação mostram responsável sem dados sensíveis',()=>{
 const db=setup();seedOperationsScenario(db,'2026-12-30');
 const req=db.portalRequests.find(x=>x.kind==='product'),view=operationsRequestDetail(db,req.id);
 assert.equal(view.patientName,'Marina Oliveira');assert.equal(view.productName,'Sérum hidratante 30 ml');
 assert.equal('phone' in view,false);
});
