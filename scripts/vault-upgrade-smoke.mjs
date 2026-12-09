// Test a real version transition at one origin with the same browser profile.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat,mkdtemp,rm} from 'node:fs/promises';
import {resolve,extname,sep,join} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
const require=createRequire(process.env.PLAYWRIGHT_PACKAGE||import.meta.url);
const {chromium}=require('playwright');
assert.equal(process.argv.slice(2).length,2,'Two build directories required');
const [previous,candidate]=process.argv.slice(2).map(p=>resolve(p));
assert.ok(previous&&candidate&&previous!==candidate,'Provide two different hosted build directories');
let root=previous;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.wasm':'application/wasm','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.wav':'audio/wav','.mp3':'audio/mpeg'};
const server=createServer(async(req,res)=>{
 try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);const active=root;let path=resolve(active,'.'+pathname);
 if(path!==active&&!path.startsWith(active+sep)){res.writeHead(403);return res.end();}
 try{if((await stat(path)).isDirectory())path=resolve(path,'index.html');await stat(path);}catch{if(extname(pathname)){res.writeHead(404);return res.end();}path=resolve(active,'index.html');}
 const bytes=await readFile(path);
 res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp','Cross-Origin-Resource-Policy':'same-origin','Cache-Control':'no-store'});res.end(bytes);
 }catch{res.writeHead(500);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const profile=await mkdtemp(join(tmpdir(),'rem-oracle-upgrade-'));
let context,page;
const text=v=>page.getByText(v,{exact:true}).filter({visible:true}).first();
const label=v=>page.getByLabel(v,{exact:true}).filter({visible:true}).first();
const wait=v=>text(v).waitFor({state:'visible',timeout:60000});
async function launch(){
 context=await chromium.launchPersistentContext(profile,{headless:true,viewport:{width:412,height:840},isMobile:true,hasTouch:true,reducedMotion:'reduce',acceptDownloads:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 page=context.pages()[0]||await context.newPage();page.setDefaultTimeout(30000);
 page.on('dialog',dialog=>{console.log('[vault upgrade] browser dialog: '+dialog.message());void dialog.accept();});
 page.on('pageerror',error=>console.error('[vault upgrade] page error: '+error.message));
}
async function openApp(allowOnboarding){
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await page.getByText('Skip',{exact:true}).or(page.getByText('Dream Map',{exact:true})).filter({visible:true}).first().waitFor({state:'visible',timeout:60000});
 if(await text('Skip').isVisible()){assert.ok(allowOnboarding,'Existing profile unexpectedly returned to onboarding');await text('Skip').click();}
 await wait('Dream Map');
 assert.equal(await page.evaluate(()=>crossOriginIsolated),true);
}
async function exportVault({enableTesterPro=false}={}){
 await text('Journal').click();await wait('Dream Journal');
 await wait('Upgrade sentinel ocean');await wait('Upgrade sentinel forest');
 await wait('2 recorded dreams');
 await text('Profile').click();await text('Settings & appearance').click();
 if(enableTesterPro){
  await text('Tester: Unlock Pro').click();
  const ok=text('OK');if(await ok.isVisible())await ok.click();
 }
 const exportButton=text('Export JSON backup (audio excluded)');
 await exportButton.waitFor({state:'visible',timeout:15000});
 console.log('[vault upgrade] two journal entries verified; exporting vault');
 const [download]=await Promise.all([page.waitForEvent('download',{timeout:30000}),exportButton.click()]);
 const data=JSON.parse(await readFile(await download.path(),'utf8'));assert.ok(Array.isArray(data.dreams));return data.dreams;
}
const identity=records=>records.map(d=>({id:d.id,title:d.title,content:d.content,dreamDate:d.dreamDate,createdAt:d.createdAt,updatedAt:d.updatedAt,isLucid:Boolean(d.isLucid),isFavourite:Boolean(d.isFavourite),isPinned:Boolean(d.isPinned),audioUri:d.audioUri??null})).sort((a,b)=>a.id.localeCompare(b.id));
async function create(title,content){
 await label('Record a dream').click();await label('Dream title').fill(title);await label('Dream memory').fill(content);await text('Save').click();await wait(title);
}
async function inspect(){
 await page.goto(base+'/vault-guardian.html',{waitUntil:'domcontentloaded'});await text('Inspect local storage').click();
 await page.waitForFunction(()=>document.getElementById('result')?.textContent?.startsWith('{'));
 const report=JSON.parse(await page.locator('#result').textContent());assert.equal(report.version,2);assert.equal(report.webStorage.status,'enumerated');assert.equal(report.webStorage.privateDraftPresent,true);assert.equal(report.webStorage.privateDraftCharacters,'FICTIONAL_DRAFT_SENTINEL'.length);assert.ok(!JSON.stringify(report).includes('FICTIONAL_DRAFT_SENTINEL'),'Report must never expose draft content');assert.equal(await page.evaluate(()=>localStorage.getItem('rem-oracle.private-draft.v1')),'FICTIONAL_DRAFT_SENTINEL','Diagnostic must leave recovery draft unchanged');assert.equal(report.origin,base);assert.equal(report.opfs.status,'enumerated');assert.equal(report.opfs.truncated,false);assert.deepEqual(report.opfs.errors,[]);return report.opfs.entries.sort((a,b)=>a.path.localeCompare(b.path));
}
try{
 await launch();await openApp(true);
 await create('Upgrade sentinel ocean','Fictional dream: crossed a bridge over peaceful ocean water.');
 await label('Locate dream on map').click();await wait('Dream Map');
 await create('Upgrade sentinel forest','Fictional dream: walked through a forest under silver moonlight.');
 await label('Locate dream on map').click();await wait('Dream Map');
 const before=identity(await exportVault({enableTesterPro:true}));assert.equal(before.length,2);assert.equal(new Set(before.map(d=>d.id)).size,2);
 console.log('[vault upgrade] previous build exported two saved records');
 await context.close();context=null;
 // Establish persistence on the old version before changing any assets.
 await launch();await openApp(false);
 assert.deepEqual(identity(await exportVault()),before,'Previous release must survive its own browser restart');
 await context.close();context=null;
 console.log('[vault upgrade] previous build survived full restart');
 root=candidate;
 // The diagnostic runs before any candidate SQLite startup.
 await launch();
 await page.goto(base+'/vault-guardian.html',{waitUntil:'domcontentloaded'});
 // Synthetic legacy directory: never touch real tester data. Candidate startup must preserve it.
 await page.evaluate(async()=>{const root=await navigator.storage.getDirectory();const dir=await root.getDirectoryHandle('.ahp-vault-guardian-synthetic',{create:true});const file=await dir.getFileHandle('preserve.txt',{create:true});const writer=await file.createWritable();await writer.write('fictional legacy recovery sentinel');await writer.close();});
 await page.evaluate(()=>localStorage.setItem('rem-oracle.private-draft.v1','FICTIONAL_DRAFT_SENTINEL'));
 const first=await inspect();const second=await inspect();
 await page.evaluate(()=>localStorage.removeItem('rem-oracle.private-draft.v1'));
 assert.ok(first.some(e=>e.path==='/.ahp-vault-guardian-synthetic/preserve.txt'&&e.bytes>0),'Diagnostic must detect legacy sentinel');
 assert.deepEqual(second,first,'Diagnostic scans must not modify OPFS metadata');
 console.log('[vault upgrade] metadata scans completed without changes');
 await openApp(false);
 const after=identity(await exportVault());assert.deepEqual(after,before,'Existing narratives and record identity must survive the version upgrade');
 const legacy=await page.evaluate(async()=>{const root=await navigator.storage.getDirectory();const dir=await root.getDirectoryHandle('.ahp-vault-guardian-synthetic');return (await (await dir.getFileHandle('preserve.txt')).getFile()).text();});
 assert.equal(legacy,'fictional legacy recovery sentinel','Candidate startup must preserve the legacy directory contents');
 await context.close();context=null;
 await launch();await openApp(false);assert.deepEqual(identity(await exportVault()),before,'Vault must survive another full browser restart');
 console.log('[vault upgrade] passed: same-origin upgrade + restart retained both fictional records');
}finally{if(context)await context.close();await new Promise(r=>server.close(r));await rm(profile,{recursive:true,force:true});}
