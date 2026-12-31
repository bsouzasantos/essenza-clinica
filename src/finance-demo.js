// Essenza V14 — Financeiro exclusivamente demonstrativo. Sem transações reais.
// Valores em centavos; receita faturada, pagamentos recebidos e custos são conceitos distintos.
import {centsOf,receiveStock} from './stock-demo.js';
import {todayISO,isCalendarDate} from './domain.js';
const moneyName=v=>String(v??'').trim();
const nextFinId=prefix=>prefix+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2,10));
const validDay=isCalendarDate;
const paymentMethods=['pix','cash','debit','credit','transfer','other'];
export const FINANCE_METHODS=Object.freeze([
 ['pix','Pix'],['cash','Dinheiro'],['debit','Cartão de débito'],
 ['credit','Cartão de crédito'],['transfer','Transferência'],['other','Outro']
]);
export const FINANCE_EXPENSE_CATEGORIES=Object.freeze(['Aluguel','Materiais','Serviços','Equipe','Marketing','Impostos','Outros']);
const initialPrices=Object.freeze({'PROC-1':8000,'PROC-2':15000,'PROC-3':12000,'PROC-4':21000,'PROC-5':32000,'PROC-6':10000});
export function ensureDemoFinance(data){
 return {
  ...data,
  procedures:(data.procedures||[]).map(p=>Number.isInteger(p.priceCents)&&p.priceCents>=0?p:{...p,priceCents:initialPrices[p.id]??0}),
  procedureCharges:Array.isArray(data.procedureCharges)?data.procedureCharges:[],
  financePayments:Array.isArray(data.financePayments)?data.financePayments:[],
  financeExpenses:Array.isArray(data.financeExpenses)?data.financeExpenses:[],
  financeExpensePayments:Array.isArray(data.financeExpensePayments)?data.financeExpensePayments:[],
  financePlans:Array.isArray(data.financePlans)?data.financePlans:[]
 };
}
export function procedurePrice(db,procedureId){
 const p=db.procedures.find(x=>x.id===procedureId);
 if(!p)throw new Error('Procedimento não encontrado.');
 return p.priceCents||0;
}
export function setProcedurePrice(db,procedureId,price){
 const p=db.procedures.find(x=>x.id===procedureId&&x.active);
 if(!p)throw new Error('Procedimento indisponível.');
 const amount=centsOf(price);
 if(amount>100000000)throw new Error('Preço fora do limite de demonstração.');
 p.priceCents=amount;
 return p;
}
const findSession=(db,sessionId)=>db.sessions.find(s=>s.id===sessionId);
const getSession=(db,sessionId)=>{
 const s=findSession(db,sessionId);
 if(!s)throw new Error('Atendimento não encontrado.');
 return s;
};
const chargeTotal=record=>record.unitPriceCents*record.quantity;
export function chargesForSession(db,sessionId){
 return (db.procedureCharges||[]).filter(x=>x.sessionId===sessionId);
}
export function sessionBilling(db,sessionId){
 const charges=chargesForSession(db,sessionId);
 const charged=charges.reduce((a,c)=>a+chargeTotal(c),0);
 const paid=(db.financePayments||[]).filter(x=>x.kind==='session'&&x.referenceId===sessionId)
  .reduce((a,p)=>a+p.amountCents,0);
 return {charged,paid,open:Math.max(0,charged-paid),charges,hasPricing:charges.length>0};
}
export function addProcedureCharge(db,{sessionId,procedureId,quantity=1,unitPrice,notes=''}) {
 const s=getSession(db,sessionId);
 if(db.financePlans?.some(p=>p.kind==='session'&&p.referenceId===sessionId&&p.status==='active'))throw new Error('Existe acordo ativo. Renegocie o parcelamento antes de alterar cobranças.');
 if(s.status!=='in_progress')throw new Error('Só é possível lançar procedimento durante atendimento em andamento.');
 const p=db.procedures.find(x=>x.id===procedureId&&x.active);
 if(!p)throw new Error('Selecione um procedimento do catálogo.');
 const n=Number(quantity);
 if(!Number.isInteger(n)||n<1||n>30)throw new Error('Quantidade deve estar entre 1 e 30.');
 const unitPriceCents=centsOf(unitPrice);
 if(unitPriceCents>100000000||unitPriceCents*n>100000000)throw new Error('Valor fora do limite.');
 // Rejeitar duplicidades acidentais: para repetir, registre quantidade no lançamento original.
 if(chargesForSession(db,sessionId).some(x=>x.procedureId===procedureId))
  throw new Error('Procedimento já lançado; utilize quantidade ao registrar.');
 const charge={id:nextFinId('CHG'),sessionId,patientId:s.patientId,
  procedureId:p.id,procedureName:p.name,quantity:n,unitPriceCents,
  totalCents:unitPriceCents*n,notes:moneyName(notes).slice(0,200),
  chargedOn:s.date||todayISO(),createdAt:new Date().toISOString()};
 db.procedureCharges.push(charge);return charge;
}
export function removeProcedureCharge(db,id){
 const c=db.procedureCharges.find(x=>x.id===id);
 if(!c)throw new Error('Cobrança não encontrada.');
 const s=getSession(db,c.sessionId);
 if(db.financePlans?.some(p=>p.kind==='session'&&p.referenceId===s.id&&p.status==='active'))throw new Error('Existe acordo ativo. Renegocie antes de excluir cobranças.');
 if(s.status!=='in_progress')throw new Error('Atendimento concluído ou pausado: não é possível alterar valores.');
 const paid=sessionBilling(db,s.id).paid,remaining=sessionBilling(db,s.id).charged-c.totalCents;
 if(paid>remaining)throw new Error('Existem pagamentos que excederiam o novo total. Regularize o financeiro primeiro.');
 db.procedureCharges=db.procedureCharges.filter(x=>x.id!==id);return c;
}
export function missingProcedureCharges(db,s){
 if(!s||s.status==='completed')return [];
 const selected=String(s.data?.procedure||s.service||'').trim();
 const charges=chargesForSession(db,s.id);
 if(!charges.length)return ['Registre o valor cobrado pelo procedimento do atendimento.'];
 if(selected&&!charges.some(x=>x.procedureName===selected))
  return ['Registre o valor cobrado pelo procedimento selecionado: '+selected+'.'];
 return [];
}
export function retailBilling(db,saleId){
 const sale=(db.retailSales||[]).find(x=>x.id===saleId);
 if(!sale)throw new Error('Venda não encontrada.');
 const paid=db.financePayments.filter(x=>x.kind==='retail'&&x.referenceId===saleId).reduce((a,p)=>a+p.amountCents,0);
 return {charged:sale.totalCents,paid,open:Math.max(0,sale.totalCents-paid)};
}
export function recordPayment(db,{kind,referenceId,amount,method,date=todayISO(),notes=''}) {
 if(!['session','retail'].includes(kind))throw new Error('Tipo de pagamento inválido.');
 const billing=kind==='session'?sessionBilling(db,referenceId):retailBilling(db,referenceId);
 if(kind==='session')getSession(db,referenceId);
 const cents=centsOf(amount);
 if(!cents||cents>billing.open)throw new Error('Pagamento deve ser maior que zero e não exceder o saldo devido.');
 if(!paymentMethods.includes(method))throw new Error('Selecione uma forma de pagamento.');
 if(!validDay(date))throw new Error('Data de pagamento inválida.');
 const item={id:nextFinId('PAY'),kind,referenceId,amountCents:cents,method,date,
  notes:moneyName(notes).slice(0,200),createdAt:new Date().toISOString()};
 db.financePayments.push(item);return item;
}
export function addFinanceExpense(db,{description,category='Outros',amount,dueDate,notes='',supplierName='',productId=null,sourceLotId=null}) {
 description=moneyName(description);
 if(description.length<3||description.length>130)throw new Error('Descrição da despesa inválida.');
 if(!FINANCE_EXPENSE_CATEGORIES.includes(category))throw new Error('Categoria inválida.');
 if(!validDay(dueDate))throw new Error('Data de vencimento inválida.');
 const amountCents=centsOf(amount);
 if(!amountCents)throw new Error('Despesa deve ter valor maior que zero.');
 if(productId&&!db.products.some(p=>p.id===productId))throw new Error('Produto da compra não encontrado.');
 const e={id:nextFinId('EXP'),description,category,amountCents,dueDate,status:'open',
  paidOn:null,supplierName:moneyName(supplierName).slice(0,110),productId:productId||null,sourceLotId,
  notes:moneyName(notes).slice(0,200),createdAt:new Date().toISOString()};
 db.financeExpenses.push(e);return e;
}
export function expenseBilling(db,expenseId){
 const e=(db.financeExpenses||[]).find(x=>x.id===expenseId);
 if(!e)throw new Error('Despesa não encontrada.');
 const payments=(db.financeExpensePayments||[]).filter(p=>p.expenseId===expenseId);
 const paid=payments.length?payments.reduce((a,p)=>a+p.amountCents,0):(e.status==='paid'?e.amountCents:0);
 return {charged:e.amountCents,paid,open:Math.max(0,e.amountCents-paid),payments};
}
export function recordExpensePayment(db,{expenseId,amount,method='other',date=todayISO(),notes=''}){
 const e=(db.financeExpenses||[]).find(x=>x.id===expenseId);
 if(!e)throw new Error('Despesa não encontrada.');
 const billing=expenseBilling(db,expenseId);
 if(e.status==='paid'||billing.open===0)throw new Error('Esta despesa já foi paga.');
 const amountCents=centsOf(amount);
 if(!amountCents||amountCents>billing.open)throw new Error('Valor pago deve ser positivo e não ultrapassar o saldo devido.');
 if(!paymentMethods.includes(method))throw new Error('Selecione uma forma de pagamento.');
 if(!validDay(date))throw new Error('Data de pagamento inválida.');
 const pay={id:nextFinId('EXPPAY'),expenseId,amountCents,method,date,
  notes:moneyName(notes).slice(0,200),createdAt:new Date().toISOString()};
 if(!Array.isArray(db.financeExpensePayments))db.financeExpensePayments=[];
 db.financeExpensePayments.push(pay);
 e.status=amountCents===billing.open?'paid':'open';
 e.paidOn=e.status==='paid'?date:null;
 return pay;
}
export function payFinanceExpense(db,id,paidOn=todayISO()){
 const e=db.financeExpenses.find(x=>x.id===id);
 if(!e)throw new Error('Conta não encontrada.');
 const billing=expenseBilling(db,id);
 if(!billing.open||e.status==='paid')throw new Error('A conta já foi paga.');
 recordExpensePayment(db,{expenseId:id,amount:(billing.open/100).toFixed(2),method:'other',date:paidOn});
 return e;
}
export function financeItems(db,{month}={}){
 const within=(date)=>!month||String(date||'').slice(0,7)===month;
 const items=[];
 for(const s of db.sessions||[]){
  const b=sessionBilling(db,s.id);
  if(!b.hasPricing||!within(s.date))continue;
  items.push({kind:'session',id:s.id,patientId:s.patientId,
   label:s.service,date:s.date,charged:b.charged,paid:b.paid,open:b.open,status:s.status});
 }
 for(const sale of db.retailSales||[]){
  const date=String(sale.at||'').slice(0,10);
  if(!within(date))continue;
  const b=retailBilling(db,sale.id);
  items.push({kind:'retail',id:sale.id,patientId:sale.patientId,
   label:'Venda de produtos',date,charged:b.charged,paid:b.paid,open:b.open,status:sale.status});
 }
 return items.sort((a,b)=>b.date.localeCompare(a.date));
}
// Não estimar retrospectivamente pelo preço atual: vendas antigas usam os
// movimentos históricos quando a alocação ainda não armazenava o custo.
export function retailSaleCost(db,sale){
 const lines=sale.lines||[];
 const valid=n=>Number.isInteger(n)&&n>=0;
 let cost=0;
 for(const line of lines){
  const alloc=line.allocations||[];
  const moves=(db.stockMovements||[]).filter(m=>m.reason==='sale'&&m.referenceId===sale.id&&m.productId===line.productId);
  if(alloc.length&&alloc.every(a=>Number.isInteger(a.quantity)&&a.quantity>0&&valid(a.unitCostCents))&&alloc.reduce((n,a)=>n+a.quantity,0)===line.quantity)
   cost+=alloc.reduce((n,a)=>n+a.quantity*a.unitCostCents,0);
  else if(moves.length&&moves.every(m=>Number.isInteger(m.quantity)&&m.quantity<0&&valid(m.unitCostCents))&&moves.reduce((n,m)=>n-m.quantity,0)===line.quantity)
   cost+=moves.reduce((n,m)=>n-m.quantity*m.unitCostCents,0);
  else return null;
 }
 return lines.length?cost:null;
}
export function financeSummary(db,{month=todayISO().slice(0,7)}={}){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw new Error('Competência inválida.');
 const list=financeItems(db,{month}),charges=list.filter(x=>x.kind==='session');
 const paidDuring=db.financePayments.filter(p=>String(p.date).slice(0,7)===month);
 const expenses=db.financeExpenses.filter(e=>e.dueDate.slice(0,7)===month);
 const expensePayments=(db.financeExpensePayments||[]).filter(e=>e.date?.slice(0,7)===month);
 const legacyExpensePayments=db.financeExpenses.filter(e=>e.status==='paid'&&e.paidOn?.slice(0,7)===month&&
   !(db.financeExpensePayments||[]).some(p=>p.expenseId===e.id));
 const costs=db.internalConsumptions.filter(c=>c.at?.slice(0,7)===month);
 const sum=(arr,field)=>arr.reduce((a,x)=>a+Number(x[field]||0),0);
 const billed=sum(list,'charged'),received=sum(paidDuring,'amountCents');
 const outstandingAll=financeItems(db,{}).reduce((sum,x)=>sum+x.open,0);
 const paidExpenses=sum(expensePayments,'amountCents')+sum(legacyExpensePayments,'amountCents'),materialsCost=sum(costs,'totalCostCents');
 const retailCosts=(db.retailSales||[]).filter(s=>String(s.at||'').slice(0,7)===month).map(s=>retailSaleCost(db,s));
 const retailCostIncomplete=retailCosts.some(c=>c===null);
 const retailCost=retailCosts.reduce((sum,c)=>sum+(c??0),0);
 return {
  month,billedServices:sum(charges,'charged'),billedRetail:sum(list.filter(x=>x.kind==='retail'),'charged'),
  billed,received,
  receivableOpen:outstandingAll,payableOpen:db.financeExpenses.reduce((s,x)=>s+expenseBilling(db,x.id).open,0),
  dueExpenses:sum(expenses,'amountCents'),paidExpenses,materialsCost,retailCost,retailCostIncomplete,
  netCash:received-paidExpenses,estimatedGrossMargin:retailCostIncomplete?null:billed-materialsCost-retailCost,
  items:list,expenses:db.financeExpenses.filter(e=>e.dueDate.slice(0,7)===month)
   .sort((a,b)=>a.dueDate.localeCompare(b.dueDate)),
  receipts:paidDuring
 };
}


