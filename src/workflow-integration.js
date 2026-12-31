// Essenza V17 — operações de integração entre a agenda e o atendimento clínico.
// Exclusivamente dados fictícios e persistência local; NÃO é mecanismo de auditoria jurídica.
import {createSession,todayISO,isCalendarDate} from './domain.js';
import {toMinutes} from './time-utils.js';
import {sessionDocumentProcedures} from './demo-documents.js';
import {assertClinicalFinalization} from './clinical-review.js';
const terminalAppointments=new Set(['cancelled','no_show','completed']);
const activeSessions=new Set(['in_progress','paused']);
// Entrada pela ficha: retomar sessão existente ou escolher explicitamente quando houver
// mais de uma reserva elegível. Nunca abrir um atendimento avulso por engano.
export function patientAttendanceAppointment(db,patientId,{date=todayISO(),service=null}={}){
 const prior=(db.sessions||[]).find(s=>s.patientId===patientId&&activeSessions.has(s.status));
 if(prior)return null; // beginIntegratedAttendance retoma exatamente essa sessão.
 const eligible=(db.appointments||[]).filter(a=>a.patientId===patientId&&a.date===date&&
  !terminalAppointments.has(a.status)&&!(db.sessions||[]).some(s=>s.appointmentId===a.id));
 const candidates=service?eligible.filter(a=>a.service===service):eligible;
 if(candidates.length>1||(!candidates.length&&eligible.length))
  throw new Error('Há agendamentos dessa paciente hoje. Abra a Agenda e selecione o atendimento correto.');
 return candidates[0]||null;
}
export function ensureIntegratedAttendance(db){
 // Recuperação segura de identificadores já existentes: não inventar responsável
 // em sessões sem agendamento, nem alterar a conferência antiga.
 for(const s of db.sessions||[]){
  const a=(db.appointments||[]).find(x=>x.id===s.appointmentId&&x.patientId===s.patientId);
  if(!a)continue;
  if(!s.professionalId&&a.professionalId)s.professionalId=a.professionalId;
  if(!s.roomId&&a.roomId)s.roomId=a.roomId;
 }
 return db;
}
export function setIntegratedCheckin(db,sessionId,present){
 const s=(db.sessions||[]).find(x=>x.id===sessionId);
 if(!s||s.status!=='in_progress')throw new Error('Atendimento não está em andamento.');
 const a=s.appointmentId?(db.appointments||[]).find(x=>x.id===s.appointmentId):null;
 if(s.appointmentId&&(!a||a.patientId!==s.patientId||terminalAppointments.has(a.status)))
  throw new Error('Vínculo de agendamento inválido ou encerrado.');
 if(a){
  if(present){
   if(a.status!=='checked_in')s.appointmentStatusBeforeCheckin=a.status;
   a.status='checked_in';
  }else if(a.status==='checked_in'){
   a.status=['scheduled','confirmed'].includes(s.appointmentStatusBeforeCheckin)?s.appointmentStatusBeforeCheckin:'scheduled';
  }
 }
 s.data.checkin=present?'yes':'';
 return s;
}
export function beginIntegratedAttendance(db,{patientId,service,appointmentId=null,planId=null,professionalId=null,at=new Date().toISOString()}){
 if(!(db.patients||[]).some(p=>p.id===patientId))throw new Error('Paciente não encontrada.');
 const appointment=appointmentId?(db.appointments||[]).find(a=>a.id===appointmentId):null;
 if(appointmentId&&!appointment)throw new Error('Agendamento não encontrado.');
 if(professionalId&&appointment?.professionalId&&appointment.professionalId!==professionalId)throw new Error('O agendamento pertence a outra profissional.');
 if(appointment&&(appointment.patientId!==patientId||terminalAppointments.has(appointment.status)))
  throw new Error('Agendamento encerrado ou de outra paciente. Não é possível iniciar o atendimento.');
 const prior=(db.sessions||[]).find(s=>s.patientId===patientId&&activeSessions.has(s.status));
 if(prior){
  if(planId&&prior.planId!==planId)throw new Error('Já existe atendimento em andamento da paciente. Conclua ou retome essa sessão antes de iniciar o plano.');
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
 if(!isCalendarDate(date))throw new Error('Data de agendamento inválida.');
 const s=createSession(patientId,appointment?.service||service,date);
 s.startedAt=startedAt.toISOString();
 s.appointmentId=appointment?.id||null;
 s.professionalId=appointment?.professionalId||professionalId||null;
 s.professionalName=(db.professionals||[]).find(p=>p.id===s.professionalId)?.name||null;
 s.roomId=appointment?.roomId||null;
 s.appointmentStatusBeforeCheckin=appointment?.status==='checked_in'?null:appointment?.status||null;
 if(appointment?.status==='checked_in')s.data.checkin='yes';
 s.planId=planId;
 s.events.push({type:'started',details:'Sessão demonstrativa iniciada',at:s.startedAt});
 if(!Array.isArray(db.sessions))db.sessions=[];
 db.sessions.unshift(s);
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
 const professionals=new Set((db.professionals||[]).map(p=>p.id));
 const products=new Set((db.products||[]).map(p=>p.id));
 const lots=new Map((db.stockLots||[]).map(l=>[l.id,l]));
 const consumptions=new Map((db.internalConsumptions||[]).map(c=>[c.id,c]));
 const procedures=new Set((db.procedures||[]).map(p=>p.id));
 const ids=new Set();
 const add=(type,id,message)=>issues.push({type,id,message});
 const patientDays=new Map();
 for(const a of db.appointments||[]){
  if(!patients.has(a.patientId))add('agenda',a.id,'Agendamento sem paciente cadastrada.');
  if(!professionals.has(a.professionalId))add('agenda',a.id,'Agendamento sem profissional cadastrada.');
  const start=toMinutes(a.time),duration=Number(a.duration);
  if(!isCalendarDate(a.date)||!Number.isFinite(start)||!Number.isInteger(duration)||duration<15||duration>240||duration%15||start%15||start+duration>1440)
   add('agenda',a.id,'Data, horário ou duração inválidos.');
  else if(!['cancelled','no_show'].includes(a.status)){
   const key=a.patientId+':'+a.date,entries=patientDays.get(key)||[];
   if(entries.some(e=>start<e.end&&e.start<start+duration))
    add('agenda',a.id,'Paciente com agendamentos simultâneos.');
   entries.push({start,end:start+duration});patientDays.set(key,entries);
  }
 }
 for(const s of db.sessions||[]){
  if(!patients.has(s.patientId))add('attendance',s.id,'Sessão sem paciente cadastrada.');
  if(!s.appointmentId)continue;
  const a=appointments.get(s.appointmentId);
  if(!a||a.patientId!==s.patientId)add('attendance',s.id,'Vínculo incorreto com agendamento.');
  if(ids.has(s.appointmentId))add('attendance',s.id,'Agendamento vinculado a mais de uma sessão.');
  ids.add(s.appointmentId);
  if(a&&s.status==='completed'&&a.status!=='completed')
   add('attendance',s.id,'Atendimento concluído, mas agendamento ainda não está concluído.');
  if(a&&s.professionalId&&s.professionalId!==a.professionalId)add('attendance',s.id,'Profissional da sessão diverge do agendamento.');
  if(a&&activeSessions.has(s.status)&&((s.data?.checkin==='yes')!==(a.status==='checked_in')))
   add('attendance',s.id,'Presença divergente entre agenda e atendimento.');
 }
 for(const d of db.generatedDocuments||[]){
  if(!patients.has(d.patientId))add('document',d.id,'Documento sem paciente cadastrada.');
  if(d.anamnesisRecordId){
   const record=(db.anamnesisRecords||[]).find(r=>r.id===d.anamnesisRecordId&&r.patientId===d.patientId);
   if(!record||!(record.version===d.anamnesisVersion||(record.history||[]).some(h=>h.version===d.anamnesisVersion)))
    add('document',d.id,'Documento de anamnese sem versão da mesma paciente.');
   if(d.sessionId||d.procedureId)add('document',d.id,'Anamnese não deve ser vinculada a um procedimento.');
  }
  if(d.sessionId){
   const linked=sessions.get(d.sessionId);
   if(!linked||linked.patientId!==d.patientId)
    add('document',d.id,'Documento vinculado a sessão de outra paciente ou inexistente.');
   else if(!sessionDocumentProcedures(db,linked).some(p=>p.id===d.procedureId))
    add('document',d.id,'Documento associado a procedimento diferente do atendimento.');
  }
 }
 const anamActive=new Set();
 for(const r of db.anamnesisRequests||[]){
  if(!patients.has(r.patientId))add('anamnesis',r.id,'Formulário sem paciente cadastrada.');
  if(['sent','draft'].includes(r.status)||r.status==='received'&&!r.resolvedAt){
   if(anamActive.has(r.patientId))add('anamnesis',r.id,'Mais de um formulário pendente para a paciente.');
   anamActive.add(r.patientId);
  }
  if(r.status==='received'&&(!r.submittedAt||!r.submittedAnswers))add('anamnesis',r.id,'Recebimento sem respostas originais.');
 }
 for(const c of db.procedureCharges||[]){
  const s=sessions.get(c.sessionId);
  if(!s||s.patientId!==c.patientId)add('finance',c.id,'Cobrança sem sessão da mesma paciente.');
  if(!procedures.has(c.procedureId))add('finance',c.id,'Cobrança sem procedimento cadastrado.');
  if(!Number.isInteger(c.unitPriceCents)||!Number.isInteger(c.quantity)||
     c.unitPriceCents<0||c.quantity<1||c.totalCents!==c.unitPriceCents*c.quantity)
   add('finance',c.id,'Valor de cobrança inconsistente.');
 }
 for(const p of db.financePayments||[]){
  const target=p.kind==='session'?sessions.get(p.referenceId):p.kind==='retail'?sales.get(p.referenceId):null;
  if(!target)add('finance',p.id,'Pagamento sem dívida correspondente.');
  if(!Number.isInteger(p.amountCents)||p.amountCents<=0)add('finance',p.id,'Valor de pagamento inválido.');
  if(!isCalendarDate(p.date))add('finance',p.id,'Data de pagamento inválida.');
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
 for(const p of db.financeExpensePayments||[]){
  if(!expenses.has(p.expenseId))add('finance',p.id,'Pagamento de fornecedor sem despesa correspondente.');
  if(!Number.isInteger(p.amountCents)||p.amountCents<=0||!isCalendarDate(p.date))add('finance',p.id,'Valor ou data de pagamento de despesa inválido.');
 }
 for(const e of db.financeExpenses||[]){
  if(e.sourceLotId&&!lots.has(e.sourceLotId))add('finance',e.id,'Compra de fornecedor sem lote de origem.');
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
  if((p.installments||[]).some(x=>!Number.isInteger(x.amountCents)||x.amountCents<=0||!isCalendarDate(x.dueDate)))
   add('installment',p.id,'Parcela com valor zero, inválido ou vencimento inexistente.');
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
  if(!products.has(lot.productId))add('stock',lot.id,'Lote sem produto cadastrado.');
  if(lot.expiresAt&&!isCalendarDate(lot.expiresAt))add('stock',lot.id,'Validade do lote inexistente.');
  if(lot.originLotId&&!lots.has(lot.originLotId))add('stock',lot.id,'Lote transferido sem origem rastreável.');
  if(lot.financeExpenseId&&!expenses.has(lot.financeExpenseId))add('stock',lot.id,'Lote comprado sem conta de fornecedor correspondente.');
 }
 const transfers=new Map();
 for(const m of db.stockMovements||[]){
  const lot=lots.get(m.lotId);
  if(!lot||lot.productId!==m.productId||lot.channel!==m.channel)
   add('stock',m.id,'Movimentação sem lote correspondente no setor.');
  if(!Number.isInteger(m.quantity)||m.quantity===0)add('stock',m.id,'Quantidade de movimentação inválida.');
  if(m.reason==='consumption'&&!consumptions.has(m.referenceId))add('stock',m.id,'Baixa de consumo sem registro de origem.');
  if(m.reason==='sale'&&!sales.has(m.referenceId))add('stock',m.id,'Baixa de venda sem venda correspondente.');
  if(m.reason==='receipt'&&m.referenceId&&!expenses.has(m.referenceId))add('stock',m.id,'Entrada de compra sem despesa correspondente.');
  if(['transfer_in','transfer_out'].includes(m.reason)){
   if(!m.referenceId)add('stock',m.id,'Transferência sem identificador.');
   else{
    const key=m.referenceId+':'+m.productId,previous=transfers.get(key)||{in:0,out:0};
    previous[m.reason==='transfer_in'?'in':'out']+=Math.abs(m.quantity);
    transfers.set(key,previous);
   }
  }
 }
 for(const [key,x] of transfers)if(x.in!==x.out||!x.in||!x.out)add('stock',key,'Transferência sem contrapartida equivalente.');
 for(const c of db.internalConsumptions||[]){
  if(c.sessionId&&(!sessions.has(c.sessionId)||sessions.get(c.sessionId).patientId!==c.patientId))
   add('stock',c.id,'Consumo vinculado a sessão inexistente ou de outra paciente.');
  if(!products.has(c.productId)||!procedures.has(c.procedureId))
   add('stock',c.id,'Consumo sem produto ou procedimento cadastrado.');
 }
 return {ok:issues.length===0,issues,counts:{
  patients:patients.size,sessions:sessions.size,appointments:appointments.size,
  sales:sales.size,documents:(db.generatedDocuments||[]).length,
  installments:(db.financePlans||[]).length
 }};
}
