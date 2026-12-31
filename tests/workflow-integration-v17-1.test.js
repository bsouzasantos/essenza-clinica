import test from 'node:test';
import assert from 'node:assert/strict';
import {seedDemo,createSession,isCalendarDate} from '../src/domain.js';
import {ensureDemoCare} from '../src/demo-care.js';
import {ensureDemoAnamnesis,saveAnamnesis,reviewAnamnesis,makeAnamnesisQuestion} from '../src/anamnesis-demo.js';
import {ensureDemoPhotos} from '../src/demo-photos.js';
import {ensureDemoDocuments,generateDemoDocument,pendingMandatoryDocuments,addDemoAttachments,archiveDemoDocument} from '../src/demo-documents.js';
import {ensureAgendaPro,createAppointment,changeAppointmentStatus,availableSlots} from '../src/agenda-pro.js';
import {ensureDemoStock,receiveStock,recordRetailSale,transferStock,recordConsumption,stockCounts} from '../src/stock-demo.js';
import {ensureDemoPortal,portalProjection,submitPortalAppointmentRequest} from '../src/portal-demo.js';
import {ensureDemoAdministration} from '../src/admin-demo.js';
import {ensureDemoFinance,addProcedureCharge,createInstallmentPlan,createSupplierStockPurchase,financeSummary,retailSaleCost} from '../src/finance-demo.js';
import {ensureClinicalReview,confirmClinicalReview,clinicalReviewReport} from '../src/clinical-review.js';
import {patientAttendanceAppointment,beginIntegratedAttendance,finishIntegratedAttendance,setIntegratedCheckin,
 ensureIntegratedAttendance,integratedConsistencyReport} from '../src/workflow-integration.js';
const setup=()=>[ensureDemoCare,ensureDemoAnamnesis,ensureDemoPhotos,ensureDemoDocuments,ensureAgendaPro,
 ensureDemoStock,ensureDemoPortal,ensureDemoAdministration,ensureDemoFinance,ensureClinicalReview]
 .reduce((db,fn)=>fn(db),seedDemo(new Date('2026-12-30T12:00:00Z')));
