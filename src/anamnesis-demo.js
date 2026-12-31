// Essenza: anamnese apenas para validacao da experiencia com dados ficticios.
// Este modulo nao substitui prontuario, assinatura ou avaliacao profissional.
export const DEMO_ANAMNESIS_QUESTIONS=Object.freeze([
  {id:'chiefConcern',section:'Motivo do atendimento',label:'Principal queixa ou objetivo',type:'textarea',required:true},
  {id:'expectations',section:'Motivo do atendimento',label:'Expectativa para o tratamento',type:'textarea',required:false},
  {id:'allergies',section:'Historico informado',label:'Relata alergias ou sensibilidades?',type:'yesno',required:true},
  {id:'allergyNotes',section:'Historico informado',label:'Quais alergias ou sensibilidades foram relatadas?',type:'textarea',required:false},
  {id:'medication',section:'Historico informado',label:'Relata uso atual de medicamentos?',type:'yesno',required:true},
  {id:'medicationNotes',section:'Historico informado',label:'Observacoes sobre medicamentos',type:'textarea',required:false},
  {id:'recentProcedure',section:'Historico informado',label:'Relata procedimento estetico recente?',type:'yesno',required:true},
  {id:'routine',section:'Rotina e cuidados',label:'Rotina de cuidados relatada',type:'textarea',required:false},
  {id:'sun',section:'Rotina e cuidados',label:'Relata exposicao solar frequente?',type:'yesno',required:false}
]);
const str=(v)=>String(v??'').trim();
const makeId=()=>globalThis.crypto?.randomUUID?.()||'demo-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
export function ensureDemoAnamnesis(data){
  return {...data,
    anamnesisTemplate:Array.isArray(data?.anamnesisTemplate)?data.anamnesisTemplate:DEMO_ANAMNESIS_QUESTIONS.map(x=>({...x})),
    anamnesisRecords:Array.isArray(data?.anamnesisRecords)?data.anamnesisRecords:[],
    anamnesisRequests:Array.isArray(data?.anamnesisRequests)?data.anamnesisRequests:[]};
}
export function getAnamnesisRecord(db,patientId){
  return (db.anamnesisRecords||[]).find(r=>r.patientId===patientId)||null;
}
export function getAnamnesisStatus(db,patientId){
  const record=getAnamnesisRecord(db,patientId);
  const questions=db.anamnesisTemplate||[];
  const required=questions.filter(q=>q.required);
  const missing=required.filter(q=>!str(record?.answers?.[q.id]));
  const awaitingResolution=(db.anamnesisRequests||[]).some(r=>r.patientId===patientId&&r.status==='received'&&!r.resolvedAt);
  const reviewed=!awaitingResolution&&!!record?.reviewedAt&&record.reviewedVersion===record.version&&missing.length===0&&(!record.reviewedQuestions||JSON.stringify(record.reviewedQuestions)===JSON.stringify(questions));
  return {answered:required.length-missing.length,total:required.length,missing:missing.map(q=>q.label),
    reviewed,awaitingResolution,updatedAt:record?.updatedAt||null,reviewedAt:reviewed?record.reviewedAt:null};
}
export function makeAnamnesisQuestion(db,form){
  const label=str(form?.label), section=str(form?.section)||'Perguntas adicionais', type=str(form?.type);
  if(label.length<5||label.length>150)throw new Error('Informe uma pergunta com 5 a 150 caracteres.');
  if(!['yesno','textarea'].includes(type))throw new Error('Escolha o tipo de resposta.');
  if((db.anamnesisTemplate||[]).some(q=>q.label.toLocaleLowerCase('pt-BR')===label.toLocaleLowerCase('pt-BR')))
    throw new Error('Ja existe uma pergunta com este texto.');
  return {id:'custom-'+makeId(),section:section.slice(0,55),label,type,required:form?.required===true||form?.required==='yes'};
}
export function saveAnamnesis(db,patientId,rawAnswers,{source='professional',requestId=null,forceVersion=false}={}){
  if(!(db.patients||[]).some(p=>p.id===patientId))throw new Error('Paciente nao encontrada.');
  if(!rawAnswers||typeof rawAnswers!=='object'||Array.isArray(rawAnswers))
    throw new Error('Respostas invalidas.');
  const existing=getAnamnesisRecord(db,patientId),answers={...(existing?.answers||{})};
  const questions=db.anamnesisTemplate||[];
  for(const q of questions){
    if(!Object.hasOwn(rawAnswers,q.id))continue;
    const value=str(rawAnswers[q.id]);
    if(value.length>1500)throw new Error('Resposta extensa demais: '+q.label);
    if(q.type==='yesno'&&!['','yes','no'].includes(value))throw new Error('Resposta invalida: '+q.label);
    answers[q.id]=value;
  }
  const changed=questions.some(q=>str(existing?.answers?.[q.id])!==str(answers[q.id]));
  if(existing&&!changed&&!forceVersion)return existing;
  const now=new Date().toISOString();
  const next={id:existing?.id||'ANAM-'+makeId(),patientId,
    answers,createdAt:existing?.createdAt||now,updatedAt:now,version:(existing?.version||0)+1,
    reviewedAt:null,reviewedVersion:null,source,requestId:requestId||existing?.requestId||null,
    history:[...(existing?.history||[]),...(existing?[{version:existing.version,answers:{...existing.answers},updatedAt:existing.updatedAt,reviewedAt:existing.reviewedAt,reviewedVersion:existing.reviewedVersion,reviewedQuestions:existing.reviewedQuestions||null,source:existing.source||'professional',requestId:existing.requestId||null}]:[])]};
  if(existing)db.anamnesisRecords[db.anamnesisRecords.indexOf(existing)]=next;
  else db.anamnesisRecords.push(next);
  return next;
}
export function reviewAnamnesis(db,patientId){
  let item=getAnamnesisRecord(db,patientId);
  if(!item)throw new Error('Salve as respostas antes de revisar.');
  const status=getAnamnesisStatus(db,patientId);
  if(status.awaitingResolution)throw new Error('Confira o formulário recebido e escolha como incorporá-lo antes de revisar.');
  if(status.missing.length)throw new Error('Complete as perguntas obrigatorias antes da revisao.');
  if(item.reviewedQuestions&&JSON.stringify(item.reviewedQuestions)!==JSON.stringify(db.anamnesisTemplate||[]))item=saveAnamnesis(db,patientId,item.answers,{source:item.source||'professional',requestId:item.requestId,forceVersion:true});
  item.reviewedQuestions=JSON.parse(JSON.stringify(db.anamnesisTemplate||[]));
  item.reviewedVersion=item.version;
  item.reviewedAt=new Date().toISOString();
  return item;
}

