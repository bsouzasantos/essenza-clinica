import {STOCK_CHANNELS,stockCounts,lowStock,expiringLots,brl,latestStockEvents} from './stock-demo.js';
import {matchesSearch,todayISO} from './domain.js';
export function stockPanelMarkup(db,ui,{esc,icon,btn,badge,avatar}){
 const channel=ui.stockChannel==='retail'?'retail':'internal',retail=channel==='retail';
 const today=todayISO();
 const products=db.products.filter(x=>ui.stockFocusId?x.id===ui.stockFocusId:x.active&&matchesSearch(ui.stockQuery,x.name,x.category)&&((!ui.stockFilter||ui.stockFilter==='all')||(ui.stockFilter==='available'?stockCounts(db,x.id,channel,today).available>0:stockCounts(db,x.id,channel,today).available<(retail?x.minRetail:x.minInternal))));
 const unitCounts=db.products.filter(p=>p.active).reduce((total,p)=>total+stockCounts(db,p.id,channel,today).available,0);
 const alerts=lowStock(db,channel,today),expiring=expiringLots(db,channel,today);
 const stats='<div class="v10-stats"><div><span class="v10-stat-icon">'+icon('package',20)+'</span><strong>'+db.products.filter(p=>p.active).length+'</strong><small>Produtos cadastrados</small></div><div><span class="v10-stat-icon">'+icon('layers',20)+'</span><strong>'+unitCounts+'</strong><small>Unidades disponíveis</small></div><div><span class="v10-stat-icon warning">'+icon('warning',20)+'</span><strong>'+alerts.length+'</strong><small>Estoque abaixo do mínimo</small></div><div><span class="v10-stat-icon warning">'+icon('clock',20)+'</span><strong>'+expiring.length+'</strong><small>Lotes vencidos ou a vencer</small></div></div>';
 const returnLink=ui.stockReturnSession?'<div class="v10-return">'+btn(icon('back',16)+' Voltar ao atendimento','return-stock-session','btn btn-outline')+'</div>':'';
 const tabs='<div class="v10-tabs" role="tablist" aria-label="Destinação dos produtos">'+
 '<button type="button" role="tab" aria-selected="'+(!retail)+'" class="'+(!retail?'selected':'')+'" data-action="stock-tab" data-channel="internal">'+icon('clipboard',17)+' Consumo interno</button>'+
 '<button type="button" role="tab" aria-selected="'+retail+'" class="'+(retail?'selected':'')+'" data-action="stock-tab" data-channel="retail">'+icon('bag',17)+' Produtos para venda</button></div>';
 const money=(val)=>esc(brl(val));
 const cards=products.map(p=>{
  const stock=stockCounts(db,p.id,channel,today),min=retail?p.minRetail:p.minInternal;
  const shortage=stock.available<min,category=esc(p.category);
  const action=!p.active?'':retail?btn(icon('plus',15)+' Adicionar à venda','stock-cart-add','btn btn-primary','data-id="'+esc(p.id)+'" '+(!stock.available?'disabled':'')):
   btn(icon('minus',15)+' Registrar consumo','stock-consume-product','btn btn-outline','data-id="'+esc(p.id)+'" '+(!stock.available?'disabled':''));
  return '<article class="v10-product"><div class="v10-product-visual"><div class="v10-product-art">'+icon(p.category==='Descartável'?'layers':'spark',28)+'</div><div class="v10-product-flags">'+(shortage?'<span class="v10-flag warn">Reposição</span>':'<span class="v10-flag">Disponível</span>')+'</div></div>'+
   '<div class="v10-product-body"><div class="v10-category">'+category+'</div><h3>'+esc(p.name)+'</h3><p>'+esc(p.description||'Produto fictício cadastrado para o protótipo.')+'</p>'+
   '<div class="v10-product-price"><span>'+(retail?'Preço de venda':'Custo unitário')+'</span><strong>'+money(retail?p.priceCents:p.costCents)+'</strong></div>'+
   '<div class="v10-qty"><div><strong>'+stock.available+' '+esc(p.unit)+'</strong><span>Disponíveis</span></div><div><strong>'+min+' '+esc(p.unit)+'</strong><span>Mínimo</span></div></div>'+
   (stock.expired?'<div class="v10-expired">'+icon('warning',14)+' '+stock.expired+' un. vencida(s) fora do saldo disponível</div>':'')+
   '<div class="v10-product-actions">'+action+(p.active?btn(icon('plus',15)+' Entrada','stock-receive-product','btn btn-quiet','data-id="'+esc(p.id)+'"'):'Produto inativo · somente consulta')+'</div></div></article>';
 }).join('');
 const cart=ui.stockCart||[];
 const cartLines=cart.map(line=>{
  const p=db.products.find(x=>x.id===line.productId);if(!p)return '';
  return '<div class="v10-cart-row"><div><strong>'+esc(p.name)+'</strong><small>'+line.quantity+' × '+money(p.priceCents)+'</small></div><div class="v10-qtybuttons"><button data-action="stock-cart-less" data-id="'+esc(p.id)+'" aria-label="Reduzir quantidade">−</button><span>'+line.quantity+'</span><button data-action="stock-cart-more" data-id="'+esc(p.id)+'" aria-label="Aumentar quantidade">+</button></div></div>';
 }).join('');
 const total=cart.reduce((sum,line)=>{const p=db.products.find(p=>p.id===line.productId);return sum+(p?.priceCents||0)*line.quantity;},0);
 const patients='<option value="" disabled '+(!ui.stockSalePatientId?'selected':'')+'>Selecione uma paciente</option>'+db.patients.map(p=>'<option value="'+esc(p.id)+'" '+(ui.stockSalePatientId===p.id?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 const cartPanel='<section class="panel v10-aside-card"><div class="v10-aside-header"><h3>Nova venda</h3>'+badge(cart.reduce((a,b)=>a+b.quantity,0)+' itens','neutral')+'</div><div class="v10-cart-body">'+(cartLines||'<div class="v10-aside-empty">'+icon('bag',23)+'<p>Adicione produtos para registrar uma venda fictícia.</p></div>')+'</div>'+
  '<div class="v10-cart-bottom"><label>Paciente<select id="stock-sale-patient" aria-label="Paciente da venda">'+patients+'</select></label><div class="v10-cart-total"><span>Total da venda</span><strong>'+money(total)+'</strong></div>'+
   btn('Registrar venda '+icon('arrow',15),'stock-complete-sale','btn btn-primary',''+(!cart.length||!ui.stockSalePatientId?'disabled':''))+
   '<small>Venda simulada, sem pagamento online ou transação financeira.</small></div></section>';
 const procedureList=db.procedures.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('');
 const internalPanel='<section class="panel v10-aside-card"><div class="v10-aside-header"><h3>Consumo por procedimento</h3>'+icon('clipboard',18)+'</div><p class="v10-side-description">Registre os materiais usados e acompanhe o custo de cada atendimento.</p>'+
 '<div class="v10-intro-icon">'+icon('activity',25)+'</div><div class="v10-side-steps"><div><span>1</span> Selecione o procedimento</div><div><span>2</span> Escolha o material consumido</div><div><span>3</span> Informe a quantidade usada</div></div>'+
 btn(icon('plus',16)+' Registrar consumo','stock-consume','btn btn-primary')+'</section>';
 const logs=latestStockEvents(db,channel,6);
 const actionNames={receipt:'Entrada',sale:'Venda',consumption:'Consumo',transfer_in:'Transferência recebida',transfer_out:'Transferência enviada'};
 const logItems=logs.map(m=>{
  const p=db.products.find(x=>x.id===m.productId);
  return '<div class="v10-log"><div class="v10-log-dot '+(m.quantity<0?'out':'in')+'">'+icon(m.quantity<0?'minus':'plus',15)+'</div><div><strong>'+esc(p?.name||'Produto')+'</strong><small>'+esc(actionNames[m.reason]||m.reason)+' · '+esc(new Date(m.at).toLocaleDateString('pt-BR'))+'</small></div><b>'+((m.quantity>0)?'+':'')+m.quantity+'</b></div>';
 }).join('');
 const alertsHtml=alerts.slice(0,4).map(p=>'<div class="v10-alert-row">'+icon('warning',15)+'<span>'+esc(p.name)+'</span><strong>'+stockCounts(db,p.id,channel,today).available+' un.</strong></div>').join('');
 const sales=db.retailSales.slice().reverse().slice(0,5);
 const recentSales=retail?'<section class="panel v10-aside-card"><div class="v10-aside-header"><h3>Vendas recentes</h3>'+icon('bag',17)+'</div>'+
 (sales.map(x=>'<div class="v10-sale-history"><div><strong>'+esc(db.patients.find(p=>p.id===x.patientId)?.name||'Paciente')+'</strong><small>'+esc(new Date(x.at).toLocaleDateString('pt-BR'))+' · '+x.lines.length+' produto(s)</small></div><b>'+money(x.totalCents)+'</b></div>').join('')||'<p class="v10-nodata">Nenhuma venda registrada ainda.</p>')+'</section>':'';
 return '<div class="v10-root"><div class="v10-top"><div><span class="eyebrow">GESTÃO DE MATERIAIS · DEMONSTRAÇÃO</span><h1>Produtos e estoque</h1><p>Controle o que a clínica utiliza e o que os pacientes podem comprar — sem misturar os saldos.</p></div><div class="v10-header-actions">'+btn(icon('plus',16)+' Novo produto','stock-new-product','btn btn-outline')+btn(icon('arrow',16)+' Transferir estoque','stock-transfer','btn btn-quiet')+'</div></div>'+
 tabs+stats+
 '<div class="v10-toolbar"><div><h2>'+(retail?'Catálogo para pacientes':'Materiais para procedimentos')+'</h2><p>'+(retail?'Produtos disponíveis para venda presencial fictícia.':'Controle de consumo, custo e reposição.')+'</p></div><div class="v10-search">'+icon('search',18)+'<input type="search" id="stock-search" placeholder="Buscar produto..." value="'+esc(ui.stockQuery||'')+'" aria-label="Buscar produtos"/></div></div>'+
 '<div class="filter-strip stock-filters"><label><span>Disponibilidade</span><select id="stock-filter">'+[['all','Todos os produtos'],['available','Com saldo'],['low','Reposição necessária']].map(([key,label])=>'<option value="'+key+'" '+((ui.stockFilter||'all')===key?'selected':'')+'>'+label+'</option>').join('')+'</select></label><span class="filter-count">'+products.length+' produto(s)</span></div>'+
 '<div class="v10-workspace"><div class="v10-primary">'+(ui.stockFocusId?'<div class="v10-return">'+btn('Ver todos os produtos','stock-clear-focus','btn btn-outline')+'</div>':'')+'<div class="v10-grid">'+(cards||'<div class="panel v10-empty">'+icon('search',25)+'<h3>Nenhum produto encontrado</h3><p>Cadastre um novo produto ou limpe a busca.</p></div>')+'</div>'+
 '<section class="panel v10-movement-panel"><div class="v10-aside-header"><div><h3>Movimentações recentes</h3><p>Apenas deste setor: '+(retail?'venda':'consumo interno')+'</p></div>'+icon('clipboard',18)+'</div>'+
 (logItems||'<p class="v10-nodata">Novas entradas e baixas aparecerão aqui.</p>')+'</section></div>'+
 '<aside class="v10-aside">'+(retail?cartPanel:internalPanel)+recentSales+
 '<section class="panel v10-aside-card"><div class="v10-aside-header"><h3>Alertas de reposição</h3>'+badge(alerts.length+' alertas',alerts.length?'amber':'green')+'</div>'+
 (alertsHtml||'<div class="v10-nodata">Todos os produtos estão acima do estoque mínimo.</div>')+
 (expiring.length?'<div class="v10-expiry-alert">'+icon('clock',16)+' '+expiring.length+' lote(s) vencido(s) ou próximos da validade.</div>':'')+
 '</section><div class="v10-local-note">'+icon('shield',18)+'<div><strong>Apenas dados fictícios</strong><p>Nenhuma venda real, cobrança, envio ao paciente ou sincronização com servidor.</p></div></div></aside></div></div>';
}
export function stockFormMarkup(db,type,ui,{esc,icon}){
 const channel=ui.stockChannel==='retail'?'retail':'internal';
 const selected=db.products.some(p=>p.id===ui.stockSelectedProduct&&p.active)?ui.stockSelectedProduct:'';
 const opts='<option value="" disabled '+(!selected?'selected':'')+'>Selecione um produto</option>'+db.products.filter(p=>p.active).map(p=>'<option value="'+esc(p.id)+'" '+(p.id===selected?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 const currentSession=(db.sessions||[]).find(x=>x.id===ui.stockSessionId);
 const procedures=currentSession?db.procedures.filter(p=>p.name===currentSession.service||p.name===currentSession.data?.procedure||(db.procedureCharges||[]).some(c=>c.sessionId===currentSession.id&&c.procedureId===p.id)):db.procedures.filter(p=>p.active);
 const preferred=procedures.find(p=>p.name===currentSession?.data?.procedure)||procedures.find(p=>p.name===currentSession?.service);
 const proc='<option value="" disabled '+(!preferred?'selected':'')+'>Selecione um procedimento</option>'+procedures.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===preferred?.id?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 const field=(name,label,body)=>'<label class="form-field"><span>'+label+'</span>'+body+'</label>';
 const actionLabel={product:'Cadastrar produto',receive:'Registrar entrada',consume:'Registrar consumo',transfer:'Transferir estoque'}[type]||'Salvar';
 const actions='<div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Cancelar</button><button type="submit" class="btn btn-primary">'+icon('check',16)+' '+actionLabel+'</button></div>';
 if(type==='product')return '<form id="stock-product-form" class="modal-form">'+
 field('name','Nome do produto *','<input name="name" required minlength="3" maxlength="100" placeholder="Ex.: Máscara hidratante"/>')+
 field('category','Categoria','<select name="category"><option>Dermocosmético</option><option>Insumo</option><option>Descartável</option><option>Outros</option></select>')+
 field('unit','Unidade','<select name="unit"><option value="un">Unidade</option><option value="ml">Mililitros</option><option value="g">Gramas</option><option value="cx">Caixa</option></select>')+
 '<div class="field-row">'+field('cost','Custo unitário (R$) *','<input name="cost" required inputmode="decimal" value="20,00"/>')+
 field('price','Preço de venda (R$) *','<input name="price" required inputmode="decimal" value="45,00"/>')+'</div>'+
 '<div class="field-row">'+field('minInternal','Mínimo no consumo','<input type="number" name="minInternal" value="5" min="0" required/>')+
 field('minRetail','Mínimo para venda','<input type="number" name="minRetail" value="3" min="0" required/>')+'</div>'+
 field('description','Descrição','<textarea name="description" maxlength="250" rows="3" placeholder="Descrição fictícia"></textarea>')+actions+'</form>';
 if(type==='receive')return '<form id="stock-receive-form" class="modal-form"><p class="v10-modal-note">Entrada de lote e quantidade no destino selecionado.</p>'+
 field('productId','Produto *','<select id="stock-receive-product" name="productId" required>'+opts+'</select>')+
 field('channel','Destino *','<select name="channel"><option value="internal" '+(channel==='internal'?'selected':'')+'>Consumo interno</option><option value="retail" '+(channel==='retail'?'selected':'')+'>Produtos para venda</option></select>')+
 '<div class="field-row">'+field('quantity','Quantidade *','<input type="number" name="quantity" required min="1" max="100000" value="10"/>')+
 field('code','Lote *','<input name="code" required minlength="3" maxlength="60" placeholder="LOTE-2027-A"/>')+'</div>'+
 field('expiresAt','Validade (quando aplicável)','<input type="date" name="expiresAt"/>')+
 '<div class="fin-purchase-option"><label><input id="stock-purchase-credit" type="checkbox" name="purchaseOnCredit" value="yes" '+(ui.stockPurchaseMode?'checked':'')+'/>Registrar compra a prazo / parcelada</label>'+
 '<p>Entrada comum usa o custo cadastrado. Compra a prazo cria uma conta a pagar.</p>'+
 '<fieldset id="stock-credit-fields" class="stock-credit-fields" '+(!ui.stockPurchaseMode?'hidden disabled':'')+'>'+
 field('unitCost','Custo real por unidade (R$) *','<input name="unitCost" id="stock-receive-unit-cost" inputmode="decimal" required value="'+
 ((db.products.find(p=>p.id===selected)?.costCents||0)/100).toFixed(2).replace('.',',')+'"/>')+
 field('supplierName','Fornecedor *','<input name="supplierName" required minlength="3" maxlength="110" placeholder="Fornecedor fictício"/>')+
 '<div class="field-row">'+field('installments','Parcelas *','<input name="installments" type="number" min="1" max="36" value="3" required/>')+
 field('firstDueDate','Primeiro vencimento *','<input name="firstDueDate" type="date" required value="'+new Date(Date.now()+30*86400000).toLocaleDateString('sv-SE')+'"/>')+'</div></fieldset>'+
 '</div>'+actions+'</form>';
 if(type==='consume')return '<form id="stock-consume-form" class="modal-form"><p class="v10-modal-note">O consumo será lançado somente no estoque interno. Os lotes válidos mais próximos do vencimento são usados primeiro.</p>'+
 field('procedureId','Procedimento *','<select name="procedureId" required>'+proc+'</select>')+
 (ui.stockSessionId?'<input type="hidden" name="sessionId" value="'+esc(ui.stockSessionId)+'"/><div class="v10-modal-note">Consumo vinculado ao atendimento em andamento.</div>':'')+
 field('productId','Produto *','<select name="productId" required>'+opts+'</select>')+
 field('quantity','Quantidade consumida *','<input type="number" name="quantity" required min="1" max="100000" value="1"/>')+
 field('notes','Observações','<textarea name="notes" maxlength="180" rows="2" placeholder="Uso fictício de produto no procedimento"></textarea>')+actions+'</form>';
 if(type==='transfer')return '<form id="stock-transfer-form" class="modal-form"><p class="v10-modal-note">Transferência rastreável: uma saída no setor de origem e uma entrada no setor de destino.</p>'+
 field('productId','Produto *','<select name="productId" required>'+opts+'</select>')+
 field('from','Estoque de origem *','<select name="from"><option value="internal" '+(channel==='internal'?'selected':'')+'>Consumo interno → Venda</option><option value="retail" '+(channel==='retail'?'selected':'')+'>Venda → Consumo interno</option></select>')+
 field('quantity','Quantidade *','<input type="number" name="quantity" required min="1" max="100000" value="1"/>')+actions+'</form>';
 return '';
}
export function patientSalesMarkup(db,patientId,{esc,icon,brl}){
 const sales=db.retailSales.filter(x=>x.patientId===patientId).slice().reverse();
 return '<section class="panel"><div class="panel-head"><div><h2>Compras da paciente</h2><p>Histórico de vendas presenciais demonstrativas.</p></div></div><div class="v10-patient-purchases">'+
 (sales.map(s=>'<div class="v10-purchase"><div class="v10-purchase-head">'+icon('bag',18)+'<strong>Venda fictícia · '+esc(new Date(s.at).toLocaleDateString('pt-BR'))+'</strong><span>'+esc(brl(s.totalCents))+'</span></div>'+
 s.lines.map(l=>'<p>'+esc(db.products.find(p=>p.id===l.productId)?.name||'Produto')+' · '+l.quantity+' × '+esc(brl(l.unitPriceCents))+'</p>').join('')+'</div>').join('')||'<p class="v10-nodata">Ainda não há compras demonstrativas desta paciente.</p>')+'</div></section>';
}
