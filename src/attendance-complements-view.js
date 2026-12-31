// Essenza V16.1 — Complementos após o atendimento: pendências, nunca bloqueios clínicos.
import {sessionComplements,pendingSessionComplements,complementsOverview} from './attendance-complements.js';
import {pendingAnamnesisSignatures} from './anamnesis-demo.js';
import {brl} from './stock-demo.js';
import {planForDebt} from './finance-demo.js';
import {prettyDate,statusLabel} from './domain.js';
export function sessionComplementsMarkup(db,sessionId,{esc,icon,btn,badge}){
 const report=sessionComplements(db,sessionId),s=db.sessions.find(x=>x.id===sessionId);
 const lines=report.items.map(x=>'<div class="compl-item"><span class="compl-symbol">'+
 icon(x.kind==='documents'?'file':x.kind==='payment'?'wallet':'info',19)+'</span>'+
 '<div><strong>'+esc(x.label)+'</strong><small>'+esc(x.kind==='payment'?
  'Saldo ainda não recebido: '+brl(report.openCents):x.detail)+'</small></div>'+
 (x.kind==='documents'?btn('Anexar termo','compl-documents','btn btn-outline','data-id="'+esc(sessionId)+'"'):
  x.kind==='payment'?'<div class="compl-payment-actions">'+btn('Receber / abater','compl-payment','btn btn-outline','data-id="'+esc(sessionId)+'"')+(planForDebt(db,'session',sessionId)?btn('Ver parcelas','fin-go-plans','btn btn-quiet','data-kind="session" data-id="'+esc(sessionId)+'"'):btn('Parcelar','fin-create-plan','btn btn-quiet','data-kind="session" data-id="'+esc(sessionId)+'"'))+'</div>':'')+
 '</div>').join('');
 const label=report.complete?'Complementos em dia':report.missingCount+' complemento(s) pendente(s)';
 return '<section class="panel compl-panel"><div class="compl-head"><div><span class="compl-overline">ETAPA ADICIONAL · NÃO BLOQUEIA O ATENDIMENTO</span>'+
 '<h2>Documentação e recebimentos</h2><p>Após concluir o atendimento, complete os anexos assinados e registre os pagamentos quando ocorrerem.</p></div>'+
 badge(label,report.complete?'green':'amber')+'</div>'+
 '<div class="compl-finance"><div><small>Valor cobrado</small><strong>'+esc(brl(report.chargedCents))+'</strong></div>'+
 '<div><small>Valor recebido</small><strong>'+esc(brl(report.paidCents))+'</strong></div>'+
 '<div><small>A receber</small><strong>'+esc(brl(report.openCents))+'</strong></div></div>'+
 (lines||'<div class="compl-complete">'+icon('circleCheck',20)+' Nenhuma pendência administrativa neste atendimento.</div>')+
 (pendingAnamnesisSignatures(db,s.patientId).length?'<div class="compl-item"><span class="compl-symbol">'+icon('file',19)+'</span><div><strong>Anamnese assinada</strong><small>Pendência da paciente, separada dos termos deste atendimento.</small></div>'+btn('Ver anamnese','ops-open-anamnesis','btn btn-outline','data-id="'+esc(s.patientId)+'"')+'</div>':'')+
 '<p class="compl-note">'+icon('info',15)+' A finalização clínica é independente do arquivamento dos termos e da quitação. As pendências permanecem acessíveis mesmo após o atendimento concluído.</p></section>';
}
function anamnesisComplementRows(db,patientId,{esc,icon,btn}){
 return pendingAnamnesisSignatures(db,patientId).map(x=>'<div class="compl-item"><span class="compl-symbol">'+icon('file',19)+'</span><div><strong>Anamnese · versão '+esc(x.version)+'</strong><small>'+esc(x.status)+'</small></div>'+btn(x.documentId?'Abrir documento':'Abrir anamnese','ops-open-anamnesis','btn btn-outline','data-id="'+esc(patientId)+'"'+(x.documentId?' data-document="'+esc(x.documentId)+'"':''))+'</div>').join('');
}
export function patientComplementsMarkup(db,patientId,{esc,icon,btn,badge}){
 const records=pendingSessionComplements(db,{patientId});
 const anam=anamnesisComplementRows(db,patientId,{esc,icon,btn});
 const items=records.map(r=>{
 const s=db.sessions.find(x=>x.id===r.sessionId);
 return '<article class="compl-history"><div class="compl-history-icon">'+icon('clipboard',20)+'</div>'+
 '<div class="compl-history-content"><strong>'+esc(s.service)+'</strong><small>'+
 esc(prettyDate(s.date))+' · '+esc(statusLabel(s.status))+' · '+r.missingCount+' pendência(s)</small>'+
 '<div class="compl-chips">'+r.items.map(item=>'<span>'+esc(item.kind==='payment'?'Pagamento '+brl(r.openCents):
 item.label)+'</span>').join('')+'</div></div>'+
 '<div class="compl-history-actions">'+btn('Ver atendimento','open-session','btn btn-outline','data-id="'+esc(r.sessionId)+'"')+
 (r.documents.length?btn('Anexar','compl-documents','btn btn-quiet','data-id="'+esc(r.sessionId)+'"'):'')+
 (r.openCents>0?btn('Receber','compl-payment','btn btn-quiet','data-id="'+esc(r.sessionId)+'"'):'')+'</div></article>';
 }).join('');
 return (anam?'<section class="panel compl-panel"><div class="compl-head"><div><h2>Anamnese assinada</h2><p>Complemento da paciente, independente dos atendimentos.</p></div></div>'+anam+'</section>':'')+'<section class="panel compl-panel"><div class="compl-head"><div>'+
 '<span class="compl-overline">PENDÊNCIAS ADMINISTRATIVAS · PACIENTE</span><h2>Complementos dos atendimentos</h2>'+
 '<p>Termos assinados não arquivados e valores ainda não recebidos. Nenhum destes itens impede concluir o procedimento.</p></div>'+
 badge(records.length+' atendimento(s) com pendência',records.length?'amber':'green')+'</div>'+
 '<div class="compl-history-list">'+(items||'<div class="compl-complete">'+icon('circleCheck',20)+' Sem complementos pendentes para esta paciente.</div>')+'</div></section>';
}
export function complementsDashboardNudge(db,{esc,icon,btn}){
 const info=complementsOverview(db);
 if(!info.totalItems)return '';
 return '<div class="compl-dashboard-nudge">'+icon('clipboard',22)+'<div><strong>'+
 info.totalItems+' complemento(s) administrativo(s) pendente(s)</strong><p>'+
 info.documents.length+' termo(s) · '+info.payment.length+' recebimento(s) · '+
 info.completedSessions+' atendimento(s) já concluído(s) com pendências.</p></div>'+
 btn('Ver pendências '+icon('arrow',15),'navigate','btn btn-primary','data-page="operations"')+'</div>';
}
