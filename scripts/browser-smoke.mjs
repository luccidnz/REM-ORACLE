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
const waitText=async(value)=>page.getByText(value,{exact:true}).first().waitFor({state:'visible',timeout:30000});
try{
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:412,height:840},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 page=await context.newPage();page.setDefaultTimeout(20000);
 page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await page.getByText('Skip',{exact:true}).or(page.getByText('Dream Map',{exact:true})).first().waitFor({state:'visible',timeout:45000});
 if(await page.getByText('Skip',{exact:true}).isVisible())await page.getByText('Skip',{exact:true}).click();
 await waitText('Dream Map');
 assert.equal(await page.evaluate(()=>crossOriginIsolated),true,'SQLite isolation headers');
 step('First launch and private vault boot');
 const create=async(title,content)=>{
   await page.getByLabel('Record a dream',{exact:true}).first().click();
   await page.getByLabel('Dream title',{exact:true}).fill(title);
   await page.getByLabel('Dream memory',{exact:true}).fill(content);
   await page.getByText('Save',{exact:true}).first().click();
   await waitText(title);
   await waitText('Oracle Summary');
 };
 await create('Browser smoke ocean','I walked beside the ocean and crossed a bridge over deep water. I felt peaceful as I watched the waves.');
 await page.getByText('How the oracle found these symbols',{exact:true}).click();
 await page.getByText('These are word matches from your entry, not fixed meanings or proof of an interpretation.',{exact:true}).waitFor();
 await page.getByLabel('Locate dream on map',{exact:true}).click();
 await waitText('Dream Map');
 await page.getByLabel('Enter dream portal',{exact:true}).click();
 await waitText('Browser smoke ocean');
 step('Create dream, inspect reading evidence and return through portal');
 await page.getByLabel('Go back',{exact:true}).click();
 await waitText('Dream Map');
 await create('Browser smoke river','I crossed a bridge over deep water, walked along the river and saw the ocean again. I felt calm and peaceful.');
 await page.getByLabel('Locate dream on map',{exact:true}).click();
 await waitText('Dream Map');
 await page.getByText('Dream Atlas',{exact:true}).click();
 await page.getByLabel('Search map dreams',{exact:true}).fill('smoke river');
 await page.getByLabel('Focus Browser smoke river',{exact:true}).click();
 await page.getByText('Universe Studio',{exact:true}).click();
 await waitText('Sculpture material');
 await page.getByText('Crystal',{exact:true}).click();
 await page.getByText('Return to universe',{exact:true}).click();
 step('Search Atlas and change material');
 await page.getByText('Journal',{exact:true}).first().click();
 await waitText('Dream Journal');
 await page.getByLabel('Search the dream journal',{exact:true}).fill('smoke river');
 await waitText('Browser smoke river');
 assert.equal(await page.getByText('Browser smoke ocean',{exact:true}).count(),0,'journal filter');
 await page.getByText('Insights',{exact:true}).first().click();
 await waitText('Dream Archaeology');await waitText('Organic Discoveries');
 step('Journal search and insights');
 await page.reload({waitUntil:'domcontentloaded'});
 await waitText('Dream Archaeology');
 assert.ok(await page.getByText('Organic Discoveries',{exact:true}).isVisible());
 step('Vault survives browser reload');
 await mkdir('browser-smoke',{recursive:true});await page.screenshot({path:'browser-smoke/insights.png',fullPage:true});
 assert.deepEqual(errors,[],'uncaught browser exceptions');
 step('All smoke checks passed');
}catch(e){
 await mkdir('browser-smoke',{recursive:true});
 if(page){await page.screenshot({path:'browser-smoke/failure.png',fullPage:true}).catch(()=>{});console.error('Visible page:',(await page.locator('body').innerText().catch(()=>'' )).slice(0,3500));}
 console.error('Page exceptions:',errors);throw e;
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
