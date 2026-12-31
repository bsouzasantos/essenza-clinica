import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {projectAssets} from '../scripts/project-assets.mjs';
import {pwaEligible,createPwaRuntime} from '../src/pwa-runtime.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const html=read('index.html').toString(),preview=read('preview.html').toString(),manifest=JSON.parse(read('manifest.webmanifest'));
const version=JSON.parse(read('package.json')).version;
const cachePrefix='essenza-demo-v'+version.replace(/^0\./,'').replaceAll('.','-');
const scope='https://example.test/essenza/';
const currentCache=cachePrefix+'::'+scope;
test('V19.3 manifesto de PWA unificado tem id, escopo, entrada e ícones compatíveis',()=>{
 assert.equal(manifest.id,'./');assert.equal(manifest.start_url,'./index.html');assert.equal(manifest.scope,'./');assert.equal(manifest.display,'standalone');
 for(const [size,purpose] of [[192,'any'],[512,'any'],[512,'maskable']]){
  const i=manifest.icons.find(x=>x.sizes===size+'x'+size&&x.purpose===purpose);
  assert.ok(i);const png=read(i.src.replace(/^\.\//,''));
  assert.equal(png.slice(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);
  if(purpose==='maskable')assert.ok(read('assets/icon-maskable.svg').toString().includes('<rect width="192" height="192" fill='));
 }
 const apple=read('assets/apple-touch-icon.png');assert.equal(apple.readUInt32BE(16),180);assert.equal(apple.readUInt32BE(20),180);
 assert.match(html,/rel="apple-touch-icon"/);assert.match(html,/pwa-boot/);assert.match(html,/aria-busy="true"/);
});
test('V19.3 prévia autocontida sinalizada: sem manifesto, ícones externos ou instalação',()=>{
 assert.match(preview,/<html lang="pt-BR" data-preview="true">/);
 assert.doesNotMatch(preview,/<link\s+rel="(?:manifest|icon|apple-touch-icon|stylesheet)"/);
 assert.match(preview,/pwa-boot/);
 const assets=projectAssets(root);
 for(const name of ['./pwa.css','./src/pwa-runtime.js','./assets/icon-192.png','./assets/icon-512.png','./assets/icon-maskable-512.png','./assets/apple-touch-icon.png'])assert.ok(assets.includes(name));
 assert.equal(new Set(assets).size,assets.length);
});
test('V19.3 instalação só em HTTPS ou loopback, nunca no HTML avulso',()=>{
 assert.ok(pwaEligible({protocol:'https:',hostname:'clinic.test'},true));
 assert.ok(pwaEligible({protocol:'http:',hostname:'localhost'},true));
 assert.ok(pwaEligible({protocol:'http:',hostname:'127.0.0.1'},true));
 assert.ok(pwaEligible({protocol:'http:',hostname:'[::1]'},true));
 assert.equal(pwaEligible({protocol:'file:',hostname:''},true),false);
 assert.equal(pwaEligible({protocol:'http:',hostname:'192.168.1.10'},true),false);
 assert.equal(pwaEligible({protocol:'https:',hostname:'clinic.test'},true,true),false);
 assert.equal(pwaEligible({protocol:'https:',hostname:'clinic.test'},false),false);
});
function workerHarness({installFail=false,networkFail=false}={}){
 const events={},maps=new Map(),deleted=[],fetched=[],precache=[],self={registration:{scope},clients:{claim:async()=>{self.claims++}},claims:0,skips:0,skipWaiting:async()=>{self.skips++},addEventListener:(name,fn)=>{events[name]=fn}};
 const storage={async open(name){
  if(!maps.has(name)){const entries=new Map();maps.set(name,entries);}
  const entries=maps.get(name);
  return {async addAll(requests){
   for(const q of requests)precache.push({url:q.url,cache:q.cache,credentials:q.credentials});
   if(installFail)throw Error('rede interrompida');
   requests.forEach(q=>entries.set(q.url,new Response('static:'+q.url)));
  },async match(key){return entries.get(typeof key==='string'?key:key.url)?.clone()}};
 },async keys(){return [...maps.keys()]},async delete(name){deleted.push(name);return maps.delete(name)}};
 vm.runInNewContext(read('sw.js').toString(),{self,caches:storage,URL,Request,Response,fetch:async req=>{fetched.push(req.url);if(networkFail)throw Error('offline');return new Response('network:'+req.url);}});
 async function life(name,data){let promise;events[name]({data,waitUntil:p=>{promise=p}});return await promise;}
 async function dispatch(path,{method='GET',mode='cors'}={}){
  const req={url:new URL(path,scope).href,method,mode};let response;
  events.fetch({request:req,respondWith(p){response=p}});
  return response?await response:undefined;
 }
 return {self,maps,deleted,fetched,precache,life,dispatch};
}
test('V19.3 SW pré-carrega todos os recursos da versão sem ativação forçada',async()=>{
 const h=workerHarness();await h.life('install');
 assert.equal(h.self.skips,0);assert.equal(h.maps.get(currentCache).size,projectAssets(root).length);
 assert.ok(h.precache.every(r=>r.cache==='reload'&&r.credentials==='same-origin'&&r.url.startsWith(scope)));
 await h.life('message',{type:'unrelated'});assert.equal(h.self.skips,0);
 await h.life('message',{type:'ESSENZA_ACTIVATE_UPDATE'});assert.equal(h.self.skips,1);
});
test('V19.3 falha no precache não instala versão incompleta nem limpa versões anteriores',async()=>{
 const h=workerHarness({installFail:true});h.maps.set('essenza-demo-v19-2::'+scope,new Map());
 await assert.rejects(h.life('install'),/interrompida/);
 assert.equal(h.maps.has(currentCache),false);assert.equal(h.maps.has('essenza-demo-v19-2::'+scope),true);
 assert.equal(h.self.skips,0);assert.equal(h.self.claims,0);
});
test('V19.3 ativação remove apenas versões antigas no mesmo escopo',async()=>{
 const h=workerHarness();await h.life('install');
 for(const key of ['essenza-demo-v19-1::'+scope,'essenza-demo-v19-2::https://example.test/outro/','essenza-demo-v19-2','app-outra'])h.maps.set(key,new Map());
 await h.life('activate');assert.equal(h.self.claims,1);assert.deepEqual(h.deleted,['essenza-demo-v19-1::'+scope]);assert.ok(h.maps.has(currentCache));
});
test('V19.3 cache-first de shell e estáticos mantém uma única versão inclusive sem internet',async()=>{
 const h=workerHarness({networkFail:true});await h.life('install');
 const css=await h.dispatch('styles.css');assert.equal(await css.text(),'static:'+scope+'styles.css');
 const nav=await h.dispatch('?origem=exemplo',{mode:'navigate'});assert.equal(await nav.text(),'static:'+scope+'index.html');
 assert.equal(h.fetched.length,0);
});
test('V19.3 rotas dinâmicas, API, query de recursos, POST e outros sites não são interceptados',async()=>{
 const h=workerHarness();await h.life('install');
 for(const path of ['api/patients','preview.html','styles.css?personal=true','private/photo.jpg','https://example.test/outro/index.html','https://another.test/essenza/index.html'])
  assert.equal(await h.dispatch(path),undefined,path);
 assert.equal(await h.dispatch('index.html',{method:'POST',mode:'navigate'}),undefined);
 assert.equal(h.fetched.length,0);assert.ok(![...h.maps.get(currentCache).keys()].some(x=>x.includes('/api/')||x.includes('?')));
});
test('V19.3 arquivos removidos do cache: fallback de navegação explícito, sem gravar dados novos',async()=>{
 const h=workerHarness({networkFail:true});await h.life('install');h.maps.get(currentCache).delete(scope+'index.html');
 const r=await h.dispatch('index.html',{mode:'navigate'});assert.equal(r.status,503);assert.match(await r.text(),/Conecte-se/);assert.equal(h.maps.get(currentCache).has(scope+'index.html'),false);
});
function runtimeHarness({preview=false,initialController=true,waiting=false,confirmResult=true,fail=false,protocol='https:',online=true}={}){
 const callbacks={},docEvents={},swEvents={},regEvents={},workerEvents={},messages=[],slot={innerHTML:'',hidden:true,querySelectorAll(){return []}};
 let reloads=0,registrations=0,checks=0,prompts=0;
 const worker={state:'installed',postMessage(msg){messages.push(msg);},addEventListener(name,fn){workerEvents[name]=fn}};
 const reg={waiting:waiting?worker:null,installing:null,addEventListener(name,fn){regEvents[name]=fn},async update(){checks++}};
 const nav={onLine:online,serviceWorker:{controller:initialController?{}:null,async register(url,options){registrations++;assert.equal(url,'./sw.js');assert.equal(options.scope,'./');assert.equal(options.updateViaCache,'none');if(fail)throw Error('falha');return reg},addEventListener(name,fn){swEvents[name]=fn}}};
 const win={isSecureContext:true,location:{reload(){reloads++}},matchMedia(){return{matches:false}},confirm(){return confirmResult},addEventListener(name,fn){callbacks[name]=fn}};
 const doc={documentElement:{dataset:preview?{preview:'true'}:{}},addEventListener(name,fn){docEvents[name]=fn},visibilityState:'visible'};
 const pwa=createPwaRuntime({win,nav,doc,loc:{protocol,hostname:'clinic.test'}});pwa.mount(slot,{login:true});
 return {pwa,slot,nav,win,reg,worker,messages,callbacks,swEvents,regEvents,workerEvents,docEvents,get reloads(){return reloads},get registrations(){return registrations},get checks(){return checks},get prompts(){return prompts},promptEvent(){return{preventDefault(){},async prompt(){prompts++},userChoice:Promise.resolve({outcome:'accepted'})}}};
}
test('V19.3 runtime no HTML avulso nunca registra SW e informa instalação via site publicado',async()=>{
 const h=runtimeHarness({preview:true});assert.equal(await h.pwa.start(),false);assert.equal(h.registrations,0);assert.match(h.slot.innerHTML,/Prévia HTML de teste/);
});
test('V19.3 primeira carga em HTTPS, conexão e instalação respeitam interação do usuário',async()=>{
 const h=runtimeHarness();await h.pwa.start();assert.equal(h.registrations,1);assert.match(h.slot.innerHTML,/Como instalar/);
 await h.pwa.install();assert.match(h.slot.innerHTML,/iPhone\/iPad/);h.callbacks.beforeinstallprompt(h.promptEvent());assert.equal(h.prompts,0);assert.match(h.slot.innerHTML,/Instalar Essenza/);
 await h.pwa.install();assert.equal(h.prompts,1);h.callbacks.appinstalled();assert.equal(h.pwa.state().installed,true);
 h.callbacks.offline();assert.match(h.slot.innerHTML,/Sem conexão detectada/);h.callbacks.online();assert.doesNotMatch(h.slot.innerHTML,/Sem conexão detectada/);
});
test('V19.3 aviso de atualização exige confirmação; recarrega somente após controllerchange',async()=>{
 const h=runtimeHarness({waiting:true});await h.pwa.start();assert.match(h.slot.innerHTML,/Nova versão pronta/);assert.equal(h.messages.length,0);assert.equal(h.reloads,0);
 assert.equal(h.pwa.applyUpdate(),true);assert.deepEqual(h.messages,[{type:'ESSENZA_ACTIVATE_UPDATE'}]);assert.equal(h.reloads,0);
 h.swEvents.controllerchange();assert.equal(h.reloads,1);
 const denied=runtimeHarness({waiting:true,confirmResult:false});await denied.pwa.start();assert.equal(denied.pwa.applyUpdate(),false);assert.equal(denied.messages.length,0);
});
test('V19.3 primeira ativação e mudança de versão em outra aba não interrompem formulário',async()=>{
 const h=runtimeHarness({initialController:false});await h.pwa.start();h.nav.serviceWorker.controller={};h.swEvents.controllerchange();assert.equal(h.reloads,0);assert.equal(h.pwa.state().otherUpdate,false);
 h.swEvents.controllerchange();assert.equal(h.reloads,0);assert.equal(h.pwa.state().otherUpdate,true);assert.match(h.slot.innerHTML,/outra aba/);
});
test('V19.3 instalação indisponível não derruba a aplicação',async()=>{
 const h=runtimeHarness({fail:true,initialController:false});assert.equal(await h.pwa.start(),false);assert.match(h.slot.innerHTML,/Não foi possível preparar o cache/);
});
test('V19.3 recarga offline com worker ativo reutiliza registro instalado; reconexão não destrói estado',async()=>{
 const h=runtimeHarness({online:false});let reads=0;
 h.nav.serviceWorker.getRegistration=async()=>{reads++;return h.reg};
 assert.equal(await h.pwa.start(),true);assert.equal(reads,1);assert.equal(h.registrations,0);
 assert.match(h.slot.innerHTML,/Sem conexão detectada/);h.callbacks.online();assert.equal(h.reloads,0);
});
test('V19.3 falha de verificação com worker já ativo não afirma incorretamente que cache está indisponível',async()=>{
 const h=runtimeHarness({fail:true,initialController:true});assert.equal(await h.pwa.start(),false);
 assert.doesNotMatch(h.slot.innerHTML,/Não foi possível preparar o cache/);assert.equal(h.pwa.state().ready,true);
});
