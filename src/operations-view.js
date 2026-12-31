import {operationsAlerts,filterOperationsAlerts,ALERT_CATEGORIES,operationsRequestDetail} from './operations-demo.js';
import {availableSlots} from './agenda-pro.js';
import {agendaDuration,agendaTimeOptions} from './agenda-view.js';
import {professionalOffers} from './admin-demo.js';
import {brl} from './stock-demo.js';
import {PORTAL_REQUEST_STATUS} from './portal-demo.js';
import {todayISO} from './domain.js';

const pretty=day=>{if(!day)return 'Não definida';const d=new Date(day+'T12:00:00');return Number.isNaN(d.valueOf())?'Não definida':d.toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'});};
const priorityLabels={high:'Alta',normal:'Normal',info:'Consulta'};
const deadlineLabels={overdue:'Vencido',today:'Hoje',future:'Futuro',none:'Sem prazo'};
const categories=Object.fromEntries(ALERT_CATEGORIES);
export function operationsDashboardNudge(db,{esc,icon,btn}){
 const v=operationsAlerts(db,todayISO());
 return '<div class="ops-dashboard-nudge ops-dashboard-summary">'+icon('activity',19)+'<div><strong>'+
 (v.total?v.total+' pendência(s) em '+v.items.length+' ação(ões)':'Nenhuma pendência em aberto')+'</strong><p>'+
 v.clinical+' clínicas · '+v.administrative+' complementos e recebimentos · '+v.other+' outros alertas</p></div>'+
 btn('Abrir central '+icon('arrow',14),'ops-open','btn btn-primary')+'</div>';
}
export function operationsMarkup(db,ui,{esc,icon,btn,badge}){
 const v=operationsAlerts(db,todayISO()),rows=filterOperationsAlerts(v.items,ui);
 const filter=ui.opsFilter||'all',priority=ui.opsPriority||'all',deadline=ui.opsDeadline||'all';
 const select=(id,label,options,value)=>'<label><span>'+label+'</span><select id="'+id+'">'+
  options.map(([key,name])=>'<option value="'+key+'" '+(key===value?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>';
 const attrs=item=>'data-id="'+esc(item.referenceId)+'"';
 const action=item=>{
  const attr=attrs(item),primary='btn btn-outline';
  if(item.kind==='anamnesis')return btn(item.documentId?'Abrir documento':'Abrir anamnese','ops-open-anamnesis',primary,attr+(item.documentId?' data-document="'+esc(item.documentId)+'"':''));
  switch(item.category){
   case 'clinical':return btn('Abrir atendimento','open-session',primary,attr)+(item.anamnesisPending?btn('Revisar anamnese','ops-open-anamnesis','btn btn-quiet','data-id="'+esc(item.patientId)+'"'):'');
   case 'documents':return btn('Anexar termos','ops-open-docs',primary,attr);
   case 'payment':return btn('Receber / abater','fin-open-payment',primary,attr+' data-kind="'+item.kind+'"');
   case 'requests':return btn(item.kind==='appointment'?'Agendar':'Registrar entrega','ops-fulfill','btn btn-primary',attr)+btn('Não atender','ops-decline','btn btn-quiet',attr);
   case 'stock':return btn('Ver produto','ops-open-stock',primary,attr+' data-channel="'+item.channel+'"');
   case 'expenses':return btn('Registrar pagamento','fin-open-expense-payment',primary,attr);
   case 'communication':return btn('Ver mensagem','ops-open-communication',primary,attr);
   case 'history':return btn('Consultar atendimento','open-session',primary,attr);
   default:return '';
  }
 };
 const glyph={clinical:'clipboard',documents:'file',payment:'wallet',requests:'calendar',stock:'package',expenses:'wallet',communication:'bell',history:'file'};
 const list=rows.map(item=>'<article class="ops-alert-row" data-alert-id="'+esc(item.id)+'">'+
 '<span class="ops-task-icon '+(item.category==='clinical'?'clinical':'docs')+'">'+icon(glyph[item.category],19)+'</span>'+
 '<div class="ops-alert-content"><div class="ops-alert-meta"><span>'+esc(categories[item.category])+'</span>'+
 badge(priorityLabels[item.priority],item.priority==='high'?'amber':'neutral')+badge(item.status,'neutral')+'</div>'+
 '<h3>'+esc(item.title)+'</h3><p>'+esc(item.subtitle)+'</p>'+
 '<ul>'+item.details.map(d=>'<li>'+esc(d)+'</li>').join('')+'</ul>'+
 '<small class="ops-alert-deadline">'+(item.date?esc(deadlineLabels[item.deadline]+' · '+pretty(item.date)):'Sem prazo definido')+'</small></div>'+
 '<div class="ops-alert-actions">'+action(item)+'</div></article>').join('');
 const kpis=[['all','Todas',v.total],['clinical','Clínicas',v.clinical],['administrative','Complementos e recebimentos',v.administrative],['other','Outros alertas',v.other]];
 const cards=kpis.map(([key,label,count])=>'<button class="ops-summary-card '+(filter===key?'active':'')+'" data-action="ops-filter" data-filter="'+key+'" aria-pressed="'+(filter===key)+'"><strong>'+count+'</strong><span>'+label+'</span></button>').join('');
 return '<div class="ops-root ops-consolidated"><div class="ops-heading"><div><span class="eyebrow">ROTINA DA CLÍNICA</span><h1>Central de operações</h1>'+
 '<p>Confira pendências e acesse a ação correspondente.</p></div><div class="ops-heading-actions">'+
 btn('Gerar cenário fictício','ops-seed','btn btn-outline')+btn('Verificar vínculos','ops-audit','btn btn-outline')+
 btn('Abrir portal','ops-open-portal','btn btn-outline')+'</div></div>'+
 '<div class="ops-summary-grid">'+cards+'</div>'+
 '<section class="panel ops-alert-panel"><div class="ops-panel-head"><div><h2>Pendências e alertas</h2><p>Termos assinados e recebimentos não impedem a conclusão clínica. A prioridade operacional não representa urgência médica.</p></div>'+
 badge(v.high+' item(ns) de prioridade alta',v.high?'amber':'green')+'</div>'+
 '<div class="filter-strip ops-alert-filters"><label><span>Buscar</span><input id="ops-query" type="search" value="'+esc(ui.opsQuery||'')+'" placeholder="Paciente, produto, procedimento..." /></label>'+
 select('ops-category','Categoria',[['all','Todas'],['clinical','Clínicas'],['administrative','Complementos e recebimentos'],['other','Outros alertas'],...ALERT_CATEGORIES.filter(x=>x[0]!=='clinical'),['appointment','Portal: agendamentos'],['product','Portal: produtos'],['anamnesis','Anamneses']],filter)+
 select('ops-priority','Prioridade',[['all','Todas'],['high','Alta'],['normal','Normal'],['info','Consulta']],priority)+
 select('ops-deadline','Prazo',[['all','Todos'],['overdue','Vencidos'],['today','Hoje'],['future','Futuros'],['none','Sem prazo']],deadline)+
 btn('Limpar filtros','ops-clear-filters','btn btn-quiet')+'</div>'+
 '<div class="ops-result-count" aria-live="polite">'+rows.reduce((sum,x)=>sum+x.count,0)+' item(ns) em '+rows.length+' ação(ões)</div>'+
 '<div class="ops-alert-list">'+(list||'<div class="ops-empty">'+icon('circleCheck',28)+'<h3>Nenhum item para esses filtros</h3><p>Altere os filtros para consultar outras pendências.</p></div>')+'</div></section></div>';
}
export function operationsAppointmentModal(db,request,{esc,icon},onlyProfessional=null){
 const professional=db.professionals.filter(x=>x.active&&(!onlyProfessional||x.id===onlyProfessional)&&professionalOffers(db,x.id,request.requestedService));
 const professionalId=professional[0]?.id||'';
 const day=request.requestedDate||todayISO();
 const duration=agendaDuration(db.procedures.find(p=>p.active&&p.name===request.requestedService));
 const times=availableSlots(db,{date:day,professionalId,patientId:request.patientId,duration,service:request.requestedService});
 const options=professional.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('');
 const slots=agendaTimeOptions(times,'',esc);
 return '<form id="ops-appointment-form" class="modal-form"><p class="ops-modal-note">A paciente solicitou um horário. A equipe deve selecionar uma profissional e confirmar um horário disponível. Só então será criado o agendamento.</p>'+
 '<input type="hidden" name="requestId" value="'+esc(request.id)+'"/>'+
 '<div class="ops-request-summary"><strong>'+esc(db.patients.find(p=>p.id===request.patientId)?.name||'Paciente')+'</strong>'+
 '<small>'+esc(request.requestedService)+' · Data sugerida: '+pretty(day)+'</small></div>'+
 '<label class="form-field"><span>Profissional *</span><select name="professionalId" id="ops-appointment-prof" required>'+options+'</select></label>'+ 
 '<label class="form-field"><span>Sala '+(db.clinicSettings?.requireRoom?'*':'(opcional)')+'</span><select name="roomId" id="ops-appointment-room" '+(db.clinicSettings?.requireRoom?'required':'')+'><option value="">'+(db.clinicSettings?.requireRoom?'Selecione uma sala':'Sem sala')+'</option>'+db.rooms.filter(x=>x.active).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('')+'</select></label>'+
 '<div class="field-row"><label class="form-field"><span>Data *</span><input type="date" name="date" id="ops-appointment-date" value="'+esc(day)+'" required/></label>'+
 '<label class="form-field"><span>Duração</span><select name="duration" id="ops-appointment-duration">'+Array.from({length:16},(_,i)=>(i+1)*15).map(v=>'<option value="'+v+'" '+(v===duration?'selected':'')+'>'+v+' min</option>').join('')+'</select></label></div>'+
 '<label class="form-field"><span>Horários disponíveis *</span><select name="time" id="ops-appointment-time" required>'+slots+'</select></label>'+
 '<div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Cancelar</button>'+
 '<button type="submit" class="btn btn-primary">'+icon('check',16)+' Confirmar agendamento</button></div></form>';
}
export function operationsProductModal(db,request,{esc,icon}){
 const r=operationsRequestDetail(db,request.id);
 return '<form id="ops-product-form" class="modal-form"><p class="ops-modal-note">Registre a entrega somente depois de confirmar presencialmente o produto e a quantidade. Esta operação gera uma venda fictícia e baixa o estoque para venda; não há cobrança integrada.</p>'+
 '<input type="hidden" name="requestId" value="'+esc(request.id)+'"/>'+
 '<div class="ops-request-summary"><strong>'+esc(r.patientName)+'</strong><small>'+esc(r.productName||'Produto')+' · '+r.quantity+' unidade(s)</small></div>'+
 '<div class="ops-amount"><span>Valor demonstrativo</span><strong>'+esc(brl(r.quantity*r.productPrice))+'</strong></div>'+
 '<label class="ops-check"><input type="checkbox" name="confirmDelivery" value="yes" required/><span>Confirmo a entrega física fictícia para esta paciente.</span></label>'+
 '<div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Cancelar</button>'+
 '<button type="submit" class="btn btn-primary">'+icon('check',16)+' Registrar entrega e venda</button></div></form>';
}
