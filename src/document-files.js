// IndexedDB somente no aparelho; não é uma base clínica remota.
const DATABASE='essenza-demo-doc-files-v8', STORE='blobs';
function connect(){
 return new Promise((resolve,reject)=>{
  if(typeof indexedDB==='undefined'){reject(new Error('Armazenamento local de arquivos indisponível.'));return;}
  const request=indexedDB.open(DATABASE,1);
  request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE,{keyPath:'id'});};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error||new Error('Falha ao abrir armazenamento.'));
 });
}
export async function saveDocumentFiles(documentId,files){
 const db=await connect(),records=[];
 for(const file of files){
  const id='F-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2,10));
  records.push({id,documentId,name:file.name,mimeType:file.type,size:file.size,
    blob:file,addedAt:new Date().toISOString()});
 }
 try{
  await new Promise((resolve,reject)=>{
   const transaction=db.transaction(STORE,'readwrite');
   transaction.oncomplete=resolve;transaction.onerror=()=>reject(transaction.error||new Error('Falha ao armazenar arquivo.'));
   for(const record of records)transaction.objectStore(STORE).put(record);
  });
  return records.map(({blob,...rest})=>rest);
 }finally{db.close();}
}
export async function getDocumentFile(id){
 const db=await connect();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,'readonly'),request=tx.objectStore(STORE).get(id);
  request.onsuccess=()=>resolve(request.result||null);
  request.onerror=()=>reject(request.error||new Error('Arquivo não localizado.'));
 });}finally{db.close();}
}
export async function createSampleScans(count){
 if(!Number.isInteger(count)||count<1||count>12)throw new Error('Número inválido de páginas.');
 const docs=[];
 for(let i=0;i<count;i++){
  const c=document.createElement('canvas');c.width=900;c.height=1240;
  const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,900,1240);
  ctx.fillStyle='#27463b';ctx.font='bold 26px sans-serif';ctx.fillText('ESSENZA · DIGITALIZAÇÃO FICTÍCIA',70,105);
  ctx.fillStyle='#879c8a';ctx.font='17px sans-serif';ctx.fillText('PÁGINA '+(i+1)+' DE '+count+' — EXEMPLO SEM VALIDADE',70,142);
  ctx.strokeStyle='#d6ded6';ctx.lineWidth=2;
  for(let y=210;y<1000;y+=45){ctx.beginPath();ctx.moveTo(70,y);ctx.lineTo(820-(y%4)*45,y);ctx.stroke();}
  ctx.fillStyle='#667f6c';ctx.font='bold 18px sans-serif';
  ctx.fillText('ASSINATURAS FÍSICAS SIMULADAS — APENAS DEMONSTRAÇÃO',70,1070);
  ctx.beginPath();ctx.moveTo(70,1135);ctx.lineTo(380,1135);ctx.moveTo(505,1135);ctx.lineTo(820,1135);ctx.stroke();
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
  docs.push(new File([blob],'pagina-ficticia-'+(i+1)+'.png',{type:'image/png'}));
 }
 return docs;
}
