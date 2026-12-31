import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import vm from 'node:vm';
import {initializeDemoData,loadDemoData,STORAGE_KEY} from '../src/demo-data.js';
import {DEMO_LOGIN_PASSWORD,ACCESS_MODULES,resolveDemoLogin,saveProfessionalDemoAccess,patientAccessFields,canAccessModule,canAccessPage,canEditAgendaProfessional,ensureDemoAccess} from '../src/access-demo.js';
import {interfaceActionAllowed,interfaceFormAllowed} from '../src/access-policy.js';
const html=readFileSync(new URL('../preview.html',import.meta.url),'utf8'),js=html.match(/<script>([\s\S]+)<\/script>/)[1];
const password=DEMO_LOGIN_PASSWORD;
function login(db,identifier){return resolveDemoLogin(db,{profile:'professional',identifier,password});}
const ownerId='00000000001',adminId='00000000002',proId='00000000003',pid='00000000101',birth='1992-04-15';
function launch(storage=new Map()){
 const app={innerHTML:'',querySelector(){return null},addEventListener(type,fn){events[type]=fn},append(){},querySelectorAll(){return []}},events={};
 const ctx=vm.createContext({console,crypto:webcrypto,document:{querySelector:q=>q==='#app'?app:null,createElement(){return {dataset:{}}}},window:{scrollTo(){},addEventListener(){}},navigator:{},location:{hostname:''},confirm(){return true},setTimeout(){return 0},clearTimeout(){},
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
  FormData:class{constructor(form){this.values=form.values||{}}*[Symbol.iterator](){yield* Object.entries(this.values)}}});
 vm.runInContext(js,ctx,{timeout:3000});
 const run=code=>vm.runInContext(code,ctx,{timeout:3000}),act=(action,fields={})=>run('handleAction({dataset:'+JSON.stringify({action,...fields})+'})');
 const submit=(id,values={},submitter='send')=>events.submit({target:{id,values,querySelector(){return null},querySelectorAll(){return []}},submitter:{value:submitter},preventDefault(){}});
 const professional=identifier=>submit('login-form',{identifier,password});
 const patientLogin=(identifier=pid,birthDate=birth)=>{act('login-profile',{profile:'patient'});submit('login-form',{identifier,birthDate});};
 return {run,act,submit,professional,patientLogin,app,events,storage};
}
test('V19.2 migra uma base antiga sem perder registros e não recria acesso desativado',()=>{
 const db=initializeDemoData();delete db.demoAccess;db.patients[0].name='Paciente de teste preservada';
 const stored={getItem:()=>JSON.stringify(db)};const restored=loadDemoData(stored);
 assert.equal(restored.patients[0].name,'Paciente de teste preservada');
 assert.ok(restored.demoAccess.professionals.length);assert.deepEqual(restored.appointments,db.appointments);
 restored.demoAccess.professionals[0].enabled=false;
 assert.equal(ensureDemoAccess(restored).demoAccess.professionals[0].enabled,false);
});
test('V19.2 CPF ou CNPJ da administração, dois perfis profissionais e paciente têm identidades separadas',()=>{
 const db=initializeDemoData();
 assert.deepEqual(login(db,ownerId),login(db,'00.000.000/0001-00'));
 assert.equal(login(db,adminId).role,'professional_admin');assert.equal(login(db,proId).role,'professional');
 const p=resolveDemoLogin(db,{profile:'patient',identifier:'000.000.001-01',birthDate:birth});assert.equal(p.patientId,'P-1001');
 assert.throws(()=>login(db,pid),/incorreta/);assert.throws(()=>resolveDemoLogin(db,{profile:'patient',identifier:ownerId,birthDate:birth}),/não conferem/);
 assert.throws(()=>resolveDemoLogin(db,{profile:'professional',identifier:ownerId,password:'errada'}),/incorreta/);
});
test('V19.2 permissões granulares; acesso pleno não transfere propriedade ou possibilidade de conceder acessos',()=>{
 const db=initializeDemoData(),owner=login(db,ownerId),admin=login(db,adminId);
 assert.equal(canAccessModule(admin,'finance'),true);assert.equal(canAccessModule(admin,'finance','edit'),false);
 assert.equal(canAccessModule(admin,'stock','edit'),true);assert.equal(canAccessPage(admin,'reports'),false);
 assert.equal(canAccessPage(login(db,proId),'attendance'),true);assert.equal(canAccessPage(login(db,proId),'products'),false);
 assert.throws(()=>saveProfessionalDemoAccess(db,admin,'PRO-02',{cpf:proId,role:'professional_admin',enabled:true,permissions:{finance:'full'}}),/Somente/);
 saveProfessionalDemoAccess(db,owner,'PRO-02',{cpf:proId,role:'professional_admin',enabled:true,permissions:{finance:'full',settings:'view',notAModule:'full'}});
 const updated=login(db,proId);assert.equal(updated.role,'professional_admin');assert.equal(canAccessModule(updated,'finance','full'),true);
 assert.equal(canAccessModule(updated,'notAModule'),false);assert.equal(Object.keys(updated.permissions).length,ACCESS_MODULES.length);
 assert.equal(interfaceActionAllowed(db,{access:updated,page:'admin'},{action:'access-edit-professional'}),false);
});
test('V19.2 CPF profissional duplicado/inválido e perfil inválido não alteram registros',()=>{
 const db=initializeDemoData(),owner=login(db,ownerId),before=JSON.stringify(db.demoAccess);
 for(const args of [{cpf:ownerId,role:'professional'},{cpf:adminId,role:'professional'},{cpf:'123',role:'professional'},{cpf:proId,role:'owner'}])
  assert.throws(()=>saveProfessionalDemoAccess(db,owner,'PRO-02',{...args,enabled:true}));
 assert.equal(JSON.stringify(db.demoAccess),before);
 saveProfessionalDemoAccess(db,owner,'PRO-02',{cpf:proId,role:'professional',enabled:false,permissions:{finance:'full'}});
 assert.throws(()=>login(db,proId),/incorreta/);
});
test('V19.2 acesso de paciente rejeita duplicidade, data impossível e data futura',()=>{
 const db=initializeDemoData();
 assert.throws(()=>patientAccessFields(db,{cpf:pid,birthDate:birth}),/já cadastrado/);
 assert.throws(()=>patientAccessFields(db,{cpf:'00000000901',birthDate:'2001-02-30'}),/válida/);
 assert.throws(()=>patientAccessFields(db,{cpf:'00000000901',birthDate:'2999-01-01'}),/válida/);
 assert.deepEqual(patientAccessFields(db,{cpf:'000.000.001-01',birthDate:birth},'P-1001'),{cpf:pid,birthDate:birth});
});
test('V19.2 entrada inicial com duas abas, sem cadastro público nem shell clínico',()=>{
 const {app,act,run,submit}=launch();
 assert.match(app.innerHTML,/id="login-form"/);assert.match(app.innerHTML,/data-profile="professional"/);assert.match(app.innerHTML,/data-profile="patient"/);
 assert.doesNotMatch(app.innerHTML,/data-action="new-patient"|id="main-navigation"|data-profile="owner"/);
 assert.match(app.innerHTML,/name="password"/);act('login-profile',{profile:'patient'});
 assert.match(app.innerHTML,/name="birthDate"/);assert.doesNotMatch(app.innerHTML,/name="password"/);
 act('navigate',{page:'finance'});submit('new-patient-form',{name:'Bloqueado',cpf:'00000000901',birthDate:birth});
 assert.equal(run('ui.access'),null);assert.match(app.innerHTML,/id="login-form"/);
});
test('V19.2 login por formulário valida erro, exemplo preenche campos e acesso válido entra na clínica',()=>{
 const {app,run,events,submit,professional,act}=launch();
 submit('login-form',{identifier:ownerId,password:'errada'});assert.match(app.innerHTML,/incorreta/);assert.equal(run('ui.access'),null);
 events.change({target:{id:'demo-login-select',value:'0'}});assert.match(app.innerHTML,/00000000000100/);
 professional('00.000.000/0001-00');assert.equal(run('ui.access.role'),'owner');assert.match(app.innerHTML,/id="main-navigation"/);
 act('logout');assert.equal(run('ui.access'),null);assert.match(app.innerHTML,/id="login-form"/);
});
test('V19.2 paciente não vê seletor de outras pacientes, retorno clínico ou módulos administrativos',()=>{
 const {app,run,act,submit,patientLogin,events}=launch();patientLogin();
 assert.equal(run('ui.access.role'),'patient');assert.match(app.innerHTML,/Olá, Marina/);
 assert.doesNotMatch(app.innerHTML,/portal-patient-selector|data-action="portal-team"|main-navigation/);
 const before=run('JSON.stringify(db)');act('portal-team');act('navigate',{page:'admin'});act('reset-demo');
 events.change({target:{id:'portal-patient-selector',value:'P-1002'}});submit('new-patient-form',{name:'Bloqueado'});
 assert.equal(run('ui.portalPatientId'),'P-1001');assert.equal(run('JSON.stringify(db)'),before);
 act('logout');assert.match(app.innerHTML,/login-form/);
});
test('V19.2 portal solicita horário exclusivamente para paciente autenticada',()=>{
 const {run,act,submit,patientLogin}=launch();patientLogin();
 const before=run('db.portalRequests.length'),service=run('db.procedures[0].name'),preferredDate=run('datePlus(todayISO(),4)');
 act('portal-appointment');submit('portal-appointment-form',{patientId:'P-1002',service,preferredDate});assert.equal(run('db.portalRequests.length'),before);
 submit('portal-appointment-form',{patientId:'P-1001',service,preferredDate});assert.equal(run('db.portalRequests.length'),before+1);
 assert.equal(run('db.portalRequests.at(-1).patientId'),'P-1001');
});
test('V19.2 profissional sem privilégios preserva rotinas clínicas e só navega agenda própria',()=>{
 const {app,run,act,professional,submit}=launch();professional(proId);
 assert.equal(run('ui.access.role'),'professional');assert.doesNotMatch(run('sidebar()'),/data-page="finance"|data-page="products"|data-page="admin"/);
 assert.match(run('sidebar()'),/data-page="attendance"/);
 act('navigate',{page:'finance'});assert.equal(run('ui.page'),'dashboard');
 act('navigate',{page:'agenda'});assert.doesNotMatch(app.innerHTML,/<option value="all"[^>]*>Toda a equipe/);
 const before=run('db.appointments.length');
 submit('new-appointment-form',{professionalId:'PRO-01',patientId:'P-1001',date:run('todayISO()'),time:'10:00',service:run('db.procedures[0].name'),duration:'60'});
 assert.equal(run('db.appointments.length'),before);
 act('navigate',{page:'patients'});assert.match(app.innerHTML,/Nova paciente/);
});
test('V19.2 administrador profissional visualiza financeiro mas não cria despesas ou altera permissões',()=>{
 const {app,run,act,submit,professional}=launch();professional(adminId);
 assert.match(run('sidebar()'),/data-page="finance"|data-page="products"/);assert.doesNotMatch(run('sidebar()'),/data-page="admin"|data-page="reports"/);
 act('navigate',{page:'finance'});assert.match(app.innerHTML,/Acesso de consulta/);
 act('fin-new-expense');assert.equal(run('ui.modal'),null);
 const before=run('JSON.stringify(db)');submit('fin-expense-form',{description:'Bloqueada',amount:'30'});
 act('access-edit-professional',{id:'PRO-02'});submit('professional-access-form',{cpf:proId,role:'professional_admin',enabled:'yes','permission:finance':'full'});
 assert.equal(run('JSON.stringify(db)'),before);act('navigate',{page:'products'});act('stock-new-product');assert.equal(run('ui.modal'),'stock-product');
});
test('V19.2 profissional registra nova paciente e acesso sem cadastro público; dados persistem após sair',()=>{
 const {run,act,submit,professional,patientLogin,app,storage}=launch();professional(proId);
 act('navigate',{page:'patients'});act('new-patient');assert.match(app.innerHTML,/name="cpf"/);assert.match(app.innerHTML,/name="birthDate"/);
 const count=run('db.patients.length');
 submit('new-patient-form',{name:'Paciente de Teste',cpf:'00000000901',birthDate:'1999-07-15'});
 assert.equal(run('db.patients.length'),count+1);assert.match(app.innerHTML,/Acesso ao portal/);
 const newId=run('ui.patientId');act('logout');patientLogin('00000000901','1999-07-15');
 assert.equal(run('ui.portalPatientId'),newId);assert.match(app.innerHTML,/Olá, Paciente/);
 assert.ok(JSON.parse(storage.get(STORAGE_KEY)).patients.some(p=>p.id===newId));
 const reopened=launch(storage);assert.equal(reopened.run('ui.access'),null);
 reopened.patientLogin('00000000901','1999-07-15');assert.equal(reopened.run('ui.portalPatientId'),newId);
});
test('V19.2 administrador altera perfil e permissões e profissional recebe novo menu no login seguinte',()=>{
 const {app,run,act,submit,professional}=launch();professional(ownerId);
 act('navigate',{page:'admin'});act('admin-tab',{tab:'access'});assert.match(app.innerHTML,/Acessos profissionais/);
 act('access-edit-professional',{id:'PRO-02'});assert.match(app.innerHTML,/professional-access-form/);
 submit('professional-access-form',{cpf:proId,role:'professional_admin',enabled:'yes','permission:reports':'view','permission:settings':'edit'});
 assert.equal(run("db.demoAccess.professionals.find(x=>x.professionalId==='PRO-02').permissions.reports"),'view');
 act('logout');professional(proId);assert.equal(run('ui.access.role'),'professional_admin');assert.match(run('sidebar()'),/data-page="reports"/);
 act('navigate',{page:'admin'});assert.equal(run('ui.adminTab'),'settings');assert.doesNotMatch(app.innerHTML,/data-tab="access"|data-tab="team"/);
 act('admin-tab',{tab:'access'});assert.equal(run('ui.adminTab'),'settings');
});
test('V19.2 clínico sem acesso ao estoque administrativo ainda registra consumo no atendimento',()=>{
 const {run,act,professional}=launch();professional(proId);
 run("startSession('P-1004','Avaliação estética')");assert.equal(run('ui.page'),'encounter');
 assert.equal(run('session(ui.currentSessionId).professionalId'),'PRO-02');
 act('open-encounter-stock');assert.equal(run('ui.page'),'encounter');assert.equal(run('ui.modal'),'stock-consume');
 assert.equal(run("interfaceFormAllowed(db,ui,'stock-consume-form',{sessionId:ui.currentSessionId})"),true);
 assert.equal(run("interfaceFormAllowed(db,ui,'stock-consume-form',{sessionId:'OUTRA'})"),false);
});
test('V19.2 níveis de agenda e financeiro distinguem consulta/edição/controle',()=>{
 const db=initializeDemoData(),a=login(db,adminId),ui={access:a,page:'finance',portalMode:'team'};
 assert.equal(interfaceFormAllowed(db,ui,'fin-expense-form',{}),false);
 assert.equal(canEditAgendaProfessional(a,'PRO-02'),true);
 const pro=login(db,proId);assert.equal(canEditAgendaProfessional(pro,'PRO-02'),true);assert.equal(canEditAgendaProfessional(pro,'PRO-01'),false);
 const account={...a,permissions:{finance:'edit',agenda:'edit'}};
 assert.equal(interfaceFormAllowed(db,{...ui,access:account},'fin-expense-form',{}),true);
 assert.equal(interfaceActionAllowed(db,{...ui,access:account},{action:'fin-renegotiate'}),false);
 assert.equal(interfaceActionAllowed(db,{...ui,access:{...account,permissions:{finance:'full'}}},{action:'fin-renegotiate'}),true);
});

