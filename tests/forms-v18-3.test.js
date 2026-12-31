// Testes sobre a lógica e o HTML real da prévia. Não simulam layout nem CSS de navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {matchesSearch} from '../src/domain.js';
import {agendaDuration,agendaTimeOptions} from '../src/agenda-view.js';
const script=readFileSync(new URL('../preview.html',import.meta.url),'utf8').match(/<script>([\s\S]+)<\/script>/)[1];
function load(){
 const events={},win={},stored=new Map(),feedback={hidden:true,textContent:''};
 const app={innerHTML:'',querySelector(){return null},addEventListener(k,fn){events[k]=fn},append(){}};
 const ctx=vm.createContext({console,crypto:webcrypto,document:{querySelector(q){return q==='#app'?app:q==='#form-feedback'?feedback:null;},createElement(){return {dataset:{}}}},
 localStorage:{getItem(k){return stored.get(k)||null;},setItem(k,v){stored.set(k,v);}},window:{scrollTo(){},addEventListener(k,fn){win[k]=fn;}},navigator:{},location:{hostname:''},setTimeout(){return 0},clearTimeout(){},confirm(){return true;}});
 vm.runInContext(script,ctx,{timeout:3000});
 vm.runInContext("enterDemoAccess({profile:'professional',identifier:db.demoAccess.owner.cpf,password:DEMO_LOGIN_PASSWORD})",ctx);
 const run=code=>vm.runInContext(code,ctx,{timeout:3000});
 const act=(action,fields={})=>run('handleAction({dataset:'+JSON.stringify({action,...fields})+'})');
 const input=(id,value)=>events.input({target:{id,value,matches(){return false;}}});
 const change=(id,value,form)=>events.change({target:{id,value,closest(){return form;},matches(){return false;}}});
 return {app,events,win,feedback,run,act,input,change};
}
const select=(html,id)=>html.match(new RegExp('<select[^>]*id="'+id+'"[^>]*>([\\s\\S]*?)<\\/select>'))?.[1]||'';
const chosen=(html,id)=>select(html,id).match(/<option value="([^"]*)"[^>]*\bselected\b/)?.[1];
test('V18.3 busca compartilhada aceita acentos, palavras fora de ordem e telefone formatado',()=>{
 assert.equal(matchesSearch('joao silva','Silva, João'),true);
 assert.equal(matchesSearch('79999991234','(79) 99999-1234'),true);
 assert.equal(matchesSearch('JOÃO 999','João','(79) 99999-1234'),true);
 assert.equal(matchesSearch('inexistente','Marina'),false);
 assert.equal(matchesSearch('','Marina'),true);
});
test('V18.3 horários livres identificam a profissional ativa exata, não a primeira cadastrada inativa',()=>{
 const {app,run,act}=load();
 run("db.professionals[0].active=false;ui.agendaDate='2027-01-04';ui.agendaProf='all';route('agenda')");
 const slot=app.innerHTML.match(/data-action="agenda-book-slot" data-professional="([^"]+)" data-time="([^"]+)" data-date="([^"]+)" data-duration="([^"]+)"/);
 assert.ok(slot);assert.notEqual(slot[1],'PRO-01');
 act('agenda-book-slot',{professional:slot[1],time:slot[2],date:slot[3],duration:slot[4]});
 assert.equal(run('ui.agendaPrefill.professionalId'),slot[1]);
 assert.equal(chosen(app.innerHTML,'agenda-form-professional'),slot[1]);
 assert.equal(chosen(app.innerHTML,'agenda-form-time'),slot[2]);
 assert.equal(chosen(app.innerHTML,'agenda-form-duration'),'60');
 assert.equal(chosen(app.innerHTML,'agenda-form-patient'),'');
});
test('V18.3 ficha preenche paciente, formulário geral não herda paciente anterior e catálogo sugere duração',()=>{
 const {app,run,act}=load();
 act('open-patient',{id:'P-1001'});act('patient-agenda',{id:'P-1001'});
 assert.equal(chosen(app.innerHTML,'agenda-form-patient'),'P-1001');
 assert.equal(chosen(app.innerHTML,'agenda-form-duration'),'45');
 act('close-modal');act('navigate',{page:'agenda'});act('new-appointment');
 assert.equal(chosen(app.innerHTML,'agenda-form-patient'),'');
 assert.equal(chosen(app.innerHTML,'agenda-form-time'),'');
 assert.equal(agendaDuration({duration:75}),75);
 assert.equal(agendaDuration({duration:75},60),60);
});
test('V18.3 horário invalidado não é substituído automaticamente e sala obrigatória exige seleção',()=>{
 const {app,run,act,change}=load();
 assert.match(agendaTimeOptions(['10:45'],'10:00'),/value="" selected disabled/);
 assert.match(agendaTimeOptions(['10:45'],'10:45'),/value="10:45" selected/);
 const picker={value:'08:00',innerHTML:''},hint={textContent:''},fields={
 '#agenda-form-time':picker,'#agenda-form-service':{value:'Avaliação estética'},'#agenda-time-hint':hint,
 '[name="date"]':{value:'2027-01-04'},'[name="professionalId"]':{value:'PRO-01'},'[name="duration"]':{value:'45'},'[name="roomId"]':{value:''},'[name="patientId"]':{value:'P-1001'}
 };
 run("db.clinicSettings.requireRoom=true");
 change('agenda-form-room','',{querySelector:k=>fields[k]});
 assert.match(picker.innerHTML,/value="" selected disabled/);assert.match(hint.textContent,/Ajuste os campos/);
 run("route('agenda')");
 assert.match(app.innerHTML,/clínica exige sala/);
});
test('V18.3 filtros de atendimentos, catálogo, seleção de paciente e agenda mantêm os registros intactos',()=>{
 const {app,run,act,input,change}=load();
 run("db.sessions.push(createSession('P-1001','Hidratação facial',todayISO(),'NAV-1'));db.sessions.push(createSession('P-1002','Peeling',todayISO(),'NAV-2'))");
 act('navigate',{page:'attendance'});input('attendance-query','hidratacao');
 assert.match(app.innerHTML,/data-id="NAV-1"/);assert.doesNotMatch(app.innerHTML,/data-id="NAV-2"/);
 change('attendance-status','completed');assert.match(app.innerHTML,/Nenhum resultado/);
 assert.equal(run('db.sessions.length'),2);
 act('navigate',{page:'catalog'});input('catalog-query','avaliacao');
 assert.match(app.innerHTML,/Avaliação estética/);change('catalog-category','Avaliação');assert.doesNotMatch(app.innerHTML,/<h2>Peeling<\/h2>/);
 act('navigate',{page:'dashboard'});act('choose-patient');input('choose-query','camila');
 assert.match(app.innerHTML,/data-action="start-patient" data-id="P-1002"/);assert.doesNotMatch(app.innerHTML,/data-action="start-patient" data-id="P-1001"/);
 act('close-modal');act('navigate',{page:'agenda'});input('agenda-query','inexistente');
 assert.match(app.innerHTML,/Nenhum agendamento para os filtros/);
});
test('V18.3 acordo aberto diretamente corresponde à cobrança exata e mantém retorno',()=>{
 const {app,run,act}=load();
 run("db.sessions.push(createSession('P-1001','Hidratação facial',todayISO(),'BILL-1'));addProcedureCharge(db,{sessionId:'BILL-1',procedureId:'PROC-3',unitPrice:'100'});var plan1=createInstallmentPlan(db,{kind:'session',referenceId:'BILL-1',installments:2,firstDueDate:'2027-01-31'});var expense=addFinanceExpense(db,{description:'Fornecedor teste',amount:'90',dueDate:todayISO()});var plan2=createInstallmentPlan(db,{kind:'expense',referenceId:expense.id,installments:2,firstDueDate:'2027-01-31'});route('finance');ui.financeTab='receivables';render()");
 assert.match(app.innerHTML,/data-action="fin-go-plans" data-kind="session" data-id="BILL-1"/);
 act('fin-go-plans',{kind:'session',id:'BILL-1'});
 assert.equal(run('ui.financePlanFocus'),run('plan1.id'));
 assert.ok(app.innerHTML.includes('data-plan-id="'+run('plan1.id')+'"'));
 assert.ok(!app.innerHTML.includes('data-plan-id="'+run('plan2.id')+'"'));
 assert.match(app.innerHTML,/<details class="fin-plan-details" open>/);
 act('fin-back-plan');assert.equal(run('ui.financeTab'),'receivables');
 act('fin-tab',{tab:'expenses'});act('fin-go-plans',{kind:'expense',id:run('expense.id')});
 assert.equal(run('ui.financePlanFocus'),run('plan2.id'));
 act('fin-all-plans');assert.equal(run('ui.financePlanFocus'),null);
 assert.equal([...app.innerHTML.matchAll(/data-plan-id="/g)].length,2);
 act('open-session',{id:'BILL-1'});act('fin-go-plans',{kind:'session',id:'BILL-1'});
 act('fin-back-plan');assert.equal(run('ui.page'),'encounter');assert.equal(run('ui.currentSessionId'),'BILL-1');
});
test('V18.3 filtro financeiro encontra dívida de outro mês sem modificar competência dos indicadores',()=>{
 const {app,run,act,input,change}=load();
 run("db.sessions.push(createSession('P-1001','Hidratação facial','2025-12-01','OLD-BILL'));addProcedureCharge(db,{sessionId:'OLD-BILL',procedureId:'PROC-3',unitPrice:'100'});ui.financeMonth='2026-12';route('finance');ui.financeTab='receivables';render()");
 assert.doesNotMatch(app.innerHTML,/data-id="OLD-BILL"/);
 change('finance-scope','all');input('finance-query','Marina');
 assert.match(app.innerHTML,/data-id="OLD-BILL"/);
 assert.equal(run('ui.financeMonth'),'2026-12');assert.match(app.innerHTML,/Valor lançado no mês/);
 change('finance-status','paid');assert.doesNotMatch(app.innerHTML,/data-id="OLD-BILL"/);
 assert.equal(run("sessionBilling(db,'OLD-BILL').open"),10000);
});
test('V18.3 compra parcelada mostra campos somente quando necessários e cancelar não deixa modo ligado',()=>{
 const {app,run,act,win,events}=load();
 act('navigate',{page:'products'});act('stock-receive');
 assert.match(app.innerHTML,/id="stock-credit-fields"[^>]*hidden disabled/);assert.match(app.innerHTML,/Registrar entrada/);
 const fields={hidden:true,disabled:true};
 events.change({target:{id:'stock-purchase-credit',checked:true,closest(){return {querySelector:()=>fields};}}});
 assert.equal(fields.hidden,false);assert.equal(fields.disabled,false);
 act('close-modal');act('fin-stock-purchase');
 assert.doesNotMatch(app.innerHTML,/id="stock-credit-fields"[^>]*hidden/);
 win.keydown({key:'Escape'});assert.equal(run('ui.stockPurchaseMode'),false);
 act('stock-receive');assert.match(app.innerHTML,/id="stock-credit-fields"[^>]*hidden disabled/);
 act('close-modal');act('stock-tab',{channel:'retail'});
 assert.match(app.innerHTML,/Selecione uma paciente/);
 assert.match(app.innerHTML,/data-action="stock-complete-sale" disabled/);
});
test('V18.3 troca de paciente no comparativo remove sessões de outra pessoa',()=>{
 const {run,act,change,app}=load();
 run("db.sessions.push(createSession('P-1001','Hidratação facial',todayISO(),'PHOTO-1'));db.sessions.push(createSession('P-1002','Peeling',todayISO(),'PHOTO-2'))");
 act('open-session',{id:'PHOTO-1'});act('open-encounter-photos');act('new-photo-pair');
 assert.equal(chosen(app.innerHTML,'photo-form-session'),'PHOTO-1');
 const sessions={innerHTML:'',value:''},procedure={value:''},form={querySelector:k=>k==='#photo-form-session'?sessions:k==='[name="patientId"]'?{value:'P-1002'}:procedure};
 change('photo-form-patient','P-1002',form);
 assert.match(sessions.innerHTML,/PHOTO-2/);assert.doesNotMatch(sessions.innerHTML,/PHOTO-1/);
 sessions.value='PHOTO-2';change('photo-form-session','PHOTO-2',form);
 assert.equal(procedure.value,'PROC-4');
});

test('V18.3 cancelar horário exige confirmação e recusa mantém estado',()=>{
 const {run,act}=load();
 run("confirm=()=>false");
 const status=run("db.appointments.find(a=>a.id==='G-1001').status");
 act('agenda-cancel',{id:'G-1001'});
 assert.equal(run("db.appointments.find(a=>a.id==='G-1001').status"),status);
 run("confirm=()=>true");
 act('agenda-cancel',{id:'G-1001'});
 assert.equal(run("db.appointments.find(a=>a.id==='G-1001').status"),'cancelled');
});

test('V18.3 confirmação de solicitação do portal utiliza duração do procedimento e horário explícito',()=>{
 const {app,run,act}=load();
 run("seedOperationsScenario(db,todayISO());var req=db.portalRequests.find(r=>r.kind==='appointment');req.requestedService='Avaliação estética';req.requestedDate='2027-01-04';route('operations')");
 const before=run('db.appointments.length');
 act('ops-fulfill',{id:run('req.id')});
 assert.equal(chosen(app.innerHTML,'ops-appointment-duration'),'45');
 assert.equal(chosen(app.innerHTML,'ops-appointment-time'),'');
 assert.equal(run('db.appointments.length'),before);
});
