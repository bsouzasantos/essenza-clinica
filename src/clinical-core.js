// Contrato de dominio Essenza V4. Adaptador em memoria: APENAS dados ficticios.
// A autenticacao real deve ser feita no backend com RLS, nunca por este objeto actor.
import {createSession, canNavigateTo, canComplete, missingRequirements, todayISO} from './domain.js';

export const CLINICAL_ROLES = Object.freeze(['admin','professional','reception','patient']);
export const ENCOUNTER_STAGES = Object.freeze(['checkin','assessment','procedure','closing']);
const WRITE_ROLES = ['admin','professional'];
const STAGE_FIELDS = Object.freeze({
  checkin:0,arrivalNote:0,goal:1,assessment:1,reviewStatus:1,
  procedure:2,technique:2,products:2,notes:2,incidentStatus:2,incidentNotes:2,
  outcome:3,instructions:3,followup:3
});
const clone = (value) => structuredClone(value);
const text = (value) => String(value ?? '').trim();
const newId = () => crypto.randomUUID();

function required(value, description, minimum=1) {
  const result=text(value);
  if (result.length < minimum) throw new Error(description+' obrigatorio(a).');
  return result;
}
function role(actor, allowed) {
  if (!actor || !text(actor.userId) || !text(actor.clinicId) || !allowed.includes(actor.role))
    throw new Error('Perfil sem permissao para esta operacao.');
}
function sameClinic(actor, item) {
  if (!item || item.clinicId !== actor.clinicId) throw new Error('Registro nao encontrado nesta clinica.');
  return item;
}
function readRole(actor, patientId) {
  role(actor, CLINICAL_ROLES);
  if (actor.role==='patient' && actor.patientId !== patientId) throw new Error('Paciente sem acesso ao registro.');
}
function event(store,visit,type,actor,details='') {
  const entry={id:newId(),clinicId:visit.clinicId,patientId:visit.patientId,visitId:visit.id,type,details,actorId:actor.userId,at:new Date().toISOString()};
  store.events.push(entry);
}
function update(store,old,changes,actor,type,details='') {
  const next={...old,...changes,version:old.version+1,updatedAt:new Date().toISOString()};
  store.visits[store.visits.findIndex(v=>v.id===old.id)]=next;
  event(store,next,type,actor,details);
  return clone(next);
}
function checkVersion(visit, expectedVersion) {
  if (!Number.isInteger(expectedVersion) || visit.version!==expectedVersion)
    throw new Error('Versao desatualizada. Recarregue o atendimento antes de gravar.');
}
export function makeClinicalRepository(seed={}) {
  const store={
    patients:clone(seed.patients||[]),procedures:clone(seed.procedures||[]),
    plans:clone(seed.plans||[]),visits:clone(seed.visits||[]),
    events:clone(seed.events||[]),sharedUpdates:clone(seed.sharedUpdates||[])
  };
  function patient(actor,id) {return sameClinic(actor,store.patients.find(x=>x.id===id));}
  function procedure(actor,id) {return sameClinic(actor,store.procedures.find(x=>x.id===id));}
  function visit(actor,id) {return sameClinic(actor,store.visits.find(x=>x.id===id));}
  return {
    // Uma referencia de desenvolvimento. Nao usar este snapshot em producao.
    demoSnapshot() {return clone(store);},
    registerPatient(actor,input) {
      role(actor,['admin','professional','reception']);
      const record={id:newId(),clinicId:actor.clinicId,name:required(input?.name,'Nome',3),
        phone:text(input?.phone),email:text(input?.email),createdAt:new Date().toISOString(),active:true};
      store.patients.push(record); return clone(record);
    },
    registerProcedure(actor,input) {
      role(actor,WRITE_ROLES);
      const duration=Number(input?.durationMinutes??60);
      if(!Number.isInteger(duration)||duration<5||duration>480)throw new Error('Duracao fora do intervalo permitido.');
      const record={id:newId(),clinicId:actor.clinicId,name:required(input?.name,'Procedimento',3),
        durationMinutes:duration,active:true,createdAt:new Date().toISOString()};
      store.procedures.push(record);return clone(record);
    },
    createPlan(actor,{patientId,title}) {
      role(actor,WRITE_ROLES);patient(actor,patientId);
      const record={id:newId(),clinicId:actor.clinicId,patientId,title:required(title,'Plano de tratamento',3),
        status:'active',createdAt:new Date().toISOString()};
      store.plans.push(record);return clone(record);
    },
    openVisit(actor,{patientId,procedureId,planId=null,date=todayISO(),appointmentId=null}) {
      role(actor,WRITE_ROLES);patient(actor,patientId);
      const proc=procedure(actor,procedureId);
      if(!proc.active)throw new Error('Procedimento inativo.');
      if(planId){const plan=sameClinic(actor,store.plans.find(x=>x.id===planId));
        if(plan.patientId!==patientId||plan.status!=='active')throw new Error('Plano nao pertence ao paciente.');}
      const id=newId(), base=createSession(patientId,proc.name,date,id);
      const record={...base,id,clinicId:actor.clinicId,procedureId,planId,appointmentId,version:0,
        createdBy:actor.userId,updatedAt:new Date().toISOString()};
      store.visits.push(record);event(store,record,'started',actor);return clone(record);
    },
    getVisit(actor,id) {
      role(actor,['admin','professional','reception']);
      const item=visit(actor,id);
      if(actor.role==='reception')return {id:item.id,patientId:item.patientId,clinicId:item.clinicId,date:item.date,status:item.status};
      return clone(item);
    },
    updateVisitData(actor,id,patch,expectedVersion) {
      role(actor,WRITE_ROLES);
      const item=visit(actor,id);checkVersion(item,expectedVersion);
      if(item.status!=='in_progress')throw new Error('Sessao nao esta em andamento.');
      if(!patch||typeof patch!=='object'||Array.isArray(patch)||Object.keys(patch).length===0)
        throw new Error('Informe um campo para gravar.');
      for(const key of Object.keys(patch)) {
        if(!(key in STAGE_FIELDS))throw new Error('Campo clinico nao permitido.');
        if(typeof patch[key]!=='string')throw new Error('Valor do campo invalido.');
      }
      const data={...item.data,...patch};
      return update(store,item,{data},actor,'changed','Campos clinicos atualizados');
    },
    navigateStage(actor,id,target,expectedVersion) {
      role(actor,WRITE_ROLES);
      const item=visit(actor,id);checkVersion(item,expectedVersion);
      if(!Number.isInteger(target)||target>item.step+1||!canNavigateTo(item,target))
        throw new Error('Etapa bloqueada por pendencias ou estado do atendimento.');
      return update(store,item,{step:target},actor,'stage','Etapa '+ENCOUNTER_STAGES[target]);
    },
    pauseVisit(actor,id,reason,expectedVersion) {
      role(actor,WRITE_ROLES);const item=visit(actor,id);checkVersion(item,expectedVersion);
      if(item.status!=='in_progress')throw new Error('Somente sessao em andamento pode ser pausada.');
      const why=required(reason,'Motivo da pausa',4);
      return update(store,item,{status:'paused',pausedAt:new Date().toISOString(),pausedReason:why},actor,'paused',why);
    },
    resumeVisit(actor,id,expectedVersion) {
      role(actor,WRITE_ROLES);const item=visit(actor,id);checkVersion(item,expectedVersion);
      if(item.status!=='paused')throw new Error('Sessao nao esta pausada.');
      return update(store,item,{status:'in_progress',pausedAt:null},actor,'resumed');
    },
    completeVisit(actor,id,expectedVersion) {
      role(actor,WRITE_ROLES);const item=visit(actor,id);checkVersion(item,expectedVersion);
      if(item.status!=='in_progress'||item.step!==3||!canComplete(item))
        throw new Error('Atendimento com pendencias: '+missingRequirements(item).join('; '));
      return update(store,item,{status:'completed',completedAt:new Date().toISOString()},actor,'completed');
    },
    publishFollowup(actor,{visitId,summary}) {
      role(actor,WRITE_ROLES);const item=visit(actor,visitId);
      if(item.status!=='completed')throw new Error('Compartilhamento somente apos a finalizacao.');
      const record={id:newId(),clinicId:item.clinicId,patientId:item.patientId,visitId:item.id,
        summary:required(summary,'Resumo para a paciente',8),publishedAt:new Date().toISOString(),publishedBy:actor.userId};
      store.sharedUpdates.push(record);event(store,item,'published',actor,'Resumo compartilhado com a paciente');
      return clone(record);
    },
    getPatientTimeline(actor,patientId) {
      readRole(actor,patientId);patient(actor,patientId);
      if(actor.role==='patient')return clone(store.sharedUpdates.filter(x=>x.clinicId===actor.clinicId&&x.patientId===patientId)
        .sort((a,b)=>a.publishedAt.localeCompare(b.publishedAt)));
      return clone(store.events.filter(x=>x.clinicId===actor.clinicId&&x.patientId===patientId)
        .sort((a,b)=>a.at.localeCompare(b.at)));
    },
    listPatients(actor) {
      role(actor,['admin','professional','reception']);
      return clone(store.patients.filter(x=>x.clinicId===actor.clinicId));
    }
  };
}
