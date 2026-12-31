// O armazenamento demonstrativo tem uma única entrada; mantém a chave e versão anteriores.
import {seedDemo,migrateSession} from './domain.js';
import {ensureDemoCare} from './demo-care.js';
import {ensureDemoAnamnesis} from './anamnesis-demo.js';
import {ensureDemoPhotos} from './demo-photos.js';
import {ensureDemoDocuments} from './demo-documents.js';
import {ensureAgendaPro} from './agenda-pro.js';
import {ensureDemoStock} from './stock-demo.js';
import {ensureDemoPortal} from './portal-demo.js';
import {ensureDemoAdministration} from './admin-demo.js';
import {ensureDemoFinance} from './finance-demo.js';
import {ensureDemoCommunications} from './communications-demo.js';
import {ensureClinicalReview} from './clinical-review.js';
import {ensureIntegratedAttendance} from './workflow-integration.js';
import {ensureDemoAccess} from './access-demo.js';
export const STORAGE_KEY='essenza-demo-prototipo-v1';
const demoInitializers=[ensureDemoCare,ensureDemoAnamnesis,ensureDemoPhotos,ensureDemoDocuments,
 ensureAgendaPro,ensureDemoStock,ensureDemoPortal,ensureDemoAdministration,ensureDemoFinance,
 ensureDemoCommunications,ensureClinicalReview,ensureIntegratedAttendance,ensureDemoAccess];
export function initializeDemoData(data=seedDemo()){
 return demoInitializers.reduce((state,initialize)=>initialize(state),data);
}
export function loadDemoData(storage){
 let data;
 try{
  const saved=JSON.parse(storage.getItem(STORAGE_KEY));
  if(saved?.version===1&&Array.isArray(saved.patients)&&Array.isArray(saved.sessions)){
   saved.sessions=saved.sessions.map(migrateSession);data=saved;
  }
 }catch{}
 return initializeDemoData(data);
}
export function saveDemoData(storage,data){storage.setItem(STORAGE_KEY,JSON.stringify(data));}
