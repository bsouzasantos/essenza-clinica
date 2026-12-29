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
    anamnesisRecords:Array.isArray(data?.anamnesisRecords)?data.anamnesisRecords:[]};
}
export function getAnamnesisRecord(db,patientId){
  return (db.anamnesisRecords||[]).find(r=>r.patientId===patientId)||null;
}
export function getAnamnesisStatus(db,patientId){
  const record=getAnamnesisRecord(db,patientId);
  const questions=db.anamnesisTemplate||[];
  const required=questions.filter(q=>q.required);
  const missing=required.filter(q=>!str(record?.answers?.[q.id]));
  const reviewed=!!record?.reviewedAt&&record.reviewedVersion===record.version&&missing.length===0;
  return {answered:required.length-missing.length,total:required.length,missing:missing.map(q=>q.label),
    reviewed,updatedAt:record?.updatedAt||null,reviewedAt:reviewed?record.reviewedAt:null};
}
export function makeAnamnesisQuestion(db,form){
  const label=str(form?.label), section=str(form?.section)||'Perguntas adicionais', type=str(form?.type);
  if(label.length<5||label.length>150)throw new Error('Informe uma pergunta com 5 a 150 caracteres.');
  if(!['yesno','textarea'].includes(type))throw new Error('Escolha o tipo de resposta.');
  if((db.anamnesisTemplate||[]).some(q=>q.label.toLocaleLowerCase('pt-BR')===label.toLocaleLowerCase('pt-BR')))
    throw new Error('Ja existe uma pergunta com este texto.');
  return {id:'custom-'+makeId(),section:section.slice(0,55),label,type,required:form?.required===true||form?.required==='yes'};
}
export function saveAnamnesis(db,patientId,rawAnswers){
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
  if(existing&&!changed)return existing;
  const now=new Date().toISOString();
  const next={id:existing?.id||'ANAM-'+makeId(),patientId,
    answers,createdAt:existing?.createdAt||now,updatedAt:now,version:(existing?.version||0)+1,
    reviewedAt:null,reviewedVersion:null};
  if(existing)db.anamnesisRecords[db.anamnesisRecords.indexOf(existing)]=next;
  else db.anamnesisRecords.push(next);
  return next;
}
export function reviewAnamnesis(db,patientId){
  const item=getAnamnesisRecord(db,patientId);
  if(!item)throw new Error('Salve as respostas antes de revisar.');
  const status=getAnamnesisStatus(db,patientId);
  if(status.missing.length)throw new Error('Complete as perguntas obrigatorias antes da revisao.');
  item.reviewedVersion=item.version;
  item.reviewedAt=new Date().toISOString();
  return item;
}
