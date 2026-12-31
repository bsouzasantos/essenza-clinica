import {portalAnamnesisProjection} from './anamnesis-demo.js';
// Essenza V11 — Portal de demonstração. NUNCA utilizar com dados reais.
// A "visão da paciente" é uma projeção de campos explicitamente liberados, sem login ou isolamento de backend.
// Uma aplicação real PRECISA de autenticação, permissões no servidor e armazenamento seguro.
import {stockCounts} from './stock-demo.js';
import {isCalendarDate} from './domain.js';
import {progressForPlan} from './demo-care.js';

const getId=p=>p+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9));
const portalText=x=>String(x??'').trim();
const validDate=isCalendarDate;
const statuses=['pending','contacted','resolved','declined'];
export const PORTAL_REQUEST_STATUS=Object.freeze({pending:'Aguardando retorno',contacted:'Em atendimento',resolved:'Concluída',declined:'Não atendida'});
export function ensureDemoPortal(db){
 const patients=Array.isArray(db.patients)?db.patients:[];
 const guidance=Array.isArray(db.portalGuidance)?db.portalGuidance:[
  ...patients.some(x=>x.id==='P-1001')?[{id:'GUIDE-SEED-1',patientId:'P-1001',title:'Boas-vindas ao acompanhamento',
    body:'Este é um exemplo fictício de orientação liberada pela clínica. As recomendações reais são entregues presencialmente pela profissional responsável.',
    publishedAt:'2026-12-22T14:00:00.000Z',origin:'sample'}]:[],
  ...patients.some(x=>x.id==='P-1003')?[{id:'GUIDE-SEED-2',patientId:'P-1003',title:'Acompanhamento demonstrativo',
    body:'Informativo de demonstração: os detalhes do atendimento permanecem na área profissional e não são publicados automaticamente.',
    publishedAt:'2026-12-21T14:00:00.000Z',origin:'sample'}]:[]
 ];
 return {...db,
  portalGuidance:guidance,
  portalSharedPlans:Array.isArray(db.portalSharedPlans)?db.portalSharedPlans:
   (db.treatmentPlans||[]).filter(p=>p.id==='PLAN-DEMO-1').map(p=>({planId:p.id,patientId:p.patientId,sharedAt:'2026-12-22T14:00:00.000Z'})),
  portalRequests:Array.isArray(db.portalRequests)?db.portalRequests:[],
 };
}
function assertPatient(db,patientId){
 const patient=(db.patients||[]).find(p=>p.id===patientId);
 if(!patient)throw new Error('Paciente fictícia não encontrada.');
 return patient;
}
export function portalProjection(db,patientId,{today='2026-12-30'}={}){
 const patient=assertPatient(db,patientId);
 const appointments=(db.appointments||[]).filter(a=>a.patientId===patientId&&
  !['cancelled','no_show','completed'].includes(a.status)&&a.date>=today)
  .sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time))
  .map(a=>({id:a.id,date:a.date,time:a.time,service:a.service,status:a.status}));
 // Planos não compartilhados nunca aparecem, nem seus objetivos/anamnese.
 const shared=(db.portalSharedPlans||[]).filter(x=>x.patientId===patientId);
 const plans=shared.map(entry=>{
  const plan=(db.treatmentPlans||[]).find(p=>p.id===entry.planId&&p.patientId===patientId);
  if(!plan)return null;
  const progress=progressForPlan(plan,db.sessions||[]);
  return {id:plan.id,title:plan.title,totalSessions:plan.totalSessions,
   completed:progress.completed,percent:progress.percent,status:plan.status};
 }).filter(Boolean);
 const guidance=(db.portalGuidance||[]).filter(g=>g.patientId===patientId)
  .sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt))
  .map(g=>({id:g.id,title:g.title,body:g.body,publishedAt:g.publishedAt}));
 const products=(db.products||[]).filter(p=>p.active)
  .map(p=>({id:p.id,name:p.name,category:p.category,description:p.description,unit:p.unit,
   priceCents:p.priceCents,available:stockCounts(db,p.id,'retail',today).available}))
  .filter(p=>p.available>0);
 const requests=(db.portalRequests||[]).filter(r=>r.patientId===patientId)
  .sort((a,b)=>b.createdAt.localeCompare(a.createdAt))
  .map(r=>({id:r.id,kind:r.kind,title:r.title,quantity:r.quantity||null,createdAt:r.createdAt,status:r.status,
   requestedDate:r.requestedDate||null,requestedService:r.requestedService||null}));
 // Não retornar CPF, email, telefone, ficha clínica de anamnese, avaliação, intercorrências, fotos,
 // arquivos clínicos, informações de custo, estoque interno ou documentos assinados.
 return {patient:{id:patient.id,firstName:patient.name.split(/\s+/)[0],name:patient.name},
  appointments,plans,guidance,products,requests,anamnesisForm:portalAnamnesisProjection(db,patientId)};
}
export function publishPortalGuidance(db,{patientId,title,body}){
 assertPatient(db,patientId);
 title=portalText(title);body=portalText(body);
 if(title.length<4||title.length>100)throw new Error('Informe um título de 4 a 100 caracteres.');
 if(body.length<15||body.length>1000)throw new Error('A orientação deve ter entre 15 e 1000 caracteres.');
 const obj={id:getId('GUIDE'),patientId,title,body,publishedAt:new Date().toISOString(),origin:'staff-demo'};
 db.portalGuidance.push(obj);return obj;
}
export function shareDemoPlan(db,{patientId,planId}){
 assertPatient(db,patientId);
 const plan=(db.treatmentPlans||[]).find(p=>p.id===planId&&p.patientId===patientId);
 if(!plan)throw new Error('Plano não encontrado para essa paciente.');
 if((db.portalSharedPlans||[]).some(x=>x.planId===planId&&x.patientId===patientId))
  throw new Error('O plano já foi compartilhado.');
 const obj={planId,patientId,sharedAt:new Date().toISOString()};
 db.portalSharedPlans.push(obj);return obj;
}
export function unshareDemoPlan(db,{patientId,planId}){
 db.portalSharedPlans=db.portalSharedPlans.filter(x=>!(x.patientId===patientId&&x.planId===planId));
}
export function submitPortalProductRequest(db,{patientId,productId,quantity=1},today='2026-12-30'){
 assertPatient(db,patientId);
 const p=(db.products||[]).find(x=>x.id===productId&&x.active);
 if(!p)throw new Error('Produto indisponível.');
 const n=Number(quantity);
 if(!Number.isInteger(n)||n<1||n>10)throw new Error('Solicite de 1 a 10 unidades.');
 if(stockCounts(db,p.id,'retail',today).available<n)throw new Error('Estoque demonstrativo insuficiente para a solicitação.');
 const obj={id:getId('REQ'),patientId,kind:'product',productId:p.id,quantity:n,title:p.name,
  status:'pending',createdAt:new Date().toISOString(),updatedAt:null};
 db.portalRequests.push(obj);return obj;
}
export function submitPortalAppointmentRequest(db,{patientId,service,preferredDate,notes=''},today='2026-12-30'){
 assertPatient(db,patientId);
 service=portalText(service);notes=portalText(notes);preferredDate=portalText(preferredDate);
 if(!(db.procedures||[]).some(p=>p.active&&p.name===service))throw new Error('Selecione um procedimento válido.');
 if(!validDate(preferredDate)||preferredDate<today)throw new Error('Escolha uma data válida a partir de hoje.');
 if(notes.length>250)throw new Error('Observação muito longa.');
 const obj={id:getId('REQ'),patientId,kind:'appointment',title:'Solicitação de agendamento',requestedService:service,
  requestedDate:preferredDate,notes,status:'pending',createdAt:new Date().toISOString(),updatedAt:null};
 db.portalRequests.push(obj);return obj;
}
export function changePortalRequestStatus(db,{requestId,status}){
 if(!statuses.includes(status))throw new Error('Status de solicitação inválido.');
 const item=(db.portalRequests||[]).find(r=>r.id===requestId);
 if(!item)throw new Error('Solicitação não encontrada.');
 if(['resolved','declined'].includes(item.status)&&item.status!==status)throw new Error('A solicitação já foi encerrada.');
 item.status=status;item.updatedAt=new Date().toISOString();return item;
}
export function clinicPortalQueue(db){
 return (db.portalRequests||[]).slice().sort((a,b)=>
  Number(a.status!=='pending')-Number(b.status!=='pending')||b.createdAt.localeCompare(a.createdAt));
}
