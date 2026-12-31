// Teste E2E opcional, executado no CI com Playwright instalado apenas para testes.
// Servidor em subdiretório para validar escopo do service worker; nenhum dado real.
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,extname} from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {projectAssets} from './project-assets.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const sourceRoot=fileURLToPath(new URL('../',import.meta.url));
const root=process.env.ESSENZA_DIST==='1'?resolve(sourceRoot,'dist'):sourceRoot;
const version=JSON.parse(readFileSync(resolve(sourceRoot,'package.json'),'utf8')).version;
const cachePrefix='essenza-demo-v'+version.replace(/^0\./,'').replaceAll('.','-')+'::';
const allowed=new Set(projectAssets(root).filter(x=>x!=='./').map(x=>x.slice(2)).concat('sw.js'));
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(!url.pathname.startsWith('/essenza/')){res.writeHead(404);res.end();return;}
 const path=url.pathname.slice('/essenza/'.length)||'index.html';
 if(!allowed.has(path)){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});
 res.end(readFileSync(resolve(root,path)));
});
await new Promise((ok,err)=>{server.once('error',err);server.listen(0,'127.0.0.1',ok)});
const url='http://127.0.0.1:'+server.address().port+'/essenza/index.html';
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.ESSENZA_CHROME_PATH||undefined,args:['--no-sandbox']});
 for(const size of [{width:390,height:844,mobile:true},{width:1440,height:900,mobile:false}]){
  const {width,height,mobile}=size;
  const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,locale:'pt-BR',timezoneId:'America/Sao_Paulo',serviceWorkers:'allow'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const wait=selector=>page.locator(selector).first().waitFor({state:'visible',timeout:15000});
  async function noOverflow(label){
   const px=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
   assert.ok(px.scroll<=px.width+2,width+' '+label+' scroll horizontal '+px.scroll+' / '+px.width);
  }
  async function openMenu(){
   if(mobile&&!await page.locator('#main-navigation').evaluate(el=>el.classList.contains('open')))await page.locator('.menu-toggle').click();
  }
  async function navigate(pageName){
   await openMenu();await page.locator('#main-navigation [data-action="navigate"][data-page="'+pageName+'"]').click();
   await wait('#main-content');
  }
  async function loginProfessional(cpf){
   await wait('#login-form');await page.locator('#login-form [name="identifier"]').fill(cpf);
   await page.locator('#login-form [name="password"]').fill('essenza-demo');
   await page.locator('#login-form button[type="submit"]').click();await wait('.app-shell');
  }
  async function loginPatient(cpf,birthDate){
   await wait('#login-form');await page.locator('[data-action="login-profile"][data-profile="patient"]').click();
   await page.locator('#login-form [name="identifier"]').fill(cpf);await page.locator('#login-form [name="birthDate"]').fill(birthDate);
   await page.locator('#login-form button[type="submit"]').click();await wait('.v11-patient-frame');
  }
  async function logout(){
   if(await page.locator('.app-shell').count())await openMenu();
   await page.locator('[data-action="logout"]').click();await wait('#login-form');
  }
  await page.goto(url,{waitUntil:'load'});await wait('#login-form');await noOverflow('login');
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{},{timeout:20000});
  const cached=await page.evaluate(async()=>await caches.keys());
  assert.ok(cached.some(k=>k.startsWith(cachePrefix)&&k.endsWith('/essenza/')),JSON.stringify(cached));
  await loginProfessional('00000000001');assert.match(await page.locator('#main-navigation .account').textContent(),/Administrador da clínica/);await noOverflow('administrador');
  await navigate('admin');await page.locator('[data-action="admin-tab"][data-tab="access"]').click();await wait('.access-accounts');await noOverflow('acessos profissionais');
  await navigate('patients');await page.locator('[data-action="new-patient"]').first().click();await wait('#new-patient-form');
  await page.locator('#new-patient-form [name="name"]').fill('Teste PWA');
  await page.locator('#new-patient-form [name="cpf"]').fill('00000000977');
  await page.locator('#new-patient-form [name="birthDate"]').fill('2000-01-01');
  await page.locator('#new-patient-form button[type="submit"]').click();await wait('.patient-hero');await noOverflow('ficha');
  await logout();
  await loginProfessional('00000000002');assert.match(await page.locator('#main-navigation .account').textContent(),/Profissional administrador/);await noOverflow('profissional administrador');
  assert.equal(await page.locator('#main-navigation [data-page="reports"]').count(),0);
  await navigate('finance');await wait('.access-readonly');
  await page.locator('[data-action="fin-tab"][data-tab="expenses"]').click();await wait('[data-action="fin-new-expense"]');
  assert.equal(await page.locator('[data-action="fin-new-expense"]').isDisabled(),true);await noOverflow('financeiro consulta');
  await logout();
  await loginProfessional('00000000003');assert.match(await page.locator('#main-navigation .account').textContent(),/Profissional/);
  assert.equal(await page.locator('#main-navigation [data-page="finance"]').count(),0);await noOverflow('profissional');
  await navigate('agenda');await wait('#agenda-pro-filter');assert.equal(await page.locator('#agenda-pro-filter option').count(),1);await noOverflow('agenda própria');
  await logout();
  await loginPatient('00000000101','1992-04-15');assert.equal(await page.locator('#main-navigation').count(),0);assert.equal(await page.locator('#portal-patient-selector').count(),0);await noOverflow('paciente');
  await page.locator('.v11-patient-nav [data-action="portal-tab"][data-tab="anamnesis"]').click();await noOverflow('anamnese no portal');
  await logout();
  // Teste offline real da primeira versão em cache e do acesso fictício persistido.
  await context.setOffline(true);await page.reload({waitUntil:'load'});await wait('#login-form');
  await wait('.pwa-offline');assert.match(await page.locator('.pwa-offline').first().innerText(),/Sem conexão detectada/);
  await loginPatient('00000000977','2000-01-01');assert.match(await page.locator('.v11-portal-main').innerText(),/Olá, Teste/);await noOverflow('paciente offline');
  await context.setOffline(false);await page.waitForFunction(()=>navigator.onLine);
  assert.deepEqual(errors,[],width+' erros JavaScript: '+errors.join('; '));
  console.log(width+'x'+height+': quatro perfis, navegação, permissões e recarga offline aprovados.');
  await context.close();
 }
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
