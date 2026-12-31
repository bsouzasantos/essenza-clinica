// Empacotamento estático de Essenza: sem bundler, serviços externos ou dependências novas.
import {copyFileSync,mkdirSync,rmSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {projectAssets} from './project-assets.mjs';
export function deployFiles(root){
 return [...new Set([...projectAssets(root).filter(x=>x!=='./').map(x=>x.slice(2)),'sw.js'])].sort();
}
export function buildDeploy(root,out=resolve(root,'dist')){
 if(resolve(root)===resolve(out))throw Error('A saída do build deve ser distinta do código-fonte.');
 const files=deployFiles(root);
 // A saída padrão é o dist descartável. A lista só contém recursos locais já validados.
 rmSync(out,{recursive:true,force:true});
 mkdirSync(out,{recursive:true});
 for(const path of files){
  const dest=resolve(out,path);
  mkdirSync(dirname(dest),{recursive:true});copyFileSync(resolve(root,path),dest);
 }
 return files;
}
const script=fileURLToPath(import.meta.url);
if(process.argv[1]&&resolve(process.argv[1])===script){
 const root=resolve(dirname(script),'..');
 console.log('Build estático: '+buildDeploy(root).length+' arquivos em dist/.');
}
