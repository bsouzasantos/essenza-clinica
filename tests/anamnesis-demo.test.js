import test from 'node:test';
import assert from 'node:assert/strict';
import {seedDemo} from '../src/domain.js';
import {ensureDemoAnamnesis,getAnamnesisStatus,makeAnamnesisQuestion,saveAnamnesis,reviewAnamnesis} from '../src/anamnesis-demo.js';
const make=()=>ensureDemoAnamnesis(seedDemo(new Date('2026-12-29T12:00:00')));
test('anamnese inicial nao inventa historico do paciente',()=>{
 const db=make();assert.equal(db.anamnesisRecords.length,0);
 const status=getAnamnesisStatus(db,'P-1001');assert.equal(status.answered,0);
 assert.equal(status.reviewed,false);assert.ok(status.total>=4);
});
test('salva respostas ficticias por paciente',()=>{
 const db=make();saveAnamnesis(db,'P-1001',{chiefConcern:'Teste inicial',allergies:'no',medication:'no',recentProcedure:'yes'});
 assert.equal(getAnamnesisStatus(db,'P-1001').missing.length,0);
 assert.equal(getAnamnesisStatus(db,'P-1002').answered,0);
});
test('revisao exige preenchimento de obrigatorias',()=>{
 const db=make();saveAnamnesis(db,'P-1001',{chiefConcern:'Teste'});
 assert.throws(()=>reviewAnamnesis(db,'P-1001'),/obrigatorias/);
});
test('revisao exige ato explicito e perde validade apos alteracao',()=>{
 const db=make();const answers={chiefConcern:'Texto ficticio',allergies:'no',medication:'yes',recentProcedure:'no'};
 saveAnamnesis(db,'P-1001',answers);
 assert.equal(getAnamnesisStatus(db,'P-1001').reviewed,false);
 reviewAnamnesis(db,'P-1001');assert.equal(getAnamnesisStatus(db,'P-1001').reviewed,true);
 saveAnamnesis(db,'P-1001',{chiefConcern:'Descricao alterada'});
 assert.equal(getAnamnesisStatus(db,'P-1001').reviewed,false);
});
test('resposta igual nao invalida revisao existente',()=>{
 const db=make();saveAnamnesis(db,'P-1001',{chiefConcern:'Exemplo',allergies:'no',medication:'no',recentProcedure:'no'});
 const reviewed=reviewAnamnesis(db,'P-1001');
 const same=saveAnamnesis(db,'P-1001',{chiefConcern:'Exemplo'});
 assert.equal(same.version,reviewed.version);assert.equal(getAnamnesisStatus(db,'P-1001').reviewed,true);
});
test('pergunta personalizada nao e inserida duas vezes',()=>{
 const db=make();const q=makeAnamnesisQuestion(db,{label:'Pergunta demonstrativa sobre rotina?',type:'yesno',section:'Perguntas adicionais',required:'yes'});
 db.anamnesisTemplate.push(q);
 assert.throws(()=>makeAnamnesisQuestion(db,{label:q.label,type:'yesno'}),/existe/);
 assert.ok(q.id.startsWith('custom-'));assert.equal(q.required,true);
});
test('respostas sao validadas por tipo e tamanho',()=>{
 const db=make();
 assert.throws(()=>saveAnamnesis(db,'P-1001',{allergies:'invalido'}),/invalida/);
 assert.throws(()=>saveAnamnesis(db,'P-1001',{chiefConcern:'x'.repeat(1501)}),/extensa/);
});
test('adicionar nova pergunta obrigatoria invalida resultado antigo na revisao',()=>{
 const db=make();saveAnamnesis(db,'P-1001',{chiefConcern:'Ok',allergies:'no',medication:'no',recentProcedure:'no'});
 reviewAnamnesis(db,'P-1001');
 db.anamnesisTemplate.push(makeAnamnesisQuestion(db,{label:'Outra pergunta obrigatoria?',type:'yesno',required:'yes'}));
 assert.equal(getAnamnesisStatus(db,'P-1001').reviewed,false);
});
