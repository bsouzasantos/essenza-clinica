// Essenza V7. Comparativos de ILUSTRACOES ficticias, sem imagens de pacientes.
export const PHOTO_PALETTES=Object.freeze([
  {id:'sage',name:'Verde suave'},
  {id:'peach',name:'Pêssego'},
  {id:'rose',name:'Rosé'}
]);
const text=v=>String(v??'').trim();
const uuid=()=>globalThis.crypto?.randomUUID?.()||'demo-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);
const seeded=()=>[
 {id:'PH-DEMO-1',patientId:'P-1001',procedureId:'PROC-3',sessionId:null,
  title:'Evolução ilustrativa — hidratação',dateBefore:'2026-11-12',dateAfter:'2026-12-10',
  palette:'sage',notes:'Ilustrações fictícias utilizadas somente para avaliar a interface.',
  createdAt:'2026-12-10T15:00:00.000Z',shared:false},
 {id:'PH-DEMO-2',patientId:'P-1001',procedureId:'PROC-3',sessionId:null,
  title:'Comparativo ilustrativo — sessão 2',dateBefore:'2026-10-14',dateAfter:'2026-11-12',
  palette:'rose',notes:'Exemplo visual, sem fotografia clínica.',
  createdAt:'2026-11-12T12:00:00.000Z',shared:false},
 {id:'PH-DEMO-3',patientId:'P-1003',procedureId:'PROC-2',sessionId:null,
  title:'Comparativo demonstrativo — limpeza',dateBefore:'2026-11-18',dateAfter:'2026-12-05',
  palette:'peach',notes:'Paciente e imagens fictícias.',
  createdAt:'2026-12-05T10:00:00.000Z',shared:false}
];
export function ensureDemoPhotos(db){
 return {...db,photoPairs:Array.isArray(db.photoPairs)?db.photoPairs:seeded().filter(x=>(db.patients||[]).some(p=>p.id===x.patientId))};
}
export function photoPairsForPatient(db,patientId){
 return (db.photoPairs||[]).filter(x=>x.patientId===patientId)
   .sort((a,b)=>b.dateAfter.localeCompare(a.dateAfter)||b.createdAt.localeCompare(a.createdAt));
}
export function createDemoPhotoPair(db,form){
 const patientId=text(form?.patientId),procedureId=text(form?.procedureId),sessionId=text(form?.sessionId)||null;
 const title=text(form?.title),dateBefore=text(form?.dateBefore),dateAfter=text(form?.dateAfter),palette=text(form?.palette)||'sage';
 const notes=text(form?.notes);
 if(!(db.patients||[]).some(p=>p.id===patientId))throw new Error('Paciente fictícia não encontrada.');
 if(!(db.procedures||[]).some(p=>p.id===procedureId&&p.active))throw new Error('Escolha um procedimento cadastrado.');
 if(sessionId){
   const s=(db.sessions||[]).find(s=>s.id===sessionId);
   if(!s||s.patientId!==patientId)throw new Error('A sessão não pertence a esta paciente.');
 }
 if(title.length<5||title.length>120)throw new Error('Título deve ter entre 5 e 120 caracteres.');
 const ISO=/^\d{4}-\d{2}-\d{2}$/;
 if(!ISO.test(dateBefore)||!ISO.test(dateAfter)||!Number.isFinite(Date.parse(dateBefore))||!Number.isFinite(Date.parse(dateAfter))||dateAfter<dateBefore)
   throw new Error('Informe datas válidas: o depois não pode anteceder o antes.');
 if(!PHOTO_PALETTES.some(p=>p.id===palette))throw new Error('Ilustração não encontrada.');
 if(notes.length>500)throw new Error('Observação excede 500 caracteres.');
 return {id:'PH-'+uuid(),patientId,procedureId,sessionId,title,dateBefore,dateAfter,palette,notes,
   shared:false,createdAt:new Date().toISOString()};
}
export function photoTimeline(db,patientId){
 return photoPairsForPatient(db,patientId).map(x=>({id:x.id,date:x.dateAfter,title:x.title,procedureId:x.procedureId}));
}
