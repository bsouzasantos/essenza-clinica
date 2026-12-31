// Gera uma demonstração HTML autocontida a partir das mesmas fontes da aplicação modular.
// O protótipo não usa dependências de build; o verificador impede módulos faltantes ou
// importações/exportações não tratadas e mantém o preview sincronizado no CI.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname,basename} from 'node:path';
import {Script} from 'node:vm';
import {discoverModules,localImportPattern,projectAssets} from './project-assets.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=path=>readFileSync(resolve(root,path),'utf8');
const modules=discoverModules(root);
function inlineModule(name){
 let src=read(name).replace(localImportPattern(),'').replace(/^export\s+(?=(?:async\s+)?function\b|const\b|class\b)/gm,'').trim();
 if(/^\s*(?:import|export)\s/m.test(src))throw new Error('Importação/exportação não tratada: '+name);
 return '// Fonte: '+name+'\n'+src;
}
const script=modules.map(inlineModule).join('\n\n');
new Script(script,{filename:'preview.html:script'});
let html=read('index.html').replace('<html lang="pt-BR">','<html lang="pt-BR" data-preview="true">');
html=html.replace(/\s*<link\s+rel="manifest"[^>]*>/g,'').replace(/\s*<link\s+rel="(?:icon|apple-touch-icon)"[^>]*>/g,'').replace(/\s*<meta\s+name="apple-mobile-web-app-capable"[^>]*>/g,'');
html=html.replace(/<link\s+rel="stylesheet"\s+href="\.\/([^"]+)"([^>]*)\/>/g,(_,name,extra)=>{
 const media=extra.match(/media="([^"]+)"/)?.[1];
 return '<style'+(media?' media="'+media+'"':'')+'>\n/* '+basename(name)+' */\n'+read(name)+'\n</style>';
});
html=html.replace('<script type="module" src="./src/app.js"></script>',()=>'<script>\n'+script.replace(/<\/script/gi,'<\\/script')+'\n</script>');
const notice='<!-- Prévia gerada por scripts/build-preview.mjs; não editar manualmente. -->';
html=html.replace('<!doctype html>','<!doctype html>\n'+notice);
const version=JSON.parse(read('package.json')).version;
const cacheVersion='essenza-demo-v'+version.replace(/^0\./,'').replaceAll('.','-');
const worker=read('sw.js');
const generatedWorker=worker.replace(/^const CACHE=.*;$/m,"const CACHE='"+cacheVersion+"';")
 .replace(/^const ASSETS=.*;$/m,'const ASSETS='+JSON.stringify(projectAssets(root,modules))+';');
if(process.argv.includes('--check')){
 if(html!==read('preview.html'))throw new Error('preview.html desatualizado. Execute npm run build:preview.');
 if(generatedWorker!==worker)throw new Error('Cache offline desatualizado. Execute npm run build:preview.');
 console.log('Prévia HTML e lista de cache sincronizadas com as fontes.');
}else{
 writeFileSync(resolve(root,'preview.html'),html);
 writeFileSync(resolve(root,'sw.js'),generatedWorker);
 console.log('preview.html e cache gerados: '+Buffer.byteLength(html)+' bytes');
}
