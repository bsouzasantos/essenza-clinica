// Essenza V15 — Central de comunicação 100% local e fictícia.
// Nunca envia WhatsApp, SMS, e-mail ou notificações reais.
import {todayISO} from './domain.js';
const COMMS_DEFAULT_TEMPLATES=Object.freeze([
 {id:'COM-TPL-CONF',kind:'confirmation',name:'Confirmação de agendamento',
 body:'Olá, {{paciente}}! Seu horário na {{clinica}} está agendado para {{data}}, às {{horario}}. Caso precise remarcar, fale com a equipe.'},
 {id:'COM-TPL-REM',kind:'reminder',name:'Lembrete do agendamento',
 body:'Olá, {{paciente}}! Este é um lembrete do seu horário na {{clinica}}: {{data}} às {{horario}}. Se precisar alterar, entre em contato.'},
 {id:'COM-TPL-RET',kind:'return',name:'Convite para retorno',
 body:'Olá, {{paciente}}! A equipe da {{clinica}} deixou uma sugestão de retorno para {{data}}. Se desejar, fale conosco para combinar um horário.'},
 {id:'COM-TPL-POST',kind:'aftercare',name:'Acompanhamento após atendimento',
 body:'Olá, {{paciente}}! Esperamos que esteja bem após o atendimento na {{clinica}}. Se tiver dúvidas sobre as orientações recebidas, fale com nossa equipe.'}
]);
const COMM_TYPES={confirmation:'Confirmação',reminder:'Lembrete',return:'Retorno',aftercare:'Acompanhamento'};
const commValidDate=iso=>/^\d{4}-\d{2}-\d{2}$/.test(iso)&&!Number.isNaN(new Date(iso+'T12:00:00').getTime());
const addDays=(iso,days)=>{const d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+days);return d.toLocaleDateString('sv-SE');};
const commPrettyDate=iso=>new Date(iso+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'});
export function ensureDemoCommunications(data){
 return {...data,
  communicationTemplates:Array.isArray(data.communicationTemplates)?data.communicationTemplates:
   COMMS_DEFAULT_TEMPLATES.map(t=>({...t})),
  communicationLog:Array.isArray(data.communicationLog)?data.communicationLog:[]};
}
const patientBy=(db,id)=>db.patients.find(p=>p.id===id);
const templateBy=(db,kind)=>db.communicationTemplates.find(t=>t.kind===kind);
const idFor=(kind,referenceId)=>'COMM-'+kind.toUpperCase()+'-'+referenceId;
export function communicationsOutbox(db,{today=todayISO(),daysAhead=30}={}){
 if(!commValidDate(today))throw new Error('Data inválida para a comunicação.');
 const cutoff=addDays(today,daysAhead);
 const result=[];
 const log=new Map((db.communicationLog||[]).map(x=>[x.id,x]));
 const push=(kind,referenceId,patientId,scheduledFor,sourceDate,time,service='')=>{
  const patient=patientBy(db,patientId),template=templateBy(db,kind);
  if(!patient||!template||!scheduledFor||scheduledFor>cutoff)return;
  const item={
   id:idFor(kind,referenceId),kind,kindLabel:COMM_TYPES[kind],patientId,
   patientName:patient.name,contact:patient.phone||'',email:patient.email||'',
   referenceId,scheduledFor,sourceDate,time:time||'',service,
   templateId:template.id,
   status:log.get(idFor(kind,referenceId))?.status||'pending',
   lastActionAt:log.get(idFor(kind,referenceId))?.at||null
  };
  result.push(item);
 };
 for(const a of db.appointments||[]){
  if(!['scheduled','confirmed'].includes(a.status)||a.date<today)continue;
  push('confirmation',a.id,a.patientId,today,a.date,a.time,a.service);
  push('reminder',a.id,a.patientId,addDays(a.date,-1),a.date,a.time,a.service);
 }
 for(const s of db.sessions||[]){
  if(s.status!=='completed')continue;
  if(s.data?.followup&&s.data.followup>=today)
   push('return',s.id,s.patientId,addDays(s.data.followup,-7),s.data.followup,'',s.service);
  if(s.completedAt&&s.date>=addDays(today,-4)&&s.date<=today)
   push('aftercare',s.id,s.patientId,addDays(s.date,1),s.date,'',s.service);
 }
 return result.sort((a,b)=>Number(a.status!=='pending')-Number(b.status!=='pending')||
  a.scheduledFor.localeCompare(b.scheduledFor)||a.patientName.localeCompare(b.patientName)||
  a.kind.localeCompare(b.kind));
}
export function previewCommunication(db,item){
 if(!item)throw new Error('Mensagem não encontrada.');
 const tpl=templateBy(db,item.kind);
 if(!tpl)throw new Error('Modelo não encontrado.');
 const data={
  paciente:item.patientName.split(/\s+/)[0],
  nome_completo:item.patientName,
  clinica:db.clinicSettings?.clinicName||'Essenza',
  data:item.sourceDate?commPrettyDate(item.sourceDate):'data a confirmar',
  horario:item.time||'horário a confirmar',
  procedimento:item.service||'atendimento'
 };
 // Substituição apenas de campos conhecidos; nenhuma informação clínica sensível é incluída.
 return tpl.body.replace(/\{\{([a-z_]+)\}\}/gi,(full,key)=>Object.hasOwn(data,key)?String(data[key]):full);
}
export function updateCommunicationTemplate(db,{templateId,name,body}){
 const tpl=(db.communicationTemplates||[]).find(x=>x.id===templateId);
 if(!tpl)throw new Error('Modelo de comunicação não encontrado.');
 name=String(name||'').trim();body=String(body||'').trim();
 if(name.length<4||name.length>100)throw new Error('Informe um nome de 4 a 100 caracteres.');
 if(body.length<20||body.length>700)throw new Error('Texto deve ter entre 20 e 700 caracteres.');
 tpl.name=name;tpl.body=body;return tpl;
}
export function markCommunication(db,{messageId,status},today=todayISO()){
 if(!['copied','sent_manual','dismissed','pending'].includes(status))throw new Error('Estado de comunicação inválido.');
 const entry=communicationsOutbox(db,{today}).find(x=>x.id===messageId);
 if(!entry)throw new Error('Mensagem fictícia não encontrada.');
 const item={id:messageId,status,at:new Date().toISOString(),kind:entry.kind,referenceId:entry.referenceId};
 const index=db.communicationLog.findIndex(x=>x.id===messageId);
 if(index>=0)db.communicationLog[index]=item;
 else db.communicationLog.push(item);
 return item;
}
export function communicationStats(db,today=todayISO()){
 const messages=communicationsOutbox(db,{today});
 const due=messages.filter(m=>m.scheduledFor<=today&&m.status==='pending');
 return {total:messages.length,due:due.length,upcoming:messages.filter(m=>m.scheduledFor>today&&m.status==='pending').length,
  copied:messages.filter(m=>m.status==='copied').length,sent:messages.filter(m=>m.status==='sent_manual').length};
}
