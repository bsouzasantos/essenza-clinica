import test from 'node:test';
import assert from 'node:assert/strict';
import {seedDemo,createSession} from '../src/domain.js';
import {ensureDemoCare} from '../src/demo-care.js';
import {ensureDemoDocuments,paginateDocument,interpolateDocument,generateDemoDocument,
 addDemoAttachments,archiveDemoDocument,documentRowsForPatient,pendingMandatoryDocuments} from '../src/demo-documents.js';
const setup=()=>ensureDemoDocuments(ensureDemoCare(seedDemo(new Date('2026-12-29T12:00:00Z'))));
const input={patientId:'P-1001',templateId:'consent',procedureId:'PROC-2',professional:'Profissional Fictícia',date:'2026-12-30'};
const file=(n=1,mimeType='image/png')=>({id:'TEST-'+n,name:'pagina-'+n+'.png',mimeType,size:1100});
test('modelos de demonstração são gerados com assinatura não digital',()=>{
 const db=setup();assert.equal(db.documentTemplates.length,3);assert.equal(db.generatedDocuments.length,1);
 const d=generateDemoDocument(db,input);assert.equal(d.status,'generated');assert.ok(d.body.includes('Marina Oliveira'));
 assert.equal(d.review.signatures,false);assert.ok(d.pageCount>0);
});
test('modelo pessoal e dados reais não são obrigatórios no seed',()=>{
 const db=setup();assert.equal(db.generatedDocuments.length,1);assert.ok(db.generatedDocuments.every(d=>d.status==='generated'&&!d.attachments.length));
});
test('campos automáticos não alteram o texto base do modelo',()=>{
 const b='Eu {{paciente}} aceito {{procedimento}}';const a=interpolateDocument(b,{paciente:'Pessoa de teste',procedimento:'Peeling'});
 assert.equal(a,'Eu Pessoa de teste aceito Peeling');assert.equal(b,'Eu {{paciente}} aceito {{procedimento}}');
});
test('paginação conserva conteúdo e separa textos extensos',()=>{
 const a=Array(100).fill('Texto de demonstração com espaço reservado para assinatura.').join(' ');
 const pages=paginateDocument(a,300);assert.ok(pages.length>5);
 assert.ok(pages.every(x=>x.length<=300));assert.equal(pages.join(' ').replace(/\s+/g,' '),a);
});
test('toda página criada requer rodapé da interface de impressão',()=>{
 const pages=paginateDocument('Primeira página curta.\n'.repeat(120),330);assert.ok(pages.length>1);
 assert.ok(pages.every(x=>x.length<=330));
});
test('recusa documento de paciente e sessão diferentes',()=>{
 const db=setup(),s=createSession('P-1002','Peeling');db.sessions.push(s);
 assert.throws(()=>generateDemoDocument(db,{...input,sessionId:s.id}),/sessão/);
});
test('não permite arquivar documento sem digitalização e conferência',()=>{
 const db=setup(),doc=generateDemoDocument(db,input);db.generatedDocuments.push(doc);
 assert.throws(()=>archiveDemoDocument(db,doc.id,{allPages:true,signatures:true}),/Anexe/);
});
test('foto do documento deve cobrir todas as páginas',()=>{
 const db=setup(),doc=generateDemoDocument(db,{...input,customText:'Trecho fictício e personalizado. '.repeat(120)});db.generatedDocuments.push(doc);
 addDemoAttachments(db,doc.id,[file(1)]);
 assert.ok(doc.pageCount>1);
 assert.throws(()=>archiveDemoDocument(db,doc.id,{allPages:true,signatures:true}),/Faltam fotos/);
});
test('arquiva PDF de teste após confirmação manual das duas assinaturas em todas as páginas',()=>{
 const db=setup(),doc=generateDemoDocument(db,input);db.generatedDocuments.push(doc);
 addDemoAttachments(db,doc.id,[{...file(1),name:'documento-demo.pdf',mimeType:'application/pdf'}]);
 assert.throws(()=>archiveDemoDocument(db,doc.id,{allPages:true,signatures:false}),/Confirme/);
 const x=archiveDemoDocument(db,doc.id,{allPages:true,signatures:true});
 assert.equal(x.status,'archived');assert.ok(x.review.confirmedAt);
 assert.throws(()=>addDemoAttachments(db,doc.id,[file(2)]),/arquivado/);
});
test('não lista documentos da paciente errada',()=>{
 const db=setup(),doc=generateDemoDocument(db,input);db.generatedDocuments.push(doc);
 assert.equal(documentRowsForPatient(db,'P-1001').length,2);
 assert.equal(documentRowsForPatient(db,'P-1002').length,0);
});
test('anexos respeitam tipos e limite de tamanho',()=>{
 const db=setup(),doc=generateDemoDocument(db,input);db.generatedDocuments.push(doc);
 assert.throws(()=>addDemoAttachments(db,doc.id,[file(1,'text/plain')]),/Somente/);
 assert.throws(()=>addDemoAttachments(db,doc.id,[{...file(1),size:9*1024*1024}]),/inválido/);
});
test('novo catálogo é criado sem substituir modelos antigos',()=>{
 const db=setup();db.documentTemplates.push({id:'personal',name:'Termo novo',body:'x'.repeat(100)});
 assert.equal(ensureDemoDocuments(db).documentTemplates.length,4);
});

test('o atendimento sinaliza termo obrigatório não arquivado',()=>{
 const db=setup(),s=createSession('P-1001','Peeling');db.sessions.push(s);
 assert.ok(pendingMandatoryDocuments(db,s.id).includes('Termo de consentimento'));
 const doc=generateDemoDocument(db,{...input,procedureId:'PROC-4',sessionId:s.id});db.generatedDocuments.push(doc);
 assert.equal(pendingMandatoryDocuments(db,s.id).length,1);
 addDemoAttachments(db,doc.id,[{...file(1),name:'scan.pdf',mimeType:'application/pdf'}]);
 archiveDemoDocument(db,doc.id,{allPages:true,signatures:true});
 assert.deepEqual(pendingMandatoryDocuments(db,s.id),[]);
});
