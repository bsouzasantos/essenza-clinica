// Servidor local/preview sem dependências. Publica só o shell estático e seus recursos.
import {createServer} from 'node:http';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,extname,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {deployFiles} from './build-deploy.mjs';
const project=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);
function arg(name,fallback){
 const equals=args.find(x=>x.startsWith(name+'='));
 if(equals)return equals.slice(name.length+1);
 const i=args.indexOf(name);
 return i>=0&&args[i+1]&&!args[i+1].startsWith('--')?args[i+1]:fallback;
}
const dist=args.includes('--dist');
const root=dist?resolve(project,'dist'):project;
if(!existsSync(resolve(root,'index.html')))throw Error('Execute npm run build antes de abrir o preview.');
const allowed=new Set(deployFiles(root));
if(!dist&&existsSync(resolve(root,'preview.html')))allowed.add('preview.html');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'};
const host=arg('--host',args.includes('--host')?'0.0.0.0':process.env.HOST||'127.0.0.1');
const port=Number(arg('--port',process.env.PORT||'4173'));
if(!Number.isInteger(port)||port<0||port>65535)throw Error('Porta inválida.');
const server=createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});return res.end();}
 let path;
 try{path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'')||'index.html';}catch{res.writeHead(400);return res.end();}
 if(!allowed.has(path)){res.writeHead(404);return res.end('Não encontrado');}
 try{
  const data=readFileSync(resolve(root,path));
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Content-Length':data.length});
  return res.end(req.method==='HEAD'?undefined:data);
 }catch{res.writeHead(500);return res.end('Recurso indisponível');}
});
server.listen(port,host,()=>console.log('Essenza ('+(dist?'build':'dev')+'): http://'+host+':'+server.address().port));
