import {clinicalReviewReport,clinicalPatientSummary,summarizeClinicalEvents} from './clinical-review.js';
import {brl} from './stock-demo.js';
import {prettyDate} from './domain.js';
const clinicalReviewWhen=iso=>iso?new Date(iso).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'—';
export function clinicalReviewMarkup(db,sessionId,{esc,icon,btn,badge},compact=false){
 const r=clinicalReviewReport(db,sessionId),s=r.session;
 const reviewStatus=r.validReview?'Conferência válida':r.legacyReview?'Conferência histórica registrada':r.staleReview?(s.status==='completed'?'Divergência histórica':'Nova conferência necessária'):
   s.status==='completed'?'Atendimento legado':'Aguardando conferência';
 const rows=r.checks.map(x=>'<div class="clinical-check '+(x.ok?'ok':x.optional?'optional':'missing')+'">'+
 '<span class="clinical-check-icon">'+icon(x.ok?'circleCheck':'warning',17)+'</span>'+
 '<div><strong>'+esc(x.label)+(x.optional?' · Complemento':'')+'</strong><small>'+esc(x.ok?'Conferido no registro de demonstração':x.missing[0]+(x.optional?' — não bloqueia finalização':''))+'</small></div></div>').join('');
 const evidence='<div class="clinical-evidence-stats">'+[
 ['Termos arquivados',r.docsArchived],['Comparativos ilustrativos',r.photos],
 ['Itens consumidos',r.consumptions],['Procedimentos cobrados',r.chargeCount]
 ].map(([label,num])=>'<div><strong>'+num+'</strong><small>'+label+'</small></div>').join('')+'</div>';
 const finances='<div class="clinical-finance-totals">'+[
 ['Cobrado',r.billedCents],['Recebido',r.paidCents],
 ['A receber',r.openCents],['Custo de materiais',r.totalCostCents]
 ].map(([label,amount])=>'<div><small>'+label+'</small><strong>'+esc(brl(amount))+'</strong></div>').join('')+'</div>';
 const finalActions='<div class="clinical-review-actions">'+
 (s.status==='in_progress'&&s.step===3?btn(icon('check',16)+(r.validReview?' Conferir novamente':' Confirmar conferência'),
  'clinical-confirm','btn btn-primary','data-id="'+esc(s.id)+'" '+(!r.ready?'disabled':'')):'')+
 btn(icon('file',16)+' Imprimir resumo','clinical-print','btn btn-outline','data-id="'+esc(s.id)+'"')+
 '</div>';
 const statusBadge=badge(reviewStatus,r.validReview?'green':r.blockers.length?'amber':'neutral');
 const info=(r.staleReview?'<div class="clinical-review-warning">'+icon('warning',16)+
 (s.status==='completed'?'Há divergência no registro histórico; não reabra automaticamente.':'Os registros clínicos foram alterados após a conferência. Confirme novamente.')+'</div>':
 r.legacyReview?'<div class="clinical-review-warning">'+icon('info',16)+'Conferência anterior à preservação de versões; a anamnese atual não substitui o histórico.</div>':
 r.blockers.length?'<div class="clinical-review-warning">'+icon('info',16)+
 r.blockers.length+' pendência(s) clínica(s) para encerrar a conferência.</div>':'')+
 (r.administrativePending.length?'<div class="clinical-review-admin-note">'+icon('info',16)+
 r.administrativePending.length+' complemento(s) administrativo(s) pendente(s). Poderão ser resolvidos depois da finalização.</div>':'');
 return '<section class="clinical-review panel '+(compact?'compact':'')+'"><div class="clinical-review-head"><div>'+
 '<span class="clinical-micro">CONFERÊNCIA CLÍNICA · DEMONSTRAÇÃO</span><h2>Resumo e validações do atendimento</h2>'+
 '<p>Informações vinculadas à sessão, documentos, procedimento e financeiro. A conferência não é assinatura digital.</p></div>'+
 statusBadge+'</div>'+
 '<div class="clinical-checks">'+rows+'</div>'+
 '<div class="clinical-review-section-title">Registros vinculados</div>'+evidence+
 '<div class="clinical-review-section-title">Valores desta sessão</div>'+finances+
 info+(r.anamnesisSnapshot?.record?'<p class="clinical-review-note">Anamnese preservada na versão '+esc(r.anamnesisSnapshot.record.version)+' · '+esc(clinicalReviewWhen(r.anamnesisSnapshot.record.reviewedAt))+'</p>':'')+finalActions+
 '<p class="clinical-review-note">A finalização exige os registros clínicos e o valor cobrado por procedimento. O anexo dos termos assinados e o registro do valor recebido são complementos posteriores e não impedem a conclusão.</p></section>';
}
export function clinicalPatientMarkup(db,patientId,{esc,icon,btn,badge}){
 const results=clinicalPatientSummary(db,patientId);
 const boxes=results.map(r=>{
  const s=r.session;
  const state=r.validReview?(r.administrativePending.length?'Clínica concluída · complementos':'Conferido'):r.legacyReview?'Conferência histórica registrada':s.status==='completed'?(r.staleReview?'Divergência histórica':'Atendimento histórico'):
    r.staleReview?'Conferência vencida':'Em preparação';
  return '<article class="clinical-history-item"><div class="clinical-history-icon">'+icon('clipboard',20)+'</div>'+
 '<div class="clinical-history-main"><span>'+esc(prettyDate(s.date))+' · '+esc(s.id)+'</span>'+
 '<h3>'+esc(s.service)+'</h3><p>'+esc(r.checks.filter(x=>x.ok).length)+' de '+r.checks.length+
 ' verificações atendidas · '+r.docsArchived+' termo(s) arquivado(s) · '+r.administrativePending.length+' complemento(s) pendente(s)</p>'+
 '<div class="clinical-history-chips"><span>'+esc(brl(r.billedCents))+' cobrado</span>'+
 '<span>'+esc(brl(r.openCents))+' em aberto</span></div></div>'+
 '<div class="clinical-history-actions">'+badge(state,r.validReview?'green':'neutral')+
 btn('Abrir sessão','open-session','btn btn-outline','data-id="'+esc(s.id)+'"')+
 btn('Imprimir resumo','clinical-print','btn btn-quiet','data-id="'+esc(s.id)+'"')+'</div></article>';
 }).join('');
 return '<section class="panel clinical-patient-panel"><div class="clinical-patient-head"><div>'+
 '<span class="clinical-micro">PRONTUÁRIO FICTÍCIO · CONFERÊNCIA</span>'+
 '<h2>Conferência dos atendimentos</h2><p>Confira o histórico consolidado e imprima um resumo de demonstração.</p></div>'+
 badge(results.length+' sessões','neutral')+'</div>'+
 '<div class="clinical-history-list">'+(boxes||'<div class="clinical-empty">'+icon('clipboard',30)+
 '<h3>Ainda não há sessões para conferir</h3><p>O resumo aparecerá assim que um atendimento for iniciado.</p></div>')+
 '</div></section>';
}
const clinicalPrintStyle="font-family:Arial,sans-serif;color:#273c2f";
export function printableClinicalSummary(db,sessionId,esc){
 const r=clinicalReviewReport(db,sessionId),s=r.session,patient=r.patient;
 const text=x=>esc(String(x||'Não informado'));
 const rows=[
 ['Paciente fictícia',patient?.name],
 ['Identificação da sessão',s.id],
 ['Data',prettyDate(s.date)],
 ['Profissional vinculada',s.professionalName||db.professionals?.find(p=>p.id===s.professionalId)?.name],
 ['Versão da anamnese',r.anamnesisSnapshot?.record?'Versão '+r.anamnesisSnapshot.record.version:(r.legacyReview?'Versão histórica não preservada':'Não informado')],
 ['Procedimento',s.data?.procedure||s.service],
 ['Objetivo',s.data?.goal],
 ['Avaliação profissional',s.data?.assessment],
 ['Técnica',s.data?.technique],
 ['Registro de execução',s.data?.notes],
 ['Intercorrências',s.data?.incidentStatus==='no'?'Não registradas':s.data?.incidentNotes],
 ['Resultado',s.data?.outcome],
 ['Orientações finais',s.data?.instructions],
 ['Retorno sugerido',s.data?.followup?prettyDate(s.data.followup):'Não informado'],
 ['Termos físicos arquivados',String(r.docsArchived)],
 ['Comparativos ilustrativos da sessão',String(r.photos)],
 ['Materiais consumidos nesta sessão',String(r.consumptions)],
 ['Valor cobrado',brl(r.billedCents)],
 ['Valor recebido',brl(r.paidCents)],
 ['Saldo a receber',brl(r.openCents)],
 ['Custo demonstrativo de materiais',brl(r.totalCostCents)],
 ['Complementos administrativos pendentes',r.administrativePending.join(' · ')||'Nenhum'],
 ['Conferência final',r.validReview?'Registrada em '+clinicalReviewWhen(r.reviewedAt):
   r.legacyReview?'Registrada em '+clinicalReviewWhen(r.reviewedAt)+' (versão histórica não preservada)':s.status==='completed'?'Atendimento histórico sem conferência verificável':'Pendente / não válida']
 ];
 const rowMarkup=rows.map(([label,value])=>'<tr><th style="padding:10px 12px;text-align:left;vertical-align:top;width:33%;border-bottom:1px solid #e3e9e1;background:#f7f9f6">'+
 esc(label)+'</th><td style="padding:10px 12px;white-space:pre-wrap;overflow-wrap:anywhere;border-bottom:1px solid #e3e9e1">'+text(value)+'</td></tr>').join('');
 const timeline=summarizeClinicalEvents(db,sessionId);
 const events=timeline.map(e=>'<li style="padding:4px 0">'+esc(e.label)+' · '+esc(clinicalReviewWhen(e.at))+'</li>').join('');
 return '<div class="clinical-printable" style="'+clinicalPrintStyle+';max-width:750px;margin:auto;padding:30px">'+
 '<header style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #537a58;padding-bottom:17px">'+
 '<div><h1 style="font:32px Georgia,serif;color:#305a3d;margin:0">essenza.</h1><small>RESUMO DE ATENDIMENTO · SOMENTE DEMONSTRAÇÃO</small></div>'+
 '<div style="text-align:right;font-size:11px">Emissão: '+esc(new Date().toLocaleDateString('pt-BR'))+'</div></header>'+
 '<h2 style="font-size:19px;margin:24px 0 6px">Conferência clínica consolidada</h2>'+
 '<p style="font-size:12px;color:#657f6b">Este resumo não constitui prontuário real, assinatura eletrônica ou comprovação de revisão profissional.</p>'+
 '<table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:18px">'+rowMarkup+'</table>'+
 '<h3 style="font-size:14px;margin:25px 0 10px">Eventos demonstrativos</h3>'+
 '<ul style="font-size:11px;line-height:1.6">'+(events||'<li>Sem eventos registrados.</li>')+'</ul>'+
 '<footer style="margin-top:35px;border-top:1px solid #e1e8df;padding-top:12px;font-size:10px;color:#718774">'+
 'Documento demonstrativo, sem valor clínico ou jurídico. Os termos físicos assinados são documentos separados.</footer></div>';
}
