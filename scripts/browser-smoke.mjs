// Run against the actual hosted export in an isolated browser profile.
// No production URL, user accounts, or existing dream data are used.
import {createServer} from 'node:http';
import {readFile,stat,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(process.env.PLAYWRIGHT_PACKAGE||import.meta.url);
const {chromium}=require('playwright');
const root=resolve('dist');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.wasm':'application/wasm','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.wav':'audio/wav','.mp3':'audio/mpeg'};
const server=createServer(async(req,res)=>{
 try{
   const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   let path=resolve(root,'.'+pathname);
   if(path!==root&&!path.startsWith(root+sep)){res.writeHead(403);res.end();return;}
   try{if((await stat(path)).isDirectory())path=resolve(path,'index.html');await stat(path);}
   catch{if(extname(pathname)){res.writeHead(404);res.end();return;}path=resolve(root,'index.html');}
   const bytes=await readFile(path);
   res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp','Cross-Origin-Resource-Policy':'same-origin','Cache-Control':'no-store'});
   res.end(bytes);
 }catch{res.writeHead(500);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
let browser;
let page;
const errors=[];
const step=name=>console.log('[browser smoke] '+name);
const text=(value)=>page.getByText(value,{exact:true}).filter({visible:true}).first();
const label=(value)=>page.getByLabel(value,{exact:true}).filter({visible:true}).first();
const waitText=async(value)=>text(value).waitFor({state:'visible',timeout:30000});
const capture=async(name)=>{await mkdir('browser-smoke',{recursive:true});await page.screenshot({path:'browser-smoke/'+name+'.png',fullPage:true});};
try{
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:412,height:840},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 page=await context.newPage();page.setDefaultTimeout(20000);
 page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await page.getByText('Skip',{exact:true}).or(page.getByText('Dream Map',{exact:true})).filter({visible:true}).first().waitFor({state:'visible',timeout:45000});
 if(await text('Skip').isVisible())await text('Skip').click();
 await waitText('Dream Map');
 assert.equal(await page.evaluate(()=>crossOriginIsolated),true,'SQLite isolation headers');
 step('First launch and private vault boot');
 const create=async(title,content)=>{
   await label('Record a dream').click();
   await label('Dream title').fill(title);
   await label('Dream memory').fill(content);
   await text('Save').click();
   await waitText(title);
   await page.getByText(/^oracle summary$/i).filter({visible:true}).first().waitFor();
 };
 await label('Record a dream').click();
 await label('Dream title').fill('Recovered smoke memory');
 await label('Dream memory').fill('A fictional unfinished memory for recovery testing.');
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('rem-oracle.private-draft.v1')||'null')?.title==='Recovered smoke memory');
 page.on('dialog',dialog=>dialog.accept());
 await page.reload({waitUntil:'domcontentloaded'});
 await waitText('Recovered unfinished dream');
 assert.equal(await label('Dream title').inputValue(),'Recovered smoke memory');
 await label('Dream title').fill('Browser smoke ocean');
 await label('Dream memory').fill('I walked beside the ocean and crossed a bridge over deep water. I felt peaceful as I watched the waves.');
 await text('Save').click();
 await waitText('Browser smoke ocean');
 await page.waitForFunction(()=>localStorage.getItem('rem-oracle.private-draft.v1')===null);
 step('Draft survives reload and recovery is cleared on save');
 /* original first entry is now created through recovery */
 // await create('Browser smoke ocean','I walked beside the ocean and crossed a bridge over deep water. I felt peaceful as I watched the waves.');
 await capture('reading');
 await text('How the oracle found these symbols').click();
 await text('These are word matches from your entry, not fixed meanings or proof of an interpretation.').waitFor();
 await label('Explore symbol Water').click();
 await waitText('Dream Journal');
 await page.waitForFunction(()=>document.querySelector('input[aria-label="Search the dream journal"]')?.value==='symbolid:water');
 await waitText('Browser smoke ocean');
 await text('Browser smoke ocean').click();
 await label('Locate dream on map').click();
 await waitText('Dream Map');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await label('Enter dream portal').click();
 await text('Enter now').waitFor({state:'visible'});
 await capture('portal');
 await waitText('Browser smoke ocean');
 await page.emulateMedia({reducedMotion:'reduce'});
 await label('Go back').waitFor();
 step('Create dream, inspect reading evidence and return through portal');
 await label('Go back').click();
 await waitText('Dream Map');
 await create('Browser smoke river','I crossed a bridge over deep water, walked along the river and saw the ocean again. I felt calm and peaceful.');
 await label('Locate dream on map').click();
 await waitText('Dream Map');
 await page.locator('canvas').filter({visible:true}).first().waitFor({timeout:20000});
 await capture('map');
 await text('Quiet view').click();
 await label('Zoom in').click();
 await label('Zoom out').click();
 await label('Orbit left').click();
 await label('Orbit right').click();
 await capture('quiet-map');
 await text('Show map controls').click();
 await text('Follow echo →').click();
 await label('Return to previous dream').click();
 await waitText('Browser smoke river');
 step('Echo trail forward and return');
 await text('Dream Atlas').click();
 await text('This journey').click();
 await label('Focus Browser smoke ocean').waitFor();
 await label('Focus Browser smoke river').waitFor();
 await text('Unexplored').click();
 await text('No dreams match this lens. Try another search or map view.').waitFor();
 await text('All').click();
 await label('Search map dreams').fill('smoke river mood:calm');
 await label('Focus Browser smoke river').click();
 await text('Universe Studio').click();
 await waitText('Sculpture material');
 await text('Crystal').click();
 await capture('studio');
 await text('Return to universe').click();
 step('Search Atlas and change material');
 await text('Constellations').click();
 await page.locator('canvas').filter({visible:true}).first().waitFor({timeout:20000});
 await capture('constellations');
 await label('Recentre map').click();
 await text('Journal').click();
 await waitText('Dream Journal');
 await label('Search the dream journal').fill('smoke river mood:calm');
 await waitText('Browser smoke river');
 await capture('journal');
 assert.equal(await text('Browser smoke ocean').count(),0,'journal filter');
 await text('Insights').click();
 await waitText('Dream Archaeology');await waitText('Organic Discoveries');
 await waitText('Motif Timelines');
 await label('Trace Water').click();
 await waitText('TRACE · WATER');
 await capture('motif-timeline');
 step('Journal search and insights');
 await page.reload({waitUntil:'domcontentloaded'});
 await waitText('Dream Archaeology');
 assert.ok(await text('Organic Discoveries').isVisible());
 step('Vault survives browser reload');
 await mkdir('browser-smoke',{recursive:true});await page.screenshot({path:'browser-smoke/insights.png',fullPage:true});
 assert.deepEqual(errors,[],'uncaught browser exceptions');
 step('All smoke checks passed');
}catch(e){
 await mkdir('browser-smoke',{recursive:true});
 if(page){await page.screenshot({path:'browser-smoke/failure.png',fullPage:true}).catch(()=>{});console.error('Visible page:',(await page.locator('body').innerText().catch(()=>'' )).slice(0,3500));}
 console.error('Page exceptions:',errors);throw e;
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
