import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const files=['sw.js',...['src','scripts'].flatMap(dir=>readdirSync(resolve(root,dir)).filter(n=>/\.(?:js|mjs)$/.test(n)).map(n=>dir+'/'+n))];
for(const file of files){
 const result=spawnSync(process.execPath,['--check',resolve(root,file)],{stdio:'inherit'});
 if(result.status!==0)process.exit(result.status||1);
}
console.log(files.length+' arquivos com sintaxe válida.');
