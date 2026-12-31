// Essenza V10: estoque EXCLUSIVAMENTE fictício e local ao navegador.
// Preços/custos em centavos; lotes e trilha de movimentações em duas destinações separadas.
import {isCalendarDate} from './domain.js';
export const STOCK_CHANNELS=Object.freeze(['internal','retail']);
const DEBIT_REASON=Object.freeze({internal:'consumption',retail:'sale'});
const PRODUCTS_DEMO=Object.freeze([
 {id:'SKU-101',name:'Sérum hidratante 30 ml',category:'Dermocosmético',unit:'un',costCents:4200,priceCents:9900,minInternal:4,minRetail:3,active:true,description:'Produto demonstrativo de hidratação facial.'},
 {id:'SKU-102',name:'Máscara facial calmante',category:'Insumo',unit:'un',costCents:1850,priceCents:4500,minInternal:6,minRetail:3,active:true,description:'Produto fictício de cuidado facial.'},
 {id:'SKU-103',name:'Protetor solar FPS 50',category:'Dermocosmético',unit:'un',costCents:3700,priceCents:8900,minInternal:3,minRetail:5,active:true,description:'Produto de venda e uso em procedimento.'},
 {id:'SKU-104',name:'Ampola de hidratação',category:'Insumo',unit:'un',costCents:1250,priceCents:2800,minInternal:8,minRetail:2,active:true,description:'Insumo fictício por atendimento.'},
 {id:'SKU-105',name:'Espátula descartável',category:'Descartável',unit:'un',costCents:210,priceCents:750,minInternal:12,minRetail:0,active:true,description:'Material descartável de consumo interno.'},
 {id:'SKU-106',name:'Creme nutritivo 50 g',category:'Dermocosmético',unit:'un',costCents:2950,priceCents:6950,minInternal:4,minRetail:3,active:true,description:'Produto ilustrativo para cuidados domiciliares.'}
]);
const INITIAL_LOTS=[
 ['SKU-101','internal','SER-A26',9,'2027-07-30'],['SKU-101','retail','SER-B26',7,'2027-09-30'],
 ['SKU-102','internal','MAS-C26',4,'2027-06-30'],['SKU-102','retail','MAS-D26',5,'2027-05-30'],
 ['SKU-103','internal','PS-21',5,'2027-08-30'],['SKU-103','retail','PS-22',8,'2027-10-30'],
 ['SKU-104','internal','AMP-27',13,'2027-03-30'],['SKU-104','retail','AMP-28',0,'2027-09-30'],
 ['SKU-105','internal','ESP-01',35,null],
 ['SKU-106','internal','CRE-21',6,'2027-11-30'],['SKU-106','retail','CRE-22',5,'2027-11-30']
];
const txt=x=>String(x??'').trim();
const id=prefix=>prefix+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10));
const dateISO=isCalendarDate;
export const centsOf=value=>{
 const str=txt(value).replace(/\s+/g,'').replace(/^R\$/,'').trim();
 if(!/^\d{1,9}([,.]\d{1,2})?$/.test(str))throw new Error('Informe um valor monetário válido, ex.: 49,90.');
 const [whole,part='']=str.replace(',','.').split('.');
 return Number(whole)*100+Number(part.padEnd(2,'0'));
};
export const brl=cents=>(Number(cents||0)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export function ensureDemoStock(data){
 const products=Array.isArray(data.products)?data.products:PRODUCTS_DEMO.map(p=>({...p}));
 const lots=Array.isArray(data.stockLots)?data.stockLots:INITIAL_LOTS.map(([productId,channel,code,quantity,expiresAt],i)=>({
   id:'LOT-SEED-'+(i+1),productId,channel,code,quantity,expiresAt,receivedAt:'2026-12-01T10:00:00.000Z',
   unitCostCents:products.find(p=>p.id===productId)?.costCents||0
 }));
 return {...data,products,stockLots:lots,
   stockMovements:Array.isArray(data.stockMovements)?data.stockMovements:[],
   retailSales:Array.isArray(data.retailSales)?data.retailSales:[],
   internalConsumptions:Array.isArray(data.internalConsumptions)?data.internalConsumptions:[]};
}
const productBy=(db,productId)=>{
 const p=db.products.find(p=>p.id===productId&&p.active);
 if(!p)throw new Error('Produto não encontrado ou inativo.');
 return p;
};
function qty(value){
 const n=Number(value);if(!Number.isInteger(n)||n<1||n>100000)throw new Error('Quantidade deve ser um inteiro positivo.');
 return n;
}
function ensureChannel(channel){
 if(!STOCK_CHANNELS.includes(channel))throw new Error('Destino de estoque inválido.');
 return channel;
}
const usable=(lot,today)=>!lot.expiresAt||lot.expiresAt>=today;
export function stockCounts(db,productId,channel,today='2026-12-30'){
 ensureChannel(channel);
 const list=db.stockLots.filter(l=>l.productId===productId&&l.channel===channel);
 const total=list.reduce((a,l)=>a+l.quantity,0);
 const expired=list.filter(l=>!usable(l,today)).reduce((a,l)=>a+l.quantity,0);
 return {physical:total,available:total-expired,expired,lotCount:list.length};
}
export function lowStock(db,channel,today='2026-12-30'){
 ensureChannel(channel);
 return db.products.filter(p=>p.active).filter(p=>stockCounts(db,p.id,channel,today).available<(channel==='retail'?p.minRetail:p.minInternal));
}
export function expiringLots(db,channel,today='2026-12-30',days=45){
 ensureChannel(channel);
 const cutoff=new Date(today+'T12:00:00Z');cutoff.setUTCDate(cutoff.getUTCDate()+days);
 const boundary=cutoff.toISOString().slice(0,10);
 return db.stockLots.filter(l=>l.channel===channel&&l.quantity>0&&l.expiresAt&&l.expiresAt<=boundary)
   .sort((a,b)=>a.expiresAt.localeCompare(b.expiresAt));
}
export function addDemoProduct(db,form){
 const name=txt(form.name),unit=txt(form.unit||'un'),category=txt(form.category||'Outros');
 if(name.length<3||name.length>100)throw new Error('Informe o nome do produto (3 a 100 caracteres).');
 if(db.products.some(p=>p.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR')))
   throw new Error('Já existe um produto com esse nome.');
 if(!['un','ml','g','cx'].includes(unit))throw new Error('Unidade inválida.');
 const minimum=(name)=>{const n=Number(form[name]??0);if(!Number.isInteger(n)||n<0||n>100000)throw new Error('Estoque mínimo inválido.');return n;};
 const value={id:id('SKU'),name,category:category.slice(0,50),unit,
   costCents:centsOf(form.cost),priceCents:centsOf(form.price),
   minInternal:minimum('minInternal'),minRetail:minimum('minRetail'),
   active:true,description:txt(form.description).slice(0,250)};
 db.products.push(value);return value;
}
export function receiveStock(db,form){
 const product=productBy(db,txt(form.productId)),channel=ensureChannel(txt(form.channel));
 const quantity=qty(form.quantity),code=txt(form.code),expiresAt=txt(form.expiresAt)||null;
 if(code.length<3||code.length>60)throw new Error('Informe um lote com 3 a 60 caracteres.');
 if(expiresAt&&!dateISO(expiresAt))throw new Error('Validade inválida.');
 if(db.stockLots.some(l=>l.productId===product.id&&l.channel===channel&&l.code===code))
   throw new Error('Lote já registrado nesse setor. Faça uma nova entrada com outro código.');
 const lot={id:id('LOT'),productId:product.id,channel,quantity,code,expiresAt,receivedAt:new Date().toISOString(),unitCostCents:product.costCents};
 db.stockLots.push(lot);
 db.stockMovements.push({id:id('MOV'),productId:product.id,channel,lotId:lot.id,quantity,reason:'receipt',
   at:lot.receivedAt,unitCostCents:product.costCents});
 return lot;
}
// Priorizar aquisição efetiva, depois o valor histórico da entrada e só então o catálogo
// para lotes legados sem registro de custo.
export function stockLotUnitCost(db,lot){
 const valid=n=>Number.isInteger(n)&&n>=0;
 if(valid(lot.purchaseUnitCostCents))return lot.purchaseUnitCostCents;
 if(valid(lot.unitCostCents))return lot.unitCostCents;
 const receipt=(db.stockMovements||[]).find(m=>m.lotId===lot.id&&['receipt','transfer_in'].includes(m.reason)&&valid(m.unitCostCents));
 return receipt?.unitCostCents??db.products.find(p=>p.id===lot.productId)?.costCents??0;
}
function allocation(db,productId,channel,requested,today){
 const list=db.stockLots.filter(l=>l.productId===productId&&l.channel===channel&&l.quantity>0&&usable(l,today))
  .sort((a,b)=>(a.expiresAt||'9999-12-31').localeCompare(b.expiresAt||'9999-12-31')||a.code.localeCompare(b.code));
 let needed=requested;const result=[];
 for(const lot of list){
  if(needed<=0)break;
  const take=Math.min(needed,lot.quantity);needed-=take;
  const unitCostCents=stockLotUnitCost(db,lot);
  result.push({lotId:lot.id,code:lot.code,quantity:take,unitCostCents});
 }
 if(needed>0)throw new Error('Saldo insuficiente ou lote vencido no setor selecionado.');
 return result;
}
function applyAllocation(db,alloc,ctx){
 const movements=[];
 for(const take of alloc){
  const lot=db.stockLots.find(l=>l.id===take.lotId);
  lot.quantity-=take.quantity;
  const entry={id:id('MOV'),productId:lot.productId,channel:lot.channel,lotId:lot.id,
   quantity:-take.quantity,reason:ctx.reason,at:ctx.at,referenceId:ctx.refId,
   patientId:ctx.patientId||null,sessionId:ctx.sessionId||null,
   unitCostCents:take.unitCostCents??ctx.costCents,unitPriceCents:ctx.priceCents||0};
  db.stockMovements.push(entry);movements.push(entry);
 }
 return movements;
}
export function recordConsumption(db,form,today='2026-12-30'){
 const product=productBy(db,txt(form.productId)),n=qty(form.quantity);
 const procedure=db.procedures.find(p=>p.id===form.procedureId);
 if(!procedure)throw new Error('Vincule o consumo a um procedimento.');
 if(form.patientId&&!db.patients.some(p=>p.id===form.patientId))throw new Error('Paciente não encontrada.');
 let patientId=null;
 if(form.sessionId){
  const session=db.sessions.find(s=>s.id===form.sessionId&&s.status!=='cancelled');
  if(!session)throw new Error('Atendimento não localizado.');
  if(session.status!=='in_progress')throw new Error('Só é possível lançar consumo em atendimento em andamento.');
  if(form.patientId&&form.patientId!==session.patientId)throw new Error('Paciente diferente da sessão.');
  patientId=session.patientId;
  const billed=(db.procedureCharges||[]).some(x=>x.sessionId===session.id&&x.procedureId===procedure.id);
  if(session.service!==procedure.name&&session.data?.procedure!==procedure.name&&!billed)
    throw new Error('Procedimento diferente do atendimento. Registre antes seu valor na sessão.');
 }
 const alloc=allocation(db,product.id,'internal',n,today),at=new Date().toISOString(),refId=id('CON');
 const out={id:refId,productId:product.id,procedureId:procedure.id,sessionId:form.sessionId||null,
   patientId:patientId||form.patientId||null,quantity:n,unitCostCents:alloc.every(x=>x.unitCostCents===alloc[0].unitCostCents)?alloc[0].unitCostCents:null,
   totalCostCents:alloc.reduce((total,x)=>total+x.quantity*x.unitCostCents,0),at,
   notes:txt(form.notes).slice(0,180),allocations:alloc};
 db.internalConsumptions.push(out);
 applyAllocation(db,alloc,{reason:'consumption',at,refId,costCents:product.costCents,patientId:out.patientId,sessionId:out.sessionId});
 return out;
}
export function recordRetailSale(db,form,today='2026-12-30'){
 const patient=db.patients.find(p=>p.id===form.patientId);
 if(!patient)throw new Error('Selecione uma paciente fictícia.');
 if(!Array.isArray(form.lines)||form.lines.length===0)throw new Error('Selecione pelo menos um produto para venda.');
 const grouped=new Map();
 for(const line of form.lines){const productId=txt(line.productId),n=qty(line.quantity);grouped.set(productId,(grouped.get(productId)||0)+n);}
 const prepared=[...grouped.entries()].map(([productId,n])=>{
  const product=productBy(db,productId);
  return {productId,quantity:n,priceCents:product.priceCents,costCents:product.costCents,
   allocations:allocation(db,productId,'retail',n,today)};
 });
 // A venda é atômica: todas as alocações são validadas ANTES de qualquer baixa.
 const at=new Date().toISOString(),sale={id:id('SALE'),patientId:patient.id,at,
  lines:prepared.map(({productId,quantity,priceCents,allocations})=>({productId,quantity,unitPriceCents:priceCents,
   totalCents:priceCents*quantity,costCents:allocations.reduce((sum,x)=>sum+x.quantity*x.unitCostCents,0),allocations})),
  totalCents:prepared.reduce((sum,p)=>sum+p.quantity*p.priceCents,0),status:'completed'};
 db.retailSales.push(sale);
 for(const p of prepared)applyAllocation(db,p.allocations,{reason:'sale',at,refId:sale.id,patientId:patient.id,costCents:p.costCents,priceCents:p.priceCents});
 return sale;
}
export function transferStock(db,form,today='2026-12-30'){
 const product=productBy(db,txt(form.productId)),from=ensureChannel(txt(form.from));
 const to=from==='internal'?'retail':'internal',n=qty(form.quantity);
 const alloc=allocation(db,product.id,from,n,today);
 const byCode=alloc.map(part=>{const origin=db.stockLots.find(l=>l.id===part.lotId);
  const originLotId=origin.originLotId||origin.id;
  // Código de lote sozinho não identifica o custo/validade nem a compra. Só
  // reunir por mesma origem rastreável, custo e vencimento; demais ficam separados.
  const destination=db.stockLots.find(l=>l.productId===product.id&&l.channel===to&&l.code===origin.code&&
   (l.originLotId||l.id)===originLotId&&(l.expiresAt||null)===(origin.expiresAt||null)&&stockLotUnitCost(db,l)===part.unitCostCents);
  return {...part,origin,destination,originLotId};});
 const at=new Date().toISOString(),refId=id('TRANSFER');
 for(const part of byCode){
  part.origin.quantity-=part.quantity;
  let destination=part.destination;
  if(!destination){destination={id:id('LOT'),productId:product.id,channel:to,code:part.origin.code,
   expiresAt:part.origin.expiresAt,quantity:0,receivedAt:at,
   originLotId:part.originLotId,unitCostCents:part.unitCostCents,
   purchaseUnitCostCents:part.origin.purchaseUnitCostCents};db.stockLots.push(destination);}
  destination.quantity+=part.quantity;
  db.stockMovements.push({id:id('MOV'),productId:product.id,channel:from,lotId:part.origin.id,quantity:-part.quantity,reason:'transfer_out',at,referenceId:refId,unitCostCents:part.unitCostCents});
  db.stockMovements.push({id:id('MOV'),productId:product.id,channel:to,lotId:destination.id,quantity:part.quantity,reason:'transfer_in',at,referenceId:refId,unitCostCents:part.unitCostCents});
 }
 return {id:refId,productId:product.id,from,to,quantity:n,at};
}
export function latestStockEvents(db,channel,max=8){
 ensureChannel(channel);
 return db.stockMovements.filter(m=>m.channel===channel).slice().reverse().slice(0,max);
}
