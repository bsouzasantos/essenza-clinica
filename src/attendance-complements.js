// Essenza V16.1 — complementos administrativos. Nunca bloqueiam o encerramento clínico.
// Somente estado fictício do navegador. Termos físicos devem ser assinados e conferidos antes de arquivar.
import {pendingMandatoryDocuments} from './demo-documents.js';
import {clinicalReviewReport} from './clinical-review.js';
import {sessionBilling} from './finance-demo.js';
export function sessionComplements(db,sessionId){
 const s=(db.sessions||[]).find(x=>x.id===sessionId);
 if(!s)throw new Error('Atendimento não encontrado.');
 const docs=pendingMandatoryDocuments(db,sessionId);
 const bill=sessionBilling(db,sessionId);
 const items=[
  ...docs.map(name=>({id:'doc:'+name,kind:'documents',label:name,
   detail:'Documento físico assinado ainda não arquivado.',patientId:s.patientId,sessionId:s.id})),
  ...(bill.open>0?[{id:'payment',kind:'payment',label:'Recebimento pendente',
   detail:'Saldo a receber: '+(bill.open/100).toFixed(2).replace('.',','),
   amountCents:bill.open,patientId:s.patientId,sessionId:s.id}]:[]),
  ...(!bill.hasPricing&&s.status==='completed'?[{id:'legacy-pricing',kind:'history',label:'Valor cobrado não informado',
   detail:'Atendimento histórico concluído sem preço registrado.',patientId:s.patientId,sessionId:s.id}]:[])
 ];
 return {sessionId:s.id,patientId:s.patientId,status:s.status,documents:docs,
  chargedCents:bill.charged,paidCents:bill.paid,openCents:bill.open,
  items,missingCount:items.length,complete:items.length===0};
}
export function pendingSessionComplements(db,{patientId=null,completedOnly=false}={}){
 const sessions=(db.sessions||[]).filter(s=>(!patientId||s.patientId===patientId)&&
  ['in_progress','paused','completed'].includes(s.status)&&(!completedOnly||s.status==='completed'));
 return sessions.map(s=>sessionComplements(db,s.id)).filter(x=>!x.complete)
  .sort((a,b)=>String(db.sessions.find(s=>s.id===b.sessionId)?.completedAt||'')
   .localeCompare(String(db.sessions.find(s=>s.id===a.sessionId)?.completedAt||'')));
}
export function complementsOverview(db){
 const rows=pendingSessionComplements(db);
 const documents=rows.flatMap(x=>x.items.filter(y=>y.kind==='documents'));
 const payment=rows.flatMap(x=>x.items.filter(y=>y.kind==='payment'));
 return {rows,documents,payment,
  totalItems:rows.reduce((sum,r)=>sum+r.missingCount,0),
  completedSessions:rows.filter(r=>r.status==='completed').length,
  amountCents:payment.reduce((sum,r)=>sum+r.amountCents,0)};
}

// Fonte única dos indicadores do atendimento. A conferência final é um bloqueio
// distinto somente quando os registros clínicos necessários já estiverem completos.
export function sessionPendingStatus(db,sessionId){
 const complements=sessionComplements(db,sessionId);
 const active=['in_progress','paused'].includes(complements.status);
 const report=active?clinicalReviewReport(db,sessionId):null;
 const clinical=report?[...report.blockers]:[];
 if(report&&!clinical.length&&!report.validReview)clinical.push(report.staleReview?
  'Reconfirmar a conferência clínica final.':'Confirmar a conferência clínica final.');
 return {clinical,clinicalCount:clinical.length,administrativeCount:complements.missingCount,complements};
}
