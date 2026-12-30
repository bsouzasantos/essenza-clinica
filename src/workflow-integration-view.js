// Essenza V17 — conferência técnica SOMENTE LEITURA dos vínculos fictícios.
import {integratedConsistencyReport} from './workflow-integration.js';
export function integrationAuditMarkup(db,{esc,icon,btn}){
 const report=integratedConsistencyReport(db);
 const stats=[['Pacientes',report.counts.patients],['Atendimentos',report.counts.sessions],
  ['Agendamentos',report.counts.appointments],['Vendas',report.counts.sales],
  ['Documentos',report.counts.documents],['Acordos',report.counts.installments]];
 const rows=report.issues.map(issue=>
  '<div class="v17-audit-issue"><strong>'+esc(issue.type)+' · '+esc(issue.id)+'</strong>'+
  '<p>'+esc(issue.message)+'</p></div>').join('');
 return '<div class="v17-audit"><p class="v17-audit-lead">'+
  'Validação local de vínculos entre agenda, atendimentos, documentos, vendas e financeiro. '+
  'Pendências administrativas legítimas não são falhas de integração. Nenhum registro é alterado por esta verificação.</p>'+
  '<div class="v17-audit-stats">'+stats.map(([name,n])=>
   '<div><strong>'+n+'</strong><small>'+name+'</small></div>').join('')+'</div>'+
  (report.ok?'<div class="v17-audit-success">'+icon('circleCheck',20)+
   '<div><strong>Nenhum vínculo inconsistente identificado</strong>'+
   '<small>Verificação de regras demonstrativas, não certificação clínica ou de segurança.</small></div></div>':
   '<div class="v17-audit-warning">'+icon('warning',20)+
   '<strong>'+report.issues.length+' ocorrência(s) precisam de revisão</strong></div>'+
   '<div class="v17-audit-issues">'+rows+'</div>')+
  '<div class="modal-actions">'+btn('Fechar','close-modal','btn btn-primary')+'</div></div>';
}
