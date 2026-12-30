// Essenza V12 — integração demonstrativa de módulos, sem banco de dados e sem integrações externas.
import {createAppointment} from './agenda-pro.js';
import {recordRetailSale,lowStock,brl} from './stock-demo.js';
import {pendingMandatoryDocuments} from './demo-documents.js';
import {pendingSessionComplements} from './attendance-complements.js';
import {submitPortalAppointmentRequest,submitPortalProductRequest} from './portal-demo.js';
import {todayISO} from './domain.js';

const opsId=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const terminal=new Set(['resolved','declined']);
const iso=(date)=>{const d=new Date(date+'T12:00:00');return !Number.isNaN(d.getTime())?d:null;};
export function operationsOverview(db,today=todayISO()){
 const pendingRequests=(db.portalRequests||[]).filter(r=>!terminal.has(r.status));
 const pendingAppointments=pendingRequests.filter(x=>x.kind==='appointment');
 const pendingProducts=pendingRequests.filter(x=>x.kind==='product');
 const activeSessions=(db.sessions||[]).filter(s=>['in_progress','paused'].includes(s.status));
 const docPending=(db.sessions||[]).map(s=>({
   sessionId:s.id,patientId:s.patientId,service:s.service,
   missing:pendingMandatoryDocuments(db,s.id)
 })).filter(s=>s.missing.length>0);
 const paymentPending=pendingSessionComplements(db).filter(x=>x.openCents>0).map(x=>({
  sessionId:x.sessionId,patientId:x.patientId,
  amountCents:x.openCents,
  service:(db.sessions||[]).find(s=>s.id===x.sessionId)?.service||'Atendimento',
  status:x.status
 }));
 const lowInternal=lowStock(db,'internal',today);
 const lowRetail=lowStock(db,'retail',today);
 const scheduled=(db.appointments||[]).filter(a=>a.date>=today&&!['cancelled','no_show','completed'].includes(a.status))
  .sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
 return {pendingRequests,pendingAppointments,pendingProducts,activeSessions,docPending,paymentPending,
  lowInternal,lowRetail,scheduled,portalResolved:(db.portalRequests||[]).filter(r=>r.status==='resolved').length};
}
export function seedOperationsScenario(db,today=todayISO()){
 if(!Array.isArray(db.portalRequests))throw new Error('Inicialize o portal antes de gerar exemplos.');
 if(db.portalRequests.some(r=>r.demoScenario==='v12'))return 0;
 const patientOne=db.patients.find(p=>p.id==='P-1001');
 const patientTwo=db.patients.find(p=>p.id==='P-1002');
 const product=db.products.find(p=>p.id==='SKU-101');
 if(!patientOne||!patientTwo||!product)throw new Error('Dados fictícios necessários não encontrados.');
 const date=iso(today)||new Date();
 let d=new Date(date);d.setDate(d.getDate()+5);
 if(d.getDay()===0)d.setDate(d.getDate()+1);
 const preferred=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 const a=submitPortalAppointmentRequest(db,{patientId:patientTwo.id,service:'Hidratação facial',preferredDate:preferred},today);
 const b=submitPortalProductRequest(db,{patientId:patientOne.id,productId:product.id,quantity:2},today);
 a.demoScenario='v12';b.demoScenario='v12';return 2;
}
export function completeAppointmentRequest(db,{requestId,professionalId,date,time,duration=60,roomId=null}){
 const request=(db.portalRequests||[]).find(r=>r.id===requestId);
 if(!request||request.kind!=='appointment')throw new Error('Solicitação de horário não encontrada.');
 if(terminal.has(request.status)||request.linkedAppointmentId)throw new Error('Solicitação já concluída ou recusada.');
 const appointment=createAppointment(db,{patientId:request.patientId,professionalId,
  date,time,duration:Number(duration),roomId,service:request.requestedService,
  sourceRequestId:request.id});
 // Validações são realizadas ANTES da criação e resolução. Sem confirmação de disponibilidade, nada muda.
 db.appointments.push(appointment);
 request.status='resolved';request.updatedAt=new Date().toISOString();
 request.linkedAppointmentId=appointment.id;
 request.fulfillment='appointment_created';
 return appointment;
}
export function completeProductRequest(db,{requestId,confirmDelivery=false},today=todayISO()){
 const request=(db.portalRequests||[]).find(r=>r.id===requestId);
 if(!request||request.kind!=='product')throw new Error('Solicitação de produto não encontrada.');
 if(terminal.has(request.status)||request.linkedSaleId)throw new Error('Solicitação já concluída ou recusada.');
 if(confirmDelivery!==true)throw new Error('Confirme a entrega presencial antes de registrar a venda fictícia.');
 const sale=recordRetailSale(db,{patientId:request.patientId,
   lines:[{productId:request.productId,quantity:request.quantity}]},today);
 request.status='resolved';request.updatedAt=new Date().toISOString();
 request.linkedSaleId=sale.id;request.fulfillment='physical_delivery';
 return sale;
}
export function operationsRequestDetail(db,requestId){
 const request=(db.portalRequests||[]).find(x=>x.id===requestId);
 if(!request)throw new Error('Solicitação não encontrada.');
 const patient=db.patients.find(p=>p.id===request.patientId);
 const product=request.kind==='product'?db.products.find(p=>p.id===request.productId):null;
 return {...request,patientName:patient?.name||'Paciente',productName:product?.name||null,
  productPrice:product?.priceCents||0};
}
