import test from 'node:test';
import assert from 'node:assert/strict';
import {seedDemo,createSession} from '../src/domain.js';
import {ensureDemoCommunications,communicationsOutbox,previewCommunication,
 updateCommunicationTemplate,markCommunication,communicationStats} from '../src/communications-demo.js';
const setup=()=>ensureDemoCommunications(seedDemo(new Date('2026-12-30T12:00:00Z')));
test('agenda futura gera confirmação e lembrete separados, sem enviar nada',()=>{
 const db=setup();const list=communicationsOutbox(db,{today:'2026-12-30'});
 assert.ok(list.some(x=>x.kind==='confirmation'));
 assert.ok(list.some(x=>x.kind==='reminder'));
 assert.equal(db.communicationLog.length,0);
});
test('cancelamento remove sugestões e não envia comunicação automática',()=>{
 const db=setup();db.appointments.forEach(a=>a.status='cancelled');
 assert.equal(communicationsOutbox(db,{today:'2026-12-30'}).length,0);
});
test('texto personalizado usa apenas campos previstos e não revela notas clínicas',()=>{
 const db=setup(),s=createSession('P-1001','Peeling','2026-12-30','A-CLINICAL');
 s.status='completed';s.data.followup='2027-01-10';s.completedAt=new Date().toISOString();s.data.assessment='DADO CLÍNICO PRIVADO';
 db.sessions.push(s);
 const msg=communicationsOutbox(db,{today:'2026-12-30'}).find(x=>x.kind==='return');
 assert.ok(msg);
 const text=previewCommunication(db,msg);
 assert.ok(text.includes('Marina'));assert.equal(text.includes('DADO CLÍNICO PRIVADO'),false);
});
test('copiar não equivale a enviar, e status enviado exige ação explícita',()=>{
 const db=setup(),entry=communicationsOutbox(db,{today:'2026-12-30'})[0];
 markCommunication(db,{messageId:entry.id,status:'copied'},'2026-12-30');
 assert.equal(communicationsOutbox(db,{today:'2026-12-30'}).find(x=>x.id===entry.id).status,'copied');
 assert.equal(communicationStats(db,'2026-12-30').sent,0);
 markCommunication(db,{messageId:entry.id,status:'sent_manual'},'2026-12-30');
 assert.equal(communicationStats(db,'2026-12-30').sent,1);
});
test('alteração de modelo é persistida na demonstração, sem disparo',()=>{
 const db=setup(),tpl=db.communicationTemplates[0];
 updateCommunicationTemplate(db,{templateId:tpl.id,name:'Aviso personalizado',body:'Olá, {{paciente}}! Seu horário está confirmado para {{data}}.'});
 const msg=communicationsOutbox(db,{today:'2026-12-30'}).find(x=>x.kind==='confirmation');
 assert.ok(previewCommunication(db,msg).startsWith('Olá,'));
 assert.equal(db.communicationLog.length,0);
});
test('recarregar não reinicializa modelos editados nem marca mensagens como enviadas',()=>{
 const db=setup();db.communicationTemplates=[];db.communicationLog=[];
 const again=ensureDemoCommunications(db);assert.equal(again.communicationTemplates.length,0);
 assert.equal(again.communicationLog.length,0);
});
test('mensagem pertence ao paciente do agendamento e não exibe contatos de outros',()=>{
 const db=setup();const msgs=communicationsOutbox(db,{today:'2026-12-30'});
 for(const msg of msgs){assert.equal(msg.patientName,db.patients.find(p=>p.id===msg.patientId)?.name);}
});
