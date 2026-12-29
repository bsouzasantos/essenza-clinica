// Essenza: catálogo, planos e linha do tempo EXCLUSIVAMENTE demonstrativos.
const DEMO_PROCEDURES=Object.freeze([
  {id:'PROC-1',name:'Avaliação estética',category:'Avaliação',duration:45,description:'Consulta inicial e definição de objetivos.',active:true},
  {id:'PROC-2',name:'Limpeza de pele',category:'Facial',duration:60,description:'Modelo de procedimento facial.',active:true},
  {id:'PROC-3',name:'Hidratação facial',category:'Facial',duration:60,description:'Sessão demonstrativa de hidratação.',active:true},
  {id:'PROC-4',name:'Peeling',category:'Facial',duration:60,description:'Procedimento registrado com avaliação profissional.',active:true},
  {id:'PROC-5',name:'Microagulhamento',category:'Facial',duration:75,description:'Ficha técnica individual por atendimento.',active:true},
  {id:'PROC-6',name:'Massagem facial',category:'Facial',duration:45,description:'Sessão com anotações e evolução.',active:true}
]);
const newDemoId=(prefix)=>prefix+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9));
const normalize=(value)=>String(value??'').trim();
export function ensureDemoCare(data){
  const db={...data};
  db.procedures=Array.isArray(data.procedures)?data.procedures:DEMO_PROCEDURES.map(x=>({...x}));
  db.treatmentPlans=Array.isArray(data.treatmentPlans)?data.treatmentPlans:
    (data.patients?.some(p=>p.id==='P-1001')?[{
      id:'PLAN-DEMO-1',patientId:'P-1001',procedureId:'PROC-3',title:'Ciclo de hidratação (fictício)',
      goal:'Avaliar a evolução de quatro sessões demonstrativas.',totalSessions:4,
      status:'active',createdAt:new Date().toISOString()
    }]:[]);
  return db;
}
export function createDemoProcedure(db,form){
  const name=normalize(form?.name),category=normalize(form?.category)||'Outros';
  const duration=Number(form?.duration);
  if(name.length<3||name.length>100)throw new Error('Informe o nome do procedimento (3 a 100 caracteres).');
  if(!Number.isInteger(duration)||duration<15||duration>480)throw new Error('A duração deve estar entre 15 e 480 minutos.');
  if(db.procedures.some(p=>p.name.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR')))
    throw new Error('Já existe um procedimento com este nome.');
  return {id:newDemoId('PROC'),name,category:category.slice(0,50),duration,
    description:normalize(form?.description).slice(0,300),active:true};
}
export function createDemoPlan(db,form){
  const patientId=normalize(form?.patientId);
  const procedureId=normalize(form?.procedureId);
  const totalSessions=Number(form?.totalSessions);
  const title=normalize(form?.title);
  if(!db.patients.some(p=>p.id===patientId))throw new Error('Paciente não encontrada.');
  if(!db.procedures.some(p=>p.id===procedureId&&p.active))throw new Error('Selecione um procedimento disponível.');
  if(title.length<3||title.length>120)throw new Error('Informe o título do plano.');
  if(!Number.isInteger(totalSessions)||totalSessions<1||totalSessions>24)
    throw new Error('Informe entre 1 e 24 sessões.');
  return {id:newDemoId('PLAN'),patientId,procedureId,title,goal:normalize(form?.goal).slice(0,500),
    totalSessions,status:'active',createdAt:new Date().toISOString()};
}
export function progressForPlan(plan,sessions=[]){
  const related=sessions.filter(s=>s.planId===plan.id&&s.patientId===plan.patientId);
  const completed=related.filter(s=>s.status==='completed').length;
  const inProgress=related.filter(s=>['in_progress','paused'].includes(s.status)).length;
  return {completed,remaining:Math.max(0,plan.totalSessions-completed),inProgress,
    percent:Math.min(100,Math.round(100*completed/Math.max(1,plan.totalSessions)))};
}
export function timelineForPatient(db,patientId){
  if(!db.patients.some(p=>p.id===patientId))return [];
  const entries=[];
  for(const plan of (db.treatmentPlans||[]).filter(p=>p.patientId===patientId)){
    entries.push({id:plan.id,type:'plan',at:plan.createdAt,title:'Plano de tratamento criado',detail:plan.title});
  }
  for(const session of (db.sessions||[]).filter(s=>s.patientId===patientId)){
    entries.push({id:session.id+'-start',type:'visit',at:session.startedAt,title:'Atendimento iniciado',detail:session.service});
    for(const [index,e] of (session.events||[]).entries()){
      if(e.type==='started')continue;
      entries.push({id:session.id+'-'+index,type:e.type,at:e.at||session.startedAt,
        title:({completed:'Atendimento concluído',paused:'Atendimento pausado',resumed:'Atendimento retomado',stage:'Etapa registrada'})[e.type]||'Atualização de atendimento',
        detail:e.details||session.service});
    }
  }
  return entries.filter(x=>!Number.isNaN(Date.parse(x.at)))
    .sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.id.localeCompare(b.id));
}
