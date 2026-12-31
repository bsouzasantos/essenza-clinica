import {STAGES,SERVICES,createSession,missingRequirements,canComplete,completedStages,stageRequirements,canNavigateTo,migrateSession,seedDemo,formatDate,prettyDate,todayISO,dateOffset,initials,statusLabel,appointmentConflicts,matchesSearch} from './domain.js';
import {ensureDemoCare,createDemoProcedure,createDemoPlan,progressForPlan,timelineForPatient} from './demo-care.js';
import {ensureDemoAnamnesis,getAnamnesisRecord,getAnamnesisStatus,makeAnamnesisQuestion,saveAnamnesis,reviewAnamnesis,sendAnamnesisRequest,cancelAnamnesisRequest,savePortalAnamnesisDraft,submitPortalAnamnesis,resolveAnamnesisReceipt,anamnesisWorkflowStatus} from './anamnesis-demo.js';
import {anamnesisMarkup,encounterAnamnesisNotice,anamnesisQuestionModal,anamnesisDocumentModal} from './anamnesis-view.js';
import {ensureDemoPhotos,photoPairsForPatient,createDemoPhotoPair} from './demo-photos.js';
import {photoGalleryMarkup,photoPairModal} from './photo-view.js';
import {ensureDemoDocuments,generateDemoDocument,generateAnamnesisDocument,documentAttachmentLimit,addDemoAttachments,archiveDemoDocument,pendingMandatoryDocuments} from './demo-documents.js';
import {documentPageMarkup,documentGenerateModal,documentProcedureOptions,templateModal,printableDocumentMarkup} from './documents-view.js';
import {saveDocumentFiles,getDocumentFile,createSampleScans} from './document-files.js';
import {ensureAgendaPro,createAppointment,changeAppointmentStatus,addAgendaBlock,availableSlots,datePlus,suggestedReturns} from './agenda-pro.js';
import {agendaProMarkup,agendaAppointmentForm,agendaBlockForm,agendaServices,agendaDuration,agendaTimeOptions,agendaSlotCandidates} from './agenda-view.js';
import {ensureDemoStock,addDemoProduct,receiveStock,recordConsumption,recordRetailSale,transferStock,stockCounts,brl,centsOf} from './stock-demo.js';
import {stockPanelMarkup,stockFormMarkup,patientSalesMarkup} from './stock-view.js';
import {ensureDemoPortal,portalProjection,publishPortalGuidance,shareDemoPlan,unshareDemoPlan,
 submitPortalProductRequest,submitPortalAppointmentRequest,changePortalRequestStatus} from './portal-demo.js';
import {portalPatientMarkup,portalTeamMarkup,portalRequestModal} from './portal-view.js';
import {seedOperationsScenario,completeAppointmentRequest,completeProductRequest} from './operations-demo.js';
import {operationsDashboardNudge,operationsMarkup,operationsAppointmentModal,operationsProductModal} from './operations-view.js';
import {ensureDemoAdministration,addProfessional,updateProfessional,updateProfessionalSchedule,
 addRoom,updateRoom,addStaffMember,updateClinicSettings} from './admin-demo.js';
import {adminPanelMarkup,adminModalMarkup} from './admin-view.js';
import {ensureDemoFinance,setProcedurePrice,addProcedureCharge,removeProcedureCharge,recordPayment,
 addFinanceExpense,payFinanceExpense,sessionBilling,missingProcedureCharges,financeSummary,
 createInstallmentPlan,replaceInstallmentPlan,recordExpensePayment,createSupplierStockPurchase,planForDebt} from './finance-demo.js';
import {financePageMarkup,financeEncounterMarkup,financeChargeModal,financePriceModal,
 financePaymentModal,financeExpenseModal} from './finance-view.js';
import {financeAgreementModal,financeExpensePaymentModal} from './finance-installments-view.js';
import {ensureDemoCommunications,communicationsOutbox,previewCommunication,
 updateCommunicationTemplate,markCommunication,communicationStats} from './communications-demo.js';
import {communicationsPageMarkup,communicationsTemplateModal} from './communications-view.js';
import {ensureClinicalReview,clinicalReviewReport,confirmClinicalReview,assertClinicalFinalization} from './clinical-review.js';
import {clinicalReviewMarkup,clinicalPatientMarkup,printableClinicalSummary} from './clinical-review-view.js';
import {sessionPendingStatus,sessionComplements,complementsOverview} from './attendance-complements.js';
import {sessionComplementsMarkup,patientComplementsMarkup} from './attendance-complements-view.js';
import {beginIntegratedAttendance,finishIntegratedAttendance,patientAttendanceAppointment,setIntegratedCheckin,ensureIntegratedAttendance} from './workflow-integration.js';
import {integrationAuditMarkup} from './workflow-integration-view.js';
import {buildManagementReport,reportMonthRange,managementReportCsv} from './reports-demo.js';
import {managementReportsPage,printableManagementReport} from './reports-view.js';

const STORAGE_KEY='essenza-demo-prototipo-v1';
const app=document.querySelector('#app');
const svgPaths={
 package:'<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8M12 13v9"/>',
 wallet:'<rect x="2" y="5" width="20" height="15" rx="3"/><path d="M2 9h20M16 15h3"/>',
 layers:'<path d="m12 2 10 5-10 5L2 7l10-5ZM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 minus:'<path d="M5 12h14"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
 users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
 clipboard:'<rect x="4" y="4" width="16" height="18" rx="2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M8 12h8M8 16h6"/>',
 arrow:'<path d="M5 12h14m-7-7 7 7-7 7"/>', back:'<path d="M19 12H5m7-7-7 7 7 7"/>', chevron:'<path d="m9 18 6-6-6-6"/>', plus:'<path d="M12 5v14M5 12h14"/>', search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
 check:'<path d="m5 12 4 4L19 6"/>', circleCheck:'<circle cx="12" cy="12" r="9"/><path d="m7.5 12 3 3 6-6"/>', clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 sliders:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor"/><circle cx="15" cy="17" r="2" fill="currentColor"/>', bag:'<path d="M5 8h14l1 13H4L5 8ZM9 9V6a3 3 0 0 1 6 0v3"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
 file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
 spark:'<path d="m12 3 1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9L12 3ZM19 18l.6 1.4L21 20l-1.4.6L19 22l-.6-1.4L17 20l1.4-.6L19 18Z"/>',
 logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
 dots:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
 pencil:'<path d="m15 5 4 4M3 21l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L3 21Z"/>',
 shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.01"/>',
 close:'<path d="M18 6 6 18M6 6l12 12"/>',
 phone:'<path d="M22 16.9v3a2 2 0 0 1-2.1 2A18.9 18.9 0 0 1 2 4.1 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 3a2 2 0 0 1-.6 1.9L7 10a16 16 0 0 0 7 7l1.4-2a2 2 0 0 1 1.9-.6l3 .5a2 2 0 0 1 1.7 2Z"/>',
 activity:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
 repeat:'<path d="m17 1 4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4m14-2v2a4 4 0 0 1-4 4H3"/>',
 save:'<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
 warning:'<path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0ZM12 9v4m0 4v.01"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
 home:'<path d="m3 10 9-7 9 7v11H3V10Z"/><path d="M9 21v-8h6v8"/>',
 refresh:'<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9A7 7 0 0 1 18 7l2 5M4 12l2 5a7 7 0 0 0 12.5-2"/>',
 list:'<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>'
};
function icon(name,size=18){return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svgPaths[name]||svgPaths.grid}</svg>`;}
function esc(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function load(){try{const d=JSON.parse(localStorage.getItem(STORAGE_KEY));if(d&&d.version===1&&Array.isArray(d.patients)&&Array.isArray(d.sessions)){d.sessions=d.sessions.map(migrateSession);return d;}}catch{}return seedDemo();}
let db=ensureClinicalReview(ensureDemoCommunications(ensureDemoFinance(ensureDemoAdministration(ensureDemoPortal(ensureDemoStock(ensureAgendaPro(ensureDemoDocuments(ensureDemoPhotos(ensureDemoAnamnesis(ensureDemoCare(load())))))))))));
db=ensureIntegratedAttendance(db);
let ui={page:'dashboard',modal:null,currentSessionId:null,patientId:null,patientTab:'overview',photoPatientId:null,photoSelectedId:null,photoMode:'compare',photoReveal:50,patientReturnSession:null,docPatientId:null,docSelectedId:null,docTemplateId:null,search:'',chooseQuery:'',agendaQuery:'',agendaStatus:'all',attendanceQuery:'',attendanceStatus:'all',catalogQuery:'',catalogCategory:'all',stockFilter:'all',financeQuery:'',financeStatus:'all',financeScope:'month',financePlanFocus:null,financePlanBack:null,agendaDate:db.selectedDate||todayISO(),agendaView:'week',agendaProf:'all',agendaPrefill:null,stockChannel:'internal',stockQuery:'',stockFocusId:null,stockCart:[],stockSalePatientId:null,stockSelectedProduct:null,stockSessionId:null,stockReturnSession:null,portalPatientId:'P-1001',portalMode:'team',portalAnamReturn:null,portalTab:'home',portalProductId:null,opsFilter:'all',opsPriority:'all',opsDeadline:'all',opsQuery:'',opsRequestId:null,adminTab:'team',adminSelectedPro:'PRO-01',adminEditId:null,reportTab:'clinical',reportFrom:reportMonthRange().from,reportTo:reportMonthRange().to,reportProfessional:'all',financeMonth:todayISO().slice(0,7),financeTab:'overview',finRefKind:null,finRefId:null,finPriceId:null,finPlanId:null,stockPurchaseMode:false,commTab:'queue',commFilter:'pending',commFocusId:null,commTemplateId:null,mobileMenu:false,notice:'',focusTarget:null};
let noticeTimer=null;
function persist(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(db));}catch(e){showNotice('Não foi possível salvar os dados deste navegador.','danger');}}
function showNotice(msg,type='success'){const feedback=document.querySelector('#form-feedback');if(type==='danger'&&ui.modal&&feedback){feedback.textContent=msg;feedback.hidden=false;feedback.scrollIntoView?.({block:'nearest'});return;}ui.notice=msg;clearTimeout(noticeTimer);const el=document.querySelector('#toast');if(el){el.className='toast '+type;el.innerHTML=`${icon(type==='danger'?'warning':'circleCheck',17)} ${esc(msg)}`;el.hidden=false;}noticeTimer=setTimeout(()=>{const t=document.querySelector('#toast');if(t)t.hidden=true;ui.notice='';},3500);}
function closeCurrentModal(){ui.modal=null;ui.stockPurchaseMode=false;render();}
function patient(id){return db.patients.find(p=>p.id===id);}
function appointment(id){return db.appointments.find(a=>a.id===id);}
function session(id){return db.sessions.find(s=>s.id===id);}
function activeSessionForPatient(pid){return db.sessions.find(s=>s.patientId===pid&&['in_progress','paused'].includes(s.status));}
function sessionForAppointment(a){return db.sessions.find(s=>s.appointmentId===a.id);}
function avatar(p,size=''){return `<div class="avatar ${esc(p?.color||'mint')} ${size}" aria-hidden="true">${esc(initials(p?.name||'?'))}</div>`;}
function badge(text,type='neutral'){return `<span class="badge ${type}">${esc(text)}</span>`;}
function btn(label,action,cls='btn btn-primary',extra=''){return `<button type="button" class="${cls}" data-action="${esc(action)}" ${extra}>${label}</button>`;}
function serviceOptions(selected=''){const names=db?.procedures?.filter(p=>p.active).map(p=>p.name)||SERVICES;return [...new Set([...names,selected].filter(Boolean))].map(x=>`<option value="${esc(x)}" ${x===selected?'selected':''}>${esc(x)}</option>`).join('');}
function money(n){return new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n);}
const navItems=[['dashboard','home','Visão geral','Início'],['agenda','calendar','Agenda'],['patients','users','Pacientes'],['attendance','clipboard','Atendimentos','Atender']];
const navGroups=[
 ['Rotina',navItems],
 ['Clínica',[['catalog','layers','Procedimentos'],['gallery','image','Fotos e evolução'],['documents','file','Documentos']]],
 ['Gestão',[['products','package','Produtos e estoque'],['finance','wallet','Financeiro'],['reports','file','Relatórios'],['operations','activity','Central de operações'],['communications','bell','Comunicação'],['admin','sliders','Administração']]],
 ['Relacionamento',[['portal','heart','Portal da paciente']]]
];
function activeNavPage(){return ui.page==='patient-detail'?'patients':ui.page==='encounter'?'attendance':ui.page;}
function navItem([page,ico,label]){
 const active=activeNavPage()===page;
 return `<button type="button" class="nav-link ${active?'active':''}" data-action="navigate" data-page="${page}" ${active?'aria-current="page"':''}>${icon(ico,19)}<span>${label}</span></button>`;
}
function sidebar(){return `<aside id="main-navigation" class="sidebar ${ui.mobileMenu?'open':''}" aria-label="Menu principal">
  <div class="brand"><div class="brand-mark"><span>e</span><i></i></div><div><div class="brand-name">essenza<span class="brand-dot">.</span></div><div class="brand-caption">GESTÃO CLÍNICA</div></div><button type="button" class="nav-close" data-action="toggle-menu" aria-label="Fechar menu">${icon('close',20)}</button></div>
  <nav class="nav-groups" aria-label="Módulos da clínica">${navGroups.map(([label,items])=>`<section class="nav-group" aria-label="${label}"><div class="side-overline">${label}</div><div class="side-nav">${items.map(navItem).join('')}</div></section>`).join('')}</nav>
  <div class="sidebar-bottom"><div class="account">${avatar({name:'Equipe da clínica',color:'mint'},'small')}<div><strong>Equipe da clínica</strong><span>Ambiente demonstrativo</span></div></div><button data-action="reset-demo" class="reset-demo">${icon('refresh',15)} Restaurar demonstração</button></div>
