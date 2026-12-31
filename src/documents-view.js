import {DOC_FIELDS,documentStatus,documentRowsForPatient,documentPages,sessionDocumentProcedures} from './demo-documents.js';

// Visualizadores de papel e imagens fictícias, nunca documentos assinados digitalmente.
const escDefault=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function printableDocumentMarkup(doc,esc=escDefault){
 const pages=documentPages(doc);
 const body=pages.map((page,i)=>'<section class="doc-print-page" aria-label="Página '+(i+1)+' de '+pages.length+'">'+
 '<header class="doc-print-header"><div class="doc-paper-logo">essenza<span>.</span><small>GESTÃO CLÍNICA · DEMONSTRAÇÃO</small></div><div class="doc-paper-meta">DOC Nº '+esc(doc.id)+'<br/>Data '+esc(new Date(doc.date+'T12:00:00').toLocaleDateString('pt-BR'))+'</div></header>'+
 '<div class="doc-print-body"><h2>'+esc(doc.templateName)+'</h2>'+page.split(/\n+/).filter(Boolean).map(p=>'<p>'+esc(p)+'</p>').join('')+'</div>'+
 '<footer class="doc-print-footer"><div class="doc-print-signs"><div><span class="doc-sign-line"></span><strong>Paciente ou responsável</strong></div><div><span class="doc-sign-line"></span><strong>Profissional responsável</strong></div></div>'+
 '<div class="doc-print-page-info"><span>Modelo fictício · assinaturas físicas nesta página</span><span>Página '+(i+1)+' de '+pages.length+'</span></div></footer>'+
 '</section>').join('');
 return body;
}
export function documentPageMarkup(db,ui,{esc,icon,btn,badge}){
 const patientId=ui.docPatientId||ui.patientId||db.patients[0]?.id;
 const list=documentRowsForPatient(db,patientId);
 const doc=list.find(d=>d.id===ui.docSelectedId)||list[0];
 const options=(db.patients||[]).map(p=>'<option value="'+esc(p.id)+'" '+(patientId===p.id?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 const docRows=list.map(item=>{
 const active=doc?.id===item.id;const style=item.status==='archived'?'green':item.status==='awaiting_review'?'amber':'neutral';
 return '<button class="docs-list-item '+(active?'selected':'')+'" data-action="doc-select" data-id="'+esc(item.id)+'"><span class="docs-list-icon">'+icon('file',19)+'</span><span><strong>'+esc(item.templateName)+'</strong><small>'+esc(item.date.split('-').reverse().join('/'))+' · '+item.pageCount+' pág. · '+esc(item.professional)+'</small></span>'+badge(documentStatus(item),style)+'</button>';
 }).join('');
 const templates=db.documentTemplates.map(t=>'<div class="docs-model"><div><strong>'+esc(t.name)+'</strong><small>'+esc(t.kind)+' · '+(t.mandatory?'Termo obrigatório':'Uso configurável')+'</small></div>'+btn('Editar','doc-edit-template','btn btn-quiet','data-id="'+esc(t.id)+'"')+'</div>').join('');
 const paper=doc?printableDocumentMarkup(doc,esc):'<div class="docs-no-preview">'+icon('file-text',32)+'<h3>Nenhum documento gerado</h3><p>Escolha um modelo, personalize as informações e gere o termo.</p></div>';
 const attachments=doc?.attachments||[];
 const review=doc?.review||{};
 const files=attachments.map((a,i)=>'<div class="docs-file-row">'+icon(a.mimeType==='application/pdf'?'file':'image',18)+'<span><strong>'+esc(a.name)+'</strong><small>'+Math.round(a.size/1024)+' KB · Arquivo '+(i+1)+'</small></span>'+btn('Visualizar','doc-view-file','btn btn-quiet','data-id="'+esc(a.id)+'"')+'</div>').join('');
 const canEdit=doc&&doc.status!=='archived';
 const reviewInfo=doc?(doc.status==='archived'?'<div class="doc-review-ok">'+icon('circleCheck',18)+' Documento digitalizado conferido e arquivado nesta demonstração.</div>':
 '<div class="doc-review-list">'+
 '<p>Confirme manualmente a integridade da digitalização e das assinaturas antes de arquivar.</p>'+
 '<label><input type="checkbox" id="doc-confirm-pages"/><span>As <b>'+doc.pageCount+' página(s)</b> estão presentes e legíveis.</span></label>'+
 '<label><input type="checkbox" id="doc-confirm-signatures"/><span>Paciente e profissional assinaram fisicamente <b>todas</b> as páginas.</span></label>'+
 btn(icon('check',16)+' Conferir e arquivar','doc-archive','btn btn-primary',''+(!attachments.length?'disabled':''))+'</div>'):'';
 return '<div class="docs-workspace">'+
 '<section class="docs-sidebar"><div class="panel docs-patient-panel"><div class="docs-panel-header"><span class="eyebrow">DOCUMENTAÇÃO</span><h2>Termos e arquivos</h2><p>Documentos físicos assinados, após a impressão.</p></div><label class="docs-patient-field">Paciente fictícia<select id="doc-patient-select">'+options+'</select></label>'+
 '<div class="docs-sidebar-actions">'+btn(icon('plus',16)+' Gerar termo','doc-new','btn btn-primary')+'</div></div>'+
 '<div class="panel docs-library"><div class="docs-panel-header"><div class="docs-header-split"><h3>Documentos da paciente</h3>'+badge(String(list.length),'neutral')+'</div></div>'+
 (docRows||'<p class="docs-empty">Nenhum documento foi gerado para esta paciente.</p>')+'</div>'+
 '<div class="panel docs-library"><div class="docs-panel-header"><div class="docs-header-split"><h3>Modelos disponíveis</h3>'+btn(icon('plus',14),'doc-new-template','btn btn-quiet')+'</div></div>'+templates+'</div></section>'+
 '<section class="docs-preview-col"><div class="panel docs-preview-top"><div><span class="eyebrow">PRÉVIA DE IMPRESSÃO</span><h3>'+(doc?esc(doc.templateName):'Documento personalizado')+'</h3><p>'+(doc?esc(doc.patientId)+' · '+doc.pageCount+' página(s) · '+documentStatus(doc):'Selecione um documento para visualizar e imprimir.')+'</p></div>'+
 (doc?btn(icon('printer',16)+' Imprimir / Salvar em PDF','doc-print','btn btn-outline'):'')+'</div>'+
 '<div class="docs-paper-scroll">'+paper+'</div></section>'+
 '<aside class="docs-inspector"><div class="panel docs-attach-panel"><div class="docs-panel-header"><span class="eyebrow">DOCUMENTO ASSINADO</span><h3>Digitalização</h3><p>Após assinar presencialmente, fotografe ou anexe o documento digitalizado.</p></div>'+
 (doc?'<div class="doc-signature-note">'+icon('file-check',18)+' Espaço para paciente e profissional assinarem em TODAS as '+doc.pageCount+' página(s).</div>':'<p class="docs-empty">Gere um termo para habilitar a digitalização.</p>')+
 (canEdit?'<div class="docs-upload-actions">'+btn(icon('camera',16)+' Fotografar páginas','doc-camera','btn btn-outline')+btn(icon('upload',16)+' Anexar escaneado','doc-upload','btn btn-outline')+(doc.pageCount<=12?btn(icon('spark',16)+' Inserir digitalização fictícia','doc-sample-scan','btn btn-quiet'):'')+'</div>':'')+
 (attachments.length?'<div class="docs-file-list">'+files+'</div>':'<p class="docs-empty">Nenhum arquivo anexado.</p>')+
 reviewInfo+'</div>'+
 '<div class="docs-info"><span>'+icon('shield',18)+'</span><div><strong>Ambiente demonstrativo</strong><p>Não use documentos reais. As digitalizações de teste ficam somente no navegador, sem envio para servidores ou validade jurídica.</p></div></div></aside></div>'+
 '<input id="doc-file-camera" type="file" accept="image/*" capture="environment" multiple hidden/>'+
 '<input id="doc-file-upload" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" multiple hidden/>';
}
export function documentProcedureOptions(db,linked,esc){
 const eligible=linked?sessionDocumentProcedures(db,linked):(db.procedures||[]).filter(p=>p.active);
 return eligible.map(p=>'<option value="'+esc(p.id)+'" '+(linked?.data?.procedure===p.name?'selected':'')+'>'+esc(p.name)+'</option>').join('');
}
export function documentGenerateModal(db,patientId,{esc,sessionId=null}){
 const linked=db.sessions.find(s=>s.id===sessionId&&s.patientId===patientId);
 const patients=db.patients.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===patientId?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 const procedures=documentProcedureOptions(db,linked,esc);
 const professional=linked?.professionalName||db.professionals?.find(x=>x.id===linked?.professionalId)?.name||'';

 const templates=db.documentTemplates.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+(p.mandatory?' (obrigatório)':'')+'</option>').join('');
 const sessionOptions='<option value="">Documento geral — sem vínculo com atendimento</option>'+
  db.sessions.filter(s=>s.patientId===patientId).map(s=>'<option value="'+esc(s.id)+'" '+(sessionId===s.id?'selected':'')+'>'+
   esc(s.service)+' · '+esc(s.date)+' · '+(s.status==='completed'?'Concluído':'Em andamento')+'</option>').join('');
 return '<form id="doc-generate-form" class="modal-form">'+
 '<div class="doc-modal-banner">O termo será preenchido automaticamente e terá campos de assinatura física em todas as páginas.</div>'+
 '<label class="form-field"><span>Paciente fictícia *</span><select id="doc-generate-patient" name="patientId" required>'+patients+'</select></label>'+
 '<label class="form-field"><span>Vincular a um atendimento (para resolver pendência)</span>'+
 '<select id="doc-generate-session" name="sessionId">'+sessionOptions+'</select></label>'+
 '<div class="doc-modal-banner">É possível gerar, anexar e conferir o termo <strong>após o atendimento concluído</strong>. Sem vínculo com a sessão, o termo não resolve a pendência daquele atendimento.</div>'+
 '<label class="form-field"><span>Modelo de documento *</span><select name="templateId" required>'+templates+'</select></label>'+
 '<label class="form-field"><span>Procedimento *</span><select name="procedureId" required>'+procedures+'</select></label>'+
 '<label class="form-field"><span>Profissional responsável *</span><input name="professional" required minlength="3" value="'+esc(professional)+'"/></label>'+
 '<label class="form-field"><span>Data de emissão</span><input type="date" name="date" value="'+new Date().toISOString().slice(0,10)+'" required/></label>'+
 '<div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Cancelar</button><button type="submit" class="btn btn-primary">Gerar documento</button></div></form>';
}
export function templateModal(db,templateId,{esc}){
 const t=db.documentTemplates.find(x=>x.id===templateId)||{name:'',body:'',kind:'Termo',mandatory:false,id:''};
 return '<form id="doc-template-form" class="modal-form" data-template-id="'+esc(t.id)+'">'+
 '<label class="form-field"><span>Nome do modelo *</span><input name="name" required minlength="4" maxlength="100" value="'+esc(t.name)+'"/></label>'+
 '<label class="form-field"><span>Categoria</span><select name="kind">'+['Termo','Autorização','Orientações','Modelo livre'].map(x=>'<option '+(x===t.kind?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+
 '<label class="form-field"><span>Obrigatoriedade por padrão</span><select name="mandatory"><option value="yes" '+(t.mandatory?'selected':'')+'>Obrigatório</option><option value="no" '+(!t.mandatory?'selected':'')+'>Opcional</option></select></label>'+
 '<label class="form-field"><span>Texto do documento *</span><textarea name="body" class="doc-editor-field" rows="12" required minlength="50" maxlength="20000">'+esc(t.body)+'</textarea></label>'+
 '<p class="doc-placeholders">Campos automáticos: '+DOC_FIELDS.map(([key])=>'<code>{{'+key+'}}</code>').join(' ')+'</p>'+
 '<p class="doc-model-caveat">As linhas de assinatura aparecem automaticamente em todas as páginas, independentemente do texto.</p>'+
 '<div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Cancelar</button><button type="submit" class="btn btn-primary">Salvar modelo</button></div></form>';
}
