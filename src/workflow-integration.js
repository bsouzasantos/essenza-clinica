// Essenza V17 — operações de integração entre a agenda e o atendimento clínico.
// Exclusivamente dados fictícios e persistência local; NÃO é mecanismo de auditoria jurídica.
import {createSession,todayISO} from './domain.js';
import {assertClinicalFinalization} from './clinical-review.js';
const terminalAppointments=new Set(['cancelled','no_show','completed']);
const activeSessions=new Set(['in_progress','paused']);
export function beginIntegratedAttendance(db,{patientId,service,appointmentId=null,planId=null,at=new Date().toISOString()}){
 if(!(db.patients||[]).some(p=>p.id===patientId))throw new Error('Paciente não encontrada.');
 const appointment=appointmentId?(db.appointments||[]).find(a=>a.id===appointmentId):null;
 if(appointmentId&&!appointment)throw new Error('Agendamento não encontrado.');
 if(appointment&&(appointment.patientId!==patientId||terminalAppointments.has(appointment.status)))
  throw new Error('Agendamento encerrado ou de outra paciente. Não é possível iniciar o atendimento.');
 const prior=(db.sessions||[]).find(s=>s.patientId===patientId&&activeSessions.has(s.status));
 if(prior){
  if(appointmentId&&prior.appointmentId!==appointmentId)
   throw new Error('Já existe atendimento em andamento da paciente. Conclua ou retome essa sessão primeiro.');
  return {session:prior,reused:true};
 }
 if(appointmentId&&(db.sessions||[]).some(s=>s.appointmentId===appointmentId))
  throw new Error('Esse agendamento já está vinculado a um atendimento.');
 if(!appointment&&!String(service||'').trim())throw new Error('Informe o procedimento do atendimento.');
 if(planId&&!(db.treatmentPlans||[]).some(p=>p.id===planId&&p.patientId===patientId))
  throw new Error('Plano de tratamento não pertence à paciente.');
 const startedAt=new Date(at);
 if(Number.isNaN(startedAt.getTime()))throw new Error('Data de início inválida.');
 const date=appointment?.date||todayISO(startedAt);
 const s=createSession(patientId,appointment?.service||service,date);
 s.startedAt=startedAt.toISOString();
 s.appointmentId=appointment?.id||null;
 s.planId=planId;
 s.events.push({type:'started',details:'Sessão demonstrativa iniciada',at:s.startedAt});
 if(!Array.isArray(db.sessions))db.sessions=[];
 db.sessions.unshift(s);
 if(appointment)appointment.status='checked_in';
 return {session:s,reused:false};
}
export function finishIntegratedAttendance(db,sessionId,{at=new Date().toISOString()}={}){
 const s=(db.sessions||[]).find(x=>x.id===sessionId);
 if(!s||s.status!=='in_progress'||s.step!==3)throw new Error('Atendimento não está na etapa final em andamento.');
 const ap=s.appointmentId?(db.appointments||[]).find(a=>a.id===s.appointmentId):null;
 if(s.appointmentId&&(!ap||ap.patientId!==s.patientId||terminalAppointments.has(ap.status)))
  throw new Error('Vínculo de agendamento inválido ou encerrado. Corrija antes de finalizar.');
 assertClinicalFinalization(db,s.id);
 const finishedAt=new Date(at);
 if(Number.isNaN(finishedAt.getTime()))throw new Error('Data de conclusão inválida.');
 s.status='completed';
 s.completedAt=finishedAt.toISOString();
 s.step=3;
 s.events.push({type:'completed',details:'Todas as etapas clínicas revisadas',at:s.completedAt});
 if(ap)ap.status='completed';
 return s;
}
// Diagnóstico de vínculos, somente para verificação da demo. NÃO processa dados reais.
export function integratedConsistencyReport(db){
 const issues=[];
 const patients=new Set((db.patients||[]).map(x=>x.id));
 const sessions=new Map((db.sessions||[]).map(s=>[s.id,s]));
 const appointments=new Map((db.appointments||[]).map(a=>[a.id,a]));
 const sales=new Map((db.retailSales||[]).map(s=>[s.id,s]));
 const expenses=new Map((db.financeExpenses||[]).map(e=>[e.id,e]));
 const ids=new Set();
 const add=(type,id,message)=>issues.push({type,id,message});
 for(const s of db.sessions||[]){
  if(!patients.has(s.patientId))add('attendance',s.id,'Sessão sem paciente cadastrada.');
  if(!s.appointmentId)continue;
  const a=appointments.get(s.appointmentId);
  if(!a||a.patientId!==s.patientId)add('attendance',s.id,'Vínculo incorreto com agendamento.');
  if(ids.has(s.appointmentId))add('attendance',s.id,'Agendamento vinculado a mais de uma sessão.');
  ids.add(s.appointmentId);
  if(a&&s.status==='completed'&&a.status!=='completed')
   add('attendance',s.id,'Atendimento concluído, mas agendamento ainda não está concluído.');
 }
 for(const d of db.generatedDocuments||[]){
  if(d.sessionId&&(!sessions.has(d.sessionId)||sessions.get(d.sessionId).patientId!==d.patientId))
   add('document',d.id,'Documento vinculado a sessão de outra paciente ou inexistente.');
 }
 for(const c of db.procedureCharges||[]){
  const s=sessions.get(c.sessionId);
  if(!s||s.patientId!==c.patientId)add('finance',c.id,'Cobrança sem sessão da mesma paciente.');
  if(!Number.isInteger(c.unitPriceCents)||!Number.isInteger(c.quantity)||
     c.unitPriceCents<0||c.quantity<1||c.totalCents!==c.unitPriceCents*c.quantity)
   add('finance',c.id,'Valor de cobrança inconsistente.');
 }
 for(const p of db.financePayments||[]){
  const target=p.kind==='session'?sessions.get(p.referenceId):p.kind==='retail'?sales.get(p.referenceId):null;
  if(!target)add('finance',p.id,'Pagamento sem dívida correspondente.');
  if(!Number.isInteger(p.amountCents)||p.amountCents<=0)add('finance',p.id,'Valor de pagamento inválido.');
 }
 for(const s of db.sessions||[]){
  const charged=(db.procedureCharges||[]).filter(c=>c.sessionId===s.id)
   .reduce((sum,c)=>sum+c.unitPriceCents*c.quantity,0);
  const paid=(db.financePayments||[]).filter(p=>p.kind==='session'&&p.referenceId===s.id)
   .reduce((sum,p)=>sum+p.amountCents,0);
  if(paid>charged)add('finance',s.id,'Pagamentos excedem o valor cobrado na sessão.');
 }
 for(const sale of db.retailSales||[]){
  const paid=(db.financePayments||[]).filter(p=>p.kind==='retail'&&p.referenceId===sale.id)
   .reduce((sum,p)=>sum+p.amountCents,0);
  if(!patients.has(sale.patientId))add('sales',sale.id,'Venda sem paciente cadastrada.');
  if(paid>sale.totalCents)add('finance',sale.id,'Recebimentos excedem o valor da venda.');
 }
 for(const e of db.financeExpenses||[]){
  const paid=(db.financeExpensePayments||[]).filter(p=>p.expenseId===e.id)
   .reduce((sum,p)=>sum+p.amountCents,0);
  if(paid>e.amountCents)add('finance',e.id,'Pagamentos excedem o valor da despesa.');
 }
 for(const p of db.financePlans||[]){
  const exists=p.kind==='session'?sessions.has(p.referenceId):
   p.kind==='retail'?sales.has(p.referenceId):p.kind==='expense'?expenses.has(p.referenceId):false;
  if(!exists)add('installment',p.id,'Parcelamento sem dívida de origem.');
  if((p.installments||[]).reduce((sum,x)=>sum+x.amountCents,0)!==p.amountCents)
   add('installment',p.id,'Soma das parcelas diferente do saldo acordado.');
 }
 const active=new Set();
 for(const p of db.financePlans||[]){
  if(p.status!=='active')continue;
  const key=p.kind+':'+p.referenceId;
  if(active.has(key))add('installment',p.id,'Parcelamentos ativos duplicados.');
  active.add(key);
 }
 for(const r of db.portalRequests||[]){
  if(!patients.has(r.patientId))add('portal',r.id,'Solicitação sem paciente cadastrada.');
  if(r.linkedAppointmentId){
   const a=appointments.get(r.linkedAppointmentId);
   if(!a||a.patientId!==r.patientId)add('portal',r.id,'Solicitação associada a horário de outra paciente.');
  }
  if(r.linkedSaleId){
   const sale=sales.get(r.linkedSaleId);
   if(!sale||sale.patientId!==r.patientId)add('portal',r.id,'Solicitação associada a venda de outra paciente.');
  }
 }
 for(const lot of db.stockLots||[]){
  if(!Number.isInteger(lot.quantity)||lot.quantity<0)add('stock',lot.id,'Quantidade do lote negativa ou inválida.');
 }
 return {ok:issues.length===0,issues,counts:{
  patients:patients.size,sessions:sessions.size,appointments:appointments.size,
  sales:sales.size,documents:(db.generatedDocuments||[]).length,
  installments:(db.financePlans||[]).length
 }};
}
