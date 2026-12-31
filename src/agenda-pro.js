// Essenza V9/V13 — agenda avançada local, exclusivamente dados fictícios.
import {scheduleFor,professionalOffers,validateRoomBooking} from './admin-demo.js';
import {isCalendarDate} from './domain.js';
export const DEMO_PROFESSIONALS=Object.freeze([
 {id:'PRO-01',name:'Dra. Helena Costa',specialty:'Estética facial',color:'sage',active:true},
 {id:'PRO-02',name:'Dra. Lívia Martins',specialty:'Estética integrativa',color:'rose',active:true},
 {id:'PRO-03',name:'Camila Ribeiro',specialty:'Cuidados estéticos',color:'sand',active:true}
]);
export const AGENDA_VIEWS=Object.freeze(['month','week','day']);
export const AGENDA_STATUSES=Object.freeze(['scheduled','confirmed','checked_in','completed','cancelled','no_show']);
const pad=n=>String(n).padStart(2,'0');
export const toMinutes=time=>{if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time)))return NaN;const [h,m]=time.split(':').map(Number);return h*60+m;};
export const toTime=n=>pad(Math.floor(n/60))+':'+pad(n%60);
const isoDate=isCalendarDate;
export const datePlus=(value,days)=>{
 const d=new Date(value+'T12:00:00');d.setDate(d.getDate()+days);
 return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
};
export const weekStart=date=>{
 const d=new Date(date+'T12:00:00'),day=(d.getDay()+6)%7;
 return datePlus(date,-day);
};
export const monthDates=date=>{
 const first=date.slice(0,7)+'-01',day=(new Date(first+'T12:00:00').getDay()+6)%7;
 const start=datePlus(first,-day);
 return Array.from({length:42},(_,i)=>datePlus(start,i));
};
function rangeForDay(date,db=null,professionalId=null){
 const pro=db?.professionals?.find(p=>p.id===professionalId);
 if(pro?.weeklySchedule){
  const row=scheduleFor(db,professionalId,date);
  if(!row)return null;
  return [toMinutes(row.start),toMinutes(row.end),
    row.breakStart&&row.breakEnd?[toMinutes(row.breakStart),toMinutes(row.breakEnd)]:null];
 }
 const day=new Date(date+'T12:00:00').getDay();
 if(day===0)return null;
 if(day===6)return [8*60,12*60,null];
 return [8*60,18*60,[12*60,13*60]];
}
const endOf=a=>toMinutes(a.time)+Number(a.duration||60);
const excludes=a=>['cancelled','no_show'].includes(a.status);
export function ensureAgendaPro(data){
 const db={...data,
  professionals:Array.isArray(data.professionals)?data.professionals:DEMO_PROFESSIONALS.map(x=>({...x})),
  agendaBlocks:Array.isArray(data.agendaBlocks)?data.agendaBlocks:[],
 };
 // Migração da agenda antiga: mantemos o cadastro e distribuímos os exemplos entre profissionais.
 // NÃO alteramos dados clínicos, IDs de agendamento nem a ordem da lista antiga.
 db.appointments=(data.appointments||[]).map((a,i)=>a.professionalId?{...a}:{...a,professionalId:db.professionals[i%Math.max(db.professionals.length,1)]?.id||null,kind:a.kind||'regular'});
 return db;
}
export function validateAppointment(db,input,{exceptId=null,skipPatientConflict=false}={}){
 const date=String(input.date||''),time=String(input.time||'');
 const duration=Number(input.duration),start=toMinutes(time);
 const patientId=String(input.patientId||''),professionalId=String(input.professionalId||'');
 if(!db.patients.some(p=>p.id===patientId))throw new Error('Selecione uma paciente cadastrada.');
 const pro=db.professionals.find(p=>p.id===professionalId&&p.active);
 if(!pro)throw new Error('Selecione uma profissional ativa.');
 if(!isoDate(date))throw new Error('Data inválida.');
 if(!Number.isInteger(duration)||duration<15||duration>240||duration%15!==0)throw new Error('Duração deve estar entre 15 e 240 minutos (passos de 15).');
 if(!Number.isFinite(start)||start%15!==0)throw new Error('Selecione um horário em intervalos de 15 minutos.');
 const window=rangeForDay(date,db,professionalId);
 if(!window||start<window[0]||start+duration>window[1])throw new Error('Fora do expediente da clínica.');
 if(window[2]&&start<window[2][1]&&start+duration>window[2][0])throw new Error('Horário dentro da pausa de almoço.');
 const conflicts=db.appointments.some(a=>a.id!==exceptId&&a.professionalId===professionalId&&a.date===date&&!excludes(a)&&start<endOf(a)&&toMinutes(a.time)<start+duration);
 if(conflicts)throw new Error('Profissional já possui atendimento neste horário.');
 if(!skipPatientConflict&&db.appointments.some(a=>a.id!==exceptId&&a.patientId===patientId&&a.date===date&&!excludes(a)&&start<endOf(a)&&toMinutes(a.time)<start+duration))
  throw new Error('Paciente já possui agendamento neste horário.');
 const blocked=db.agendaBlocks.some(b=>b.professionalId===professionalId&&b.date===date&&start<toMinutes(b.end)&&toMinutes(b.start)<start+duration);
 if(blocked)throw new Error('Profissional indisponível neste horário.');
 if(input.returnFromSessionId){
  const s=db.sessions.find(s=>s.id===input.returnFromSessionId&&s.patientId===patientId);
  if(!s||s.status!=='completed')throw new Error('O retorno deve vir de uma sessão concluída da mesma paciente.');
  if(db.appointments.some(a=>a.returnFromSessionId===s.id&&a.id!==exceptId&&!excludes(a)))throw new Error('Já existe retorno agendado desta sessão.');
 }
 if(!String(input.service||'').trim())throw new Error('Selecione o procedimento.');
 if((db.procedures||[]).length&&!professionalOffers(db,professionalId,input.service))throw new Error('Esta profissional não realiza o procedimento selecionado.');
 const roomId=String(input.roomId||'')||null;
 validateRoomBooking(db,{roomId,date,time,duration});
 return {...input,patientId,professionalId,date,time,duration,roomId,kind:input.returnFromSessionId?'return':'regular'};
}
export function availableSlots(db,{date,professionalId,patientId=null,duration=60,service=null,roomId=null}){
 if(!isoDate(date))return [];
 const pro=db.professionals.find(p=>p.id===professionalId);
 const fallbackService=service||(db.procedures||[]).find(p=>p.active&&(!pro?.procedureIds||pro.procedureIds.includes(p.id)))?.name||'Avaliação estética';
 const hours=rangeForDay(date,db,professionalId);if(!hours)return [];
 const result=[];
 for(let m=hours[0];m+duration<=hours[1];m+=15){
  const time=toTime(m);
  try{validateAppointment(db,{date,time,duration,professionalId,patientId:patientId||db.patients[0]?.id,service:fallbackService,roomId},{skipPatientConflict:!patientId});result.push(time);}
  catch{}
 }
 return result;
}
export function createAppointment(db,values){
 const item=validateAppointment(db,values);
 return {id:'G-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2,8)),
  patientId:item.patientId,professionalId:item.professionalId,service:item.service,date:item.date,time:item.time,
  duration:item.duration,roomId:item.roomId,kind:item.kind,returnFromSessionId:item.returnFromSessionId||null,status:'scheduled',
  createdAt:new Date().toISOString()};
}
export function changeAppointmentStatus(db,id,status){
 const ap=db.appointments.find(a=>a.id===id);
 if(!ap)throw new Error('Agendamento não encontrado.');
 if(!AGENDA_STATUSES.includes(status))throw new Error('Status inválido.');
 const linked=(db.sessions||[]).find(s=>s.appointmentId===id&&s.status!=='cancelled');
 if(linked&&status!==ap.status)throw new Error('Agendamento vinculado a um atendimento. Altere o status pelo fluxo clínico.');
 if(ap.status==='completed'&&status!=='completed')throw new Error('Agendamento concluído não pode ser reaberto.');
 if(['cancelled','no_show'].includes(ap.status)&&!['cancelled','no_show'].includes(status))throw new Error('Agendamento encerrado não pode ser reaberto.');
 if(status==='completed')throw new Error('Conclua o atendimento pelo fluxo clínico, não pela agenda.');
 ap.status=status;return ap;
}
export function addAgendaBlock(db,form){
 const professionalId=String(form.professionalId||''),date=String(form.date||'');
 const start=String(form.start||''),end=String(form.end||''),reason=String(form.reason||'').trim();
 if(!db.professionals.some(x=>x.id===professionalId&&x.active))throw new Error('Profissional inválida.');
 if(!isoDate(date)||!Number.isFinite(toMinutes(start))||!Number.isFinite(toMinutes(end))||toMinutes(start)>=toMinutes(end))throw new Error('Período inválido.');
 if(reason.length<3||reason.length>100)throw new Error('Informe um motivo de 3 a 100 caracteres.');
 if(db.appointments.some(a=>a.date===date&&a.professionalId===professionalId&&!excludes(a)&&toMinutes(start)<endOf(a)&&toMinutes(a.time)<toMinutes(end)))
  throw new Error('Já existem agendamentos neste bloqueio.');
 const value={id:'BLOCK-'+(globalThis.crypto?.randomUUID?.()||Date.now()),professionalId,date,start,end,reason};
 db.agendaBlocks.push(value);return value;
}
export function suggestedReturns(db,fromDay=null){
 return db.sessions.filter(s=>s.status==='completed'&&s.data?.followup&&(!fromDay||s.data.followup>=fromDay))
  .filter(s=>!db.appointments.some(a=>a.returnFromSessionId===s.id&&!excludes(a)))
  .sort((a,b)=>a.data.followup.localeCompare(b.data.followup));
}
export function agendaFiltered(db,{date=null,professionalId='all'}={}){
 return db.appointments.filter(a=>(!date||a.date===date)&&(professionalId==='all'||a.professionalId===professionalId))
  .sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
}
export function daySummary(db,date,professionalId='all'){
 const list=agendaFiltered(db,{date,professionalId}).filter(a=>!excludes(a));
 return {total:list.length,confirmed:list.filter(a=>['confirmed','checked_in'].includes(a.status)).length,
  returns:list.filter(a=>a.kind==='return').length};
}
