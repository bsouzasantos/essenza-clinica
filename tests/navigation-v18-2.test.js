// Exercita a mesma prévia autocontida entregue à usuária, com DOM mínimo.
// Não substitui um teste de layout, CSS, foco real ou dimensões de navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';

const preview=readFileSync(new URL('../preview.html',import.meta.url),'utf8');
const program=preview.match(/<script>([\s\S]+)<\/script>/)?.[1];
function load(){
 const stored=new Map(),listeners={},app={innerHTML:'',addEventListener(){},querySelector(){return null},append(){}};
 const context=vm.createContext({console,crypto:webcrypto,document:{
  querySelector(q){return q==='#app'?app:null;},createElement(){return {dataset:{}};}
 },localStorage:{getItem(k){return stored.get(k)||null},setItem(k,v){stored.set(k,v)}},
 window:{scrollTo(){},addEventListener(type,handler){listeners[type]=handler;}},navigator:{},
 location:{hostname:''},setTimeout(){return 0},clearTimeout(){},confirm(){return true}});
 vm.runInContext(program,context,{timeout:3000});
 vm.runInContext("enterDemoAccess({profile:'professional',identifier:db.demoAccess.owner.cpf,password:DEMO_LOGIN_PASSWORD})",context);
 const run=code=>vm.runInContext(code,context,{timeout:3000});
 const act=(action,fields={})=>run('handleAction({dataset:'+JSON.stringify({action,...fields})+'})');
 return {app,run,act,stored,listeners};
}
const pages=['dashboard','agenda','patients','attendance','catalog','gallery','documents','products','finance','reports','operations','communications','admin','portal'];
test('V18.2 menu agrupado mantém os 14 módulos disponíveis e Mais usa o mesmo menu',()=>{
 const {app,run,act,listeners}=load();
 const side=run('sidebar()');
 assert.doesNotMatch(side,/PRÓXIMOS MÓDULOS/);
 assert.deepEqual([...side.matchAll(/data-page="([^"]+)"/g)].map(x=>x[1]),pages);
 for(const label of ['Rotina','Clínica','Gestão','Relacionamento'])assert.match(side,new RegExp(label));
 const bottom=run('mobileNav()');
 assert.equal([...bottom.matchAll(/<button /g)].length,5);
 assert.match(bottom,/data-action="toggle-menu"[^>]*aria-expanded="false"[^>]*>.*Mais/);
 act('toggle-menu');assert.equal(run('ui.mobileMenu'),true);assert.match(app.innerHTML,/sidebar open/);
 listeners.keydown({key:'Escape'});assert.equal(run('ui.mobileMenu'),false);
 act('toggle-menu');act('navigate',{page:'finance'});assert.equal(run('ui.mobileMenu'),false);
 assert.match(run('mobileNav()'),/data-action="toggle-menu" class="selected"/);
 for(const page of pages){act('navigate',{page});assert.match(app.innerHTML,/<h[12]\b/,page);}
 act('portal-patient');assert.doesNotMatch(app.innerHTML,/id="main-navigation"/);
 act('portal-team');assert.match(app.innerHTML,/id="main-navigation"/);
});
test('V18.2 lista única responsiva mantém todos os dados e busca ao voltar da ficha',()=>{
 const {app,run,act}=load();
 act('navigate',{page:'patients'});
 const patients=run('db.patients.length');
 assert.equal([...app.innerHTML.matchAll(/class="patient-list-row"/g)].length,patients);
 assert.doesNotMatch(app.innerHTML,/patients-table/);
 run("ui.search='Marina';render()");
 assert.equal([...app.innerHTML.matchAll(/class="patient-list-row"/g)].length,1);
 assert.match(app.innerHTML,/Marina Oliveira/);
 act('open-patient',{id:'P-1001'});
 assert.match(run('mobileNav()'),/data-page="patients" class="selected" aria-current="page"/);
 const tabTags=app.innerHTML.match(/<div class="patient-tabs"[\s\S]*?<\/div>/)[0];
 assert.equal([...tabTags.matchAll(/data-action="patient-tab"/g)].length,9);
 act('patient-tab',{tab:'timeline'});assert.match(app.innerHTML,/aria-pressed="true" class="selected" data-action="patient-tab" data-tab="timeline"/);
 act('back-patients');assert.match(app.innerHTML,/value="Marina"/);
 assert.equal([...app.innerHTML.matchAll(/class="patient-list-row"/g)].length,1);
});
test('V18.2 retorno de anamnese, fotos e documentos conserva a sessão da mesma paciente',()=>{
 const {app,run,act}=load();
 run("changeAppointmentStatus(db,'G-1001','confirmed')");
 act('start-patient',{id:'P-1001'});
 const id=run('ui.currentSessionId');
 assert.match(app.innerHTML,/Atendimento de Marina Oliveira/);
 assert.match(app.innerHTML,/class="encounter-mobile-context"/);
 assert.match(run('mobileNav()'),/data-page="attendance" class="selected" aria-current="page"/);
 for(const [action,tab] of [['open-encounter-anamnesis','anamnesis'],['open-encounter-photos','photos'],['open-encounter-docs','documents']]){
  act(action);
  assert.equal(run('ui.patientId'),'P-1001');assert.equal(run('ui.patientTab'),tab);
  assert.equal(run('patientContextSession().id'),id);
  assert.match(app.innerHTML,/data-action="return-patient-session"/);
  if(tab==='photos'||tab==='documents'){
   act(tab==='photos'?'new-photo-pair':'doc-new');
   assert.ok(app.innerHTML.includes('value="'+id+'" selected'),tab);
   act('close-modal');
  }
  act('patient-tab',{tab:'overview'});assert.equal(run('patientContextSession().id'),id);
  act('return-patient-session');
  assert.equal(run('ui.currentSessionId'),id);assert.equal(run('ui.page'),'encounter');
  assert.equal(run('ui.patientReturnSession'),null);
 }
 act('open-patient',{id:'P-1001'});assert.equal(run('patientContextSession().id'),id);
 act('return-patient-session');assert.equal(run('ui.currentSessionId'),id);
});
test('V18.2 navegação fora da ficha elimina contexto antigo, inclusive ao trocar de paciente',()=>{
 const {app,run,act}=load();
 run("changeAppointmentStatus(db,'G-1001','confirmed')");
 act('start-patient',{id:'P-1001'});const first=run('ui.currentSessionId');
 act('open-encounter-docs');
 act('navigate',{page:'patients'});
 act('open-patient',{id:'P-1002'});
 assert.equal(run('ui.patientReturnSession'),null);
 assert.doesNotMatch(app.innerHTML,/data-action="return-patient-session"/);
 assert.match(app.innerHTML,/Camila Ferreira/);
 act('patient-tab',{tab:'documents'});act('doc-new');
 assert.ok(!app.innerHTML.includes('value="'+first+'" selected'));
 act('close-modal');
 act('navigate',{page:'patients'});act('open-patient',{id:'P-1001'});
 assert.equal(run('patientContextSession()'),null);
 act('patient-tab',{tab:'photos'});act('new-photo-pair');
 assert.ok(!app.innerHTML.includes('value="'+first+'" selected'));
 // Explicit complement link still carries the correct session.
 act('close-modal');act('compl-documents',{id:first});
 assert.equal(run('patientContextSession().id'),first);
 assert.equal(run('ui.patientTab'),'documents');
 act('return-patient-session');assert.equal(run('ui.currentSessionId'),first);
});
test('V18.2 estoque conserva vínculo apenas enquanto acessado pelo atendimento',()=>{
 const {app,run,act}=load();
 run("changeAppointmentStatus(db,'G-1001','confirmed')");
 act('start-patient',{id:'P-1001'});const first=run('ui.currentSessionId');
 act('open-encounter-stock');
 assert.equal(run('ui.stockSessionId'),first);assert.match(app.innerHTML,/name="sessionId"/);
 act('close-modal');act('return-stock-session');
 assert.equal(run('ui.currentSessionId'),first);assert.equal(run('ui.stockSessionId'),null);
 act('open-encounter-stock');act('close-modal');act('navigate',{page:'dashboard'});act('navigate',{page:'products'});
 assert.equal(run('ui.stockSessionId'),null);assert.doesNotMatch(app.innerHTML,/return-stock-session/);
 act('stock-consume');assert.doesNotMatch(app.innerHTML,/name="sessionId"/);
});
