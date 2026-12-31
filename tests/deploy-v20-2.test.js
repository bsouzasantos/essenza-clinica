import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readdirSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildDeploy,deployFiles} from '../scripts/build-deploy.mjs';
import {projectAssets} from '../scripts/project-assets.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const expected=deployFiles(root);
const manifest=JSON.parse(readFileSync(resolve(root,'manifest.webmanifest'),'utf8'));
test('build contém exatamente arquivos estáticos e o service worker, sem dados de trabalho',()=>{
 const out=mkdtempSync(resolve(tmpdir(),'essenza-deploy-'));
 try{
  assert.deepEqual(buildDeploy(root,out),expected);
  const paths=readdirSync(out,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>resolve(x.parentPath||x.path,x.name).slice(out.length+1)).sort();
  assert.deepEqual(paths,expected);
  for(const path of expected)assert.deepEqual(readFileSync(resolve(out,path)),readFileSync(resolve(root,path)),path);
  for(const forbidden of ['docs/','tests/','.git','package.json','scripts/','preview.html','.env'])assert.ok(!paths.some(p=>p===forbidden||p.startsWith(forbidden)),forbidden);
 }finally{rmSync(out,{recursive:true,force:true});}
});
test('build conserva links relativos, ícones e o inventário offline',()=>{
 const out=mkdtempSync(resolve(tmpdir(),'essenza-deploy-'));
 try{
  buildDeploy(root,out);
  assert.deepEqual(projectAssets(out),projectAssets(root));
  for(const icon of manifest.icons)assert.ok(expected.includes(icon.src.replace(/^\.\//,'')));
  const sw=readFileSync(resolve(out,'sw.js'),'utf8');
  const list=JSON.parse(sw.match(/^const ASSETS=(.*);$/m)[1]);
  for(const p of list.filter(x=>x!=='./'))assert.ok(expected.includes(p.slice(2)),p);
 }finally{rmSync(out,{recursive:true,force:true});}
});
test('build não substitui a árvore de fontes',()=>assert.throws(()=>buildDeploy(root,root),/distinta/));