const booking=(db,over={})=>{
 const a=createAppointment(db,{patientId:'P-1001',professionalId:'PRO-01',date:'2027-01-04',
  time:'15:00',duration:60,service:'Hidratação facial',...over});db.appointments.push(a);return a;
};
const prepared=(db,s)=>{
 setIntegratedCheckin(db,s.id,true);
 Object.assign(s.data,{goal:'Objetivo fictício',assessment:'Avaliação fictícia',reviewStatus:'reviewed',procedure:'Hidratação facial',
  notes:'Registro fictício',incidentStatus:'no',outcome:'Resultado fictício',instructions:'Orientações fictícias'});
 s.step=3;saveAnamnesis(db,s.patientId,{chiefConcern:'Objetivo original',allergies:'no',medication:'no',recentProcedure:'no'});
 reviewAnamnesis(db,s.patientId);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'230'});
 confirmClinicalReview(db,s.id);
};
const makeTerm=(db,s,procedureId)=>{
 const d=generateDemoDocument(db,{patientId:s.patientId,sessionId:s.id,templateId:'consent',procedureId,professional:'Profissional fictícia',date:'2027-01-04'});
 db.generatedDocuments.push(d);addDemoAttachments(db,d.id,[{id:'SCAN-'+d.id,name:'ficticio.pdf',mimeType:'application/pdf',size:100}]);
 archiveDemoDocument(db,d.id,{allPages:true,signatures:true});return d;
};
test('V17.1: ficha encontra reserva confirmada, vincula a profissional e finaliza agenda/portal',()=>{
 const db=setup(),a=booking(db);changeAppointmentStatus(db,a.id,'confirmed');
 const found=patientAttendanceAppointment(db,a.patientId,{date:a.date});
 assert.equal(found.id,a.id);
 const {session:s}=beginIntegratedAttendance(db,{patientId:a.patientId,appointmentId:found.id});
 assert.equal(s.service,a.service);assert.equal(s.professionalId,a.professionalId);assert.equal(a.status,'confirmed');
 assert.ok(s.professionalName);
 prepared(db,s);finishIntegratedAttendance(db,s.id);
 assert.equal(a.status,'completed');assert.equal(portalProjection(db,s.patientId,{today:a.date}).appointments.some(x=>x.id===a.id),false);
 assert.equal(integratedConsistencyReport(db).ok,true);
});
test('V17.1: ficha não escolhe arbitrariamente entre dois horários sequenciais e retoma sessão aberta',()=>{
 const db=setup(),a=booking(db),b=booking(db,{time:'16:00'});
 assert.throws(()=>patientAttendanceAppointment(db,a.patientId,{date:a.date}),/Abra a Agenda/);
 const {session:s}=beginIntegratedAttendance(db,{patientId:a.patientId,appointmentId:a.id});
 assert.equal(patientAttendanceAppointment(db,a.patientId,{date:a.date}),null);
 assert.equal(beginIntegratedAttendance(db,{patientId:a.patientId,service:a.service}).session.id,s.id);
 assert.equal(db.sessions.length,1);assert.equal(b.status,'scheduled');
});
test('V17.1: paciente não pode ocupar horários sobrepostos em profissionais diferentes',()=>{
 const db=setup(),a=booking(db);
 const args={patientId:a.patientId,professionalId:'PRO-02',date:a.date,time:'15:30',duration:60,service:a.service};
 assert.throws(()=>createAppointment(db,args),/Paciente já possui/);
 assert.ok(createAppointment(db,{...args,patientId:'P-1002'}));
 assert.ok(!availableSlots(db,args).includes('15:30'));
 assert.ok(availableSlots(db,{...args,patientId:null}).includes('15:30'));
 changeAppointmentStatus(db,a.id,'cancelled');assert.ok(createAppointment(db,args));
});
test('V17.1: abrir atendimento não confirma presença; confirmação e desmarcação são sincronizadas',()=>{
 const db=setup(),a=booking(db);changeAppointmentStatus(db,a.id,'confirmed');
 const {session:s}=beginIntegratedAttendance(db,{patientId:a.patientId,appointmentId:a.id});
 assert.equal(s.data.checkin,'');assert.equal(a.status,'confirmed');
 setIntegratedCheckin(db,s.id,true);assert.equal(a.status,'checked_in');assert.equal(s.data.checkin,'yes');
 setIntegratedCheckin(db,s.id,true);setIntegratedCheckin(db,s.id,false);
 assert.equal(a.status,'confirmed');assert.equal(s.data.checkin,'');
 assert.throws(()=>changeAppointmentStatus(db,a.id,'cancelled'),/vinculado/);
 s.status='paused';assert.throws(()=>setIntegratedCheckin(db,s.id,true),/em andamento/);
});
test('V17.1: migra profissional apenas de vínculo real e não inventa profissional de sessão avulsa',()=>{
 const db=setup(),a=booking(db),s=createSession(a.patientId,a.service),other=createSession('P-1002','Peeling');
 s.appointmentId=a.id;db.sessions.push(s,other);
 ensureIntegratedAttendance(db);assert.equal(s.professionalId,a.professionalId);assert.equal(other.professionalId,undefined);
});
test('V17.1: anamnese histórica permanece preservada após outra atualização e novas perguntas',()=>{
 const db=setup(),a=booking(db),{session:s}=beginIntegratedAttendance(db,{patientId:a.patientId,appointmentId:a.id});
 prepared(db,s);finishIntegratedAttendance(db,s.id);
 const original=JSON.stringify(s.clinicalReview.snapshot);
 saveAnamnesis(db,s.patientId,{chiefConcern:'Novo objetivo'});
 assert.equal(clinicalReviewReport(db,s.id).validReview,true);
 reviewAnamnesis(db,s.patientId);
 db.anamnesisTemplate.push(makeAnamnesisQuestion(db,{label:'Nova pergunta obrigatória fictícia',type:'textarea',required:true}));
 const r=clinicalReviewReport(db,s.id);assert.equal(r.validReview,true);assert.equal(r.blockers.length,0);
 assert.equal(JSON.stringify(s.clinicalReview.snapshot),original);
 assert.equal(r.anamnesisSnapshot.record.answers.chiefConcern,'Objetivo original');
});
test('V17.1: conferência antiga sem fotografia da anamnese é identificada sem inventar a versão',()=>{
 const db=setup(),s=createSession('P-1001','Hidratação facial');db.sessions.push(s);
 prepared(db,s);delete s.clinicalReview.snapshot;s.status='completed';
 saveAnamnesis(db,s.patientId,{chiefConcern:'Alterado'});
 const r=clinicalReviewReport(db,s.id);assert.equal(r.legacyReview,true);assert.equal(r.validReview,false);
 assert.equal(r.staleReview,false);assert.equal(r.anamnesisSnapshot,null);assert.ok(r.reviewedAt);
});
test('V17.1: nova alteração durante sessão em andamento ainda exige revisão clínica',()=>{
 const db=setup(),s=createSession('P-1001','Hidratação facial');db.sessions.push(s);prepared(db,s);
 saveAnamnesis(db,s.patientId,{chiefConcern:'Mudança antes da finalização'});
 const r=clinicalReviewReport(db,s.id);assert.equal(r.validReview,false);assert.ok(r.blockers.length);
 assert.throws(()=>finishIntegratedAttendance(db,s.id),/Conferência incompleta/);
});
test('V17.1: termo do procedimento errado é rejeitado e documentos legados errados não quitam pendência',()=>{
 const db=setup(),s=createSession('P-1001','Hidratação facial');db.sessions.push(s);prepared(db,s);
 finishIntegratedAttendance(db,s.id);
 assert.throws(()=>makeTerm(db,s,'PROC-2'),/não corresponde/);
 // Simula documento já arquivado incorretamente pela V17: preservar, mas não quitar.
 db.generatedDocuments.push({id:'DOC-LEGADO-ERRADO',sessionId:s.id,patientId:s.patientId,templateId:'consent',procedureId:'PROC-2',status:'archived'});
 assert.equal(pendingMandatoryDocuments(db,s.id).length,1);
 assert.ok(integratedConsistencyReport(db).issues.some(x=>x.id==='DOC-LEGADO-ERRADO'));
 makeTerm(db,s,'PROC-3');assert.deepEqual(pendingMandatoryDocuments(db,s.id),[]);
 assert.equal(clinicalReviewReport(db,s.id).validReview,true);
});
test('V17.1: termos para cada procedimento realizado; anexos não bloqueiam a finalização',()=>{
 const db=setup(),s=createSession('P-1001','Hidratação facial');db.sessions.push(s);prepared(db,s);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-2',unitPrice:'80'});confirmClinicalReview(db,s.id);
 assert.equal(pendingMandatoryDocuments(db,s.id).length,2);
 finishIntegratedAttendance(db,s.id);makeTerm(db,s,'PROC-3');
 assert.deepEqual(pendingMandatoryDocuments(db,s.id),['Termo de consentimento · Limpeza de pele']);
 makeTerm(db,s,'PROC-2');assert.equal(pendingMandatoryDocuments(db,s.id).length,0);
});
const purchase=(db,channel,cost,expiresAt)=>createSupplierStockPurchase(db,{productId:'SKU-104',channel,quantity:2,code:'LOTE-MESMO',
 supplierName:'Fornecedor fictício',unitCost:cost,expiresAt,firstDueDate:'2027-01-05'});
