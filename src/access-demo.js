// Simulação local de identidade e navegação. NÃO é autenticação nem autorização de dados.
import {isCalendarDate,todayISO} from './domain.js';
export const DEMO_LOGIN_PASSWORD='essenza-demo';
export const ACCESS_ROLES=Object.freeze({owner:'Administrador da clínica',professional_admin:'Profissional administrador',professional:'Profissional',patient:'Paciente'});
export const ACCESS_MODULES=Object.freeze([
 ['agenda','Agenda geral'],['stock','Produtos e estoque'],['finance','Financeiro e contas a pagar'],
 ['reports','Relatórios gerenciais'],['operations','Central de operações'],['communications','Comunicação'],
 ['team','Gestão da equipe, horários e salas'],['settings','Configurações da clínica']
]);
export const ACCESS_LEVELS=Object.freeze([['none','Sem acesso'],['view','Visualizar'],['edit','Visualizar e editar'],['full','Controle do módulo']]);
const levelRank={none:0,view:1,edit:2,full:3};
const ownerDemo={cpf:'00000000001',cnpj:'00000000000100'};
const seededProfessionals={
 'PRO-01':{cpf:'00000000002',role:'professional_admin',permissions:{agenda:'edit',stock:'edit',finance:'view'}},
 'PRO-02':{cpf:'00000000003',role:'professional',permissions:{}},
 'PRO-03':{cpf:'00000000004',role:'professional',permissions:{}}
};
const seededPatientAccess={
 'P-1001':{cpf:'00000000101',birthDate:'1992-04-15'},'P-1002':{cpf:'00000000102',birthDate:'1998-08-20'},
 'P-1003':{cpf:'00000000103',birthDate:'1987-02-10'},'P-1004':{cpf:'00000000104',birthDate:'1995-11-25'}
};
export function accessDigits(value){return String(value??'').replace(/[.\-/\s]/g,'');}
function normalizeAccessPermissions(values={}){
 return Object.fromEntries(ACCESS_MODULES.map(([key])=>[key,Object.hasOwn(levelRank,values[key])?values[key]:'none']));
}
export function ensureDemoAccess(data){
 // Só inicializa os exemplos na primeira migração; não recria acessos desativados.
 if(data.demoAccess?.version===1)return data;
 const professionals=(data.professionals||[]).filter(p=>seededProfessionals[p.id]).map(p=>({
  professionalId:p.id,...seededProfessionals[p.id],permissions:normalizeAccessPermissions(seededProfessionals[p.id].permissions),enabled:true
 }));
 return {...data,demoAccess:{version:1,owner:{...ownerDemo},professionals},patients:(data.patients||[]).map(p=>{
  const example=seededPatientAccess[p.id];return example&&!p.cpf&&!p.birthDate?{...p,...example}:p;
 })};
}
export function demoCredentials(db){
 const owner=db.demoAccess.owner;
 return [
  {label:'Administrador da clínica',profile:'professional',identifier:owner.cnpj,password:DEMO_LOGIN_PASSWORD},
  ...db.demoAccess.professionals.filter(a=>a.enabled&&db.professionals.some(p=>p.id===a.professionalId&&p.active)).map(a=>({label:ACCESS_ROLES[a.role]+' · '+db.professionals.find(p=>p.id===a.professionalId).name,profile:'professional',identifier:a.cpf,password:DEMO_LOGIN_PASSWORD})),
  ...db.patients.filter(p=>p.cpf&&p.birthDate).slice(0,4).map(p=>({label:'Paciente · '+p.name,profile:'patient',identifier:p.cpf,birthDate:p.birthDate}))
 ];
}
export function resolveDemoLogin(db,{profile,identifier,password,birthDate}){
 const id=accessDigits(identifier);
 if(profile==='patient'){
  if(!/^\d{11}$/.test(id)||!isCalendarDate(birthDate))throw Error('Informe CPF e data de nascimento.');
  const matches=db.patients.filter(p=>p.cpf===id&&p.birthDate===birthDate);
  if(matches.length!==1)throw Error('Dados de acesso fictício não conferem. Consulte a clínica.');
  return {role:'patient',patientId:matches[0].id,name:matches[0].name,permissions:{}};
 }
 if(profile!=='professional'||!/^\d{11}(?:\d{3})?$/.test(id)||password!==DEMO_LOGIN_PASSWORD)
  throw Error('Identificação ou senha demonstrativa incorreta.');
 const owner=db.demoAccess.owner;
 if(id===owner.cpf||id===owner.cnpj)return {role:'owner',name:'Administração da clínica',permissions:{}};
 const matches=db.demoAccess.professionals.filter(a=>a.cpf===id&&a.enabled);
 if(matches.length!==1)throw Error('Identificação ou senha demonstrativa incorreta.');
 const account=matches[0],p=db.professionals.find(p=>p.id===account.professionalId&&p.active);
 if(!p)throw Error('Acesso fictício inativo.');
 return {role:account.role,professionalId:p.id,name:p.name,permissions:normalizeAccessPermissions(account.permissions)};
}
export function saveProfessionalDemoAccess(db,actor,professionalId,values){
 if(actor?.role!=='owner')throw Error('Somente a administração da clínica pode configurar acessos.');
 if(!db.professionals.some(p=>p.id===professionalId))throw Error('Profissional não encontrada.');
 const cpf=accessDigits(values.cpf);
 if(!/^\d{11}$/.test(cpf))throw Error('Informe um CPF fictício com 11 dígitos.');
 if(cpf===db.demoAccess.owner.cpf||db.demoAccess.professionals.some(a=>a.professionalId!==professionalId&&a.cpf===cpf))throw Error('CPF já utilizado em um acesso profissional.');
 if(!['professional','professional_admin'].includes(values.role))throw Error('Perfil profissional inválido.');
 const item={professionalId,cpf,role:values.role,enabled:values.enabled==='yes'||values.enabled===true,
  permissions:normalizeAccessPermissions(values.role==='professional_admin'?values.permissions:{})};
 db.demoAccess.professionals=[...db.demoAccess.professionals.filter(a=>a.professionalId!==professionalId),item];
 return item;
}
export function patientAccessFields(db,{cpf,birthDate},patientId=null){
 cpf=accessDigits(cpf);
 if(!/^\d{11}$/.test(cpf))throw Error('Informe um CPF fictício com 11 dígitos.');
 if(!isCalendarDate(birthDate)||birthDate>todayISO())throw Error('Informe uma data de nascimento válida.');
 if(db.patients.some(p=>p.id!==patientId&&p.cpf===cpf))throw Error('CPF já cadastrado para outra paciente.');
 return {cpf,birthDate};
}
const pageModules={products:'stock',finance:'finance',reports:'reports',communications:'communications',operations:'operations'};
const clinicalPagesAllowed=new Set(['dashboard','agenda','patients','patient-detail','attendance','encounter','catalog','gallery','documents','portal']);
export function accessLevel(actor,module){
 if(actor?.role==='owner')return 'full';
 if(actor?.role==='professional_admin')return actor.permissions?.[module]||'none';
 return 'none';
}
export function canAccessModule(actor,module,required='view'){
 return (levelRank[accessLevel(actor,module)]||0)>=(levelRank[required]||1);
}
export function canAccessPage(actor,page){
 if(!actor||actor.role==='patient')return actor?.role==='patient'&&page==='portal';
 if(clinicalPagesAllowed.has(page))return true;
 if(page==='admin')return actor.role==='owner'||canAccessModule(actor,'team')||canAccessModule(actor,'settings');
 return Object.hasOwn(pageModules,page)&&canAccessModule(actor,pageModules[page]);
}
export function canAccessAdminTab(actor,tab,level='view'){
 if(tab==='access')return actor?.role==='owner';
 if(tab==='settings')return canAccessModule(actor,'settings',level);
 return ['team','schedule','rooms'].includes(tab)&&canAccessModule(actor,'team',level);
}
export function ownAgendaProfessional(actor){return actor?.professionalId&&!canAccessModule(actor,'agenda')?actor.professionalId:null;}
export function canEditAgendaProfessional(actor,professionalId){
 return actor?.role==='owner'||Boolean(professionalId&&actor?.professionalId===professionalId)||canAccessModule(actor,'agenda','edit');
}
export function firstAdminTab(actor){return ['team','schedule','rooms','access','settings'].find(k=>canAccessAdminTab(actor,k))||'team';}
