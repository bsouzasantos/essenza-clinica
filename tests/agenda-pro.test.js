import test from 'node:test';
import assert from 'node:assert/strict';
import {seedDemo,createSession} from '../src/domain.js';
import {ensureAgendaPro,availableSlots,validateAppointment,createAppointment,changeAppointmentStatus,addAgendaBlock,weekStart,monthDates,suggestedReturns,daySummary} from '../src/agenda-pro.js';
const fresh=()=>ensureAgendaPro(seedDemo(new Date('2026-12-30T12:00:00Z')));
const base=(db)=>({patientId:'P-1001',professionalId:db.professionals[0].id,date:'2027-01-04',time:'09:00',duration:60,service:'Limpeza de pele'});
test('migra agendamentos antigos sem perder IDs e seleciona profissionais de demonstração',()=>{
 const db=fresh();assert.equal(db.professionals.length,3);
 assert.equal(db.appointments.length,4);
 assert.ok(db.appointments.every(a=>a.professionalId));
 assert.equal(db.appointments[0].id,'G-1001');
});
test('mes e semana iniciam segunda-feira sem deslocamento UTC',()=>{
 assert.equal(weekStart('2027-01-01'),'2026-12-28');
 const x=monthDates('2027-01-17');assert.equal(x.length,42);assert.equal(x[0],'2026-12-28');
});
test('profissionais diferentes podem atender pacientes diferentes no mesmo horário',()=>{
 const db=fresh();const a=createAppointment(db,base(db));db.appointments.push(a);
 assert.throws(()=>createAppointment(db,base(db)),/já possui/);
 assert.ok(createAppointment(db,{...base(db),patientId:'P-1002',professionalId:db.professionals[1].id}));
});
test('impede domingo e almoço e duração longa',()=>{
 const db=fresh();assert.throws(()=>createAppointment(db,{...base(db),date:'2027-01-03'}),/expediente/);
 assert.throws(()=>createAppointment(db,{...base(db),time:'12:00'}),/almoço/);
 assert.throws(()=>createAppointment(db,{...base(db),duration:300}),/Duração/);
});
test('horários livres excluem reservas e respeitam expediente',()=>{
 const db=fresh();const a=createAppointment(db,base(db));db.appointments.push(a);
 const opts=availableSlots(db,{date:a.date,professionalId:a.professionalId,duration:60});
 assert.ok(!opts.includes('09:00'));assert.ok(opts.includes('10:00'));
 assert.equal(availableSlots(db,{date:'2027-01-03',professionalId:a.professionalId}).length,0);
});
test('bloqueio impede reservas e recusa bloquear agendamento existente',()=>{
 const db=fresh();const p=base(db);
 addAgendaBlock(db,{professionalId:p.professionalId,date:p.date,start:'15:00',end:'16:00',reason:'Reunião'});
 assert.throws(()=>createAppointment(db,{...p,time:'15:15'}),/indisponível/);
 const ap=createAppointment(db,p);db.appointments.push(ap);
 assert.throws(()=>addAgendaBlock(db,{professionalId:p.professionalId,date:p.date,start:'09:15',end:'10:00',reason:'Bloqueio'}),/agendamentos/);
});
test('cancelamento libera horário e conclusão só ocorre via atendimento',()=>{
 const db=fresh(),p=base(db),a=createAppointment(db,p);db.appointments.push(a);
 changeAppointmentStatus(db,a.id,'confirmed');assert.equal(a.status,'confirmed');
 assert.throws(()=>changeAppointmentStatus(db,a.id,'completed'),/fluxo clínico/);
 changeAppointmentStatus(db,a.id,'cancelled');assert.ok(createAppointment(db,p));
 assert.throws(()=>changeAppointmentStatus(db,a.id,'confirmed'),/encerrado/);
});
test('retorno vincula sessão concluída e impede duplicidade',()=>{
 const db=fresh(),s=createSession('P-1001','Limpeza de pele');s.status='completed';s.data.followup='2027-01-08';db.sessions.push(s);
 assert.equal(suggestedReturns(db).length,1);
 const a=createAppointment(db,{...base(db),returnFromSessionId:s.id});db.appointments.push(a);
 assert.equal(a.kind,'return');assert.equal(suggestedReturns(db).length,0);
 assert.throws(()=>createAppointment(db,{...base(db),time:'10:00',returnFromSessionId:s.id}),/Já existe retorno/);
});
test('retorno não vincula paciente diferente nem sessão em andamento',()=>{
 const db=fresh(),s=createSession('P-1002','Peeling');db.sessions.push(s);
 assert.throws(()=>createAppointment(db,{...base(db),returnFromSessionId:s.id}),/mesma paciente/);
});
test('resumo de dia por profissional preserva distinção',()=>{
 const db=fresh(),p=base(db),ap=createAppointment(db,p);db.appointments.push(ap);
 assert.equal(daySummary(db,p.date,p.professionalId).total,1);
 assert.equal(daySummary(db,p.date,db.professionals[1].id).total,0);
});
