// Visualização da anamnese fictícia. Recebe dados e helpers, não acessa backend.
import {anamnesisWorkflowStatus} from './anamnesis-demo.js';
function anamFields(qs,answers,esc){
 const sections=[...new Set(qs.map(q=>q.section))];
 return sections.map(section=>'<fieldset class="anam-section"><legend>'+esc(section)+'</legend>'+qs.filter(q=>q.section===section).map(q=>{
   const v=answers?.[q.id]||'',label='<span>'+esc(q.label)+(q.required?' <em>*</em>':'')+'</span>';
   if(q.type==='yesno')return '<label class="form-field">'+label+'<select name="ans:'+esc(q.id)+'"><option value="">Não informado</option><option value="yes" '+(v==='yes'?'selected':'')+'>Sim</option><option value="no" '+(v==='no'?'selected':'')+'>Não</option></select></label>';
   return '<label class="form-field">'+label+'<textarea rows="3" name="ans:'+esc(q.id)+'" maxlength="1500" placeholder="Descreva apenas dados fictícios...">'+esc(v)+'</textarea></label>';
 }).join('')+'</fieldset>').join('');
}
const anamAnswer=(q,answers)=>q.type==='yesno'?(answers?.[q.id]==='yes'?'Sim':answers?.[q.id]==='no'?'Não':'Não informado'):answers?.[q.id]||'Não informado';
const anamDate=v=>v?new Date(v).toLocaleString('pt-BR'):'—';
export function portalAnamnesisMarkup(form,{esc,icon,btn}){
 if(!form)return '<section class="v11-card anam-portal-card"><h2>Anamnese</h2><p>A clínica ainda não disponibilizou um formulário para você.</p></section>';
 if(form.status==='received')return '<section class="v11-card anam-portal-card"><h2>'+icon('circleCheck',22)+' Formulário recebido</h2><p>Enviado em '+esc(anamDate(form.submittedAt))+'. A equipe vai conferir as respostas. A assinatura será feita presencialmente.</p></section>';
 return '<section class="v11-card anam-portal-card"><h2>Preencha sua anamnese</h2><p>Responda às perguntas da clínica. Você pode salvar um rascunho e continuar depois. Preencha apenas informações fictícias nesta demonstração.</p><form id="portal-anamnesis-form" class="anam-form"><input type="hidden" name="requestId" value="'+esc(form.id)+'" />'+anamFields(form.questions,form.answers,esc)+'<div class="anam-actions anam-portal-actions"><button type="submit" value="draft" class="btn btn-outline">'+icon('save',16)+' Salvar rascunho</button><button type="submit" value="send" class="btn btn-primary">Enviar à clínica '+icon('arrow',16)+'</button></div></form></section>';
}
export function anamnesisDocumentModal(db,defaultProfessionalId,{esc}){
 return '<form id="anamnesis-document-form" class="modal-form"><p>Será gerada uma cópia imutável da versão revisada com assinatura física em todas as páginas.</p><label class="form-field"><span>Profissional responsável *</span><select name="professionalId" required><option value="">Selecione</option>'+ (db.professionals||[]).filter(p=>p.active).map(p=>'<option value="'+esc(p.id)+'" '+(p.id===defaultProfessionalId?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label><div class="modal-actions"><button type="button" data-action="close-modal" class="btn btn-outline">Cancelar</button><button type="submit" class="btn btn-primary">Gerar anamnese</button></div></form>';
}
export function anamnesisMarkup(db,p,{esc,icon,badge,btn,getRecord,getStatus}){
 const qs=db.anamnesisTemplate,record=getRecord(db,p.id),status=getStatus(db,p.id),wf=anamnesisWorkflowStatus(db,p.id),req=wf.request;
 const fields=anamFields(qs,record?.answers,esc);
 const open=req&&['sent','draft'].includes(req.status);
 const conflict=!!status.awaitingResolution;
 const received=(db.anamnesisRequests||[]).filter(r=>r.patientId===p.id&&r.status==='received');
 const original=received.slice().reverse().map(r=>'<details class="anam-original"><summary>Respostas originais · '+esc(anamDate(r.submittedAt))+'</summary><dl>'+r.questions.map(q=>'<dt>'+esc(q.label)+'</dt><dd>'+esc(anamAnswer(q,r.submittedAnswers))+'</dd>').join('')+'</dl></details>').join('');
 const history=(record?.history||[]).slice().reverse().map(r=>'<details class="anam-original"><summary>Versão '+r.version+' · '+esc(anamDate(r.updatedAt))+'</summary><dl>'+Object.entries(r.answers||{}).map(([id,v])=>{const q=(r.reviewedQuestions||qs).find(q=>q.id===id)||{id,label:id};return '<dt>'+esc(q.label)+'</dt><dd>'+esc(anamAnswer(q,r.answers))+'</dd>'}).join('')+'</dl></details>').join('');
 const workflow='<section class="panel anam-workflow"><div class="panel-head"><div><h2>Anamnese compartilhada</h2><p>Envie o formulário ao portal ou preencha diretamente nesta ficha.</p></div>'+badge(wf.label,wf.state==='archived'?'green':'amber')+'</div><div class="anam-workflow-actions">'+
 (open?btn('Retirar formulário','anam-withdraw','btn btn-quiet','data-id="'+esc(req.id)+'"')+btn('Ver portal da paciente','anam-preview-portal','btn btn-outline'):
 conflict?'':btn(received.length||record?'Disponibilizar novo formulário':'Enviar formulário ao portal','anam-send','btn btn-outline'))+
 (status.reviewed?wf.doc?btn(wf.doc.status==='archived'?'Ver anamnese arquivada':'Imprimir / anexar assinada','anam-open-document','btn btn-primary','data-id="'+esc(wf.doc.id)+'"'):btn('Gerar documento para assinatura','anam-generate-document','btn btn-primary'):'')+'</div>'+
 (conflict?'<div class="anam-conflict" role="alert"><strong>Formulário recebido após uma alteração profissional.</strong><p>Confira as respostas originais abaixo. Escolha qual fonte usar como base antes de revisar. As duas ficam no histórico.</p><div class="anam-workflow-actions">'+btn('Incorporar respostas recebidas','anam-resolve','btn btn-primary','data-id="'+esc(req.id)+'" data-decision="apply"')+btn('Manter ficha profissional','anam-resolve','btn btn-outline','data-id="'+esc(req.id)+'" data-decision="keep"')+'</div></div>':'')+
 (original?'<div class="anam-history"><h3>Formulários recebidos da paciente</h3>'+original+'</div>':'')+(history?'<div class="anam-history"><h3>Versões anteriores da ficha</h3>'+history+'</div>':'')+'</section>';
 return workflow+'<div class="anam-layout"><section class="panel anam-main"><div class="panel-head"><div><div class="eyebrow">REGISTRO DE AVALIAÇÃO · DEMONSTRAÇÃO</div><h2>Anamnese da paciente</h2><p>Preencha, salve e confirme a revisão. Alterações posteriores exigem nova conferência.</p></div></div>'+
  '<div class="anam-progress"><div><strong>'+status.answered+' de '+status.total+'</strong><span> respostas obrigatórias preenchidas</span></div>'+badge(status.reviewed?'Revisada':record?'Rascunho':'Não iniciada',status.reviewed?'green':'amber')+'</div>'+
  '<form id="anamnesis-form" class="anam-form">'+fields+'<div class="anam-actions"><span>'+icon('save',15)+' Respostas fictícias ficam somente neste navegador.</span><button type="submit" class="btn btn-primary">'+icon('save',17)+' Salvar respostas</button></div></form></section>'+
  '<aside class="anam-aside"><section class="panel anam-aside-panel"><div class="context-heading"><span>CONFERÊNCIA PROFISSIONAL</span>'+icon('clipboard',17)+'</div>'+
  '<p>'+(status.reviewed?'Ficha demonstrativa conferida.':status.awaitingResolution?'Resolva o formulário recebido antes de confirmar.':status.missing.length?'Preencha as perguntas obrigatórias antes de confirmar a revisão.':'As perguntas obrigatórias estão respondidas. Confira antes de confirmar.')+'</p>'+
  (status.missing.length?'<div class="anam-pending">'+status.missing.map(v=>'<div>'+icon('warning',14)+' '+esc(v)+'</div>').join('')+'</div>':'')+
  '<button type="button" class="btn btn-outline anam-review-button" data-action="review-anamnesis" '+(status.reviewed||status.missing.length||status.awaitingResolution?'disabled':'')+'>'+icon('circleCheck',17)+' Confirmar revisão</button>'+
  (status.reviewedAt?'<small>Revisada em '+esc(new Date(status.reviewedAt).toLocaleString('pt-BR'))+'</small>':'<small>Revisão demonstrativa não substitui assinatura ou consentimento.</small>')+
  '</section><section class="panel anam-aside-panel"><div class="context-heading"><span>PERSONALIZAÇÃO</span>'+icon('sliders',17)+'</div><p>Acrescente perguntas ao formulário. As alterações também serão exibidas nas demais fichas demonstrativas.</p>'+
  btn(icon('plus',15)+' Adicionar pergunta','add-anamnesis-question','btn btn-quiet')+
  '</section></aside></div>';
}
export function encounterAnamnesisNotice(db,patientId,{getStatus,icon,btn}){
 const status=getStatus(db,patientId);
 return '<div class="anam-encounter-notice"><div class="anam-encounter-icon">'+icon('clipboard',22)+'</div><div><strong>Anamnese da paciente</strong><p>'+(status.reviewed?'Revisada · '+status.answered+'/'+status.total+' respostas obrigatórias':status.answered+'/'+status.total+' respostas obrigatórias · revisão pendente')+'</p></div>'+btn('Abrir anamnese '+icon('arrow',15),'open-encounter-anamnesis','btn btn-outline')+'</div>';
}
export function anamnesisQuestionModal(){
 return '<form id="anamnesis-question-form" class="modal-form"><label class="form-field"><span>Pergunta <em>*</em></span><input name="label" required minlength="5" maxlength="150" placeholder="Digite uma pergunta fictícia" /></label><label class="form-field"><span>Seção</span><select name="section"><option>Motivo do atendimento</option><option>Histórico informado</option><option>Rotina e cuidados</option><option>Perguntas adicionais</option></select></label><label class="form-field"><span>Tipo da resposta</span><select name="type"><option value="yesno">Sim / Não</option><option value="textarea">Texto livre</option></select></label><label class="form-field"><span>Obrigatoriedade</span><select name="required"><option value="no">Opcional</option><option value="yes">Obrigatória</option></select></label><div class="modal-actions"><button type="button" data-action="close-modal" class="btn btn-outline">Cancelar</button><button type="submit" class="btn btn-primary">Adicionar pergunta</button></div></form>';
}
