// Essenza V12 — integração demonstrativa de módulos, sem banco de dados e sem integrações externas.
import {createAppointment} from './agenda-pro.js';
import {recordRetailSale,lowStock,stockCounts,expiringLots,brl} from './stock-demo.js';
import {pendingSessionComplements,sessionPendingStatus} from './attendance-complements.js';
import {submitPortalAppointmentRequest,submitPortalProductRequest} from './portal-demo.js';
import {financeItems,expenseBilling,planForDebt,installmentProgress} from './finance-demo.js';
import {communicationsOutbox} from './communications-demo.js';
import {latestAnamnesisRequest,getAnamnesisStatus,pendingAnamnesisSignatures} from './anamnesis-demo.js';
import {todayISO,matchesSearch} from './domain.js';

const opsId=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const terminal=new Set(['resolved','declined']);
const iso=(date)=>{const d=new Date(date+'T12:00:00');return !Number.isNaN(d.getTime())?d:null;};
export function operationsOverview(db,today=todayISO()){
 const pendingRequests=(db.portalRequests||[]).filter(r=>!terminal.has(r.status));
 const pendingAppointments=pendingRequests.filter(x=>x.kind==='appointment');
 const pendingProducts=pendingRequests.filter(x=>x.kind==='product');
 const activeSessions=(db.sessions||[]).filter(s=>['in_progress','paused'].includes(s.status));
 const complements=pendingSessionComplements(db);
 const service=id=>(db.sessions||[]).find(s=>s.id===id)?.service||'Atendimento';
 const docPending=complements.filter(x=>x.documents.length).map(x=>({
  sessionId:x.sessionId,patientId:x.patientId,service:service(x.sessionId),missing:x.documents,status:x.status
 }));
 const paymentPending=complements.filter(x=>x.openCents>0).map(x=>({
  sessionId:x.sessionId,patientId:x.patientId,amountCents:x.openCents,service:service(x.sessionId),status:x.status
 }));
 const lowInternal=lowStock(db,'internal',today);
 const lowRetail=lowStock(db,'retail',today);
 const scheduled=(db.appointments||[]).filter(a=>a.date>=today&&!['cancelled','no_show','completed'].includes(a.status))
  .sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
 return {complements,pendingRequests,pendingAppointments,pendingProducts,activeSessions,docPending,paymentPending,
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

// Projeção calculada diretamente dos módulos; nenhum alerta é persistido ou duplicado.
export const ALERT_CATEGORIES=Object.freeze([
 ['clinical','Clínicas'],['documents','Termos'],['payment','Recebimentos'],
 ['requests','Portal'],['stock','Estoque'],['expenses','Contas a pagar'],
 ['communication','Comunicação'],['history','Histórico']
]);
export const deadlineStatus=(date,today)=>!date?'none':date<today?'overdue':date===today?'today':'future';
const clinicalState=s=>({in_progress:'Em andamento',paused:'Pausado',completed:'Concluído'}[s]||'Em aberto');
const debtDue=(db,kind,id,today,fallback=null)=>{
 const plan=planForDebt(db,kind,id);
 return plan?installmentProgress(db,plan,{today}).nextDue?.dueDate||fallback:fallback;
};
export function operationsAlerts(db,today=todayISO()){
 const overview=operationsOverview(db,today),items=[];
 const patientName=id=>db.patients.find(p=>p.id===id)?.name||'Paciente';
 const add=(row)=>{
  const deadline=deadlineStatus(row.date,today);
  items.push({...row,date:row.date||null,deadline,priority:row.priority||(['overdue','today'].includes(deadline)?'high':'normal'),count:row.count||1});
 };
 for(const s of overview.activeSessions){
  const pending=sessionPendingStatus(db,s.id);
  if(pending.clinicalCount)add({id:'clinical:'+s.id,category:'clinical',referenceId:s.id,
   patientId:s.patientId,anamnesisPending:!!latestAnamnesisRequest(db,s.patientId)&&!getAnamnesisStatus(db,s.patientId).reviewed,title:patientName(s.patientId),subtitle:s.service,details:pending.clinical,status:clinicalState(s.status),
   count:pending.clinicalCount,priority:'normal'});
 }
 for(const s of overview.complements){
  const session=db.sessions.find(x=>x.id===s.sessionId);
  const common={referenceId:s.sessionId,title:patientName(s.patientId),subtitle:session.service,status:clinicalState(s.status)};
  if(s.documents.length)add({...common,id:'documents:'+s.sessionId,category:'documents',
   details:s.documents,count:s.documents.length,priority:s.status==='completed'?'high':'normal'});
  if(s.openCents>0)add({...common,id:'payment:session:'+s.sessionId,category:'payment',kind:'session',
   details:['Saldo a receber: '+brl(s.openCents)],amountCents:s.openCents,date:debtDue(db,'session',s.sessionId,today)});
  if(s.items.some(x=>x.kind==='history'))add({...common,id:'history:'+s.sessionId,category:'history',
   details:['Valor não registrado em atendimento histórico.'],priority:'info'});
 }
 // O convite é da paciente; não criar uma segunda pendência clínica
 // quando uma sessão ativa já contém a conferência da anamnese.
 for(const p of db.patients||[]){
  const r=latestAnamnesisRequest(db,p.id);if(!r)continue;
  if(['sent','draft'].includes(r.status))add({id:'anamnesis-request:'+r.id,category:'requests',kind:'anamnesis',referenceId:p.id,title:p.name,subtitle:'Anamnese no portal',details:['Aguardando preenchimento da paciente.'],status:r.status==='draft'?'Em preenchimento':'Enviada',priority:'normal'});
  else if(r.status==='received'&&!getAnamnesisStatus(db,p.id).reviewed&&!overview.activeSessions.some(s=>s.patientId===p.id))
   add({id:'anamnesis-review:'+r.id,category:'clinical',kind:'anamnesis',referenceId:p.id,title:p.name,subtitle:'Anamnese recebida',details:['Conferir respostas e confirmar revisão profissional.'],status:'Recebida',priority:'normal'});
 }
 for(const item of pendingAnamnesisSignatures(db))add({id:'anamnesis-signature:'+item.id,category:'documents',kind:'anamnesis',referenceId:item.patientId,documentId:item.documentId,title:patientName(item.patientId),subtitle:'Anamnese · versão '+item.version,details:['Assinatura física e arquivamento · complemento administrativo.'],status:item.status,priority:'normal'});
 for(const r of overview.pendingRequests){
  const product=db.products.find(x=>x.id===r.productId);
  add({id:'requests:'+r.id,category:'requests',kind:r.kind,referenceId:r.id,title:patientName(r.patientId),
   subtitle:r.kind==='appointment'?r.requestedService:product?.name||'Produto',
   details:r.kind==='appointment'?['Data desejada: '+(r.requestedDate||'não informada')]:['Quantidade: '+r.quantity],
   status:r.status==='contacted'?'Em contato':'Aguardando equipe',priority:'normal'});
 }
 // Uma ação de estoque por produto e canal, mesmo com mais de um lote.
 for(const channel of ['internal','retail']){
  const low=channel==='internal'?overview.lowInternal:overview.lowRetail;
  const lots=expiringLots(db,channel,today),ids=new Set([...low.map(p=>p.id),...lots.map(l=>l.productId)]);
  for(const id of ids){
   const p=db.products.find(x=>x.id===id);if(!p)continue;
   const counts=stockCounts(db,id,channel,today),productLots=lots.filter(l=>l.productId===id);
   const details=[];
   if(low.some(x=>x.id===id))details.push('Saldo disponível: '+counts.available+' · mínimo: '+(channel==='internal'?p.minInternal:p.minRetail));
   if(counts.expired)details.push(counts.expired+' unidade(s) vencida(s)');
   const approaching=productLots.filter(l=>l.expiresAt>=today);
   if(approaching.length)details.push(approaching.length+' lote(s) com validade em até 45 dias');
   add({id:'stock:'+channel+':'+id,category:'stock',referenceId:id,channel,title:p.name,
    subtitle:channel==='internal'?'Consumo interno':'Produtos para venda',details,
    status:counts.expired?'Lote vencido':counts.available===0?'Sem saldo':low.some(x=>x.id===id)?'Reposição':'Validade próxima',
    date:productLots[0]?.expiresAt,priority:counts.expired||counts.available===0?'high':undefined});
  }
 }
 // Uma cobrança por dívida, não uma cobrança por parcela; vencimento real do acordo.
 for(const item of financeItems(db).filter(x=>x.kind==='retail'&&x.open>0)){
  add({id:'payment:retail:'+item.id,category:'payment',kind:'retail',referenceId:item.id,
   title:patientName(item.patientId),subtitle:item.label,details:['Saldo a receber: '+brl(item.open)],
   status:'Em aberto',date:debtDue(db,'retail',item.id,today),amountCents:item.open});
 }
 for(const e of db.financeExpenses||[]){
  const bill=expenseBilling(db,e.id);if(bill.open<=0)continue;
  add({id:'expenses:'+e.id,category:'expenses',referenceId:e.id,title:e.description,
   subtitle:e.supplierName||e.category||'Despesa',details:['Saldo a pagar: '+brl(bill.open)],
   status:'Em aberto',date:debtDue(db,'expense',e.id,today,e.dueDate),amountCents:bill.open});
 }
 if(Array.isArray(db.communicationTemplates)){
  for(const msg of communicationsOutbox(db,{today})){
   if(!['pending','copied'].includes(msg.status)||msg.scheduledFor>today&&msg.status!=='copied')continue;
   add({id:'communication:'+msg.id,category:'communication',referenceId:msg.id,
    title:msg.patientName,subtitle:msg.kindLabel+ (msg.service?' · '+msg.service:''),
    details:[msg.status==='copied'?'Texto copiado, envio manual não confirmado.':'Contato manual sugerido.'],
    status:msg.status==='copied'?'Copiada':'Aguardando contato',date:msg.scheduledFor});
  }
 }
 const rank={high:0,normal:1,info:2};
 items.sort((a,b)=>rank[a.priority]-rank[b.priority]||(a.date||'9999').localeCompare(b.date||'9999')||a.title.localeCompare(b.title,'pt-BR')||a.id.localeCompare(b.id));
 const counts=Object.fromEntries(ALERT_CATEGORIES.map(([key])=>[key,0]));
 for(const item of items)counts[item.category]+=item.count;
 const total=items.reduce((sum,item)=>sum+item.count,0);
 const administrative=counts.documents+counts.payment+counts.history;
 return {items,counts,total,administrative,clinical:counts.clinical,other:total-counts.clinical-administrative,
  high:items.filter(x=>x.priority==='high').reduce((sum,x)=>sum+x.count,0)};
}
export function filterOperationsAlerts(items,{opsFilter='all',opsPriority='all',opsDeadline='all',opsQuery=''}={}){
 return items.filter(item=>(opsFilter==='all'||item.category===opsFilter||
  opsFilter==='administrative'&&['documents','payment','history'].includes(item.category)||
  opsFilter==='other'&&['requests','stock','expenses','communication'].includes(item.category)||
  ['appointment','product'].includes(opsFilter)&&item.category==='requests'&&item.kind===opsFilter||
  opsFilter==='anamnesis'&&(item.kind==='anamnesis'||item.anamnesisPending))&&
  (opsPriority==='all'||item.priority===opsPriority)&&(opsDeadline==='all'||item.deadline===opsDeadline)&&
  matchesSearch(opsQuery,item.title,item.subtitle,item.status,...item.details));
}
