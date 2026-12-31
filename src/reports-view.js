import {REPORT_TABS,reportProfessionals,buildManagementReport,reportMonthRange} from './reports-demo.js';
import {brl} from './stock-demo.js';
import {formatDate,todayISO} from './domain.js';
const reportFormat=(value,format)=>value===null||value===undefined?'Não disponível':format==='money'?brl(value):format==='number'?Number(value).toLocaleString('pt-BR'):String(value);
export function managementReportMarkup(report,{esc}){
 const table=t=>'<section class="panel report-table-card"><header><h2>'+esc(t.title)+'</h2><p>'+esc(t.note)+'</p></header>'+
 (t.rows.length?'<div class="report-table-scroll" tabindex="0" role="region" aria-label="'+esc(t.title)+'"><table><thead><tr>'+t.columns.map(c=>'<th scope="col" class="'+(c.format==='text'?'':'report-number')+'">'+esc(c.label)+'</th>').join('')+'</tr></thead><tbody>'+
 t.rows.map(row=>'<tr>'+row.map((v,i)=>'<'+(i===0?'th scope="row"':'td')+' class="'+(t.columns[i].format==='text'?'':'report-number')+'">'+esc(reportFormat(v,t.columns[i].format))+'</'+(i===0?'th':'td')+'>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p class="report-empty">Nenhum registro neste recorte.</p>')+'</section>';
 return '<div class="report-content"><div class="report-context"><h2>'+esc(report.title)+'</h2><p><strong>'+esc(formatDate(report.from,{day:'2-digit',month:'2-digit',year:'numeric'}))+' a '+esc(formatDate(report.to,{day:'2-digit',month:'2-digit',year:'numeric'}))+'</strong> · '+esc(report.scope)+'</p><p>'+esc(report.basis)+'</p></div>'+
 '<div class="report-metrics">'+report.metrics.map(m=>'<div class="panel report-metric"><span>'+esc(m.label)+'</span><strong>'+esc(reportFormat(m.value,m.format))+'</strong>'+(m.note?'<small>'+esc(m.note)+'</small>':'')+'</div>').join('')+'</div>'+report.tables.map(table).join('')+'</div>';
}
export function managementReportsPage(db,ui,{esc,icon,btn}){
 const tab=ui.reportTab||'clinical',range=reportMonthRange(),from=ui.reportFrom??range.from,to=ui.reportTo??range.to,professional=ui.reportProfessional||'all';
 let report,error;
 try{report=buildManagementReport(db,tab,{from,to,professional});}catch(e){error=e.message;}
 const options=reportProfessionals(db).map(([id,name])=>'<option value="'+esc(id)+'" '+(professional===id?'selected':'')+'>'+esc(name)+'</option>').join('');
 const tabs=REPORT_TABS.map(([key,label])=>'<button type="button" data-action="report-tab" data-tab="'+key+'" aria-pressed="'+(tab===key)+'" class="'+(tab===key?'active':'')+'">'+esc(label)+'</button>').join('');
 return '<div class="reports-root"><div class="heading report-heading"><div><div class="eyebrow">GESTÃO · RELATÓRIOS</div><h1>Relatórios da clínica</h1><p>Consolidação dos registros fictícios já existentes na Essenza.</p></div><div class="report-actions">'+
 btn(icon('save',16)+' Exportar CSV','report-export','btn btn-outline',report?'':'disabled')+btn(icon('file',16)+' Imprimir / PDF','report-print','btn btn-primary',report?'':'disabled')+'</div></div>'+
 '<section class="panel report-controls"><div class="report-filters"><label><span>De</span><input type="date" id="report-from" value="'+esc(from)+'" required /></label><label><span>Até</span><input type="date" id="report-to" value="'+esc(to)+'" required /></label><label><span>Profissional</span><select id="report-professional">'+options+'</select></label></div><div class="report-presets">'+btn('Mês atual','report-month','btn btn-quiet','data-offset="0"')+btn('Mês anterior','report-month','btn btn-quiet','data-offset="-1"')+btn('Limpar filtros','report-reset','btn btn-quiet')+'</div></section>'+
 '<nav class="report-tabs" aria-label="Tipo de relatório">'+tabs+'</nav>'+
 (report?managementReportMarkup(report,{esc}):'<div class="panel report-error" role="alert">'+esc(error)+'</div>')+'</div>';
}
export function printableManagementReport(report,esc){
 return '<div class="report-printable"><header class="report-print-header"><strong>essenza.</strong><span>Relatório gerencial · demonstração</span><p>Dados fictícios · consulta em '+esc(formatDate(report.today,{day:'2-digit',month:'2-digit',year:'numeric'}))+'</p></header>'+managementReportMarkup(report,{esc})+'</div>';
}
