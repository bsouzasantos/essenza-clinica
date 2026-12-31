// Essenza V16 — conferência clínica consolidada, EXCLUSIVAMENTE fictícia e local.
// Não equivale a assinatura, prontuário legal ou auditoria verificável.
import {STAGES,stageRequirements} from './domain.js';
import {getAnamnesisStatus,getAnamnesisRecord} from './anamnesis-demo.js';
import {pendingMandatoryDocuments} from './demo-documents.js';
import {sessionBilling,missingProcedureCharges} from './finance-demo.js';
const CHECKS=Object.freeze([
 ['checkin','Chegada identificada'],['anamnesis','Anamnese revisada'],
 ['assessment','Avaliação registrada'],['documents','Termos físicos arquivados'],
 ['procedure','Procedimento e intercorrências'],['billing','Valores cobrados informados'],
 ['closing','Resultado e orientações finais']
]);
const reviewText=value=>String(value??'').trim();
const sortRecords=arr=>(arr||[]).slice().sort((a,b)=>String(a.id).localeCompare(String(b.id)));
export function ensureClinicalReview(db){
 return {...db,sessions:(db.sessions||[]).map(s=>({
  ...s,
  clinicalReview:s.clinicalReview&&typeof s.clinicalReview==='object'?s.clinicalReview:null,
  events:Array.isArray(s.events)?s.events:[]
 }))};
}
function relevantEvidence(db,s){
 const charges=sortRecords((db.procedureCharges||[]).filter(x=>x.sessionId===s.id));
 const consumption=sortRecords((db.internalConsumptions||[]).filter(x=>x.sessionId===s.id));
 const photos=sortRecords((db.photoPairs||[]).filter(x=>x.sessionId===s.id&&x.patientId===s.patientId));
 const anam=(db.anamnesisRecords||[]).find(x=>x.patientId===s.patientId);
 return {charges:charges.map(x=>({id:x.id,procedureId:x.procedureId,unitPriceCents:x.unitPriceCents,quantity:x.quantity,notes:x.notes})),
  consumption:consumption.map(x=>({id:x.id,productId:x.productId,quantity:x.quantity,totalCostCents:x.totalCostCents})),
  photos:photos.map(x=>({id:x.id,procedureId:x.procedureId,dateBefore:x.dateBefore,dateAfter:x.dateAfter})),
  anamnesis:anam?{id:anam.id,version:anam.version,reviewedVersion:anam.reviewedVersion,reviewedAt:anam.reviewedAt}:null};
}
export function clinicalReviewFingerprint(db,s){
 if(!s)throw new Error('Atendimento não encontrado.');
 const evidence=s.status==='completed'&&s.clinicalReview?.snapshot?.evidence?
  s.clinicalReview.snapshot.evidence:relevantEvidence(db,s);
 const payload=JSON.stringify({id:s.id,patientId:s.patientId,service:s.service,
  data:s.data||{},evidence});
 // Impressão digital LOCAL usada apenas para detectar alterações acidentais no protótipo.
 let value=2166136261;
 for(let i=0;i<payload.length;i++){value^=payload.charCodeAt(i);value=Math.imul(value,16777619);}
 return 'demo-v16-'+(value>>>0).toString(16).padStart(8,'0');
}
export function clinicalReviewReport(db,sessionId){
 const s=(db.sessions||[]).find(x=>x.id===sessionId);
 if(!s)throw new Error('Atendimento não encontrado.');
 const patient=db.patients.find(x=>x.id===s.patientId);
 const review=s.clinicalReview||null;
 const historical=s.status==='completed';
 const snapshot=historical?review?.snapshot:null;
 const legacyReview=historical&&!!review?.checkedAt&&!snapshot;
 const anam=snapshot?.anamnesis?.status||getAnamnesisStatus(db,s.patientId);
 const docsPending=pendingMandatoryDocuments(db,s.id),billing=sessionBilling(db,s.id);
 const docCount=(db.generatedDocuments||[]).filter(d=>d.sessionId===s.id&&d.status==='archived').length;
 const consumption=(db.internalConsumptions||[]).filter(x=>x.sessionId===s.id);
 const photos=(db.photoPairs||[]).filter(x=>x.sessionId===s.id&&x.patientId===s.patientId);
 const stage={0:stageRequirements(s,0),1:stageRequirements(s,1),2:stageRequirements(s,2),3:stageRequirements(s,3)};
 const pending={
  checkin:stage[0],anamnesis:legacyReview?['Versão histórica da anamnese não foi preservada.']:anam.reviewed?[]:['Anamnese pendente de conferência profissional.'],
  assessment:stage[1],documents:docsPending.map(x=>'Termo obrigatório: '+x),
  procedure:stage[2],billing:missingProcedureCharges(db,s),closing:stage[3]
 };
 const checks=CHECKS.map(([id,label])=>({id,label,
  ok:pending[id].length===0,missing:pending[id],optional:id==='documents'}));
 // Termos físicos assinados podem ser anexados depois da finalização clínica.
 const blockers=historical?[]:checks.filter(x=>!x.optional&&!x.ok).flatMap(x=>x.missing);
 const administrativePending=checks.filter(x=>x.optional&&!x.ok).flatMap(x=>x.missing);
 if(billing.open>0)administrativePending.push('Pagamento pendente: saldo a receber.');
 const fingerprint=clinicalReviewFingerprint(db,s);
 const validReview=!!review?.checkedAt&&review.fingerprint===fingerprint&&!legacyReview;
 const cost=consumption.reduce((a,x)=>a+Number(x.totalCostCents||0),0);
 return {
  session:s,patient,checks,blockers,administrativePending,ready:!blockers.length,validReview,
  staleReview:!!review?.checkedAt&&!validReview&&!legacyReview,legacyReview,anamnesisSnapshot:snapshot?.anamnesis||null,reviewedAt:review?.checkedAt||null,
  docsArchived:docCount,photos:photos.length,consumptions:consumption.length,
  totalCostCents:cost,chargeCount:billing.charges.length,
  billedCents:billing.charged,paidCents:billing.paid,openCents:billing.open,
  timeline:(s.events||[]).slice().reverse(),
  fingerprint
 };
}
export function confirmClinicalReview(db,sessionId){
 const r=clinicalReviewReport(db,sessionId),s=r.session;
 if(s.status!=='in_progress'||s.step!==3)throw new Error('A conferência final só pode ser feita na última etapa do atendimento em andamento.');
 if(r.blockers.length)throw new Error('Pendência para conferir: '+r.blockers[0]);
 const now=new Date().toISOString();
 // Copiar a versão e as respostas conferidas, sem depender de alterações futuras da ficha.
 const {history:anamHistory,...currentAnamnesis}=getAnamnesisRecord(db,s.patientId);
 const snapshot=JSON.parse(JSON.stringify({
  evidence:relevantEvidence(db,s),
  anamnesis:{record:currentAnamnesis,questions:db.anamnesisTemplate||[],
   status:getAnamnesisStatus(db,s.patientId)}
 }));
 s.clinicalReview={checkedAt:now,fingerprint:r.fingerprint,kind:'manual-demo',snapshot};
 s.events.push({type:'clinical_review',details:'Conferência final confirmada na demonstração',at:now});
 return s.clinicalReview;
}
export function assertClinicalFinalization(db,sessionId){
 const r=clinicalReviewReport(db,sessionId);
 if(r.blockers.length)throw new Error('Conferência incompleta: '+r.blockers[0]);
 if(!r.validReview)throw new Error(r.staleReview?
  'Registros alterados após a conferência. Confirme novamente antes de finalizar.':
  'Confirme a conferência clínica final antes de finalizar.');
 return r;
}
export function clinicalPatientSummary(db,patientId){
 if(!(db.patients||[]).some(x=>x.id===patientId))throw new Error('Paciente não encontrada.');
 return (db.sessions||[]).filter(x=>x.patientId===patientId)
  .sort((a,b)=>String(b.startedAt||b.date).localeCompare(String(a.startedAt||a.date)))
  .map(x=>clinicalReviewReport(db,x.id));
}
export function summarizeClinicalEvents(db,sessionId){
 const r=clinicalReviewReport(db,sessionId);
 return r.timeline.map(e=>({label:({
   started:'Atendimento iniciado',stage:'Etapa registrada',
   paused:'Atendimento pausado',resumed:'Atendimento retomado',
   clinical_review:'Conferência final registrada',completed:'Atendimento concluído'
  })[e.type]||'Registro de etapa',at:e.at,details:reviewText(e.details)}));
}
