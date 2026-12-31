// Modelo de demonstração: sem dados reais, autenticação ou validade de prontuário.
export const STAGES = Object.freeze([
  { id:'checkin', label:'Chegada', short:'Chegada', description:'Acolhimento e identificação da paciente' },
  { id:'assessment', label:'Avaliação', short:'Avaliação', description:'Objetivo, avaliação e conferência prévia' },
  { id:'procedure', label:'Procedimento', short:'Procedimento', description:'Execução, produtos e intercorrências' },
  { id:'closing', label:'Finalização', short:'Conclusão', description:'Resultado, cuidados e continuidade' }
]);
export const SERVICES = ['Limpeza de pele','Hidratação facial','Peeling','Microagulhamento','Avaliação estética','Massagem facial','Outro procedimento'];
export const statusLabel = (s) => ({scheduled:'Agendado',checked_in:'Paciente presente',in_progress:'Em atendimento',paused:'Pausado',completed:'Finalizado',cancelled:'Cancelado'}[s] || 'Rascunho');
// Datas civis devem existir no calendário, sem normalização automática de fevereiro/meses.
export function isCalendarDate(value){
  return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&
    !Number.isNaN(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
}
export function todayISO(now=new Date()){const d=new Date(now.getTime()-now.getTimezoneOffset()*60000);return d.toISOString().slice(0,10);}
export function dateOffset(days=0,start=new Date()){const d=new Date(start);d.setDate(d.getDate()+days);return todayISO(d);}
export function formatDate(iso,options={day:'2-digit',month:'short'}){if(!iso)return '—';return new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR',options);}
export function prettyDate(iso){return iso?formatDate(iso,{day:'2-digit',month:'long',year:'numeric'}):'Não definido';}
export function initials(name=''){return name.trim().split(/\s+/).slice(0,2).map(x=>x[0]?.toUpperCase()||'').join('');}
export function nextStep(index){return Math.min(STAGES.length-1,Math.max(0,index)+1);}
export function createSession(patientId,service,date=todayISO(),identifier=`A-${Date.now().toString(36)}-${(globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)).slice(0,8)}`){
  return {id:identifier,patientId,service:service||'Avaliação estética',date,step:0,status:'in_progress',startedAt:new Date().toISOString(),completedAt:null,pausedAt:null,pausedReason:'',events:[],
    data:{checkin:'',arrivalNote:'',goal:'',assessment:'',reviewStatus:'',procedure:service||'Avaliação estética',technique:'',products:'',notes:'',incidentStatus:'',incidentNotes:'',outcome:'',instructions:'',followup:''}};
}
// Migra rascunhos de V2 sem perder os registros. Uma sessão antiga não ganha aprovações automáticas.
export function migrateSession(old){
  const base=createSession(old.patientId,old.service,old.date,old.id);
  return {...base,...old,data:{...base.data,...old.data},events:Array.isArray(old.events)?old.events:[],pausedReason:old.pausedReason||''};
}
export function stageRequirements(s,index){
  const d=s?.data||{};const missing=[];
  if(index===0 && d.checkin!=='yes')missing.push('Confirmar presença da paciente');
  if(index===1){
    if(!d.goal?.trim())missing.push('Registrar o objetivo da sessão');
    if(!d.assessment?.trim())missing.push('Registrar a avaliação profissional');
    if(d.reviewStatus!=='reviewed')missing.push('Confirmar a revisão prévia pela profissional');
  }
  if(index===2){
    if(!d.procedure?.trim())missing.push('Selecionar o procedimento realizado');
    if(!d.notes?.trim())missing.push('Registrar as etapas executadas');
    if(!['no','yes'].includes(d.incidentStatus))missing.push('Informar se houve intercorrências');
    if(d.incidentStatus==='yes'&&!d.incidentNotes?.trim())missing.push('Descrever as intercorrências');
  }
  if(index===3){
    if(!d.outcome?.trim())missing.push('Registrar o resultado da sessão');
    if(!d.instructions?.trim())missing.push('Registrar as orientações finais');
  }
  return missing;
}
export function missingRequirements(s){if(!s)return ['Atendimento inexistente'];return STAGES.flatMap((_,i)=>stageRequirements(s,i));}
export function canComplete(s){return missingRequirements(s).length===0;}
export function completedStages(s){return STAGES.filter((_,i)=>stageRequirements(s,i).length===0).length;}
export function canNavigateTo(s,target){
  if(!s||!Number.isInteger(target)||target<0||target>=STAGES.length||s.status==='completed'||s.status==='paused')return false;
  if(target<=s.step)return true;
  return Array.from({length:target},(_,i)=>i).every(i=>stageRequirements(s,i).length===0);
}
export function appendEvent(s,type,details='',at=new Date().toISOString()){
  const events=Array.isArray(s.events)?s.events:[];
  return {...s,events:[...events,{type,details,at}]};
}
export function seedDemo(now=new Date()){
  const today=todayISO(now),tomorrow=dateOffset(1,now);
  return {version:1,patients:[
    {id:'P-1001',name:'Marina Oliveira',phone:'(79) 99999-1001',email:'marina.exemplo@teste.local',createdAt:today,tag:'Em tratamento',color:'lilac'},
    {id:'P-1002',name:'Camila Ferreira',phone:'(79) 99999-1002',email:'camila.exemplo@teste.local',createdAt:today,tag:'Primeira consulta',color:'sand'},
    {id:'P-1003',name:'Juliana Santos',phone:'(79) 99999-1003',email:'juliana.exemplo@teste.local',createdAt:today,tag:'Retorno',color:'rose'},
    {id:'P-1004',name:'Beatriz Almeida',phone:'(79) 99999-1004',email:'beatriz.exemplo@teste.local',createdAt:today,tag:'Acompanhamento',color:'mint'}
  ],appointments:[
    {id:'G-1001',patientId:'P-1001',date:today,time:'09:00',service:'Hidratação facial',duration:60,status:'scheduled'},
    {id:'G-1002',patientId:'P-1002',date:today,time:'10:30',service:'Avaliação estética',duration:45,status:'scheduled'},
    {id:'G-1003',patientId:'P-1003',date:today,time:'14:00',service:'Limpeza de pele',duration:60,status:'scheduled'},
    {id:'G-1004',patientId:'P-1004',date:tomorrow,time:'09:30',service:'Peeling',duration:60,status:'scheduled'}
  ],sessions:[],selectedDate:today};
}
export function appointmentConflicts(appointments,date,time,duration=60,exceptId=null){
  if(!/^\d{2}:\d{2}$/.test(String(time)))return true;
  const start=Number(time.slice(0,2))*60+Number(time.slice(3,5));
  const span=Number(duration);
  if(!Number.isFinite(span)||span<=0||start+span>1440)return true;
  return appointments.some(a=>{
    if(a.id===exceptId||a.date!==date||a.status==='cancelled')return false;
    const other=Number(a.time.slice(0,2))*60+Number(a.time.slice(3,5));
    return start<other+(a.duration||60)&&other<start+span;
  });
}

// Busca de interface reutilizada: aceita acentos omitidos e termos em qualquer ordem.
export function matchesSearch(query,...values){
 const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
 const q=normalize(query);if(!q)return true;
 const text=values.map(normalize).join(' ');
 if(q.split(/\s+/).every(word=>text.includes(word)))return true;
 // Uma busca composta apenas por números e separadores também encontra telefones formatados.
 return /^[\d\s()+.\-]+$/.test(q)&&/\d/.test(q)&&values.some(value=>String(value??'').replace(/\D/g,'').includes(q.replace(/\D/g,'')));
}
