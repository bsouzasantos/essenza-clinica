import {operationsOverview,operationsRequestDetail} from './operations-demo.js';
import {availableSlots} from './agenda-pro.js';
import {agendaDuration,agendaTimeOptions} from './agenda-view.js';
import {professionalOffers} from './admin-demo.js';
import {brl} from './stock-demo.js';
import {PORTAL_REQUEST_STATUS} from './portal-demo.js';
import {todayISO} from './domain.js';

const pretty=day=>{if(!day)return 'Não definida';const d=new Date(day+'T12:00:00');return Number.isNaN(d.valueOf())?'Não definida':d.toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'});};
export function operationsMarkup(db,ui,{esc,icon,btn,badge}){
 const v=operationsOverview(db,todayISO()),filter=ui.opsFilter||'all';
 const requests=v.pendingRequests.filter(x=>filter==='all'||x.kind===filter)
  .sort((a,b)=>a.createdAt&&b.createdAt?b.createdAt.localeCompare(a.createdAt):0);
 const status=x=>PORTAL_REQUEST_STATUS[x]||x;
 const navTabs=[['all','Todas',v.pendingRequests.length],['appointment','Agendamentos',v.pendingAppointments.length],['product','Produtos',v.pendingProducts.length]];
 const requestList=requests.map(r=>{
  const p=db.patients.find(x=>x.id===r.patientId);
  const product=db.products.find(x=>x.id===r.productId);
  const when=r.kind==='appointment'?'Data desejada: '+pretty(r.requestedDate):'Quantidade: '+r.quantity+' · '+esc(brl((product?.priceCents||0)*Number(r.quantity||1)));
  return '<article class="ops-request"><div class="ops-request-glyph '+(r.kind==='product'?'shop':'agenda')+'">'+icon(r.kind==='product'?'bag':'calendar',20)+'</div>'+
  '<div class="ops-request-info"><div class="ops-request-eyebrow">'+(r.kind==='product'?'PEDIDO DE PRODUTO':'SOLICITAÇÃO DE HORÁRIO')+
  ' · '+esc(p?.name||'Paciente fictícia')+'</div><h3>'+esc(r.kind==='product'?product?.name||r.title:r.requestedService)+'</h3>'+
  '<p>'+when+'</p><div class="ops-request-state">'+badge(status(r.status),r.status==='contacted'?'neutral':'amber')+'</div></div>'+
  '<div class="ops-request-actions">'+btn(r.kind==='product'?'Registrar entrega':'Agendar','ops-fulfill','btn btn-primary','data-id="'+esc(r.id)+'"')+
  btn('Não atender','ops-decline','btn btn-quiet','data-id="'+esc(r.id)+'"')+'</div></article>';
 }).join('');
 const docs=v.docPending.map(s=>'<div class="ops-task"><span class="ops-task-icon docs">'+icon('file',19)+'</span><div><strong>'+esc(db.patients.find(p=>p.id===s.patientId)?.name||'Paciente')+'</strong>'+
  '<small>'+esc(s.missing.join(', '))+' · Atendimento '+esc(s.service)+'</small></div>'+
  btn('Anexar termos','ops-open-docs','btn btn-outline','data-id="'+esc(s.sessionId)+'"')+'</div>').join('');
 const payList=v.paymentPending.map(s=>'<div class="ops-task"><span class="ops-task-icon stock">'+icon('wallet',19)+
 '</span><div><strong>'+esc(db.patients.find(p=>p.id===s.patientId)?.name||'Paciente')+'</strong>'+
 '<small>Pagamento pendente: '+esc(brl(s.amountCents))+' · '+esc(s.service)+
 (s.status==='completed'?' · Atendimento concluído':'')+'</small></div>'+
 btn('Receber / abater','ops-open-pay','btn btn-outline','data-id="'+esc(s.sessionId)+'"')+'</div>').join('');
 const alertList=[...v.lowInternal.slice(0,3).map(p=>({product:p,channel:'internal'})),...v.lowRetail.slice(0,3).map(p=>({product:p,channel:'retail'}))].map(x=>
 '<div class="ops-task"><span class="ops-task-icon stock">'+icon('package',19)+'</span><div><strong>'+esc(x.product.name)+'</strong><small>Estoque baixo: '+(x.channel==='internal'?'consumo interno':'produtos para venda')+'</small></div>'+
 btn('Estoque','ops-open-stock','btn btn-outline','data-channel="'+x.channel+'"')+'</div>').join('');
 const appointments=v.scheduled.slice(0,3).map(a=>'<div class="ops-timeline-item"><span class="ops-timeline-dot"></span><div><strong>'+esc(db.patients.find(p=>p.id===a.patientId)?.name||'Paciente')+'</strong>'+
 '<small>'+esc(a.service)+' · '+pretty(a.date)+' às '+esc(a.time)+'</small></div>'+
 btn('Agenda','ops-open-agenda','btn btn-quiet','data-date="'+esc(a.date)+'"')+'</div>').join('');
 const workflows=[['calendar','Agenda','Pedido transformado em horário'],['clipboard','Atendimento','Avaliação e procedimento'],['file','Documentos','Assinaturas físicas por página'],['package','Produtos','Consumo e vendas separados'],['heart','Portal','Acompanhamento autorizado']];
 const flow=workflows.map((x,i)=>'<div class="ops-flow-step"><div class="ops-flow-icon">'+icon(x[0],20)+'</div><div><strong>'+x[1]+'</strong><small>'+x[2]+'</small></div><span>'+String(i+1).padStart(2,'0')+'</span></div>').join('');
 const unresolved=v.pendingRequests.length+v.docPending.length+v.paymentPending.length+v.lowInternal.length+v.lowRetail.length;
 return '<div class="ops-root"><div class="ops-heading"><div><span class="eyebrow">INTEGRAÇÃO DE MÓDULOS · DEMONSTRAÇÃO</span>'+
 '<h1>Central de operações</h1><p>Transforme solicitações em ações e acompanhe as pendências de toda a jornada.</p></div>'+
 '<div class="ops-heading-actions">'+btn(icon('plus',16)+' Gerar cenário fictício','ops-seed','btn btn-outline')+
 btn(icon('clipboard',15)+' Verificar vínculos','ops-audit','btn btn-outline')+
 btn('Abrir portal '+icon('arrow',15),'ops-open-portal','btn btn-primary')+'</div></div>'+
 '<div class="ops-hero"><div><div class="ops-hero-overline">'+icon('spark',16)+' ROTINA INTEGRADA</div>'+
 '<h2>Da solicitação ao cuidado, <em>tudo conectado.</em></h2>'+
 '<p>Um único fluxo para recepção, profissional e paciente. A equipe continua responsável por confirmar cada ação.</p>'+
 '<div class="ops-hero-chips"><span>'+icon('circleCheck',14)+' Sem banco nesta etapa</span><span>'+icon('shield',14)+' Apenas dados fictícios</span></div></div>'+
 '<div class="ops-hero-orbit" aria-hidden="true"><div class="ops-orbit-a"></div><div class="ops-orbit-b"></div><div class="ops-orbit-inner">✳</div></div></div>'+
 '<div class="ops-kpis"><div><span class="ops-kpi-icon green">'+icon('clipboard',20)+'</span><strong>'+v.pendingRequests.length+'</strong><small>Solicitações em aberto</small></div>'+
 '<div><span class="ops-kpi-icon peach">'+icon('file',20)+'</span><strong>'+v.docPending.length+'</strong><small>Termos pendentes (inclusive finalizados)</small></div>'+
 '<div><span class="ops-kpi-icon lilac">'+icon('package',20)+'</span><strong>'+(v.lowInternal.length+v.lowRetail.length)+'</strong><small>Alertas de estoque</small></div>'+
 '<div><span class="ops-kpi-icon mint">'+icon('calendar',20)+'</span><strong>'+v.scheduled.length+'</strong><small>Próximos horários</small></div></div>'+
 '<div class="ops-workspace"><section class="ops-primary"><div class="panel ops-request-panel">'+
 '<div class="ops-panel-head"><div><span class="ops-micro">ACOMPANHAMENTO</span><h2>Solicitações do portal</h2><p>Pedidos que aguardam ação da equipe, sem conversão automática.</p></div>'+
 badge(v.pendingRequests.length+' pendente(s)',v.pendingRequests.length?'amber':'green')+'</div>'+
 '<div class="ops-tabs">'+navTabs.map(([key,name,count])=>'<button data-action="ops-filter" data-filter="'+key+'" class="'+(filter===key?'active':'')+'">'+name+' <span>'+count+'</span></button>').join('')+'</div>'+
 '<div class="ops-requests">'+(requestList||'<div class="ops-empty">'+icon('circleCheck',28)+'<h3>Solicitações organizadas</h3><p>Quando a paciente solicitar um produto ou horário, o pedido aparecerá aqui. Para testar, use “Gerar cenário fictício”.</p></div>')+'</div></div>'+
 '<div class="panel ops-priority"><div class="ops-panel-head"><div><span class="ops-micro">COMPLEMENTOS ADMINISTRATIVOS</span><h2>Pendências após o atendimento</h2><p>Termos assinados e recebimentos continuam pendentes, mesmo com o atendimento finalizado.</p></div>'+badge(unresolved+' sinais','neutral')+'</div>'+
 '<div class="ops-priority-list">'+(docs+payList+alertList||'<div class="ops-empty small"><h3>Sem pendências prioritárias.</h3><p>Os módulos continuam disponíveis para consulta.</p></div>')+'</div></div></section>'+
 '<aside class="ops-aside"><section class="panel ops-flow-panel"><div class="ops-side-head"><span class="ops-micro">JORNADA COMPLETA</span><h2>Fluxo integrado</h2></div>'+
 '<div class="ops-flow-list">'+flow+'</div></section>'+
 '<section class="panel ops-schedule"><div class="ops-side-head"><span class="ops-micro">PRÓXIMOS COMPROMISSOS</span><h2>Agenda da clínica</h2></div>'+
 '<div class="ops-timeline">'+(appointments||'<p class="ops-no-appointments">Sem agendamentos futuros.</p>')+'</div>'+
 '<div class="ops-side-footer">'+btn('Ver agenda completa '+icon('arrow',15),'ops-open-agenda','btn btn-outline')+'</div></section>'+
 '<div class="ops-local"><span>'+icon('shield',18)+'</span><div><strong>Simulação local</strong><p>O estado fica neste navegador. Supabase ou outra base será decidido somente na etapa final.</p></div></div></aside></div></div>';
}
export function operationsAppointmentModal(db,request,{esc,icon}){
 const professional=db.professionals.filter(x=>x.active&&professionalOffers(db,x.id,request.requestedService));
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
