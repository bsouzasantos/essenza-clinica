import {canAccessAdminTab,canAccessModule} from './access-demo.js';
import {professionalAccessPanel} from './access-view.js';
// Essenza V13 — interface de administração. Todos os cadastros são fictícios.
import {STAFF_ROLES,scheduleFor} from './admin-demo.js';
const weekdays=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const small=x=>String(x??'');
const countActive=items=>items.filter(x=>x.active).length;
export function adminPanelMarkup(db,ui,{esc,icon,btn,badge}){
 const tab=ui.adminTab||'team',pros=db.professionals,rooms=db.rooms,staff=db.staffMembers;
 const proId=ui.adminSelectedPro||pros[0]?.id;
 const pro=pros.find(p=>p.id===proId)||pros[0];
 const head='<div class="adm-hero"><div><span class="eyebrow">PAINEL ADMINISTRATIVO · SIMULAÇÃO</span><h1>Configurações da clínica</h1>'+
 '<p>Equipe, horários e espaços organizados em um só lugar — com reflexos diretos na agenda.</p></div>'+
 btn(icon('calendar',16)+' Abrir agenda','admin-open-agenda','btn btn-outline')+'</div>';
 const summary='<div class="adm-stats">'+[
 [icon('users',20),countActive(pros),'Profissionais ativos'],
 [icon('clock',20),pros.reduce((sum,p)=>sum+p.weeklySchedule.filter(x=>x.active).length,0),'Jornadas na semana'],
 [icon('home',20),countActive(rooms),'Salas disponíveis'],
 [icon('shield',20),countActive(staff),'Equipe cadastrada']
 ].map(x=>'<div><span>'+x[0]+'</span><strong>'+x[1]+'</strong><small>'+x[2]+'</small></div>').join('')+'</div>';
 const tabs=[['team','Profissionais'],['schedule','Horários'],['rooms','Salas'],['access','Funções e equipe'],['settings','Clínica']];
 const controls='<nav class="adm-tabs" aria-label="Áreas administrativas">'+tabs.filter(([id])=>canAccessAdminTab(ui.access,id)).map(([id,name])=>
 '<button data-action="admin-tab" data-tab="'+id+'" class="'+(id===tab?'active':'')+'">'+name+'</button>').join('')+'</nav>';
 const proc=(p)=>((p.procedureIds||[]).map(id=>db.procedures.find(x=>x.id===id)?.name).filter(Boolean));
 const proCards=pros.map(p=>{
  const count=db.appointments.filter(a=>a.professionalId===p.id&&!['cancelled','no_show'].includes(a.status)).length;
  return '<article class="adm-person"><div class="adm-avatar">'+esc(p.name.split(' ').slice(-2).map(x=>x[0]||'').join('').slice(0,2).toUpperCase())+'</div>'+
 '<div class="adm-person-body"><div class="adm-person-top"><h3>'+esc(p.name)+'</h3>'+badge(p.active?'Ativo':'Inativo',p.active?'green':'neutral')+'</div>'+
 '<span class="adm-subline">'+esc(p.specialty)+'</span><p>'+proc(p).slice(0,3).map(esc).join(' · ')+(proc(p).length>3?' · +'+(proc(p).length-3):'')+'</p>'+
 '<div class="adm-footline">'+icon('calendar',13)+' '+count+' agendamento(s) no histórico</div></div>'+
 '<div class="adm-person-actions">'+btn('Editar','admin-edit-professional','btn btn-outline','data-id="'+esc(p.id)+'"')+
 btn('Escala','admin-edit-schedule','btn btn-quiet','data-id="'+esc(p.id)+'"')+'</div></article>';
 }).join('');
 const team='<section class="panel adm-section"><div class="adm-section-title"><div><span class="adm-overline">EQUIPE DE ATENDIMENTO</span><h2>Profissionais da clínica</h2>'+
 '<p>Especialidades, procedimentos habilitados e disponibilidade individual.</p></div>'+
 btn(icon('plus',16)+' Novo profissional','admin-new-professional','btn btn-primary')+'</div>'+
 '<div class="adm-persons">'+proCards+'</div></section>';
 const selects='<select id="admin-schedule-select" aria-label="Selecionar profissional">'+pros.map(p=>
 '<option value="'+esc(p.id)+'" '+(p.id===pro?.id?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select>';
 const rows=pro?.weeklySchedule?.map(row=>{
 const text=row.active?(row.start+' – '+row.end+(row.breakStart?' · Pausa '+row.breakStart+'–'+row.breakEnd:'')):'Sem atendimento';
 return '<div class="adm-schedule-row"><span>'+weekdays[row.day]+'</span>'+
 '<div><strong>'+esc(text)+'</strong><small>'+(row.active?'Expediente configurado':'Dia sem atendimento')+'</small></div>'+
 '<span class="adm-dot '+(row.active?'on':'')+'"></span></div>';
 }).join('')||'';
 const schedule='<section class="panel adm-section"><div class="adm-section-title"><div><span class="adm-overline">AGENDA INDIVIDUAL</span><h2>Horários de trabalho</h2>'+
 '<p>Horários personalizados substituem a antiga regra fixa da agenda.</p></div></div>'+
 '<div class="adm-schedule-toolbar"><label>Profissional'+selects+'</label>'+
 btn(icon('pencil',16)+' Editar jornada','admin-edit-schedule','btn btn-primary','data-id="'+esc(pro?.id||'')+'"')+'</div>'+
 '<div class="adm-schedule-grid">'+rows+'</div><div class="adm-note">'+icon('info',17)+
 '<p>Alterações de horário que conflitariam com atendimentos já marcados são recusadas, preservando os agendamentos existentes.</p></div></section>';
 const roomCards=rooms.map(r=>{
 const future=db.appointments.filter(a=>a.roomId===r.id&&!['cancelled','no_show'].includes(a.status)).length;
 return '<article class="adm-room"><div class="adm-room-icon">'+icon('home',22)+'</div><div>'+
 '<div class="adm-room-title"><strong>'+esc(r.name)+'</strong>'+badge(r.active?'Disponível':'Inativa',r.active?'green':'neutral')+'</div>'+
 '<span>'+esc(r.kind)+' · '+future+' reserva(s)</span><p>'+esc(r.notes||'Espaço de demonstração.')+'</p></div>'+
 btn('Editar','admin-edit-room','btn btn-outline','data-id="'+esc(r.id)+'"')+'</article>';
 }).join('');
 const roomsPage='<section class="panel adm-section"><div class="adm-section-title"><div><span class="adm-overline">ESPAÇOS DE ATENDIMENTO</span><h2>Salas e recursos</h2>'+
 '<p>Evite o uso simultâneo de uma mesma sala por dois profissionais.</p></div>'+
 btn(icon('plus',16)+' Nova sala','admin-new-room','btn btn-primary')+'</div>'+
 '<div class="adm-room-list">'+roomCards+'</div></section>';
 const staffRows=staff.map(s=>{
 const role=STAFF_ROLES.find(x=>x.id===s.role);
 return '<div class="adm-staff-row"><div class="adm-small-avatar">'+icon(s.role==='admin'?'shield':s.role==='reception'?'users':s.role==='stock'?'package':'heart',18)+'</div><div>'+
 '<strong>'+esc(s.name)+'</strong><small>'+esc(role?.name||'Função')+(s.professionalId?' · '+esc(pros.find(p=>p.id===s.professionalId)?.name||''):'')+'</small></div>'+
 badge(s.active?'Cadastro fictício':'Inativo',s.active?'green':'neutral')+'</div>';
 }).join('');
 const roleCards=STAFF_ROLES.map(r=>'<article class="adm-role"><div class="adm-role-icon">'+icon('shield',20)+'</div><div><strong>'+esc(r.name)+'</strong><small>'+esc(r.description)+'</small></div></article>').join('');
 const access=professionalAccessPanel(db,{esc,icon,btn})+'<div class="adm-access-grid"><section class="panel adm-section"><div class="adm-section-title"><div><span class="adm-overline">CADASTROS DA EQUIPE</span>'+
 '<h2>Usuários planejados</h2><p>Vínculos e funções para preparar o futuro acesso.</p></div>'+
 btn(icon('plus',16)+' Incluir pessoa','admin-new-staff','btn btn-primary')+'</div>'+
 '<div class="adm-staff-list">'+staffRows+'</div></section>'+
 '<section class="panel adm-section"><div class="adm-section-title"><div><span class="adm-overline">PERFIS DE USO</span><h2>Funções disponíveis</h2>'+
 '<p>As permissões reais serão aplicadas no backend ao final do projeto.</p></div></div><div class="adm-role-list">'+roleCards+'</div></section></div>'+
 '<div class="adm-warning">'+icon('shield',18)+' <span>Funções e acessos simulados neste navegador. A autenticação e as permissões reais serão implantadas na V20.</span></div>';
 const settings=db.clinicSettings;
 const configRows=[
 ['Clínica',settings.clinicName],['Retorno sugerido',settings.returnDays+' dias'],
 ['Intervalo da agenda',settings.slotMinutes+' min'],['Reserva de sala',settings.requireRoom?'Obrigatória':'Opcional'],
 ['Assinatura em todas as páginas','Sempre obrigatória']
 ];
 const general='<section class="panel adm-section"><div class="adm-section-title"><div><span class="adm-overline">PREFERÊNCIAS DA CLÍNICA</span><h2>Configurações gerais</h2>'+
 '<p>Defina parâmetros para o protótipo, sem alterar a base de dados.</p></div>'+
 btn(icon('pencil',16)+' Editar configurações','admin-edit-settings','btn btn-primary')+'</div>'+
 '<div class="adm-settings-list">'+configRows.map(([label,value])=>'<div><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>').join('')+'</div>'+
 '<div class="adm-note">'+icon('file',17)+'<p>Os termos físicos continuam com espaço obrigatório para assinatura da paciente e profissional em todas as páginas.</p></div></section>';
 const content=tab==='schedule'?schedule:tab==='rooms'?roomsPage:tab==='access'?access:tab==='settings'?general:team;
 return '<div class="adm-root">'+head+(canAccessModule(ui.access,'team')?summary:'')+controls+content+
 '<div class="adm-endnote">'+icon('shield',17)+' Administração demonstrativa: não inserir informações reais de funcionários nem pacientes; todas as configurações estão neste navegador.</div></div>';
}
const opts=(arr,value='')=>arr.map(([id,name])=>'<option value="'+id+'" '+(id===value?'selected':'')+'>'+name+'</option>').join('');
export function adminModalMarkup(db,ui,{esc,icon}){
 const mode=ui.modal,editId=ui.adminEditId;
 const p=db.professionals.find(x=>x.id===editId);
 const room=db.rooms.find(x=>x.id===editId);
 const head='<p class="adm-modal-hint">Configuração fictícia, disponível apenas neste navegador, sem conexão com servidor.</p>';
 const buttons='<div class="modal-actions"><button type="button" data-action="close-modal" class="btn btn-outline">Cancelar</button>'+
 '<button type="submit" class="btn btn-primary">'+icon('check',16)+' Salvar alterações</button></div>';
 if(mode==='admin-professional'){
  const item=p||{name:'',specialty:'',procedureIds:[],active:true};
  const checks=db.procedures.filter(x=>x.active).map(x=>'<label><input type="checkbox" name="procedureIds" value="'+esc(x.id)+'" '+(item.procedureIds.includes(x.id)?'checked':'')+'/>'+esc(x.name)+'</label>').join('');
  return '<form id="admin-professional-form" class="modal-form">'+head+
  '<label class="form-field"><span>Nome profissional *</span><input name="name" required minlength="3" maxlength="100" value="'+esc(item.name)+'"/></label>'+
  '<label class="form-field"><span>Especialidade *</span><input name="specialty" required minlength="3" maxlength="100" value="'+esc(item.specialty)+'"/></label>'+
  (p?'<label class="form-field"><span>Situação</span><select name="active">'+opts([['yes','Ativa'],['no','Inativa']],p.active?'yes':'no')+'</select></label>':'')+
  '<div class="adm-modal-proc"><strong>Procedimentos habilitados</strong><div>'+checks+'</div></div>'+
  buttons+'</form>';
 }
 if(mode==='admin-schedule'){
  if(!p)return '<p>Selecione uma profissional.</p>';
  const rows=p.weeklySchedule.map(x=>'<div class="adm-edit-day"><label class="adm-dayname"><input type="checkbox" name="day_'+x.day+'_active" '+(x.active?'checked':'')+'/>'+weekdays[x.day]+'</label>'+
  '<div class="adm-times"><label>De<input type="time" name="day_'+x.day+'_start" step="900" value="'+esc(x.start)+'"/></label>'+
  '<label>Até<input type="time" name="day_'+x.day+'_end" step="900" value="'+esc(x.end)+'"/></label>'+
  '<label>Pausa<input type="time" name="day_'+x.day+'_breakStart" step="900" value="'+esc(x.breakStart)+'"/></label>'+
  '<label>Retorno<input type="time" name="day_'+x.day+'_breakEnd" step="900" value="'+esc(x.breakEnd)+'"/></label></div></div>').join('');
  return '<form id="admin-schedule-form" class="modal-form"><p class="adm-modal-hint">Editando escala de <b>'+esc(p.name)+
  '</b>. Marque os dias de atendimento e informe os horários. A agenda verificará conflitos antes de salvar.</p>'+
  '<div class="adm-edit-days">'+rows+'</div>'+buttons+'</form>';
 }
 if(mode==='admin-room'){
  const r=room||{name:'',kind:'Multiuso',notes:'',active:true};
  return '<form id="admin-room-form" class="modal-form">'+head+
   '<label class="form-field"><span>Nome da sala *</span><input name="name" required minlength="3" maxlength="80" value="'+esc(r.name)+'"/></label>'+
   '<label class="form-field"><span>Tipo de espaço</span><input name="kind" maxlength="50" value="'+esc(r.kind)+'"/></label>'+
   '<label class="form-field"><span>Observações</span><textarea name="notes" maxlength="200" rows="3">'+esc(r.notes)+'</textarea></label>'+
   (room?'<label class="form-field"><span>Situação</span><select name="active">'+opts([['yes','Ativa'],['no','Inativa']],r.active?'yes':'no')+'</select></label>':'')+
   buttons+'</form>';
 }
 if(mode==='admin-staff'){
  const roles=STAFF_ROLES.map(x=>[x.id,x.name]);
  const pros=db.professionals.filter(x=>x.active).map(x=>[x.id,x.name]);
  return '<form id="admin-staff-form" class="modal-form">'+head+
   '<label class="form-field"><span>Nome da pessoa *</span><input name="name" required minlength="3" maxlength="100" placeholder="Pessoa fictícia"/></label>'+
   '<label class="form-field"><span>Função</span><select name="role" id="admin-staff-role">'+opts(roles,'reception')+'</select></label>'+
   '<label class="form-field"><span>Profissional vinculada (para função Profissional)</span><select name="professionalId">'+
   '<option value="">Nenhuma</option>'+opts(pros)+'</select></label>'+
   '<div class="adm-modal-hint">Este cadastro NÃO cria login, senha, conta de usuário ou privilégios.</div>'+buttons+'</form>';
 }
 if(mode==='admin-settings'){
  const c=db.clinicSettings;
  return '<form id="admin-settings-form" class="modal-form">'+head+
   '<label class="form-field"><span>Nome da clínica</span><input name="clinicName" required minlength="3" maxlength="120" value="'+esc(c.clinicName)+'"/></label>'+
   '<label class="form-field"><span>Intervalo de retorno sugerido (dias)</span><input type="number" name="returnDays" min="0" max="365" value="'+c.returnDays+'"/></label>'+
   '<label class="form-field"><span>Intervalo entre horários</span><select name="slotMinutes"><option value="15">15 minutos</option></select></label>'+
   '<label class="form-field"><span>Obrigatoriedade de sala</span><select name="requireRoom">'+opts([['no','Sala opcional'],['yes','Sala obrigatória']],c.requireRoom?'yes':'no')+'</select></label>'+
   '<p class="adm-modal-hint">Assinaturas físicas por página permanecem obrigatórias e não podem ser desativadas.</p>'+buttons+'</form>';
 }
 return '';
}
