// Limites de navegação do protótipo, NÃO autenticação ou autorização real.
const patientActions=new Set(['portal-team','portal-tab','portal-shop','portal-appointment','portal-product-request','close-modal']);
const patientForms=new Set(['portal-anamnesis-form','portal-product-form','portal-appointment-form']);
const patientModals=new Set(['portal-product','portal-appointment']);
const patientTabsAllowed=new Set(['home','care','anamnesis','shop','requests']);
export function isPatientEnvironment(ui){return ui.page==='portal'&&ui.portalMode==='patient';}
export function patientActionAllowed(ui,action){return !isPatientEnvironment(ui)||patientActions.has(action);}
export function patientFormAllowed(ui,id){return isPatientEnvironment(ui)===patientForms.has(id);}
export function patientModalAllowed(ui){return !isPatientEnvironment(ui)||patientModals.has(ui.modal);}
export function patientTabAllowed(tab){return patientTabsAllowed.has(tab);}
export function patientRequestData(ui,values){
 if(!isPatientEnvironment(ui)||!ui.portalPatientId||values.patientId!==ui.portalPatientId)
  throw Error('A solicitação deve pertencer à paciente selecionada.');
 return {...values,patientId:ui.portalPatientId};
}
