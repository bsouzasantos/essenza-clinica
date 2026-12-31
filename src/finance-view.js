// V14 — Financeiro visual da demonstração. Sem cobrança, emissão fiscal ou dados reais.
import {brl} from './stock-demo.js';
import {FINANCE_METHODS,FINANCE_EXPENSE_CATEGORIES,financeSummary,financeItems,sessionBilling,
 chargesForSession,missingProcedureCharges,retailBilling,expenseBilling,planForDebt,installmentProgress} from './finance-demo.js';
import {financeAgreementsMarkup} from './finance-installments-view.js';
import {todayISO,matchesSearch} from './domain.js';
const finDate=day=>{if(!day)return '—';const d=new Date(day+'T12:00:00');return Number.isNaN(d.getTime())?'—':d.toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'});};
const finMoney=cents=>(Number(cents)/100).toFixed(2).replace('.',',');
const statBadge=(status)=>status==='paid'?'Quitado':status==='open'?'Em aberto':status;
export function financePageMarkup(db,ui,{esc,icon,btn,badge}){
 const month=ui.financeMonth||todayISO().slice(0,7),tab=ui.financeTab||'overview';
 const summary=financeSummary(db,{month});
 const ratio=(num,den)=>den?Math.min(100,Math.max(0,Math.round(num*100/den))):0;
 const monthNames=tab==='overview'?Array.from({length:6},(_,i)=>{
  const d=new Date(Number(month.slice(0,4)),Number(month.slice(5,7))-1-i,1,12);
  const current=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
  return {month:current,label:d.toLocaleDateString('pt-BR',{month:'short'}),summary:financeSummary(db,{month:current})};
 }).reverse():[];
 const kpis=[
  {icon:'clipboard',label:'Valor lançado no mês',amount:summary.billed,sub:'Procedimentos e vendas registrados',kind:'green'},
  {icon:'circleCheck',label:'Recebimentos do mês',amount:summary.received,sub:'Pagamentos efetivamente informados',kind:'mint'},
  {icon:'clock',label:'Total a receber',amount:summary.receivableOpen,sub:'Saldos em aberto de todas as datas',kind:'sand'},
  {icon:'bag',label:'Despesas pagas no mês',amount:summary.paidExpenses,sub:'Contas quitadas na competência',kind:'rose'}
 ];
 const cards='<div class="fin-stats">'+kpis.map(x=>'<div class="fin-stat"><span class="fin-stat-icon '+x.kind+'">'+icon(x.icon,20)+'</span><span class="fin-stat-label">'+x.label+'</span>'+
 '<strong>'+esc(brl(x.amount))+'</strong><small>'+x.sub+'</small></div>').join('')+'</div>';
 const bars='<section class="panel fin-card fin-graph"><div class="fin-card-head"><div><span class="fin-eyebrow">ÚLTIMAS COMPETÊNCIAS</span><h2>Recebido × lançado</h2><p>Comparativo demonstrativo de 6 meses.</p></div></div><div class="fin-chart-wrap">'+
 monthNames.map(x=>{const max=Math.max(...monthNames.map(x=>Math.max(x.summary.billed,x.summary.received)),1);
 return '<div class="fin-chart-column"><div class="fin-bars"><span class="fin-bar billed" style="height:'+Math.max(3,ratio(x.summary.billed,max))+'%" title="Lançado: '+esc(brl(x.summary.billed))+'"></span>'+
 '<span class="fin-bar received" style="height:'+Math.max(3,ratio(x.summary.received,max))+'%" title="Recebido: '+esc(brl(x.summary.received))+'"></span></div><small>'+esc(x.label)+'</small></div>';}).join('')+'</div>'+
 '<div class="fin-legend"><span><i class="billed"></i> Lançado</span><span><i class="received"></i> Recebido</span></div></section>';
 const settlement='<section class="panel fin-card"><div class="fin-card-head"><div><span class="fin-eyebrow">RESUMO DO PERÍODO</span><h2>Receitas e custos</h2><p>Valores cobrados não significam valores recebidos.</p></div></div>'+
 '<div class="fin-breakdown">'+[
 ['Procedimentos lançados',summary.billedServices],['Vendas de produtos lançadas',summary.billedRetail],
 ['Recebimentos confirmados',summary.received],['Custo de materiais consumidos',summary.materialsCost],
 ['Custo dos produtos vendidos',summary.retailCostIncomplete?null:summary.retailCost],
 ['Margem bruta estimada',summary.estimatedGrossMargin],['Despesas efetivamente pagas',summary.paidExpenses],['Saldo de caixa simulado',summary.netCash]
 ].map(([name,amount],i)=>'<div class="'+(i===7?'fin-total':'')+'"><span>'+name+'</span><strong>'+(amount===null?'Custo histórico incompleto':esc(brl(amount)))+'</strong></div>').join('')+'</div>'+
 '<p class="fin-card-footnote">O saldo considera apenas recebimentos informados menos despesas pagas. A margem estimada deduz materiais consumidos e custo das mercadorias vendidas; não é lucro contábil.</p></section>';
 const allPeriods=tab!=='overview'&&ui.financeScope==='all';
 const filterActive=tab!=='overview';
 const statusFilter=(open)=>!filterActive||!ui.financeStatus||ui.financeStatus==='all'||(ui.financeStatus==='open'?open>0:open===0);
 const allItems=(allPeriods?financeItems(db,{}):summary.items).filter(x=>statusFilter(x.open)&&(!filterActive||matchesSearch(ui.financeQuery,db.patients.find(p=>p.id===x.patientId)?.name,x.label,x.id)));
 const openItems=allItems.filter(x=>x.open>0);
 const rows=(items)=>items.map(x=>{
 const patient=db.patients.find(p=>p.id===x.patientId);
 return '<article class="fin-invoice"><div class="fin-invoice-icon">'+icon(x.kind==='retail'?'bag':'heart',19)+'</div><div class="fin-invoice-main"><strong>'+esc(patient?.name||'Paciente fictícia')+'</strong><span>'+esc(x.label)+' · '+finDate(x.date)+'</span></div>'+
 '<div class="fin-invoice-values"><strong>'+esc(brl(x.charged))+'</strong><small>Em aberto: '+esc(brl(x.open))+'</small></div>'+
 (x.open>0?(planForDebt(db,x.kind,x.id)?
 btn('Ver parcelas','fin-go-plans','btn btn-quiet','data-kind="'+x.kind+'" data-id="'+esc(x.id)+'"'):
 btn('Parcelar','fin-create-plan','btn btn-quiet','data-kind="'+x.kind+'" data-id="'+esc(x.id)+'"')):'')+
 (x.open>0?btn('Receber','fin-open-payment','btn btn-outline','data-kind="'+x.kind+'" data-id="'+esc(x.id)+'"'):
 '<span class="fin-paid-status">'+icon('check',13)+' Quitado</span>')+'</article>';
 }).join('');
 const receivables='<section class="panel fin-card"><div class="fin-card-head"><div><span class="fin-eyebrow">CONTAS A RECEBER</span><h2>Cobranças e vendas '+(allPeriods?'· todas as datas':'do mês')+'</h2>'+
 '<p>Registro dos pagamentos recebidos, inclusive parciais.</p></div>'+badge(openItems.length+' pendente(s)',openItems.length?'amber':'green')+'</div>'+
 '<div class="fin-invoice-list">'+(rows(allItems)||'<div class="fin-empty">'+icon('clipboard',28)+'<h3>Nenhuma cobrança encontrada</h3><p>Ao lançar valores no atendimento ou registrar vendas, eles aparecerão aqui.</p></div>')+'</div></section>';
 const expenses=(allPeriods?[...db.financeExpenses].sort((a,b)=>a.dueDate.localeCompare(b.dueDate)):summary.expenses).filter(e=>statusFilter(expenseBilling(db,e.id).open)&&(!filterActive||matchesSearch(ui.financeQuery,e.description,e.supplierName,e.category,e.id)));
 const expRows=expenses.map(e=>{
 const bill=expenseBilling(db,e.id),agreement=planForDebt(db,'expense',e.id);
 const next=agreement?installmentProgress(db,agreement).nextDue:null;
 return '<div class="fin-expense"><div class="fin-expense-icon">'+icon('file',19)+'</div><div class="fin-expense-main"><strong>'+esc(e.description)+'</strong>'+
 '<small>'+esc(e.category)+(e.supplierName?' · '+esc(e.supplierName):'')+' · Vencimento '+finDate(e.dueDate)+'</small>'+
 (next?'<small>Próxima parcela: '+finDate(next.dueDate)+'</small>':'')+'</div><div class="fin-expense-amount"><strong>'+esc(brl(e.amountCents))+'</strong>'+
 '<small>'+esc(brl(bill.paid))+' pago · '+esc(brl(bill.open))+' a pagar</small></div>'+
 (bill.open>0?'<div class="fin-expense-actions">'+
 btn('Pagar / abater','fin-open-expense-payment','btn btn-outline','data-id="'+esc(e.id)+'"')+
 (agreement?btn('Ver parcelas','fin-go-plans','btn btn-quiet','data-kind="expense" data-id="'+esc(e.id)+'"'):
 btn('Parcelar','fin-create-plan','btn btn-quiet','data-kind="expense" data-id="'+esc(e.id)+'"'))+
 '</div>':'<span class="fin-paid-status">'+icon('check',13)+' Quitado</span>')+'</div>';
 }).join('');
 const expensePanel='<section class="panel fin-card"><div class="fin-card-head"><div><span class="fin-eyebrow">CONTAS A PAGAR</span><h2>Despesas da clínica</h2>'+
 '<p>Registre uma despesa e confirme quando ela realmente for paga.</p></div>'+
 '<div class="fin-expense-heading-actions">'+btn(icon('plus',16)+' Nova despesa','fin-new-expense','btn btn-primary')+
 btn('Compra de produtos','fin-stock-purchase','btn btn-outline')+'</div></div><div class="fin-expenses">'+
 (expRows||'<div class="fin-empty">'+icon('file',28)+'<h3>Nenhuma despesa encontrada</h3><p>Cadastre uma despesa fictícia para começar.</p></div>')+'</div></section>';
 const notes='<div class="fin-explainer">'+icon('info',18)+'<p><strong>Financeiro demonstrativo.</strong> Um procedimento gera cobrança pelo valor efetivamente informado no atendimento. O recebimento só é computado quando registrado. Nenhum pagamento real ou nota fiscal é processado.</p></div>';
 const tabs='<nav class="fin-tabs">'+[['overview','Visão geral'],['receivables','A receber'],['expenses','A pagar'],['agreements','Parcelamentos']].map(([key,label])=>
 '<button type="button" data-action="fin-tab" data-tab="'+key+'" class="'+(tab===key?'active':'')+'">'+label+'</button>').join('')+'</nav>';
 const filters=tab==='overview'||(tab==='agreements'&&ui.financePlanFocus)?'':'<div class="filter-strip finance-filters"><label class="filter-search"><span>Buscar</span><input type="search" id="finance-query" value="'+esc(ui.financeQuery||'')+'" placeholder="Paciente, serviço ou fornecedor" aria-label="Buscar lançamento"/></label>'+
 '<label><span>Situação</span><select id="finance-status">'+[['all','Todas'],['open','Em aberto'],['paid','Quitadas']].map(([key,label])=>'<option value="'+key+'" '+((ui.financeStatus||'all')===key?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+
 (tab==='agreements'?'':'<label><span>Período da lista</span><select id="finance-scope"><option value="month" '+(!allPeriods?'selected':'')+'>Competência</option><option value="all" '+(allPeriods?'selected':'')+'>Todos os meses</option></select></label>')+'</div>';
 const overview='<div class="fin-overview">'+bars+settlement+'</div><div class="fin-secondary">'+receivables+expensePanel+'</div>';
 const content=tab==='expenses'?expensePanel:tab==='receivables'?receivables:tab==='agreements'?financeAgreementsMarkup(db,{esc,icon,btn,badge},ui):overview;
 return '<div class="fin-root"><div class="fin-head"><div><span class="eyebrow">CONTROLE FINANCEIRO · DEMONSTRAÇÃO</span><h1>Financeiro da clínica</h1>'+
 '<p>Receitas, despesas e valores cobrados em cada atendimento, sem confundir faturamento com recebimento.</p></div>'+
 '<label class="fin-period">Competência<input type="month" id="fin-month" value="'+esc(month)+'"/></label></div>'+cards+tabs+filters+content+notes+'</div>';
}
export function financeEncounterMarkup(db,s,{esc,icon,btn},{showPaymentAction=true}={}){
 const bill=sessionBilling(db,s.id),editable=s.status==='in_progress',missing=missingProcedureCharges(db,s),cost=(db.internalConsumptions||[])
 .filter(x=>x.sessionId===s.id).reduce((sum,x)=>sum+x.totalCostCents,0);
 const lines=bill.charges.map(x=>'<div class="fin-procedure-row"><div><strong>'+esc(x.procedureName)+'</strong><small>'+
 x.quantity+' × '+esc(brl(x.unitPriceCents))+(x.notes?' · '+esc(x.notes):'')+'</small></div><strong>'+esc(brl(x.totalCents))+'</strong>'+
 (editable?btn(icon('close',14),'fin-remove-charge','btn btn-quiet','data-id="'+esc(x.id)+'"'):'')+'</div>').join('');
 return '<section class="fin-encounter-card"><div class="fin-encounter-heading"><div><span class="fin-eyebrow">VALORES DO ATENDIMENTO</span>'+
 '<h3>Procedimentos e valores cobrados</h3><p>Informe quanto foi cobrado por cada procedimento realizado, mesmo que seja gratuito.</p></div>'+
 (editable?btn(icon('plus',15)+' Adicionar valor','fin-new-charge','btn btn-primary'):'')+'</div>'+
 '<div class="fin-encounter-rows">'+(lines||'<div class="fin-charge-empty">'+icon('clock',19)+' Nenhum procedimento com valor registrado neste atendimento.</div>')+'</div>'+
 (missing.length?'<div class="fin-charge-warning">'+icon('warning',17)+' '+esc(missing[0])+'</div>':'')+
 '<div class="fin-encounter-summary"><div><span>Total cobrado</span><strong>'+esc(brl(bill.charged))+'</strong></div>'+
 '<div><span>Já recebido</span><strong>'+esc(brl(bill.paid))+'</strong></div>'+
 '<div class="open"><span>Pendente de recebimento</span><strong>'+esc(brl(bill.open))+'</strong></div></div>'+
 '<div class="fin-encounter-cost">'+icon('package',16)+' Materiais consumidos nesta sessão: <strong>'+esc(brl(cost))+'</strong></div>'+
 (showPaymentAction&&bill.open>0?'<div class="fin-encounter-pay">'+
 btn('Registrar pagamento '+icon('arrow',15),'fin-pay-session','btn btn-outline','data-id="'+esc(s.id)+'"')+
 (planForDebt(db,'session',s.id)?btn('Ver parcelas','fin-go-plans','btn btn-quiet','data-kind="session" data-id="'+esc(s.id)+'"'):
 btn('Criar parcelamento','fin-create-plan','btn btn-outline','data-kind="session" data-id="'+esc(s.id)+'"'))+
 '</div>':'')+
 '<p class="fin-encounter-note">Valor lançado não é pagamento recebido. Você pode concluir o atendimento mesmo com saldo a receber.</p></section>';
}
export function financeChargeModal(db,s,{esc,icon}){
 const options=db.procedures.filter(p=>p.active).map(p=>
 '<option value="'+esc(p.id)+'" data-cents="'+(p.priceCents||0)+'" '+(p.name===s.data.procedure?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 const p=db.procedures.find(p=>p.name===s.data.procedure&&p.active)||db.procedures.find(p=>p.active);
 const defaultMoney=finMoney(p?.priceCents||0);
 return '<form id="fin-charge-form" class="modal-form"><p class="fin-form-hint">Registre o valor efetivamente cobrado neste atendimento. O preço do catálogo é apenas uma sugestão.</p>'+
 '<input type="hidden" name="sessionId" value="'+esc(s.id)+'"/>'+
 '<label class="form-field"><span>Procedimento realizado *</span><select name="procedureId" id="fin-charge-procedure" required>'+options+'</select></label>'+
 '<div class="field-row"><label class="form-field"><span>Quantidade *</span><input name="quantity" type="number" min="1" max="30" value="1" required/></label>'+
 '<label class="form-field"><span>Valor cobrado por unidade (R$) *</span><input id="fin-charge-amount" name="unitPrice" type="text" inputmode="decimal" required value="'+esc(defaultMoney)+'" placeholder="120,00"/></label></div>'+
 '<label class="form-field"><span>Observação opcional</span><textarea name="notes" rows="2" maxlength="200" placeholder="Ex.: valor promocional do atendimento"></textarea></label>'+
 '<div class="fin-form-hint">Se não houve cobrança, informe <strong>0,00</strong>. O lançamento ficará registrado.</div>'+
 '<div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Cancelar</button><button type="submit" class="btn btn-primary">'+icon('check',16)+' Registrar valor cobrado</button></div></form>';
}
export function financePriceModal(db,procedureId,{esc,icon}){
 const p=db.procedures.find(x=>x.id===procedureId);
 if(!p)return '<p>Procedimento não encontrado.</p>';
 return '<form id="fin-price-form" class="modal-form"><p class="fin-form-hint">Este é o preço padrão do catálogo. O valor real poderá ser diferente para cada atendimento.</p>'+
 '<input type="hidden" name="procedureId" value="'+esc(p.id)+'"/>'+
 '<div class="fin-price-service">'+icon('clipboard',20)+' <strong>'+esc(p.name)+'</strong></div>'+
 '<label class="form-field"><span>Preço padrão (R$)</span><input name="price" type="text" inputmode="decimal" required value="'+esc(finMoney(p.priceCents||0))+'"/></label>'+
 '<div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Cancelar</button><button type="submit" class="btn btn-primary">Salvar preço padrão</button></div></form>';
}
export function financePaymentModal(db,{kind,id},{esc,icon}){
 const bill=kind==='session'?sessionBilling(db,id):retailBilling(db,id);
 const agreement=planForDebt(db,kind,id),next=agreement?installmentProgress(db,agreement).nextDue:null;
 const s=kind==='session'?db.sessions.find(x=>x.id===id):null;
 const sale=kind==='retail'?db.retailSales.find(x=>x.id===id):null;
 const person=db.patients.find(p=>p.id===(s?.patientId||sale?.patientId));
 return '<form id="fin-payment-form" class="modal-form"><p class="fin-form-hint">O lançamento de um pagamento é apenas uma simulação. Registre somente valores efetivamente recebidos.</p>'+
 '<input type="hidden" name="kind" value="'+esc(kind)+'"/><input type="hidden" name="referenceId" value="'+esc(id)+'"/>'+
 '<div class="fin-payment-summary"><strong>'+esc(person?.name||'Paciente fictícia')+'</strong><span>Saldo em aberto: '+esc(brl(bill.open))+'</span></div>'+
 (next?'<div class="fin-form-hint">Próxima parcela: '+finDate(next.dueDate)+' · Resta '+esc(brl(next.openCents))+
 '. Informe qualquer valor recebido, mesmo menor que a parcela.</div>':'')+
 '<label class="form-field"><span>Valor recebido / abatimento (R$) *</span><input name="amount" required inputmode="decimal" value="'+esc(finMoney(next?Math.min(next.openCents,bill.open):bill.open))+'"/></label>'+
 '<div class="field-row"><label class="form-field"><span>Forma de pagamento *</span><select name="method">'+FINANCE_METHODS.map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label>'+
 '<label class="form-field"><span>Data do recebimento *</span><input name="date" type="date" value="'+todayISO()+'" required/></label></div>'+
 '<label class="form-field"><span>Observação</span><textarea name="notes" maxlength="200" rows="2"></textarea></label>'+
 '<div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Cancelar</button><button type="submit" class="btn btn-primary">'+icon('check',16)+' Confirmar recebimento</button></div></form>';
}
export function financeExpenseModal(db,{esc,icon}){
 return '<form id="fin-expense-form" class="modal-form"><p class="fin-form-hint">Cadastre uma conta a pagar. A criação da despesa não significa que ela já foi paga.</p>'+
 '<label class="form-field"><span>Descrição *</span><input name="description" required minlength="3" maxlength="130" placeholder="Ex.: Material de escritório fictício"/></label>'+
 '<label class="form-field"><span>Categoria</span><select name="category">'+FINANCE_EXPENSE_CATEGORIES.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('')+'</select></label>'+
 '<label class="form-field"><span>Fornecedor (opcional)</span><input name="supplierName" maxlength="110" placeholder="Fornecedor fictício"/></label>'+
 '<label class="form-field"><span>Produto vinculado (opcional)</span><select name="productId"><option value="">Não vincular a produto</option>'+
 db.products.filter(x=>x.active).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('')+'</select></label>'+
 '<div class="field-row"><label class="form-field"><span>Valor (R$) *</span><input name="amount" inputmode="decimal" required value="100,00"/></label>'+
 '<label class="form-field"><span>Vencimento *</span><input name="dueDate" type="date" required value="'+todayISO()+'"/></label></div>'+
 '<label class="form-field"><span>Número de parcelas (1 = à vista / pagamento único)</span><input type="number" name="installments" min="1" max="36" required value="1"/></label>'+
 '<div class="fin-form-hint">O vencimento informado será o da primeira parcela. O saldo poderá ser abatido aos poucos no Financeiro, independentemente do valor previsto.</div>'+
 '<label class="form-field"><span>Observações</span><textarea name="notes" maxlength="200" rows="2"></textarea></label>'+
 '<div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Cancelar</button><button type="submit" class="btn btn-primary">Registrar conta</button></div></form>';
}