</aside>`;}
function topbar(){const titles={dashboard:'Visão geral',agenda:'Agenda clínica',patients:'Pacientes',attendance:'Atendimentos',catalog:'Procedimentos',gallery:'Fotos e evolução',documents:'Documentos e termos',products:'Produtos e estoque',portal:'Portal da paciente',operations:'Central de operações',finance:'Financeiro',reports:'Relatórios',communications:'Comunicação',admin:'Administração','patient-detail':'Ficha da paciente'};return `<header class="topbar"><div class="topbar-left"><button type="button" class="menu-toggle" data-action="toggle-menu" aria-label="${ui.mobileMenu?'Fechar menu':'Abrir menu'}" aria-controls="main-navigation" aria-expanded="${ui.mobileMenu}">${icon('menu',21)}</button><div class="crumb">Área de trabalho <span class="slash">/</span> <strong>${titles[ui.page]||'Atendimento'}</strong></div></div><div class="topbar-right"><span class="today-label">${icon('calendar',16)} ${esc(formatDate(todayISO(),{day:'2-digit',month:'long',year:'numeric'}))}</span><div class="demo-indicator"><span></span> Dados fictícios</div><button class="top-icon" data-action="help" aria-label="Informações sobre o protótipo">${icon('info',18)}</button></div></header>`;}
function heading(eyebrow,title,subtitle,action=''){return `<div class="heading"><div>${eyebrow?`<div class="eyebrow">${eyebrow}</div>`:''}<h1>${title}</h1>${subtitle?`<p>${subtitle}</p>`:''}</div>${action}</div>`;}
function stats(){let today=todayISO();let a=db.appointments.filter(a=>a.date===today&&a.status!=='cancelled');let complete=db.sessions.filter(s=>s.date===today&&s.status==='completed');let ongoing=db.sessions.filter(s=>['in_progress','paused'].includes(s.status));return [
  {label:'Atendimentos hoje',value:a.length,trend:'Na agenda de hoje',icon:'calendar',cls:'sage'},
  {label:'Em andamento',value:ongoing.length,trend:'Sessões em aberto',icon:'activity',cls:'peach'},
  {label:'Concluídos hoje',value:complete.length,trend:'Finalizados no sistema',icon:'circleCheck',cls:'lilac'},
  {label:'Pacientes cadastrados',value:db.patients.length,trend:'Base demonstrativa',icon:'users',cls:'blue'},
];}
function dashboard(){const upcoming=db.appointments.filter(a=>a.date===todayISO()&&a.status!=='cancelled').sort((a,b)=>a.time.localeCompare(b.time));const inprog=db.sessions.filter(s=>['in_progress','paused'].includes(s.status));return `${heading('','Bom dia, equipe <span class="sun">✳</span>','Agenda e atendimentos de hoje.',btn(`${icon('plus',18)} Novo agendamento`,'new-appointment'))}
  ${operationsDashboardNudge(db,{esc,icon,btn})}
  <div class="stat-grid">${stats().map(s=>`<div class="stat-card"><div class="stat-icon ${s.cls}">${icon(s.icon,21)}</div><div class="stat-label">${s.label}</div><div class="stat-number">${s.value.toString().padStart(2,'0')}</div><div class="stat-caption">${s.trend}</div></div>`).join('')}</div>
  <div class="dashboard-grid"><section class="panel schedule-panel"><div class="panel-head"><div><h2>Agenda de hoje</h2><p>${esc(formatDate(todayISO(),{weekday:'long',day:'2-digit',month:'long'}))} · ${upcoming.length} agendamento(s)</p></div>${btn(`Ver agenda ${icon('arrow',15)}`,'open-agenda','btn btn-quiet')}</div><div class="appointments-list">${upcoming.length?upcoming.map(a=>appointmentRow(a,true)).join(''):empty('calendar','Sua agenda está livre','Adicione um agendamento para começar o dia.')}</div></section>
  <aside class="right-column"><div class="focus-card"><h3>Novo atendimento</h3>${btn(`Escolher paciente ${icon('arrow',16)}`,'choose-patient','btn btn-light')}</div>
  <section class="panel compact-panel"><div class="panel-head"><div><h2>Em andamento</h2><p>Continue de onde parou</p></div></div>${inprog.length?inprog.map(s=>`<button class="ongoing-row" data-action="open-session" data-id="${esc(s.id)}">${avatar(patient(s.patientId),'small')}<span><strong>${esc(patient(s.patientId)?.name||'Paciente')}</strong><small>${s.status==='paused'?'Pausado':'Etapa '+(s.step+1)+': '+STAGES[s.step].label}</small></span>${icon('chevron',18)}</button>`).join(''):'<div class="tiny-empty">Nenhum atendimento em aberto.</div>'}</section></aside></div>
  <div class="subtle-footnote">${icon('shield',15)} Protótipo para avaliar experiência de uso. Não registrar dados reais de pacientes.</div>`;}
function appointmentRow(a,mini=false){const p=patient(a.patientId);const s=sessionForAppointment(a);const ongoing=s&&['in_progress','paused'].includes(s.status);let state=s?.status==='completed'?'Finalizado':ongoing?statusLabel(s.status):statusLabel(a.status);return `<div class="appointment-row"><div class="time-block"><span>${esc(a.time)}</span><small>${a.duration||60} min</small></div><div class="line-dot"></div>${avatar(p,'small')}<div class="appointment-body"><strong>${esc(p?.name||'Paciente')}</strong><span>${esc(a.service)}</span></div><div class="appt-state">${badge(state,s?.status==='completed'?'green':ongoing?'amber':'neutral')}</div>${btn(`${ongoing?'Retomar':s?.status==='completed'?'Consultar':'Atender'} ${icon('chevron',16)}`,'start-appointment','btn btn-outline',`data-id="${esc(a.id)}"`)}</div>`;}
function agenda(){return agendaProMarkup(db,ui,{esc,icon,btn,badge,avatar});}
function empty(ico,title,desc){return `<div class="empty">${icon(ico,27)}<strong>${title}</strong><p>${desc}</p></div>`;}
function patients(){
 const found=db.patients.filter(p=>matchesSearch(ui.search,p.name,p.phone,p.email,p.id));
 return `${heading('','Pacientes','',btn(`${icon('plus',18)} Nova paciente`,'new-patient'))}
 <section class="panel patient-panel"><div class="patient-controls"><div class="search-field">${icon('search',18)}<input id="patient-search" aria-label="Buscar paciente" type="search" placeholder="Nome, telefone ou e-mail" value="${esc(ui.search)}" autocomplete="off"/></div><span class="patient-count">${found.length} paciente(s)</span></div>
 ${found.length?`<div class="patient-list-head" aria-hidden="true"><span>Paciente</span><span>Contato</span><span>Acompanhamento</span><span></span></div><ul class="patient-list" aria-label="Pacientes cadastradas">${found.map(p=>`<li><button type="button" class="patient-list-row" data-action="open-patient" data-id="${esc(p.id)}" >
 <span class="patient-row-name"><span class="avatar ${esc(p.color||'mint')} small" aria-hidden="true">${esc(initials(p.name))}</span><span><strong>${esc(p.name)}</strong><small>${esc(p.id)}</small></span></span>
 <span class="patient-row-contact"><span>${esc(p.phone||'—')}</span><small>${esc(p.email||'—')}</small></span>
 <span class="patient-row-status">${badge(p.tag||'Cadastrada',p.tag==='Primeira consulta'?'amber':'green')}</span>
 <span class="patient-row-open"><span>Abrir ficha</span>${icon('chevron',18)}</span>
 </button></li>`).join('')}</ul>`:empty('search','Nenhum resultado','Tente outro nome ou cadastre a paciente.')}</section>`;
}
const patientTabs=[['overview','Resumo'],['anamnesis','Anamnese'],['plans','Tratamentos'],['photos','Fotos'],['documents','Documentos'],['clinical','Conferência'],['complements','Pendências'],['purchases','Compras'],['timeline','Linha do tempo']];
function patientDetail(){
 const p=patient(ui.patientId);if(!p){ui.page='patients';return patients();}
 const tab=ui.patientTab||'overview';
 const sess=db.sessions.filter(s=>s.patientId===p.id).sort((a,b)=>b.startedAt.localeCompare(a.startedAt));
 const appts=db.appointments.filter(a=>a.patientId===p.id&&a.status!=='cancelled').sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
 const plans=db.treatmentPlans.filter(x=>x.patientId===p.id);
 const tabsHtml='<div class="patient-tabs" role="group" aria-label="Seções da paciente">'+patientTabs.map(([key,label])=>'<button type="button" aria-pressed="'+(tab===key)+'" class="'+(tab===key?'selected':'')+'" data-action="patient-tab" data-tab="'+key+'">'+label+'</button>').join('')+'</div>';
 let body='';
 if(tab==='overview'){
  body='<div class="detail-grid"><section class="panel"><div class="panel-head"><div><h2>Histórico de atendimentos</h2><p>Registros vinculados a esta paciente</p></div></div>'+
   (sess.length?sess.map(s=>'<button class="history-row" data-action="open-session" data-id="'+esc(s.id)+'"><div class="history-icon">'+icon(s.status==='completed'?'circleCheck':'activity',19)+'</div><div><strong>'+esc(s.service)+'</strong><small>'+prettyDate(s.date)+' · '+statusLabel(s.status)+'</small>'+(s.data.followup?'<small>Retorno sugerido: '+prettyDate(s.data.followup)+'</small>':'')+'</div>'+icon('chevron',18)+'</button>').join(''):empty('clipboard','Nenhum atendimento registrado','Inicie o primeiro atendimento para criar a linha do tempo.'))+
   '</section><section class="panel"><div class="panel-head"><div><h2>Planos ativos</h2><p>Organize o acompanhamento</p></div></div>'+
   (plans.length?plans.slice(0,3).map(plan=>{const prog=progressForPlan(plan,db.sessions);return '<button class="plan-quick" data-action="patient-tab" data-tab="plans"><span><strong>'+esc(plan.title)+'</strong><small>'+prog.completed+' de '+plan.totalSessions+' sessões concluídas</small></span>'+icon('chevron',18)+'</button>';}).join(''):empty('clipboard','Nenhum plano de tratamento','Crie um plano na aba Tratamentos.'))+
   '<div class="panel-subdivider"></div><div class="panel-head panel-head-small"><div><h2>Agenda</h2><p>Próximos compromissos</p></div>'+btn(icon('plus',16)+' Agendar','patient-agenda','btn btn-outline','data-id="'+esc(p.id)+'"')+'</div>'+
   (appts.length?appts.slice(0,3).map(a=>'<div class="mini-appt"><span class="mini-date">'+formatDate(a.date)+' · '+esc(a.time)+'</span><strong>'+esc(a.service)+'</strong></div>').join(''):'<p class="detail-note">Nenhum compromisso cadastrado.</p>')+'</section></div>';
 }
 if(tab==='plans'){
  body='<section class="panel"><div class="panel-head"><div><h2>Planos de tratamento</h2><p>Conecte o planejamento a cada sessão realizada.</p></div>'+btn(icon('plus',16)+' Novo plano','new-plan','btn btn-outline')+'</div><div class="plans-grid">'+
   (plans.length?plans.map(plan=>{const proc=db.procedures.find(item=>item.id===plan.procedureId);const prog=progressForPlan(plan,db.sessions);return '<article class="treatment-plan"><div class="plan-top">'+badge(prog.remaining===0?'Concluído':'Em acompanhamento',prog.remaining===0?'green':'neutral')+'<span class="plan-count">'+prog.completed+'/'+plan.totalSessions+' sessões</span></div><h3>'+esc(plan.title)+'</h3><p>'+esc(plan.goal||'Sem objetivo adicional cadastrado.')+'</p><div class="plan-procedure">'+icon('clipboard',16)+' '+esc(proc?.name||'Procedimento não encontrado')+'</div><div class="plan-progress"><span style="width:'+prog.percent+'%"></span></div><div class="plan-footer"><small>'+prog.percent+'% do plano registrado'+(prog.inProgress?' · '+prog.inProgress+' em andamento':'')+'</small>'+btn('Iniciar sessão '+icon('arrow',15),'start-plan','btn btn-primary', 'data-id="'+esc(plan.id)+'" '+(prog.remaining===0?'disabled':''))+'</div></article>';}).join(''):empty('clipboard','Nenhum plano de tratamento','Crie um plano para acompanhar o progresso por sessão.'))+'</div></section>';
 }
 if(tab==='clinical'){body=clinicalPatientMarkup(db,p.id,{esc,icon,btn,badge});}
 if(tab==='complements'){body=patientComplementsMarkup(db,p.id,{esc,icon,btn,badge});}
 if(tab==='anamnesis'){body=anamnesisMarkup(db,p,{esc,icon,badge,btn,getRecord:getAnamnesisRecord,getStatus:getAnamnesisStatus});}
 if(tab==='photos'){body=photoGalleryMarkup(db,p.id,ui,{esc,icon,badge,btn,prettyDate});}
 if(tab==='documents'){body=documentPageMarkup(db,{...ui,docPatientId:p.id},{esc,icon,badge,btn});}
 if(tab==='purchases'){body=patientSalesMarkup(db,p.id,{esc,icon,brl});}
 if(tab==='timeline'){
  const entries=timelineForPatient(db,p.id);
  body='<section class="panel"><div class="panel-head"><div><h2>Linha do tempo</h2><p>Eventos locais registrados em planos e atendimentos fictícios.</p></div></div><div class="timeline-list">'+
   (entries.length?entries.map(e=>'<div class="timeline-item"><div class="timeline-mark"></div><div><time>'+esc(new Date(e.at).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}))+'</time><strong>'+esc(e.title)+'</strong><p>'+esc(e.detail)+'</p></div></div>').join(''):empty('clock','Sem eventos','Inicie um atendimento ou registre um plano.'))+'</div></section>';
 }
 const linkedSession=patientContextSession();
 return '<div class="detail-back">'+(linkedSession?btn(icon('back',18)+' Voltar ao atendimento','return-patient-session','btn btn-outline'):btn(icon('back',18)+' Pacientes','back-patients','btn btn-quiet'))+'</div><div class="patient-hero"><div class="patient-hero-main">'+avatar(p,'large')+'<div><div class="eyebrow">Ficha da paciente</div><h1>'+esc(p.name)+'</h1><p>'+icon('phone',15)+' '+esc(p.phone||'Não informado')+' · '+esc(p.email||'E-mail não informado')+'</p></div></div>'+btn(icon('plus',18)+' Iniciar atendimento','start-patient','btn btn-primary','data-id="'+esc(p.id)+'"')+'</div>'+tabsHtml+body;
}
function gallery(){
 const pid=ui.photoPatientId||ui.patientId||db.patients[0]?.id;
 const options=db.patients.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===pid?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 return heading('REGISTROS VISUAIS · DEMONSTRAÇÃO','Fotos e evolução','Compare ilustrações fictícias e acompanhe registros associados a cada paciente.')+
 '<div class="photo-patient-picker"><div>'+icon('users',19)+'<label for="photo-patient-select">Paciente</label></div><select id="photo-patient-select" aria-label="Selecionar paciente fictícia">'+options+'</select></div>'+
 photoGalleryMarkup(db,pid,ui,{esc,icon,badge,btn,prettyDate});
}
function documents(){
 return heading('DOCUMENTOS FÍSICOS · DEMONSTRAÇÃO','Documentos e termos','Gere, imprima, assine presencialmente e anexe o arquivo digitalizado.')+
  documentPageMarkup(db,ui,{esc,icon,btn,badge});
}
function currentDoc(){
 const pid=ui.page==='patient-detail'?ui.patientId:(ui.docPatientId||ui.patientId||db.patients[0]?.id);
 const list=db.generatedDocuments.filter(d=>d.patientId===pid).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 return list.find(d=>d.id===ui.docSelectedId)||list[0]||null;
}

function currentManagementReport(){
 return buildManagementReport(db,ui.reportTab,{from:ui.reportFrom,to:ui.reportTo,professional:ui.reportProfessional});
}
function exportManagementReport(){
 const report=currentManagementReport(),blob=new Blob([managementReportCsv(report)],{type:'text/csv;charset=utf-8'});
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download='essenza-'+report.tab+'-'+report.from+'-a-'+report.to+'.csv';
 try{document.body.append(link);link.click();}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
}
function printManagementReport(){
 const report=currentManagementReport();
 document.querySelector('#essenza-print-root')?.remove();
 const root=document.createElement('div');root.id='essenza-print-root';root.className='report-print-root';
 root.innerHTML=printableManagementReport(report,esc);document.body.append(root);
 window.addEventListener('afterprint',()=>root.remove(),{once:true});window.print();
}

function printClinical(sessionId){
 const s=session(sessionId);if(!s)return;
 document.querySelector('#essenza-print-root')?.remove();
 const root=document.createElement('div');root.id='essenza-print-root';root.className='essenza-clinical-print-root';
 root.innerHTML=printableClinicalSummary(db,sessionId,esc);document.body.append(root);
 window.addEventListener('afterprint',()=>root.remove(),{once:true});window.print();
}
function printDoc(doc){
 if(!doc)return;
 document.querySelector('#essenza-print-root')?.remove();
 const root=document.createElement('div');root.id='essenza-print-root';
 root.innerHTML=printableDocumentMarkup(doc,esc);
 document.body.append(root);
 window.addEventListener('afterprint',()=>root.remove(),{once:true});
 window.print();
}
async function addDocFiles(files){
 const doc=currentDoc();if(!doc||doc.status==='archived'){showNotice('Selecione um documento não arquivado.','danger');return;}
 if(!files?.length)return;
 try{
  const allowed=['application/pdf','image/png','image/jpeg','image/webp'];
  for(const f of files)if(!allowed.includes(f.type)||f.size<=0||f.size>6*1024*1024)throw Error('Somente PDF/imagens fictícios até 6 MB por arquivo.');
  if(doc.attachments.length+files.length>documentAttachmentLimit(doc))throw Error('Máximo de '+documentAttachmentLimit(doc)+' arquivos por documento.');
  const metadata=await saveDocumentFiles(doc.id,files);
  addDemoAttachments(db,doc.id,metadata);persist();render();
  showNotice(files.length+' arquivo(s) de teste anexado(s) neste navegador.');
 }catch(err){showNotice(err.message||'Falha ao anexar.','danger');}
}
async function openDocAttachment(id){
 try{
  const win=window.open('about:blank','_blank');
  const file=await getDocumentFile(id);
  if(!file){win?.close();throw Error('Arquivo não localizado neste navegador.');}
  const url=URL.createObjectURL(file.blob);
  if(win)win.location.href=url;
  else {const a=document.createElement('a');a.href=url;a.download=file.name;a.click();}
  setTimeout(()=>URL.revokeObjectURL(url),120000);
 }catch(err){showNotice(err.message,'danger');}
}
function products(){return stockPanelMarkup(db,ui,{esc,icon,btn,badge,avatar});}
function portal(){return portalTeamMarkup(db,ui,{esc,icon,btn,badge});}
function operations(){return operationsMarkup(db,ui,{esc,icon,btn,badge});}
function admin(){return adminPanelMarkup(db,ui,{esc,icon,btn,badge});}
function finance(){return financePageMarkup(db,ui,{esc,icon,btn,badge});}
function communications(){return communicationsPageMarkup(db,ui,{esc,icon,btn,badge});}
function listFilter(id,query,placeholder,selectId,value,options){
 return `<div class="filter-strip"><label class="filter-search"><span>Buscar</span><input type="search" id="${id}" value="${esc(query||'')}" aria-label="${esc(placeholder)}" placeholder="${esc(placeholder)}"/></label><label><span>Filtrar</span><select id="${selectId}">${options.map(([key,label])=>`<option value="${esc(key)}" ${value===key?'selected':''}>${esc(label)}</option>`).join('')}</select></label></div>`;
}
function catalog(){
 const active=db.procedures.filter(p=>p.active),categories=[...new Set(active.map(p=>p.category||'Outros'))].sort();
 const list=active.filter(p=>(ui.catalogCategory==='all'||(p.category||'Outros')===ui.catalogCategory)&&matchesSearch(ui.catalogQuery,p.name,p.category,p.description));
 return heading('','Procedimentos','',btn(icon('plus',18)+' Novo procedimento','new-procedure'))+
 listFilter('catalog-query',ui.catalogQuery,'Nome ou categoria','catalog-category',ui.catalogCategory,[['all','Todas as categorias'],...categories.map(c=>[c,c])])+
  '<div class="catalog-summary">'+icon('clipboard',18)+' '+list.length+' de '+active.length+' procedimentos</div>'+
  '<div class="catalog-grid">'+(list.map(p=>'<article class="panel catalog-card"><div class="catalog-icon">'+icon('spark',22)+'</div><div>'+badge(p.category||'Outros','neutral')+'<h2>'+esc(p.name)+'</h2><p>'+esc(p.description||'Procedimento configurável da clínica.')+'</p><div class="fin-catalog-price"><span>Preço padrão</span><strong>'+esc(brl(p.priceCents||0))+'</strong></div></div><div class="catalog-footer"><span>'+icon('clock',16)+' '+p.duration+' minutos</span>'+btn('Alterar preço','fin-edit-price','btn btn-quiet','data-id="'+esc(p.id)+'"')+'</div></article>').join('')||empty('search','Nenhum procedimento encontrado','Ajuste a busca ou categoria.'))+'</div>';
}
function attendance(){
 const all=[...db.sessions].sort((a,b)=>b.startedAt.localeCompare(a.startedAt));
 const sessions=all.filter(s=>(ui.attendanceStatus==='all'||s.status===ui.attendanceStatus)&&matchesSearch(ui.attendanceQuery,patient(s.patientId)?.name,s.service,s.id));
 return `${heading('','Atendimentos','',btn(`${icon('plus',18)} Iniciar atendimento`,'choose-patient'))}${listFilter('attendance-query',ui.attendanceQuery,'Paciente ou procedimento','attendance-status',ui.attendanceStatus,[['all','Todos'],['in_progress','Em andamento'],['paused','Pausados'],['completed','Concluídos']])}<section class="panel attendance-panel"><div class="panel-head"><div><h2>Histórico das sessões</h2><p>${sessions.length} de ${all.length} atendimento(s)</p></div></div>${sessions.length?sessions.map(s=>`<button class="attend-row" data-action="open-session" data-id="${esc(s.id)}">${avatar(patient(s.patientId),'small')}<div class="attend-row-text"><strong>${esc(patient(s.patientId)?.name||'Paciente')}</strong><small>${esc(s.service)} · ${prettyDate(s.date)}</small></div>${badge(statusLabel(s.status),s.status==='completed'?'green':'amber')}${icon('chevron',18)}</button>`).join(''):empty('clipboard',all.length?'Nenhum resultado':'Ainda não há atendimentos',all.length?'Ajuste a busca ou situação.':'Abra o atendimento de uma paciente para começar.')}</section>`;
}
function field(label,name,value,kind='textarea',placeholder='',required=false){return `<label class="form-field"><span>${label}${required?' <em>*</em>':''}</span>${kind==='textarea'?`<textarea rows="3" name="${name}" data-session-field="${name}" placeholder="${esc(placeholder)}" ${required?'required':''}>${esc(value)}</textarea>`:kind==='date'?`<input type="date" name="${name}" data-session-field="${name}" value="${esc(value)}"/>`:`<input type="text" name="${name}" data-session-field="${name}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${required?'required':''}/>`}</label>`;}
function reviewMarkup(s){
  const pending=clinicalReviewReport(db,s.id).blockers;
  return `<strong>Revisão antes de finalizar</strong>${pending.length?pending.map(item=>`<div class="review-line missing">${icon('warning',16)} ${esc(item)}</div>`).join(''):`<div class="review-line ready">${icon('circleCheck',18)} Todas as etapas essenciais foram preenchidas.</div>`}`;
}
function stageFields(s){
  const d=s.data||{};
  const head={checkin:['Comece pelo acolhimento','Confira os dados e registre a chegada.'],assessment:['Avalie antes de prosseguir','Registre a finalidade e faça a revisão profissional.'],procedure:['Registre o que realmente aconteceu','Anote técnica, produtos e eventuais intercorrências.'],closing:['Finalize com segurança','Registre o resultado e a continuidade do cuidado.']}[STAGES[s.step].id];
  let forms='';
  switch(s.step){
    case 0:forms=`<div class="checkin-box"><div class="checkin-icon">${icon('users',23)}</div><div><strong>Paciente presente na clínica?</strong><p>Confirme a chegada antes de avançar.</p></div><label class="checkin-toggle"><input type="checkbox" name="checkin" data-session-field="checkin" ${d.checkin==='yes'?'checked':''}/><span class="toggle-track"></span><span>${d.checkin==='yes'?'Confirmado':'Confirmar'}</span></label></div>${field('Notas de acolhimento (opcional)','arrivalNote',d.arrivalNote,'textarea','Observações iniciais relevantes para a sessão.')}<div class="info-strip">${icon('info',18)} O check-in é apenas uma simulação local; o registro de usuário e horário será feito na infraestrutura definitiva.</div>`;break;
    case 1:forms=`${field('Objetivo da sessão','goal',d.goal,'textarea','O que a paciente deseja trabalhar nesta sessão?',true)}${field('Avaliação e observações profissionais','assessment',d.assessment,'textarea','Registre as observações antes de iniciar.',true)}<label class="form-field"><span>Revisão profissional antes do procedimento <em>*</em></span><select name="reviewStatus" data-session-field="reviewStatus"><option value="">Selecione o status</option><option value="pending" ${d.reviewStatus==='pending'?'selected':''}>Preciso revisar antes de prosseguir</option><option value="reviewed" ${d.reviewStatus==='reviewed'?'selected':''}>Avaliação conferida pela profissional</option></select></label><div class="info-strip">${icon('shield',18)} Esta confirmação não substitui anamnese, termo de consentimento ou decisão clínica. Os termos físicos assinados podem ser anexados e conferidos após a conclusão clínica. A pendência continuará visível.</div>`;break;
    case 2:forms=`<label class="form-field"><span>Procedimento realizado <em>*</em></span><select data-session-field="procedure" name="procedure">${serviceOptions(d.procedure)}</select></label>${field('Técnica utilizada','technique',d.technique,'textarea','Descreva a técnica utilizada, quando aplicável.')}${field('Produtos e quantidades','products',d.products,'text','Ex.: Produto demonstrativo, quantidade e lote')}${field('Registro técnico do procedimento','notes',d.notes,'textarea','Registre cada etapa executada.',true)}<label class="form-field"><span>Houve intercorrências? <em>*</em></span><select data-session-field="incidentStatus" name="incidentStatus"><option value="">Selecione uma resposta</option><option value="no" ${d.incidentStatus==='no'?'selected':''}>Não foram registradas intercorrências</option><option value="yes" ${d.incidentStatus==='yes'?'selected':''}>Sim, registrar detalhes</option></select></label><div id="incident-details" ${d.incidentStatus!=='yes'?'hidden':''}>${field('Descrição das intercorrências','incidentNotes',d.incidentNotes,'textarea','Descreva os fatos observados e medidas realizadas.')}</div><div class="clinical-photo-notice">${icon('image',19)}<div><strong>Comparativos e termos</strong><small>Registros ilustrativos da paciente e documentos físicos são conferidos nos módulos próprios.</small></div></div>`;break;
    case 3:forms=`${field('Resultado observado','outcome',d.outcome,'textarea','Registre o desfecho observado.',true)}${field('Orientações pós-procedimento','instructions',d.instructions,'textarea','Cuidados e recomendações documentados pela profissional.',true)}${field('Data sugerida para retorno','followup',d.followup,'date')}<div class="info-strip">${icon('calendar',18)} Uma data sugerida não cria automaticamente um agendamento. O retorno será organizado pela agenda.</div><div class="review-list" id="review-list">${reviewMarkup(s)}</div>`;break;
  }
  if(s.step===1){
    const ana=getAnamnesisStatus(db,s.patientId);
    forms='<div class="clinical-anam-tip">'+icon('clipboard',20)+
      '<div><strong>Anamnese da paciente</strong><p>'+(ana.reviewed?'Revisada pela profissional.':
      'Pendente de revisão profissional — confira antes de finalizar.')+'</p></div>'+
      btn('Abrir anamnese '+icon('arrow',15),'open-encounter-anamnesis','btn btn-outline')+'</div>'+forms;
  }
  if(s.step===1)forms=`<div class="docs-encounter-tip">${icon('file',20)}<div><strong>Termos assinados</strong><p>${pendingMandatoryDocuments(db,s.id).length} digitalização(ões) pendente(s). O anexo ficará em Complementos, na parte final, e não impede o procedimento.</p></div></div>`+forms;
  if(s.step===2)forms='<div class="v10-encounter-tip">'+icon('bag',20)+'<div><strong>Consumo de produtos</strong><p>Registre a quantidade utilizada no procedimento e acompanhe os custos.</p></div>'+btn('Registrar consumo '+icon('arrow',15),'open-encounter-stock','btn btn-outline')+'</div>'+forms;
  if(s.step===2)forms=financeEncounterMarkup(db,s,{esc,icon,btn},{showPaymentAction:false})+forms;
  if(s.step===3)forms=financeEncounterMarkup(db,s,{esc,icon,btn},{showPaymentAction:false})+forms;
  if(s.step===3)forms+=clinicalReviewMarkup(db,s.id,{esc,icon,btn,badge})+sessionComplementsMarkup(db,s.id,{esc,icon,btn,badge});
  if(s.step===2)forms='<div class="photo-encounter-notice">'+icon('image',22)+'<div><strong>Fotos e evolução</strong><p>Comparativos demonstrativos vinculados a esta paciente.</p></div>'+btn('Abrir fotos '+icon('arrow',15),'open-encounter-photos','btn btn-outline')+'</div>'+forms;
  return `<div class="step-intro"><div class="section-number">0${s.step+1}</div><div><h2>${head[0]}</h2><p>${head[1]}</p></div></div><div class="step-form">${forms}</div>`;
}
function progressMarkup(s){const completed=completedStages(s);return `<div class="session-progress"><div class="session-progress-top"><span>${icon('activity',17)} Progresso do atendimento</span><strong><span id="progress-count">${completed}</span> de 4 etapas preenchidas</strong></div><div class="progress-track"><div id="progress-fill" style="width:${completed*25}%"></div></div></div>`;}
function eventLabel(e){return ({started:'Atendimento iniciado',stage:'Etapa registrada',paused:'Atendimento pausado',resumed:'Atendimento retomado',clinical_review:'Conferência final registrada',completed:'Atendimento concluído'}[e.type]||'Atualização');}
function eventList(s){const events=(s.events||[]).slice(-5).reverse();return events.length?`<div class="event-list">${events.map(e=>`<div class="event-row"><div class="event-mark"></div><div><strong>${esc(eventLabel(e))}</strong><small>${esc(e.details||'Registro do fluxo')} · ${new Date(e.at).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</small></div></div>`).join('')}</div>`:'<p class="event-empty">Os eventos aparecerão conforme você registra a sessão.</p>';}
function encounter(){
  const s=session(ui.currentSessionId);if(!s){ui.page='attendance';return attendance();}
  const p=patient(s.patientId),finished=s.status==='completed',paused=s.status==='paused',pending=sessionPendingStatus(db,s.id);
  return `<div class="detail-back">${btn(`${icon('back',18)} Atendimentos`,'back-attend','btn btn-quiet')}</div>
