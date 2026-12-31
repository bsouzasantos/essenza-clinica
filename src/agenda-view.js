import {monthDates,weekStart,datePlus,daySummary,agendaFiltered,availableSlots,suggestedReturns,AGENDA_VIEWS} from './agenda-pro.js';
import {todayISO} from './domain.js';
const DAYS=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
const toDate=date=>new Date(date+'T12:00:00');
const monthLabel=date=>toDate(date).toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
const shortDate=date=>toDate(date).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'});
const dayLabel=date=>toDate(date).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
export function agendaProMarkup(db,ui,{esc,icon,btn,badge,avatar}){
 const date=ui.agendaDate;
 const view=AGENDA_VIEWS.includes(ui.agendaView)?ui.agendaView:'week';
 const prof=ui.agendaProf||'all';
 const pros=db.professionals.filter(x=>x.active);
 const options='<option value="all">Toda a equipe</option>'+pros.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===prof?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 const range=view==='month'?monthDates(date):view==='week'?Array.from({length:7},(_,i)=>datePlus(weekStart(date),i)):[date];
 const start=range[0],end=range[range.length-1];
 const totals=db.appointments.filter(a=>a.date>=start&&a.date<=end&&(prof==='all'||a.professionalId===prof)&&!['cancelled','no_show'].includes(a.status));
 const confirmed=totals.filter(a=>['confirmed','checked_in'].includes(a.status)).length;
 const returns=suggestedReturns(db).filter(s=>s.data.followup>=datePlus(date,-30));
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
   const list=agendaFiltered(db,{date:day,professionalId:prof});
   return '<div class="agenda-v9-daybook"><div class="agenda-v9-daybook-head"><strong>'+esc(toDate(day).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'short'}))+'</strong><span>'+list.filter(x=>!['cancelled','no_show'].includes(x.status)).length+' agendamento(s)</span></div>'+
   (list.length?list.map(booking).join(''):'<p class="agenda-v9-emptyday">Nenhum agendamento neste dia.</p>')+'</div>';
 };
 const weekCards=range.map(d=>{
 const list=agendaFiltered(db,{date:d,professionalId:prof}).filter(x=>!['cancelled','no_show'].includes(x.status));
 return '<button type="button" class="agenda-v9-weekday '+(date===d?'selected':'')+'" data-action="agenda-pick-day" data-date="'+d+'"><small>'+esc(DAYS[(toDate(d).getDay()+6)%7])+'</small><strong>'+toDate(d).getDate()+'</strong><span>'+list.length+' ag.</span></button>';
 }).join('');
 const calendar=view==='month'?'<div class="agenda-v9-calendar"><div class="agenda-v9-weekheads">'+DAYS.map(x=>'<span>'+x+'</span>').join('')+'</div><div class="agenda-v9-monthgrid">'+range.map(dayItem).join('')+'</div></div>':
  view==='week'?'<div class="agenda-v9-weekstrip">'+weekCards+'</div>':'';
 const bookingList=view==='month'?dayBookings(date):view==='day'?dayBookings(date):dayBookings(date);
 const availableProf=prof==='all'?pros[0]?.id:prof;
 const slots=availableProf?availableSlots(db,{date,professionalId:availableProf,duration:60}):[];
 const slotPanel='<section class="panel agenda-v9-sidepanel"><div class="agenda-v9-panel-head"><h3>Horários livres</h3><p>'+esc(pros.find(p=>p.id===availableProf)?.name||'Profissional')+' · '+shortDate(date)+'</p></div>'+
 '<div class="agenda-v9-freegrid">'+(slots.length?slots.slice(0,14).map(x=>'<button type="button" data-action="agenda-book-slot" data-time="'+x+'">'+x+'</button>').join(''):'<p>Sem horários disponíveis nesta data.</p>')+'</div><p class="agenda-v9-sidehint">Disponibilidade conforme a escala individual cadastrada em Administração.</p></section>';
 const returnPanel='<section class="panel agenda-v9-sidepanel"><div class="agenda-v9-panel-head"><h3>Retornos sugeridos</h3><p>Gerados pelas datas registradas ao concluir atendimentos.</p></div>'+
 (returns.length?returns.slice(0,4).map(s=>{
 const pat=db.patients.find(p=>p.id===s.patientId);
 return '<div class="agenda-v9-return"><div><strong>'+esc(pat?.name||'Paciente')+'</strong><small>'+esc(s.service)+' · '+shortDate(s.data.followup)+'</small></div>'+btn('Agendar','agenda-return','btn btn-outline','data-id="'+esc(s.id)+'"')+'</div>';
 }).join(''):'<p class="agenda-v9-emptyreturns">Nenhum retorno pendente. Ao finalizar um atendimento, indique uma data sugerida de retorno.</p>')+'</section>';
 return '<div class="agenda-v9-root">'+
  '<div class="agenda-v9-top"><div><span class="eyebrow">PLANEJAMENTO DA EQUIPE · DEMONSTRAÇÃO</span><h1>Agenda clínica</h1><p>Um calendário completo para organizar horários, profissionais e retornos.</p></div>'+
   '<div class="agenda-v9-topbuttons">'+btn(icon('sliders',16)+' Bloquear horário','agenda-block','btn btn-outline')+btn(icon('plus',17)+' Novo agendamento','new-appointment','btn btn-primary')+'</div></div>'+
 stats+'<div class="panel agenda-v9-main">'+head+calendar+
 '<div class="agenda-v9-bottom"><section class="agenda-v9-bookings"><div class="agenda-v9-subtitle"><div><h2>Atendimentos do dia</h2><p>'+esc(dayLabel(date))+'</p></div><button class="btn btn-quiet" data-action="agenda-today">Hoje</button></div>'+bookingList+'</section>'+
 '<aside class="agenda-v9-side">'+slotPanel+returnPanel+'</aside></div></div></div>';
}
export function agendaAppointmentForm(db,ui,{esc,icon}){
 const pref=ui.agendaPrefill||{},day=pref.date||ui.agendaDate;
 const pId=pref.patientId||ui.patientId||db.patients[0]?.id;
 const proId=pref.professionalId||(ui.agendaProf!=='all'?ui.agendaProf:null)||db.professionals[0]?.id;
 const selectedPro=db.professionals.find(p=>p.id===proId);
 const activeService=db.procedures.find(p=>p.name===pref.service&&p.active&&(!selectedPro?.procedureIds||selectedPro.procedureIds.includes(p.id)))?.name||db.procedures.find(p=>p.active&&(!selectedPro?.procedureIds||selectedPro.procedureIds.includes(p.id)))?.name||'';
 const roomId=pref.roomId||'';
 const professionalOptions=db.professionals.filter(x=>x.active).map(x=>'<option value="'+esc(x.id)+'" '+(x.id===proId?'selected':'')+'>'+esc(x.name)+'</option>').join('');
 const patientOptions=db.patients.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===pId?'selected':'')+'>'+esc(x.name)+'</option>').join('');
 const serviceOptions=db.procedures.filter(x=>x.active&&(!selectedPro?.procedureIds||selectedPro.procedureIds.includes(x.id))).map(x=>'<option value="'+esc(x.name)+'" '+(x.name===activeService?'selected':'')+'>'+esc(x.name)+'</option>').join('');
 const roomOptions='<option value="">'+(db.clinicSettings?.requireRoom?'Escolha uma sala':'Sem sala definida')+'</option>'+db.rooms.filter(x=>x.active).map(x=>'<option value="'+esc(x.id)+'" '+(x.id===roomId?'selected':'')+'>'+esc(x.name)+'</option>').join('');
 const slots=availableSlots(db,{date:day,professionalId:proId,patientId:pId,duration:pref.duration||60,service:activeService||null,roomId:roomId||null});
 const timeOptions=slots.map(x=>'<option value="'+x+'" '+(x===pref.time?'selected':'')+'>'+x+'</option>').join('');
 return '<form id="new-appointment-form" class="modal-form"><div class="agenda-v9-modal-hint">Agendamento fictício · verificação por profissional e horário.</div>'+
 '<label class="form-field"><span>Paciente *</span><select name="patientId" id="agenda-form-patient" required>'+patientOptions+'</select></label>'+
 '<label class="form-field"><span>Profissional *</span><select name="professionalId" id="agenda-form-professional" required>'+professionalOptions+'</select></label>'+
 '<label class="form-field"><span>Procedimento *</span><select name="service" id="agenda-form-service" required>'+serviceOptions+'</select></label>'+ 
 '<label class="form-field"><span>Sala '+(db.clinicSettings?.requireRoom?'*':'(opcional)')+'</span><select id="agenda-form-room" name="roomId" '+(db.clinicSettings?.requireRoom?'required':'')+'>'+roomOptions+'</select></label>'+
 '<div class="field-row"><label class="form-field"><span>Data *</span><input name="date" type="date" id="agenda-form-date" value="'+esc(day)+'" required/></label>'+
 '<label class="form-field"><span>Duração *</span><select name="duration" id="agenda-form-duration">'+[30,45,60,75,90,120].map(n=>'<option value="'+n+'" '+(n===(pref.duration||60)?'selected':'')+'>'+n+' minutos</option>').join('')+'</select></label></div>'+
 '<label class="form-field"><span>Horário disponível *</span><select name="time" id="agenda-form-time" required>'+timeOptions+'</select></label>'+
 (pref.returnFromSessionId?'<input type="hidden" name="returnFromSessionId" value="'+esc(pref.returnFromSessionId)+'"/><div class="agenda-v9-modal-hint">Retorno vinculado ao atendimento concluído.</div>':'')+
 '<div class="modal-actions"><button type="button" data-action="close-modal" class="btn btn-outline">Cancelar</button><button type="submit" class="btn btn-primary">'+icon('check',17)+' Confirmar agendamento</button></div></form>';
}
export function agendaBlockForm(db,date,{esc}){
 return '<form class="modal-form" id="agenda-block-form"><p class="agenda-v9-modal-hint">Exemplo de ausência, reunião ou intervalo da profissional. O bloqueio não poderá coincidir com agendamentos existentes.</p>'+
 '<label class="form-field"><span>Profissional *</span><select name="professionalId" required>'+db.professionals.filter(p=>p.active).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('')+'</select></label>'+
 '<label class="form-field"><span>Data *</span><input name="date" type="date" required value="'+esc(date)+'"/></label>'+
 '<div class="field-row"><label class="form-field"><span>Início *</span><input name="start" type="time" required value="15:00"/></label><label class="form-field"><span>Fim *</span><input name="end" type="time" required value="16:00"/></label></div>'+
 '<label class="form-field"><span>Motivo *</span><input name="reason" required minlength="3" maxlength="100" placeholder="Ex.: Reunião de equipe"/></label>'+
 '<div class="modal-actions"><button class="btn btn-outline" type="button" data-action="close-modal">Cancelar</button><button type="submit" class="btn btn-primary">Bloquear horário</button></div></form>';
}
