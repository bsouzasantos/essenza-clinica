import {communicationsOutbox,previewCommunication,communicationStats} from './communications-demo.js';
import {todayISO} from './domain.js';
const commDate=d=>{if(!d)return '—';const x=new Date(d+'T12:00:00');return Number.isNaN(x.getTime())?'—':x.toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'});};
const commStatus=status=>({pending:'Pendente',copied:'Copiada',sent_manual:'Enviada manualmente',dismissed:'Dispensada'}[status]||status);
export function communicationsPageMarkup(db,ui,{esc,icon,btn,badge}){
 const today=todayISO(),list=communicationsOutbox(db,{today}),stats=communicationStats(db,today);
 const tab=ui.commTab||'queue',filter=ui.commFilter||'pending';
 const visible=list.filter(item=>(!ui.commFocusId||item.id===ui.commFocusId)&&(filter==='all'||filter==='pending'&&['pending','copied'].includes(item.status)||
  filter==='sent'&&item.status==='sent_manual'||filter==='archived'&&item.status==='dismissed'));
 const top='<div class="comm-header"><div><span class="eyebrow">RELACIONAMENTO · MENSAGENS FICTÍCIAS</span>'+
 '<h1>Comunicação da clínica</h1><p>Prepare lembretes, confirmações e retornos. O envio é sempre manual e externo ao protótipo.</p></div>'+
 btn('Abrir agenda '+icon('arrow',16),'comm-open-agenda','btn btn-outline')+'</div>';
 const statsHtml='<div class="comm-stats">'+[
 [icon('bell',19),'Prontas para contato',stats.due], [icon('calendar',19),'Programadas',stats.upcoming],
 [icon('file',19),'Mensagens copiadas',stats.copied],[icon('circleCheck',19),'Marcadas como enviadas',stats.sent]
 ].map(([symbol,name,count])=>'<div><span>'+symbol+'</span><strong>'+count+'</strong><small>'+name+'</small></div>').join('')+'</div>';
 const menu='<nav class="comm-main-tabs">'+[
 ['queue','Fila de mensagens'],['templates','Modelos editáveis']
 ].map(([key,name])=>'<button class="'+(key===tab?'active':'')+'" data-action="comm-tab" data-tab="'+key+'">'+name+'</button>').join('')+'</nav>';
 const channelNotice='<div class="comm-notice">'+icon('shield',18)+
 '<p><strong>Nenhum WhatsApp, SMS ou e-mail será enviado automaticamente.</strong> Copiar mensagem não significa enviá-la. Use a confirmação manual apenas depois de realizar o contato fora do sistema.</p></div>';
 if(tab==='templates'){
  const rows=db.communicationTemplates.map(t=>'<div class="comm-template-row"><div class="comm-template-icon">'+icon('file',19)+'</div>'+
   '<div><strong>'+esc(t.name)+'</strong><p>'+esc(t.body)+'</p></div>'+
   btn('Editar modelo','comm-edit-template','btn btn-outline','data-id="'+esc(t.id)+'"')+'</div>').join('');
  return '<div class="comm-root">'+top+statsHtml+menu+'<section class="panel comm-panel"><div class="comm-panel-head">'+
   '<span class="comm-overline">PERSONALIZAÇÃO</span><h2>Modelos de comunicação</h2>'+
   '<p>Use campos automáticos como {{paciente}}, {{data}}, {{horario}} e {{clinica}}. As mensagens não são enviadas pela plataforma.</p></div>'+
   '<div class="comm-template-list">'+rows+'</div></section>'+channelNotice+'</div>';
 }
 const statusTabs='<div class="comm-filters">'+[
 ['pending','Pendentes'],['all','Todas'],['sent','Enviadas manualmente'],['archived','Dispensadas']
 ].map(([key,name])=>'<button class="'+(filter===key?'active':'')+'" data-action="comm-filter" data-filter="'+key+'">'+name+'</button>').join('')+'</div>';
 const listHtml=visible.map(msg=>{
  const body=previewCommunication(db,msg),due=msg.scheduledFor<=today,applies=msg.status==='pending';
  const status=msg.status==='pending'?(due?'Pronta para contato':'Programada'):commStatus(msg.status);
  return '<article class="comm-message"><div class="comm-message-head"><div class="comm-message-icon">'+
   icon(msg.kind==='reminder'?'bell':msg.kind==='return'?'repeat':'calendar',20)+'</div><div><span class="comm-kind">'+esc(msg.kindLabel)+' · '+esc(msg.patientName)+'</span>'+
   '<h3>'+esc(msg.patientName)+'</h3><small>'+commDate(msg.sourceDate)+(msg.time?' às '+esc(msg.time):'')+' · Preparo previsto '+commDate(msg.scheduledFor)+'</small></div>'+
   badge(status,msg.status==='sent_manual'?'green':applies&&due?'amber':'neutral')+'</div>'+
   '<div class="comm-preview">'+esc(body)+'</div>'+
   '<div class="comm-message-bottom"><span>'+icon('phone',15)+' '+esc(msg.contact||'Telefone não cadastrado')+'</span>'+
   '<div>'+btn('Copiar texto','comm-copy','btn btn-outline','data-id="'+esc(msg.id)+'"')+
   (msg.status!=='sent_manual'&&msg.status!=='dismissed'?btn('Marcar enviado','comm-mark-sent','btn btn-primary','data-id="'+esc(msg.id)+'"'):'')+
   (msg.status!=='dismissed'&&msg.status!=='sent_manual'?btn('Dispensar','comm-dismiss','btn btn-quiet','data-id="'+esc(msg.id)+'"'):'')+'</div></div></article>';
 }).join('');
 return '<div class="comm-root">'+top+statsHtml+menu+'<section class="panel comm-panel">'+
 '<div class="comm-panel-head"><span class="comm-overline">FILA DE CONTATOS</span><h2>Mensagens sugeridas</h2>'+
 '<p>Geradas a partir de agendamentos e datas de retorno. A equipe decide se e quando fará contato.</p></div>'+
 statusTabs+(ui.commFocusId?'<div class="comm-notice">'+btn('Ver todas as mensagens','comm-filter','btn btn-outline','data-filter="all"')+'</div>':'')+'<div class="comm-list">'+(listHtml||'<div class="comm-empty">'+icon('circleCheck',29)+
 '<h3>Nenhuma mensagem neste filtro</h3><p>As sugestões aparecem quando há agendamentos futuros ou retornos registrados.</p></div>')+'</div></section>'+
 channelNotice+'</div>';
}
export function communicationsTemplateModal(db,templateId,{esc,icon}){
 const tpl=db.communicationTemplates.find(t=>t.id===templateId);
 if(!tpl)return '<p>Modelo não encontrado.</p>';
 return '<form id="comm-template-form" class="modal-form">'+
 '<input type="hidden" name="templateId" value="'+esc(tpl.id)+'"/>'+
 '<div class="comm-hint">Edite somente modelos fictícios. Campos automáticos disponíveis: {{paciente}}, {{nome_completo}}, {{clinica}}, {{data}}, {{horario}}, {{procedimento}}.</div>'+
 '<label class="form-field"><span>Nome do modelo *</span><input name="name" minlength="4" maxlength="100" required value="'+esc(tpl.name)+'"/></label>'+
 '<label class="form-field"><span>Texto da mensagem *</span><textarea name="body" minlength="20" maxlength="700" rows="7" required>'+esc(tpl.body)+'</textarea></label>'+
 '<div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Cancelar</button>'+
 '<button type="submit" class="btn btn-primary">'+icon('check',16)+' Salvar modelo</button></div></form>';
}
