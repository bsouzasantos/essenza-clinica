import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import {seedDemo,createSession} from '../src/domain.js';
import {ensureDemoCare} from '../src/demo-care.js';
import {ensureAgendaPro} from '../src/agenda-pro.js';
import {ensureDemoStock,recordConsumption,recordRetailSale,transferStock,stockCounts} from '../src/stock-demo.js';
import {ensureDemoFinance,addProcedureCharge,recordPayment,createInstallmentPlan,addFinanceExpense,recordExpensePayment,financeSummary} from '../src/finance-demo.js';
import {reportMonthRange,buildManagementReport,managementReportCsv,reportProfessionals} from '../src/reports-demo.js';
const today='2026-12-31',filters={from:'2026-12-01',to:today,today,professional:'all'};
const setup=()=>ensureDemoFinance(ensureDemoStock(ensureAgendaPro(ensureDemoCare(seedDemo(new Date(today+'T12:00:00Z'))))));
const get=(db,tab,extra={})=>buildManagementReport(db,tab,{...filters,...extra});
const metric=(r,label)=>r.metrics.find(x=>x.label===label)?.value;
const table=(r,title)=>r.tables.find(x=>x.title===title);
function addSession(db,id,date,professionalId,price='100,00',patientId='P-1001'){
 const s=createSession(patientId,'Hidratação facial',date,id);s.professionalId=professionalId;db.sessions.push(s);
 if(price!==null)addProcedureCharge(db,{sessionId:id,procedureId:'PROC-3',unitPrice:price});
 return s;
}
test('V18.5 calendário, mês anterior e intervalo inválido',()=>{
 assert.deepEqual(reportMonthRange('2027-01-04',-1),{from:'2026-12-01',to:'2026-12-31'});
 assert.deepEqual(reportMonthRange('2028-02-02'),{from:'2028-02-01',to:'2028-02-29'});
 assert.throws(()=>get(setup(),'clinical',{from:'2026-02-30'}),/período válido/);
 assert.throws(()=>get(setup(),'finance',{from:'2027-01-01'}),/período válido/);
 assert.throws(()=>get(setup(),'stock',{professional:'invalid'}),/Profissional/);
});
test('V18.5 agenda e sessões não são duplicadas; pacientes únicas e histórico sem vínculo',()=>{
 const db=setup();db.appointments=[{id:'APP-1',patientId:'P-1001',professionalId:'PRO-01',date:'2026-12-01',status:'completed'},{id:'APP-2',patientId:'P-1002',professionalId:'PRO-02',date:today,status:'no_show'},{id:'APP-3',patientId:'P-1001',professionalId:'PRO-01',date:'2027-01-01',status:'scheduled'}];
 const a=addSession(db,'SESS-1','2026-12-01',null);a.appointmentId='APP-1';a.status='completed';
 const b=addSession(db,'SESS-2',today,'PRO-01');b.status='completed';
 const c=addSession(db,'SESS-3',today,null,null,'P-1002');c.status='paused';
 const d=addSession(db,'SESS-4','2026-11-30','PRO-01');d.status='completed';
 const all=get(db,'clinical'),pro=get(db,'clinical',{professional:'PRO-01'}),unassigned=get(db,'clinical',{professional:'unassigned'});
 assert.equal(metric(all,'Agendamentos'),2);assert.equal(metric(all,'Atendimentos concluídos'),2);assert.equal(metric(all,'Pacientes com atendimento'),2);
 assert.equal(metric(pro,'Agendamentos'),1);assert.equal(metric(pro,'Atendimentos concluídos'),2);assert.equal(metric(pro,'Pacientes com atendimento'),1);
 assert.equal(metric(unassigned,'Atendimentos em andamento ou pausados'),1);
 assert.equal(table(all,'Procedimento principal dos atendimentos concluídos').rows[0][1],2);
});
test('V18.5 financeiro: cobranças do mês, pagamento de dívida anterior, parcelas e saldo atual',()=>{
 const db=setup(),a=addSession(db,'A','2026-12-01','PRO-01','230,00'),b=addSession(db,'B','2026-11-30','PRO-01','100,00'),c=addSession(db,'C',today,'PRO-02','50,00');
 addSession(db,'HIST',today,'PRO-01',null).status='completed';
 createInstallmentPlan(db,{kind:'session',referenceId:a.id,installments:2,firstDueDate:today});
 recordPayment(db,{kind:'session',referenceId:a.id,amount:'115,00',date:today,method:'cash'});
 recordPayment(db,{kind:'session',referenceId:b.id,amount:'50,00',date:today,method:'pix'});
 recordPayment(db,{kind:'session',referenceId:c.id,amount:'20,00',date:'2027-01-01',method:'cash'});
 const r=get(db,'finance'),p=get(db,'finance',{professional:'PRO-01'});
 assert.equal(metric(r,'Faturado no período'),28000);assert.equal(metric(r,'Recebido no período'),16500);assert.equal(metric(r,'Saldo atual a receber'),14500);
 assert.equal(metric(r,'Sessões concluídas sem preço'),1);assert.equal(metric(p,'Faturado no período'),23000);assert.equal(metric(p,'Saldo atual a receber'),11500);
 assert.equal(metric(p,'Recebido no período'),16500);assert.equal(metric(p,'Movimento líquido de caixa'),undefined);
 assert.equal(financeSummary(db,{month:'2026-12'}).billed,metric(r,'Faturado no período'));
 assert.equal(financeSummary(db,{month:'2026-12'}).received,metric(r,'Recebido no período'));
});
test('V18.5 contas a pagar: abatimentos, despesa antiga paga no período e legado sem duplicar',()=>{
 const db=setup(),e=addFinanceExpense(db,{description:'Conta fictícia',category:'Materiais',amount:'100,00',dueDate:today});
 const old=addFinanceExpense(db,{description:'Conta antiga',category:'Aluguel',amount:'80,00',dueDate:'2026-11-30'});
 recordExpensePayment(db,{expenseId:e.id,amount:'40,00',date:today});recordExpensePayment(db,{expenseId:old.id,amount:'70,00',date:today});
 db.financeExpenses.push({id:'LEGACY',description:'Histórico',category:'Outros',amountCents:2500,dueDate:today,status:'paid',paidOn:today});
 const r=get(db,'finance');assert.equal(metric(r,'Despesas com vencimento no período'),12500);assert.equal(metric(r,'Despesas pagas no período'),13500);assert.equal(metric(r,'Saldo atual a pagar'),6000);assert.equal(metric(r,'Movimento líquido de caixa'),-13500);
 assert.equal(table(r,'Despesas por categoria').rows.find(x=>x[0]==='Aluguel')[2],7000);
 assert.equal(financeSummary(db,{month:'2026-12'}).paidExpenses,13500);
});
test('V18.5 consumo, custo real, vendas, movimentos e posição atual são distintos',()=>{
 const db=setup(),s=addSession(db,'S',today,'PRO-01');
 const consumption=recordConsumption(db,{productId:'SKU-101',procedureId:'PROC-3',sessionId:s.id,quantity:2},today);consumption.at=today+'T12:00:00Z';
 const sale=recordRetailSale(db,{patientId:'P-1001',lines:[{productId:'SKU-101',quantity:1}]},today);sale.at=today+'T12:00:00Z';
 transferStock(db,{productId:'SKU-101',from:'internal',quantity:1},today);
 db.stockMovements.forEach(m=>m.at=today+'T12:00:00Z');
 const r=get(db,'stock'),p=get(db,'stock',{professional:'PRO-01'}),old=get(db,'stock',{from:'2026-11-01',to:'2026-11-30'});
 assert.equal(metric(r,'Custo dos materiais consumidos'),8400);assert.equal(metric(r,'Vendas faturadas'),9900);assert.equal(metric(r,'Custo histórico do varejo'),4200);
 assert.equal(metric(p,'Custo dos materiais consumidos'),8400);assert.equal(table(p,'Vendas por produto'),undefined);assert.equal(table(p,'Posição atual de estoque'),undefined);
 assert.equal(metric(old,'Registros de consumo'),0);assert.equal(table(old,'Movimentações do período').rows.length,0);
 assert.deepEqual(table(old,'Posição atual de estoque').rows,table(r,'Posição atual de estoque').rows);
 const row=table(r,'Posição atual de estoque').rows.find(x=>x[0].startsWith('Sérum')&&x[1]==='Consumo interno');
 assert.equal(row[4],stockCounts(db,'SKU-101','internal',today).available);
 const moves=table(r,'Movimentações do período').rows;assert.equal(moves.find(x=>x[1]==='Consumo interno')[7],1);assert.equal(moves.find(x=>x[1]==='Venda')[6],1);
});
test('V18.5 custo histórico desconhecido não vira zero nem preço atual',()=>{
 const db=setup();
 db.internalConsumptions.push({id:'OLD-C',productId:'SKU-101',quantity:2,at:today+'T10:00:00Z'});
 db.retailSales.push({id:'OLD-S',patientId:'P-1001',at:today+'T10:00:00Z',totalCents:9900,lines:[{productId:'SKU-101',quantity:1,totalCents:9900}],status:'completed'});
 const r=get(db,'stock');assert.equal(metric(r,'Custo dos materiais consumidos'),null);assert.equal(metric(r,'Custo histórico do varejo'),null);
 assert.equal(table(r,'Consumo interno por produto').rows[0][3],null);
 assert.match(managementReportCsv(r),/Não disponível/);
});
test('V18.5 relatórios não alteram estado, histórico inativo aparece no filtro',()=>{
 const db=setup();db.professionals[0].active=false;addSession(db,'S',today,'PRO-HIST','10,00').professionalName='Profissional histórica';
 const before=JSON.stringify(db);for(const t of ['clinical','finance','stock'])get(db,t);
 assert.equal(before,JSON.stringify(db));assert.ok(reportProfessionals(db).some(x=>x[0]==='PRO-HIST'));assert.ok(reportProfessionals(db).find(x=>x[0]==='PRO-01')[1].includes('inativa'));
 assert.equal(metric(get(db,'finance',{professional:'PRO-HIST'}),'Faturado no período'),1000);
});
test('V18.5 CSV contém critérios, filtros, dinheiro em reais, BOM e proteção contra fórmulas',()=>{
 const db=setup(),s=addSession(db,'S',today,'PRO-01','123,45');s.status='completed';s.data.procedure='=HYPERLINK("x";"y")';
 const c=managementReportCsv(get(db,'clinical',{professional:'PRO-01'})),f=managementReportCsv(get(db,'finance',{professional:'PRO-01'}));
 assert.equal(c.charCodeAt(0),0xfeff);assert.match(c,/"'\=HYPERLINK\(""x"";""y""\)"/);
 assert.match(c,/"Período";"2026-12-01";"2026-12-31"/);assert.match(f,/123,45/);assert.doesNotMatch(f,/Marina Oliveira/);assert.doesNotMatch(f,/Movimento líquido de caixa/);
});
function load(){
 const program=readFileSync(new URL('../preview.html',import.meta.url),'utf8').match(/<script>([\s\S]+)<\/script>/)[1],events={},stored=new Map(),outputs={print:0,root:null,csv:null,download:null};
 const app={innerHTML:'',querySelector(){return null},addEventListener(k,fn){events[k]=fn},append(){}};
 const document={querySelector(q){return q==='#app'?app:null},createElement(tag){return {dataset:{},tag,click(){outputs.download=this.download},remove(){}}},body:{append(el){if(el.id==='essenza-print-root')outputs.root=el;}}};
 const ctx=vm.createContext({console,crypto:webcrypto,Blob,URL:{createObjectURL(blob){outputs.csv=blob;return 'blob:test'},revokeObjectURL(){}},document,localStorage:{getItem(k){return stored.get(k)||null},setItem(k,v){stored.set(k,v)}},window:{scrollTo(){},addEventListener(){},print(){outputs.print++}},navigator:{},location:{hostname:''},setTimeout(){return 0},clearTimeout(){},confirm(){return true}});
 vm.runInContext(program,ctx,{timeout:3000});
 vm.runInContext("enterDemoAccess({profile:'professional',identifier:db.demoAccess.owner.cpf,password:DEMO_LOGIN_PASSWORD})",ctx);
 const run=code=>vm.runInContext(code,ctx,{timeout:3000}),act=(action,fields={})=>run('handleAction({dataset:'+JSON.stringify({action,...fields})+'})');
 return {app,events,outputs,run,act};
}
test('V18.5 preview: menu, abas, filtros, validação e impressão/CSV do mesmo recorte',async()=>{
 const {app,run,act,events,outputs}=load();
 act('navigate',{page:'reports'});assert.match(app.innerHTML,/Relatórios da clínica/);assert.match(app.innerHTML,/Atendimentos e produtividade/);
 act('report-tab',{tab:'finance'});assert.match(app.innerHTML,/Relatório financeiro/);
 const change=(id,value)=>events.change({target:{id,value,matches(){return false}}});
 change('report-from','2026-12-01');change('report-to','2026-12-31');change('report-professional','PRO-01');
 assert.equal(run('ui.reportProfessional'),'PRO-01');assert.doesNotMatch(app.innerHTML,/Movimento líquido de caixa/);
 act('report-export');assert.equal(outputs.download,'essenza-finance-2026-12-01-a-2026-12-31.csv');assert.equal(await outputs.csv.text(),run('managementReportCsv(currentManagementReport())').replace(/^\uFEFF/,''));
 act('report-print');assert.equal(outputs.print,1);assert.match(outputs.root.innerHTML,/Relatório financeiro/);assert.doesNotMatch(outputs.root.innerHTML,/Movimento líquido de caixa/);
 change('report-from','2027-01-01');assert.match(app.innerHTML,/Informe um período válido/);assert.match(app.innerHTML,/data-action="report-export" disabled/);
 act('report-reset');assert.equal(run('ui.reportProfessional'),'all');assert.doesNotMatch(app.innerHTML,/Informe um período válido/);
 act('report-tab',{tab:'stock'});assert.match(app.innerHTML,/Posição atual de estoque/);
});
