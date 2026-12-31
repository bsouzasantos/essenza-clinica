import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {seedDemo,createSession} from '../src/domain.js';
import {ensureDemoCare} from '../src/demo-care.js';
import {ensureDemoAnamnesis,saveAnamnesis,reviewAnamnesis} from '../src/anamnesis-demo.js';
import {ensureDemoPhotos} from '../src/demo-photos.js';
import {ensureDemoDocuments} from '../src/demo-documents.js';
import {ensureAgendaPro} from '../src/agenda-pro.js';
import {ensureDemoStock} from '../src/stock-demo.js';
import {ensureDemoPortal,changePortalRequestStatus} from '../src/portal-demo.js';
import {ensureDemoAdministration} from '../src/admin-demo.js';
import {ensureDemoFinance,addProcedureCharge,recordPayment,createInstallmentPlan,addFinanceExpense,recordExpensePayment} from '../src/finance-demo.js';
import {ensureDemoCommunications,communicationsOutbox,markCommunication} from '../src/communications-demo.js';
import {ensureClinicalReview,confirmClinicalReview} from '../src/clinical-review.js';
import {finishIntegratedAttendance,setIntegratedCheckin} from '../src/workflow-integration.js';
import {sessionPendingStatus,sessionComplements,complementsOverview} from '../src/attendance-complements.js';
import {operationsAlerts,filterOperationsAlerts,deadlineStatus,seedOperationsScenario} from '../src/operations-demo.js';
const day='2026-12-30';
function setup(){
 let db=seedDemo(new Date(day+'T12:00:00Z'));
 for(const fn of [ensureDemoCare,ensureDemoAnamnesis,ensureDemoPhotos,ensureDemoDocuments,ensureAgendaPro,ensureDemoStock,ensureDemoPortal,ensureDemoAdministration,ensureDemoFinance,ensureDemoCommunications,ensureClinicalReview])db=fn(db);
 return db;
}
function session(db){
 const s=createSession('P-1001','Hidratação facial',day);db.sessions.push(s);return s;
}
function prepared(db,s){
 setIntegratedCheckin(db,s.id,true);
 Object.assign(s.data,{checkin:'yes',goal:'Cuidado fictício',assessment:'Avaliação estética simulada',reviewStatus:'reviewed',procedure:'Hidratação facial',notes:'Procedimento registrado',incidentStatus:'no',outcome:'Resultado de demonstração',instructions:'Orientações fictícias'});
 s.step=3;saveAnamnesis(db,s.patientId,{chiefConcern:'Exemplo de cuidados faciais',allergies:'no',medication:'no',recentProcedure:'no'});
 reviewAnamnesis(db,s.patientId);addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'230,00'});
}
const alert=(db,id)=>operationsAlerts(db,day).items.find(x=>x.id===id);
test('V18.4 projeção única sem mutação, ids únicos, totais consistentes e grupos completos',()=>{
 const db=setup(),s=session(db);seedOperationsScenario(db,day);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'230,00'});
 const before=JSON.stringify(db),v=operationsAlerts(db,day),status=sessionPendingStatus(db,s.id);
 assert.equal(JSON.stringify(db),before);
 assert.equal(new Set(v.items.map(x=>x.id)).size,v.items.length);
 assert.equal(v.total,v.items.reduce((n,x)=>n+x.count,0));
 assert.equal(v.total,v.clinical+v.administrative+v.other);
 assert.equal(v.clinical,status.clinicalCount);
 assert.equal(v.administrative,complementsOverview(db).totalItems);
 assert.equal(alert(db,'documents:'+s.id).count,sessionComplements(db,s.id).documents.length);
 assert.equal(filterOperationsAlerts(v.items,{opsFilter:'other'}).reduce((sum,x)=>sum+x.count,0),v.other);
 assert.equal(filterOperationsAlerts(v.items,{opsFilter:'administrative'}).reduce((sum,x)=>sum+x.count,0),v.administrative);
});
test('V18.4 conferência final é clínica, termos/pagamentos permanecem após concluir',()=>{
 const db=setup(),s=session(db);prepared(db,s);
 assert.deepEqual(sessionPendingStatus(db,s.id).clinical,['Confirmar a conferência clínica final.']);
 assert.ok(sessionPendingStatus(db,s.id).administrativeCount>0);
 confirmClinicalReview(db,s.id);assert.equal(sessionPendingStatus(db,s.id).clinicalCount,0);
 finishIntegratedAttendance(db,s.id);
 assert.equal(s.status,'completed');assert.equal(alert(db,'clinical:'+s.id),undefined);
 assert.equal(alert(db,'documents:'+s.id).priority,'high');
 assert.equal(alert(db,'payment:session:'+s.id).amountCents,23000);
});
test('V18.4 parcelas agrupadas pela dívida e pagamento parcial atualiza a mesma ação',()=>{
 const db=setup(),s=session(db);prepared(db,s);
 assert.equal(alert(db,'payment:session:'+s.id).deadline,'none');
 createInstallmentPlan(db,{kind:'session',referenceId:s.id,installments:2,firstDueDate:'2026-12-29'});
 let row=alert(db,'payment:session:'+s.id);assert.equal(row.deadline,'overdue');assert.equal(row.priority,'high');
 recordPayment(db,{kind:'session',referenceId:s.id,amount:'115,00',method:'cash',date:day});
 row=alert(db,'payment:session:'+s.id);assert.equal(row.amountCents,11500);assert.equal(row.deadline,'future');
 assert.equal(operationsAlerts(db,day).items.filter(x=>x.referenceId===s.id&&x.category==='payment').length,1);
 recordPayment(db,{kind:'session',referenceId:s.id,amount:'115,00',method:'cash',date:day});
 assert.equal(alert(db,'payment:session:'+s.id),undefined);
});
test('V18.4 vencimento usa prazo real e baixa de conta elimina alerta',()=>{
 const db=setup(),e=addFinanceExpense(db,{description:'Compra fictícia',amount:'100,00',dueDate:day});
 assert.equal(alert(db,'expenses:'+e.id).deadline,'today');
 recordExpensePayment(db,{expenseId:e.id,amount:'100,00',date:day});
 assert.equal(alert(db,'expenses:'+e.id),undefined);
 assert.deepEqual([null,'2026-12-29',day,'2026-12-31'].map(x=>deadlineStatus(x,day)),['none','overdue','today','future']);
});
test('V18.4 estoque combina lote vencido e reposição por produto/canal',()=>{
 const db=setup(),id='SKU-101',p=db.products.find(x=>x.id===id);p.minInternal=999;
 db.stockLots.push({id:'V18-4-TEST-LOT',productId:id,channel:'internal',quantity:1,expiresAt:'2026-12-29'});
 const rows=operationsAlerts(db,day).items.filter(x=>x.id==='stock:internal:'+id);
 assert.equal(rows.length,1);assert.equal(rows[0].priority,'high');assert.ok(rows[0].details.some(x=>x.includes('Saldo disponível')));assert.ok(rows[0].details.some(x=>x.includes('vencida')));
});
test('V18.4 portal encerrado e comunicação enviada desaparecem, copiar não resolve',()=>{
 const db=setup();seedOperationsScenario(db,day);
 const request=db.portalRequests[0];assert.ok(alert(db,'requests:'+request.id));
 changePortalRequestStatus(db,{requestId:request.id,status:'declined'});assert.equal(alert(db,'requests:'+request.id),undefined);
 const msg=communicationsOutbox(db,{today:day}).find(x=>x.scheduledFor<=day);
 markCommunication(db,{messageId:msg.id,status:'copied'},day);assert.equal(alert(db,'communication:'+msg.id).status,'Copiada');
 markCommunication(db,{messageId:msg.id,status:'sent_manual'},day);assert.equal(alert(db,'communication:'+msg.id),undefined);
});
test('V18.4 histórico sem preço é consulta, não pendência clínica',()=>{
 const db=setup(),s=session(db);s.status='completed';
 assert.equal(sessionPendingStatus(db,s.id).clinicalCount,0);assert.equal(alert(db,'history:'+s.id).priority,'info');
 assert.equal(alert(db,'payment:session:'+s.id),undefined);
});
test('V18.4 busca, categoria, prioridade e prazo são combináveis',()=>{
 const db=setup(),s=session(db);const v=operationsAlerts(db,day);
 const result=filterOperationsAlerts(v.items,{opsFilter:'clinical',opsPriority:'normal',opsDeadline:'none',opsQuery:'MARINA HIDRATACAO'});
 assert.equal(result.length,1);assert.equal(result[0].referenceId,s.id);
 assert.equal(filterOperationsAlerts(v.items,{opsQuery:'___inexistente___'}).length,0);
});
function load(){
 const events={},stored=new Map(),dom={};
 const app={innerHTML:'',querySelector(){return null},addEventListener(k,fn){events[k]=fn},append(){}};
 const ctx=vm.createContext({console,crypto:webcrypto,document:{querySelector(q){return q==='#app'?app:dom[q]||null},createElement(){return {dataset:{}}}},
 localStorage:{getItem(k){return stored.get(k)||null},setItem(k,v){stored.set(k,v)}},window:{scrollTo(){},addEventListener(){}},navigator:{},location:{hostname:''},setTimeout(){return 0},clearTimeout(){},confirm(){return true}});
 const script=readFileSync(new URL('../preview.html',import.meta.url),'utf8').match(/<script>([\s\S]+)<\/script>/)[1];
 vm.runInContext(script,ctx,{timeout:3000});
 vm.runInContext("enterDemoAccess({profile:'professional',identifier:db.demoAccess.owner.cpf,password:DEMO_LOGIN_PASSWORD})",ctx);
 const run=code=>vm.runInContext(code,ctx,{timeout:3000});
 return {app,dom,run,act:(action,fields={})=>run('handleAction({dataset:'+JSON.stringify({action,...fields})+'})'),events};
}
test('V18.4 HTML: painel e central têm a mesma contagem; filtros e atalhos exatos',()=>{
 const {app,run,act,events}=load();
 const total=run('operationsAlerts(db,todayISO()).total');
 assert.ok(app.innerHTML.includes(total+' pendência(s) em'));
 act('ops-open');assert.equal(run('ui.page'),'operations');assert.ok(app.innerHTML.includes(total+' item(ns)'));
 act('ops-filter',{filter:'communication'});assert.equal(run('ui.opsFilter'),'communication');
 const msg=run("operationsAlerts(db,todayISO()).items.find(x=>x.category==='communication').referenceId");
 act('ops-open-communication',{id:msg});assert.equal(run('ui.page'),'communications');assert.equal(run('ui.commFocusId'),msg);
 assert.equal((app.innerHTML.match(/class="comm-message"/g)||[]).length,1);
 act('comm-filter',{filter:'all'});assert.equal(run('ui.commFocusId'),null);
 act('ops-open-stock',{id:'SKU-101',channel:'retail'});assert.equal(run('ui.stockFocusId'),'SKU-101');
 assert.equal((app.innerHTML.match(/class="v10-product"/g)||[]).length,1);act('stock-clear-focus');assert.equal(run('ui.stockFocusId'),null);
 act('ops-open');events.input({target:{id:'ops-query',value:'inexistente',matches(){return false}}});
 assert.match(app.innerHTML,/Nenhum item para esses filtros/);act('ops-clear-filters');assert.equal(run('ui.opsQuery'),'');
});
test('V18.4 HTML: contadores ao editar iguais aos calculados no primeiro render e no celular',()=>{
 const {app,run,act,dom}=load();
 run("db.sessions.push(createSession('P-1001','Hidratação facial',todayISO(),'V18-4-UI'))");
 act('open-session',{id:'V18-4-UI'});
 let status=run("sessionPendingStatus(db,'V18-4-UI')");
 assert.ok(app.innerHTML.includes('id="pending-count">'+status.clinicalCount+' itens'));
 assert.ok(app.innerHTML.includes('id="admin-pending-count">'+status.administrativeCount+' itens'));
 for(const id of ['pending-count','admin-pending-count','mobile-clinical-count','mobile-admin-count'])dom['#'+id]={textContent:''};
 run("session('V18-4-UI').data.checkin='yes';refreshEncounterIndicators(session('V18-4-UI'))");
 status=run("sessionPendingStatus(db,'V18-4-UI')");
 assert.equal(dom['#pending-count'].textContent,status.clinicalCount+' itens');assert.equal(dom['#admin-pending-count'].textContent,status.administrativeCount+' itens');
 assert.equal(dom['#mobile-clinical-count'].textContent,String(status.clinicalCount));
 assert.equal(dom['#mobile-admin-count'].textContent,String(status.administrativeCount));
});
