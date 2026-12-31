// Teste de execução do HTML independente, com DOM mínimo (sem pretender validar
// dimensões de tela, CSS ou comportamento visual de um navegador real).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
const html=readFileSync(new URL('../preview.html',import.meta.url),'utf8');
const program=html.match(/<script>([\s\S]+)<\/script>/)?.[1];
function load(){
 const stored=new Map(),app={innerHTML:'',addEventListener(){},querySelector(){return null}};
 const context=vm.createContext({console,crypto:webcrypto,document:{querySelector(q){return q==='#app'?app:null;}},
  localStorage:{getItem(k){return stored.get(k)||null},setItem(k,v){stored.set(k,v)}},
  window:{scrollTo(){},addEventListener(){}},navigator:{},location:{hostname:''},setTimeout(){return 0},clearTimeout(){},confirm(){return true}});
 vm.runInContext(program,context,{filename:'preview.html',timeout:3000});
 vm.runInContext("enterDemoAccess({profile:'professional',identifier:db.demoAccess.owner.cpf,password:DEMO_LOGIN_PASSWORD})",context);
 return {app,stored,run(code){return vm.runInContext(code,context,{timeout:3000});}};
}
test('V17.1 preview independente renderiza os módulos e não depende de arquivos CSS/JS externos',()=>{
 assert.ok(program);assert.doesNotMatch(html,/<link\s+rel="stylesheet"/);
 assert.doesNotMatch(html,/<script[^>]+src=/);
 const {app,run}=load();
 for(const page of ['dashboard','agenda','patients','attendance','catalog','gallery','documents','products','portal','operations','finance','reports','communications','admin']){
  run('route('+JSON.stringify(page)+')');assert.match(app.innerHTML,/<(?:h1|h2)\b/,page);
 }
 run("ui.page='operations';ui.modal='ops-audit';render()");assert.match(app.innerHTML,/Nenhum vínculo inconsistente identificado/);
});
test('V17.1 preview executa ação real da ficha e confirmação de presença, com persistência local',()=>{
 const {app,run,stored}=load();
 run("changeAppointmentStatus(db,'G-1001','confirmed');handleAction({dataset:{action:'start-patient',id:'P-1001'}})");
 let db=JSON.parse(stored.get('essenza-demo-prototipo-v1'));
 assert.equal(db.sessions[0].appointmentId,'G-1001');assert.equal(db.sessions[0].professionalId,'PRO-01');
 assert.equal(db.appointments.find(a=>a.id==='G-1001').status,'confirmed');
 assert.match(app.innerHTML,/Atendimento de Marina/);
 run("applyEncounterField(session(ui.currentSessionId),{name:'checkin',checked:true})");
 db=JSON.parse(stored.get('essenza-demo-prototipo-v1'));
 assert.equal(db.appointments.find(a=>a.id==='G-1001').status,'checked_in');
 assert.equal(db.sessions[0].data.checkin,'yes');
 run("ui.page='portal';ui.portalMode='patient';render()");assert.match(app.innerHTML,/Marina/);
});
