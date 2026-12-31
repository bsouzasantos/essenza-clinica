import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname,relative,sep} from 'node:path';
export const localImportPattern=()=>/^(?:import|export)\s+[\s\S]*?\sfrom\s+['"](\.\/[^'"]+)['"];\s*$/gm;
export function discoverModules(root,entry='src/app.js'){
 const ordered=[],visited=new Set(),active=new Set();
 function visit(path){
  if(active.has(path))throw Error('Dependência circular no preview: '+path);
  if(visited.has(path))return;
  if(!existsSync(resolve(root,path)))throw Error('Módulo ausente: '+path);
  active.add(path);
  const src=readFileSync(resolve(root,path),'utf8');
  for(const match of src.matchAll(localImportPattern())){
   const dependency=relative(root,resolve(root,dirname(path),match[1])).split(sep).join('/');
   if(dependency.startsWith('../'))throw Error('Dependência fora do projeto: '+dependency);
   visit(dependency);
  }
  active.delete(path);visited.add(path);ordered.push(path);
 }
 visit(entry);
 return ordered;
}
export function projectAssets(root,modules=discoverModules(root)){
 const html=readFileSync(resolve(root,'index.html'),'utf8');
 const linked=[...html.matchAll(/<(?:link|script)\b[^>]*?\b(?:href|src)="\.\/([^"]+)"[^>]*>/g)].map(m=>m[1]);
 const manifest=JSON.parse(readFileSync(resolve(root,'manifest.webmanifest'),'utf8'));
 const icons=(manifest.icons||[]).map(x=>x.src.replace(/^\.\//,''));
 const files=[...new Set(['index.html',...linked,...modules,...icons])];
 for(const file of files)if(!existsSync(resolve(root,file)))throw Error('Recurso ausente: '+file);
 return ['./',...files.map(file=>'./'+file)];
}