test('V17.1: transferências não misturam lotes de mesmo código com custo/validade diferentes',()=>{
 const db=setup(),p1=purchase(db,'internal','30','2027-01-30'),p2=purchase(db,'retail','10','2027-01-31');
 transferStock(db,{productId:'SKU-104',from:'internal',quantity:2},'2026-12-30');
 const dest=db.stockLots.find(x=>x.originLotId===p1.lot.id&&x.channel==='retail');
 assert.equal(dest.unitCostCents,3000);assert.equal(dest.expiresAt,'2027-01-30');assert.equal(p2.lot.quantity,2);
 const sale=recordRetailSale(db,{patientId:'P-1001',lines:[{productId:'SKU-104',quantity:4}]},'2026-12-30');
 assert.equal(retailSaleCost(db,sale),8000);assert.equal(sale.lines[0].allocations[0].lotId,dest.id);
 assert.equal(integratedConsistencyReport(db).ok,true);
});
test('V17.1: transferir e devolver lote preserva sua origem, custo, vencimento e saldo',()=>{
 const db=setup(),{lot}=purchase(db,'internal','30','2027-01-30');
 const total=db.stockLots.filter(x=>x.productId==='SKU-104').reduce((n,x)=>n+x.quantity,0);
 transferStock(db,{productId:'SKU-104',from:'internal',quantity:2},'2026-12-30');
 transferStock(db,{productId:'SKU-104',from:'retail',quantity:2},'2026-12-30');
 assert.equal(lot.quantity,2);assert.equal(lot.purchaseUnitCostCents,3000);
 assert.equal(db.stockLots.filter(x=>x.productId==='SKU-104').reduce((n,x)=>n+x.quantity,0),total);
 assert.equal(integratedConsistencyReport(db).ok,true);
});
test('V17.1: margem de venda deduz custo histórico e mantém separado saldo de caixa',()=>{
 const db=setup(),sale=recordRetailSale(db,{patientId:'P-1001',lines:[{productId:'SKU-101',quantity:2}]},'2026-12-30');
 const summary=financeSummary(db,{month:sale.at.slice(0,7)});
 assert.equal(summary.billedRetail,19800);assert.equal(summary.retailCost,8400);
 assert.equal(summary.estimatedGrossMargin,11400);assert.equal(summary.netCash,0);
});
test('V17.1: custo legado é recuperado dos movimentos e não do preço atual; sem origem fica indeterminado',()=>{
 const db=setup(),sale=recordRetailSale(db,{patientId:'P-1001',lines:[{productId:'SKU-101',quantity:2}]},'2026-12-30');
 for(const a of sale.lines[0].allocations)delete a.unitCostCents;
 db.products.find(p=>p.id==='SKU-101').costCents=99999;
 assert.equal(retailSaleCost(db,sale),8400);
 db.stockMovements=db.stockMovements.filter(m=>m.referenceId!==sale.id);
 const r=financeSummary(db,{month:sale.at.slice(0,7)});
 assert.equal(r.retailCostIncomplete,true);assert.equal(r.estimatedGrossMargin,null);
});
test('V17.1: entrada comum mantém o custo registrado quando o catálogo muda',()=>{
 const db=setup(),lot=receiveStock(db,{productId:'SKU-104',channel:'internal',quantity:1,code:'COMPRA-COMUM',expiresAt:'2027-01-01'});
 db.products.find(p=>p.id==='SKU-104').costCents=9999;
 const c=recordConsumption(db,{procedureId:'PROC-3',productId:'SKU-104',quantity:1},'2026-12-30');
 assert.equal(c.allocations[0].lotId,lot.id);assert.equal(c.totalCostCents,1250);
});
test('V17.1: parcela não pode ser zero e rejeição preserva acordos existentes',()=>{
 const db=setup(),s=createSession('P-1001','Hidratação facial');db.sessions.push(s);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'0,02'});
 const before=JSON.stringify(db.financePlans);
 assert.throws(()=>createInstallmentPlan(db,{kind:'session',referenceId:s.id,installments:3,firstDueDate:'2027-01-05'}),/pelo menos/);
 assert.equal(JSON.stringify(db.financePlans),before);
 const p=createInstallmentPlan(db,{kind:'session',referenceId:s.id,installments:2,firstDueDate:'2027-01-05'});
 assert.deepEqual(p.installments.map(x=>x.amountCents),[1,1]);
});
test('V17.1: calendário rejeita datas inexistentes na agenda e no portal',()=>{
 const db=setup();
 assert.equal(isCalendarDate('2028-02-29'),true);assert.equal(isCalendarDate('2027-02-29'),false);
 assert.throws(()=>booking(db,{date:'2027-02-30'}),/Data inválida/);
 assert.deepEqual(availableSlots(db,{date:'2027-02-30',professionalId:'PRO-01'}),[]);
 assert.throws(()=>submitPortalAppointmentRequest(db,{patientId:'P-1001',service:'Hidratação facial',preferredDate:'2027-02-30'},'2026-12-30'),/data válida/);
});
test('V17.1: verificação detecta vínculos órfãos, datas inválidas e transferências sem par, sem alterar base',()=>{
 const db=setup();db.appointments.push({id:'BAD-DATE',patientId:'P-1002',professionalId:'PRO-01',date:'2027-02-30',time:'15:00',duration:60});
 db.stockMovements.push({id:'ORPHAN-MOV',lotId:'MISSING',productId:'SKU-104',channel:'internal',quantity:-1,reason:'consumption',referenceId:'MISSING'});
 db.financeExpensePayments.push({id:'ORPHAN-PAY',expenseId:'MISSING',amountCents:100,date:'2027-01-01'});
 db.stockMovements.push({id:'ONE-SIDED',lotId:db.stockLots[0].id,productId:db.stockLots[0].productId,channel:db.stockLots[0].channel,quantity:-1,reason:'transfer_out',referenceId:'TRANSFER-X'});
 const before=JSON.stringify(db),r=integratedConsistencyReport(db);assert.equal(r.ok,false);
 for(const id of ['BAD-DATE','ORPHAN-MOV','ORPHAN-PAY'])assert.ok(r.issues.some(x=>x.id===id));
 assert.ok(r.issues.some(x=>x.message.includes('contrapartida')));assert.equal(JSON.stringify(db),before);
});
