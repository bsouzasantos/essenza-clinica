// Essenza V14.1 — Visualização de acordos e amortizações fictícias, sem bancos.
import {planForDebt,installmentProgress,sessionBilling,retailBilling,expenseBilling,
 FINANCE_METHODS} from './finance-demo.js';
import {brl} from './stock-demo.js';
import {todayISO,matchesSearch} from './domain.js';
const instDate=value=>{const d=new Date(value+'T12:00:00');return Number.isNaN(d.getTime())?'—':d.toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'});};
const instMoney=v=>(v/100).toFixed(2).replace('.',',');
const instReference=(db,p)=>{
 if(p.kind==='expense'){const exp=db.financeExpenses.find(e=>e.id===p.referenceId);return {title:exp?.description||'Conta do fornecedor',
  party:exp?.supplierName||'Fornecedor / despesa da clínica'};}
 if(p.kind==='retail'){const sale=db.retailSales.find(s=>s.id===p.referenceId);return {title:'Compra de produtos',party:db.patients.find(x=>x.id===sale?.patientId)?.name||'Cliente fictícia'};}
 const session=db.sessions.find(x=>x.id===p.referenceId);
 return {title:session?.service||'Atendimento',party:db.patients.find(x=>x.id===session?.patientId)?.name||'Cliente fictícia'};
};
const financeLabel=kind=>kind==='expense'?'A pagar':kind==='retail'?'Venda de produtos':'Procedimento';
export function financeAgreementsMarkup(db,{esc,icon,btn,badge},ui={}){
 const all=(db.financePlans||[]).slice().reverse(),plans=all.filter(x=>x.status==='active');
 const progressById=new Map(all.map(p=>[p.id,installmentProgress(db,p)]));
 const totalReceivable=plans.filter(p=>p.kind!=='expense').reduce((a,p)=>a+progressById.get(p.id).open,0);
 const totalPayable=plans.filter(p=>p.kind==='expense').reduce((a,p)=>a+progressById.get(p.id).open,0);
 const overdue=plans.reduce((a,p)=>a+progressById.get(p.id).overdueCents,0);
 const overview='<div class="fin-plan-kpis">'+[
  ['Acordos ativos',String(plans.length)],['Parcelado a receber',brl(totalReceivable)],
  ['Parcelado a pagar',brl(totalPayable)],['Vencido em aberto',brl(overdue)]
 ].map(([label,value])=>'<div><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>').join('')+'</div>';
 const focused=all.find(p=>p.id===ui.financePlanFocus);
 const visible=focused?[focused]:all.filter(p=>{
  const ref=instReference(db,p),open=progressById.get(p.id).open;
  return matchesSearch(ui.financeQuery,ref.title,ref.party,p.id)&&(!ui.financeStatus||ui.financeStatus==='all'||(p.status==='active'&&(ui.financeStatus==='open'?open>0:open===0)));
 });
 const planRows=visible.map(plan=>{
  const ref=instReference(db,plan),p=progressById.get(plan.id),status=plan.status==='renegotiated'?'Renegociado':p.open===0?'Quitado':'Ativo';
  const rows=p.entries.map(part=>
   '<div class="fin-plan-installment"><span class="fin-plan-number">'+String(part.number).padStart(2,'0')+'</span>'+
   '<div><strong>'+instDate(part.dueDate)+'</strong><small>'+(
    part.openCents===0?'Quitada':part.paidCents?'Pagamento parcial':part.overdue?'Vencida':'Aguardando vencimento')+
   '</small></div><div class="fin-plan-values"><strong>'+esc(brl(part.amountCents))+'</strong>'+
   '<small>'+esc(brl(part.openCents))+' em aberto</small></div></div>'
  ).join('');
  const historicalPayments=(plan.kind==='expense'?(db.financeExpensePayments||[]):(db.financePayments||[]))
   .filter(x=>plan.kind==='expense'?x.expenseId===plan.referenceId:
    x.kind===plan.kind&&x.referenceId===plan.referenceId)
   .filter(x=>!x.createdAt||x.createdAt>=plan.createdAt)
   .filter(x=>!plan.replacedAt||!x.createdAt||x.createdAt<=plan.replacedAt)
   .sort((a,b)=>(a.date||'').localeCompare(b.date||''));
  const ledger='<div class="fin-plan-ledger"><strong>Histórico de abatimentos</strong>'+
   (historicalPayments.length?historicalPayments.map(item=>
    '<div><span>'+instDate(item.date)+' · '+esc(item.method||'Outro')+'</span><strong>'+esc(brl(item.amountCents))+'</strong></div>'
   ).join(''):'<p>Nenhum pagamento registrado neste acordo.</p>')+'</div>';
  const action=plan.status==='active'&&p.open>0?(
   btn(plan.kind==='expense'?'Pagar / abater':'Receber / abater','fin-pay-agreement','btn btn-primary',
    'data-kind="'+plan.kind+'" data-id="'+esc(plan.referenceId)+'"')+
   btn('Renegociar','fin-renegotiate','btn btn-outline','data-id="'+esc(plan.id)+'"')
  ):'';
  return '<article class="panel fin-plan-card" data-plan-id="'+esc(plan.id)+'"><div class="fin-plan-card-head"><div><span class="fin-eyebrow">'+financeLabel(plan.kind)+
   '</span><h3>'+esc(ref.title)+'</h3><p>'+esc(ref.party)+'</p></div>'+badge(status,plan.status!=='active'?'neutral':p.open===0?'green':p.overdueCents?'amber':'neutral')+'</div>'+
   '<div class="fin-plan-totals"><div><span>Valor acordado</span><strong>'+esc(brl(p.charged))+'</strong></div>'+
   '<div><span>Abatido</span><strong>'+esc(brl(p.paid))+'</strong></div>'+
   '<div><span>Saldo parcelado</span><strong>'+esc(brl(p.open))+'</strong></div></div>'+
   '<div class="fin-plan-progress"><span style="width:'+(p.charged?Math.round(p.paid/p.charged*100):0)+'%"></span></div>'+
   '<div class="fin-plan-meta"><span>'+plan.installments.length+' parcela(s)</span><span>'+
   (p.nextDue?'Próximo vencimento: '+instDate(p.nextDue.dueDate):'Acordo quitado')+'</span></div>'+
   '<details class="fin-plan-details" '+(focused?'open':'')+'><summary>Ver parcelas e pagamentos</summary><div>'+rows+ledger+'</div></details>'+
   (action?'<div class="fin-plan-actions">'+action+'</div>':'')+'</article>';
 }).join('');
 return '<section class="fin-agreements"><div class="fin-agreements-heading"><div><span class="fin-eyebrow">ACORDOS FINANCEIROS</span><h2>Parcelamentos e abatimentos</h2>'+
 '<p>Cada pagamento, mesmo menor que uma parcela, é abatido das parcelas mais antigas. Sem juros ou encargos automáticos.</p></div></div>'+
 (focused?'<div class="filter-strip fin-context">'+(ui.financePlanBack?btn(icon('back',16)+' Voltar','fin-back-plan','btn btn-outline'):'')+btn('Todos os acordos','fin-all-plans','btn btn-outline')+'</div>':overview)+'<div class="fin-plan-list">'+(planRows||'<div class="panel fin-plan-empty">'+icon('calendar',28)+
 '<h3>Nenhum acordo encontrado</h3><p>Altere os filtros ou use Parcelar na cobrança correspondente.</p></div>')+
 '</div></section>';
}
export function financeAgreementModal(db,{kind,referenceId,planId=null},{esc,icon}){
 const old=planId?(db.financePlans||[]).find(p=>p.id===planId):planForDebt(db,kind,referenceId);
 const bill=kind==='expense'?expenseBilling(db,referenceId):kind==='retail'?retailBilling(db,referenceId):sessionBilling(db,referenceId);
 const ref=instReference(db,{kind,referenceId}),remaining=bill.open;
 const first=new Date();first.setDate(first.getDate()+30);
 const date=first.toLocaleDateString('sv-SE');
 return '<form id="fin-plan-form" class="modal-form"><div class="fin-form-hint">Acordo fictício com parcelas mensais e sem juros. Pagamentos de qualquer valor serão abatidos do saldo, mesmo menores que uma parcela.</div>'+
 '<input type="hidden" name="kind" value="'+esc(kind)+'"/><input type="hidden" name="referenceId" value="'+esc(referenceId)+'"/>'+
 (old?'<input type="hidden" name="planId" value="'+esc(old.id)+'"/>':'')+
 '<div class="fin-install-summary"><div><strong>'+esc(ref.party)+'</strong><small>'+esc(ref.title)+'</small></div>'+
 '<strong>'+esc(brl(remaining))+' pendente</strong></div>'+
 '<div class="field-row"><label class="form-field"><span>Quantidade de parcelas</span><input type="number" name="installments" min="1" max="'+Math.min(36,remaining)+'" value="'+Math.min(3,remaining)+'" required/></label>'+
 '<label class="form-field"><span>Primeiro vencimento</span><input type="date" name="firstDueDate" required value="'+date+'"/></label></div>'+
 '<label class="form-field"><span>Observação do acordo (opcional)</span><textarea name="notes" rows="2" maxlength="200" placeholder="Ex.: acordo verbal com cliente ou fornecedor"></textarea></label>'+
 '<div class="fin-form-hint">O valor da dívida não aumenta com este acordo. Para renegociar, será parcelado apenas o saldo não pago; o histórico anterior permanece.</div>'+
 '<div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Cancelar</button>'+
 '<button type="submit" class="btn btn-primary">'+icon('check',16)+' '+(old?'Confirmar renegociação':'Criar acordo')+'</button></div></form>';
}
export function financeExpensePaymentModal(db,expenseId,{esc,icon}){
 const e=db.financeExpenses.find(x=>x.id===expenseId),bill=expenseBilling(db,expenseId);
 const plan=planForDebt(db,'expense',expenseId),progress=plan?installmentProgress(db,plan):null;
 const initial=progress?.nextDue?Math.min(progress.nextDue.openCents,bill.open):bill.open;
 return '<form id="fin-expense-payment-form" class="modal-form"><div class="fin-form-hint">Pague ou abata somente o valor efetivamente entregue ao fornecedor. Você pode pagar menos de uma parcela.</div>'+
 '<input type="hidden" name="expenseId" value="'+esc(expenseId)+'"/><div class="fin-install-summary"><div><strong>'+esc(e.description)+'</strong>'+
 '<small>'+esc(e.supplierName||'Fornecedor fictício')+'</small></div><strong>'+esc(brl(bill.open))+' a pagar</strong></div>'+
 (progress?.nextDue?'<div class="fin-form-hint">Próxima parcela: '+instDate(progress.nextDue.dueDate)+' · Restante: '+esc(brl(progress.nextDue.openCents))+'</div>':'')+
 '<label class="form-field"><span>Valor efetivamente pago (R$)</span><input name="amount" inputmode="decimal" value="'+instMoney(initial)+'" required/></label>'+
 '<div class="field-row"><label class="form-field"><span>Forma de pagamento</span><select name="method">'+FINANCE_METHODS.map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'</select></label>'+
 '<label class="form-field"><span>Data do pagamento</span><input name="date" type="date" value="'+todayISO()+'" required/></label></div>'+
 '<label class="form-field"><span>Observações (opcional)</span><input name="notes" maxlength="200" placeholder="Ex.: abatimento parcial"/></label>'+
 '<div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Cancelar</button>'+
 '<button type="submit" class="btn btn-primary">'+icon('check',16)+' Registrar abatimento</button></div></form>';
}
