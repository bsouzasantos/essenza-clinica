import test from 'node:test';
import assert from 'node:assert/strict';
import {seedDemo,createSession} from '../src/domain.js';
import {ensureDemoCare} from '../src/demo-care.js';
import {ensureDemoStock,recordRetailSale,recordConsumption} from '../src/stock-demo.js';
import {ensureDemoFinance,setProcedurePrice,addProcedureCharge,removeProcedureCharge,missingProcedureCharges,
 sessionBilling,retailBilling,recordPayment,addFinanceExpense,payFinanceExpense,financeSummary,financeItems} from '../src/finance-demo.js';
const make=()=>ensureDemoFinance(ensureDemoStock(ensureDemoCare(seedDemo(new Date('2026-12-30T12:00:00Z')))));
const session=db=>{const s=createSession('P-1001','Hidratação facial','2026-12-30','S-TEST');db.sessions.push(s);return s;};
test('migração adiciona preços padrão só a procedimentos sem preço, preserva versões antigas',()=>{
 const db=make();assert.equal(db.procedures.find(x=>x.id==='PROC-3').priceCents,12000);
 db.procedures[2].priceCents=18600;db.financePayments=[];const next=ensureDemoFinance(db);
 assert.equal(next.procedures[2].priceCents,18600);assert.equal(next.financePayments.length,0);
});
test('atendimento exige valor individual por procedimento, inclusive valor gratuito explícito',()=>{
 const db=make(),s=session(db);assert.equal(missingProcedureCharges(db,s).length,1);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',quantity:1,unitPrice:'0,00'});
 assert.equal(missingProcedureCharges(db,s).length,0);assert.equal(sessionBilling(db,s.id).charged,0);
});
test('múltiplos procedimentos podem ter preços efetivos diferentes do catálogo',()=>{
 const db=make(),s=session(db);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',quantity:2,unitPrice:'89,90'});
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-2',quantity:1,unitPrice:'150,00'});
 assert.equal(sessionBilling(db,s.id).charged,32980);
 assert.equal(db.procedures.find(x=>x.id==='PROC-3').priceCents,12000);
});
test('o mesmo procedimento não pode ser inserido duas vezes por engano',()=>{
 const db=make(),s=session(db);addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'120'});
 assert.throws(()=>addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'120'}),/já lançado/);
});
test('ao alterar o procedimento principal, deve ter cobrança correspondente',()=>{
 const db=make(),s=session(db);addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'120'});
 s.data.procedure='Peeling';assert.equal(missingProcedureCharges(db,s).length,1);
});
test('pagamento parcial vinculado a sessão e valor recebido separado de cobrado',()=>{
 const db=make(),s=session(db);addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'200'});
 recordPayment(db,{kind:'session',referenceId:s.id,amount:'80',method:'pix',date:'2026-12-30'});
 assert.deepEqual(Object.fromEntries(Object.entries(sessionBilling(db,s.id)).filter(([k])=>['charged','paid','open'].includes(k))),{charged:20000,paid:8000,open:12000});
 assert.throws(()=>recordPayment(db,{kind:'session',referenceId:s.id,amount:'121',method:'cash'}),/exceder/);
});
test('não remover cobrança que deixaria pagamentos excedentes',()=>{
 const db=make(),s=session(db);const a=addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'150'});
 recordPayment(db,{kind:'session',referenceId:s.id,amount:'50',method:'pix'});
 assert.throws(()=>removeProcedureCharge(db,a.id),/pagamentos/);
});
test('conclusão impede edição posterior do preço efetivamente registrado',()=>{
 const db=make(),s=session(db),c=addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'70'});
 s.status='completed';assert.throws(()=>removeProcedureCharge(db,c.id),/concluído/);
 assert.throws(()=>addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-2',unitPrice:'10'}),/andamento/);
});
test('alterar preço de tabela não muda lançamentos anteriores',()=>{
 const db=make(),s=session(db);
 addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'95'});
 setProcedurePrice(db,'PROC-3','160,00');
 assert.equal(sessionBilling(db,s.id).charged,9500);
 assert.equal(db.procedures[2].priceCents,16000);
});
test('venda de estoque continua independente de recebimento até pagar',()=>{
 const db=make();const sale=recordRetailSale(db,{patientId:'P-1001',lines:[{productId:'SKU-101',quantity:1}]});
 assert.equal(retailBilling(db,sale.id).open,9900);
 recordPayment(db,{kind:'retail',referenceId:sale.id,amount:'99,00',method:'debit',date:'2026-12-30'});
 assert.equal(retailBilling(db,sale.id).open,0);
});
test('despesas podem ficar em aberto e ser quitadas uma única vez',()=>{
 const db=make();const e=addFinanceExpense(db,{description:'Aluguel fictício',category:'Aluguel',amount:'1300,00',dueDate:'2026-12-30'});
 assert.equal(e.status,'open');
 payFinanceExpense(db,e.id,'2026-12-31');assert.equal(e.status,'paid');
 assert.throws(()=>payFinanceExpense(db,e.id),/já foi paga/);
});
test('resumo separa valores cobrados, recebidos, a receber, custos e despesas',()=>{
 const db=make(),s=session(db);addProcedureCharge(db,{sessionId:s.id,procedureId:'PROC-3',unitPrice:'200'});
 recordPayment(db,{kind:'session',referenceId:s.id,amount:'50',method:'pix',date:'2026-12-30'});
 const expense=addFinanceExpense(db,{description:'Aluguel fictício',amount:'30',dueDate:'2026-12-30'});
 payFinanceExpense(db,expense.id,'2026-12-30');
 recordConsumption(db,{productId:'SKU-104',procedureId:'PROC-3',quantity:2});
 const r=financeSummary(db,{month:'2026-12'});
 assert.equal(r.billedServices,20000);assert.equal(r.received,5000);
 assert.equal(r.receivableOpen,15000);assert.equal(r.paidExpenses,3000);
 assert.equal(r.materialsCost,2500);assert.equal(r.netCash,2000);
});
test('preço negativo não pode ser cadastrado; mês inválido rejeitado',()=>{
 const db=make();assert.throws(()=>setProcedurePrice(db,'PROC-3','-10'),/válido/);
 assert.throws(()=>financeSummary(db,{month:'2026-13'}),/Competência/);
});
test('sessões antigas concluídas sem preços ficam sem cobrança automática',()=>{
 const db=make(),s=session(db);s.status='completed';
 assert.equal(sessionBilling(db,s.id).hasPricing,false);
 assert.equal(financeItems(db,{month:'2026-12'}).length,0);
});
