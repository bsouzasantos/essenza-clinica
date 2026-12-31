// Instalação e atualização da aplicação web. A demonstração em HTML não instala SW.
export function pwaEligible(loc,secure,preview=false){
 return !preview&&secure!==false&&(loc.protocol==='https:'||(loc.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(loc.hostname)));
}
function installInstructions(){
 return '<div class="pwa-instructions"><strong>Instalar o Essenza</strong><ul><li>Android: no menu do navegador, procure Instalar aplicativo ou Adicionar à tela inicial.</li><li>iPhone/iPad: no Safari, use Compartilhar e Adicionar à Tela de Início; ative Abrir como App se aparecer.</li><li>Computador: use a opção de instalação na barra de endereço ou no menu, quando disponível.</li></ul><p>Utilize o endereço publicado do Essenza. A disponibilidade depende do navegador.</p></div>';
}
export function createPwaRuntime({win,nav,doc,loc}){
 const preview=doc.documentElement?.dataset?.preview==='true';
 const eligible=pwaEligible(loc,win.isSecureContext,preview);
 const sw=eligible?nav.serviceWorker:null;
 let registration=null,registering=false,waitingWorker=null,installEvent=null,slot=null,loginScreen=false;
 let online=nav.onLine!==false,installed=Boolean(win.matchMedia?.('(display-mode: standalone)')?.matches||nav.standalone===true);
 let helpOpen=false,requestedUpdate=false,applyingWorker=null,updateTimer=null,otherUpdate=false,lastController=Boolean(sw?.controller),notice='',registrationError=false,lastCheck=0;
 const state=()=>({preview,eligible,supported:Boolean(sw),online,installed,ready:Boolean(sw?.controller),waiting:Boolean(waitingWorker),canPrompt:Boolean(installEvent),otherUpdate,registrationError,notice});
 function draw(){
  if(!slot)return;
  const st=state();
  if(!eligible){
   slot.innerHTML=loginScreen?'<p class="pwa-local-note">Prévia HTML de teste. Para instalar o aplicativo, utilize o site publicado em HTTPS.</p>':'';
   slot.hidden=!loginScreen;return;
  }
  const messages=[];
  if(!online)messages.push('<p class="pwa-message pwa-offline"><strong>Sem conexão detectada.</strong> '+(st.ready?'Use os dados fictícios deste navegador. Não há sincronização.':'A primeira abertura completa precisa de conexão.')+'</p>');
  if(registrationError)messages.push('<p class="pwa-message pwa-offline">Não foi possível preparar o cache. O aplicativo continua disponível enquanto houver conexão.</p>');
  if(waitingWorker)messages.push('<div class="pwa-message pwa-update"><span><strong>Nova versão pronta.</strong> Salve e conclua os formulários antes de atualizar.</span><button type="button" class="pwa-button pwa-primary" data-pwa-command="update">Atualizar</button></div>');
  else if(otherUpdate)messages.push('<div class="pwa-message pwa-update"><span>Uma versão foi ativada em outra aba. Recarregue quando terminar.</span><button type="button" class="pwa-button pwa-primary" data-pwa-command="reload">Recarregar</button></div>');
  if(notice)messages.push('<p class="pwa-message">'+notice+'</p>');
  const installButton=!installed&&(loginScreen||installEvent)?'<button type="button" class="pwa-button pwa-install" data-pwa-command="install">'+(installEvent?'Instalar Essenza':'Como instalar o aplicativo')+'</button>':'';
  slot.innerHTML=messages.join('')+installButton+(helpOpen&&!installed?installInstructions():'');
  slot.hidden=!slot.innerHTML;
  for(const button of slot.querySelectorAll?.('[data-pwa-command]')||[])button.addEventListener('click',()=>{
   const cmd=button.dataset.pwaCommand;
   if(cmd==='install')install();
   if(cmd==='update')applyUpdate();
   if(cmd==='reload')reload();
  });
 }
 function mount(nextSlot,{login=false}={}){slot=nextSlot;loginScreen=login;draw();}
 function watchRegistration(reg){
  if(reg.waiting&&sw.controller){waitingWorker=reg.waiting;draw();}
  const watched=new Set();
  function watchWorker(){
   const worker=reg.installing;if(!worker||watched.has(worker))return;
   watched.add(worker);
   const changed=()=>{
    if(worker.state==='installed'&&sw.controller){waitingWorker=reg.waiting||worker;draw();}
    if(worker.state==='redundant'&&(waitingWorker===worker||applyingWorker===worker)){
     if(updateTimer!=null)win.clearTimeout?.(updateTimer);
     waitingWorker=null;applyingWorker=null;requestedUpdate=false;notice='A atualização não foi concluída. Tente novamente mais tarde.';draw();
    }
   };
   worker.addEventListener?.('statechange',changed);changed();
  }
  reg.addEventListener?.('updatefound',watchWorker);watchWorker();
 }
 async function start(){
  if(!eligible)return false;
  win.addEventListener?.('beforeinstallprompt',event=>{event.preventDefault();installEvent=event;helpOpen=false;draw();});
  win.addEventListener?.('appinstalled',()=>{installed=true;installEvent=null;helpOpen=false;notice='';draw();});
  win.addEventListener?.('offline',()=>{online=false;draw();});
  win.addEventListener?.('online',()=>{online=true;draw();if(registration)checkUpdate();else prepareRegistration();});
  doc.addEventListener?.('visibilitychange',()=>{if(doc.visibilityState==='visible'&&online)checkUpdate();});
  if(!sw){draw();return false;}
  sw.addEventListener?.('controllerchange',()=>{
   if(requestedUpdate){requestedUpdate=false;applyingWorker=null;if(updateTimer!=null)win.clearTimeout?.(updateTimer);win.location?.reload?.();return;}
   if(lastController){waitingWorker=null;otherUpdate=true;notice='';}
   else if(registration?.waiting&&sw.controller){waitingWorker=registration.waiting;}
   lastController=Boolean(sw.controller);draw();
  });
  return prepareRegistration();
 }
 async function prepareRegistration(){
  if(!sw||registering||registration)return Boolean(registration);
  registering=true;
  try{
   // Uma recarga offline já controlada deve reutilizar o worker instalado.
   if(!online&&sw.controller&&sw.getRegistration)registration=await sw.getRegistration('./');
   if(!registration)registration=await sw.register('./sw.js',{scope:'./',updateViaCache:'none'});
   registrationError=false;watchRegistration(registration);draw();return true;
  }catch{registrationError=!sw.controller;draw();return false;}
  finally{registering=false;}
 }
 function checkUpdate(){
  if(!registration||!online||waitingWorker||Date.now()-lastCheck<300000)return;
  lastCheck=Date.now();registration.update?.().catch(()=>{});
 }
 async function install(){
  if(installed)return;
  const ev=installEvent;
  if(!ev){helpOpen=!helpOpen;draw();return;}
  installEvent=null;helpOpen=false;
  try{
   await ev.prompt();const choice=await ev.userChoice;
   if(choice?.outcome==='accepted'){notice='Solicitação de instalação aceita pelo navegador.';}
   else{helpOpen=true;}
  }catch{helpOpen=true;}
  draw();
 }
 function confirmReload(){return Boolean(win.confirm?.('Salve os rascunhos e conclua os formulários abertos. A atualização voltará ao login; os dados fictícios já salvos ficam neste navegador. Continuar?'));}
 function applyUpdate(){
  if(!waitingWorker||requestedUpdate||!confirmReload())return false;
  const worker=waitingWorker;
  requestedUpdate=true;applyingWorker=worker;waitingWorker=null;notice='Aplicando atualização…';draw();
  try{
   worker.postMessage({type:'ESSENZA_ACTIVATE_UPDATE'});
   if(requestedUpdate)updateTimer=win.setTimeout?.(()=>{
    requestedUpdate=false;applyingWorker=null;waitingWorker=registration?.waiting||null;
    notice='A atualização está demorando. Continue usando o aplicativo e recarregue quando estiver pronto.';draw();
   },20000);
   return true;
  }
  catch{requestedUpdate=false;applyingWorker=null;waitingWorker=worker;notice='Não foi possível aplicar a atualização. Tente novamente.';draw();return false;}
 }
 function reload(){if(!confirmReload())return false;win.location?.reload?.();return true;}
 return {start,mount,state,install,applyUpdate,reload};
}
