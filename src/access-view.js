import {ACCESS_ROLES,ACCESS_MODULES,ACCESS_LEVELS,demoCredentials,DEMO_LOGIN_PASSWORD} from './access-demo.js';
export function loginMarkup(db,ui,{esc,icon}){
 const profile=ui.loginProfile==='patient'?'patient':'professional',patientMode=profile==='patient';
 const credentials=demoCredentials(db).filter(c=>c.profile===profile);
 const demoOptions=credentials.map((c,i)=>'<option value="'+i+'">'+esc(c.label)+'</option>').join('');
 return '<main class="access-screen"><section class="access-card" aria-labelledby="access-title">'+
 '<div class="access-brand"><div class="brand-mark"><span>e</span><i></i></div><span class="brand-name">essenza<span class="brand-dot">.</span></span></div>'+
 '<h1 id="access-title">Acesse sua conta</h1><p class="access-intro">Seu espaço de gestão e cuidado.</p>'+
 '<div class="access-tabs" role="group" aria-label="Tipo de acesso">'+
 [['professional','Profissional'],['patient','Paciente']].map(([key,label])=>'<button type="button" data-action="login-profile" data-profile="'+key+'" aria-pressed="'+(profile===key)+'" class="'+(profile===key?'selected':'')+'">'+label+'</button>').join('')+'</div>'+
 '<form id="login-form" class="access-form"><label class="form-field"><span>'+(patientMode?'CPF':'CPF ou CNPJ')+'</span><input name="identifier" inputmode="numeric" autocomplete="username" maxlength="18" required placeholder="'+(patientMode?'000.000.000-00':'CPF ou CNPJ')+'" value="'+esc(ui.loginIdentifier||'')+'"/></label>'+
 (patientMode?'<label class="form-field"><span>Data de nascimento</span><input type="date" name="birthDate" required value="'+esc(ui.loginBirthDate||'')+'"/></label>':
 '<label class="form-field"><span>Senha</span><input name="password" type="password" autocomplete="current-password" required placeholder="Informe a senha" value="'+esc(ui.loginPassword||'')+'"/></label>')+
 '<p class="access-error" role="alert" '+(ui.loginError?'':'hidden')+'>'+esc(ui.loginError||'')+'</p><button type="submit" class="btn btn-primary access-submit">Entrar '+icon('arrow',17)+'</button></form>'+
 (patientMode?'<p class="access-help">Seu cadastro é realizado pela clínica.</p>':'')+
 '<details class="access-demo" '+(ui.loginDemoOpen?'open':'')+'><summary>'+icon('info',16)+' Experimentar com dados fictícios</summary><p>Escolha um exemplo para preencher os campos do login.</p>'+
 '<label class="form-field"><span>Conta de demonstração</span><select id="demo-login-select"><option value="">Selecionar exemplo</option>'+demoOptions+'</select></label>'+
 (patientMode?'':'<p>Senha de todos os exemplos: <strong>'+DEMO_LOGIN_PASSWORD+'</strong></p>')+'</details>'+
 '<div class="pwa-slot" data-pwa-slot hidden aria-live="polite"></div><p class="access-safety">'+icon('shield',15)+' Protótipo local. Não utilize dados ou senhas reais.</p></section></main>';
}
export function professionalAccessPanel(db,{esc,icon,btn}){
 const rows=db.professionals.map(p=>{
  const a=db.demoAccess.professionals.find(x=>x.professionalId===p.id);
  const status=a&&a.enabled&&p.active?'Ativo':'Sem acesso ativo';
  return '<div class="access-account-row"><div><strong>'+esc(p.name)+'</strong><small>'+esc(a?ACCESS_ROLES[a.role]+' · '+status:status)+'</small></div>'+
   btn(icon('pencil',15)+' Configurar acesso','access-edit-professional','btn btn-outline','data-id="'+esc(p.id)+'"')+'</div>';
 }).join('');
 return '<section class="panel adm-section access-accounts"><div class="adm-section-title"><div><h2>Acessos profissionais</h2><p>Defina o perfil e os módulos administrativos liberados para cada profissional.</p></div></div>'+
 '<div class="access-account-list">'+rows+'</div><p class="access-safety">A senha da demonstração é '+DEMO_LOGIN_PASSWORD+'. As permissões reais e senhas individuais serão configuradas na V20.</p></section>';
}
export function professionalAccessForm(db,id,{esc,icon}){
 const p=db.professionals.find(x=>x.id===id);
 if(!p)return '';
 const a=db.demoAccess.professionals.find(x=>x.professionalId===id)||{cpf:'',role:'professional',enabled:true,permissions:{}};
 const selection=(a.role==='professional_admin');
 return '<form id="professional-access-form" class="modal-form"><p class="modal-copy">'+esc(p.name)+' · somente dados fictícios.</p>'+
 '<label class="form-field"><span>CPF fictício</span><input name="cpf" inputmode="numeric" required maxlength="14" value="'+esc(a.cpf)+'"/></label>'+
 '<label class="form-field"><span>Perfil</span><select name="role" id="access-role-select"><option value="professional" '+(!selection?'selected':'')+'>Profissional</option><option value="professional_admin" '+(selection?'selected':'')+'>Profissional administrador</option></select></label>'+
 '<label class="form-field"><span>Acesso ativo</span><select name="enabled"><option value="yes" '+(a.enabled?'selected':'')+'>Sim</option><option value="no" '+(!a.enabled?'selected':'')+'>Não</option></select></label>'+
 '<fieldset class="access-permissions" id="access-permissions" '+(!selection?'hidden disabled':'')+'><legend>Permissões administrativas</legend>'+ACCESS_MODULES.map(([key,label])=>
 '<label class="form-field"><span>'+label+'</span><select name="permission:'+key+'">'+ACCESS_LEVELS.map(([level,name])=>'<option value="'+level+'" '+((a.permissions?.[key]||'none')===level?'selected':'')+'>'+name+'</option>').join('')+'</select></label>').join('')+
 '<p class="modal-copy">Controle do módulo não permite gerenciar contas ou conceder permissões. Acesso clínico permanece disponível.</p></fieldset>'+
 '<div class="modal-actions"><button type="button" data-action="close-modal" class="btn btn-outline">Cancelar</button><button type="submit" class="btn btn-primary">'+icon('check',16)+' Salvar acesso</button></div></form>';
}
export function patientAccessInputs(p={},esc){
 return '<label class="form-field"><span>CPF fictício <em>*</em></span><input required name="cpf" inputmode="numeric" maxlength="14" placeholder="000.000.000-00" value="'+esc(p.cpf||'')+'"/></label>'+
 '<label class="form-field"><span>Data de nascimento <em>*</em></span><input required type="date" name="birthDate" value="'+esc(p.birthDate||'')+'"/></label>';
}
export function patientAccessForm(p,{esc,icon}){
 return '<form id="patient-access-form" class="modal-form"><p class="modal-copy">Defina os dados fictícios utilizados pela paciente no login. Não insira CPF real.</p>'+patientAccessInputs(p,esc)+
 '<div class="modal-actions"><button type="button" data-action="close-modal" class="btn btn-outline">Cancelar</button><button type="submit" class="btn btn-primary">'+icon('check',16)+' Salvar acesso</button></div></form>';
}
