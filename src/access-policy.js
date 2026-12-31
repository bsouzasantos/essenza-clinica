// Guardas da interface demonstrativa. A V20 deverá reaplicar as regras no servidor.
import {canAccessPage,canAccessModule,canAccessAdminTab,canEditAgendaProfessional,ownAgendaProfessional} from './access-demo.js';
import {isPatientEnvironment,patientActionAllowed,patientFormAllowed} from './patient-environment.js';
const readStock=new Set(['stock-tab','stock-clear-focus','return-stock-session']);
const readFinance=new Set(['fin-tab','fin-all-plans','fin-back-plan','fin-go-plans']);
const readOps=new Set(['ops-filter','ops-clear-filters','ops-open','ops-audit','ops-open-agenda','ops-open-anamnesis','ops-open-docs','ops-open-portal','ops-open-communication','ops-open-stock']);
const readComm=new Set(['comm-tab','comm-filter','comm-copy','comm-open-agenda']);
const clinicPaymentContext=ui=>['encounter','patient-detail'].includes(ui.page);
const clinicStockContext=ui=>Boolean(ui.stockSessionId)&&(['encounter','products'].includes(ui.page));
export function interfaceActionAllowed(db,ui,d){
 const a=ui.access,action=d.action;
 if(!a)return ['login-profile'].includes(action);
 if(action==='logout')return true;
 if(!patientActionAllowed(ui,action))return false;
 if(a.role==='patient')return isPatientEnvironment(ui)&&action!=='portal-team';
 if(a.role==='owner')return true;
 if(action==='start-appointment'){const ap=db.appointments.find(x=>x.id===d.id);return ap?.professionalId===a.professionalId;}
 if(action==='reset-demo'||action==='ops-seed'||action==='access-edit-professional')return false;
 if(action==='navigate')return canAccessPage(a,d.page);
 if(action==='portal-ops')return canAccessModule(a,'operations');
 if(action==='admin-tab')return canAccessAdminTab(a,d.tab);
 if(action.startsWith('admin-')){
  if(action==='admin-open-agenda')return true;
  if(action==='admin-edit-settings')return canAccessModule(a,'settings','edit');
  if(action==='admin-new-staff')return false;
  return canAccessModule(a,'team','edit');
 }
 if(action.startsWith('report-'))return canAccessModule(a,'reports');
 if(action.startsWith('comm-'))return canAccessModule(a,'communications',readComm.has(action)?'view':action==='comm-dismiss'?'full':'edit');
 if(action.startsWith('ops-')){
  // Atalhos clínicos também existem na ficha/portal sem acesso à central geral.
  if(['ops-open-anamnesis','ops-open-docs'].includes(action)&&ui.page!=='operations')return true;
  if(action==='ops-open-stock'&&!canAccessModule(a,'stock'))return false;
  if(action==='ops-open-communication'&&!canAccessModule(a,'communications'))return false;
  if(action==='ops-fulfill'){
   const req=db.portalRequests.find(x=>x.id===d.id);
   return canAccessModule(a,'operations','edit')&&Boolean(req)&&(req.kind==='product'?canAccessModule(a,'stock','edit'):Boolean(a.professionalId)||canAccessModule(a,'agenda','edit'));
  }
  if(action==='ops-open-pay')return canAccessModule(a,'finance','edit')&&canAccessModule(a,'operations');
  const level=readOps.has(action)?'view':action==='ops-decline'?'full':'edit';
  return canAccessModule(a,'operations',level);
 }
 if(action.startsWith('stock-')){
  if(['stock-consume','stock-consume-product'].includes(action)&&clinicStockContext(ui))return true;
  return canAccessModule(a,'stock',readStock.has(action)?'view':'edit');
 }
 if(action.startsWith('fin-')||action==='compl-payment'){
  if(['fin-new-charge','fin-remove-charge','fin-pay-session','compl-payment'].includes(action)&&clinicPaymentContext(ui))return true;
  if(action==='fin-stock-purchase')return canAccessModule(a,'stock','edit')&&canAccessModule(a,'finance','edit');
  return canAccessModule(a,'finance',readFinance.has(action)?'view':['fin-remove-charge','fin-renegotiate'].includes(action)?'full':'edit');
 }
 if(['agenda-cancel','agenda-confirm'].includes(action)){
  const ap=db.appointments.find(x=>x.id===d.id);
  return canEditAgendaProfessional(a,ap?.professionalId)&&(action!=='agenda-cancel'||ap?.professionalId===a.professionalId||canAccessModule(a,'agenda','full'));
 }
 if(action==='agenda-book-slot')return canEditAgendaProfessional(a,d.professional);
 return true;
}
export function interfaceFormAllowed(db,ui,id,values={}){
 const a=ui.access;
 if(!a)return id==='login-form';
 if(id==='login-form'||!patientFormAllowed(ui,id))return false;
 if(a.role==='patient')return isPatientEnvironment(ui);
 if(a.role==='owner')return true;
 if(id==='professional-access-form'||id==='admin-staff-form')return false;
 if(id==='admin-settings-form')return canAccessModule(a,'settings','edit');
 if(id.startsWith('admin-'))return canAccessModule(a,'team',values.active==='no'?'full':'edit');
 if(id==='new-appointment-form'||id==='agenda-block-form')return canEditAgendaProfessional(a,values.professionalId);
 if(id==='comm-template-form')return canAccessModule(a,'communications','edit');
 if(id==='ops-appointment-form')return canAccessModule(a,'operations','edit')&&canEditAgendaProfessional(a,values.professionalId);
 if(id==='ops-product-form')return canAccessModule(a,'operations','edit')&&canAccessModule(a,'stock','edit');
 if(id.startsWith('stock-')){
  if(id==='stock-consume-form'&&clinicStockContext(ui)&&values.sessionId===ui.stockSessionId)return true;
  if(id==='stock-receive-form'&&values.purchaseOnCredit==='yes')return canAccessModule(a,'stock','edit')&&canAccessModule(a,'finance','edit');
  return canAccessModule(a,'stock','edit');
 }
 if(id.startsWith('fin-')){
  if(id==='fin-charge-form'&&ui.page==='encounter'&&values.sessionId===ui.currentSessionId)return true;
  if(id==='fin-payment-form'&&clinicPaymentContext(ui)&&values.kind==='session'&&values.referenceId===ui.finRefId&&ui.finRefKind==='session')return true;
  return canAccessModule(a,'finance',values.planId?'full':'edit');
 }
 return true;
}
export function interfaceChangeAllowed(ui,id){
 if(!ui.access)return id==='demo-login-select';
 if(ui.access.role==='patient')return false;
 if(isPatientEnvironment(ui))return id==='portal-patient-selector';
 if(id==='agenda-pro-filter'&&ownAgendaProfessional(ui.access))return false;
 return true;
}
