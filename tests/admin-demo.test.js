import test from 'node:test';
import assert from 'node:assert/strict';
import {seedDemo} from '../src/domain.js';
import {ensureDemoCare} from '../src/demo-care.js';
import {ensureAgendaPro,availableSlots,createAppointment} from '../src/agenda-pro.js';
import {ensureDemoAdministration,defaultSchedule,scheduleFor,professionalOffers,addProfessional,updateProfessional,
 updateProfessionalSchedule,addRoom,updateRoom,addStaffMember,updateClinicSettings,validateRoomBooking} from '../src/admin-demo.js';
const make=()=>ensureDemoAdministration(ensureAgendaPro(ensureDemoCare(seedDemo(new Date('2026-12-30T12:00:00Z')))));
const input=db=>({patientId:'P-1001',professionalId:db.professionals[0].id,service:'Limpeza de pele',date:'2027-01-04',time:'09:00',duration:60});
test('V13 mantém profissionais e agendas anteriores, acrescentando escalas e salas',()=>{
 const db=make();assert.equal(db.professionals.length,3);assert.equal(db.rooms.length,2);
 assert.equal(db.appointments[0].id,'G-1001');assert.equal(db.professionals[0].weeklySchedule.length,7);
 assert.ok(availableSlots(db,{date:'2027-01-04',professionalId:'PRO-01'}).includes('09:00'));
});
test('escala individual respeita sábado, domingo e horários de pausa',()=>{
 const db=make();const sch=db.professionals[0].weeklySchedule;
 assert.equal(scheduleFor(db,'PRO-01','2027-01-03'),null);
 assert.equal(scheduleFor(db,'PRO-01','2027-01-02').end,'12:00');
 assert.equal(sch[1].breakStart,'12:00');
});
test('salvar horário personalizado muda disponibilidade real da agenda',()=>{
 const db=make();const week=defaultSchedule();
 week[1]={day:1,active:true,start:'10:00',end:'17:00',breakStart:'12:00',breakEnd:'13:00'};
 updateProfessionalSchedule(db,'PRO-01',week,{today:'2027-01-01'});
 assert.ok(!availableSlots(db,{date:'2027-01-04',professionalId:'PRO-01'}).includes('09:00'));
 assert.ok(availableSlots(db,{date:'2027-01-04',professionalId:'PRO-01'}).includes('10:00'));
});
test('mudança de escala não invalida reservas existentes',()=>{
 const db=make(),ap=createAppointment(db,input(db));db.appointments.push(ap);
 const week=defaultSchedule();week[1]={...week[1],start:'10:00'};
 assert.throws(()=>updateProfessionalSchedule(db,'PRO-01',week,{today:'2027-01-01'}),/conflita/);
 assert.equal(db.professionals[0].weeklySchedule[1].start,'08:00');
});
test('horário inválido e intervalo fora do expediente são recusados',()=>{
 const week=defaultSchedule();week[1]={...week[1],breakStart:'06:00',breakEnd:'07:00'};
 const db=make();assert.throws(()=>updateProfessionalSchedule(db,'PRO-01',week),/Pausa/);
});
test('profissional atende somente procedimentos habilitados',()=>{
 const db=make();db.professionals[0].procedureIds=['PROC-2'];
 assert.equal(professionalOffers(db,'PRO-01','Limpeza de pele'),true);
 assert.equal(professionalOffers(db,'PRO-01','Peeling'),false);
 assert.throws(()=>createAppointment(db,{...input(db),service:'Peeling'}),/não realiza/);
});
test('salas impedem dupla reserva na mesma hora mesmo com profissionais diferentes',()=>{
 const db=make(),p=input(db);
 const a=createAppointment(db,{...p,roomId:'ROOM-01'});db.appointments.push(a);
 assert.throws(()=>createAppointment(db,{...p,professionalId:'PRO-02',patientId:'P-1002',roomId:'ROOM-01'}),/Sala ocupada/);
 assert.ok(createAppointment(db,{...p,professionalId:'PRO-02',patientId:'P-1002',roomId:'ROOM-02'}));
});
test('sala opcional e regras de sala obrigatória',()=>{
 const db=make();assert.equal(validateRoomBooking(db,{...input(db),roomId:null}),null);
 db.clinicSettings.requireRoom=true;
 assert.throws(()=>createAppointment(db,input(db)),/Selecione uma sala/);
});
test('cadastro de profissionais preserva integração e impede desativação com reserva futura',()=>{
 const db=make();const p=addProfessional(db,{name:'Dra. Nova Pessoa',specialty:'Estética facial',procedureIds:['PROC-2']});
 assert.ok(p.weeklySchedule.length===7);
 const ap=createAppointment(db,{...input(db),professionalId:p.id});db.appointments.push(ap);
 assert.throws(()=>updateProfessional(db,p.id,{name:p.name,specialty:p.specialty,active:false,procedureIds:['PROC-2']}),/agendamentos futuros/);
});
test('salas e equipe fictícia podem ser cadastradas sem criar login',()=>{
 const db=make();const r=addRoom(db,{name:'Sala Nova',kind:'Avaliação'});
 assert.equal(r.active,true);
 const m=addStaffMember(db,{name:'Colaboradora Fictícia',role:'reception'});
 assert.equal(m.professionalId,null);assert.equal('password' in m,false);
 const updated=updateRoom(db,r.id,{name:'Sala Nova Atualizada',kind:'Multiuso',active:true});assert.equal(updated.name,'Sala Nova Atualizada');
});
test('configuração não desliga campos de assinatura obrigatória',()=>{
 const db=make();updateClinicSettings(db,{clinicName:'Essenza Teste',returnDays:21,slotMinutes:15,requireRoom:false,requireSignedPages:false});
 assert.equal(db.clinicSettings.requireSignedPages,true);
});
test('configurar sala obrigatória protege agendamentos legados sem sala',()=>{
 const db=make();db.appointments.push(createAppointment(db,input(db)));
 assert.throws(()=>updateClinicSettings(db,{clinicName:'Essenza Teste',returnDays:21,slotMinutes:15,requireRoom:true}),/agendamentos futuros sem sala/);
});
