// Essenza V8: documentos exclusivamente DEMONSTRATIVOS. Sem assinatura digital ou dados reais.
// Arquivos de scanner/foto usam IndexedDB do próprio navegador via document-files.js.
import {isCalendarDate} from './domain.js';
export const DOC_FIELDS=Object.freeze([
  ['paciente','Paciente'],['procedimento','Procedimento'],['profissional','Profissional'],
  ['data','Data'],['clinica','Clínica'],['numero','Nº do documento']
]);
export const DOCUMENT_TYPES=Object.freeze([
 {id:'consent',name:'Termo de consentimento',kind:'Termo',mandatory:true,
  body:'TERMO DE CONSENTIMENTO PARA {{procedimento}}\n\nEu, {{paciente}}, declaro que recebi explicações presenciais da profissional {{profissional}} referentes ao procedimento {{procedimento}}.\n\nForam apresentados os objetivos, possíveis reações, limitações e orientações de cuidados pertinentes à avaliação individual realizada pela profissional. Foi disponibilizado espaço para esclarecimento de dúvidas.\n\nReconheço que a decisão de realizar o procedimento foi tomada após as explicações pertinentes e que os resultados não são garantidos.\n\nLocal: {{clinica}}\nData: {{data}}\n\nEste texto é exclusivamente fictício e deverá ser revisado por responsável técnico e jurídico antes de qualquer uso real.'},
 {id:'images',name:'Autorização de uso de imagem',kind:'Autorização',mandatory:false,
  body:'AUTORIZAÇÃO DE USO DE IMAGEM — MODELO DE DEMONSTRAÇÃO\n\nPaciente: {{paciente}}\nProcedimento: {{procedimento}}\n\nA pessoa identificada acima poderá decidir, presencialmente, sobre o uso específico de imagens. A coleta, a finalidade, a divulgação e a possibilidade de revogação deverão ser explicitadas em uma versão definitiva adequada.\n\nNesta demonstração não existe autorização real nem divulgação de imagens.\n\nProfissional: {{profissional}} · {{data}}'},
 {id:'aftercare',name:'Orientações após o procedimento',kind:'Orientações',mandatory:false,
  body:'ORIENTAÇÕES PÓS-PROCEDIMENTO — MODELO FICTÍCIO\n\nPaciente: {{paciente}}\nProcedimento: {{procedimento}}\nAtendimento: {{data}}\n\nEste campo é destinado a orientações personalizadas pela profissional responsável. As recomendações corretas dependem do procedimento realizado e da avaliação profissional.\n\nEm caso de dúvidas, contate a clínica.\n\nResponsável: {{profissional}}'}
]);
const clean=v=>String(v??'').trim(),docUuid=()=>globalThis.crypto?.randomUUID?.()||'demo-'+Date.now()+'-'+Math.random().toString(36).slice(2,9);
const dateLabel=v=>{if(!v)return '—';const d=new Date(v+'T12:00:00');return Number.isNaN(d.valueOf())?'—':d.toLocaleDateString('pt-BR');};
export function ensureDemoDocuments(db){
 const next={...db,
  documentTemplates:Array.isArray(db.documentTemplates)?db.documentTemplates:DOCUMENT_TYPES.map(x=>({...x})),
  generatedDocuments:Array.isArray(db.generatedDocuments)?db.generatedDocuments:[]};
 if(!Array.isArray(db.generatedDocuments)&&next.patients?.some(x=>x.id==='P-1001')&&next.procedures?.some(x=>x.id==='PROC-3')){
   const sample=generateDemoDocument(next,{patientId:'P-1001',templateId:'consent',procedureId:'PROC-3',professional:'Dra. Profissional Exemplo',date:'2026-12-29'});
   sample.id='DOC-DEMO-01';next.generatedDocuments.push(sample);
 }
 return next;
}
export function interpolateDocument(body,context={}){
 return String(body??'').replace(/\{\{([a-z]+)\}\}/gi,(all,key)=>{const v=clean(context[key]);return v||'[não informado: '+key+']';});
}
// Paginação determinística e conservadora para impressão A4; cada página recebe um rodapé fixo.
export function paginateDocument(text,maxChars=950){
 if(!Number.isInteger(maxChars)||maxChars<120)throw new Error('Capacidade de página inválida.');
 const plain=String(text??'').replace(/\r/g,'');
 const parts=plain.split(/\n+/).map(x=>x.trim()).filter(Boolean);
 if(!parts.length)return ['Documento sem conteúdo.'];
 const pages=[];let content='';
 function flush(){if(content.trim())pages.push(content.trim());content='';}
 for(const para of parts){
  const words=para.split(/\s+/).filter(Boolean);
  let buffer='';
  for(const word of words){
   if(word.length>maxChars){ // Palavras patológicas são divididas, nunca extrapolam a página.
    if(buffer){if(content&&content.length+buffer.length+2>maxChars)flush();content+=(content?'\n\n':'')+buffer;buffer='';}
    for(let start=0;start<word.length;start+=maxChars){const piece=word.slice(start,start+maxChars);if(content&&content.length+piece.length+2>maxChars)flush();content+=(content?'\n\n':'')+piece;}
    continue;
   }
   if(buffer.length+word.length+(buffer?' '.length:0)<=maxChars)buffer+=(buffer?' ':'')+word;
   else {
    if(content&&content.length+buffer.length+2>maxChars)flush();
    content+=(content?'\n\n':'')+buffer;
    if(content.length+word.length+1>maxChars)flush();
    buffer=word;
   }
  }
  if(buffer){if(content&&content.length+buffer.length+2>maxChars)flush();content+=(content?'\n\n':'')+buffer;}
 }
 flush();return pages.length?pages:['Documento sem conteúdo.'];
}
// Procedimento clínico selecionado + procedimentos adicionais efetivamente cobrados.
export function sessionDocumentProcedures(db,session){
 if(!session)return [];
 const actual=String(session.data?.procedure||session.service||'').trim();
 const catalog=(db.procedures||[]).find(p=>p.name===actual);
 const charges=(db.procedureCharges||[]).filter(c=>c.sessionId===session.id&&c.patientId===session.patientId);
 const primary=catalog||charges.find(c=>c.procedureName===actual);
 const ids=new Map();
 if(primary){const id=catalog?.id||primary.procedureId;ids.set(id,{id,name:actual});}
 for(const c of charges)if(c.procedureId&&!ids.has(c.procedureId))ids.set(c.procedureId,{id:c.procedureId,name:c.procedureName||c.procedureId});
 return [...ids.values()];
}
export function generateDemoDocument(db,{patientId,templateId,procedureId,professional,sessionId=null,clinic='Essenza · Demonstração',date,customText=null}){
 if(!(db.patients||[]).some(x=>x.id===patientId))throw new Error('Paciente fictícia não encontrada.');
 const model=(db.documentTemplates||[]).find(x=>x.id===templateId);
 if(!model)throw new Error('Modelo não encontrado.');
 const proc=(db.procedures||[]).find(x=>x.id===procedureId);
 if(!proc)throw new Error('Procedimento não encontrado.');
 const linked=sessionId?(db.sessions||[]).find(x=>x.id===sessionId&&x.patientId===patientId):null;
 if(sessionId&&!linked)throw new Error('A sessão não pertence à paciente.');
 if(linked&&!sessionDocumentProcedures(db,linked).some(p=>p.id===procedureId))
   throw new Error('O procedimento do documento não corresponde ao atendimento vinculado.');
 const prof=clean(professional);
 if(prof.length<3||prof.length>100)throw new Error('Informe um nome fictício para o profissional.');
 const d=clean(date)||new Date().toISOString().slice(0,10);
 if(!isCalendarDate(d))
   throw new Error('Data inválida.');
 const body=customText===null?model.body:String(customText);
 if(body.length<50||body.length>20000)throw new Error('O conteúdo do termo precisa ter entre 50 e 20.000 caracteres.');
 const id='DOC-'+docUuid();
 const values={paciente:db.patients.find(x=>x.id===patientId).name,procedimento:proc.name,
    profissional:prof,data:dateLabel(d),clinica:clean(clinic),numero:id};
 const rendered=interpolateDocument(body,values);
 const pages=paginateDocument(rendered);
 return {id,patientId,procedureId,sessionId,templateId,templateName:model.name,professional:prof,clinic:values.clinica,
   createdAt:new Date().toISOString(),date:d,status:'generated',modelSnapshot:body,body:rendered,pageCount:pages.length,
   attachments:[],review:{allPages:false,signatures:false,confirmedAt:null}};
}
export function addDemoAttachments(db,documentId,attachments){
 const item=(db.generatedDocuments||[]).find(x=>x.id===documentId);
 if(!item)throw new Error('Documento não encontrado.');
 if(item.status==='archived')throw new Error('Documento arquivado não pode receber novas páginas.');
 if(!Array.isArray(attachments)||!attachments.length)throw new Error('Nenhum arquivo de teste informado.');
 if(item.attachments.length+attachments.length>12)throw new Error('Limite de 12 arquivos por documento.');
 const allowed=new Set(['application/pdf','image/jpeg','image/png','image/webp']);
 for(const a of attachments){
   if(!allowed.has(a.mimeType))throw new Error('Somente PDF, JPG, PNG ou WEBP.');
   if(!a.id||!clean(a.name)||!(a.size>0&&a.size<=6*1024*1024))throw new Error('Arquivo inválido ou acima de 6 MB.');
 }
 item.attachments.push(...attachments.map(x=>({...x})));
 item.status='awaiting_review';item.review={allPages:false,signatures:false,confirmedAt:null};
 return item;
}
export function archiveDemoDocument(db,documentId,{allPages,signatures}){
 const item=(db.generatedDocuments||[]).find(x=>x.id===documentId);
 if(!item)throw new Error('Documento não encontrado.');
 if(item.status!=='awaiting_review'||!item.attachments.length)throw new Error('Anexe o documento físico assinado.');
 if(allPages!==true||signatures!==true)throw new Error('Confirme todas as páginas e as assinaturas.');
 // Múltiplas fotos devem cobrir as páginas do documento; PDF exige conferência manual.
 const pdf=item.attachments.some(x=>x.mimeType==='application/pdf');
 if(!pdf&&item.attachments.length<item.pageCount)
   throw new Error('Faltam fotos: inclua pelo menos uma imagem para cada página ou um PDF completo.');
 item.status='archived';item.review={allPages:true,signatures:true,confirmedAt:new Date().toISOString()};
 return item;
}
export function documentStatus(item){
 return ({generated:'Gerado',awaiting_review:'Aguardando conferência',archived:'Arquivado'})[item?.status]||'Pendente';
}
export function documentRowsForPatient(db,id){
 return (db.generatedDocuments||[]).filter(x=>x.patientId===id)
  .sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
}

export function pendingMandatoryDocuments(db,sessionId){
 const session=(db.sessions||[]).find(x=>x.id===sessionId);
 if(!session)return [];
 const required=(db.documentTemplates||[]).filter(x=>x.mandatory);
 const procedures=sessionDocumentProcedures(db,session);
 // Não considerar um termo de outro procedimento como regularização.
 // Sessões antigas com procedimento desconhecido permanecem pendentes, sem inventar vínculo.
 const expected=procedures.length?procedures:[{id:null,name:session.data?.procedure||session.service||'Procedimento não identificado'}];
 return required.flatMap(t=>expected.filter(p=>!p.id||!(db.generatedDocuments||[]).some(d=>
  d.sessionId===sessionId&&d.patientId===session.patientId&&d.templateId===t.id&&d.procedureId===p.id&&d.status==='archived'))
  .map(p=>procedures.length>1?t.name+' · '+p.name:t.name));
}
