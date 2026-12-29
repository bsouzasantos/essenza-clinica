// Visualização da anamnese fictícia. Recebe dados e helpers, não acessa backend.
export function anamnesisMarkup(db,p,{esc,icon,badge,btn,getRecord,getStatus}){
 const qs=db.anamnesisTemplate,record=getRecord(db,p.id),status=getStatus(db,p.id);
 const sections=[...new Set(qs.map(q=>q.section))];
 const fields=sections.map((section,index)=>'<fieldset class="anam-section"><legend><span class="anam-section-index">'+(index+1)+'</span> '+esc(section)+'</legend>'+qs.filter(q=>q.section===section).map(q=>{
   const v=record?.answers?.[q.id]||'',label='<span>'+esc(q.label)+(q.required?' <em>*</em>':'')+'</span>';
   if(q.type==='yesno')return '<label class="form-field">'+label+'<select name="ans:'+esc(q.id)+'"><option value="">Não informado</option><option value="yes" '+(v==='yes'?'selected':'')+'>Sim</option><option value="no" '+(v==='no'?'selected':'')+'>Não</option></select></label>';
   return '<label class="form-field">'+label+'<textarea rows="3" name="ans:'+esc(q.id)+'" maxlength="1500" placeholder="Descreva apenas dados fictícios...">'+esc(v)+'</textarea></label>';
 }).join('')+'</fieldset>').join('');
 return '<div class="anam-layout"><section class="panel anam-main"><div class="panel-head"><div><div class="eyebrow">REGISTRO DE AVALIAÇÃO · DEMONSTRAÇÃO</div><h2>Anamnese da paciente</h2><p>Preencha, salve e confirme a revisão. Alterações posteriores exigem nova conferência.</p></div></div>'+
  '<div class="anam-progress"><div><strong>'+status.answered+' de '+status.total+'</strong><span> respostas obrigatórias preenchidas</span></div>'+badge(status.reviewed?'Revisada':record?'Rascunho':'Não iniciada',status.reviewed?'green':'amber')+'</div>'+
  '<form id="anamnesis-form" class="anam-form">'+fields+'<div class="anam-actions"><span>'+icon('save',15)+' Respostas fictícias ficam somente neste navegador.</span><button type="submit" class="btn btn-primary">'+icon('save',17)+' Salvar respostas</button></div></form></section>'+
  '<aside class="anam-aside"><section class="panel anam-aside-panel"><div class="context-heading"><span>CONFERÊNCIA PROFISSIONAL</span>'+icon('clipboard',17)+'</div>'+
  '<p>'+(status.reviewed?'Ficha demonstrativa conferida.':status.missing.length?'Preencha as perguntas obrigatórias antes de confirmar a revisão.':'As perguntas obrigatórias estão respondidas. Confira antes de confirmar.')+'</p>'+
  (status.missing.length?'<div class="anam-pending">'+status.missing.map(v=>'<div>'+icon('warning',14)+' '+esc(v)+'</div>').join('')+'</div>':'')+
  '<button type="button" class="btn btn-outline anam-review-button" data-action="review-anamnesis" '+(status.reviewed||status.missing.length?'disabled':'')+'>'+icon('circleCheck',17)+' Confirmar revisão</button>'+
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
