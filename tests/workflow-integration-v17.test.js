// V17 — integração de ponta a ponta. Somente pessoas, valores e documentos fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import {seedDemo,createSession} from '../src/domain.js';
import {ensureDemoCare} from '../src/demo-care.js';
import {ensureDemoAnamnesis,saveAnamnesis,reviewAnamnesis} from '../src/anamnesis-demo.js';
import {ensureDemoPhotos} from '../src/demo-photos.js';
import {ensureDemoDocuments,generateDemoDocument,addDemoAttachments,archiveDemoDocument} from '../src/demo-documents.js';
import {ensureAgendaPro,createAppointment,changeAppointmentStatus,availableSlots} from '../src/agenda-pro.js';
import {ensureDemoStock,stockCounts,recordConsumption} from '../src/stock-demo.js';
import {ensureDemoPortal,submitPortalAppointmentRequest,submitPortalProductRequest,portalProjection} from '../src/portal-demo.js';
import {ensureDemoAdministration} from '../src/admin-demo.js';
import {ensureDemoFinance,addProcedureCharge,sessionBilling,recordPayment,retailBilling,createInstallmentPlan,
 installmentProgress,createSupplierStockPurchase,recordExpensePayment,expenseBilling,financeSummary} from '../src/finance-demo.js';
import {ensureDemoCommunications,communicationsOutbox} from '../src/communications-demo.js';
import {ensureClinicalReview,confirmClinicalReview,clinicalReviewReport} from '../src/clinical-review.js';
import {beginIntegratedAttendance,finishIntegratedAttendance,integratedConsistencyReport,setIntegratedCheckin} from '../src/workflow-integration.js';
import {sessionComplements,pendingSessionComplements} from '../src/attendance-complements.js';
import {completeAppointmentRequest,completeProductRequest,operationsOverview} from '../src/operations-demo.js';
const setup=()=>{
 let db=seedDemo(new Date('2026-12-30T12:00:00Z'));
 for(const fn of [ensureDemoCare,ensureDemoAnamnesis,ensureDemoPhotos,ensureDemoDocuments,
  ensureAgendaPro,ensureDemoStock,ensureDemoPortal,ensureDemoAdministration,ensureDemoFinance,
  ensureDemoCommunications,ensureClinicalReview])db=fn(db);
 return db;
};
const booking=(db,overrides={})=>createAppointment(db,{
 patientId:'P-1001',professionalId:'PRO-01',date:'2027-01-04',
 time:'15:00',duration:60,service:'Hidratação facial',...overrides
});
const prepare=(db,s)=>{
 setIntegratedCheckin(db,s.id,true);
 Object.assign(s.data,{checkin:'yes',goal:'Cuidado fictício',assessment:'Avaliação estética simulada',
  reviewStatus:'reviewed',procedure:'Hidratação facial',notes:'Procedimento registrado',
  incidentStatus:'no',outcome:'Resultado de demonstração',instructions:'Orientações fictícias'});
 s.step=3;
 saveAnamnesis(db,s.patientId,{chiefConcern:'Exemplo de cuidados faciais',allergies:'no',medication:'no',recentProcedure:'no'});
 reviewAnamnesis(db,s.patientId);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'230,00'});
};
test('base fictícia da V17 não apresenta vínculos quebrados',()=>{
 const db=setup(),report=integratedConsistencyReport(db);
 assert.equal(report.ok,true,JSON.stringify(report.issues));
 assert.equal(report.counts.patients,4);
});
test('agendamento iniciado entra em atendimento, herda data e não duplica sessão',()=>{
 const db=setup(),ap=booking(db);db.appointments.push(ap);
 const first=beginIntegratedAttendance(db,{patientId:ap.patientId,service:ap.service,appointmentId:ap.id});
 assert.equal(first.reused,false);
 assert.equal(first.session.date,ap.date);
 assert.equal(first.session.appointmentId,ap.id);
 assert.equal(ap.status,'scheduled');
 setIntegratedCheckin(db,first.session.id,true);
 assert.equal(ap.status,'checked_in');
 const second=beginIntegratedAttendance(db,{patientId:ap.patientId,service:ap.service,appointmentId:ap.id});
 assert.equal(second.reused,true);assert.equal(second.session.id,first.session.id);
 assert.equal(db.sessions.length,1);
});
test('agenda não pode cancelar nem confirmar horário já em atendimento',()=>{
 const db=setup(),ap=booking(db);db.appointments.push(ap);
 beginIntegratedAttendance(db,{patientId:ap.patientId,appointmentId:ap.id});
 assert.throws(()=>changeAppointmentStatus(db,ap.id,'cancelled'),/vinculado/);
 assert.throws(()=>changeAppointmentStatus(db,ap.id,'confirmed'),/vinculado/);
 assert.equal(ap.status,'scheduled');
});
test('rejeita agendamento cancelado e de paciente diferente sem criar sessão',()=>{
 const db=setup(),ap=booking(db);db.appointments.push(ap);
 changeAppointmentStatus(db,ap.id,'cancelled');
 assert.throws(()=>beginIntegratedAttendance(db,{patientId:'P-1001',appointmentId:ap.id}),/encerrado/);
 assert.throws(()=>beginIntegratedAttendance(db,{patientId:'P-1002',appointmentId:ap.id}),/outra paciente/);
 assert.equal(db.sessions.length,0);
});
test('não vincula segundo agendamento a uma sessão de outra reserva ativa',()=>{
 const db=setup(),ap=booking(db),other=booking(db,{time:'16:00'});db.appointments.push(ap,other);
 beginIntegratedAttendance(db,{patientId:ap.patientId,appointmentId:ap.id});
 assert.throws(()=>beginIntegratedAttendance(db,{patientId:ap.patientId,appointmentId:other.id}),/Já existe atendimento/);
 assert.equal(other.status,'scheduled');
});
test('fim a fim: atendimento conclui sem termo e sem pagamento, agenda encerra e portal não mostra horário concluído',()=>{
 const db=setup(),ap=booking(db);db.appointments.push(ap);
 const {session:s}=beginIntegratedAttendance(db,{patientId:ap.patientId,appointmentId:ap.id});
 prepare(db,s);
 const review=clinicalReviewReport(db,s.id);
 assert.equal(review.ready,true);assert.equal(review.administrativePending.length,2);
 confirmClinicalReview(db,s.id);
 finishIntegratedAttendance(db,s.id,{at:'2027-01-04T19:00:00Z'});
 assert.equal(s.status,'completed');assert.equal(ap.status,'completed');
 assert.equal(sessionComplements(db,s.id).missingCount,2);
 assert.equal(portalProjection(db,s.patientId,{today:'2027-01-04'}).appointments.some(x=>x.id===ap.id),false);
 assert.equal(communicationsOutbox(db,{today:'2027-01-04'}).some(x=>x.referenceId===ap.id),false);
 assert.equal(integratedConsistencyReport(db).ok,true);
});
test('complementos são resolvidos após finalização clínica, sem reabrir sessão nem perder revisão',()=>{
 const db=setup(),ap=booking(db);db.appointments.push(ap);
 const {session:s}=beginIntegratedAttendance(db,{patientId:ap.patientId,appointmentId:ap.id});
 prepare(db,s);confirmClinicalReview(db,s.id);finishIntegratedAttendance(db,s.id);
 const plan=createInstallmentPlan(db,{kind:'session',referenceId:s.id,installments:3,firstDueDate:'2027-02-01'});
 recordPayment(db,{kind:'session',referenceId:s.id,amount:'80,00',method:'pix',date:'2027-01-04'});
 assert.equal(installmentProgress(db,plan).open,15000);
 assert.equal(sessionComplements(db,s.id).openCents,15000);
 const doc=generateDemoDocument(db,{patientId:s.patientId,sessionId:s.id,templateId:'consent',
  procedureId:'PROC-3',professional:'Dra. Fictícia',date:'2027-01-05'});
 db.generatedDocuments.push(doc);
 addDemoAttachments(db,doc.id,[{id:'TEST-V17-PDF',mimeType:'application/pdf',name:'termo-ficticio.pdf',size:1420}]);
 archiveDemoDocument(db,doc.id,{allPages:true,signatures:true});
 assert.equal(sessionComplements(db,s.id).documents.length,0);
 recordPayment(db,{kind:'session',referenceId:s.id,amount:'150',method:'cash',date:'2027-02-01'});
 assert.equal(sessionBilling(db,s.id).open,0);
 assert.equal(sessionComplements(db,s.id).complete,true);
 assert.equal(pendingSessionComplements(db,{patientId:s.patientId}).length,0);
 assert.equal(clinicalReviewReport(db,s.id).validReview,true);
 assert.equal(s.status,'completed');assert.equal(ap.status,'completed');
 assert.equal(integratedConsistencyReport(db).ok,true);
});
test('portal e central: solicitação de horário não gera agenda até a equipe confirmar',()=>{
 const db=setup();
 const r=submitPortalAppointmentRequest(db,{patientId:'P-1002',service:'Hidratação facial',
  preferredDate:'2027-01-04'},'2026-12-30');
 const before=db.appointments.length;
 assert.equal(operationsOverview(db,'2026-12-30').pendingAppointments.some(x=>x.id===r.id),true);
 assert.equal(db.appointments.length,before);
 const a=completeAppointmentRequest(db,{requestId:r.id,professionalId:'PRO-01',date:'2027-01-04',time:'15:00'});
 assert.equal(db.appointments.length,before+1);assert.equal(r.linkedAppointmentId,a.id);
 assert.equal(portalProjection(db,r.patientId,{today:'2026-12-30'}).appointments.some(x=>x.id===a.id),true);
 assert.equal(integratedConsistencyReport(db).ok,true);
});
test('pedido de produto só baixa varejo na entrega; parcelamento e recebimentos não reduzem estoque outra vez',()=>{
 const db=setup(),id='SKU-101',stockBefore=stockCounts(db,id,'retail').available,
 internalBefore=stockCounts(db,id,'internal').available;
 const req=submitPortalProductRequest(db,{patientId:'P-1001',productId:id,quantity:2},'2026-12-30');
 assert.equal(stockCounts(db,id,'retail').available,stockBefore);
 const sale=completeProductRequest(db,{requestId:req.id,confirmDelivery:true},'2026-12-30');
 assert.equal(stockCounts(db,id,'retail').available,stockBefore-2);
 assert.equal(stockCounts(db,id,'internal').available,internalBefore);
 const plan=createInstallmentPlan(db,{kind:'retail',referenceId:sale.id,installments:2,firstDueDate:'2027-01-05'});
 recordPayment(db,{kind:'retail',referenceId:sale.id,amount:'20',method:'pix',date:'2027-01-05'});
 assert.equal(retailBilling(db,sale.id).open,sale.totalCents-2000);
 assert.equal(installmentProgress(db,plan).paid,2000);
 assert.equal(stockCounts(db,id,'retail').available,stockBefore-2);
 assert.equal(integratedConsistencyReport(db).ok,true);
});
test('compra de produtos a prazo cria dívida e lote, abatimento reduz conta sem alterar quantidade',()=>{
 const db=setup(),before=stockCounts(db,'SKU-104','internal').available;
 const purchase=createSupplierStockPurchase(db,{productId:'SKU-104',channel:'internal',
  code:'LOTE-INTEGRACAO-V17',quantity:5,supplierName:'Fornecedor Fictício',
  unitCost:'9,80',expiresAt:'2027-01-31',installments:3,firstDueDate:'2027-02-05'});
 assert.equal(stockCounts(db,'SKU-104','internal').available,before+5);
 assert.equal(purchase.expense.amountCents,4900);
 recordExpensePayment(db,{expenseId:purchase.expense.id,amount:'8,00',method:'transfer',date:'2027-02-05'});
 assert.equal(expenseBilling(db,purchase.expense.id).open,4100);
 assert.equal(financeSummary(db,{month:'2027-02'}).paidExpenses,800);
 assert.equal(stockCounts(db,'SKU-104','internal').available,before+5);
 assert.equal(integratedConsistencyReport(db).ok,true);
});
test('custo do material é calculado pelo lote efetivamente comprado e consumido',()=>{
 const db=setup(),s=createSession('P-1001','Hidratação facial','2026-12-30','V17-STOCK');db.sessions.push(s);
 const purchase=createSupplierStockPurchase(db,{productId:'SKU-104',channel:'internal',
  code:'FEFO-V17',quantity:2,supplierName:'Fornecedor de Teste',
  unitCost:'9,80',expiresAt:'2027-01-31',installments:2,firstDueDate:'2027-02-05'});
 const out=recordConsumption(db,{productId:'SKU-104',quantity:2,procedureId:'PROC-3',sessionId:s.id},'2026-12-30');
 assert.equal(out.totalCostCents,1960);
 assert.equal(out.allocations[0].lotId,purchase.lot.id);
 assert.equal(db.stockMovements.at(-1).unitCostCents,980);
});
test('consumo adicional de procedimento cobrado é vinculado à mesma sessão',()=>{
 const db=setup(),s=createSession('P-1001','Hidratação facial');db.sessions.push(s);
 assert.throws(()=>recordConsumption(db,{productId:'SKU-104',quantity:1,procedureId:'PROC-2',sessionId:s.id}),/Procedimento diferente/);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-2',unitPrice:'80'});
 const out=recordConsumption(db,{productId:'SKU-104',quantity:1,procedureId:'PROC-2',sessionId:s.id});
 assert.equal(out.procedureId,'PROC-2');assert.equal(out.sessionId,s.id);
});
test('não permite lançar consumo de estoque em sessão concluída',()=>{
 const db=setup(),s=createSession('P-1001','Hidratação facial');db.sessions.push(s);s.status='completed';
 const stockBefore=JSON.stringify(db.stockLots),n=db.internalConsumptions.length;
 assert.throws(()=>recordConsumption(db,{productId:'SKU-104',quantity:1,procedureId:'PROC-3',sessionId:s.id}),/em andamento/);
 assert.equal(JSON.stringify(db.stockLots),stockBefore);assert.equal(db.internalConsumptions.length,n);
});
test('relatório de integridade é somente leitura e ignora complementos administrativos abertos',()=>{
 const db=setup(),s=createSession('P-1001','Hidratação facial');db.sessions.push(s);s.status='completed';
 const before=JSON.stringify(db),r=integratedConsistencyReport(db);
 assert.equal(r.ok,true,JSON.stringify(r.issues));
 assert.equal(JSON.stringify(db),before);
 assert.ok(sessionComplements(db,s.id).missingCount>=2);
});
test('auditoria encontra referências quebradas, pagamento excedente e estoque negativo',()=>{
 const db=setup(),s=createSession('P-1001','Hidratação facial','2026-12-30','V17-INVALID');
 db.sessions.push(s);
 db.procedureCharges.push({id:'CHG-INVALID',sessionId:s.id,patientId:s.patientId,procedureId:'PROC-3',
  unitPriceCents:3000,quantity:1,totalCents:3000});
 db.financePayments.push({id:'PAY-INVALID',kind:'session',referenceId:s.id,amountCents:4000});
 db.stockLots[0].quantity=-3;
 db.generatedDocuments.push({id:'DOC-INVALID',sessionId:s.id,patientId:'P-1002'});
 const r=integratedConsistencyReport(db),kinds=r.issues.map(x=>x.type);
 assert.equal(r.ok,false);
 for(const x of ['document','finance','stock'])assert.ok(kinds.includes(x),x);
});
test('sem saldo não nasce dívida parcelada nem recebimento duplicado',()=>{
 const db=setup(),s=createSession('P-1001','Hidratação facial');db.sessions.push(s);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'99'});
 recordPayment(db,{kind:'session',referenceId:s.id,amount:'99',method:'pix'});
 assert.throws(()=>createInstallmentPlan(db,{kind:'session',referenceId:s.id,installments:3,firstDueDate:'2027-01-10'}),/saldo em aberto/);
 assert.throws(()=>recordPayment(db,{kind:'session',referenceId:s.id,amount:'1',method:'pix'}),/exceder/);
 assert.equal(sessionBilling(db,s.id).open,0);
});