<div class="encounter-header"><div class="encounter-overline">JORNADA DE ATENDIMENTO <span>•</span> ${esc(prettyDate(s.date))}</div><div class="encounter-title-row"><div><h1>Atendimento de ${esc(p?.name||'Paciente')}</h1><p>${esc(s.service)} · ${esc(s.id)}${s.professionalName||s.professionalId?' · '+esc(s.professionalName||db.professionals.find(p=>p.id===s.professionalId)?.name||'Profissional vinculada'):''}</p></div><div class="encounter-head-actions">${!finished?(paused?btn(`${icon('repeat',16)} Retomar`,'resume-session','btn btn-outline'):btn(`${icon('clock',16)} Pausar`,'pause-session','btn btn-outline')):''}${badge(statusLabel(s.status),finished?'green':'amber')}</div></div><div class="encounter-mobile-context">${btn(icon('users',16)+' Abrir ficha','open-patient','btn btn-outline',`data-id="${esc(s.patientId)}"`)}<span>${esc(p?.id||'')} · ${finished?'Concluído':paused?'Pausado':'Etapa '+(s.step+1)+' de '+STAGES.length}</span><small class="ops-mobile-pending"><span id="mobile-clinical-count">${pending.clinicalCount}</span> clínicas · <span id="mobile-admin-count">${pending.administrativeCount}</span> administrativas</small></div></div>
<div class="encounter-layout"><div class="encounter-main"><div class="panel step-panel">${progressMarkup(s)}<div class="stepper" aria-label="Etapas do atendimento">${STAGES.map((st,i)=>`<button type="button" class="stepper-step ${s.step===i?'is-active':''} ${stageRequirements(s,i).length===0?'is-complete':''}" data-action="set-step" data-step="${i}" ${finished||paused?'disabled':''} aria-current="${s.step===i?'step':'false'}"><span class="step-circle">${stageRequirements(s,i).length===0?icon('check',15):i+1}</span><span class="step-name">${st.short}</span></button>`).join('')}</div>
${finished?`<div class="finished-screen"><div class="finish-symbol">${icon('circleCheck',38)}</div><h2>Atendimento concluído</h2><p>As etapas clínicas foram concluídas. Termos assinados e pagamentos podem ser complementados depois, sem reabrir a sessão.</p><div class="finish-summary"><strong>${esc(s.service)}</strong><span>${prettyDate(s.date)} · ${esc(p?.name||'Paciente')}</span><p><b>Resultado:</b> ${esc(s.data.outcome)}</p><p><b>Orientações:</b> ${esc(s.data.instructions)}</p>${s.data.followup?`<p><b>Retorno sugerido:</b> ${esc(prettyDate(s.data.followup))} (não agendado)</p>`:''}<p><b>Valor cobrado:</b> ${sessionBilling(db,s.id).hasPricing?esc(brl(sessionBilling(db,s.id).charged)):'Não registrado (sessão antiga)'}</p><p><b>Valor a receber:</b> ${esc(brl(sessionBilling(db,s.id).open))}</p></div>${sessionComplementsMarkup(db,s.id,{esc,icon,btn,badge})}${clinicalReviewMarkup(db,s.id,{esc,icon,btn,badge},true)}${btn(`${icon('back',16)} Voltar à paciente`,'open-patient','btn btn-outline',`data-id="${esc(s.patientId)}"`)}</div>`:paused?`<div class="paused-screen"><div class="paused-icon">${icon('clock',30)}</div><h2>Atendimento pausado</h2><p>Os dados permanecem salvos neste navegador. Retome para continuar.</p><div class="pause-reason"><strong>Justificativa da pausa</strong><span>${esc(s.pausedReason||'Não informada')}</span></div>${btn(`${icon('repeat',17)} Retomar atendimento`,'resume-session','btn btn-primary')}</div>`:`${stageFields(s)}<div class="step-bottom"><div class="save-label">${icon('save',16)} <span id="save-indicator">Rascunho salvo neste navegador</span></div><div class="step-actions">${s.step>0?btn(`${icon('back',16)} Anterior`,'prev-step','btn btn-outline'):''}${s.step===STAGES.length-1?btn(`${icon('circleCheck',18)} Finalizar atendimento`,'finish-session','btn btn-primary'):btn(`Continuar ${icon('arrow',17)}`,'next-step','btn btn-primary')}</div></div>`}</div></div>
<aside class="encounter-aside"><section class="panel context-card"><div class="context-heading"><span>CONTEXTO DA PACIENTE</span>${icon('users',17)}</div><div class="context-patient">${avatar(p)}<div><strong>${esc(p?.name||'Paciente')}</strong><small>${esc(p?.id||'')}</small></div></div><div class="context-divider"></div><div class="context-info"><span>Procedimento</span><strong>${esc(s.service)}</strong></div><div class="context-info"><span>Início</span><strong>${esc(prettyDate(s.date))}</strong></div><div class="context-info"><span>Profissional</span><strong>${esc(s.professionalName||db.professionals.find(p=>p.id===s.professionalId)?.name||'Não vinculada')}</strong></div><div class="context-info"><span>Estado</span><strong>${statusLabel(s.status)}</strong></div><div class="context-info"><span>Pendências clínicas</span><strong id="pending-count">${pending.clinicalCount} itens</strong></div><div class="context-info"><span>Complementos administrativos</span><strong id="admin-pending-count">${pending.administrativeCount} itens</strong></div><div class="context-info"><span>Cobrado</span><strong>${sessionBilling(db,s.id).hasPricing?esc(brl(sessionBilling(db,s.id).charged)):'Não informado'}</strong></div>${s.data.followup?`<div class="context-info"><span>Retorno sugerido</span><strong>${esc(formatDate(s.data.followup))}</strong></div>`:''}<div class="context-divider"></div>${btn(`Abrir ficha completa ${icon('arrow',16)}`,'open-patient','btn btn-quiet',`data-id="${esc(s.patientId)}"`)}</section><section class="help-card">${icon('spark',23)}<h3>Um passo de cada vez.</h3><p>O sistema mostra o que falta para avançar. A avaliação e a conduta permanecem responsabilidade da profissional.</p></section><section class="panel journey-log"><div class="context-heading"><span>LINHA DO TEMPO LOCAL</span>${icon('clock',17)}</div><div id="event-list">${eventList(s)}</div></section></aside></div>`;
}
function modal(){if(!ui.modal)return '';const title={patient:'Nova paciente',appointment:'Novo agendamento',choose:'Escolher paciente',help:'Sobre esta demonstração',roadmap:'Módulo planejado',pause:'Pausar atendimento',procedure:'Novo procedimento',plan:'Novo plano de tratamento','anamnesis-question':'Personalizar anamnese','anamnesis-document':'Gerar anamnese para assinatura','photo-pair':'Novo comparativo ilustrativo','doc-create':'Gerar termo personalizado','doc-template':'Editor de modelo','agenda-block':'Bloquear horário','stock-product':'Cadastrar produto','stock-receive':'Entrada de estoque','stock-consume':'Registrar consumo interno','stock-transfer':'Transferir produtos','portal-product':'Solicitar produto','portal-appointment':'Solicitar agendamento','ops-appointment':'Confirmar solicitação de horário','ops-product':'Registrar entrega presencial','admin-professional':'Cadastro de profissional','admin-schedule':'Horários da profissional','admin-room':'Sala de atendimento','admin-staff':'Cadastro da equipe','admin-settings':'Configurações gerais','fin-charge':'Valor cobrado no atendimento','fin-price':'Preço padrão do procedimento','fin-payment':'Registrar pagamento recebido','fin-expense':'Nova conta a pagar','fin-plan':'Acordo de parcelamento','fin-expense-payment':'Pagar ou abater dívida com fornecedor','comm-template':'Editar modelo de mensagem','ops-audit':'Conferência de integrações · V17'}[ui.modal]||'Ação';let contents='';
  if(ui.modal==='patient')contents=`<form id="new-patient-form" class="modal-form"><label class="form-field"><span>Nome completo <em>*</em></span><input name="name" maxlength="100" required autofocus placeholder="Nome da paciente" /></label><label class="form-field"><span>Telefone</span><input name="phone" type="tel" maxlength="25" placeholder="(00) 00000-0000"/></label><label class="form-field"><span>E-mail</span><input name="email" type="email" maxlength="150" placeholder="nome@exemplo.com"/></label><div class="modal-actions"><button type="button" data-action="close-modal" class="btn btn-outline">Cancelar</button><button type="submit" class="btn btn-primary">${icon('check',17)} Cadastrar paciente</button></div></form>`;
  if(ui.modal==='anamnesis-question')contents=anamnesisQuestionModal();
  if(ui.modal==='anamnesis-document')contents=anamnesisDocumentModal(db,patientContextSession()?.professionalId||null,{esc});
  if(ui.modal==='photo-pair')contents=photoPairModal(db,ui.page==='patient-detail'?ui.patientId:(ui.photoPatientId||ui.patientId||db.patients[0]?.id),{esc,icon,sessionId:patientContextSession()?.id||null});
  if(ui.modal==='doc-create')contents=documentGenerateModal(db,ui.page==='patient-detail'?ui.patientId:(ui.docPatientId||ui.patientId||db.patients[0]?.id),{esc,sessionId:patientContextSession()?.id||null});
  if(ui.modal==='doc-template')contents=templateModal(db,ui.docTemplateId,{esc});
  if(ui.modal==='procedure')contents='<form id="new-procedure-form" class="modal-form"><label class="form-field"><span>Nome do procedimento <em>*</em></span><input name="name" minlength="3" maxlength="100" required placeholder="Ex.: Procedimento demonstrativo" /></label><label class="form-field"><span>Preço padrão (R$)</span><input name="price" required inputmode="decimal" value="0,00" placeholder="120,00"/></label><div class="field-row"><label class="form-field"><span>Categoria</span><select name="category"><option>Facial</option><option>Corporal</option><option>Avaliação</option><option>Outros</option></select></label><label class="form-field"><span>Duração (minutos) <em>*</em></span><input name="duration" type="number" min="15" max="480" value="60" required /></label></div><label class="form-field"><span>Descrição opcional</span><textarea name="description" maxlength="300" rows="3" placeholder="Descrição fictícia do serviço"></textarea></label><div class="modal-actions"><button type="button" data-action="close-modal" class="btn btn-outline">Cancelar</button><button type="submit" class="btn btn-primary">Salvar procedimento</button></div></form>';
  if(ui.modal==='plan')contents='<form id="new-plan-form" class="modal-form"><label class="form-field"><span>Nome do plano <em>*</em></span><input name="title" minlength="3" maxlength="120" required placeholder="Ex.: Programa demonstrativo de cuidado" /></label><label class="form-field"><span>Procedimento <em>*</em></span><select name="procedureId" required>'+db.procedures.filter(p=>p.active).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('')+'</select></label><label class="form-field"><span>Quantidade de sessões <em>*</em></span><input name="totalSessions" type="number" min="1" max="24" required value="4"/></label><label class="form-field"><span>Objetivo do plano</span><textarea name="goal" maxlength="500" rows="3" placeholder="Descreva o objetivo demonstrativo"></textarea></label><div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Cancelar</button><button type="submit" class="btn btn-primary">Criar plano</button></div></form>';
  if(ui.modal==='appointment')contents=agendaAppointmentForm(db,ui,{esc,icon});
  if(ui.modal==='agenda-block')contents=agendaBlockForm(db,ui.agendaDate,{esc},ui.agendaProf);
  if(['stock-product','stock-receive','stock-consume','stock-transfer'].includes(ui.modal))contents=stockFormMarkup(db,ui.modal.slice(6),ui,{esc,icon});
  if(ui.modal==='portal-product'||ui.modal==='portal-appointment')contents=portalRequestModal(db,ui,{esc,icon});
  if(ui.modal==='fin-charge'){const s=session(ui.currentSessionId);if(s)contents=financeChargeModal(db,s,{esc,icon});}
  if(ui.modal==='fin-price')contents=financePriceModal(db,ui.finPriceId,{esc,icon});
  if(ui.modal==='fin-payment')contents=financePaymentModal(db,{kind:ui.finRefKind,id:ui.finRefId},{esc,icon});
  if(ui.modal==='fin-expense')contents=financeExpenseModal(db,{esc,icon});
  if(ui.modal==='comm-template')contents=communicationsTemplateModal(db,ui.commTemplateId,{esc,icon});
  if(ui.modal==='ops-audit')contents=integrationAuditMarkup(db,{esc,icon,btn});
  if(ui.modal==='fin-plan')contents=financeAgreementModal(db,{kind:ui.finRefKind,referenceId:ui.finRefId,planId:ui.finPlanId},{esc,icon});
  if(ui.modal==='fin-expense-payment')contents=financeExpensePaymentModal(db,ui.finRefId,{esc,icon});
  if(['admin-professional','admin-schedule','admin-room','admin-staff','admin-settings'].includes(ui.modal))
   contents=adminModalMarkup(db,ui,{esc,icon});
  if(ui.modal==='ops-appointment'||ui.modal==='ops-product'){
   const req=db.portalRequests.find(x=>x.id===ui.opsRequestId);
   if(req)contents=ui.modal==='ops-appointment'?operationsAppointmentModal(db,req,{esc,icon}):operationsProductModal(db,req,{esc,icon});
  }
  if(ui.modal==='choose'){
   const found=db.patients.filter(p=>matchesSearch(ui.chooseQuery,p.name,p.phone,p.email,p.id));
   contents=`<div class="filter-strip choose-search"><label class="filter-search"><span>Buscar paciente</span><input id="choose-query" type="search" value="${esc(ui.chooseQuery)}" aria-label="Buscar paciente" placeholder="Nome ou telefone" autocomplete="off"/></label></div><div class="choose-list">${found.map(p=>`<button class="choose-row" data-action="start-patient" data-id="${esc(p.id)}">${avatar(p,'small')}<span>${esc(p.name)}</span>${icon('arrow',17)}</button>`).join('')||empty('search','Nenhuma paciente encontrada','Tente outro termo.')}</div><div class="modal-actions">${btn(`${icon('plus',16)} Cadastrar nova paciente`,'new-patient','btn btn-outline')}</div>`;
  }
  if(ui.modal==='pause')contents=`<form id="pause-form" class="modal-form"><p class="modal-copy">Você poderá retomar a sessão exatamente de onde parou.</p><label class="form-field"><span>Motivo da pausa <em>*</em></span><textarea name="reason" maxlength="400" rows="3" required placeholder="Ex.: atendimento interrompido para aguardar avaliação"></textarea></label><div class="modal-actions"><button type="button" data-action="close-modal" class="btn btn-outline">Voltar</button><button type="submit" class="btn btn-primary">${icon('clock',16)} Confirmar pausa</button></div></form>`;
  if(ui.modal==='help')contents=`<div class="modal-copy"><p>Esta versão permite validar a navegação e o fluxo do atendimento. Os dados são fictícios e ficam apenas neste navegador.</p><p><strong>Não use com pacientes reais.</strong> Ainda não há autenticação, banco de dados, compartilhamento, backup clínico ou assinatura eletrônica.</p><p>GitHub e Lovable Cloud serão conectados somente quando a estratégia de publicação for aprovada.</p></div><div class="modal-actions">${btn('Entendi','close-modal','btn btn-primary')}</div>`;
  if(ui.modal==='roadmap')contents=`<div class="modal-copy"><p><strong>Este módulo está no plano de evolução.</strong></p><p>A primeira entrega prioriza o fluxo do atendimento: dashboard, agenda, pacientes e registro em quatro etapas. Fotos, termos, estoque, portal e financeiro serão implementados nas próximas fases, mediante autorização.</p></div><div class="modal-actions">${btn('Fechar','close-modal','btn btn-primary')}</div>`;
 return `<div class="modal-backdrop" data-action="close-modal" role="presentation"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" data-stop-modal="true"><div class="modal-head"><div><div class="eyebrow">ESSENZA · DEMONSTRAÇÃO</div><h2 id="modal-title">${title}</h2></div><button class="modal-close" type="button" data-action="close-modal" aria-label="Fechar">${icon('close',20)}</button></div><div id="form-feedback" class="form-feedback" role="alert" hidden></div>${contents}</section></div>`;}
