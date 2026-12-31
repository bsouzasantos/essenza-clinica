import {monthDates,weekStart,datePlus,daySummary,agendaFiltered,availableSlots,suggestedReturns,AGENDA_VIEWS} from './agenda-pro.js';
import {todayISO,matchesSearch} from './domain.js';
const DAYS=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
const toDate=date=>new Date(date+'T12:00:00');
const monthLabel=date=>toDate(date).toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
const shortDate=date=>toDate(date).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'});
const dayLabel=date=>toDate(date).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
export function agendaProMarkup(db,ui,{esc,icon,btn,badge,avatar}){
 const date=ui.agendaDate;
 const view=AGENDA_VIEWS.includes(ui.agendaView)?ui.agendaView:'week';
 const pros=db.professionals.filter(x=>x.active&&(!ui.agendaOwnProfessional||x.id===ui.agendaOwnProfessional));
 const prof=ui.agendaOwnProfessional|| (pros.some(p=>p.id===ui.agendaProf)?ui.agendaProf:'all');
 const options=(ui.agendaOwnProfessional?'':'<option value="all" '+(prof==='all'?'selected':'')+'>Toda a equipe</option>')+pros.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===prof?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 const range=view==='month'?monthDates(date):view==='week'?Array.from({length:7},(_,i)=>datePlus(weekStart(date),i)):[date];
 const start=range[0],end=range[range.length-1];
 const totals=db.appointments.filter(a=>a.date>=start&&a.date<=end&&(prof==='all'||a.professionalId===prof)&&!['cancelled','no_show'].includes(a.status));
 const confirmed=totals.filter(a=>['confirmed','checked_in'].includes(a.status)).length;
 const returns=suggestedReturns(db).filter(s=>(!ui.agendaOwnProfessional||s.professionalId===ui.agendaOwnProfessional)&&s.data.followup>=datePlus(date,-30));
 const stats='<div class="agenda-v9-stats"><div><span class="stat-dot green"></span><strong>'+totals.length+'</strong><small>agendamentos</small></div><div><span class="stat-dot lavender"></span><strong>'+confirmed+'</strong><small>confirmados</small></div><div><span class="stat-dot peach"></span><strong>'+returns.length+'</strong><small>retornos sugeridos</small></div></div>';
 const head='<div class="agenda-v9-tools"><div class="agenda-v9-picker">'+
 '<button data-action="agenda-prev" aria-label="Período anterior">'+icon('back',17)+'</button>'+
 '<div><span>PERÍODO SELECIONADO</span><strong>'+esc(view==='month'?monthLabel(date):view==='week'?(shortDate(start)+' — '+shortDate(end)):dayLabel(date))+'</strong></div>'+
 '<button data-action="agenda-next" aria-label="Próximo período">'+icon('arrow',17)+'</button></div>'+
 '<div class="agenda-v9-filter"><label for="agenda-pro-filter">Profissional</label><select id="agenda-pro-filter">'+options+'</select></div>'+
 '<div class="agenda-v9-views" role="group" aria-label="Visualização da agenda">'+
 [['month','Mês'],['week','Semana'],['day','Dia']].map(([k,l])=>'<button data-action="agenda-view" data-view="'+k+'" class="'+(view===k?'selected':'')+'">'+l+'</button>').join('')+'</div></div>';
 const dayItem=(d)=>{
  const summary=daySummary(db,d,prof),selected=d===date;
  const isToday=d===todayISO();
  return '<button type="button" data-action="agenda-pick-day" data-date="'+d+'" class="agenda-v9-day '+(selected?'active ':'')+(isToday?'today ':'')+
   (d.slice(0,7)!==date.slice(0,7)?'other-month':'')+'"><span>'+toDate(d).getDate()+'</span>'+
   (summary.total?'<strong>'+summary.total+'</strong>':'')+
   (summary.returns?'<i class="agenda-v9-returndot"></i>':'')+'</button>';
 };
 const booking=(a)=>{
  const pat=db.patients.find(p=>p.id===a.patientId),pr=db.professionals.find(p=>p.id===a.professionalId);
  const linked=(db.sessions||[]).find(s=>s.appointmentId===a.id&&['in_progress','paused'].includes(s.status));
  const kind=a.kind==='return'?'<span class="v9-tag return">Retorno</span>':'';
  const label=linked&&a.status!=='checked_in'?'Atendimento aberto':a.status==='confirmed'?'Confirmado':a.status==='checked_in'?'Presente':a.status==='cancelled'?'Cancelado':a.status==='no_show'?'Não compareceu':a.status==='completed'?'Finalizado':'Agendado';
  return '<article class="agenda-v9-appointment '+(['cancelled','no_show'].includes(a.status)?'muted':'')+'">'+
   '<div class="agenda-v9-appointment-time"><strong>'+esc(a.time)+'</strong><small>'+a.duration+' min</small></div>'+
   '<div class="agenda-v9-appointment-person">'+avatar(pat,'small')+'<div><strong>'+esc(pat?.name||'Paciente')+'</strong><span>'+esc(a.service)+'</span><small>'+esc(pr?.name||'Profissional')+(a.roomId?' · '+esc(db.rooms.find(r=>r.id===a.roomId)?.name||'Sala'):'')+'</small></div></div>'+
   '<div class="agenda-v9-appointment-last">'+kind+'<span class="v9-tag status-'+esc(a.status)+'">'+label+'</span>'+
   '<div class="agenda-v9-actions">'+(!linked&&a.status==='scheduled'?btn('Confirmar','agenda-confirm','btn btn-quiet','data-id="'+esc(a.id)+'"'):'')+
   (!linked&&['scheduled','confirmed'].includes(a.status)?btn('Cancelar','agenda-cancel','btn btn-quiet','data-id="'+esc(a.id)+'"'):'')+
   (!['cancelled','no_show'].includes(a.status)?btn(icon('chevron',17),'start-appointment','btn btn-outline','data-id="'+esc(a.id)+'"'):'')+
   '</div></div></article>';
 };
 const dayBookings=(day)=>{
   const all=agendaFiltered(db,{date:day,professionalId:prof});
   const list=all.filter(a=>(!ui.agendaStatus||ui.agendaStatus==='all'||a.status===ui.agendaStatus)&&matchesSearch(ui.agendaQuery,db.patients.find(p=>p.id===a.patientId)?.name,a.service));

   return '<div class="agenda-v9-daybook"><div class="agenda-v9-daybook-head"><strong>'+esc(toDate(day).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'short'}))+'</strong><span>'+list.length+' de '+all.length+' agendamento(s)</span></div>'+
   (list.length?list.map(booking).join(''):'<p class="agenda-v9-emptyday">Nenhum agendamento para os filtros selecionados.</p>')+'</div>';
 };
 const weekCards=range.map(d=>{
 const list=agendaFiltered(db,{date:d,professionalId:prof}).filter(x=>!['cancelled','no_show'].includes(x.status));
 return '<button type="button" class="agenda-v9-weekday '+(date===d?'selected':'')+'" data-action="agenda-pick-day" data-date="'+d+'"><small>'+esc(DAYS[(toDate(d).getDay()+6)%7])+'</small><strong>'+toDate(d).getDate()+'</strong><span>'+list.length+' ag.</span></button>';
 }).join('');
 const calendar=view==='month'?'<div class="agenda-v9-calendar"><div class="agenda-v9-weekheads">'+DAYS.map(x=>'<span>'+x+'</span>').join('')+'</div><div class="agenda-v9-monthgrid">'+range.map(dayItem).join('')+'</div></div>':
  view==='week'?'<div class="agenda-v9-weekstrip">'+weekCards+'</div>':'';
 const bookingList=view==='month'?dayBookings(date):view==='day'?dayBookings(date):dayBookings(date);
 const slotPros=prof==='all'?pros:pros.filter(p=>p.id===prof);
 const slotPanel='<section class="panel agenda-v9-sidepanel"><div class="agenda-v9-panel-head"><h3>Horários livres</h3><p>'+shortDate(date)+' · 60 min por horário</p></div>'+
 (db.clinicSettings?.requireRoom?'<p class="agenda-v9-sidehint">A clínica exige sala. Selecione profissional e sala em Novo agendamento para consultar horários.</p>':
  slotPros.map(pro=>{
   const slots=availableSlots(db,{date,professionalId:pro.id,duration:60});
   return '<div class="agenda-slot-group"><strong>'+esc(pro.name)+'</strong><div class="agenda-v9-freegrid">'+
    (slots.length?slots.slice(0,14).map(x=>'<button type="button" data-action="agenda-book-slot" data-professional="'+esc(pro.id)+'" data-time="'+x+'" data-date="'+esc(date)+'" data-duration="60">'+x+'</button>').join(''):'<p>Sem horários disponíveis.</p>')+
    '</div></div>';
  }).join('')||'<p class="agenda-v9-sidehint">Nenhuma profissional ativa.</p>')+'</section>';
 const dayFilters='<div class="filter-strip agenda-day-filters"><label class="filter-search"><span>Buscar</span><input id="agenda-query" type="search" aria-label="Buscar paciente ou procedimento" value="'+esc(ui.agendaQuery||'')+'" placeholder="Paciente ou procedimento"/></label>'+
 '<label><span>Situação</span><select id="agenda-status">'+[['all','Todas'],['scheduled','Agendado'],['confirmed','Confirmado'],['checked_in','Presente'],['completed','Finalizado'],['cancelled','Cancelado'],['no_show','Não compareceu']].map(([key,label])=>'<option value="'+key+'" '+((ui.agendaStatus||'all')===key?'selected':'')+'>'+label+'</option>').join('')+'</select></label></div>';
 const returnPanel='<section class="panel agenda-v9-sidepanel"><div class="agenda-v9-panel-head"><h3>Retornos sugeridos</h3><p>Gerados pelas datas registradas ao concluir atendimentos.</p></div>'+
 (returns.length?returns.slice(0,4).map(s=>{
 const pat=db.patients.find(p=>p.id===s.patientId);
 return '<div class="agenda-v9-return"><div><strong>'+esc(pat?.name||'Paciente')+'</strong><small>'+esc(s.service)+' · '+shortDate(s.data.followup)+'</small></div>'+btn('Agendar','agenda-return','btn btn-outline','data-id="'+esc(s.id)+'"')+'</div>';
 }).join(''):'<p class="agenda-v9-emptyreturns">Nenhum retorno pendente. Ao finalizar um atendimento, indique uma data sugerida de retorno.</p>')+'</section>';
 return '<div class="agenda-v9-root">'+
  '<div class="agenda-v9-top"><div><span class="eyebrow">PLANEJAMENTO DA EQUIPE · DEMONSTRAÇÃO</span><h1>Agenda clínica</h1><p>Um calendário completo para organizar horários, profissionais e retornos.</p></div>'+
   '<div class="agenda-v9-topbuttons">'+btn(icon('sliders',16)+' Bloquear horário','agenda-block','btn btn-outline')+btn(icon('plus',17)+' Novo agendamento','new-appointment','btn btn-primary')+'</div></div>'+
 stats+'<div class="panel agenda-v9-main">'+head+calendar+
 '<div class="agenda-v9-bottom"><section class="agenda-v9-bookings"><div class="agenda-v9-subtitle"><div><h2>Atendimentos do dia</h2><p>'+esc(dayLabel(date))+'</p></div><button class="btn btn-quiet" data-action="agenda-today">Hoje</button></div>'+dayFilters+bookingList+'</section>'+
 '<aside class="agenda-v9-side">'+slotPanel+returnPanel+'</aside></div></div></div>';
}
export function agendaServices(db,professionalId){
 const pro=db.professionals.find(p=>p.id===professionalId&&p.active);
 return pro?db.procedures.filter(p=>p.active&&(!Array.isArray(pro.procedureIds)||pro.procedureIds.includes(p.id))):[];
}
export function agendaDuration(service,preferred){
 const valid=n=>Number.isInteger(n)&&n>=15&&n<=240&&n%15===0;
 const explicit=Number(preferred),standard=Number(service?.duration);
 return valid(explicit)?explicit:valid(standard)?standard:60;
}
export function agendaTimeOptions(slots,previous='',esc=String){
 const selected=slots.includes(previous)?previous:'';
 return '<option value="" '+(!selected?'selected':'')+' disabled>'+(slots.length?'Selecione um horário':'Sem horários disponíveis')+'</option>'+
  slots.map(x=>'<option value="'+esc(x)+'" '+(x===selected?'selected':'')+'>'+esc(x)+'</option>').join('');
}
export function agendaSlotCandidates(db,{date,professionalId,patientId,duration,service,roomId}){
 if(!professionalId||!service||(db.clinicSettings?.requireRoom&&!roomId))return [];
 return availableSlots(db,{date,professionalId,patientId:patientId||null,duration:Number(duration),service,roomId:roomId||null});
}
export function agendaAppointmentForm(db,ui,{esc,icon}){
 const pref=ui.agendaPrefill||{},day=pref.date||ui.agendaDate;
 const pId=db.patients.some(p=>p.id===pref.patientId)?pref.patientId:'';
 const pros=db.professionals.filter(p=>p.active&&(!ui.agendaEditProfessional||p.id===ui.agendaEditProfessional));
 const requested=ui.agendaEditProfessional||pref.professionalId||(ui.agendaProf!=='all'?ui.agendaProf:null);
 const selectedPro=pros.find(p=>p.id===requested&&(!pref.service||agendaServices(db,p.id).some(s=>s.name===pref.service)))||
  (pref.service?pros.find(p=>agendaServices(db,p.id).some(s=>s.name===pref.service)):null)||pros[0];
 const proId=selectedPro?.id||'';
 const choices=agendaServices(db,proId);
 const selectedService=choices.find(p=>p.name===pref.service)||(!pref.service?choices[0]:null);
 const activeService=selectedService?.name||'';
 const duration=agendaDuration(selectedService,pref.duration);
 const roomId=db.rooms.some(r=>r.id===pref.roomId&&r.active)?pref.roomId:'';
 const professionalOptions=(pros.length?'':'<option value="">Nenhuma profissional ativa</option>')+pros.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===proId?'selected':'')+'>'+esc(x.name)+'</option>').join('');
 const patientOptions='<option value="" '+(!pId?'selected':'')+' disabled>Selecione uma paciente</option>'+db.patients.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===pId?'selected':'')+'>'+esc(x.name)+'</option>').join('');
 const serviceOptions='<option value="" '+(!activeService?'selected':'')+' disabled>Selecione um procedimento</option>'+choices.map(x=>'<option value="'+esc(x.name)+'" '+(x.name===activeService?'selected':'')+'>'+esc(x.name)+'</option>').join('');
 const roomOptions='<option value="">'+(db.clinicSettings?.requireRoom?'Escolha uma sala':'Sem sala definida')+'</option>'+db.rooms.filter(x=>x.active).map(x=>'<option value="'+esc(x.id)+'" '+(x.id===roomId?'selected':'')+'>'+esc(x.name)+'</option>').join('');
 const slots=agendaSlotCandidates(db,{date:day,professionalId:proId,patientId:pId,duration,service:activeService,roomId});
 return '<form id="new-appointment-form" class="modal-form"><div class="agenda-v9-modal-hint">A disponibilidade é atualizada conforme paciente, profissional e procedimento.</div>'+
 '<label class="form-field"><span>Paciente *</span><select name="patientId" id="agenda-form-patient" required>'+patientOptions+'</select></label>'+
 '<label class="form-field"><span>Profissional *</span><select name="professionalId" id="agenda-form-professional" required>'+professionalOptions+'</select></label>'+
 '<label class="form-field"><span>Procedimento *</span><select name="service" id="agenda-form-service" required>'+serviceOptions+'</select></label>'+
 '<label class="form-field"><span>Sala '+(db.clinicSettings?.requireRoom?'*':'(opcional)')+'</span><select id="agenda-form-room" name="roomId" '+(db.clinicSettings?.requireRoom?'required':'')+'>'+roomOptions+'</select></label>'+
 '<div class="field-row"><label class="form-field"><span>Data *</span><input name="date" type="date" id="agenda-form-date" value="'+esc(day)+'" required/></label>'+
 '<label class="form-field"><span>Duração (min) *</span><select name="duration" id="agenda-form-duration" required>'+Array.from({length:16},(_,i)=>(i+1)*15).map(n=>'<option value="'+n+'" '+(n===duration?'selected':'')+'>'+n+' min</option>').join('')+'</select></label></div>'+
 '<label class="form-field"><span>Horário disponível *</span><select name="time" id="agenda-form-time" aria-describedby="agenda-time-hint" required>'+agendaTimeOptions(slots,pref.time,esc)+'</select><small id="agenda-time-hint" class="form-inline-hint" aria-live="polite">'+(slots.length?slots.length+' horário(s) disponível(is).':'Ajuste os campos para encontrar horários.')+'</small></label>'+
 (pref.returnFromSessionId?'<input type="hidden" name="returnFromSessionId" value="'+esc(pref.returnFromSessionId)+'"/><div class="agenda-v9-modal-hint">Retorno vinculado ao atendimento concluído.</div>':'')+
 '<div class="modal-actions"><button type="button" data-action="close-modal" class="btn btn-outline">Cancelar</button><button type="submit" class="btn btn-primary">'+icon('check',17)+' Agendar</button></div></form>';
}
export function agendaBlockForm(db,date,{esc},professionalId=null,onlyProfessional=null){
 return '<form class="modal-form" id="agenda-block-form"><p class="agenda-v9-modal-hint">Exemplo de ausência, reunião ou intervalo da profissional. O bloqueio não poderá coincidir com agendamentos existentes.</p>'+
 '<label class="form-field"><span>Profissional *</span><select name="professionalId" required>'+db.professionals.filter(p=>p.active&&(!onlyProfessional||p.id===onlyProfessional)).map(p=>'<option value="'+esc(p.id)+'" '+(p.id===professionalId?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label>'+
 '<label class="form-field"><span>Data *</span><input name="date" type="date" required value="'+esc(date)+'"/></label>'+
 '<div class="field-row"><label class="form-field"><span>Início *</span><input name="start" type="time" required value="15:00"/></label><label class="form-field"><span>Fim *</span><input name="end" type="time" required value="16:00"/></label></div>'+
 '<label class="form-field"><span>Motivo *</span><input name="reason" required minlength="3" maxlength="100" placeholder="Ex.: Reunião de equipe"/></label>'+
 '<div class="modal-actions"><button class="btn btn-outline" type="button" data-action="close-modal">Cancelar</button><button type="submit" class="btn btn-primary">Bloquear horário</button></div></form>';
}
