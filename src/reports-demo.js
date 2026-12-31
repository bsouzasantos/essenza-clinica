// Essenza V18.5 — relatórios gerenciais de leitura, sem armazenar cópias ou dados reais.
import {todayISO,isCalendarDate} from './domain.js';
import {financeItems,expenseBilling,retailSaleCost} from './finance-demo.js';
import {stockCounts,expiringLots} from './stock-demo.js';

export const REPORT_TABS=Object.freeze([['clinical','Atendimentos'],['finance','Financeiro'],['stock','Produtos e estoque']]);
export function reportMonthRange(today=todayISO(),offset=0){
 const [y,m]=today.split('-').map(Number),first=new Date(Date.UTC(y,m-1+offset,1));
 const last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0));
 return {from:first.toISOString().slice(0,10),to:last.toISOString().slice(0,10)};
}
// Todas as datas são inclusivas; datas de lançamento usam o mesmo dia registrado
// nos módulos existentes (prefixo ISO, sem inventar uma data de competência).
const reportDay=value=>String(value||'').slice(0,10);
const reportSum=(rows,field)=>rows.reduce((sum,x)=>sum+Number(x[field]||0),0);
const reportKnownCost=value=>Number.isInteger(value)&&value>=0;
const reportMetric=(label,value,format='number',note='')=>({label,value,format,note});
const reportColumn=(label,format='text')=>({label,format});
const reportTable=(title,note,columns,rows)=>({title,note,columns,rows});
const reportSort=(a,b)=>String(a[0]).localeCompare(String(b[0]),'pt-BR');
function reportContext(db,{from,to,professional='all',today=todayISO()}={}){
 if(!isCalendarDate(from)||!isCalendarDate(to)||from>to)throw new Error('Informe um período válido: data inicial e final em ordem.');
 if(professional!=='all'&&professional!=='unassigned'&&!(db.professionals||[]).some(p=>p.id===professional)&&!(db.sessions||[]).some(s=>s.professionalId===professional)&&!(db.appointments||[]).some(a=>a.professionalId===professional))
  throw new Error('Profissional não encontrada.');
 const appointments=new Map((db.appointments||[]).map(a=>[a.id,a]));
 const sessions=new Map((db.sessions||[]).map(s=>[s.id,s]));
 const people=new Map((db.professionals||[]).map(p=>[p.id,p.name]));
 const professionalOf=s=>s?.professionalId||(appointments.get(s?.appointmentId)?.patientId===s?.patientId?appointments.get(s?.appointmentId)?.professionalId:null)||'unassigned';
 const proName=id=>id==='unassigned'?'Sem profissional vinculada':people.get(id)||(db.sessions||[]).find(s=>s.professionalId===id)?.professionalName||id;
 const matches=id=>professional==='all'||id===professional;
 const inRange=value=>{const date=reportDay(value);return isCalendarDate(date)&&date>=from&&date<=to;};
 return {from,to,professional,today,scope:professional==='all'?'Toda a clínica':proName(professional),appointments,sessions,professionalOf,proName,matches,inRange};
}
export function reportProfessionals(db){
 const result=new Map((db.professionals||[]).map(p=>[p.id,p.name+(p.active?'':' (inativa)')]));
 for(const r of [...(db.sessions||[]),...(db.appointments||[])])if(r.professionalId&&!result.has(r.professionalId))result.set(r.professionalId,r.professionalName||r.professionalId);
 return [['all','Todas as profissionais'],['unassigned','Sem profissional vinculada'],...[...result].sort((a,b)=>a[1].localeCompare(b[1],'pt-BR'))];
}
function clinicalReport(db,c){
 const appointments=[...c.appointments.values()].filter(a=>c.inRange(a.date)&&c.matches(a.professionalId||'unassigned'));
 const sessions=[...c.sessions.values()].filter(s=>c.inRange(s.date)&&c.matches(c.professionalOf(s)));
 const complete=sessions.filter(s=>s.status==='completed'),open=sessions.filter(s=>['in_progress','paused'].includes(s.status));
 const unique=new Set(sessions.filter(s=>s.status!=='cancelled').map(s=>s.patientId).filter(Boolean)).size;
 const count=(arr,status)=>arr.filter(x=>x.status===status).length;
 const keys=new Set([...appointments.map(a=>a.professionalId||'unassigned'),...sessions.map(c.professionalOf)]);
 const professionalRows=[...keys].map(id=>{
  const a=appointments.filter(x=>(x.professionalId||'unassigned')===id),s=sessions.filter(x=>c.professionalOf(x)===id);
  return [c.proName(id),a.length,count(a,'completed'),count(a,'no_show'),count(a,'cancelled'),s.length,count(s,'completed'),count(s,'in_progress')+count(s,'paused')];
 }).sort(reportSort);
 const procedures=new Map();
 for(const s of complete){const name=s.data?.procedure||s.service||'Não identificado';procedures.set(name,(procedures.get(name)||0)+1);}
 return {title:'Atendimentos e produtividade',basis:'Agendamentos pela data marcada; atendimentos pela data da sessão. Situação atual desses registros, não um retrato histórico.',
  metrics:[reportMetric('Agendamentos',appointments.length),reportMetric('Atendimentos concluídos',complete.length),reportMetric('Atendimentos em andamento ou pausados',open.length),reportMetric('Pacientes com atendimento',unique,'number','Pessoas distintas; exclui sessões canceladas.')],
  tables:[
   reportTable('Situação da agenda','Inclui horários cancelados e faltas; cada reserva é contada uma vez.',[reportColumn('Situação'),reportColumn('Quantidade','number')],
    [['Agendado',count(appointments,'scheduled')],['Confirmado',count(appointments,'confirmed')],['Paciente presente',count(appointments,'checked_in')],['Concluído',count(appointments,'completed')],['Cancelado',count(appointments,'cancelled')],['Não compareceu',count(appointments,'no_show')]].concat(appointments.some(a=>!['scheduled','confirmed','checked_in','completed','cancelled','no_show'].includes(a.status))?[['Outros',appointments.filter(a=>!['scheduled','confirmed','checked_in','completed','cancelled','no_show'].includes(a.status)).length]]:[])),
   reportTable('Por profissional','Agenda e sessões são contagens distintas: uma sessão vinculada não representa um segundo agendamento.',[reportColumn('Profissional'),...['Agenda total','Agenda concluída','Faltas','Cancelamentos','Sessões totais','Sessões concluídas','Sessões abertas'].map(x=>reportColumn(x,'number'))],professionalRows),
   reportTable('Procedimento principal dos atendimentos concluídos','Uma sessão por procedimento principal registrado; não equivale ao número de itens cobrados.',[reportColumn('Procedimento'),reportColumn('Sessões concluídas','number')],[...procedures].sort((a,b)=>b[1]-a[1]||reportSort(a,b)))
  ]};
}
function financeReport(db,c){
 const clinic=c.professional==='all';
 const eligible=x=>x.kind==='session'?c.sessions.has(x.id)&&c.matches(c.professionalOf(c.sessions.get(x.id))):clinic&&x.kind==='retail';
 // A fonte de saldo e faturamento é a mesma do Financeiro; parcelas não geram novas cobranças.
 const bills=financeItems(db).filter(eligible),period=bills.filter(x=>c.inRange(x.date));
 const billKeys=new Set(bills.map(x=>x.kind+':'+x.id));
 const receipts=(db.financePayments||[]).filter(p=>c.inRange(p.date)&&billKeys.has(p.kind+':'+p.referenceId));
 const rows=(clinic?['session','retail']:['session']).map(kind=>{
  const list=period.filter(x=>x.kind===kind),paid=receipts.filter(x=>x.kind===kind);
  return [kind==='session'?'Atendimentos':'Vendas de produtos',reportSum(list,'charged'),reportSum(paid,'amountCents'),reportSum(list,'open')];
 });
 const billed=reportSum(period,'charged'),received=reportSum(receipts,'amountCents'),open=reportSum(period,'open');
 const incomplete=[...c.sessions.values()].filter(s=>s.status==='completed'&&c.inRange(s.date)&&c.matches(c.professionalOf(s))&&!billKeys.has('session:'+s.id)).length;
 const metrics=[reportMetric('Faturado no período',billed,'money'),reportMetric('Recebido no período',received,'money','Pela data do pagamento, inclusive cobranças de meses anteriores.'),reportMetric('Saldo atual a receber',open,'money','Somente cobranças originadas no período.'),reportMetric('Sessões concluídas sem preço',incomplete,'number','Não atribuímos valores históricos não registrados.')];
 const tables=[reportTable('Receitas e recebimentos','Faturamento pela data da cobrança de origem; recebimentos pela data do pagamento; saldo atual das cobranças de origem no período.',[reportColumn('Origem'),reportColumn('Faturado (R$)','money'),reportColumn('Recebido (R$)','money'),reportColumn('Saldo atual (R$)','money')],rows)];
 if(clinic){
  const expenses=db.financeExpenses||[],due=expenses.filter(e=>c.inRange(e.dueDate));
  const payments=db.financeExpensePayments||[],expenseKeys=new Set(expenses.map(e=>e.id));
  const paid=payments.filter(p=>expenseKeys.has(p.expenseId)&&c.inRange(p.date));
  const hasPayment=new Set(payments.map(p=>p.expenseId)),legacy=expenses.filter(e=>e.status==='paid'&&c.inRange(e.paidOn)&&!hasPayment.has(e.id));
  const paidValue=reportSum(paid,'amountCents')+reportSum(legacy,'amountCents');
  const openExpenses=due.reduce((sum,e)=>sum+expenseBilling(db,e.id).open,0);
  metrics.push(reportMetric('Despesas com vencimento no período',reportSum(due,'amountCents'),'money'),reportMetric('Despesas pagas no período',paidValue,'money'),reportMetric('Saldo atual a pagar',openExpenses,'money','Contas com vencimento original no período.'),reportMetric('Movimento líquido de caixa',received-paidValue,'money','Entradas menos pagamentos registrados; não é lucro.'));
  const expenseById=new Map(expenses.map(e=>[e.id,e]));
  const categories=new Set([...due.map(e=>e.category||'Outros'),...paid.map(p=>expenseById.get(p.expenseId)?.category||'Outros'),...legacy.map(e=>e.category||'Outros')]);
  const categoryRows=[...categories].map(category=>{
   const d=due.filter(e=>(e.category||'Outros')===category),p=paid.filter(x=>(expenseById.get(x.expenseId)?.category||'Outros')===category),l=legacy.filter(e=>(e.category||'Outros')===category);
   return [category,reportSum(d,'amountCents'),reportSum(p,'amountCents')+reportSum(l,'amountCents'),d.reduce((n,e)=>n+expenseBilling(db,e.id).open,0)];
  }).sort(reportSort);
  tables.push(reportTable('Despesas por categoria','Contas pelo vencimento original, pagamentos pela data efetiva (inclui abatimentos).',[reportColumn('Categoria'),reportColumn('A vencer/vencidas no período (R$)','money'),reportColumn('Pago no período (R$)','money'),reportColumn('Saldo atual (R$)','money')],categoryRows));
 }
 return {title:'Relatório financeiro',basis:'Faturamento, caixa e saldos têm datas de referência diferentes. '+(clinic?'Visão de toda a clínica.':'Somente receitas e recebimentos de atendimentos vinculados à seleção; vendas, despesas e caixa geral não são atribuídos a profissionais.'),metrics,tables};
}
function stockReport(db,c){
 const clinic=c.professional==='all',products=new Map((db.products||[]).map(p=>[p.id,p]));
 const productLabel=id=>products.get(id)?.name||id||'Produto não identificado',unit=id=>products.get(id)?.unit||'—';
 const consumption=(db.internalConsumptions||[]).filter(x=>c.inRange(x.at)&&(clinic||c.sessions.has(x.sessionId)&&c.matches(c.professionalOf(c.sessions.get(x.sessionId)))));
 const grouped=new Map();
 for(const x of consumption){
  const id=x.productId,g=grouped.get(id)||{quantity:0,cost:0,incomplete:false};g.quantity+=Number(x.quantity||0);if(reportKnownCost(x.totalCostCents))g.cost+=x.totalCostCents;else g.incomplete=true;grouped.set(id,g);
 }
 const consumedRows=[...grouped].map(([id,g])=>[productLabel(id),unit(id),g.quantity,g.incomplete?null:g.cost]).sort(reportSort);
 const costIncomplete=consumption.some(x=>!reportKnownCost(x.totalCostCents));
 const metrics=[reportMetric('Registros de consumo',consumption.length),reportMetric('Custo dos materiais consumidos',costIncomplete?null:reportSum(consumption,'totalCostCents'),'money',costIncomplete?'Há registros sem custo histórico.':'Custo registrado no consumo, não preço atual.')];
 const tables=[reportTable('Consumo interno por produto','Pela data de lançamento do consumo, com unidades separadas. '+(clinic?'Inclui lançamentos sem sessão.':'Inclui somente lançamentos vinculados a sessão da seleção.'),[reportColumn('Produto'),reportColumn('Unidade'),reportColumn('Quantidade','number'),reportColumn('Custo (R$)','money')],consumedRows)];
 if(clinic){
  const sales=(db.retailSales||[]).filter(s=>c.inRange(s.at));
  const retailCosts=sales.map(s=>retailSaleCost(db,s)),saleProducts=new Map();
  for(const sale of sales)for(const line of sale.lines||[]){
   const g=saleProducts.get(line.productId)||{quantity:0,billed:0};
   g.quantity+=Number(line.quantity||0);g.billed+=Number(line.totalCents||0);saleProducts.set(line.productId,g);
  }
  metrics.push(reportMetric('Vendas registradas',sales.length),reportMetric('Vendas faturadas',reportSum(sales,'totalCents'),'money'),reportMetric('Custo histórico do varejo',retailCosts.some(x=>x===null)?null:retailCosts.reduce((n,x)=>n+x,0),'money',retailCosts.some(x=>x===null)?'Há vendas sem custo histórico completo.':'Custo dos lotes efetivamente baixados.'));
  tables.push(reportTable('Vendas por produto','Data da venda; não equivale ao valor recebido.',[reportColumn('Produto'),reportColumn('Unidade'),reportColumn('Quantidade vendida','number'),reportColumn('Faturado (R$)','money')],[...saleProducts].map(([id,g])=>[productLabel(id),unit(id),g.quantity,g.billed]).sort(reportSort)));
  const movements=new Map();
  const movementTypes={receipt:'Entradas',consumption:'Consumo',sale:'Vendas',transfer_in:'Transferências recebidas',transfer_out:'Transferências enviadas'};
  const channelName=channel=>channel==='internal'?'Consumo interno':channel==='retail'?'Venda':channel;
  for(const m of db.stockMovements||[]){
   if(!c.inRange(m.at))continue;
   const key=JSON.stringify([m.productId,m.channel]),g=movements.get(key)||{id:m.productId,channel:m.channel,counts:{}};
   g.counts[m.reason]=(g.counts[m.reason]||0)+Math.abs(Number(m.quantity||0));movements.set(key,g);
  }
  tables.push(reportTable('Movimentações do período','Transferências aparecem nos canais de origem e destino; não são compras nem vendas.',[reportColumn('Produto'),reportColumn('Canal'),reportColumn('Unidade'),...Object.values(movementTypes).map(x=>reportColumn(x,'number'))],[...movements.values()].map(g=>[productLabel(g.id),channelName(g.channel),unit(g.id),...Object.keys(movementTypes).map(k=>g.counts[k]||0)]).sort(reportSort)));
  const snapshot=[];
  for(const p of products.values())for(const channel of ['internal','retail']){
   const n=stockCounts(db,p.id,channel,c.today),min=channel==='internal'?p.minInternal:p.minRetail;
   if(!p.active&&!n.physical)continue;
   snapshot.push([p.name,channelName(channel),p.unit,n.physical,n.available,n.expired,min,!p.active?'Inativo':n.available<min?'Reposição':'Adequado']);
  }
  const expiring=['internal','retail'].flatMap(channel=>expiringLots(db,channel,c.today).map(l=>[productLabel(l.productId),channelName(channel),l.code,l.expiresAt,unit(l.productId),l.quantity,l.expiresAt<c.today?'Vencido':'A vencer']));
  metrics.push(reportMetric('Produtos/canais abaixo do mínimo',snapshot.filter(x=>x[7]==='Reposição').length,'number','Saldo atual, independente do período.'));
  tables.push(reportTable('Posição atual de estoque','Consulta em '+c.today+'; não é posição histórica das datas selecionadas.',[reportColumn('Produto'),reportColumn('Canal'),reportColumn('Unidade'),...['Físico','Disponível','Vencido','Mínimo'].map(x=>reportColumn(x,'number')),reportColumn('Situação')],snapshot.sort(reportSort)));
  tables.push(reportTable('Lotes vencidos ou a vencer em 45 dias','Posição atual, não filtrada pelo período.',[reportColumn('Produto'),reportColumn('Canal'),reportColumn('Lote'),reportColumn('Validade'),reportColumn('Unidade'),reportColumn('Quantidade','number'),reportColumn('Situação')],expiring.sort((a,b)=>a[3].localeCompare(b[3])||reportSort(a,b))));
 }
 return {title:'Produtos, consumo e estoque',basis:clinic?'Movimentações pela data de lançamento; estoque e validades são posição atual.':'Somente consumo vinculado a atendimentos da seleção; vendas, movimentações gerais e posição de estoque não são atribuídas a profissionais.',metrics,tables};
}
export function buildManagementReport(db,tab,filters){
 const c=reportContext(db,filters),builders={clinical:clinicalReport,finance:financeReport,stock:stockReport};
 if(!Object.hasOwn(builders,tab))throw new Error('Relatório desconhecido.');
 return {...builders[tab](db,c),tab,from:c.from,to:c.to,scope:c.scope,today:c.today};
}
// CSV separado por ponto e vírgula, com BOM para leitura no Excel em pt-BR.
// Campos de texto não podem virar fórmulas de planilha. Valores monetários são
// números decimais em reais; nulos significam informação não disponível.
function reportCsvCell(value,format='text'){
 if(value===null||value===undefined)return '"Não disponível"';
 if(format==='money')return (value/100).toFixed(2).replace('.',',');
 if(format==='number')return String(value).replace('.',',');
 const text=String(value);const safe=/^[\s\u0000-\u001f]*[=+\-@]|^[\t\r\n]/.test(text)?"'"+text:text;
 return '"'+safe.replace(/"/g,'""')+'"';
}
export function managementReportCsv(report){
 const rows=[],add=(values,formats=[])=>rows.push(values.map((v,i)=>reportCsvCell(v,formats[i])).join(';'));
 add(['Essenza — '+report.title]);add(['Demonstração — dados fictícios']);
 add(['Período',report.from,report.to]);add(['Escopo',report.scope]);add(['Consulta em',report.today]);add([report.basis]);
 rows.push('');add(['Indicador','Valor','Critério']);
 for(const m of report.metrics)add([m.label+(m.format==='money'?' (R$)':''),m.value,m.note],['text',m.format,'text']);
 for(const t of report.tables){rows.push('');add([t.title]);add([t.note]);add(t.columns.map(x=>x.label));for(const row of t.rows)add(row,t.columns.map(x=>x.format));}
 return '\uFEFF'+rows.join('\r\n')+'\r\n';
}
