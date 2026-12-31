// Gera uma demonstração HTML autocontida a partir das mesmas fontes da aplicação modular.
// O protótipo não usa dependências de build; o verificador impede módulos faltantes ou
// importações/exportações não tratadas e mantém o preview sincronizado no CI.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname,basename} from 'node:path';
import {Script} from 'node:vm';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=path=>readFileSync(resolve(root,path),'utf8');
const entry=read('src/app.js');
const imports=source=>[...source.matchAll(/^import\s+[\s\S]*?\sfrom\s+['"]\.\/([^'"]+)['"];\s*$/gm)].map(x=>x[1]);
const modules=[...new Set(imports(entry)),'app.js'];
for(const name of modules){
 for(const dep of imports(read('src/'+name)))
  if(!modules.includes(dep))throw new Error('Módulo ausente do bundle: '+name+' → '+dep);
}
function inlineModule(name){
 let src=read('src/'+name).replace(/^import\s+[\s\S]*?\sfrom\s+['"]\.\/[^'"]+['"];\s*$/gm,'').replace(/^export\s+(?=(?:async\s+)?function\b|const\b|class\b)/gm,'').trim();
 if(/^\s*(?:import|export)\s/m.test(src))throw new Error('Importação/exportação não tratada: '+name);
 if(name==='app.js')src=src.replace(/if\('serviceWorker' in navigator[^\n]+/,'// A prévia independente não instala service worker.');
 return '// Fonte: '+name+'\n'+src;
}
const script=modules.map(inlineModule).join('\n\n');
new Script(script,{filename:'preview.html:script'});
let html=read('index.html');
html=html.replace(/\s*<link\s+rel="manifest"[^>]*>/g,'').replace(/\s*<link\s+rel="icon"[^>]*>/g,'');
html=html.replace(/<link\s+rel="stylesheet"\s+href="\.\/([^"]+)"([^>]*)\/>/g,(_,name,extra)=>{
 const media=extra.match(/media="([^"]+)"/)?.[1];
 return '<style'+(media?' media="'+media+'"':'')+'>\n/* '+basename(name)+' */\n'+read(name)+'\n</style>';
});
html=html.replace('<script type="module" src="./src/app.js"></script>',()=>'<script>\n'+script.replace(/<\/script/gi,'<\\/script')+'\n</script>');
const notice='<!-- Prévia gerada por scripts/build-preview.mjs; não editar manualmente. -->';
html=html.replace('<!doctype html>','<!doctype html>\n'+notice);
if(process.argv.includes('--check')){
 if(html!==read('preview.html'))throw new Error('preview.html desatualizado. Execute npm run build:preview.');
 console.log('Prévia HTML sincronizada com as fontes e sintaxe válida.');
}else{writeFileSync(resolve(root,'preview.html'),html);console.log('preview.html gerado: '+Buffer.byteLength(html)+' bytes');}