// V18.6 — convite individual local. A paciente só recebe perguntas liberadas e
// suas próprias respostas; nunca recebe a ficha clínica ou complementos profissionais.
const anamOpen=r=>['sent','draft'].includes(r.status);
const anamPending=r=>anamOpen(r)||r.status==='received'&&!r.resolvedAt;
const anamClone=x=>JSON.parse(JSON.stringify(x));
export function latestAnamnesisRequest(db,patientId){
 return (db.anamnesisRequests||[]).filter(r=>r.patientId===patientId).at(-1)||null;
}
export function sendAnamnesisRequest(db,patientId){
 if(!(db.patients||[]).some(p=>p.id===patientId))throw new Error('Paciente não encontrada.');
 if((db.anamnesisRequests||[]).some(r=>r.patientId===patientId&&anamPending(r)))throw new Error('Já existe um formulário em aberto para esta paciente.');
 const record=getAnamnesisRecord(db,patientId);
 const r={id:'ANAM-REQ-'+makeId(),patientId,status:'sent',questions:anamClone(db.anamnesisTemplate||[]),
  baseVersion:record?.version||0,sentAt:new Date().toISOString(),draftAnswers:{},submittedAnswers:null,submittedAt:null,resolvedAt:null,resolution:null};
 (db.anamnesisRequests??=[]).push(r);return r;
}
function anamRequest(db,patientId,id){
 const r=(db.anamnesisRequests||[]).find(x=>x.patientId===patientId&&x.id===id);
 if(!r)throw new Error('Formulário não localizado para esta paciente.');return r;
}
export function cancelAnamnesisRequest(db,patientId,id){
 const r=anamRequest(db,patientId,id);
 if(!anamOpen(r))throw new Error('Somente um formulário ainda não enviado pela paciente pode ser retirado.');
 r.status='cancelled';r.cancelledAt=new Date().toISOString();return r;
}
function validatedAnamAnswers(r,raw,{complete=false}={}){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Respostas inválidas.');
 const answers=Object.fromEntries(r.questions.map(q=>[q.id,r.draftAnswers?.[q.id]||'']));
 for(const q of r.questions){
  if(!Object.hasOwn(raw,q.id))continue;
  const value=str(raw[q.id]);if(value.length>1500||q.type==='yesno'&&!['','yes','no'].includes(value))throw new Error('Resposta inválida: '+q.label);
  answers[q.id]=value;
 }
 if(complete){
  const missing=r.questions.filter(q=>q.required&&!str(answers[q.id]));
  if(missing.length)throw new Error('Preencha as perguntas obrigatórias: '+missing.map(q=>q.label).join(', '));
 }
 return answers;
}
export function savePortalAnamnesisDraft(db,patientId,id,raw){
 const r=anamRequest(db,patientId,id);if(!anamOpen(r))throw new Error('Este formulário já foi encerrado.');
 r.draftAnswers=validatedAnamAnswers(r,raw);r.status='draft';r.draftAt=new Date().toISOString();return r;
}
export function submitPortalAnamnesis(db,patientId,id,raw){
 const r=anamRequest(db,patientId,id);if(!anamOpen(r))throw new Error('Este formulário já foi encerrado.');
 const answers=validatedAnamAnswers(r,raw,{complete:true});
 // Se a ficha clínica não mudou desde o convite, incorporar automaticamente, ainda sem revisão.
 // Se mudou, conservar as duas fontes até a decisão explícita da profissional.
 const unchanged=(getAnamnesisRecord(db,patientId)?.version||0)===r.baseVersion;
 if(unchanged){
  const record=saveAnamnesis(db,patientId,answers,{source:'patient',requestId:id,forceVersion:true});
  r.appliedVersion=record.version;r.resolvedAt=new Date().toISOString();r.resolution='applied';
 }
 r.submittedAnswers=anamClone(answers);r.draftAnswers={};r.submittedAt=new Date().toISOString();r.status='received';return r;
}
export function resolveAnamnesisReceipt(db,patientId,id,decision){
 const r=anamRequest(db,patientId,id);
 if(r.status!=='received'||r.resolvedAt||!['apply','keep'].includes(decision))throw new Error('Recebimento não está aguardando decisão.');
 const current=getAnamnesisRecord(db,patientId);
 if(decision==='keep'&&!current)throw new Error('Não há ficha profissional para manter.');
 const record=saveAnamnesis(db,patientId,decision==='apply'?r.submittedAnswers:current.answers,
  {source:decision==='apply'?'patient':'professional',requestId:id,forceVersion:true});
 r.appliedVersion=record.version;r.resolution=decision==='apply'?'applied':'kept';r.resolvedAt=new Date().toISOString();return r;
}
export function portalAnamnesisProjection(db,patientId){
 const r=latestAnamnesisRequest(db,patientId);
 if(!r||r.status==='cancelled')return null;
 return anamOpen(r)?{id:r.id,status:r.status,questions:anamClone(r.questions),answers:anamClone(r.draftAnswers),sentAt:r.sentAt}:
  {id:r.id,status:'received',submittedAt:r.submittedAt};
}
export function anamnesisDocumentForVersion(db,patientId,recordId,version){
 return (db.generatedDocuments||[]).find(d=>d.patientId===patientId&&d.anamnesisRecordId===recordId&&d.anamnesisVersion===version)||null;
}
export function anamnesisWorkflowStatus(db,patientId){
 const record=getAnamnesisRecord(db,patientId),clinical=getAnamnesisStatus(db,patientId),request=latestAnamnesisRequest(db,patientId);
 const doc=record?anamnesisDocumentForVersion(db,patientId,record.id,record.version):null;
 const state=request&&anamOpen(request)?request.status:clinical.awaitingResolution?'received':
  clinical.reviewed?(doc?.status==='archived'?'archived':doc?'signature':'reviewed'):
  record?(request?.status==='received'?'received':'professional_draft'):'not_sent';
 const label={sent:'Enviada',draft:'Em preenchimento',received:'Recebida · revisão pendente',reviewed:'Conferida · gerar documento',signature:doc?.status==='awaiting_review'?'Digitalização aguardando conferência':'Aguardando assinatura',archived:'Arquivada',professional_draft:'Rascunho profissional',not_sent:'Não enviada'}[state];
 return {request,record,clinical,doc,state,label};
}
// Pendência documental por versão, independente do atendimento. Um documento
// arquivado de outra versão não regulariza a ficha atual.
export function pendingAnamnesisSignatures(db,patientId=null){
 const items=[],seen=new Set();
 for(const r of db.anamnesisRecords||[]){
  if(patientId&&r.patientId!==patientId||!getAnamnesisStatus(db,r.patientId).reviewed)continue;
  const doc=anamnesisDocumentForVersion(db,r.patientId,r.id,r.version);
  if(doc?.status==='archived')continue;
  const key=r.id+':'+r.version;seen.add(key);
  items.push({id:key,patientId:r.patientId,version:r.version,documentId:doc?.id||null,status:doc?.status==='awaiting_review'?'Digitalização aguardando conferência':doc?'Aguardando assinatura':'Conferida · gerar documento'});
 }
 for(const doc of db.generatedDocuments||[]){
  if(!doc.anamnesisRecordId||doc.status==='archived'||patientId&&doc.patientId!==patientId)continue;
  const key=doc.anamnesisRecordId+':'+doc.anamnesisVersion;if(seen.has(key))continue;
  seen.add(key);items.push({id:key,patientId:doc.patientId,version:doc.anamnesisVersion,documentId:doc.id,status:doc.status==='awaiting_review'?'Digitalização aguardando conferência':'Aguardando assinatura'});
 }
 return items;
}
