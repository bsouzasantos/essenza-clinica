// Imagens ilustrativas sinteticas, apenas para testes de interface.
const ART_COLORS={
 sage:{bg:'#e2ece0',halo:'#b3ceb7',skin:'#e5bd9f',shadow:'#c18e77',hair:'#51473d',cloth:'#799e84',glow:'#f1f7ea'},
 rose:{bg:'#f4e6e6',halo:'#e6cbd5',skin:'#ddb49d',shadow:'#b37d78',hair:'#57413e',cloth:'#b5879e',glow:'#fff4f3'},
 peach:{bg:'#f5eada',halo:'#efd5b9',skin:'#e8bd9c',shadow:'#ba8d73',hair:'#503f36',cloth:'#b6a385',glow:'#fff8ec'}
};
export function demoArt(palette,stage,prefix){
 const c=ART_COLORS[palette]||ART_COLORS.sage,after=stage==='after',g=String(prefix||'art').replace(/[^a-zA-Z0-9-]/g,'');
 return '<svg class="photo-art" viewBox="0 0 660 520" role="img" aria-label="Ilustração fictícia de rosto, '+(after?'depois':'antes')+'" xmlns="http://www.w3.org/2000/svg">'+
 '<defs><linearGradient id="'+g+'-bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+c.bg+'"/><stop offset="1" stop-color="'+(after?c.glow:c.halo)+'"/></linearGradient><radialGradient id="'+g+'-face"><stop stop-color="'+(after?'#f5d5bc':c.skin)+'"/><stop offset=".82" stop-color="'+c.skin+'"/><stop offset="1" stop-color="'+c.shadow+'"/></radialGradient></defs>'+
 '<rect width="660" height="520" fill="url(#'+g+'-bg)"/><circle cx="535" cy="75" r="150" fill="#fff" opacity=".2"/><circle cx="98" cy="490" r="240" fill="#fff" opacity=".15"/>'+
 '<path d="M82 520c17-112 122-173 248-173s226 61 247 173Z" fill="'+c.cloth+'"/>'+
 '<path d="M278 334h104l15 78c-29 31-103 32-135 0Z" fill="'+c.skin+'"/>'+
 '<ellipse cx="330" cy="218" rx="126" ry="169" fill="'+c.hair+'"/>'+
 '<path d="M216 183c0-80 47-135 114-135 72 0 117 58 115 141l-17 121c-20 60-56 92-98 92-42 0-82-34-102-93Z" fill="url(#'+g+'-face)"/>'+
 '<path d="M207 199c-11-118 38-173 123-175 97-1 148 73 126 178-10-30-22-45-38-68-34 16-87 15-126-5-28 30-44 42-85 70Z" fill="'+c.hair+'"/>'+
 '<path d="M247 222q27-15 57-2M356 220q26-11 55 1" stroke="'+c.hair+'" stroke-width="7" fill="none" stroke-linecap="round"/>'+
 '<path d="M257 242q20-12 40 0M361 242q20-11 40 0" stroke="'+c.hair+'" stroke-width="4.5" fill="none" stroke-linecap="round"/>'+
 '<path d="M326 240q-15 37-7 55 11 6 22 0" stroke="'+c.shadow+'" stroke-width="4" fill="none" stroke-linecap="round"/>'+
 '<path d="M291 324q39 '+(after?'15':'9')+' 78 0" stroke="#aa7272" stroke-width="6" fill="none" stroke-linecap="round"/>'+
 (!after?'<ellipse cx="254" cy="288" rx="35" ry="18" fill="#bf857d" opacity=".36"/><ellipse cx="406" cy="289" rx="33" ry="19" fill="#bf857d" opacity=".3"/>':'<ellipse cx="254" cy="289" rx="35" ry="18" fill="#ffe8d8" opacity=".26"/><ellipse cx="406" cy="289" rx="33" ry="19" fill="#ffe8d8" opacity=".24"/>')+
 '<path d="M196 205c-9 60-8 113 12 157M463 201c10 73 8 118-10 159" stroke="'+c.hair+'" stroke-width="19" fill="none" stroke-linecap="round"/>'+
 '<rect x="237" y="466" width="185" height="30" rx="15" fill="#fff" opacity=".77"/><text x="330" y="486" text-anchor="middle" font-size="12" font-weight="700" fill="#58715f" font-family="system-ui">ILUSTRAÇÃO FICTÍCIA</text></svg>';
}
export function photoGalleryMarkup(db,patientId,ui,{esc,icon,badge,btn,prettyDate}){
 const patient=(db.patients||[]).find(p=>p.id===patientId);
 const pairs=(db.photoPairs||[]).filter(x=>x.patientId===patientId).sort((a,b)=>b.dateAfter.localeCompare(a.dateAfter)||b.createdAt.localeCompare(a.createdAt));
 if(!patient)return '<div class="panel photo-empty">Selecione uma paciente fictícia.</div>';
 const selected=pairs.find(x=>x.id===ui.photoSelectedId)||pairs[0],mode=ui.photoMode==='side'?'side':'compare';
 const actions=btn(icon('plus',17)+' Novo comparativo','new-photo-pair','btn btn-primary');
 const top='<div class="photo-panel-head"><div><span class="eyebrow">GALERIA · DADOS FICTÍCIOS</span><h2>Fotos e evolução</h2><p>'+esc(patient.name)+' · '+pairs.length+' comparativo(s) demonstrativos</p></div>'+actions+'</div>';
 if(!selected)return '<section class="panel photo-gallery">'+top+'<div class="photo-empty">'+icon('image',28)+'<h3>Nenhum comparativo registrado</h3><p>Crie um registro com ilustrações fictícias.</p></div></section>';
 const before=demoArt(selected.palette,'before','view-before'),after=demoArt(selected.palette,'after','view-after');
 const viewer=mode==='side'?'<div class="photo-side"><div><span class="photo-corner">ANTES · '+esc(prettyDate(selected.dateBefore))+'</span>'+before+'</div><div><span class="photo-corner">DEPOIS · '+esc(prettyDate(selected.dateAfter))+'</span>'+after+'</div></div>':
 '<div class="photo-compare" id="photo-compare" style="--reveal:'+(ui.photoReveal??50)+'%"><div class="photo-before">'+before+'</div><div class="photo-after">'+after+'</div><div class="photo-divider" aria-hidden="true"><span>‹ ›</span></div><span class="photo-corner photo-corner-before">ANTES</span><span class="photo-corner photo-corner-after">DEPOIS</span><input class="photo-range" type="range" min="0" max="100" value="'+(ui.photoReveal??50)+'" data-photo-range aria-label="Arraste para comparar antes e depois"/></div>';
 const proc=db.procedures.find(x=>x.id===selected.procedureId);
 const cards=pairs.map(x=>'<button type="button" class="photo-history-item '+(selected.id===x.id?'selected':'')+'" data-action="photo-select" data-id="'+esc(x.id)+'"><div class="photo-history-thumb photo-color-'+esc(x.palette)+'">'+icon('image',20)+'</div><div><strong>'+esc(x.title)+'</strong><small>'+esc(prettyDate(x.dateAfter))+' · '+esc(db.procedures.find(p=>p.id===x.procedureId)?.name||'Procedimento')+'</small></div>'+icon('chevron',16)+'</button>').join('');
 return '<div class="photo-workspace"><section class="panel photo-gallery">'+top+'<div class="photo-preview-heading"><div><h3>'+esc(selected.title)+'</h3><p>'+esc(proc?.name||'Procedimento')+' · '+esc(prettyDate(selected.dateBefore))+' — '+esc(prettyDate(selected.dateAfter))+'</p></div><div class="photo-modes" role="group" aria-label="Modo de comparação"><button type="button" class="'+(mode==='compare'?'selected':'')+'" data-action="photo-mode" data-mode="compare">Comparar</button><button type="button" class="'+(mode==='side'?'selected':'')+'" data-action="photo-mode" data-mode="side">Lado a lado</button></div></div>'+
 viewer+'<div class="photo-legal">'+icon('info',16)+' Imagens ilustrativas, sem fotografias clínicas. Nada é enviado ou compartilhado.</div>'+
 '<div class="photo-description"><span>OBSERVAÇÕES</span><p>'+esc(selected.notes||'Sem observações adicionais.')+'</p></div></section><aside class="photo-aside"><section class="panel photo-history"><div class="photo-history-head"><h3>Histórico visual</h3><p>Comparativos em ordem cronológica</p></div>'+cards+'</section><section class="photo-info-card">'+icon('shield',20)+'<h3>Privacidade do paciente</h3><p>Este módulo usa apenas ilustrações fictícias. Fotos reais dependerão de armazenamento privado e autorização.</p>'+badge('Portal não habilitado','neutral')+'</section></aside></div>';
}
export function photoPairModal(db,patientId,{esc,icon,sessionId=null}){
 const patients=(db.patients||[]).map(p=>'<option value="'+esc(p.id)+'" '+(p.id===patientId?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 const linked=(db.sessions||[]).find(s=>s.id===sessionId&&s.patientId===patientId);
 const preferred=(db.procedures||[]).find(p=>p.active&&p.name===linked?.data?.procedure)||(db.procedures||[]).find(p=>p.active&&p.name===linked?.service);
 const procedures=(db.procedures||[]).filter(p=>p.active).map(p=>'<option value="'+esc(p.id)+'" '+(p.id===preferred?.id?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 const sessions=(db.sessions||[]).filter(s=>s.patientId===patientId).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 const sessionOptions='<option value="">Comparativo geral da paciente</option>'+sessions.map(s=>
 '<option value="'+esc(s.id)+'" '+(s.id===sessionId?'selected':'')+'>'+esc(s.service)+' · '+esc(s.date)+' · '+esc(s.id)+'</option>').join('');
 const d=new Date(),end=d.toISOString().slice(0,10),start=new Date(d.getTime()-30*86400000).toISOString().slice(0,10);
 return '<form id="photo-pair-form" class="modal-form"><p class="modal-copy">Os dois lados serão ilustrações fictícias. Não envie fotos reais nesta etapa.</p>'+
 '<label class="form-field"><span>Paciente fictícia *</span><select id="photo-form-patient" name="patientId" required>'+patients+'</select></label>'+
 '<label class="form-field"><span>Procedimento *</span><select name="procedureId" required>'+procedures+'</select></label>'+
 '<label class="form-field"><span>Atendimento vinculado (opcional)</span><select id="photo-form-session" name="sessionId">'+sessionOptions+'</select></label>'+
 '<label class="form-field"><span>Título do comparativo *</span><input name="title" required minlength="5" maxlength="120" placeholder="Ex.: Evolução ilustrativa — sessão 1"/></label>'+
 '<div class="field-row"><label class="form-field"><span>Data antes *</span><input type="date" name="dateBefore" required value="'+start+'"/></label><label class="form-field"><span>Data depois *</span><input type="date" name="dateAfter" required value="'+end+'"/></label></div>'+
 '<label class="form-field"><span>Estilo da ilustração</span><select name="palette"><option value="sage">Verde suave</option><option value="rose">Rosé</option><option value="peach">Pêssego</option></select></label>'+
 '<label class="form-field"><span>Observação fictícia</span><textarea name="notes" maxlength="500" rows="3" placeholder="Somente textos fictícios"></textarea></label>'+
 '<div class="modal-actions"><button type="button" data-action="close-modal" class="btn btn-outline">Cancelar</button><button type="submit" class="btn btn-primary">'+icon('check',16)+' Criar comparativo</button></div></form>';
}
