// V11: Portal da paciente e painel da equipe. Visualização demonstrativa sem autenticação.
import {portalProjection,clinicPortalQueue,PORTAL_REQUEST_STATUS} from './portal-demo.js';
import {portalAnamnesisMarkup} from './anamnesis-view.js';
import {brl} from './stock-demo.js';
const fmtDate=iso=>{if(!iso)return '—';const d=new Date(iso+'T12:00:00');return Number.isNaN(d.getTime())?'—':d.toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'});};
const requestLabel=kind=>kind==='product'?'Produto':'Agendamento';
export function portalPatientMarkup(db,ui,{esc,icon,btn}){
 const id=ui.portalPatientId||db.patients[0]?.id;
 const data=portalProjection(db,id,{today:new Date().toLocaleDateString('sv-SE')});
 const patientNames=db.patients.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===id?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 const next=data.appointments[0];
 const tabs=[['home','Início'],['care','Meu cuidado'],['anamnesis','Anamnese'],['shop','Produtos'],['requests','Solicitações']];
 const active=ui.portalTab||'home';
 const nav=tabs.map(([key,name])=>'<button type="button" data-action="portal-tab" data-tab="'+key+'" class="'+(active===key?'active':'')+'" aria-current="'+(active===key?'page':'false')+'">'+(key==='home'?icon('home',17):key==='care'?icon('heart',17):key==='shop'?icon('bag',17):icon('clipboard',17))+'<span>'+name+'</span></button>').join('');
 const top='<div class="v11-patient-frame"><header class="v11-patient-top"><div class="v11-patient-brand"><span class="v11-brand-flower">✦</span><div><strong>essenza<span>.</span></strong><small>MINHA JORNADA</small></div></div><div class="v11-patient-topright"><span class="v11-demo-pill">DEMONSTRAÇÃO</span><div class="v11-patient-avatar">'+esc(data.patient.firstName.slice(0,1))+'</div></div></header>'+
 '<div class="v11-patient-selector">'+(ui.access?.role==='patient'?'<div class="access-patient-identity">'+esc(data.patient.firstName)+' · Meu portal</div>'+btn('Sair '+icon('logout',14),'logout','btn btn-outline'):'<div><span>Visualizar como paciente fictícia</span><select id="portal-patient-selector">'+patientNames+'</select></div>'+btn('Área da clínica '+icon('arrow',14),'portal-team','btn btn-outline'))+'</div>'+
 '<div class="pwa-slot" data-pwa-slot hidden aria-live="polite"></div><nav class="v11-patient-nav" aria-label="Navegação do portal">'+nav+'</nav><main class="v11-portal-main">';
 const welcome='<section class="v11-welcome"><div><div class="v11-overline">SEU ESPAÇO DE CUIDADO</div><h1>Olá, '+esc(data.patient.firstName)+' <span>✳</span></h1><p>Um lugar especial para acompanhar sua jornada e conversar com a clínica.</p>'+
  '<div class="v11-welcome-actions">'+btn('Solicitar horário '+icon('arrow',17),'portal-appointment','v11-pill-primary')+btn('Explorar produtos','portal-shop','v11-pill-light')+'</div></div>'+
  '<div class="v11-welcome-illustration" aria-hidden="true"><div class="v11-illus-outer"></div><div class="v11-illus-inner"></div><span>✳</span></div></section>';
 const appointment='<section class="v11-card v11-appointment-card"><div class="v11-card-heading"><span>PRÓXIMO ENCONTRO</span>'+icon('calendar',18)+'</div>'+
 (next?'<div class="v11-appt-date">'+esc(fmtDate(next.date))+'</div><h3>'+esc(next.service)+'</h3><p>'+icon('clock',15)+' '+esc(next.time)+' · '+(next.status==='confirmed'?'Confirmado':'Agendado')+'</p><div class="v11-appt-info">Entre em contato com a clínica para remarcar.</div>':
 '<h3>Seu próximo cuidado começa aqui</h3><p>Você ainda não tem um compromisso futuro registrado nesta demonstração.</p>'+btn('Solicitar agendamento','portal-appointment','v11-outline'))+'</section>';
 const plans=data.plans.map(p=>'<article class="v11-plan"><div class="v11-plan-row"><strong>'+esc(p.title)+'</strong><span>'+Math.min(100,p.percent)+'%</span></div><div class="v11-progress"><span style="width:'+Math.min(100,p.percent)+'%"></span></div><small>'+p.completed+' de '+p.totalSessions+' sessões realizadas</small></article>').join('');
 const planCard='<section class="v11-card"><div class="v11-card-heading"><span>MEU ACOMPANHAMENTO</span>'+icon('heart',18)+'</div>'+
 (plans||'<h3>Seu acompanhamento</h3><p class="v11-muted">Nenhum plano foi compartilhado com você nesta demonstração.</p>')+'</section>';
 const guidance=data.guidance.map(g=>'<article class="v11-guidance"><div class="v11-guide-icon">'+icon('file',19)+'</div><div><div class="v11-guide-date">'+esc(new Date(g.publishedAt).toLocaleDateString('pt-BR'))+'</div><h3>'+esc(g.title)+'</h3><p>'+esc(g.body)+'</p></div></article>').join('');
 const guidanceCard='<section class="v11-card v11-guidance-card"><div class="v11-card-heading"><span>ORIENTAÇÕES COMPARTILHADAS</span>'+icon('file',18)+'</div>'+
 (guidance||'<p class="v11-muted">A clínica ainda não liberou orientações para esta paciente.</p>')+'</section>';
 const products=data.products.slice(0,active==='shop'?100:3).map((p,i)=>{
  return '<article class="v11-product"><div class="v11-product-image shade-'+(i%4)+'"><div class="v11-product-bottle">'+icon(p.category==='Descartável'?'layers':'spark',29)+'</div><span>CATÁLOGO FICTÍCIO</span></div>'+
  '<div class="v11-product-copy"><small>'+esc(p.category)+'</small><h3>'+esc(p.name)+'</h3><p>'+esc(p.description||'Item de demonstração.')+'</p><div class="v11-product-footer"><strong>'+esc(brl(p.priceCents))+'</strong>'+
  btn('Solicitar '+icon('arrow',15),'portal-product-request','v11-add-product','data-id="'+esc(p.id)+'"')+'</div></div></article>';
 }).join('');
 const productsCard='<section class="v11-products-section"><div class="v11-section-heading"><div><span>ESCOLHAS PARA O SEU CUIDADO</span><h2>Produtos selecionados</h2></div>'+
 btn('Ver catálogo '+icon('arrow',16),'portal-shop','v11-text-link')+'</div><div class="v11-product-grid">'+(products||'<p>Nenhum produto disponível para solicitação.</p>')+'</div></section>';
 const requests=data.requests.map(r=>{
  const status=PORTAL_REQUEST_STATUS[r.status]||'Pendente';
  return '<article class="v11-request"><span class="v11-request-icon">'+(r.kind==='product'?icon('bag',20):icon('calendar',20))+'</span><div><strong>'+esc(r.title)+'</strong><small>'+
   (r.kind==='product'?'Quantidade: '+r.quantity:esc(r.requestedService||'Consulta')+' · '+fmtDate(r.requestedDate))+
   ' · '+esc(new Date(r.createdAt).toLocaleDateString('pt-BR'))+'</small></div><span class="v11-request-status '+esc(r.status)+'">'+esc(status)+'</span></article>';
 }).join('');
 const requestCard='<section class="v11-card v11-request-card"><div class="v11-section-heading"><div><span>CONTATO COM A CLÍNICA</span><h2>Minhas solicitações</h2></div>'+btn(icon('plus',16)+' Nova solicitação','portal-appointment','v11-text-link')+'</div>'+
 (requests||'<div class="v11-empty-request">'+icon('clipboard',28)+'<h3>Você ainda não solicitou nada</h3><p>Que tal pedir um novo horário ou conhecer nossos produtos demonstrativos?</p></div>')+'</section>';
 const anamCard=data.anamnesisForm?'<section class="v11-card anam-portal-inbox"><div><h2>Anamnese</h2><p>'+ (data.anamnesisForm.status==='received'?'Formulário enviado à clínica.':'A clínica disponibilizou um formulário para você preencher.')+'</p></div>'+btn(data.anamnesisForm.status==='received'?'Ver status':'Preencher formulário','portal-tab','btn btn-primary','data-tab="anamnesis"')+'</section>':'';
 let body;
 if(active==='care')body='<div class="v11-single-title"><span>UM CUIDADO DE CADA VEZ</span><h1>Meu acompanhamento</h1><p>Somente o que a clínica compartilhou especialmente com você.</p></div><div class="v11-care-grid">'+planCard+guidanceCard+'</div>';
 else if(active==='anamnesis')body=portalAnamnesisMarkup(data.anamnesisForm,{esc,icon,btn});
 else if(active==='shop')body='<div class="v11-single-title"><span>CATÁLOGO DA CLÍNICA</span><h1>Escolhas para o seu cuidado</h1><p>Solicite produtos para a clínica analisar. Não há compra ou pagamento online.</p></div>'+productsCard;
 else if(active==='requests')body='<div class="v11-single-title"><span>FICAMOS PERTO DE VOCÊ</span><h1>Minhas solicitações</h1><p>Confira suas solicitações de produtos e agendamento.</p></div>'+requestCard;
 else body=welcome+anamCard+'<div class="v11-overview-grid">'+appointment+planCard+'</div>'+guidanceCard+productsCard;
 const footer='<footer class="v11-patient-footer"><span>essenza. · Exemplo visual de portal</span><span>Nenhum dado real ou pagamento online</span></footer>';
 return top+body+footer+'</main></div>';
}
export function portalTeamMarkup(db,ui,{esc,icon,btn,badge}){
 const pid=ui.portalPatientId||db.patients[0]?.id;
 const options=db.patients.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===pid?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 const patient=db.patients.find(x=>x.id===pid);
 const guidance=db.portalGuidance.filter(x=>x.patientId===pid).slice().reverse();
 const plans=db.treatmentPlans.filter(x=>x.patientId===pid);
 const shared=new Set(db.portalSharedPlans.filter(x=>x.patientId===pid).map(x=>x.planId));
 const queue=clinicPortalQueue(db);
 const entries=queue.map(r=>{
  const p=db.patients.find(x=>x.id===r.patientId);
  const status=PORTAL_REQUEST_STATUS[r.status]||r.status;
  return '<div class="v11-queue-row"><span class="v11-queue-icon">'+icon(r.kind==='product'?'bag':'calendar',19)+'</span><div class="v11-queue-main"><strong>'+esc(r.title)+'</strong><small>'+esc(p?.name||'Paciente')+' · '+(r.kind==='product'?'Qtd. '+r.quantity:esc(r.requestedService||'Procedimento')+' — '+esc(r.requestedDate))+'</small></div>'+
  '<div class="v11-queue-actions">'+badge(status,r.status==='pending'?'amber':r.status==='resolved'?'green':'neutral')+
  (['pending','contacted'].includes(r.status)?btn('Em contato','portal-request-contact','btn btn-quiet','data-id="'+esc(r.id)+'"')+
  btn('Tratar pedido','portal-ops','btn btn-outline','data-id="'+esc(r.id)+'"'):'')+'</div></div>';
 }).join('');
 const planRows=plans.map(p=>'<div class="v11-plan-manage"><div><strong>'+esc(p.title)+'</strong><small>'+p.totalSessions+' sessões planejadas</small></div>'+
 (shared.has(p.id)?btn('Retirar acesso','portal-unshare-plan','btn btn-quiet','data-id="'+esc(p.id)+'"'):
 btn('Compartilhar','portal-share-plan','btn btn-primary','data-id="'+esc(p.id)+'"'))+'</div>').join('');
 const guideRows=guidance.slice(0,4).map(g=>'<div class="v11-guide-manage">'+icon('file',16)+'<div><strong>'+esc(g.title)+'</strong><small>Disponível no portal da paciente</small></div></div>').join('');
 return '<div class="v11-team"><div class="v11-team-head"><div><span class="eyebrow">GESTÃO DO PORTAL · DADOS FICTÍCIOS</span><h1>Portal do Paciente</h1><p>Controle o que fica disponível ao paciente e acompanhe solicitações recebidas.</p></div>'+
 btn(icon('heart',17)+' Prévia do paciente','portal-patient','btn btn-primary')+'</div>'+
 '<div class="v11-team-summary"><div>'+icon('users',21)+'<strong>'+db.patients.length+'</strong><small>Pacientes fictícias</small></div><div>'+icon('file',21)+'<strong>'+db.portalGuidance.length+'</strong><small>Orientações publicadas</small></div><div>'+icon('clipboard',21)+'<strong>'+queue.filter(x=>x.status==='pending').length+'</strong><small>Solicitações pendentes</small></div></div>'+
 '<div class="v11-team-grid"><section class="panel v11-team-card"><div class="v11-team-card-head"><h2>Compartilhamento</h2><p>Selecione uma paciente e libere apenas o conteúdo aprovado.</p></div>'+
 '<div class="v11-team-card-body"><label class="v11-team-patient-label">Paciente<select id="portal-team-patient">'+options+'</select></label><div class="anam-team-link">'+btn('Anamnese desta paciente','ops-open-anamnesis','btn btn-outline','data-id="'+esc(pid)+'"')+'</div><h3>Nova orientação para '+esc(patient?.name.split(' ')[0]||'paciente')+'</h3>'+
 '<form id="portal-guidance-form"><input type="hidden" name="patientId" value="'+esc(pid)+'"/><label>Título<input name="title" required minlength="4" maxlength="100" placeholder="Ex.: Cuidados após a consulta"/></label>'+
 '<label>Conteúdo compartilhado<textarea rows="4" name="body" required minlength="15" maxlength="1000" placeholder="Somente orientações fictícias aprovadas para esta paciente"></textarea></label>'+
 '<button class="btn btn-primary" type="submit">'+icon('check',16)+' Publicar orientação</button></form>'+
 '<div class="v11-team-divider"></div><h3>Planos compartilháveis</h3>'+(planRows||'<p class="v11-muted">Nenhum plano desta paciente.</p>')+
 '<div class="v11-team-divider"></div><h3>Orientações já liberadas</h3>'+(guideRows||'<p class="v11-muted">Nenhuma orientação publicada.</p>')+
 '</div></section><section class="panel v11-team-card"><div class="v11-team-card-head"><h2>Solicitações recebidas</h2><p>Pedidos de contato e produtos. Não há cobrança nem reserva automática.</p></div>'+
 '<div class="v11-queue">'+(entries||'<div class="v11-empty-queue">'+icon('clipboard',28)+'<h3>Caixa de solicitações vazia</h3><p>Use a prévia da paciente para simular pedidos.</p></div>')+'</div>'+
 '</section></div><p class="v11-team-warning">'+icon('info',16)+' A prévia da paciente é exclusiva da equipe demonstrativa. O login simulado não protege os dados no servidor.</p></div>';
}
export function portalRequestModal(db,ui,{esc}){
 const pid=ui.portalPatientId||db.patients[0]?.id;
 if(ui.modal==='portal-product'){
  const p=db.products.find(x=>x.id===ui.portalProductId&&x.active);
  if(!p)return '<p>Produto indisponível.</p>';
  return '<form id="portal-product-form" class="modal-form"><div class="v11-modal-notice">Solicitação fictícia de produto. O estoque não será baixado e não há pagamento.</div>'+
   '<input type="hidden" name="patientId" value="'+esc(pid)+'"/><input type="hidden" name="productId" value="'+esc(p.id)+'"/>'+
   '<div class="v11-modal-product"><strong>'+esc(p.name)+'</strong><span>'+esc(brl(p.priceCents))+'</span></div>'+
   '<label class="form-field"><span>Quantidade</span><input type="number" name="quantity" min="1" max="10" value="1" required/></label>'+
   '<div class="modal-actions"><button type="button" data-action="close-modal" class="btn btn-outline">Cancelar</button><button type="submit" class="btn btn-primary">Enviar solicitação</button></div></form>';
 }
 const services=db.procedures.filter(p=>p.active).map(p=>'<option value="'+esc(p.name)+'">'+esc(p.name)+'</option>').join('');
 const date=new Date();date.setDate(date.getDate()+3);
 const min=date.toLocaleDateString('sv-SE');
 return '<form id="portal-appointment-form" class="modal-form"><div class="v11-modal-notice">Solicitação de contato: a clínica precisará confirmar o horário. Nenhum agendamento é criado automaticamente.</div>'+
 '<input type="hidden" name="patientId" value="'+esc(pid)+'"/>'+
 '<label class="form-field"><span>Procedimento desejado</span><select name="service" required>'+services+'</select></label>'+
 '<label class="form-field"><span>Data preferida</span><input type="date" name="preferredDate" required min="'+min+'" value="'+min+'"/></label>'+
 '<label class="form-field"><span>Observação (opcional)</span><textarea name="notes" rows="3" maxlength="250" placeholder="Mensagem fictícia para a recepção"></textarea></label>'+
 '<div class="modal-actions"><button type="button" data-action="close-modal" class="btn btn-outline">Cancelar</button><button type="submit" class="btn btn-primary">Solicitar horário</button></div></form>';
}