test('V19.2 anamnese enviada pela clínica chega no login real da demonstração e retorna conferível',()=>{
 const {app,run,act,submit,professional,patientLogin}=launch();professional(ownerId);
 act('open-patient',{id:'P-1001'});act('patient-tab',{tab:'anamnesis'});act('anam-send');
 const requestId=run("latestAnamnesisRequest(db,'P-1001').id");act('logout');patientLogin();act('portal-tab',{tab:'anamnesis'});
 assert.match(app.innerHTML,/portal-anamnesis-form/);
 submit('portal-anamnesis-form',{requestId,'ans:chiefConcern':'Rascunho fictício'},'draft');assert.match(app.innerHTML,/Rascunho/);
 submit('portal-anamnesis-form',{requestId,'ans:chiefConcern':'Resposta fictícia enviada','ans:allergies':'no','ans:medication':'no','ans:recentProcedure':'no'},'send');
 assert.match(app.innerHTML,/Formulário recebido/);act('logout');professional(ownerId);
 act('open-patient',{id:'P-1001'});act('patient-tab',{tab:'anamnesis'});assert.match(app.innerHTML,/Respostas originais/);
 act('review-anamnesis');act('anam-generate-document');assert.match(app.innerHTML,/anamnesis-document-form/);
 submit('anamnesis-document-form',{professionalId:'PRO-01'});assert.match(app.innerHTML,/Anamnese · versão 1/);
});
test('V19.2 cadastro antigo pode ter acesso atualizado sem criar outra paciente',()=>{
 const {run,act,submit,professional,patientLogin}=launch();professional(ownerId);
 act('open-patient',{id:'P-1002'});act('edit-patient-access',{id:'P-1002'});
 const count=run('db.patients.length');submit('patient-access-form',{cpf:'00000000999',birthDate:'2001-06-10'});
 assert.equal(run('db.patients.length'),count);assert.equal(run("db.patients.find(p=>p.id==='P-1002').cpf"),'00000000999');
 act('logout');patientLogin('00000000999','2001-06-10');assert.equal(run('ui.portalPatientId'),'P-1002');
});
test('V19.2 autorização na central de operações não concede edição de outros módulos',()=>{
 const db=initializeDemoData(),a={...login(db,proId),role:'professional_admin',permissions:{operations:'edit'}},ui={access:a,page:'operations',portalMode:'team'};
 assert.equal(interfaceFormAllowed(db,ui,'ops-product-form',{}),false);
 assert.equal(interfaceFormAllowed(db,ui,'ops-appointment-form',{professionalId:'PRO-01'}),false);
 assert.equal(interfaceFormAllowed(db,ui,'ops-appointment-form',{professionalId:'PRO-02'}),true);
 assert.equal(interfaceFormAllowed(db,{...ui,access:{...a,permissions:{operations:'edit',stock:'edit'}}},'ops-product-form',{}),true);
});