// V14.1 — Acordos de parcelamento e abatimentos, sem juros automáticos.
const planDayPlus=(first,offset)=>{
 const [y,m,d]=first.split('-').map(Number);
 const target=new Date(Date.UTC(y,m-1+offset,1));
 const year=target.getUTCFullYear(),month=target.getUTCMonth();
 const last=new Date(Date.UTC(year,month+1,0)).getUTCDate();
 return year+'-'+String(month+1).padStart(2,'0')+'-'+String(Math.min(d,last)).padStart(2,'0');
};
export function planForDebt(db,kind,referenceId){
 return (db.financePlans||[]).find(p=>p.kind===kind&&p.referenceId===referenceId&&p.status==='active')||null;
}
const financeDebtBilling=(db,kind,id)=>kind==='expense'?expenseBilling(db,id):
 kind==='session'?sessionBilling(db,id):kind==='retail'?retailBilling(db,id):null;
export function createInstallmentPlan(db,{kind,referenceId,installments,firstDueDate,notes='' }){
 if(!['session','retail','expense'].includes(kind))throw new Error('Tipo de acordo inválido.');
 const debt=financeDebtBilling(db,kind,referenceId);
 if(!debt)throw new Error('Dívida não encontrada.');
 if(!debt.open)throw new Error('Esta dívida não possui saldo em aberto.');
 if(planForDebt(db,kind,referenceId))throw new Error('Já existe parcelamento ativo para esta dívida.');
 const n=Number(installments);
 if(!Number.isInteger(n)||n<1||n>36)throw new Error('Escolha de 1 a 36 parcelas.');
 if(n>debt.open)throw new Error('Quantidade de parcelas excede o saldo em centavos. Cada parcela deve ser de pelo menos R$ 0,01.');
 if(!validDay(firstDueDate))throw new Error('Data do primeiro vencimento inválida.');
 const base=Math.floor(debt.open/n),extra=debt.open%n;
 const entries=Array.from({length:n},(_,i)=>({
  number:i+1,dueDate:planDayPlus(firstDueDate,i),amountCents:base+(i<extra?1:0)
 }));
 const plan={id:nextFinId('PLAN'),kind,referenceId,amountCents:debt.open,
  basePaidCents:debt.paid,installments:entries,notes:moneyName(notes).slice(0,200),
  status:'active',createdAt:new Date().toISOString()};
 if(!Array.isArray(db.financePlans))db.financePlans=[];
 db.financePlans.push(plan);return plan;
}
export function installmentProgress(db,plan,{today=todayISO()}={}){
 if(!plan||!Array.isArray(plan.installments))throw new Error('Acordo inválido.');
 const bill=financeDebtBilling(db,plan.kind,plan.referenceId);
 const totalApplied=Math.min(plan.amountCents,Math.max(0,
  (plan.frozenPaidCents??bill.paid)-plan.basePaidCents));
 let left=totalApplied;
 const entries=plan.installments.map(x=>{
  const paidCents=Math.min(x.amountCents,left);left-=paidCents;
  const openCents=x.amountCents-paidCents;
  const status=!openCents?'paid':paidCents?'partial':x.dueDate<today?'overdue':'pending';
  return {...x,paidCents,openCents,status,overdue:x.dueDate<today&&openCents>0};
 });
 return {plan,charged:plan.amountCents,paid:totalApplied,open:plan.amountCents-totalApplied,
  entries,overdueCents:entries.filter(e=>e.overdue).reduce((a,e)=>a+e.openCents,0),
  nextDue:entries.find(e=>e.openCents>0)||null};
}
export function replaceInstallmentPlan(db,planId,{installments,firstDueDate,notes=''}) {
 const old=(db.financePlans||[]).find(p=>p.id===planId&&p.status==='active');
 if(!old)throw new Error('Acordo ativo não encontrado.');
 const bill=financeDebtBilling(db,old.kind,old.referenceId);
 if(!bill.open)throw new Error('A dívida já está quitada.');
 const clone={...db,financePlans:db.financePlans.filter(p=>p.id!==planId)};
 // Valida as novas parcelas ANTES de encerrar o acordo anterior.
 const next=createInstallmentPlan(clone,{kind:old.kind,referenceId:old.referenceId,installments,firstDueDate,notes});
 old.frozenPaidCents=bill.paid;
 old.status='renegotiated';
 old.replacedAt=new Date().toISOString();
 old.replacedBy=next.id;
 db.financePlans.push(next);
 return next;
}
export function createSupplierStockPurchase(db,{productId,channel,quantity,code,expiresAt='',
 supplierName,unitCost,installments=1,firstDueDate=todayISO(),notes=''}) {
 const product=db.products.find(p=>p.id===productId&&p.active);
 if(!product)throw new Error('Produto inválido para a compra.');
 const count=Number(quantity);
 if(!Number.isInteger(count)||count<1||count>100000)throw new Error('Quantidade inválida.');
 const costCents=centsOf(unitCost);
 if(!costCents)throw new Error('Informe o custo da compra.');
 if(count*costCents>100000000)throw new Error('Valor da compra excede o limite demonstrativo.');
 if(moneyName(supplierName).length<3)throw new Error('Informe o fornecedor fictício.');
 if(!validDay(firstDueDate))throw new Error('Primeiro vencimento inválido.');
 const draft={...db,stockLots:[...(db.stockLots||[])],stockMovements:[...(db.stockMovements||[])],
  financeExpenses:[...(db.financeExpenses||[])],financePlans:[...(db.financePlans||[])]};
 const lot=receiveStock(draft,{productId,channel,quantity:count,code,expiresAt});
 const expense=addFinanceExpense(draft,{
  description:'Compra de '+product.name+' · '+code,category:'Materiais',
  amount:(costCents*count/100).toFixed(2),dueDate:firstDueDate,notes,
  supplierName,productId,sourceLotId:lot.id
 });
 const plan=createInstallmentPlan(draft,{kind:'expense',referenceId:expense.id,installments,firstDueDate,notes});
 lot.financeExpenseId=expense.id;lot.purchaseUnitCostCents=costCents;lot.unitCostCents=costCents;
 const movement=draft.stockMovements.find(m=>m.lotId===lot.id&&m.reason==='receipt');
 if(movement){movement.unitCostCents=costCents;movement.referenceId=expense.id;}
 db.stockLots=draft.stockLots;db.stockMovements=draft.stockMovements;
 db.financeExpenses=draft.financeExpenses;db.financePlans=draft.financePlans;
 return {lot,expense,plan};
}