function mobileNav(){
 const active=activeNavPage(),more=ui.mobileMenu||!navItems.some(([page])=>page===active);
 return `<nav class="mobile-bottom" aria-label="Navegação rápida">${navItems.map(([page,ico,label,short])=>`<button type="button" data-action="navigate" data-page="${page}" class="${active===page?'selected':''}" ${active===page?'aria-current="page"':''}>${icon(ico,20)}<span>${short||label}</span></button>`).join('')}<button type="button" data-action="toggle-menu" class="${more?'selected':''}" aria-controls="main-navigation" aria-expanded="${ui.mobileMenu}">${icon('menu',20)}<span>Mais</span></button></nav>`;
}
function render(){
 if(ui.page==='portal'&&ui.portalMode==='patient'){
  app.innerHTML=portalPatientMarkup(db,ui,{esc,icon,btn})+modal()+'<div class="toast" id="toast" hidden role="status"></div>';
  return;
 }
 let content=ui.page==='dashboard'?dashboard():ui.page==='agenda'?agenda():ui.page==='patients'?patients():ui.page==='patient-detail'?patientDetail():ui.page==='attendance'?attendance():ui.page==='encounter'?encounter():ui.page==='catalog'?catalog():ui.page==='gallery'?gallery():ui.page==='documents'?documents():ui.page==='products'?products():ui.page==='portal'?portal():ui.page==='operations'?operations():ui.page==='admin'?admin():ui.page==='finance'?finance():ui.page==='reports'?managementReportsPage(db,ui,{esc,icon,btn}):ui.page==='communications'?communications():dashboard();app.innerHTML=`<div class="app-shell">${sidebar()}<div class="main-shell">${topbar()}<main class="content" id="main-content">${content}</main></div></div>${mobileNav()}${modal()}<div class="toast" id="toast" hidden role="status"></div>`;if(ui.mobileMenu){const scrim=document.createElement('div');scrim.className='menu-scrim';scrim.dataset.action='toggle-menu';app.append(scrim);}if(ui.focusTarget){const q=app.querySelector(ui.focusTarget);if(q){q.focus();try{q.setSelectionRange(q.value.length,q.value.length)}catch{}}ui.focusTarget=null;}}
