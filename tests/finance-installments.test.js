import test from 'node:test';
import assert from 'node:assert/strict';
import {seedDemo,createSession} from '../src/domain.js';
import {ensureDemoCare} from '../src/demo-care.js';
import {ensureDemoStock,stockCounts} from '../src/stock-demo.js';
import {ensureDemoFinance,addProcedureCharge,sessionBilling,recordPayment,addFinanceExpense,
 recordExpensePayment,expenseBilling,payFinanceExpense,financeSummary,createInstallmentPlan,
 installmentProgress,planForDebt,replaceInstallmentPlan,createSupplierStockPurchase,removeProcedureCharge} from '../src/finance-demo.js';
const make=()=>ensureDemoFinance(ensureDemoStock(ensureDemoCare(seedDemo(new Date('2026-12-30T12:00:00Z')))));
const session=db=>{const s=createSession('P-1001','Hidratação facial','2026-12-30','SESS-INSTALLMENT');db.sessions.push(s);return s;};
test('acordo cliente divide os centavos sem perda e mostra vencimentos mensais',()=>{
 const db=make(),s=session(db);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'100,00'});
 const plan=createInstallmentPlan(db,{kind:'session',referenceId:s.id,installments:3,firstDueDate:'2027-01-31'});
 assert.deepEqual(plan.installments.map(p=>p.amountCents),[3334,3333,3333]);
 assert.deepEqual(plan.installments.map(p=>p.dueDate),['2027-01-31','2027-02-28','2027-03-31']);
 assert.equal(installmentProgress(db,plan,{today:'2027-02-01'}).overdueCents,3334);
});
test('recebimentos livres abatem a dívida e a parcela mais antiga primeiro',()=>{
 const db=make(),s=session(db);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'240'});
 const plan=createInstallmentPlan(db,{kind:'session',referenceId:s.id,installments:4,firstDueDate:'2027-01-10'});
 recordPayment(db,{kind:'session',referenceId:s.id,amount:'18',method:'pix',date:'2027-01-11'});
 let progress=installmentProgress(db,plan,{today:'2027-01-15'});
 assert.equal(progress.paid,1800);assert.equal(progress.open,22200);
 assert.deepEqual(progress.entries.map(x=>x.paidCents),[1800,0,0,0]);
 recordPayment(db,{kind:'session',referenceId:s.id,amount:'95',method:'cash',date:'2027-01-19'});
 progress=installmentProgress(db,plan);
 assert.deepEqual(progress.entries.map(x=>x.paidCents),[6000,5300,0,0]);
 assert.equal(sessionBilling(db,s.id).open,12700);
});
test('acordo depois de entrada prévia parcela apenas o saldo restante',()=>{
 const db=make(),s=session(db);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'200'});
 recordPayment(db,{kind:'session',referenceId:s.id,amount:'70',method:'pix'});
 const plan=createInstallmentPlan(db,{kind:'session',referenceId:s.id,installments:2,firstDueDate:'2027-01-15'});
 assert.equal(plan.basePaidCents,7000);assert.equal(plan.amountCents,13000);
 recordPayment(db,{kind:'session',referenceId:s.id,amount:'10',method:'cash'});
 assert.equal(installmentProgress(db,plan).paid,1000);
});
test('evita acordo duplicado e pagamentos acima do saldo',()=>{
 const db=make(),s=session(db);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'70'});
 createInstallmentPlan(db,{kind:'session',referenceId:s.id,installments:2,firstDueDate:'2027-01-15'});
 assert.throws(()=>createInstallmentPlan(db,{kind:'session',referenceId:s.id,installments:3,firstDueDate:'2027-01-15'}),/Já existe/);
 assert.throws(()=>recordPayment(db,{kind:'session',referenceId:s.id,amount:'71',method:'pix'}),/exceder/);
 assert.equal(db.financePayments.length,0);
});
test('bloqueia alteração da cobrança clínica após acordo ativo',()=>{
 const db=make(),s=session(db);
 const c=addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'120'});
 createInstallmentPlan(db,{kind:'session',referenceId:s.id,installments:2,firstDueDate:'2027-01-15'});
 assert.throws(()=>addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-2',unitPrice:'80'}),/acordo ativo/);
 assert.throws(()=>removeProcedureCharge(db,c.id),/acordo ativo/);
});
test('renegociar preserva acordo anterior e cria novo apenas com saldo remanescente',()=>{
 const db=make(),s=session(db);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'300'});
 const p=createInstallmentPlan(db,{kind:'session',referenceId:s.id,installments:3,firstDueDate:'2027-01-05'});
 recordPayment(db,{kind:'session',referenceId:s.id,amount:'110',method:'pix'});
 const q=replaceInstallmentPlan(db,p.id,{installments:2,firstDueDate:'2027-02-10'});
 assert.equal(p.status,'renegotiated');assert.equal(p.frozenPaidCents,11000);
 assert.equal(installmentProgress(db,p).paid,11000);
 assert.equal(q.amountCents,19000);assert.equal(planForDebt(db,'session',s.id).id,q.id);
 assert.equal(installmentProgress(db,q).open,19000);
});
test('compra de estoque parcelada gera entrada e dívida de fornecedor vinculadas',()=>{
 const db=make(),before=stockCounts(db,'SKU-101','internal').available;
 const item=createSupplierStockPurchase(db,{productId:'SKU-101',channel:'internal',
  quantity:5,code:'COMPRATEST-001',supplierName:'Fornecedor demonstração',
  unitCost:'33,50',installments:3,firstDueDate:'2027-01-08'});
 assert.equal(stockCounts(db,'SKU-101','internal').available,before+5);
 assert.equal(item.expense.amountCents,16750);assert.equal(item.expense.sourceLotId,item.lot.id);
 assert.equal(item.plan.installments.length,3);
 assert.equal(expenseBilling(db,item.expense.id).open,16750);
});
test('compra rejeitada por lote duplicado não cria dívida',()=>{
 const db=make(),oldLots=db.stockLots.length,oldExpenses=db.financeExpenses.length;
 assert.throws(()=>createSupplierStockPurchase(db,{productId:'SKU-101',channel:'internal',quantity:3,
  code:'SER-A26',supplierName:'Fornecedor demonstração',unitCost:'33,50',installments:2,firstDueDate:'2027-01-08'}),/Lote já/);
 assert.equal(db.stockLots.length,oldLots);assert.equal(db.financeExpenses.length,oldExpenses);
});
test('parcela de fornecedor pode ser abatida aos poucos, sem marcar a dívida paga cedo',()=>{
 const db=make();
 const e=addFinanceExpense(db,{description:'Compra de materiais',category:'Materiais',amount:'900',dueDate:'2027-01-10',supplierName:'Fornecedor X'});
 const plan=createInstallmentPlan(db,{kind:'expense',referenceId:e.id,installments:3,firstDueDate:'2027-01-10'});
 recordExpensePayment(db,{expenseId:e.id,amount:'80',method:'pix',date:'2027-01-11'});
 let bill=expenseBilling(db,e.id);
 assert.deepEqual([bill.paid,bill.open,e.status],[8000,82000,'open']);
 let flow=installmentProgress(db,plan);
 assert.deepEqual(flow.entries.map(x=>x.openCents),[22000,30000,30000]);
 recordExpensePayment(db,{expenseId:e.id,amount:'820',method:'transfer',date:'2027-01-19'});
 bill=expenseBilling(db,e.id);
 assert.deepEqual([bill.paid,bill.open,e.status],[90000,0,'paid']);
 assert.equal(installmentProgress(db,plan).open,0);
 assert.throws(()=>recordExpensePayment(db,{expenseId:e.id,amount:'1'}),/já foi paga/);
});
test('sumário mensal usa pagamentos efetivos parciais, não o valor da compra como despesa paga',()=>{
 const db=make();
 const e=addFinanceExpense(db,{description:'Equipamentos parcela',amount:'1200',dueDate:'2027-01-15'});
 createInstallmentPlan(db,{kind:'expense',referenceId:e.id,installments:4,firstDueDate:'2027-01-15'});
 recordExpensePayment(db,{expenseId:e.id,amount:'100',method:'pix',date:'2027-01-15'});
 const jan=financeSummary(db,{month:'2027-01'});
 assert.equal(jan.paidExpenses,10000);
 assert.equal(jan.payableOpen,110000);
 assert.equal(jan.dueExpenses,120000);
 const dec=financeSummary(db,{month:'2026-12'});assert.equal(dec.paidExpenses,0);
});
test('despesas antigas quitadas sem detalhes de pagamento continuam quitadas',()=>{
 const db=make();
 const e=addFinanceExpense(db,{description:'Pagamento antigo',amount:'60',dueDate:'2026-12-30'});
 e.status='paid';e.paidOn='2026-12-30';
 assert.equal(expenseBilling(db,e.id).open,0);
 assert.equal(financeSummary(db,{month:'2026-12'}).paidExpenses,6000);
});
test('quitação integral legada ainda funciona para despesas sem parcelas',()=>{
 const db=make();
 const e=addFinanceExpense(db,{description:'Despesa pequena',amount:'45',dueDate:'2026-12-30'});
 payFinanceExpense(db,e.id,'2026-12-30');
 assert.equal(expenseBilling(db,e.id).paid,4500);assert.equal(e.status,'paid');
 assert.equal(financeSummary(db,{month:'2026-12'}).paidExpenses,4500);
});
test('parcelamento de venda para paciente não altera estoque, apenas recebíveis',()=>{
 const db=make(),sale={id:'SALE-TEST',patientId:'P-1001',totalCents:9000,at:'2026-12-30T12:00:00Z',status:'completed'};
 db.retailSales.push(sale);
 const p=createInstallmentPlan(db,{kind:'retail',referenceId:sale.id,installments:3,firstDueDate:'2027-01-10'});
 recordPayment(db,{kind:'retail',referenceId:sale.id,amount:'1,50',method:'pix',date:'2027-01-10'});
 assert.equal(installmentProgress(db,p).open,8850);
 assert.equal(db.stockMovements.length,0);
});
