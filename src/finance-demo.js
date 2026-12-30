// Essenza V14 — Financeiro exclusivamente demonstrativo. Sem transações reais.
// Valores em centavos; receita faturada, pagamentos recebidos e custos são conceitos distintos.
import {centsOf} from './stock-demo.js';
import {todayISO} from './domain.js';
const moneyName=v=>String(v??'').trim();
const nextFinId=prefix=>prefix+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2,10));
const validDay=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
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
  financeExpenses:Array.isArray(data.financeExpenses)?data.financeExpenses:[]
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
export function addFinanceExpense(db,{description,category='Outros',amount,dueDate,notes=''}) {
 description=moneyName(description);
 if(description.length<3||description.length>130)throw new Error('Descrição da despesa inválida.');
 if(!FINANCE_EXPENSE_CATEGORIES.includes(category))throw new Error('Categoria inválida.');
 if(!validDay(dueDate))throw new Error('Data de vencimento inválida.');
 const amountCents=centsOf(amount);
 if(!amountCents)throw new Error('Despesa deve ter valor maior que zero.');
 const e={id:nextFinId('EXP'),description,category,amountCents,dueDate,status:'open',
  paidOn:null,notes:moneyName(notes).slice(0,200),createdAt:new Date().toISOString()};
 db.financeExpenses.push(e);return e;
}
export function payFinanceExpense(db,id,paidOn=todayISO()){
 const e=db.financeExpenses.find(x=>x.id===id);
 if(!e)throw new Error('Conta não encontrada.');
 if(e.status!=='open')throw new Error('A conta já foi paga.');
 if(!validDay(paidOn))throw new Error('Data de quitação inválida.');
 e.status='paid';e.paidOn=paidOn;return e;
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
export function financeSummary(db,{month=todayISO().slice(0,7)}={}){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw new Error('Competência inválida.');
 const list=financeItems(db,{month}),charges=list.filter(x=>x.kind==='session');
 const paidDuring=db.financePayments.filter(p=>String(p.date).slice(0,7)===month);
 const expenses=db.financeExpenses.filter(e=>e.dueDate.slice(0,7)===month);
 const expensePayments=db.financeExpenses.filter(e=>e.status==='paid'&&e.paidOn?.slice(0,7)===month);
 const costs=db.internalConsumptions.filter(c=>c.at?.slice(0,7)===month);
 const sum=(arr,field)=>arr.reduce((a,x)=>a+Number(x[field]||0),0);
 const billed=sum(list,'charged'),received=sum(paidDuring,'amountCents');
 const outstandingAll=financeItems(db,{}).reduce((sum,x)=>sum+x.open,0);
 const paidExpenses=sum(expensePayments,'amountCents'),materialsCost=sum(costs,'totalCostCents');
 return {
  month,billedServices:sum(charges,'charged'),billedRetail:sum(list.filter(x=>x.kind==='retail'),'charged'),
  billed,received,
  receivableOpen:outstandingAll,payableOpen:db.financeExpenses.filter(x=>x.status==='open').reduce((s,x)=>s+x.amountCents,0),
  dueExpenses:sum(expenses,'amountCents'),paidExpenses,materialsCost,
  netCash:received-paidExpenses,estimatedGrossMargin:billed-materialsCost,
  items:list,expenses:db.financeExpenses.filter(e=>e.dueDate.slice(0,7)===month)
   .sort((a,b)=>a.dueDate.localeCompare(b.dueDate)),
  receipts:paidDuring
 };
}