// Session context is deliberately scoped to the patient detail or stock excursion, not the last visited session.
function patientContextSession(){
 const linked=session(ui.patientReturnSession);
 return ui.page==='patient-detail'&&linked?.patientId===ui.patientId?linked:null;
}
function route(page,{keepPatientContext=false,keepStockContext=false}={}){
 if(page!=='finance'){ui.financePlanFocus=null;ui.financePlanBack=null;}
 ui.stockPurchaseMode=false;
 if(page!=='patient-detail'||!keepPatientContext)ui.patientReturnSession=null;
 if(page!=='products'||!keepStockContext){ui.stockSessionId=null;ui.stockReturnSession=null;}
 if(page!=='products')ui.stockFocusId=null;
 if(page!=='communications')ui.commFocusId=null;
 ui.page=page;ui.modal=null;ui.mobileMenu=false;window.scrollTo(0,0);render();
}
function openPatientDetail(patientId,tab='overview',returnSessionId=null){
 if(!patient(patientId))return;
 const linked=session(returnSessionId);
 ui.patientReturnSession=linked?.patientId===patientId?linked.id:null;
 ui.patientId=patientId;ui.patientTab=patientTabs.some(([key])=>key===tab)?tab:'overview';
 ui.photoPatientId=patientId;ui.photoSelectedId=null;ui.photoReveal=50;
 ui.docPatientId=patientId;ui.docSelectedId=tab==='documents'&&ui.patientReturnSession?
  (db.generatedDocuments.find(d=>d.patientId===patientId&&d.sessionId===ui.patientReturnSession&&d.status!=='archived')?.id||
   db.generatedDocuments.find(d=>d.patientId===patientId&&d.sessionId===ui.patientReturnSession)?.id||null):null;
 route('patient-detail',{keepPatientContext:true});
}
function openSession(id){const s=session(id);if(!s)return;ui.currentSessionId=id;route('encounter');}
function startSession(patientId,service,appointmentId=null,planId=null){
 try{
  const {session:linked,reused}=beginIntegratedAttendance(db,{patientId,service,appointmentId,planId});
  if(!reused)persist();
  openSession(linked.id);
  showNotice(reused?'Rascunho existente retomado.':'Atendimento iniciado.');
 }catch(err){showNotice(err.message,'danger');}
}
function handleAction(el){const action=el.dataset.action,id=el.dataset.id;switch(action){case 'navigate':if(el.dataset.page==='finance'){ui.financePlanFocus=null;ui.financePlanBack=null;}route(el.dataset.page);break;case 'toggle-menu':ui.mobileMenu=!ui.mobileMenu;ui.focusTarget=ui.mobileMenu?'.nav-close':'.menu-toggle';render();break;case 'open-agenda':route('agenda');break;case 'portal-team':{ui.portalMode='team';const back=ui.portalAnamReturn;ui.portalAnamReturn=null;if(back)openPatientDetail(back.patientId,'anamnesis',back.sessionId);else route('portal');break;}
case 'report-tab':if(['clinical','finance','stock'].includes(el.dataset.tab)){ui.reportTab=el.dataset.tab;render();}break;
case 'report-month':{const range=reportMonthRange(todayISO(),el.dataset.offset==='-1'?-1:0);ui.reportFrom=range.from;ui.reportTo=range.to;render();break;}
case 'report-reset':{const range=reportMonthRange();ui.reportFrom=range.from;ui.reportTo=range.to;ui.reportProfessional='all';render();break;}
case 'report-export':try{exportManagementReport();}catch(err){showNotice(err.message,'danger');}break;
case 'report-print':try{printManagementReport();}catch(err){showNotice(err.message,'danger');}break;
case 'comm-tab':ui.commFocusId=null;ui.commTab=el.dataset.tab||'queue';render();break;
case 'comm-filter':ui.commFocusId=null;ui.commFilter=el.dataset.filter||'pending';render();break;
case 'comm-edit-template':ui.commTemplateId=id;ui.modal='comm-template';render();break;
case 'comm-open-agenda':route('agenda');break;
case 'comm-copy':{
 const msg=communicationsOutbox(db,{today:todayISO()}).find(x=>x.id===id);
 if(!msg)return;
 const content=previewCommunication(db,msg);
 if(!navigator.clipboard?.writeText){showNotice('Selecione e copie manualmente o texto da mensagem.','danger');break;}
 navigator.clipboard.writeText(content).then(()=>{
  if(msg.status!=='sent_manual'){markCommunication(db,{messageId:id,status:'copied'},todayISO());persist();}
  render();showNotice('Texto copiado. Nenhuma mensagem foi enviada automaticamente.');
 }).catch(()=>showNotice('Não foi possível copiar; selecione o texto no cartão.','danger'));
 break;
}
case 'comm-mark-sent':{
 if(!confirm('Confirma que esta mensagem foi enviada MANUALMENTE fora do Essenza?'))return;
 try{markCommunication(db,{messageId:id,status:'sent_manual'},todayISO());persist();render();showNotice('Contato sinalizado como enviado manualmente.');}
 catch(err){showNotice(err.message,'danger');}break;
}
case 'comm-dismiss':{
 if(!confirm('Dispensar esta sugestão de mensagem?'))return;
 try{markCommunication(db,{messageId:id,status:'dismissed'},todayISO());persist();render();showNotice('Sugestão dispensada.');}
 catch(err){showNotice(err.message,'danger');}break;
}
case 'fin-tab':ui.financeTab=el.dataset.tab||'overview';ui.financePlanFocus=null;ui.financePlanBack=null;render();break;
case 'fin-new-charge':{const current=session(ui.currentSessionId);if(!current||current.status!=='in_progress'){showNotice('Atendimento não está em andamento.','danger');return;}ui.modal='fin-charge';render();break;}
case 'fin-remove-charge':{try{if(!confirm('Excluir este lançamento de valor cobrado da sessão fictícia?'))return;removeProcedureCharge(db,id);persist();render();showNotice('Valor cobrado excluído.');}catch(err){showNotice(err.message,'danger');}break;}
case 'fin-pay-session':ui.finRefKind='session';ui.finRefId=id;ui.modal='fin-payment';render();break;
case 'fin-open-payment':ui.finRefKind=el.dataset.kind;ui.finRefId=id;ui.modal='fin-payment';render();break;
case 'fin-new-expense':ui.modal='fin-expense';render();break;
case 'fin-create-plan':ui.finRefKind=el.dataset.kind;ui.finRefId=id;ui.finPlanId=null;ui.modal='fin-plan';render();break;
case 'fin-renegotiate':{const plan=db.financePlans.find(p=>p.id===id);if(!plan)return;
 ui.finRefKind=plan.kind;ui.finRefId=plan.referenceId;ui.finPlanId=plan.id;ui.modal='fin-plan';render();break;}
case 'fin-go-plans':{
 const plan=planForDebt(db,el.dataset.kind,id);if(!plan){showNotice('Acordo não encontrado.','danger');break;}
 const from=ui.page==='encounter'?{sessionId:ui.currentSessionId}:ui.page==='finance'?{tab:ui.financeTab}:null;
 ui.financePlanFocus=plan.id;ui.financePlanBack=from;ui.financeTab='agreements';route('finance');break;
}
case 'fin-all-plans':ui.financePlanFocus=null;ui.financePlanBack=null;ui.financeQuery='';ui.financeStatus='all';render();break;
case 'fin-back-plan':{const back=ui.financePlanBack;ui.financePlanFocus=null;ui.financePlanBack=null;
 if(back?.sessionId){openSession(back.sessionId);}else{ui.financeTab=back?.tab||'receivables';render();}break;}

case 'fin-pay-agreement':ui.finRefKind=el.dataset.kind;ui.finRefId=id;
 ui.modal=ui.finRefKind==='expense'?'fin-expense-payment':'fin-payment';render();break;
case 'fin-open-expense-payment':case 'fin-pay-expense':ui.finRefKind='expense';ui.finRefId=id;
 ui.modal='fin-expense-payment';render();break;
case 'fin-stock-purchase':ui.stockChannel='internal';route('products');ui.stockPurchaseMode=true;ui.stockSelectedProduct=null;
 ui.modal='stock-receive';render();break;
case 'fin-edit-price':ui.finPriceId=id;ui.modal='fin-price';render();break;
case 'admin-tab':ui.adminTab=el.dataset.tab||'team';render();break;
case 'admin-open-agenda':route('agenda');break;
case 'admin-new-professional':ui.adminEditId=null;ui.modal='admin-professional';render();break;
case 'admin-edit-professional':ui.adminEditId=id;ui.modal='admin-professional';render();break;
case 'admin-edit-schedule':ui.adminEditId=id||ui.adminSelectedPro;ui.adminSelectedPro=ui.adminEditId;ui.modal='admin-schedule';render();break;
case 'admin-new-room':ui.adminEditId=null;ui.modal='admin-room';render();break;
case 'admin-edit-room':ui.adminEditId=id;ui.modal='admin-room';render();break;
case 'admin-new-staff':ui.adminEditId=null;ui.modal='admin-staff';render();break;
case 'admin-edit-settings':ui.modal='admin-settings';render();break;
case 'portal-ops':case 'ops-open':ui.opsFilter=action==='portal-ops'?'requests':'all';ui.opsPriority='all';ui.opsDeadline='all';ui.opsQuery='';route('operations');break;
case 'ops-clear-filters':ui.opsFilter='all';ui.opsPriority='all';ui.opsDeadline='all';ui.opsQuery='';render();break;
case 'ops-filter':ui.opsFilter=el.dataset.filter||'all';render();break;
case 'ops-seed':{try{const n=seedOperationsScenario(db,todayISO());persist();render();showNotice(n?n+' solicitações fictícias criadas.':'O cenário fictício já foi gerado.');}catch(err){showNotice(err.message,'danger');}break;}
case 'ops-fulfill':{const req=db.portalRequests.find(x=>x.id===id);if(!req)return;ui.opsRequestId=id;ui.modal=req.kind==='appointment'?'ops-appointment':'ops-product';render();break;}
case 'ops-decline':{const req=db.portalRequests.find(x=>x.id===id);if(!req||!confirm('Marcar a solicitação fictícia como não atendida?'))return;
 try{changePortalRequestStatus(db,{requestId:id,status:'declined'});persist();render();showNotice('Solicitação encerrada sem agendamento ou venda.');}catch(err){showNotice(err.message,'danger');}break;}
case 'ops-open-portal':ui.portalMode='team';route('portal');break;
case 'ops-audit':ui.modal='ops-audit';render();break;
case 'ops-open-docs':case 'compl-documents':{
 const target=session(id);if(!target)return;
 openPatientDetail(target.patientId,'documents',target.id);break;
}
case 'ops-open-pay':case 'compl-payment':{
 if(!session(id)||sessionBilling(db,id).open<=0)return;
 ui.finRefKind='session';ui.finRefId=id;ui.modal='fin-payment';render();break;
}
case 'ops-open-stock':ui.stockChannel=el.dataset.channel==='retail'?'retail':'internal';ui.stockFocusId=id||null;ui.stockQuery='';ui.stockFilter='all';route('products');break;
case 'ops-open-communication':ui.commTab='queue';ui.commFilter='all';ui.commFocusId=id;route('communications');break;
case 'ops-open-agenda':if(el.dataset.date)ui.agendaDate=el.dataset.date;route('agenda');break;
case 'portal-patient':ui.portalAnamReturn=null;ui.portalMode='patient';ui.portalTab='home';route('portal');break;
case 'portal-tab':ui.portalTab=el.dataset.tab||'home';render();break;
case 'portal-shop':ui.portalTab='shop';render();break;
case 'portal-appointment':ui.modal='portal-appointment';render();break;
case 'portal-product-request':ui.portalProductId=id;ui.modal='portal-product';render();break;
case 'portal-share-plan':{try{shareDemoPlan(db,{patientId:ui.portalPatientId,planId:id});persist();render();showNotice('Plano liberado para o portal fictício.');}catch(err){showNotice(err.message,'danger');}break;}
case 'portal-unshare-plan':{try{unshareDemoPlan(db,{patientId:ui.portalPatientId,planId:id});persist();render();showNotice('Acesso ao plano retirado.');}catch(err){showNotice(err.message,'danger');}break;}
case 'portal-request-contact':case 'portal-request-resolve':{try{changePortalRequestStatus(db,{requestId:id,status:action==='portal-request-contact'?'contacted':'resolved'});persist();render();showNotice('Status da solicitação atualizado.');}catch(err){showNotice(err.message,'danger');}break;}
case 'stock-clear-focus':ui.stockFocusId=null;ui.stockQuery='';ui.stockFilter='all';render();break;
case 'stock-tab':ui.stockFocusId=null;ui.stockChannel=el.dataset.channel==='retail'?'retail':'internal';ui.stockQuery='';ui.stockFilter='all';render();break;
case 'stock-new-product':ui.modal='stock-product';render();break;
case 'stock-receive':ui.stockPurchaseMode=false;ui.stockSelectedProduct=null;ui.modal='stock-receive';render();break;
case 'stock-receive-product':ui.stockPurchaseMode=false;ui.stockSelectedProduct=id;ui.modal='stock-receive';render();break;
case 'stock-consume':ui.stockSelectedProduct=null;ui.modal='stock-consume';render();break;
case 'stock-consume-product':ui.stockSelectedProduct=id;ui.modal='stock-consume';render();break;
case 'stock-transfer':ui.stockSelectedProduct=null;ui.modal='stock-transfer';render();break;
case 'stock-cart-add':case 'stock-cart-more':{
 const p=db.products.find(x=>x.id===id&&x.active);if(!p)return;
 const exists=ui.stockCart.find(x=>x.productId===id),units=exists?.quantity||0;
 const available=stockCounts(db,id,'retail',todayISO()).available;
 if(units>=available){showNotice('Não há mais unidades disponíveis para venda.','danger');return;}
 if(exists)exists.quantity++;else ui.stockCart.push({productId:id,quantity:1});
 render();break;
}
case 'stock-cart-less':{const line=ui.stockCart.find(x=>x.productId===id);if(!line)return;
 line.quantity--;ui.stockCart=ui.stockCart.filter(x=>x.quantity>0);render();break;}
case 'stock-complete-sale':{
 const patientId=app.querySelector('#stock-sale-patient')?.value;
 if(!patient(patientId)){showNotice('Selecione a paciente da venda.','danger');return;}
 try{
  const sale=recordRetailSale(db,{patientId,lines:ui.stockCart},todayISO());
  ui.stockCart=[];ui.stockSalePatientId=null;persist();render();showNotice('Venda fictícia registrada: '+brl(sale.totalCents));}
 catch(err){showNotice(err.message,'danger');}
 break;
}
case 'open-encounter-stock':{const active=session(ui.currentSessionId);if(!active||ui.page!=='encounter')return;
 ui.stockSelectedProduct=null;ui.stockSessionId=active.id;ui.stockReturnSession=active.id;ui.stockChannel='internal';route('products',{keepStockContext:true});ui.modal='stock-consume';render();break;}
case 'return-stock-session':{const active=ui.stockReturnSession;ui.stockReturnSession=null;ui.stockSessionId=null;if(active)openSession(active);else route('attendance');break;}
case 'new-appointment':case 'patient-agenda':{
 const fromPatient=action==='patient-agenda'&&patient(id);
 ui.agendaPrefill={date:ui.page==='agenda'?ui.agendaDate:todayISO(),professionalId:ui.page==='agenda'&&ui.agendaProf!=='all'?ui.agendaProf:null,patientId:fromPatient?id:null};
 ui.modal='appointment';render();break;
}
case 'agenda-view':ui.agendaView=el.dataset.view;render();break;
case 'agenda-pick-day':ui.agendaDate=el.dataset.date;render();break;
case 'agenda-prev':{const d=new Date(ui.agendaDate+'T12:00:00');if(ui.agendaView==='month'){d.setDate(1);d.setMonth(d.getMonth()-1);ui.agendaDate=todayISO(d);}else ui.agendaDate=datePlus(ui.agendaDate,ui.agendaView==='week'?-7:-1);render();break;}
case 'agenda-next':{const d=new Date(ui.agendaDate+'T12:00:00');if(ui.agendaView==='month'){d.setDate(1);d.setMonth(d.getMonth()+1);ui.agendaDate=todayISO(d);}else ui.agendaDate=datePlus(ui.agendaDate,ui.agendaView==='week'?7:1);render();break;}
case 'agenda-today':ui.agendaDate=todayISO();render();break;
case 'agenda-book-slot':{
 const professionalId=el.dataset.professional,date=el.dataset.date||ui.agendaDate,duration=Number(el.dataset.duration)||60;
 if(!db.professionals.some(p=>p.id===professionalId&&p.active)||!availableSlots(db,{date,professionalId,duration}).includes(el.dataset.time)){
  showNotice('Este horário não está mais disponível. Atualize a agenda.','danger');return;
 }
 ui.agendaPrefill={date,time:el.dataset.time,professionalId,duration};ui.modal='appointment';render();break;
}
case 'agenda-block':ui.modal='agenda-block';render();break;
case 'agenda-confirm':case 'agenda-cancel':{try{if(action==='agenda-cancel'&&!confirm('Cancelar o agendamento de '+(patient(appointment(id)?.patientId)?.name||'esta paciente')+'?'))return;const a=changeAppointmentStatus(db,id,action==='agenda-confirm'?'confirmed':'cancelled');persist();render();showNotice('Agendamento '+(a.status==='confirmed'?'confirmado.':'cancelado.')+' (demonstração)');}catch(err){showNotice(err.message,'danger');}break;}
case 'agenda-return':{const v=session(id);if(!v||v.status!=='completed')return;ui.agendaDate=v.data.followup||todayISO();ui.agendaPrefill={patientId:v.patientId,service:v.service,professionalId:v.professionalId,date:ui.agendaDate,returnFromSessionId:v.id};ui.modal='appointment';render();break;}case 'new-patient':ui.modal='patient';render();break;case 'choose-patient':ui.chooseQuery='';ui.modal='choose';render();break;case 'close-modal':closeCurrentModal();break;case 'roadmap':ui.modal='roadmap';render();break;case 'help':ui.modal='help';render();break;case 'open-patient':openPatientDetail(id,'overview',ui.page==='encounter'?ui.currentSessionId:null);break;case 'back-patients':route('patients');break;case 'back-attend':route('attendance');break;
case 'open-encounter-anamnesis':case 'open-encounter-photos':case 'open-encounter-docs':{
 const active=session(ui.currentSessionId);if(!active||ui.page!=='encounter')return;
 const tab=action==='open-encounter-anamnesis'?'anamnesis':action==='open-encounter-photos'?'photos':'documents';
 openPatientDetail(active.patientId,tab,active.id);break;
}
case 'return-patient-session':{const linked=patientContextSession();if(linked)openSession(linked.id);else route('patients');break;}
case 'doc-new':ui.modal='doc-create';render();break;
case 'doc-new-template':ui.docTemplateId=null;ui.modal='doc-template';render();break;
case 'doc-edit-template':ui.docTemplateId=id;ui.modal='doc-template';render();break;
case 'doc-select':ui.docSelectedId=id;render();break;
case 'doc-print':printDoc(currentDoc());break;
case 'doc-camera':app.querySelector('#doc-file-camera')?.click();break;
case 'doc-upload':app.querySelector('#doc-file-upload')?.click();break;
case 'doc-sample-scan':{const doc=currentDoc();if(!doc)return;createSampleScans(doc.pageCount).then(addDocFiles).catch(err=>showNotice(err.message,'danger'));break;}
case 'doc-view-file':openDocAttachment(id);break;
case 'doc-archive':{const doc=currentDoc();if(!doc)return;try{archiveDemoDocument(db,doc.id,{
 allPages:!!app.querySelector('#doc-confirm-pages')?.checked,
 signatures:!!app.querySelector('#doc-confirm-signatures')?.checked
});persist();render();showNotice('Digitalização fictícia conferida e arquivada.');}catch(err){showNotice(err.message,'danger');}break;}
case 'new-photo-pair':ui.modal='photo-pair';render();break;
case 'photo-select':ui.photoSelectedId=id;ui.photoReveal=50;render();break;
case 'photo-mode':ui.photoMode=el.dataset.mode==='side'?'side':'compare';render();break;
case 'ops-open-anamnesis':{
 const target=patient(id);if(!target)return;
 ui.portalMode='team';
 const doc=db.generatedDocuments.find(x=>x.id===el.dataset.document&&x.patientId===id&&x.anamnesisRecordId);
 openPatientDetail(id,doc?'documents':'anamnesis');
 if(doc){ui.docSelectedId=doc.id;render();}break;
}
case 'anam-send':try{if(ui.page!=='patient-detail'||ui.patientTab!=='anamnesis')return;sendAnamnesisRequest(db,ui.patientId);persist();render();showNotice('Formulário disponível no portal fictício da paciente.');}catch(err){showNotice(err.message,'danger');}break;
case 'anam-withdraw':try{if(ui.page!=='patient-detail'||!confirm('Retirar o formulário ainda não enviado pela paciente?'))return;cancelAnamnesisRequest(db,ui.patientId,id);persist();render();showNotice('Formulário retirado. A ficha profissional continua disponível.');}catch(err){showNotice(err.message,'danger');}break;
case 'anam-resolve':try{if(ui.page!=='patient-detail'||ui.patientTab!=='anamnesis')return;resolveAnamnesisReceipt(db,ui.patientId,id,el.dataset.decision);persist();render();showNotice('Ficha atualizada. Confirme a revisão profissional.');}catch(err){showNotice(err.message,'danger');}break;
case 'anam-preview-portal':if(ui.page==='patient-detail'){ui.portalAnamReturn={patientId:ui.patientId,sessionId:patientContextSession()?.id||null};ui.portalPatientId=ui.patientId;ui.portalMode='patient';ui.portalTab='anamnesis';route('portal');}break;
case 'anam-generate-document':if(ui.page==='patient-detail'){ui.modal='anamnesis-document';render();}break;
case 'anam-open-document':{
 const doc=db.generatedDocuments.find(x=>x.id===id&&x.patientId===ui.patientId&&x.anamnesisRecordId);
 if(!doc||ui.page!=='patient-detail')return;
 ui.patientTab='documents';ui.docPatientId=doc.patientId;ui.docSelectedId=doc.id;render();break;
}
case 'add-anamnesis-question':ui.modal='anamnesis-question';render();break;
case 'review-anamnesis':{try{reviewAnamnesis(db,ui.patientId);persist();render();showNotice('Anamnese demonstrativa revisada.');}catch(err){showNotice(err.message,'danger');}break;}
case 'new-procedure':ui.modal='procedure';render();break;
case 'new-plan':ui.modal='plan';render();break;
case 'patient-tab':if(patientTabs.some(([key])=>key===el.dataset.tab)){ui.patientTab=el.dataset.tab;render();}break;
case 'start-plan':{const plan=db.treatmentPlans.find(x=>x.id===id);if(!plan||plan.status!=='active')return;const progress=progressForPlan(plan,db.sessions);if(progress.remaining<=0){showNotice('O plano já possui todas as sessões concluídas.','danger');return;}const proc=db.procedures.find(x=>x.id===plan.procedureId);try{const ap=patientAttendanceAppointment(db,plan.patientId,{service:proc?.name});startSession(plan.patientId,proc?.name||'Avaliação estética',ap?.id||null,plan.id);}catch(err){showNotice(err.message,'danger');}break;}
case 'start-patient':{const p=patient(id);if(!p)return;try{const ap=patientAttendanceAppointment(db,id);startSession(id,ap?.service||'Avaliação estética',ap?.id||null);}catch(err){showNotice(err.message,'danger');}break;}
case 'start-appointment':{const a=appointment(id);if(!a)return;const s=sessionForAppointment(a);if(s)openSession(s.id);else startSession(a.patientId,a.service,a.id);break;}
case 'open-session':openSession(id);break;
case 'pause-session':{const s=session(ui.currentSessionId);if(!s||s.status!=='in_progress')return;ui.modal='pause';render();break;}
case 'resume-session':{const s=session(ui.currentSessionId);if(!s||s.status!=='paused')return;s.status='in_progress';s.pausedAt=null;s.events.push({type:'resumed',details:'Sessão retomada',at:new Date().toISOString()});persist();render();showNotice('Atendimento retomado.');break;}
case 'set-step':{const s=session(ui.currentSessionId);if(!s||s.status!=='in_progress')return;const target=Number(el.dataset.step);if(target>=3&&missingProcedureCharges(db,s).length){showNotice(missingProcedureCharges(db,s)[0],'danger');return;}if(!canNavigateTo(s,target)){const failed=STAGES.findIndex((_,i)=>i<target&&stageRequirements(s,i).length>0);showNotice('Complete '+(STAGES[failed]?.label||'a etapa anterior')+' antes de avançar.','danger');return;}s.step=target;persist();render();break;}
case 'prev-step':{const s=session(ui.currentSessionId);if(!s)return;s.step=Math.max(s.step-1,0);persist();render();break;}
case 'next-step':{const s=session(ui.currentSessionId);if(!s||s.status!=='in_progress')return;
const priced=s.step===2?missingProcedureCharges(db,s):[];if(priced.length){showNotice(priced[0],'danger');return;}const missing=stageRequirements(s,s.step);if(missing.length){showNotice('Para continuar: '+missing[0]+(missing.length>1?' (+'+(missing.length-1)+' pendência(s))':''),'danger');return;}if(!(s.events||[]).some(e=>e.type==='stage'&&e.details===STAGES[s.step].label))s.events.push({type:'stage',details:STAGES[s.step].label,at:new Date().toISOString()});s.step=Math.min(3,s.step+1);persist();render();break;}
case 'clinical-confirm':{
 try{const review=confirmClinicalReview(db,id||ui.currentSessionId);persist();render();
 showNotice('Conferência final registrada às '+new Date(review.checkedAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'.');}
 catch(err){showNotice(err.message,'danger');}break;
}
case 'clinical-print':printClinical(id||ui.currentSessionId);break;
case 'finish-session':{const s=session(ui.currentSessionId);if(!s||s.status!=='in_progress')return;
const unpriced=missingProcedureCharges(db,s);if(unpriced.length){showNotice(unpriced[0],'danger');return;}const problems=missingRequirements(s);if(problems.length){showNotice(`Faltam ${problems.length} registro(s) obrigatório(s).`,'danger');render();return;}try{assertClinicalFinalization(db,s.id);}catch(err){showNotice(err.message,'danger');render();return;}if(!confirm('Finalizar este atendimento? O registro será encerrado nesta demonstração.'))return;
try{
 finishIntegratedAttendance(db,s.id);persist();render();
 showNotice('Atendimento clínico finalizado e agenda atualizada. Complementos administrativos continuam pendentes quando aplicável.');
}catch(err){showNotice(err.message,'danger');}
break;}
case 'date-prev':ui.agendaDate=dateOffset(-1,new Date(`${ui.agendaDate}T12:00:00`));render();break;case 'date-next':ui.agendaDate=dateOffset(1,new Date(`${ui.agendaDate}T12:00:00`));render();break;case 'date-today':ui.agendaDate=todayISO();render();break;
case 'reset-demo':if(confirm('Restaurar os dados demonstrativos? Esta ação apaga todos os seus testes locais.')){db=ensureClinicalReview(ensureDemoCommunications(ensureDemoFinance(ensureDemoAdministration(ensureDemoPortal(ensureDemoStock(ensureAgendaPro(ensureDemoDocuments(ensureDemoPhotos(ensureDemoAnamnesis(ensureDemoCare(seedDemo())))))))))));db=ensureIntegratedAttendance(db);persist();ui={...ui,page:'dashboard',currentSessionId:null,modal:null,mobileMenu:false,search:'',patientId:null,patientTab:'overview',patientReturnSession:null,photoSelectedId:null,photoPatientId:null,docSelectedId:null,docPatientId:null,stockSessionId:null,stockReturnSession:null,stockPurchaseMode:false,stockCart:[],stockSalePatientId:null,stockQuery:'',stockFilter:'all',agendaQuery:'',agendaStatus:'all',attendanceQuery:'',attendanceStatus:'all',catalogQuery:'',catalogCategory:'all',financeQuery:'',financeStatus:'all',financeScope:'month',financePlanFocus:null,financePlanBack:null};render();showNotice('Demonstração restaurada.');}break;}}
function refreshEncounterIndicators(s){
  const done=completedStages(s),pending=sessionPendingStatus(db,s.id);
  const count=document.querySelector('#progress-count');if(count)count.textContent=String(done);
  const fill=document.querySelector('#progress-fill');if(fill)fill.style.width=`${done*25}%`;
  const pendingCount=document.querySelector('#pending-count');if(pendingCount)pendingCount.textContent=`${pending.clinicalCount} itens`;
  const adminCount=document.querySelector('#admin-pending-count');if(adminCount)adminCount.textContent=`${pending.administrativeCount} itens`;
  const mobileClinical=document.querySelector('#mobile-clinical-count');if(mobileClinical)mobileClinical.textContent=String(pending.clinicalCount);
  const mobileAdmin=document.querySelector('#mobile-admin-count');if(mobileAdmin)mobileAdmin.textContent=String(pending.administrativeCount);
  const review=document.querySelector('#review-list');if(review)review.innerHTML=reviewMarkup(s);
  const incident=document.querySelector('#incident-details');if(incident)incident.hidden=s.data.incidentStatus!=='yes';
}
function applyEncounterField(s,el){
 if(!s||s.status!=='in_progress')return false;
 try{
  if(el.name==='checkin')setIntegratedCheckin(db,s.id,el.checked);
  else s.data[el.name]=el.value;
  persist();refreshEncounterIndicators(s);
  return true;
 }catch(err){
  if(el.name==='checkin')el.checked=s.data.checkin==='yes';
  showNotice(err.message,'danger');return false;
 }
}
app.addEventListener('click',event=>{const target=event.target.closest('[data-action]');if(!target)return;if(target.dataset.action==='close-modal'&&event.target.closest('[data-stop-modal]')&&event.target!==target)return;handleAction(target);});
const searchFields={'patient-search':'search','stock-search':'stockQuery','choose-query':'chooseQuery','agenda-query':'agendaQuery','attendance-query':'attendanceQuery','catalog-query':'catalogQuery','finance-query':'financeQuery','ops-query':'opsQuery'};
const selectFilters={'agenda-status':'agendaStatus','attendance-status':'attendanceStatus','catalog-category':'catalogCategory','stock-filter':'stockFilter','finance-status':'financeStatus','finance-scope':'financeScope','ops-category':'opsFilter','ops-priority':'opsPriority','ops-deadline':'opsDeadline','report-from':'reportFrom','report-to':'reportTo','report-professional':'reportProfessional'};
app.addEventListener('input',event=>{const el=event.target;
 if(el.closest?.('form')){const feedback=document.querySelector('#form-feedback');if(feedback)feedback.hidden=true;}
 if(el.matches('[data-photo-range]')){ui.photoReveal=Math.max(0,Math.min(100,Number(el.value)||0));document.querySelector('#photo-compare')?.style.setProperty('--reveal',ui.photoReveal+'%');return;}
 if(searchFields[el.id]){if(el.id==='stock-search')ui.stockFocusId=null;ui[searchFields[el.id]]=el.value;ui.focusTarget='#'+el.id;render();return;}
 if(el.matches('[data-session-field]')){const s=session(ui.currentSessionId);if(!applyEncounterField(s,el))return;const indicator=document.querySelector('#save-indicator');if(indicator)indicator.textContent='Salvo agora neste navegador';if(el.name==='checkin'){el.parentElement.querySelector('span:last-child').textContent=el.checked?'Confirmado':'Confirmar';}}});
app.addEventListener('change',event=>{const el=event.target;
if(selectFilters[el.id]){if(el.id==='stock-filter')ui.stockFocusId=null;ui[selectFilters[el.id]]=el.value;render();return;}
if(el.id==='fin-month'){ui.financeMonth=/^\d{4}-(0[1-9]|1[0-2])$/.test(el.value)?el.value:todayISO().slice(0,7);render();return;}
if(el.id==='stock-purchase-credit'){
 const fields=el.closest('form')?.querySelector('#stock-credit-fields');
 if(fields){fields.hidden=!el.checked;fields.disabled=!el.checked;}
 return;
}
if(el.id==='photo-form-patient'||el.id==='photo-form-session'){
 const form=el.closest('form'),sessions=form?.querySelector('#photo-form-session');
 if(!sessions)return;
 if(el.id==='photo-form-patient')sessions.innerHTML='<option value="">Comparativo geral da paciente</option>'+db.sessions.filter(s=>s.patientId===el.value).map(s=>'<option value="'+esc(s.id)+'">'+esc(s.service)+' · '+esc(s.date)+'</option>').join('');
 const linked=db.sessions.find(s=>s.id===sessions.value&&s.patientId===form.querySelector('[name="patientId"]')?.value);
 const procedure=form.querySelector('[name="procedureId"]'),selected=db.procedures.find(p=>p.active&&p.name===linked?.data?.procedure)||db.procedures.find(p=>p.active&&p.name===linked?.service);
 if(selected&&procedure)procedure.value=selected.id;
 return;
}
if(el.id==='stock-receive-product'){
 const product=db.products.find(x=>x.id===el.value);
 const amount=app.querySelector('#stock-receive-unit-cost');
 if(product&&amount)amount.value=(product.costCents/100).toFixed(2).replace('.',',');
 return;
}
if(el.id==='fin-charge-procedure'){
 const p=db.procedures.find(x=>x.id===el.value),input=app.querySelector('#fin-charge-amount');
 if(input)input.value=((p?.priceCents||0)/100).toFixed(2).replace('.',',');return;
}
if(el.id==='admin-schedule-select'){ui.adminSelectedPro=el.value;render();return;}
if(el.id==='stock-sale-patient'){ui.stockSalePatientId=el.value;render();return;}
if(['ops-appointment-date','ops-appointment-prof','ops-appointment-duration','ops-appointment-room'].includes(el.id)){
 const form=el.closest('form'),picker=form?.querySelector('#ops-appointment-time');if(picker){
 const date=form.querySelector('[name="date"]').value,professionalId=form.querySelector('[name="professionalId"]').value;
 const duration=Number(form.querySelector('[name="duration"]').value),previous=picker.value;
 const request=db.portalRequests.find(x=>x.id===ui.opsRequestId);
 const roomId=form.querySelector('[name="roomId"]')?.value||null;
 const slots=availableSlots(db,{date,professionalId,patientId:request?.patientId,duration,service:request?.requestedService,roomId});
 picker.innerHTML=agendaTimeOptions(slots,previous,esc);
 }
 return;
}
if(el.id==='portal-patient-selector'||el.id==='portal-team-patient'){
 ui.portalPatientId=el.value;render();return;
}
if(el.id==='doc-generate-patient'||el.id==='doc-generate-session'){
 const form=el.closest('form'),selector=form?.querySelector('#doc-generate-session');
 if(selector&&el.id==='doc-generate-patient'){
  selector.innerHTML='<option value="">Documento geral — sem vínculo com atendimento</option>'+
   db.sessions.filter(s=>s.patientId===el.value).map(s=>
   '<option value="'+esc(s.id)+'">'+esc(s.service)+' · '+esc(s.date)+
   ' · '+(s.status==='completed'?'Concluído':'Em andamento')+'</option>').join('');
 }
 if(form&&selector){
  const linked=db.sessions.find(s=>s.id===selector.value&&s.patientId===form.querySelector('[name="patientId"]')?.value);
  const procedures=form.querySelector('[name="procedureId"]');
  if(procedures){const previous=procedures.value;procedures.innerHTML=documentProcedureOptions(db,linked,esc);
   if([...procedures.options].some(o=>o.value===previous))procedures.value=previous;}
  const professional=form.querySelector('[name="professional"]');
  if(professional&&linked)professional.value=linked.professionalName||db.professionals.find(p=>p.id===linked.professionalId)?.name||'';
 }
 return;
}
if(el.id==='doc-patient-select'){ui.docPatientId=el.value;ui.docSelectedId=null;render();return;}
if(el.id==='doc-file-camera'||el.id==='doc-file-upload'){const files=[...(el.files||[])];addDocFiles(files);el.value='';return;}
if(el.id==='agenda-date'){ui.agendaDate=el.value||todayISO();render();return;}if(el.id==='agenda-pro-filter'){ui.agendaProf=el.value;render();return;}
if(['agenda-form-date','agenda-form-professional','agenda-form-duration','agenda-form-service','agenda-form-room','agenda-form-patient'].includes(el.id)){
 const form=el.closest('form'),picker=form?.querySelector('#agenda-form-time');
 if(!picker)return;
 const date=form.querySelector('[name="date"]').value,professionalId=form.querySelector('[name="professionalId"]').value;
 const durationInput=form.querySelector('[name="duration"]'),previous=picker.value,services=form.querySelector('#agenda-form-service');
 const choices=agendaServices(db,professionalId);
 if(el.id==='agenda-form-professional'&&services){
  const prev=services.value;
  services.innerHTML='<option value="" disabled '+(!choices.some(p=>p.name===prev)?'selected':'')+'>Selecione um procedimento</option>'+choices.map(p=>'<option value="'+esc(p.name)+'" '+(p.name===prev?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 }
 if(el.id==='agenda-form-service'&&services)durationInput.value=String(agendaDuration(choices.find(p=>p.name===services.value)));
 const roomId=form.querySelector('[name="roomId"]')?.value||null,service=services?.value||null,patientId=form.querySelector('[name="patientId"]')?.value||null;
 const slots=agendaSlotCandidates(db,{date,professionalId,patientId,duration:durationInput.value,service,roomId});
 picker.innerHTML=agendaTimeOptions(slots,previous,esc);
 const hint=form.querySelector('#agenda-time-hint');if(hint)hint.textContent=slots.length?(previous&&!slots.includes(previous)?'Horário anterior indisponível. Escolha outro.':slots.length+' horário(s) disponível(is).'):'Ajuste os campos para encontrar horários.';
 return;
}if(el.id==='photo-patient-select'){ui.photoPatientId=el.value;ui.photoSelectedId=null;ui.photoReveal=50;render();return;}if(el.matches('[data-session-field]')){const s=session(ui.currentSessionId);applyEncounterField(s,el);}});
app.addEventListener('submit',event=>{const form=event.target;event.preventDefault();const d=Object.fromEntries(new FormData(form));
if(form.id==='doc-generate-form'){
 try{
  const doc=generateDemoDocument(db,{...d,sessionId:d.sessionId||null});
  db.generatedDocuments.unshift(doc);ui.docPatientId=doc.patientId;ui.docSelectedId=doc.id;ui.modal=null;persist();
  if(ui.page==='patient-detail'&&ui.patientId===doc.patientId){ui.patientTab='documents';render();}else route('documents');
  showNotice('Termo personalizado gerado. Assinaturas em todas as páginas.');
 }catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='doc-template-form'){
 try{const name=String(d.name||'').trim(),body=String(d.body||''),id=form.dataset.templateId;
 if(name.length<4||body.length<50||body.length>20000)throw Error('Informe nome e texto válido de 50 a 20.000 caracteres.');
 const existing=db.documentTemplates.find(x=>x.id===id);
 if(existing){Object.assign(existing,{name,kind:d.kind,mandatory:d.mandatory==='yes',body});}
 else db.documentTemplates.push({id:'CUSTOM-'+(crypto.randomUUID?.()||Date.now()),name,kind:d.kind,mandatory:d.mandatory==='yes',body});
 ui.modal=null;persist();render();showNotice('Modelo de documento atualizado.');}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='photo-pair-form'){try{const entry=createDemoPhotoPair(db,d);db.photoPairs.unshift(entry);ui.photoSelectedId=entry.id;ui.photoReveal=50;ui.photoPatientId=entry.patientId;ui.modal=null;persist();if(ui.page==='patient-detail'&&ui.patientId===entry.patientId){ui.patientTab='photos';render();}else{route('gallery');}showNotice('Comparativo ilustrativo salvo.');}catch(err){showNotice(err.message,'danger');}return;}
if(form.id==='portal-anamnesis-form'){
 try{if(ui.page!=='portal'||ui.portalMode!=='patient')throw Error('Abra o formulário no portal da paciente.');
 const answers={};for(const [key,value] of Object.entries(d))if(key.startsWith('ans:'))answers[key.slice(4)]=value;
 const send=event.submitter?.value==='send';
 if(send)submitPortalAnamnesis(db,ui.portalPatientId,d.requestId,answers);else savePortalAnamnesisDraft(db,ui.portalPatientId,d.requestId,answers);
 persist();render();showNotice(send?'Formulário enviado à clínica fictícia.':'Rascunho salvo neste navegador.');}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='anamnesis-document-form'){
 try{if(ui.page!=='patient-detail')throw Error('Abra a ficha da paciente.');
 const doc=generateAnamnesisDocument(db,{patientId:ui.patientId,professionalId:d.professionalId});
 ui.modal=null;ui.patientTab='documents';ui.docPatientId=doc.patientId;ui.docSelectedId=doc.id;persist();render();showNotice('Anamnese gerada. Imprima e anexe o documento assinado.');}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='anamnesis-form'){try{const answers={};for(const [key,value] of Object.entries(d))if(key.startsWith('ans:'))answers[key.slice(4)]=value;saveAnamnesis(db,ui.patientId,answers);persist();render();showNotice('Anamnese fictícia salva.');}catch(err){showNotice(err.message,'danger');}return;}
if(form.id==='anamnesis-question-form'){try{db.anamnesisTemplate.push(makeAnamnesisQuestion(db,d));persist();ui.modal=null;render();showNotice('Pergunta adicionada à anamnese.');}catch(err){showNotice(err.message,'danger');}return;}
if(form.id==='new-procedure-form'){try{const proc=createDemoProcedure(db,d);proc.priceCents=centsOf(d.price);db.procedures.push(proc);persist();route('catalog');showNotice('Procedimento salvo na demonstração.');}catch(err){showNotice(err.message,'danger');}return;}
if(form.id==='new-plan-form'){try{const plan=createDemoPlan(db,{...d,patientId:ui.patientId});db.treatmentPlans.push(plan);persist();ui.patientTab='plans';route('patient-detail',{keepPatientContext:true});showNotice('Plano de tratamento criado.');}catch(err){showNotice(err.message,'danger');}return;}
if(form.id==='pause-form'){const s=session(ui.currentSessionId);if(!s||s.status!=='in_progress')return;const reason=String(d.reason||'').trim();if(reason.length<4){showNotice('Informe um motivo para a pausa.','danger');return;}s.status='paused';s.pausedAt=new Date().toISOString();s.pausedReason=reason;s.events.push({type:'paused',details:reason,at:s.pausedAt});persist();ui.modal=null;render();showNotice('Atendimento pausado.');return;}
if(form.id==='new-patient-form'){const name=String(d.name||'').trim();if(name.length<3){showNotice('Informe o nome completo da paciente.','danger');return;}const patientNew={id:`P-${Date.now()}`,name,phone:String(d.phone||'').trim(),email:String(d.email||'').trim(),createdAt:todayISO(),tag:'Novo cadastro',color:['sand','rose','mint','lilac'][db.patients.length%4]};db.patients.push(patientNew);persist();ui.search='';openPatientDetail(patientNew.id);showNotice('Paciente cadastrada na demonstração.');}
if(form.id==='comm-template-form'){
 try{updateCommunicationTemplate(db,d);ui.modal=null;persist();render();showNotice('Modelo de mensagem atualizado.');}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='fin-charge-form'){
 try{const charge=addProcedureCharge(db,{...d,quantity:Number(d.quantity)});ui.modal=null;persist();render();showNotice('Valor efetivamente cobrado registrado: '+brl(charge.totalCents));}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='fin-payment-form'){
 try{const pay=recordPayment(db,d);ui.modal=null;persist();render();showNotice('Recebimento fictício lançado: '+brl(pay.amountCents));}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='fin-expense-form'){
 try{
 const clone={...db,financeExpenses:[...db.financeExpenses],financePlans:[...db.financePlans]};
 const expense=addFinanceExpense(clone,{...d,productId:d.productId||null});
 if(Number(d.installments)>1)createInstallmentPlan(clone,{kind:'expense',referenceId:expense.id,installments:d.installments,firstDueDate:d.dueDate});
 db.financeExpenses=clone.financeExpenses;db.financePlans=clone.financePlans;
 ui.modal=null;persist();render();showNotice(Number(d.installments)>1?'Conta parcelada cadastrada.':'Conta a pagar cadastrada.');
}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='fin-plan-form'){
 try{const plan=d.planId?replaceInstallmentPlan(db,d.planId,d):createInstallmentPlan(db,d);
 ui.financePlanBack=ui.page==='encounter'?{sessionId:ui.currentSessionId}:ui.financePlanBack||(ui.page==='finance'?{tab:ui.financeTab}:null);ui.financePlanFocus=plan.id;ui.finPlanId=null;ui.modal=null;ui.financeTab='agreements';persist();route('finance');
 showNotice('Acordo fictício criado: '+plan.installments.length+' parcela(s), sem juros.');}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='fin-expense-payment-form'){
 try{const item=recordExpensePayment(db,d);ui.modal=null;persist();render();
 showNotice('Pagamento ao fornecedor registrado e abatido do saldo: '+brl(item.amountCents));}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='fin-price-form'){
 try{const p=setProcedurePrice(db,d.procedureId,d.price);ui.modal=null;persist();render();showNotice('Preço padrão atualizado: '+brl(p.priceCents));}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='admin-professional-form'){
 try{
 const procedureIds=[...form.querySelectorAll('input[name="procedureIds"]:checked')].map(x=>x.value);
 const data={...d,procedureIds,active:d.active!=='no'};
 const p=ui.adminEditId?updateProfessional(db,ui.adminEditId,data):addProfessional(db,data);
 ui.adminSelectedPro=p.id;ui.adminEditId=null;ui.modal=null;persist();render();showNotice('Profissional fictícia salva.');
 }catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='admin-schedule-form'){
 try{
 const rows=Array.from({length:7},(_,day)=>({
  day,active:!!form.querySelector('[name="day_'+day+'_active"]')?.checked,
  start:d['day_'+day+'_start'],end:d['day_'+day+'_end'],
  breakStart:d['day_'+day+'_breakStart'],breakEnd:d['day_'+day+'_breakEnd']
 }));
 updateProfessionalSchedule(db,ui.adminEditId,rows,{today:todayISO()});
 ui.modal=null;ui.adminEditId=null;persist();render();showNotice('Nova escala aplicada à agenda.');
 }catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='admin-room-form'){
 try{
 const data={...d,active:d.active!=='no'};
 if(ui.adminEditId)updateRoom(db,ui.adminEditId,data);else addRoom(db,data);
 ui.adminEditId=null;ui.modal=null;persist();render();showNotice('Sala de demonstração salva.');
 }catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='admin-staff-form'){
 try{addStaffMember(db,d);ui.modal=null;persist();render();showNotice('Pessoa fictícia cadastrada — nenhum login foi criado.');}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='admin-settings-form'){
 try{updateClinicSettings(db,{...d,requireRoom:d.requireRoom==='yes'});ui.modal=null;persist();render();showNotice('Configurações salvas neste navegador.');}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='ops-appointment-form'){
 try{const appointment=completeAppointmentRequest(db,{...d,duration:Number(d.duration)});ui.opsRequestId=null;ui.modal=null;ui.agendaDate=appointment.date;persist();render();showNotice('Horário confirmado pela equipe e liberado no portal fictício.');}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='ops-product-form'){
 try{const sale=completeProductRequest(db,{requestId:d.requestId,confirmDelivery:d.confirmDelivery==='yes'},todayISO());
 ui.opsRequestId=null;ui.modal=null;persist();render();showNotice('Entrega e venda fictícias registradas: '+brl(sale.totalCents));}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='portal-guidance-form'){
 try{publishPortalGuidance(db,d);persist();render();showNotice('Orientação fictícia compartilhada com a paciente.');}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='portal-product-form'){
 try{submitPortalProductRequest(db,{...d,quantity:Number(d.quantity)},todayISO());persist();ui.modal=null;ui.portalTab='requests';render();showNotice('Solicitação enviada à clínica (demonstração).');}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='portal-appointment-form'){
 try{submitPortalAppointmentRequest(db,{...d,preferredDate:d.preferredDate},todayISO());persist();ui.modal=null;ui.portalTab='requests';render();showNotice('Pedido de agendamento enviado para análise da clínica.');}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='stock-product-form'){
 try{addDemoProduct(db,d);persist();ui.modal=null;render();showNotice('Produto fictício cadastrado.');}catch(err){showNotice(err.message,'danger');}
 return;
}
if(form.id==='stock-receive-form'){
 try{
 let message;
 if(d.purchaseOnCredit==='yes'){
  const purchase=createSupplierStockPurchase(db,d);
  message='Entrada e compra parcelada registradas: '+brl(purchase.expense.amountCents);
 }else{
  receiveStock(db,d);message='Entrada de lote registrada.';
 }
 ui.stockPurchaseMode=false;persist();ui.modal=null;render();showNotice(message);
}catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='stock-consume-form'){
 try{const sessionId=form.querySelector('[name="sessionId"]')?.value||null;
 const out=recordConsumption(db,{...d,quantity:Number(d.quantity),sessionId:sessionId||null},todayISO());
 persist();ui.modal=null;render();showNotice('Consumo registrado. Custo '+brl(out.totalCostCents));
 }catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='stock-transfer-form'){
 try{transferStock(db,d,todayISO());persist();ui.modal=null;render();showNotice('Estoque transferido entre setores.');}
 catch(err){showNotice(err.message,'danger');}return;
}
if(form.id==='agenda-block-form'){try{addAgendaBlock(db,d);persist();ui.modal=null;render();showNotice('Horário bloqueado na demonstração.');}catch(err){showNotice(err.message,'danger');}return;}
if(form.id==='new-appointment-form'){try{const a=createAppointment(db,{...d,duration:Number(d.duration)});db.appointments.push(a);ui.agendaDate=a.date;ui.agendaPrefill=null;ui.modal=null;persist();route('agenda');showNotice((a.kind==='return'?'Retorno':'Agendamento')+' criado na demonstração.');}catch(err){showNotice(err.message,'danger');}return;}
});

window.addEventListener('keydown',event=>{if(event.key!=='Escape')return;if(ui.modal){closeCurrentModal();}else if(ui.mobileMenu){ui.mobileMenu=false;ui.focusTarget='.menu-toggle';render();}});
render();
if('serviceWorker' in navigator&&['localhost','127.0.0.1'].includes(location.hostname))navigator.serviceWorker.register('./sw.js').catch(()=>{});
