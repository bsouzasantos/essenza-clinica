// Essenza V13 — administração exclusivamente fictícia (sem contas, login ou banco).
import {toMinutes} from './agenda-pro.js';
const ADMIN_DAYS=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
export const STAFF_ROLES=Object.freeze([
 {id:'admin',name:'Administração',description:'Configuração e gestão geral (simulação)'},
 {id:'professional',name:'Profissional',description:'Agenda e atendimentos clínicos (simulação)'},
 {id:'reception',name:'Recepção',description:'Agendamentos e cadastros (simulação)'},
 {id:'stock',name:'Estoque e vendas',description:'Movimentações e produtos (simulação)'}
]);
const uid=(prefix)=>prefix+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2,8));
const adminText=x=>String(x??'').trim();
const daySchedule=day=>({day,active:day!==0,start:'08:00',end:day===6?'12:00':'18:00',
 breakStart:day===6?'':'12:00',breakEnd:day===6?'':'13:00'});
export const defaultSchedule=()=>Array.from({length:7},(_,day)=>daySchedule(day));
const hasCollision=(a,b)=>a[0]<b[1]&&b[0]<a[1];
const bookingTime=a=>[toMinutes(a.time),toMinutes(a.time)+Number(a.duration||60)];
const live=a=>!['cancelled','no_show'].includes(a.status);
export function validateWeeklySchedule(schedule){
 if(!Array.isArray(schedule)||schedule.length!==7||new Set(schedule.map(x=>Number(x.day))).size!==7)throw new Error('A semana precisa conter sete dias sem repetição.');
 const out=[];
 for(let day=0;day<7;day++){
  const raw=schedule.find(x=>Number(x.day)===day);
  const active=raw.active===true||raw.active==='true'||raw.active==='on';
  if(!active){out.push({...daySchedule(day),active:false});continue;}
  const start=adminText(raw.start),end=adminText(raw.end);
  const b1=adminText(raw.breakStart),b2=adminText(raw.breakEnd);
  const minutes=[start,end].map(toMinutes);
  if(minutes.some(x=>!Number.isFinite(x))||minutes[0]>=minutes[1]||minutes[0]%15||minutes[1]%15)
   throw new Error('Expediente inválido em '+ADMIN_DAYS[day]+'. Use intervalos de 15 minutos.');
  if(Boolean(b1)!==Boolean(b2))throw new Error('Informe início e fim do intervalo em '+ADMIN_DAYS[day]+'.');
  if(b1){
   const bStart=toMinutes(b1),bEnd=toMinutes(b2);
   if(!Number.isFinite(bStart)||!Number.isFinite(bEnd)||bStart<=minutes[0]||bEnd>=minutes[1]||bStart>=bEnd)
    throw new Error('Pausa fora do expediente em '+ADMIN_DAYS[day]+'.');
  }
  out.push({day,active:true,start,end,breakStart:b1,breakEnd:b2});
 }
 return out;
}
export function ensureDemoAdministration(data){
 const db={...data};
 db.professionals=(data.professionals||[]).map(p=>({
  ...p,
  procedureIds:Array.isArray(p.procedureIds)?p.procedureIds:(db.procedures||[]).filter(x=>x.active).map(x=>x.id),
  weeklySchedule:validateWeeklySchedule(Array.isArray(p.weeklySchedule)?p.weeklySchedule:defaultSchedule())
 }));
 db.rooms=Array.isArray(data.rooms)?data.rooms:[
  {id:'ROOM-01',name:'Sala Facial 01',kind:'Estética facial',active:true,notes:'Sala de atendimentos fictícios'},
  {id:'ROOM-02',name:'Sala Multifuncional',kind:'Multiuso',active:true,notes:'Sala demonstrativa'}
 ];
 db.staffMembers=Array.isArray(data.staffMembers)?data.staffMembers:[
  {id:'STAFF-01',name:'Ana Beatriz (exemplo)',role:'admin',professionalId:null,active:true},
  {id:'STAFF-02',name:'Fernanda (exemplo)',role:'reception',professionalId:null,active:true},
  {id:'STAFF-03',name:'Dra. Helena Costa',role:'professional',professionalId:'PRO-01',active:true}
 ];
 db.clinicSettings=data.clinicSettings&&typeof data.clinicSettings==='object'?{...data.clinicSettings}:{
  clinicName:'Essenza · Clínica de Demonstração',returnDays:30,slotMinutes:15,
  requireRoom:false,requireSignedPages:true
 };
 return db;
}
export function scheduleFor(db,professionalId,date){
 const pro=db.professionals.find(x=>x.id===professionalId);
 if(!pro?.active)return null;
 const day=new Date(date+'T12:00:00').getDay();
 const rule=pro.weeklySchedule?.find(x=>x.day===day);
 return rule?.active?rule:null;
}
export function professionalOffers(db,professionalId,service){
 const pro=db.professionals.find(x=>x.id===professionalId);
 if(!pro?.active)return false;
 const procedure=db.procedures.find(x=>x.active&&x.name===service);
 return !!procedure&&(!Array.isArray(pro.procedureIds)||pro.procedureIds.includes(procedure.id));
}
export function availableRooms(db,{date,time,duration,roomId=null}){
 const from=toMinutes(time),to=from+Number(duration);
 return (db.rooms||[]).filter(r=>r.active).filter(r=>!(db.appointments||[]).some(a=>a.roomId===r.id&&a.date===date&&live(a)&&hasCollision([from,to],bookingTime(a))))
  .filter(r=>!roomId||r.id===roomId);
}
export function validateRoomBooking(db,{roomId,date,time,duration}){
 if(!roomId){if(db.clinicSettings?.requireRoom)throw new Error('Selecione uma sala para o procedimento.');return null;}
 const room=(db.rooms||[]).find(r=>r.id===roomId&&r.active);
 if(!room)throw new Error('Sala indisponível.');
 if(!availableRooms(db,{date,time,duration,roomId}).length)throw new Error('Sala ocupada neste horário.');
 return room;
}
export function addProfessional(db,form){
 const name=adminText(form.name),specialty=adminText(form.specialty);
 if(name.length<3||name.length>100||specialty.length<3||specialty.length>100)throw new Error('Informe nome e especialidade (3 a 100 caracteres).');
 if(db.professionals.some(p=>p.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR')))throw new Error('Profissional já cadastrada.');
 const ids=Array.isArray(form.procedureIds)?form.procedureIds:db.procedures.filter(p=>p.active).map(p=>p.id);
 if(!ids.every(id=>db.procedures.some(p=>p.id===id&&p.active)))throw new Error('Procedimento inválido.');
 const p={id:uid('PRO'),name,specialty,color:'sage',active:true,procedureIds:[...new Set(ids)],
  weeklySchedule:defaultSchedule()};
 db.professionals.push(p);return p;
}
export function updateProfessional(db,id,form){
 const p=db.professionals.find(x=>x.id===id);
 if(!p)throw new Error('Profissional não encontrada.');
 const name=adminText(form.name),specialty=adminText(form.specialty);
 if(name.length<3||name.length>100||specialty.length<3||specialty.length>100)throw new Error('Nome/especialidade inválidos.');
 if(db.professionals.some(x=>x.id!==id&&x.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR')))throw new Error('Nome já utilizado.');
 const ids=Array.isArray(form.procedureIds)?form.procedureIds:[];
 if(!ids.every(id=>db.procedures.some(x=>x.id===id&&x.active)))throw new Error('Procedimento inválido.');
 // Alterar habilitação não apaga agendamentos; evita cancelar serviço com reservas ativas.
 const future=(db.appointments||[]).filter(a=>a.professionalId===id&&live(a)&&a.date>=new Date().toISOString().slice(0,10));
 if(form.active===false&&future.length)throw new Error('Não é possível desativar profissional com agendamentos futuros.');
 if(future.some(a=>!db.procedures.some(x=>x.name===a.service&&ids.includes(x.id))))
  throw new Error('Há agendamentos ativos em procedimentos que seriam removidos.');
 Object.assign(p,{name,specialty,active:form.active!==false,procedureIds:[...new Set(ids)]});return p;
}
export function updateProfessionalSchedule(db,id,schedule,{today=new Date().toISOString().slice(0,10)}={}){
 const p=db.professionals.find(x=>x.id===id);
 if(!p)throw new Error('Profissional não encontrada.');
 const next=validateWeeklySchedule(schedule);
 const future=db.appointments.filter(a=>a.professionalId===id&&live(a)&&a.date>=today);
 for(const a of future){
  const d=new Date(a.date+'T12:00:00').getDay();
  const row=next[d],start=toMinutes(a.time),end=start+Number(a.duration||60);
  if(!row.active||start<toMinutes(row.start)||end>toMinutes(row.end)||
    (row.breakStart&&hasCollision([start,end],[toMinutes(row.breakStart),toMinutes(row.breakEnd)])))
    throw new Error('A nova escala conflita com um agendamento existente em '+a.date+' às '+a.time+'.');
 }
 p.weeklySchedule=next;return p;
}
export function addRoom(db,form){
 const name=adminText(form.name),kind=adminText(form.kind)||'Multiuso';
 if(name.length<3||name.length>80)throw new Error('Nome de sala deve ter de 3 a 80 caracteres.');
 if(db.rooms.some(r=>r.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR')))throw new Error('Sala já cadastrada.');
 const room={id:uid('ROOM'),name,kind:kind.slice(0,50),notes:adminText(form.notes).slice(0,200),active:true};
 db.rooms.push(room);return room;
}
export function updateRoom(db,id,form){
 const r=db.rooms.find(x=>x.id===id);
 if(!r)throw new Error('Sala não encontrada.');
 const name=adminText(form.name);
 if(name.length<3||name.length>80)throw new Error('Nome da sala inválido.');
 if(db.rooms.some(x=>x.id!==id&&x.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR')))throw new Error('Nome já utilizado.');
 if(form.active===false&&db.appointments.some(a=>a.roomId===id&&live(a)&&a.date>=new Date().toISOString().slice(0,10)))
  throw new Error('Esta sala possui agendamentos futuros.');
 Object.assign(r,{name,kind:adminText(form.kind||'Multiuso').slice(0,50),notes:adminText(form.notes).slice(0,200),active:form.active!==false});return r;
}
export function addStaffMember(db,form){
 const name=adminText(form.name),role=adminText(form.role),professionalId=adminText(form.professionalId)||null;
 if(name.length<3||name.length>100)throw new Error('Nome da pessoa inválido.');
 if(!STAFF_ROLES.some(x=>x.id===role))throw new Error('Função inválida.');
 if(role==='professional'&&(!professionalId||!db.professionals.some(p=>p.id===professionalId&&p.active)))
  throw new Error('Vincule a conta fictícia a uma profissional ativa.');
 if(db.staffMembers.some(x=>x.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR')))throw new Error('Pessoa já cadastrada.');
 const member={id:uid('STAFF'),name,role,professionalId:role==='professional'?professionalId:null,active:true};
 db.staffMembers.push(member);return member;
}
export function updateClinicSettings(db,form){
 const clinicName=adminText(form.clinicName),returnDays=Number(form.returnDays),slotMinutes=Number(form.slotMinutes);
 if(clinicName.length<3||clinicName.length>120)throw new Error('Nome da clínica inválido.');
 if(!Number.isInteger(returnDays)||returnDays<0||returnDays>365)throw new Error('Prazo de retorno inválido.');
 if(slotMinutes!==15)throw new Error('A grade de horários utiliza passos de 15 minutos nesta versão.');
 if(form.requireRoom===true&&db.appointments.some(a=>live(a)&&a.date>=new Date().toISOString().slice(0,10)&&!a.roomId))
  throw new Error('Há agendamentos futuros sem sala; não é possível tornar sala obrigatória ainda.');
 db.clinicSettings={clinicName,returnDays,slotMinutes,requireRoom:form.requireRoom===true,requireSignedPages:true};
 return db.clinicSettings;
}
