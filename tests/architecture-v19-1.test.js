import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {webcrypto} from 'node:crypto';
import vm from 'node:vm';
import {initializeDemoData,loadDemoData,saveDemoData,STORAGE_KEY} from '../src/demo-data.js';
import {dashboardSnapshot,createDemoUiState} from '../src/app-state.js';
import {createSession} from '../src/domain.js';
import {toMinutes} from '../src/time-utils.js';
import {discoverModules,projectAssets} from '../scripts/project-assets.mjs';
import {esc,money} from '../src/ui-kit.js';
import {brl} from '../src/stock-demo.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const preview=readFileSync(new URL('../preview.html',import.meta.url),'utf8');
const program=preview.match(/<script>([\s\S]+)<\/script>/)[1];
function memoryStorage(){
 const map=new Map();
 return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,String(v))};
}
function launch(storage=memoryStorage()){
 const events={},app={innerHTML:'',querySelector(){return null},addEventListener(k,fn){events[k]=fn},append(){}};
 const context=vm.createContext({crypto:webcrypto,console,FormData:class{constructor(form){this.values=form.values}*[Symbol.iterator](){yield* Object.entries(this.values||{})}},
  document:{querySelector:q=>q==='#app'?app:null,createElement:()=>({dataset:{}})},localStorage:storage,
  window:{scrollTo(){},addEventListener(){}},navigator:{},location:{hostname:''},setTimeout(){return 0},clearTimeout(){},confirm(){return true}});
 vm.runInContext(program,context,{timeout:3000});
 vm.runInContext("enterDemoAccess({profile:'professional',identifier:db.demoAccess.owner.cpf,password:DEMO_LOGIN_PASSWORD})",context);
 const run=code=>vm.runInContext(code,context,{timeout:3000}),act=(action,fields={})=>run('handleAction({dataset:'+JSON.stringify({action,...fields})+'})');
 const submit=(id,values={})=>events.submit({target:{id,values},preventDefault(){}});
 return {app,run,act,submit,events,storage};
}
test('V19.1 restauração e início usam a mesma inicialização, sem duplicar registros',()=>{
 const data=initializeDemoData();const snapshot=JSON.stringify(data);const restored=initializeDemoData(data);
 assert.equal(JSON.stringify(restored),snapshot);
});
test('V19.1 mantém chave antiga e preserva informações cadastradas, inclusive rascunhos',()=>{
 const storage=memoryStorage(),data=initializeDemoData();
 data.patients[0].name='Teste fictício preservado';
 data.sessions.push(createSession(data.patients[0].id,'Avaliação estética',data.selectedDate,'TEST-SESSION'));
 data.sessions[0].data.goal='Rascunho de teste';
 saveDemoData(storage,data);
 assert.equal(STORAGE_KEY,'essenza-demo-prototipo-v1');
 const restored=loadDemoData(storage);
 assert.equal(restored.patients[0].name,'Teste fictício preservado');
 assert.equal(restored.sessions[0].data.goal,'Rascunho de teste');
 assert.deepEqual(restored.portalRequests,data.portalRequests);
 assert.deepEqual(restored.generatedDocuments,data.generatedDocuments);
 assert.deepEqual(restored.stockLots,data.stockLots);
});
test('V19.1 recupera armazenamento inválido e migra uma sessão antiga sem aprová-la',()=>{
 const storage=memoryStorage();storage.setItem(STORAGE_KEY,'{');
 assert.ok(loadDemoData(storage).patients.length);
 const data=initializeDemoData();data.sessions.push(createSession(data.patients[0].id,'Avaliação estética',data.selectedDate,'TEST-LEGACY'));delete data.sessions[0].data.reviewStatus;delete data.sessions[0].events;
 saveDemoData(storage,data);const restored=loadDemoData(storage);
 assert.ok(Array.isArray(restored.sessions[0].events));assert.notEqual(restored.sessions[0].data.reviewStatus,'reviewed');
});
test('V19.1 um painel calcula listas e indicadores a partir da mesma projeção, sem mutar base',()=>{
 const data=initializeDemoData(),today=data.selectedDate,before=JSON.stringify(data);
 const model=dashboardSnapshot(data,today);
 assert.equal(model.upcoming.length,data.appointments.filter(a=>a.date===today&&a.status!=='cancelled').length);
 assert.equal(model.inprog.length,data.sessions.filter(s=>['in_progress','paused'].includes(s.status)).length);
 assert.equal(model.completeToday,data.sessions.filter(s=>s.date===today&&s.status==='completed').length);
 assert.equal(JSON.stringify(data),before);
 assert.equal(createDemoUiState(data).portalMode,'team');
});
test('V19.1 formatação compartilhada conserva valores e conversão de horários',()=>{
 assert.equal(money(12.34),brl(1234));assert.equal(money(-12.34),brl(-1234));assert.equal(esc('<script>&"'), '&lt;script&gt;&amp;&quot;');
 assert.equal(toMinutes('08:30'),510);assert.ok(Number.isNaN(toMinutes('24:00')));
});
test('V19.1 dependências transitivas e cache são derivados das mesmas fontes',()=>{
 const modules=discoverModules(root),assets=projectAssets(root,modules),worker=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 for(const file of ['src/demo-data.js','src/ui-kit.js','src/app-state.js','src/patient-environment.js','src/time-utils.js']){
  assert.ok(modules.includes(file));assert.ok(assets.includes('./'+file));assert.ok(worker.includes('./'+file));
 }
 assert.equal(modules.at(-1),'src/app.js');
 assert.equal(new Set(modules).size,modules.length);
 const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;assert.ok(worker.includes('essenza-demo-v'+version.replace(/^0\./,'').replaceAll('.','-')));assert.match(worker,/k.startsWith\('essenza-demo-'\)/);
});
test('V19.1 portal renderiza sem menu clínico; bloqueia ações e formulários de outro ambiente',()=>{
 const {app,run,act,submit,events}=launch();
 act('navigate',{page:'portal'});act('portal-patient');assert.match(app.innerHTML,/v11-patient-frame/);assert.doesNotMatch(app.innerHTML,/main-navigation/);
 const before=run('JSON.stringify(db)');
 act('navigate',{page:'finance'});act('reset-demo');act('new-patient');act('start-patient',{id:'P-1002'});
 submit('patient-form',{name:'Não deve cadastrar'});submit('portal-guidance-form',{patientId:'P-1002',title:'Não deve publicar'});
 events.input({target:{matches(){throw Error('Campo profissional não deve ser processado');}}});
 events.change({target:{id:'unrelated',matches(){throw Error('Campo profissional não deve ser processado');}}});
 assert.equal(run('JSON.stringify(db)'),before);assert.equal(run('ui.page'),'portal');
 run("ui.modal='patient';render()");assert.doesNotMatch(app.innerHTML,/patient-form/);
 act('portal-team');assert.equal(run('ui.portalMode'),'team');assert.match(app.innerHTML,/main-navigation/);
});
test('V19.1 solicitações somente no ambiente e para a paciente selecionada; troca descarta modal anterior',()=>{
 const {run,act,submit,events}=launch();
 const who=run('db.patients[0].id'),other=run('db.patients[1].id'),service=run('db.procedures.find(p=>p.active).name'),date=run('datePlus(todayISO(),4)');
 const count=run('db.portalRequests.length'),payload={patientId:who,service,preferredDate:date,notes:'Teste fictício'};
 submit('portal-appointment-form',payload);assert.equal(run('db.portalRequests.length'),count);
 act('navigate',{page:'portal'});act('portal-patient');act('portal-appointment');
 submit('portal-appointment-form',{...payload,patientId:other});assert.equal(run('db.portalRequests.length'),count);
 submit('portal-appointment-form',payload);assert.equal(run('db.portalRequests.length'),count+1);assert.equal(run('db.portalRequests.at(-1).patientId'),who);
 act('portal-appointment');events.change({target:{id:'portal-patient-selector',value:other}});
 assert.equal(run('ui.modal'),null);assert.equal(run('ui.portalPatientId'),other);
 submit('portal-appointment-form',payload);assert.equal(run('db.portalRequests.length'),count+1);
});
test('V19.1 restauração limpa o contexto de portal, filtros e estados de navegação',()=>{
 const {run,act}=launch();run("ui.opsQuery='teste';ui.portalMode='patient';ui.portalTab='requests';ui.page='dashboard';ui.stockCart.push({})");
 act('reset-demo');assert.equal(run('ui.portalMode'),'team');assert.equal(run('ui.portalTab'),'home');assert.equal(run('ui.opsQuery'),'');assert.equal(run('ui.stockCart.length'),0);
});
