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
const capture=async(name)=>{await mkdir('browser-smoke',{recursive:true});await page.screenshot({path:'browser-smoke/'+name+'.png',fullPage:true,timeout:60000});};
try{
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:412,height:840},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 await context.addInitScript(()=>{const media=new Set();const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){media.add(this);return play.call(this);};window.__oracleMedia=media;});
 page=await context.newPage();page.setDefaultTimeout(20000);
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',msg=>{if(msg.type()==='error'&&/THREE\.WebGLProgram|Shader Error|WebGL.*(?:INVALID_OPERATION|CONTEXT_LOST)/i.test(msg.text()))errors.push(msg.text());});
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await label('REM ORACLE by Tohunga-Tech').waitFor({state:'visible',timeout:30000});
 const bootSeen=Date.now();
 await page.getByText('Skip',{exact:true}).or(page.getByText('Dream Map',{exact:true})).filter({visible:true}).first().waitFor({state:'visible',timeout:45000});
 const bootElapsed=Date.now()-bootSeen;
 assert.ok(bootElapsed>=8700&&bootElapsed<20000,'Nine-second splash with reduced motion: '+bootElapsed+'ms');
 step('Nine-second splash measured '+bootElapsed+'ms');
 if(await text('Skip').isVisible())await text('Skip').click();
 await waitText('Dream Map');
 assert.equal(await page.evaluate(()=>crossOriginIsolated),true,'SQLite isolation headers');
 step('First launch and private vault boot');
 await page.evaluate(()=>localStorage.setItem('rem-oracle.private-draft.v1','{fictional-unreadable'));
 await label('Record a dream').click();
 await waitText('Existing draft recovery could not be read. It has not been replaced or cleared.');
 assert.equal(await label('Dream title').isEditable(),false);
 await text('Retry draft recovery').click();await waitText('Existing draft recovery could not be read. It has not been replaced or cleared.');
 await label('Close dream entry').click();await waitText('Dream Map');
 assert.equal(await page.evaluate(()=>localStorage.getItem('rem-oracle.private-draft.v1')),'{fictional-unreadable');
 await page.evaluate(()=>localStorage.removeItem('rem-oracle.private-draft.v1'));
 step('Unreadable recovery is preserved across retry and exit');
 const create=async(title,content)=>{
   await label('Record a dream').click();
   await label('Dream title').fill(title);
   await label('Dream memory').fill(content);
   await text('Save').click();
   await waitText(title);
   await page.getByText(/^oracle summary$/i).filter({visible:true}).first().waitFor();
 };
 await label('Record a dream').click();
 await text('Yesterday').click();
 const yesterday=await page.evaluate(()=>{const d=new Date();d.setDate(d.getDate()-1);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');});
 assert.equal(await label('Dream date in year month day format').inputValue(),yesterday);
 await text('Today').click();
 await label('Dream title').fill('Recovered smoke memory');
 await label('Dream memory').fill('A fictional unfinished memory for recovery testing.');
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('rem-oracle.private-draft.v1')||'null')?.title==='Recovered smoke memory');
 await waitText('Local text recovery verified · not yet a journal entry');
 const dialogMessages=[];
 page.on('dialog',dialog=>{dialogMessages.push(dialog.message());void dialog.accept();});
 await page.reload({waitUntil:'domcontentloaded'});
 await waitText('Recovered unfinished dream');
 assert.equal(await label('Dream title').inputValue(),'Recovered smoke memory');
 await text('Keep draft for later').click();await waitText('Dream Map');
 await label('Record a dream').click();await waitText('Recovered unfinished dream');
 assert.equal(await label('Dream title').inputValue(),'Recovered smoke memory');
 await label('Dream title').fill('Browser smoke ocean');
 await label('Dream memory').fill('I walked beside the ocean and crossed a bridge over deep water. I felt peaceful as I watched the waves.');
 await text('Save').click();
 await waitText('Browser smoke ocean');
 await page.waitForFunction(()=>localStorage.getItem('rem-oracle.private-draft.v1')===null);
 step('Draft survives reload and recovery is cleared on save');
 /* original first entry is now created through recovery */
 // await create('Browser smoke ocean','I walked beside the ocean and crossed a bridge over deep water. I felt peaceful as I watched the waves.');
 await page.getByTestId('dream-meanings-reading').filter({visible:true}).first().waitFor();
 const meanings=page.getByTestId('dream-meanings-reading').filter({visible:true}).first();
 await meanings.getByText('FEELINGS YOU DESCRIBED',{exact:true}).waitFor();
 await meanings.getByText('peaceful',{exact:true}).waitFor();
 await meanings.getByText("The dream's narrative",{exact:true}).click();
 const narrative=meanings.getByTestId('dream-narrative');
 await narrative.getByText('OPENING WORDS',{exact:true}).waitFor();
 await narrative.getByText('CLOSING WORDS',{exact:true}).waitFor();
 await meanings.getByText("The dream's narrative",{exact:true}).click();
 await meanings.getByText(/These words come from your account, not an emotion score/).waitFor();
 await meanings.getByText('THE DREAM AS A WHOLE · SYMBOLIC',{exact:true}).waitFor();
 await meanings.getByText(/The bridge and water can form an image/).waitFor();
 await meanings.getByText('Spiritual lens',{exact:true}).click();
 await meanings.getByText(/In a spiritual reading, water may be a metaphor/).waitFor();
 await meanings.getByText(/The bridge and water may form an archetypal passage/).waitFor();
 await capture('dream-meanings-spiritual');
 await meanings.getByText('Symbolic lens',{exact:true}).click();
 await meanings.getByText(/Water can represent the emotional life/).waitFor();
 await label('Explore deeper themes').click();
 const deeper=meanings.getByTestId('oracle-deeper-themes');
 await deeper.getByText('Passage and changing direction',{exact:true}).waitFor();
 await deeper.getByText(/A boundary and an action or changing condition/).waitFor();
 await meanings.getByText('Spiritual lens',{exact:true}).click();
 await deeper.getByText(/The passage may be contemplated/).waitFor();
 await meanings.getByText('Symbolic lens',{exact:true}).click();
 await label('Explore deeper themes').click();
 step('Deeper themes link distinct motifs and switch interpretation lens');
 await label('Explore personal symbolism').click();
 const personal=meanings.getByTestId('oracle-personal-symbolism');
 await personal.getByText(/Notes are temporary for this reading/).waitFor();
 await label('Personal symbol Water').click();
 await label('Your association').fill('Fictional family holiday');
 assert.equal(await label('Your association').inputValue(),'Fictional family holiday');
 const waterReflection=personal.getByTestId('personal-association-water');
 await waterReflection.waitFor({state:'visible'});
 assert.equal(await waterReflection.textContent(),'Fictional family holiday');
 await label('Personal symbol Bridge').click();
 assert.equal(await label('Your association').inputValue(),'');
 await label('Your association').fill('Fictional journey');
 await label('Personal symbol Water').click();
 assert.equal(await label('Your association').inputValue(),'Fictional family holiday');
 const codex=personal.getByTestId('personal-codex');
 await codex.getByText('Save encrypted codex',{exact:true}).click();
 const codexPhrase='fictional private codex phrase for QA';
 await label('Codex passphrase').fill(codexPhrase);await label('Confirm codex passphrase').fill(codexPhrase);
 const codexDownloadPromise=page.waitForEvent('download');
 await codex.getByText('Encrypt and download',{exact:true}).click();
 const codexDownload=await codexDownloadPromise;
 const codexBytes=await readFile(await codexDownload.path());
 assert.ok(codexDownload.suggestedFilename().startsWith('rem-oracle-personal-codex-'));
 assert.ok(!codexBytes.toString().includes('Fictional family holiday')&&!codexBytes.toString().includes(codexPhrase));
 await codex.getByText(/Encrypted download requested/).waitFor();
 await personal.getByText('Clear personal reflections',{exact:true}).click();
 const codexChooser=page.waitForEvent('filechooser');
 await codex.getByText('Open encrypted codex',{exact:true}).click();
 await (await codexChooser).setFiles({name:'fictional-personal-codex.json',mimeType:'application/json',buffer:codexBytes});
 await label('Codex passphrase').fill(codexPhrase);
 await codex.getByText('Unlock and merge',{exact:true}).click();
 await codex.getByText('2 associations imported; 0 existing associations retained.',{exact:true}).waitFor();
 assert.equal(await label('Your association').inputValue(),'Fictional family holiday');
 await codex.getByText('Review all 2 codex associations',{exact:true}).click();
 await label('Edit codex bridge').waitFor();
 const bridgeNote=await label('Edit codex bridge').inputValue();
 await label('Edit codex bridge').fill('');
 await label('Edit codex bridge').waitFor();
 assert.equal(await label('Edit codex bridge').inputValue(),'');
 await label('Edit codex bridge').fill(bridgeNote);
 await capture('renaissance-personal-codex');
 step('Encrypted personal codex roundtrip with fictional notes; no plaintext in exported envelope');
 await codex.getByText('Save local encrypted codex',{exact:true}).click();
 await label('Codex passphrase').fill(codexPhrase);await label('Confirm codex passphrase').fill(codexPhrase);
 await codex.getByText('Encrypt and save locally',{exact:true}).click();
 await codex.getByText(/Encrypted local codex saved and verified/).waitFor();
 const localCodex=await page.evaluate(()=>localStorage.getItem('rem-oracle.personal-codex.encrypted.v1'));
 assert.ok(localCodex&&!localCodex.includes('Fictional family holiday')&&!localCodex.includes(codexPhrase));
 await personal.getByText('Clear personal reflections',{exact:true}).click();
 await label('Your association').fill('Fictional updated water note');
 await codex.getByText('Update local encrypted codex',{exact:true}).click();
 await label('Codex passphrase').fill('fictional wrong passphrase for QA');await label('Confirm codex passphrase').fill('fictional wrong passphrase for QA');
 await codex.getByText('Encrypt and save locally',{exact:true}).click();
 await codex.getByText(/Unable to unlock/).waitFor();
 assert.equal(await page.evaluate(()=>localStorage.getItem('rem-oracle.personal-codex.encrypted.v1')),localCodex);
 await label('Codex passphrase').fill(codexPhrase);await label('Confirm codex passphrase').fill(codexPhrase);
 await codex.getByText('Encrypt and save locally',{exact:true}).click();
 await codex.getByText(/1 previous associations preserved/).waitFor();
 await personal.getByText('Clear personal reflections',{exact:true}).click();
 await codex.getByText('Open local encrypted codex',{exact:true}).click();
 await label('Codex passphrase').fill(codexPhrase);
 await codex.getByText('Unlock and merge',{exact:true}).click();
 await codex.getByText('2 associations imported; 0 existing associations retained.',{exact:true}).waitFor();
 assert.equal(await label('Your association').inputValue(),'Fictional updated water note');
 const updatedCodex=await page.evaluate(()=>localStorage.getItem('rem-oracle.personal-codex.encrypted.v1'));
 assert.ok(updatedCodex&&updatedCodex!==localCodex);
 await codex.getByText('Remove local copy…',{exact:true}).click();
 // Simulate a different cooperating session's replacement using an already
 // authenticated fictional envelope. Stale confirmation must not delete it.
 await page.evaluate(value=>localStorage.setItem('rem-oracle.personal-codex.encrypted.v1',value),localCodex);
 await codex.getByText('Confirm remove local codex',{exact:true}).click();
 await codex.getByText('Local codex changed. Reopen before removing.',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>localStorage.getItem('rem-oracle.personal-codex.encrypted.v1')),localCodex);
 await codex.getByText('Remove local copy…',{exact:true}).click();
 await codex.getByText('Confirm remove local codex',{exact:true}).click();
 await codex.getByText(/Local encrypted copy removed/).waitFor();
 assert.equal(await page.evaluate(()=>localStorage.getItem('rem-oracle.personal-codex.encrypted.v1')),null);
 step('Explicit encrypted local codex persistence, unlock and removal with fictional notes');
 await personal.getByText('Clear personal reflections',{exact:true}).click();
 assert.equal(await label('Your association').inputValue(),'');
 await waterReflection.waitFor({state:'detached'});
 await label('Your association').fill('Temporary navigation check');
 await waterReflection.waitFor({state:'visible'});
 assert.equal(await waterReflection.textContent(),'Temporary navigation check');
 await label('Explore personal symbolism').click();
 step('Personal symbolism is motif-scoped, editable and clearable');
 await label('Explore archetypal patterns').click();
 const archetypes=meanings.getByTestId('oracle-archetypes');
 await archetypes.getByText('The Threshold',{exact:true}).waitFor();
 await archetypes.getByText(/A boundary alongside an action/).waitFor();
 await meanings.getByText('Spiritual lens',{exact:true}).click();
 await archetypes.getByText(/A threshold can serve as a metaphor/).waitFor();
 await capture('oracle-archetypes');
 await meanings.getByText('Symbolic lens',{exact:true}).click();
 await label('Explore archetypal patterns').click();
 step('Archetypal reading displays matched evidence and switches lenses');
 await meanings.getByText('Browse dream dictionary →',{exact:true}).click();
 await waitText('Dream Dictionary');
 await label('Search dream dictionary').fill('azure');
 await waitText('Blue');
 await label('Collection: Animals').click();
 await waitText('No matching entry yet. Try a shorter word or another image.');
 await text('Search all collections').click();
 await waitText('Blue');
 await label('Collection: Colours').click();
 await waitText('Blue');
 await label('Collection: All').click();
 step('Codex collections combine with search and recover from empty results');
 await text('Spiritual lens').click();
 await text('Blue is sometimes used as a metaphor for contemplation or spacious awareness.').waitFor();
 await label('Search dream dictionary').fill('zzzznotamatch');
 await waitText('No matching entry yet. Try a shorter word or another image.');
 await label('Back from dream dictionary').click();
 await waitText('Browser smoke ocean');
 await label('Explore personal symbolism').click();
 await label('Personal symbol Water').click();
 assert.equal(await label('Your association').inputValue(),'','Personal reflections clear on leaving reading');
 assert.equal(await meanings.getByTestId('personal-association-water').count(),0);
 await label('Explore personal symbolism').click();
 step('Personal reflections do not survive navigation away from the reading');
 await capture('reading');
 step('Dream Meanings whole-dream reading, both lenses, dictionary search and safe return');
 await text('How the oracle found these symbols').click();
 await text('These are word matches from your entry, not fixed meanings or proof of an interpretation.').waitFor();
 await label('Explore symbol Water').click();
 await waitText('Dream Journal');
 await page.waitForFunction(()=>document.querySelector('input[aria-label="Search the dream journal"]')?.value==='symbolid:water');
 await waitText('Browser smoke ocean');
 await text('Dream Dictionary · explore meanings').click();await waitText('Dream Dictionary');await label('Back from dream dictionary').click();await waitText('Dream Journal');
 await text('Browser smoke ocean').click();
 await label('Locate dream on map').click();
 await waitText('Dream Map');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.setViewportSize({width:480,height:300});
 // RN Web reports the orientation asynchronously. Settle it before the
 // short portal begins so the dialog doesn't change layout mid-gesture.
 await page.getByTestId('landscape-control-panel').filter({visible:true}).first().waitFor();
 await label('Enter dream portal').click();
 const portalActions=page.getByTestId('portal-actions').filter({visible:true}).first();
 const checkPortalButtons=()=>portalActions.evaluate(panel=>{
  // Measure the same frame and verify the browser hit target, including
  // clipping and overlays. Return only the centre for a real mouse click.
  const buttons=[...panel.querySelectorAll('[role="button"]')];
  const points=['Cancel','Enter now'].map(name=>{
   const button=buttons.find(el=>el.textContent.trim()===name);
   if(!button||button.disabled||button.getAttribute('aria-disabled')==='true')throw Error('Unavailable portal action '+name);
   const r=button.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
   if(r.height<44||r.width<44||r.x<0||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!button.contains(document.elementFromPoint(x,y)))throw Error('Unreachable portal action '+name+' '+JSON.stringify(r));
   return {x,y};
  });
  return points[0];
 });
 const cancelCentre=await checkPortalButtons();
 await page.mouse.click(cancelCentre.x,cancelCentre.y);
 await page.getByTestId('portal-actions').filter({visible:true}).first().waitFor({state:'hidden'});
 await page.waitForTimeout(1300);
 await page.getByTestId('dream-focus').filter({visible:true}).first().waitFor();
 await page.setViewportSize({width:412,height:840});
 await page.getByTestId('portrait-map-heading').filter({visible:true}).first().waitFor();
 await label('Expand dream details').waitFor();
 const phoneEntry=label('Enter Browser smoke ocean');
 await phoneEntry.click({trial:true});
 const phoneEntryBox=await phoneEntry.boundingBox();
 assert.ok(phoneEntryBox&&phoneEntryBox.height>=44&&phoneEntryBox.width>=44&&phoneEntryBox.y>=0&&phoneEntryBox.y+phoneEntryBox.height<=840,'Phone title opens the portal from a visible touch target');
 await phoneEntry.click();
 await text('Enter now').waitFor({state:'visible'});
 await page.getByTestId('portal-astral-field').filter({visible:true}).first().waitFor();
 await page.getByTestId('portal-chamber').filter({visible:true}).first().waitFor();
 await checkPortalButtons();
 await capture('portal');
 // The interactive cancellation check above is independent of capture speed.
 await waitText('Browser smoke ocean');
 await page.emulateMedia({reducedMotion:'reduce'});
 await label('Go back').waitFor();
 step('Create dream, inspect reading evidence and return through portal');
 await label('Go back').click();
 await waitText('Dream Map');
 await create('Browser smoke river','I crossed a bridge over deep water, walked along the river and saw the ocean again. I felt calm and peaceful. I expected the gate to open, but it remained shut. I tried to turn the key. I managed to find another way.');
 await page.getByTestId('narrative-threshold').getByText('Moments of change',{exact:true}).waitFor();
 await capture('renaissance-narrative-reading');
 await text('Why this reading?').click();
 const anchors=page.getByTestId('oracle-context-anchors').filter({visible:true}).first();
 await anchors.getByText('Expectation and what followed',{exact:true}).waitFor();
 await anchors.getByText(/I expected the gate to open, but it remained shut/).waitFor();
 await text('Why this reading?').click();
 await label('Explore motifs across dreams').click();
 const motifEchoes=page.getByTestId('oracle-motif-echoes').filter({visible:true}).first();
 await motifEchoes.getByText(/Compared with 1 other saved dream/).waitFor();
 await motifEchoes.getByText('Water · 1 other dream',{exact:true}).waitFor();
 await motifEchoes.getByText('SHARED IMAGE COMBINATIONS',{exact:true}).waitFor();
 await motifEchoes.getByRole('button',{name:'Compare shared images in Browser smoke ocean'}).waitFor();
 await motifEchoes.getByRole('button',{name:'Compare shared images in Browser smoke ocean'}).getByText(/first-mention order/i).waitFor();
 await motifEchoes.getByText(/Feelings in this account: calm · peaceful/).waitFor();
 await motifEchoes.getByRole('button',{name:'Read motif echo Browser smoke ocean',exact:true}).first().getByText('Reported feelings: peaceful',{exact:true}).waitFor();
 await capture('oracle-motif-echoes');
 await motifEchoes.getByRole('button',{name:'Read motif echo Browser smoke ocean',exact:true}).first().click();
 await waitText('Browser smoke ocean');
 await label('Go back').click();await waitText('Browser smoke river');
 await label('Locate dream on map').waitFor();
 step('Distinct saved-dream motif echo and direct detail navigation');
 await label('Locate dream on map').click();
 await waitText('Dream Map');
 await page.locator('canvas').filter({visible:true}).first().waitFor({timeout:20000});
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await page.waitForTimeout(900);
 await capture('map');
 const region=async(id)=>{const b=await page.getByTestId(id).filter({visible:true}).first().boundingBox();assert.ok(b,id+' bounds');return b;};
 for(const viewport of [{width:320,height:640},{width:390,height:720},{width:412,height:840}]){
  await page.setViewportSize(viewport);
  // React Native Web updates its window dimensions asynchronously. Sample
  // all regions in the same frame and require a stable portrait layout.
  await page.getByTestId('portrait-map-heading').filter({visible:true}).first().waitFor();
  const settled=await page.getByTestId('map-scene-row').filter({visible:true}).first().evaluate(async(row,width)=>{
   const root=row.parentElement;
   const snapshot=()=>Object.fromEntries(['map-header','map-scene','camera-rail','map-footer'].map(id=>{
    const node=root.querySelector('[data-testid="'+id+'"]');
    const b=node?.getBoundingClientRect();
    return [id,b?{x:b.x,y:b.y,width:b.width,height:b.height}:null];
   }));
   let old='',stable=0,result=snapshot();
   const started=performance.now();
   while(performance.now()-started<5000){
    await new Promise(resolve=>requestAnimationFrame(resolve));
    result=snapshot();
    const next=JSON.stringify(result);
    const measured=Object.values(result).every(b=>b&&b.width>0&&b.height>0)&&result['map-scene'].width>=width-4&&result['map-footer'].width<=width+1;
    stable=measured&&next===old?stable+1:0;old=next;
    if(stable>=5&&performance.now()-started>=150)return {stable:true,result};
   }
   return {stable:false,result};
  },viewport.width);
  const bounds=settled.result;step('Settled portrait '+viewport.width+'x'+viewport.height+' bounds '+JSON.stringify(settled));
  await capture('layout-'+viewport.width);
  assert.ok(settled.stable,'portrait layout failed to settle');
  const h=bounds['map-header'],s=bounds['map-scene'],r=bounds['camera-rail'],f=bounds['map-footer'];
  assert.ok(h.y+h.height<=s.y+1,'header overlaps scene');assert.ok(s.y+s.height<=r.y+1,'camera controls overlap scene');
  assert.ok(s.width>=viewport.width-4,'scene does not use full width');assert.ok(r.y+r.height<=f.y+1,'footer overlaps camera controls');
  assert.ok(f.x+f.width<=viewport.width+1,'footer clipped');
  const navLabels=await page.locator('[data-testid^="main-tab-label-"]').filter({visible:true}).evaluateAll(nodes=>nodes.map(n=>{const b=n.getBoundingClientRect();const parent=n.closest('[role="tab"],[role="link"]');const p=parent?.getBoundingClientRect();return {title:n.textContent,x:b.x,y:b.y,width:b.width,height:b.height,parentBottom:p?.bottom??null};}));
  step('Visible primary navigation labels '+JSON.stringify(navLabels));
  assert.equal(navLabels.length,4,'all four primary navigation labels are visible');
  for(const n of navLabels){assert.ok(n.width>0&&n.height>=12&&n.y>=0&&n.y+n.height<=viewport.height+1&&(n.parentBottom===null||n.y+n.height<=n.parentBottom+1),'primary navigation label clipped: '+JSON.stringify(n));}
 }
 // Short mobile browser viewports must reserve the majority of available
 // content height for the renderer, even with a selected dream.
 for(const viewport of [{width:1144,height:590},{width:1366,height:768},{width:1024,height:768},{width:840,height:412},{width:736,height:300},{width:700,height:260}]){
  await page.setViewportSize(viewport);
  await page.getByTestId('landscape-map-heading').filter({visible:true}).first().waitFor();
  const landscape=await page.getByTestId('map-scene-row').filter({visible:true}).first().evaluate(async row=>{
   const root=row.parentElement;
   const snapshot=()=>Object.fromEntries(['map-header','map-scene','landscape-control-panel','map-scene-row'].map(id=>{const b=root.querySelector('[data-testid="'+id+'"]').getBoundingClientRect();return [id,{x:b.x,y:b.y,width:b.width,height:b.height}];}));
   let old='',stable=0,result=snapshot();
   for(let i=0;i<60;i++){await new Promise(resolve=>requestAnimationFrame(resolve));result=snapshot();const next=JSON.stringify(result);stable=next===old?stable+1:0;old=next;if(stable>=4)break;}
   return result;
  });
  const h=landscape['map-header'],s=landscape['map-scene'],rail=landscape['landscape-control-panel'],row=landscape['map-scene-row'];
  step('Settled short landscape '+viewport.width+'x'+viewport.height+' bounds '+JSON.stringify(landscape));
  assert.ok(h.y+h.height<=s.y+1,'landscape header overlaps scene');
  assert.ok(s.width>=viewport.width*.60,'landscape scene must occupy majority of width');
  assert.ok(s.height>=viewport.height*.42&&s.height>=110,'landscape scene retains useful height');
  assert.ok(s.x+s.width<=rail.x+1,'landscape controls overlap scene');
  assert.ok(rail.x+rail.width<=viewport.width+1,'landscape rail clipped');
  assert.ok(Math.abs(s.height-row.height)<=1,'landscape map fills available row');
  if(viewport.width>=1024){assert.ok(s.height>=viewport.height*.72,'wide selection retains the sky');await label('Enter dream portal').click({trial:true});}
  await label('Universe Studio').scrollIntoViewIfNeeded();
  await label('Universe Studio').click();await waitText('Sculpture material');await text('Return to universe').click();
  await capture('layout-landscape-'+viewport.height);
 }
 step('Selected dream retains usable short-landscape canvas and reachable Studio controls');
 await page.setViewportSize({width:412,height:840});
 await page.getByTestId('portrait-map-heading').filter({visible:true}).first().waitFor();
 await text('Quiet view').click();
 await label('Zoom in').click();
 await label('Zoom out').click();
 await label('Orbit left').click();
 await label('Orbit right').click();
 await capture('quiet-map');
 // Quiet view must use the entire canvas width after rotation, not retain
 // a mostly empty side panel. Check each actual control, not just its parent.
 for(const viewport of [{width:840,height:412},{width:736,height:300},{width:700,height:260},{width:480,height:260}]){
  await page.setViewportSize(viewport);
  const heading=page.getByTestId('quiet-map-heading').filter({visible:true}).first();
  await heading.waitFor();
  await heading.locator('[data-testid="camera-rail"]').waitFor();
  const layout=await page.getByTestId('map-scene-row').filter({visible:true}).first().evaluate(async row=>{
   const root=row.parentElement;
   const bounds=node=>{const b=node.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height};};
   const snapshot=()=>({scene:bounds(root.querySelector('[data-testid="map-scene"]')),header:bounds(root.querySelector('[data-testid="map-header"]')),row:bounds(row),rail:!!row.querySelector('[data-testid="landscape-control-panel"]'),buttons:[...root.querySelectorAll('[data-testid="camera-rail"] [role="button"]')].map(bounds)});
   let old='',stable=0,result=snapshot();
   for(let i=0;i<60;i++){await new Promise(resolve=>requestAnimationFrame(resolve));result=snapshot();const next=JSON.stringify(result);stable=next===old?stable+1:0;old=next;if(stable>=4)break;}
   return result;
  });
  step('Quiet landscape '+viewport.width+'x'+viewport.height+' '+JSON.stringify(layout));
  assert.equal(layout.rail,false,'Quiet view must not reserve a side rail');
  assert.ok(layout.scene.width>=layout.row.width-1&&layout.scene.width>=viewport.width-4,'Quiet landscape must use full width');
  assert.ok(layout.scene.height>=110&&layout.scene.height>=viewport.height*.42,'Quiet scene must retain usable height');
  assert.ok(layout.header.y+layout.header.height<=layout.scene.y+1,'Quiet controls overlap canvas');
  assert.equal(layout.buttons.length,5);
  for(const b of layout.buttons){assert.ok(b.width>=43&&b.height>=43,'44px touch targets retained');assert.ok(b.x>=layout.header.x-1&&b.x+b.width<=layout.header.x+layout.header.width+1&&b.y>=layout.header.y-1&&b.y+b.height<=layout.header.y+layout.header.height+1,'Camera button clipped outside quiet header');}
  for(const name of ['Zoom in','Zoom out','Recentre map','Orbit left','Orbit right'])await label(name).click({trial:true});
  await capture('quiet-landscape-'+viewport.width+'x'+viewport.height);
 }
 await page.setViewportSize({width:412,height:840});
 await page.getByTestId('map-scene-row').filter({visible:true}).first().waitFor();
 await page.getByTestId('quiet-map-heading').filter({visible:true}).first().locator('[data-testid="camera-rail"]').waitFor({state:'detached'});
 await label('Orbit right').click({trial:true});
 step('Quiet landscape full-width canvas and all five reachable camera controls verified through rotation');
 // Read current frame evidence from the foreground renderer, never a retained canvas.
 const cameraEvidence=async(bounds,expected={})=>{
  const handle=await page.waitForFunction(({bounds,expected})=>{
   const nodes=[...document.querySelectorAll('canvas[data-rem-oracle-renderer="universe"][data-rem-oracle-active="true"]')].filter(n=>n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0);
   if(nodes.length!==1)return false;
   try{
    const p=JSON.parse(nodes[0].getAttribute('data-rem-oracle-camera')||'null');
    if(!p||Math.abs(p.width-bounds.width)>1||Math.abs(p.height-bounds.height)>1||!Number.isFinite(p.actual)||p.actual<=0)return false;
    if(expected.sequence!==undefined&&p.sequence<expected.sequence)return false;
    if(expected.ratio!==undefined&&Math.abs(p.ratio-expected.ratio)>.015)return false;
    if(expected.fit!==undefined&&Math.abs(p.fit-expected.fit)>.02)return false;
    if(expected.minActual!==undefined&&p.actual<expected.minActual)return false;
    if(expected.settled&&Math.abs(p.actual-p.distance)>Math.max(.025,p.distance*.025))return false;
    return p;
   }catch{return false;}
  },{bounds,expected},{timeout:30000}).catch(async error=>{step('Camera evidence timeout '+JSON.stringify({bounds,expected,observed:await page.locator('canvas[data-rem-oracle-renderer="universe"]').evaluateAll(nodes=>nodes.map(n=>({active:n.getAttribute('data-rem-oracle-active'),camera:n.getAttribute('data-rem-oracle-camera'),width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height})))}));throw error;});
  const value=await handle.jsonValue();await handle.dispose();return value;
 };
 // Immersion is transient app chrome, not a browser fullscreen permission.
 // Test actual reclaimed height, navigation disappearance and safe exit.
 for(const viewport of [{width:700,height:260},{width:480,height:260},{width:320,height:640},{width:412,height:840}]){
  await page.setViewportSize(viewport);
  const heading=page.getByTestId('quiet-map-heading').filter({visible:true}).first();
  await heading.locator('[data-testid="camera-rail"]').waitFor({state:viewport.width>viewport.height?'visible':'detached'});
  await text('Journal').waitFor();
  const normal=await region('map-scene');
  let before=await cameraEvidence(normal,{settled:true});
  if(viewport.width===700){
   step('Camera before zoom-out '+JSON.stringify(before));
   await label('Zoom out').click();
   const zoomed=await cameraEvidence(normal,{sequence:before.sequence+1,ratio:before.ratio/.78,minActual:before.actual*1.08,settled:true});
   assert.ok(zoomed.distance>before.distance*1.1,'Real camera command changes requested zoom');
   step('Camera zoom-out observed '+JSON.stringify({before,zoomed}));
   before=zoomed;
  }
  await label('Enter immersive universe').click();
  await page.getByTestId('immersive-universe').filter({visible:true}).first().waitFor();
  await text('Journal').waitFor({state:'hidden'});
  await page.waitForFunction(h=>[...document.querySelectorAll('[data-testid="immersive-universe"] [data-testid="map-scene"]')].some(e=>e.getBoundingClientRect().height>=h+48),normal.height);
  const immersive=await region('map-scene');
  const after=await cameraEvidence(immersive,{ratio:before.ratio,settled:true});
  assert.ok(Math.abs(after.ratio-before.ratio)<.015,'Immersive resize preserves the selected zoom ratio');
  step('Camera continuity across immersion '+JSON.stringify({before,after}));
  step('Immersive viewport '+viewport.width+'x'+viewport.height+' quiet height '+normal.height+' -> '+immersive.height);
  assert.ok(immersive.width>=viewport.width-4,'Immersive universe keeps full canvas width');
  assert.ok(immersive.height>=normal.height+48,'Immersive mode must actually reclaim navigation space');
  assert.ok(immersive.height>=viewport.height-4,'Floating HUD must not consume canvas layout height');
  const hud=await region('map-header');assert.ok(hud.y>=immersive.y-1&&hud.y+hud.height<=immersive.y+immersive.height+1,'HUD stays within canvas');
  if(viewport.width<viewport.height){const bottom=await region('immersive-camera-overlay');assert.ok(bottom.y>=immersive.y&&bottom.y+bottom.height<=immersive.y+immersive.height+1,'Portrait HUD stays within canvas');}
  for(const name of ['Zoom in','Zoom out','Recentre map','Orbit left','Orbit right','Exit immersive universe'])await label(name).click({trial:true});
  for(const name of ['Previous visible dream','Next visible dream','Enter current dream Browser smoke river']){
   const button=label(name);
   await button.click({trial:true});
   const b=await button.boundingBox();
   assert.ok(b&&b.width>=43&&b.height>=43&&b.x>=0&&b.x+b.width<=viewport.width+1&&b.y>=0&&b.y+b.height<=viewport.height+1,'Visible immersive target '+name);
  }
  await capture('immersive-'+viewport.width+'x'+viewport.height);
  if(viewport.width===700)await page.keyboard.press('Escape');
  else if(viewport.width===412)await text('Show map controls').click();
  else await label('Exit immersive universe').click();
  await text('Journal').waitFor();
  await page.getByTestId('immersive-universe').filter({visible:true}).first().waitFor({state:'hidden'});
 }
 step('Immersive universe reclaims app navigation height and restores tabs by Escape, exit toggle and Show map controls');
 await label('Follow echo').click();
 await label('Return to previous dream').click();
 await waitText('Browser smoke river');
 await label('Forward to next dream in trail').click();
 await page.getByTestId('dream-focus').filter({visible:true}).first().getByText('Browser smoke ocean',{exact:true}).waitFor();
 await label('Return to previous dream').click();
 await page.getByTestId('dream-focus').filter({visible:true}).first().getByText('Browser smoke river',{exact:true}).waitFor();
 await capture('twentieth-light-reversible-trail');
 step('Echo trail forward, back and forward history preserved');
 await label('Expand dream details').click();
 await label('Start thread walk').click();
 const walkPanel=page.getByTestId('thread-walk').filter({visible:true}).first();
 await walkPanel.getByText('Browser smoke river',{exact:true}).waitFor();
 await label('Next thread stop').click();
 await walkPanel.getByText('Browser smoke ocean',{exact:true}).waitFor();
 await walkPanel.getByText(/Walk complete/).waitFor();
 await label('Previous thread stop').click();
 await walkPanel.getByText('Browser smoke river',{exact:true}).waitFor();
 await label('Exit thread walk').click();
 await walkPanel.waitFor({state:'hidden'});
 step('Thread Walk replay, natural ending, previous and exit on phone');
 // Horizon is opt-in; real linked dreams can be followed without leaving
 // the quiet scene. Verify real hit targets in portrait and short landscape.
 await label('Expand dream details').click();
 await label('Minimise dream details').waitFor();
 await label('Explore dream horizon').click();
 await label('Enter current dream Browser smoke river').waitFor();
 const horizonMarker=page.getByTestId('horizon-route').filter({visible:true});
 const horizonScene=page.getByTestId('map-scene').filter({visible:true}).first();
 await label('Travel to Browser smoke ocean').waitFor({timeout:30000});
 // The travel label can mount a frame before the projected marker has bounds.
 await horizonMarker.first().waitFor({state:'visible',timeout:30000});
 assert.equal(await horizonMarker.count(),1,'two-dream graph has exactly one genuine destination');
 const assertHorizonBounds=async()=>{
   const bounds=await horizonScene.boundingBox();assert.ok(bounds);
   for(const marker of await horizonMarker.all()){
     const box=await marker.boundingBox();assert.ok(box&&box.width>=44&&box.height>=44);
     assert.ok(box.x>=bounds.x-1&&box.y>=bounds.y-1&&box.x+box.width<=bounds.x+bounds.width+1&&box.y+box.height<=bounds.y+bounds.height+1,'destination must stay within visible scene');
   }
 };
 await assertHorizonBounds();
 await capture('horizon-portrait');
 await label('Travel to Browser smoke ocean').click();
 await label('Enter current dream Browser smoke ocean').waitFor();
 await label('Travel to Browser smoke river').waitFor();
 await page.setViewportSize({width:700,height:260});
 await label('Travel to Browser smoke river').click({trial:true});
 await assertHorizonBounds();
 await capture('horizon-landscape');
 await label('Travel to Browser smoke river').click();
 await label('Enter current dream Browser smoke river').waitFor();
 await page.setViewportSize({width:412,height:840});
 await label('Enter immersive universe').click();
 await page.getByTestId('immersive-universe').filter({visible:true}).waitFor();
 await label('Travel to Browser smoke ocean').click({trial:true});
 await assertHorizonBounds();
 await capture('horizon-immersive');
 await label('Next visible dream').click();
 await label('Enter current dream Browser smoke ocean').waitFor();
 await label('Previous visible dream').click();
 await label('Enter current dream Browser smoke river').waitFor();
 await page.keyboard.press('ArrowLeft');
 await label('Enter current dream Browser smoke ocean').waitFor();
 await page.keyboard.press('ArrowRight');
 await label('Enter current dream Browser smoke river').waitFor();
 await text('Journal').waitFor({state:'hidden'});
 await label('Travel to Browser smoke ocean').click({trial:true});
 step('Immersive dream travel by touch and keyboard preserves linked destinations');
 await label('Show map controls').click();
 await page.getByTestId('dream-focus').filter({visible:true}).first().getByText('Browser smoke river',{exact:true}).waitFor();
 assert.equal(await horizonMarker.count(),0,'exiting horizon restores the ordinary map');
 step('Horizon real destination, quiet travel, rotated viewport and immersive exit verified');
 await label('Recentre map').click();
 await page.waitForFunction(()=>[...document.querySelectorAll('canvas[data-rem-oracle-active="true"]')].some(c=>{try{return JSON.parse(c.getAttribute('data-rem-oracle-finish-observed')||'{}').phenomenonBeacons===1;}catch{return false;}}));
 await capture('phenomenon-survey');
 await label('Explore dream phenomena').click();
 await page.getByTestId('phenomenon-controls').getByText('Motif genesis',{exact:true}).waitFor();
 const activeDock=page.getByTestId('phenomenon-controls').filter({visible:true}).first();
 await label('Expand dream details').waitFor();
 for(const viewport of [{width:320,height:640},{width:360,height:644},{width:700,height:260},{width:1366,height:768},{width:412,height:840}]){
  await page.setViewportSize(viewport);
  await page.waitForFunction(()=>{
   const visible=id=>[...document.querySelectorAll('[data-testid="'+id+'"]')].find(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0);
   const dock=visible('phenomenon-controls'),surface=visible('map-render-surface');
   if(!dock||!surface)return false;
   const d=dock.getBoundingClientRect(),s=surface.getBoundingClientRect();
   return s.bottom<=d.top+1&&d.bottom<=innerHeight+1&&d.right<=innerWidth+1&&s.height>=60;
  });
  await label('Travel to next phenomenon evidence dream').click({trial:true});
  await label('Close dream phenomena').click({trial:true});
  if(viewport.width===700){
   await label('Expand dream details').waitFor();
   const panel=await region('landscape-control-panel');
   for(const name of ['Expand dream details','Close dream focus']){
    const b=await label(name).boundingBox();assert.ok(b&&b.y>=panel.y-1&&b.y+b.height<=panel.y+panel.height+1,'Visible landscape action '+name);
   }
  }
  await capture('phenomenon-layout-'+viewport.width+'x'+viewport.height);
 }
 const renderBounds=await page.getByTestId('map-render-surface').filter({visible:true}).first().boundingBox();
 const dockBounds=await activeDock.boundingBox();
 assert.ok(renderBounds&&dockBounds&&renderBounds.y+renderBounds.height<=dockBounds.y+1,'Active encounter dock must not overlap 3D surface');
 const compactFocus=await page.getByTestId('dream-focus').filter({visible:true}).first().boundingBox();
 assert.ok(compactFocus&&compactFocus.height<=90,'Portrait encounter keeps dream focus collapsed');
 await label('Expand dream details').click();
 await label('Minimise dream details').waitFor();
 await label('Minimise dream details').click();
 await label('Expand dream details').waitFor();
 await page.waitForFunction(()=>[...document.querySelectorAll('canvas[data-rem-oracle-active="true"]')].some(c=>{try{return JSON.parse(c.getAttribute('data-rem-oracle-finish-observed')||'{}').phenomenonGates===2&&JSON.parse(c.getAttribute('data-rem-oracle-finish-observed')||'{}').phenomenonPassages===1&&JSON.parse(c.getAttribute('data-rem-oracle-finish-observed')||'{}').passageTargets===1;}catch{return false;}}));
 const phenomenonFocus=page.getByTestId('dream-focus').filter({visible:true}).first();
 const wasOcean=await phenomenonFocus.getByText('Browser smoke ocean',{exact:true}).isVisible();
 const routeSurface=await region('map-render-surface');
 const singleCamera=await cameraEvidence(routeSurface,{settled:true});
 await label('Show full dream route').click();
 await label('Focus current dream').waitFor();
 const surveyCamera=await cameraEvidence(routeSurface,{settled:true,minActual:singleCamera.actual*1.03});
 assert.ok(surveyCamera.fit>singleCamera.fit,'Survey frames both evidence dreams');
 await capture('passage-overview-phone');
 await page.setViewportSize({width:1366,height:768});
 await page.getByTestId('landscape-map-heading').filter({visible:true}).first().waitFor();
 await cameraEvidence(await region('map-render-surface'),{settled:true});
 await capture('passage-overview-laptop');
 await page.setViewportSize({width:412,height:840});
 await label('Expand dream details').waitFor();
 await label('Focus current dream').click();
 await label('Show full dream route').waitFor();
 await cameraEvidence(routeSurface,{settled:true,ratio:1,fit:singleCamera.fit});
 await label('Show full dream route').click();
 await label('Focus current dream').waitFor();
 await label('Travel to next phenomenon evidence dream').click();
 await label('Show full dream route').waitFor();
 await phenomenonFocus.getByText(wasOcean?'Browser smoke river':'Browser smoke ocean',{exact:true}).waitFor();
 if(!wasOcean)await label('Travel to next phenomenon evidence dream').click();
 await phenomenonFocus.getByText('Browser smoke river',{exact:true}).waitFor();
 await capture('living-phenomena');
 await label('Close dream phenomena').click();
 await page.waitForFunction(()=>[...document.querySelectorAll('canvas[data-rem-oracle-active="true"]')].some(c=>{try{return JSON.parse(c.getAttribute('data-rem-oracle-finish-observed')||'{}').phenomenonGates===0&&JSON.parse(c.getAttribute('data-rem-oracle-finish-observed')||'{}').phenomenonPassages===0&&JSON.parse(c.getAttribute('data-rem-oracle-finish-observed')||'{}').passageTargets===0;}catch{return false;}}));
 step('Phenomenon evidence travel and mounted 3D gates verified');

 await label('Expand dream details').click();
 await label('Minimise dream details').waitFor();
 await label('Browse this astral form').click();
 await page.getByTestId('atlas-gallery-guide').filter({visible:true}).waitFor();
 assert.match(await label('Search map dreams').inputValue(),/^form:(veil|helix|calyx|rift|drift)$/);
 await label('Focus Browser smoke river').waitFor();
 await label('Clear Atlas search').click();
 await label('Focus Browser smoke ocean').waitFor();
 await label('Search map dreams').fill('title:ocean');
 await label('Focus Browser smoke ocean').waitFor();
 assert.equal(await label('Focus Browser smoke river').count(),0);
 await capture('nineteenth-light-signature-gallery');
 await text('Memory list').click();
 await label('Focus Browser smoke ocean').waitFor();
 assert.equal(await label('Search map dreams').inputValue(),'title:ocean');
 await label('Clear Atlas search').click();
 await label('Close atlas').click();
 await text('Dream Atlas').click();
 await text('Recurring motifs').click();
 await label('Focus Browser smoke ocean').waitFor();
 await label('Focus Browser smoke river').waitFor();
 await label('Focus Browser smoke river').getByText(/ · 2 dreams$/).first().waitFor();
 await capture('tenth-light-recurring-atlas');
 await label('Filter recurring symbol:water').click();
 await label('Focus Browser smoke ocean').waitFor();
 await label('Focus Browser smoke river').waitFor();
 await capture('eleventh-light-motif-drilldown');
 await label('Search map dreams').fill('title:ocean');
 await label('Focus Browser smoke ocean').waitFor();
 assert.equal(await label('Focus Browser smoke river').count(),0);
 await label('Clear Atlas search').click();
 await label('All recurring motifs').click();
 await text('This journey').click();
 await label('Focus Browser smoke ocean').waitFor();
 await label('Focus Browser smoke river').waitFor();
 await text('Unexplored').click();
 await text('No dreams match this lens. Try another search or map view.').waitFor();
 await text('All').click();
 await label('Search map dreams').fill('smoke ocean');
 await text('Rediscover a dream').click();
 const rediscoveredFocus=page.getByTestId('dream-focus').filter({visible:true}).first();
 await rediscoveredFocus.getByText('Browser smoke ocean',{exact:true}).waitFor();
 await text('Dream Atlas').click();
 await label('Search map dreams').fill('smoke river');
 await text('Rediscover a dream').click();
 await rediscoveredFocus.getByText('Browser smoke river',{exact:true}).waitFor();
 await capture('ninth-light-rediscovery-signature');
 step('Atlas rediscovery respects active search scope and map focus identity');
 await text('Dream Atlas').click();
 await label('Search map dreams').fill('smoke river mood:calm');
 await label('Focus Browser smoke river').click();
 // Short phone viewport: Atlas filters must not squeeze results out of view.
 await page.setViewportSize({width:480,height:300});
 await text('Dream Atlas').click();
 await label('Search map dreams').fill('smoke river');
 await text('Signature gallery').scrollIntoViewIfNeeded();
 await text('Signature gallery').click();
 await label('Focus Browser smoke river').scrollIntoViewIfNeeded();
 await label('Focus Browser smoke river').click();
 await label('Universe Studio').click();
 await text('Return to universe').click();
 await capture('seventh-light-compact-atlas-studio');
 await page.setViewportSize({width:412,height:840});
 await label('Universe Studio').click();
 await waitText('Sculpture material');
 // Material acceptance: identical focused dream, camera and reduced-motion
 // configuration. Compare the actual canvas, not Studio labels or thumbnails.
 const materialFrames={};
 const preferenceKey='rem-oracle.universe.preferences.v1';
 const beforePreview=await page.evaluate(key=>localStorage.getItem(key),preferenceKey);
 await page.emulateMedia({reducedMotion:'reduce'});
 await text('Compare materials on map').click();
 await page.getByTestId('material-comparison').waitFor({state:'visible'});
 // Expo retains the previous route's canvas; never use a global first match.
 const sceneCanvas=page.getByTestId('map-scene').filter({visible:true}).locator('canvas[data-rem-oracle-renderer="universe"][data-rem-oracle-active="true"]').filter({visible:true});
 const waitFinish=async key=>{
   const target=page.getByTestId('map-scene').filter({visible:true}).locator('canvas[data-rem-oracle-renderer="universe"][data-rem-oracle-active="true"][data-rem-oracle-finish="'+key+'"]').filter({visible:true});
   await target.waitFor({state:'visible',timeout:30000});
   assert.equal(await sceneCanvas.count(),1,'Exactly one visible map renderer');
   assert.equal(await sceneCanvas.getAttribute('data-rem-oracle-finish'),key);
   return target;
 };
 await sceneCanvas.waitFor({state:'visible'});
 const captureFinish=async(labelName,key,saveName=key)=>{
   await label('Preview '+labelName).click();
   try{await waitFinish(key);}catch(error){console.log('[material diagnostics]',JSON.stringify(await page.locator('canvas[data-rem-oracle-renderer="universe"]').evaluateAll(nodes=>nodes.map(node=>({active:node.getAttribute('data-rem-oracle-active'),finish:node.getAttribute('data-rem-oracle-finish'),observed:node.getAttribute('data-rem-oracle-finish-observed'),width:node.width,height:node.height})))));throw error;}
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   await page.waitForTimeout(1200);
   await mkdir('browser-smoke',{recursive:true});
   const bounds=await sceneCanvas.boundingBox();assert.ok(bounds&&bounds.width>80&&bounds.height>80,'Visible marked WebGL canvas bounds');
   assert.equal(await sceneCanvas.getAttribute('data-rem-oracle-finish'),key,'Captured surface must be the observed finish');
   const proof=JSON.parse(await sceneCanvas.getAttribute('data-rem-oracle-finish-observed')||'null');
   assert.ok(proof&&proof.liminalBodies===(key==='original'?proof.full:0),'Natural finish must use the Liminal collection on all full-tier mounted sculptures');
   assert.ok(proof.relicBodies===proof.count&&proof.count>0,'All mounted dream bodies must use the evolved mesh revision');
   // Use the composited screen rather than a possibly cleared drawing buffer.
   const image=await page.screenshot({clip:bounds,path:'browser-smoke/material-'+saveName+'.png'});
   materialFrames[saveName]=image.toString('base64');
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),preferenceKey),beforePreview,'Preview must not persist a temporary finish');
 };
 await captureFinish('Natural','original');
 await captureFinish('Crystal','crystal');
 await captureFinish('Ethereal','ethereal');
 await captureFinish('Ember','ember');
 await captureFinish('Natural','original','original-repeat');
 const differences=await page.evaluate(async frames=>{
   const decoded={};
   for(const [name,raw] of Object.entries(frames)){
     const image=await createImageBitmap(new Blob([Uint8Array.from(atob(raw),v=>v.charCodeAt(0))],{type:'image/png'}));
     const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
     const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
     decoded[name]={width:image.width,height:image.height,pixels:ctx.getImageData(0,0,image.width,image.height).data};image.close();
   }
   const diff=(a,b)=>{
     const x=decoded[a],y=decoded[b];if(x.width!==y.width||x.height!==y.height)throw Error('Material comparison viewport changed');
     let total=0,changed=0;
     for(let i=0;i<x.pixels.length;i+=4){const d=(Math.abs(x.pixels[i]-y.pixels[i])+Math.abs(x.pixels[i+1]-y.pixels[i+1])+Math.abs(x.pixels[i+2]-y.pixels[i+2]))/3;total+=d;if(d>12)changed++;}
     return {mean:total/(x.pixels.length/4),fraction:changed/(x.pixels.length/4)};
   };
   const names=['original','crystal','ethereal','ember'],pairs=[];
   for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++)pairs.push({a:names[i],b:names[j],...diff(names[i],names[j])});
   const base=decoded.original.pixels;let min=255,max=0;for(let i=0;i<base.length;i+=4){const lum=(base[i]+base[i+1]+base[i+2])/3;min=Math.min(min,lum);max=Math.max(max,lum);}return {repeat:diff('original','original-repeat'),pairs,range:max-min};
 },materialFrames);
 step('Actual sculpture material canvas differences: '+JSON.stringify(differences));
 assert.ok(differences.range>25,'Rendered canvas must contain visible tonal variation');
 for(const pair of differences.pairs)assert.ok(pair.mean>Math.max(.15,differences.repeat.mean*2+.06)&&pair.fraction>.002,'Material pair must differ above repeated-Natural baseline: '+JSON.stringify(pair));
 await text('Cancel preview').click();await waitText('Sculpture material');
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),preferenceKey),beforePreview,'Cancel must preserve original preference');
 await text('Compare materials on map').click();await label('Preview Crystal').click();await text('Apply material').click();await waitText('Sculpture material');
 await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'null')?.material==='crystal',preferenceKey);
 step('Live material comparison preserves preferences until explicit Apply');
 await waitText('Beyond the Waking Veil');
 await text('Near silent').click();
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('rem-oracle.universe.preferences.v1')||'null')?.volume===.02);
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('rem-oracle.universe.preferences.v1')||'null')?.soundscape==='beyond-the-waking-veil');
 const playSound=label('Play soundscape'),muteSound=label('Mute soundscape');
 if(await muteSound.isVisible())await muteSound.click();
 await playSound.click();await muteSound.waitFor();
 await page.waitForFunction(()=>[...window.__oracleMedia].some(a=>!a.paused&&a.currentTime>0&&a.volume<=.22&&/beyond.the.waking.veil/i.test(a.currentSrc||a.src)));
 await page.waitForFunction(()=>[...window.__oracleMedia].some(a=>!a.paused&&a.volume>0&&a.volume<=.016));
 await text('Whisper').click();
 await page.waitForFunction(()=>[...window.__oracleMedia].some(a=>!a.paused&&a.volume>.04&&a.volume<=.047));
 await muteSound.click();await playSound.waitFor();
 await page.waitForFunction(()=>[...window.__oracleMedia].every(a=>a.paused));
 assert.equal(await page.evaluate(()=>[...window.__oracleMedia].some(a=>!a.paused)),false,'mute remains silent');
 await playSound.click();await muteSound.waitFor();
 await page.waitForFunction(()=>[...window.__oracleMedia].some(a=>!a.paused&&/beyond.the.waking.veil/i.test(a.currentSrc||a.src)));
 await waitText('Engraved signature reference · return to the map to see the actual 3D material.');
 await capture('studio');
 await text('Return to universe').click();
 await text('Journal').click();await waitText('Dream Journal');
 await page.waitForFunction(()=>[...window.__oracleMedia].every(a=>a.paused));
 await text('Map').click();await waitText('Dream Map');
 await page.waitForFunction(()=>[...window.__oracleMedia].some(a=>!a.paused&&/beyond.the.waking.veil/i.test(a.currentSrc||a.src)));
 await label('Mute dream ambience').click();await page.waitForFunction(()=>[...window.__oracleMedia].every(a=>a.paused));
 step('Signature soundscape plays at bounded gain, mutes and pauses outside the Map');
 await text('Journal').click();await waitText('Dream Journal');
 await label('Return to Sleep').click();await waitText('Sleep timer');
 await label('Play soundscape').click();
 await page.waitForFunction(()=>[...window.__oracleMedia].some(a=>!a.paused&&a.currentTime>0&&a.volume<=.28&&/beyond.the.waking.veil/i.test(a.currentSrc||a.src)));
 await label('Stop soundscape').click();
 await page.waitForFunction(()=>[...window.__oracleMedia].every(a=>a.paused));
 await label('Leave Return to Sleep').click();await waitText('Dream Journal');
 await text('Map').click();await waitText('Dream Map');
 step('Return to Sleep is opt-in, plays the approved asset and stops cleanly');
 step('Search Atlas and change material');
 await text('Constellations').click();
 await page.locator('canvas').filter({visible:true}).first().waitFor({timeout:20000});
 await page.waitForTimeout(1200);
 await capture('constellations');
 await label('Recentre map').click();
 await text('Journal').click();
 await waitText('Dream Journal');
 await label('Search the dream journal').fill('smoke river mood:calm');
 await waitText('Browser smoke river');
 await capture('journal');
 assert.equal(await text('Browser smoke ocean').count(),0,'journal filter');
 await label('Search the dream journal').fill('title:"browser smoke river"');
 await waitText('Browser smoke river');
 await page.setViewportSize({width:700,height:260});
 await label('Open dream Browser smoke river').click();
 await label('Go back').waitFor();await label('Go back').click();await waitText('Dream Journal');
 await page.setViewportSize({width:412,height:840});
 step('Compact journal controls scroll and a matching dream opens in short landscape');
 assert.equal(await text('Browser smoke ocean').count(),0,'exact title field scope');
 await label('Search the dream journal').fill('feeling:calm');
 await waitText('Browser smoke river');
 assert.equal(await text('Browser smoke ocean').count(),0,'reported feeling filter must not borrow the analysis mood');
 await label('Search the dream journal').fill('waking:calm');
 await waitText('No matching dreams');
 await label('Search the dream journal').fill('title:qa-no-such-dream-293');
 await waitText('No matching dreams');
 await label('Clear search').click();await waitText('Browser smoke river');
 const openJournalRefine=async()=>{await page.getByTestId('journal-refine-button').filter({visible:true}).first().click();await page.getByTestId('journal-refinements').filter({visible:true}).first().waitFor();};
 const closeJournalRefine=async()=>{await page.getByTestId('journal-refinements-done').filter({visible:true}).first().click();await page.getByTestId('journal-refinements').filter({visible:true}).first().waitFor({state:'hidden'});};
 const quickQuery=async expected=>{await page.waitForFunction(expected=>[...document.querySelectorAll('[data-testid=journal-active-query]')].some(el=>el.getBoundingClientRect().width>0&&el.textContent===expected),expected);};
 await openJournalRefine();
 await text('Search quick filters').click();
 await text('Water imagery').click();
 await quickQuery('symbolid:water');
 for(const family of ['Interference veil','Braided helix','Mineral calyx','Fractured rift','Ink drift'])await label('Filter astral form '+family).waitFor();
 await capture('eighth-light-astral-form-filters');
 await label('Filter astral form Fractured rift').click();
 await quickQuery('symbolid:water form:rift');
 await text('Filter signature colour').click();
 await label('Filter signature colour Amethyst violet').click();
 await quickQuery('symbolid:water form:rift hue:violet');
 const signatureTotal=page.getByTestId('signature-total').filter({visible:true}).first();
 assert.match(await signatureTotal.innerText(),/^\d+ dreams? match/);
 await label('Clear shape and colour').click();
 await quickQuery('symbolid:water');
 await label('Filter astral form Fractured rift').click();
 await label('Filter signature colour Amethyst violet').click();
 await quickQuery('symbolid:water form:rift hue:violet');
 await label('Any signature colour').click();
 await text('Hide signature colours').click();
 await label('Any astral form').click();
 await quickQuery('symbolid:water');
 await closeJournalRefine();
 assert.equal(await label('Search the dream journal').inputValue(),'symbolid:water');
 await label('Search the dream journal').fill('title:"unfinished');
 await openJournalRefine();
 if(await text('Search quick filters').isVisible())await text('Search quick filters').click();
 await waitText('Finish the quoted phrase before applying quick filters.');
 await label('Clear search filters').click();
 await closeJournalRefine();
 assert.equal(await label('Search the dream journal').inputValue(),'');
 step('Field-specific journal query, quick filters and clearing verified');
 await text('Insights').click();
 await waitText('Your dream observatory');
 const chooseInsights=async(name)=>{
   await page.getByRole('button',{name:'Choose Insights section',exact:true}).filter({visible:true}).first().click();
   const menu=page.getByTestId('observatory-tab').filter({visible:true});
   await menu.first().waitFor();
   assert.equal(await menu.count(),6,'every destination is available from the persistent chooser');
   await menu.filter({has:page.getByText(name,{exact:true})}).click();
   await menu.first().waitFor({state:'hidden'});
 };
 const overviewArt=page.getByTestId('observatory-art').filter({visible:true}).first();
 await overviewArt.waitFor();
 await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid="observatory-art"]')].some(e=>{
   const imgs=e instanceof HTMLImageElement?[e]:[...e.querySelectorAll('img')];
   return e.getBoundingClientRect().width>0&&imgs.some(img=>img.complete&&img.naturalWidth>=900);
 }),null,{timeout:15000});
 const indexLinks=page.getByTestId('observatory-explore-list').getByRole('button');
 assert.equal(await indexLinks.count(),5,'five distinct sections on the landing page');
 await indexLinks.filter({has:page.getByText('Choices',{exact:true})}).click();
 const pathways=page.getByTestId('narrative-pathways');
 await pathways.getByText('Pathways of choice',{exact:true}).waitFor();
 await pathways.getByText('Expressed attempt → Expressed accomplishment',{exact:true}).click();
 await pathways.getByText('“I tried to turn the key”',{exact:true}).waitFor();
 await capture('renaissance-narrative-pathways');
 await chooseInsights('Archaeology');await waitText('Dream Archaeology');
 assert.equal(await page.getByTestId('historical-echo').count(),0,'earlier memories do not duplicate comparison landmarks');
 await text('Landmarks').click();await waitText('Organic Discoveries');
 assert.equal(await text('Dream Archaeology').count(),0,'memory and landmark lenses are not stacked');
 const echoes=page.getByTestId('historical-echo').filter({visible:true});
 await echoes.first().waitFor();
 const pairLabels=await echoes.getByRole('button').evaluateAll(els=>els.map(e=>e.getAttribute('aria-label')));
 assert.equal(new Set(pairLabels).size,pairLabels.length,'each historical pair is shown once');
 await echoes.first().getByRole('button').click();
 await page.getByTestId('historical-echo-evidence').waitFor();
 assert.equal(await page.getByTestId('historical-echo-evidence').count(),1);

 await chooseInsights('Symbols');await waitText('Motif Timelines');
 await label('Search motifs').fill('water');await label('Trace Water').waitFor();
 await label('Search motifs').fill('qa-no-matching-motif-293');await waitText('No motifs match this search.');
 await label('Clear motif search').click();await label('Trace Water').waitFor();
 step('Entitled motif search and clear verified');
 await label('Trace Water').click();
 await waitText('TRACE · WATER');
 await page.getByText(/recorded dates/).first().waitFor({state:'visible'});
 await waitText('Recorded recurrence only. Unrecorded nights and dreams outside this window are unknown.');
 await capture('motif-timeline');
 await chooseInsights('Emotions');await waitText('Emotional tides');
 assert.equal(await text('Emotional Journey').count(),0,'only the selected emotion lens is mounted');
 const navigation=page.getByTestId('observatory-navigation');
 const headerBefore=await navigation.boundingBox();
 const tides=page.getByTestId('feeling-observatory').filter({visible:true}).first();
 await tides.getByRole('button',{name:/^Time unclear, /}).click();
 const peaceful=tides.getByRole('button',{name:/^peaceful · /}).first();
 await peaceful.waitFor({state:'visible'});await peaceful.click();
 await tides.getByRole('button',{name:'Open original dream Browser smoke ocean',exact:true}).waitFor({state:'visible'});
 await tides.screenshot({path:'browser-smoke/renaissance-tides-412.png'});
 await page.setViewportSize({width:320,height:640});
 await tides.screenshot({path:'browser-smoke/renaissance-tides-320.png'});
 await page.setViewportSize({width:412,height:840});
 await tides.getByRole('button',{name:/^Within the dream, /}).click();
 await tides.getByText(/SUPPORTING DREAMS/).waitFor();
 await tides.getByRole('button',{name:/Compare dreaming and waking wording/}).click();
 await tides.getByText(/PAIRED DREAMS/).waitFor();
 const actualScroll=await tides.evaluate(el=>{
   let parent=el.parentElement;
   while(parent){const overflow=getComputedStyle(parent).overflowY;if((overflow==='auto'||overflow==='scroll')&&parent.scrollHeight>parent.clientHeight+20){parent.scrollTop=parent.scrollHeight;return parent.scrollTop;}parent=parent.parentElement;}
   return 0;
 });
 assert.ok(actualScroll>20,'Insights content actually scrolled');
 const headerAfter=await navigation.boundingBox();
 assert.ok(headerBefore&&headerAfter&&Math.abs(headerBefore.y-headerAfter.y)<=2,'Insights navigation stays fixed during content scroll');
 await page.getByRole('button',{name:'Return to Insights overview',exact:true}).filter({visible:true}).first().click();await waitText('Your dream observatory');
 const hero=await text('Your dream observatory').boundingBox();
 assert.ok(hero&&headerAfter&&hero.y>=headerAfter.y&&hero.y<450,'changing section resets scroll to the beginning');
 assert.equal(await page.getByTestId('narrative-pathways').count(),0,'overview does not repeat the Choices analysis');
 step('Persistent Insights navigation and single-purpose lenses verified');
 step('Renaissance phase scope, evidence drill-down and mobile screenshots');
 step('Journal search and insights');
 await page.reload({waitUntil:'domcontentloaded'});
 await waitText('Your dream observatory');
 assert.ok(await text('Your dream observatory').isVisible());
 step('Vault survives browser reload');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await label('REM ORACLE by Tohunga-Tech').waitFor({state:'visible',timeout:30000});
 const normalBootSeen=Date.now();await waitText('Dream Map');
 const normalElapsed=Date.now()-normalBootSeen;assert.ok(normalElapsed>=8700&&normalElapsed<20000,'Nine-second regular splash: '+normalElapsed+'ms');
 step('Nine-second regular splash measured '+normalElapsed+'ms');
 // This is the isolated local CI origin and a disposable browser context.
 await text('Profile').click();await text('Settings & appearance').click();
 await text('Tester: Unlock Pro').click();
 // OracleAlert uses the existing web confirmation/alert adapter.
 const dismiss=async()=>{const ok=text('OK');if(await ok.isVisible())await ok.click();};
 await dismiss();
 await text('Seed demo universe').click();
 const confirm=page.getByRole('button',{name:'Seed demo universe',exact:true}).filter({visible:true});
 if(await confirm.count()>1)await confirm.last().click();
 await dismiss();
 await page.waitForTimeout(1000);await dismiss();
 // Pin a repeatable visual tier for the new geometry acceptance. Auto is restored below.
 await page.getByTestId('map-quality-balanced').filter({visible:true}).first().click();
 await page.getByTestId('map-quality-current').filter({hasText:'Current quality: BALANCED'}).filter({visible:true}).first().waitFor();
 await label('Back').click();await text('Map').click();
 await page.getByText(/12 dreams/).filter({visible:true}).first().waitFor({timeout:30000});
 await label('Recentre map').click();
 const celestialReport=await page.waitForFunction(()=>{
  const nodes=[...document.querySelectorAll('canvas[data-rem-oracle-renderer="universe"][data-rem-oracle-active="true"]')].filter(n=>n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0);
  if(nodes.length!==1)return false;
  const p=JSON.parse(nodes[0].getAttribute('data-rem-oracle-finish-observed')||'null');
  return p&&p.skyLens===1&&p.starLens===1&&p.ribbonHeight>1&&p.starBatches===1&&p.starCount>0&&p.spatialStars>0&&p.spatialStars<p.starCount&&p.depthGain>0&&p.ribbonBatches===1&&p.ribbonCount>0&&p.ribbonCount<=5&&p.wakeBatches===1&&p.wakeCount===108&&p.liminalSky===1&&p.relicBodies===p.count&&p.count>0?p:false;
 },null,{timeout:30000});
 const sky=await celestialReport.jsonValue();await celestialReport.dispose();
 step('Neutral sky and star projections mounted with ribbon height '+sky.ribbonHeight);
 step('Mounted celestial composition: '+sky.spatialStars+' depth stars, '+sky.ribbonCount+' ribbons, '+sky.wakeCount+' dream-specific wake particles in one batch');
 await page.waitForTimeout(1500);await capture('demo-universe');await capture('celestial-depth-balanced');await capture('celestial-canopy-wakes');await capture('liminal-veil-universe');await capture('living-relics-universe');
 // Verify mounted particle geometry, not just a stored motion preference.
 const waitPulses=async enabled=>page.waitForFunction(enabled=>{
  const nodes=[...document.querySelectorAll('canvas[data-rem-oracle-renderer="universe"][data-rem-oracle-active="true"]')].filter(n=>n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0);
  if(nodes.length!==1)return false;
  const p=JSON.parse(nodes[0].getAttribute('data-rem-oracle-finish-observed')||'null');
  return p&&(enabled?p.pulseBatches===1&&p.pulseCount>0&&p.pulseCount<=3&&p.ribbonAnimated===1:p.pulseBatches===0&&p.pulseCount===0&&p.ribbonAnimated===0)&&p.ribbonBatches===1;
 },enabled,{timeout:30000});
 await page.emulateMedia({reducedMotion:'reduce'});await waitPulses(false);
 await page.emulateMedia({reducedMotion:'no-preference'});await waitPulses(true);
 await capture('fifteenth-light-resonance-particles');
 await page.emulateMedia({reducedMotion:'reduce'});await waitPulses(false);
 step('Single ribbon batch, pulse field and static reduced-motion ribbon verified');
 await text('Profile').click();await text('Settings & appearance').click();
 await page.getByTestId('map-quality-auto').filter({visible:true}).first().click();
 await page.getByTestId('map-quality-current').filter({hasText:'Current quality: AUTO'}).filter({visible:true}).first().waitFor();
 await label('Back').click();await text('Map').click();await label('Recentre map').click();
 // Unselected landscape overview must not reserve a permanent side rail.
 for(const viewport of [{width:1144,height:590},{width:1525,height:787},{width:840,height:412},{width:700,height:260},{width:540,height:260}]){
  await page.setViewportSize(viewport);
  await page.getByTestId('landscape-inline-controls').filter({visible:true}).first().waitFor();
  await page.waitForFunction(w=>[...document.querySelectorAll('[data-testid="map-scene"]')].some(e=>e.getBoundingClientRect().width>=w-4),viewport.width);
  const s=await region('map-scene'),h=await region('map-header'),dock=await region('landscape-inline-controls');
  assert.ok(s.width>=viewport.width-4,'Unselected landscape uses full width');
  assert.ok(s.height>=100&&s.height>=viewport.height*.38,'Normal landscape retains usable height');
  assert.ok(h.y+h.height<=s.y+1&&s.y+s.height<=dock.y+1,'Inline controls do not overlap canvas');
  for(const name of ['Zoom in','Zoom out','Recentre map','Universe Studio'])await label(name).click({trial:true});
  for(const name of ['Dream Atlas','Rediscover','Quiet view'])await text(name).click({trial:true});
  if(viewport.width>=1000){
   assert.ok(s.height>=viewport.height*.70,'wide overview uses the available height');
   await label('Open immersive map directly').click({trial:true});
   const view=await cameraEvidence(s,{settled:true});
   assert.ok(view.lens>1.05,'demo overview enlarges the projected dream field');
   step('Wide universe lens '+JSON.stringify(view));
  }
  step('Full-width normal overview '+viewport.width+'x'+viewport.height+' '+JSON.stringify({scene:s,header:h,dock}));
  await capture('canvas-first-normal-'+viewport.width);
 }
 await page.setViewportSize({width:412,height:840});
 await page.getByTestId('portrait-map-heading').filter({visible:true}).first().waitFor();
 await page.waitForTimeout(6500);
 await label('Controls').click();await text('Map diagnostics').click();
 const sample=page.getByText(/Last frame sample:/).filter({visible:true}).first();
 if(await sample.isVisible()){const report=await sample.innerText();assert.match(report,/p95 [\d.]+ ms/);assert.match(report,/Draw calls: \d+/);step('Local graphics metrics (CI software renderer): '+report.replace(/\n/g,' | '));}else{await waitText('No frame sample yet. Explore the map before opening diagnostics.').catch(()=>{});step('No sufficient frame sample in CI; device measurements still required');}
 await capture('demo-graphics-diagnostics');await text('Return to map').click();
 await page.getByTestId('formation-controls-sheet').waitFor({state:'hidden'});
 await text('Constellations').click();
 const mapLabels=page.getByTestId('formation-map-label').filter({visible:true});await mapLabels.first().waitFor({timeout:20000});
 const formationReport=await page.waitForFunction(()=>{
  const nodes=[...document.querySelectorAll('canvas[data-rem-oracle-renderer="universe"][data-rem-oracle-active="true"]')].filter(n=>n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0);
  if(nodes.length!==1)return false;
  const p=JSON.parse(nodes[0].getAttribute('data-rem-oracle-finish-observed')||'null');
  return p&&p.formationBatches===1&&p.formationCount>0?p:false;
 },null,{timeout:30000});
 const fields=await formationReport.jsonValue();await formationReport.dispose();
 assert.equal(fields.formationBatches,1);
 step('Mounted constellation atmosphere batch: '+fields.formationCount+' fields in one mesh');
 await page.waitForTimeout(500);await capture('demo-formations');
 const formationLabel=await mapLabels.first().getAttribute('aria-label');await mapLabels.first().click();
 assert.ok(formationLabel?.startsWith('Focus '));await label('Recentre map').click();
 step('Projected formation label selects its formation');
 await page.getByText(/Explore formations/).filter({visible:true}).first().click();
 const group=page.getByRole('button',{name:/^Explore .* constellation$/}).filter({visible:true}).first();
 await group.click();await page.waitForTimeout(1200);await capture('demo-formation-focus');
 await label('Recentre map').click();
 await text('Timeline').click();await waitText('River of Time');await capture('demo-timeline');
 await text('Newest first').click();await text('Oldest first').click();
 step('Timeline ordering controls available in entitled timeline');
 await text('Insights').click();
 const fixedNav=page.getByTestId('observatory-navigation').filter({visible:true}).first();
 const initialNav=await fixedNav.boundingBox();
 assert.ok(initialNav&&initialNav.height<=85,'phone navigation is one compact row');
 assert.equal(await page.getByTestId('observatory-tab').filter({visible:true}).count(),0,'chooser destinations are not stacked on landing page');
 await page.setViewportSize({width:320,height:640});
 const narrowNav=await fixedNav.boundingBox();
 assert.ok(narrowNav&&narrowNav.height<=85,'narrow phone navigation remains compact');
 const metrics=await page.getByTestId('observatory-overview-metrics').filter({visible:true}).first().boundingBox();
 const exploreList=await page.getByTestId('observatory-explore-list').filter({visible:true}).first().boundingBox();
 assert.ok(metrics&&metrics.height<130&&exploreList&&exploreList.y<520,'compact overview keeps the first exploration action near the fold');
 await capture('observatory-narrow');
 await page.setViewportSize({width:1144,height:590});
 await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid="observatory-explore-list"]')].some(e=>e.getBoundingClientRect().left>innerWidth*.45));
 await capture('observatory-laptop');
 await page.setViewportSize({width:700,height:260});
 await chooseInsights('Choices');await waitText('Pathways of choice');
 const landscapeNav=await fixedNav.boundingBox();
 assert.ok(landscapeNav&&landscapeNav.height<=85,'landscape section navigation retains vertical room');
 await label('Return to Insights overview').click();await waitText('Your dream observatory');
 await capture('observatory-landscape');await page.setViewportSize({width:412,height:840});
 await chooseInsights('Resonance');await waitText('Resonance field');
 const relationship=page.getByRole('button',{name:/^Explore relationship /}).filter({visible:true}).first();
 await relationship.click();
 const relationshipEvidence=page.getByTestId('resonance-evidence').filter({visible:true});
 await relationshipEvidence.first().waitFor();
 assert.equal(await relationshipEvidence.count(),1,'field selection has one evidence panel');
 assert.equal(await page.getByTestId('resonance-rule-row').filter({visible:true}).count(),0,'field never duplicates the full catalogue');
 await capture('demo-resonance');
 await page.setViewportSize({width:280,height:720});
 await page.getByTestId('resonance-linear').filter({visible:true}).first().waitFor();
 const chooser=page.getByRole('button',{name:'Choose Insights section',exact:true}).filter({visible:true}).first();
 await chooser.click();
 const compactTabs=page.getByTestId('observatory-tab').filter({visible:true});
 assert.equal(await compactTabs.count(),6,'small-screen selector exposes every Insights destination');
 await page.getByRole('button',{name:'Resonance',exact:true}).filter({visible:true}).first().click();
 await compactTabs.first().waitFor({state:'hidden'});
 assert.equal(await compactTabs.count(),0,'compact selector closes after a choice');
 await capture('demo-resonance-narrow');
 await page.setViewportSize({width:412,height:840});
 await text('All relationships').click();
 const ruleRows=page.getByTestId('resonance-rule-row').filter({visible:true});
 await ruleRows.first().waitFor();
 assert.ok(await ruleRows.count()>0,'demo actually contains rule-dependent relationships');
 assert.ok(await ruleRows.getByText(/Shared rule dependency/).count()>0,'demo shows shared dependencies');
 assert.equal(await page.getByTestId('resonance-spatial').count(),0,'catalogue never duplicates field');
 const relationSearch=label('Search relationships');
 await relationSearch.fill('qa-no-relationship-467');await waitText('No relationships match this search.');
 await label('Clear relationship search').click();await ruleRows.first().waitFor();
 await ruleRows.first().click();await relationshipEvidence.first().waitFor();
 assert.equal(await relationshipEvidence.count(),1,'catalogue selection opens only one evidence panel');
 assert.equal(await ruleRows.count(),0,'catalogue rows disappear while inspecting evidence');
 await label('Close relationship evidence').click();await ruleRows.first().waitFor();
 await text('Rule links on').click();await waitText('Rule links off');
 assert.equal(await ruleRows.count(),0,'hide shared as well as direct rule-dependent rows');
 const observedRows=page.getByTestId('resonance-observed-row').filter({visible:true});
 assert.ok(await observedRows.count()>0,'retain observed relationships');
 for(const pair of ['Emotional Depth ↔ The Unconscious','Memory ↔ The Self','Choice ↔ Thresholds'])assert.equal(await observedRows.getByText(pair,{exact:true}).count(),0,'shared dependency excluded: '+pair);
 await text('Explore field').click();await waitText('Resonance field');
 assert.equal(await page.getByTestId('resonance-rule-node').filter({visible:true}).count(),0,'hide rule-dependent graph nodes');
 step('Rule dependency filtering, search and non-duplicated evidence verified across both lenses');
 await chooseInsights('Emotions');await text('Mood & intensity').click();await text('Elapsed time').click();
 assert.equal(await page.getByTestId('feeling-observatory').count(),0,'only mood chart lens mounted');
 const chartPoint=page.getByRole('button',{name:/^Inspect .* on emotional chart$/}).filter({visible:true}).first();await chartPoint.click();await waitText('Open selected dream →');await waitText('Latest 12 of 12 dreams · intensity 0–100');await capture('demo-emotions');
 await text('Explore 12 dreams +').click();await text('30 days').click();await waitText('Latest 2 of 2 dreams · intensity 0–100');await text('All in view').click();
 await text('Profile').click();
 await page.getByRole('button',{name:/^Open .* lucid dreams$/}).filter({visible:true}).first().click();
 await waitText('Dream Journal');
 const journalScope=page.getByTestId('journal-filter-summary').filter({visible:true}).first();await journalScope.filter({hasText:'Lucid'}).waitFor();
 await page.getByLabel('3 results',{exact:true}).filter({visible:true}).first().waitFor();
 await waitText('Constellation Behind the Door');
 const lucidRows=page.getByTestId('journal-dream-row').filter({visible:true});
 assert.equal(await lucidRows.count(),3,'exact three lucid rows');
 const journalMiniatures=lucidRows.getByTestId('astral-mesh-miniature');
 assert.equal(await journalMiniatures.count(),3,'one actual sculpture miniature per lucid row');
 await journalMiniatures.first().waitFor({state:'visible'});
 await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid="astral-mesh-miniature"]')].some(el=>{
   const imgs=el instanceof HTMLImageElement?[el]:[...el.querySelectorAll('img')];
   return el.getBoundingClientRect().width>0&&imgs.some(img=>img.complete&&img.naturalWidth>0&&img.src.startsWith('data:image/png'));
 }),null,{timeout:10000});

 const lucidTitles=['Constellation Behind the Door','Bass Temple Under the Mountain','The Black Dog at the Moon Gate'];
 for(const title of lucidTitles)assert.equal(await lucidRows.getByText(title,{exact:true}).count(),1,'expected lucid entry: '+title);
 assert.equal(await lucidRows.getByText('Train Through the Sleeping City',{exact:true}).count(),0,'non-lucid dream excluded from Journal rows');
 const stickyJournal=page.getByTestId('journal-persistent-controls').filter({visible:true}).first();
 const journalHeaderBefore=await stickyJournal.boundingBox();
 const scrollList=page.getByTestId('journal-scroll').filter({visible:true}).first();
 await scrollList.evaluate(el=>{el.scrollTop=el.scrollHeight;});
 await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid="journal-scroll"]')].some(el=>el.scrollTop>=10));
 const journalHeaderAfter=await stickyJournal.boundingBox();
 assert.ok(journalHeaderBefore&&journalHeaderAfter&&Math.abs(journalHeaderBefore.y-journalHeaderAfter.y)<=1,'Journal controls remain visible at the same position while dreams scroll');
 await openJournalRefine();
 await text('Oldest').click();await closeJournalRefine();
 await journalScope.filter({hasText:'Lucid · Oldest'}).waitFor();
 await openJournalRefine();await text('Saved first').click();await closeJournalRefine();
 await journalScope.filter({hasText:'Lucid · Saved first'}).waitFor();
 await capture('journal-persistent-controls');
 step('Profile lucid shortcut, persistent journal search and order controls verified');
 await text('Profile').click();await label('Explore symbols in your permitted Insights window').click();await waitText('Symbol Observatory');
 // Backup acceptance uses only this disposable, local CI origin.
 await text('Profile').click();await text('Settings & appearance').click();
 const exportVault=async()=>{
   const [download]=await Promise.all([page.waitForEvent('download',{timeout:20000}),text('Export JSON backup (audio excluded)').click()]);
   const bytes=await readFile(await download.path());
   const data=JSON.parse(bytes.toString('utf8'));
   assert.ok(Array.isArray(data.dreams),'backup has dream records');
   return {bytes,data};
 };
 await waitText('The Morning Echo');
 await waitText('Native Android and iOS scheduling only. This browser preview does not send notifications.');
 await label('Reminder time').fill('06:45');await label('Reminder wording').fill('Remember one fragment of your dream.');
 await waitText('Remember one fragment of your dream.');
 await capture('morning-echo-preview');
 assert.equal(await text('Save reminder').count(),0,'browser must not claim native scheduling');
 assert.equal(await text('Send one test notification').count(),0,'browser must not send native test notifications');
 const echoCard=page.getByTestId('morning-echo-card').filter({visible:true}).first();
 const echoBounds=await echoCard.evaluate(el=>{const box=el.parentElement.parentElement.getBoundingClientRect(),heading=el.querySelector('div')?.getBoundingClientRect();return {left:heading?heading.left-box.left:0};});
 assert.ok(echoBounds.left>=10,'Morning Echo heading must have card padding');
 const original=await exportVault();
 assert.equal(original.data.dreams.length,12);
 assert.equal(new Set(original.data.dreams.map(d=>d.id)).size,12);
 const identities=dreams=>dreams.map(d=>[d.id,d.title,d.content,d.dreamDate,Boolean(d.isLucid),Boolean(d.isPinned),Boolean(d.isFavourite)]).sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
 const originalIdentity=identities(original.data.dreams);
 const importVault=async(bytes,name,expected,merge=false)=>{
   const initial=dialogMessages.length;
   const chooser=page.waitForEvent('filechooser',{timeout:20000});
   await text(merge?'Recover missing dreams from backup':'Import & rebuild from backup').click();
   const choose=text(merge?'Choose recovery backup':'Choose backup');
   if(await choose.isVisible())await choose.click();
   await (await chooser).setFiles({name,mimeType:'application/json',buffer:Buffer.from(bytes)});
   let found=false;
   for(let i=0;i<100;i++){
     if(dialogMessages.slice(initial).some(m=>m.includes(expected))||await page.getByText(expected,{exact:false}).filter({visible:true}).first().isVisible()){found=true;break;}
     await page.waitForTimeout(100);
   }
   assert.ok(found,'Expected backup result: '+expected);
   await dismiss();
 };
 await importVault(Buffer.from('{"invalid":'),'invalid-oracle.json','Import failed');
 const afterInvalid=await exportVault();
 assert.deepEqual(identities(afterInvalid.data.dreams),originalIdentity,'malformed import must leave vault intact');
 step('Malformed backup rejected without changing fictional vault');
 await label('Back').click();await text('Map').click();await create('Backup replacement sentinel','Fictional entry used only to verify the restore workflow.');
 await label('Go back').click();await waitText('Dream Map');
 await text('Profile').click();await text('Settings & appearance').click();
 const withSentinel=await exportVault();assert.equal(withSentinel.data.dreams.length,13);
 const recoveryFixture={...original.data,dreams:[
   {...original.data.dreams[0],title:'QA conflicting backup title'},
   {...withSentinel.data.dreams.find(d=>d.title==='Backup replacement sentinel'),id:'a5ce0000-0000-4000-8000-000000009999',title:'QA recovered memory'}
 ]};
 const recoveryBytes=Buffer.from(JSON.stringify(recoveryFixture));
 await importVault(recoveryBytes,'merge-recovery-oracle.json','Recovery complete',true);
 const merged=await exportVault();
 assert.equal(merged.data.dreams.length,14);
 assert.deepEqual(identities(merged.data.dreams.filter(d=>d.id!=='a5ce0000-0000-4000-8000-000000009999')),identities(withSentinel.data.dreams),'merge must preserve every existing narrative and flag');
 assert.equal(merged.data.dreams.find(d=>d.id==='a5ce0000-0000-4000-8000-000000009999').title,'QA recovered memory');
 await importVault(recoveryBytes,'repeat-recovery-oracle.json','Recovery complete',true);
 assert.deepEqual(identities((await exportVault()).data.dreams),identities(merged.data.dreams),'repeat recovery must be idempotent');
 await importVault(Buffer.from('{"invalid":'),'malformed-recovery-oracle.json','Recovery failed',true);
 assert.deepEqual(identities((await exportVault()).data.dreams),identities(merged.data.dreams),'invalid recovery must preserve the vault');
 step('Non-destructive backup merge, conflict preservation, repeated recovery and malformed rejection verified');
 await importVault(original.bytes,'original-oracle.json','Vault restored');
 const restored=await exportVault();
 assert.deepEqual(identities(restored.data.dreams),originalIdentity,'backup round-trip preserves identity and narrative');
 step('Real JSON export, replacement and restore verified');
 // Test encrypted export/recovery exclusively with the disposable fictional vault.
 const sealedPhrase='fictional secure QA passphrase only';
 await text('Create encrypted backup').click();
 await label('Backup passphrase').fill(sealedPhrase);
 await label('Confirm backup passphrase').fill('different fictional passphrase');
 assert.equal(await page.getByRole('button',{name:'Encrypt and download',exact:true}).isDisabled(),true,'mismatched confirmation must disable export');
 await label('Confirm backup passphrase').fill(sealedPhrase);
 const [sealedDownload]=await Promise.all([page.waitForEvent('download',{timeout:30000}),text('Encrypt and download').click()]);
 const sealedBytes=await readFile(await sealedDownload.path());
 const sealed=JSON.parse(sealedBytes.toString('utf8'));
 assert.equal(sealed.format,'rem-oracle-encrypted-backup');
 assert.equal(sealed.cipher,'AES-256-GCM');
 assert.ok(!sealedBytes.toString('utf8').includes(original.data.dreams[0].content));
 assert.ok(!sealedBytes.toString('utf8').includes(sealedPhrase));
 await dismiss();await text('Create encrypted backup').waitFor();
 const selectSealed=async bytes=>{
  const chooser=page.waitForEvent('filechooser',{timeout:20000});
  await text('Recover encrypted backup').click();
  assert.equal(await label('Backup passphrase').filter({visible:true}).count(),0,'No password field before file selection');
  await (await chooser).setFiles({name:'fictional-encrypted.json',mimeType:'application/json',buffer:Buffer.from(bytes)});
 };
 const recoverSealed=async(phrase,bytes,expected)=>{
  const initial=dialogMessages.length;
  await selectSealed(bytes);
  await page.getByTestId('encrypted-file-selected').filter({visible:true}).first().waitFor();
  await label('Backup passphrase').fill(phrase);
  await text('Unlock and recover missing dreams').click();
  let found=false;
  for(let i=0;i<150;i++){if(dialogMessages.slice(initial).some(m=>m.includes(expected))||await page.getByText(expected,{exact:false}).filter({visible:true}).first().isVisible()){found=true;break;}await page.waitForTimeout(100);}
  assert.ok(found,'Expected encrypted recovery outcome: '+expected);
  await dismiss();
  await text('Create encrypted backup').waitFor();
 };
 const sealedSubset={...original.data,dreams:original.data.dreams.slice(1)};
 await importVault(Buffer.from(JSON.stringify(sealedSubset)),'sealed-qa-subset.json','Vault restored');
 const beforeSealedRecovery=identities((await exportVault()).data.dreams);
 const initialInvalidDialogs=dialogMessages.length;
 await selectSealed(Buffer.from(JSON.stringify(sealedSubset)));
 let invalidReported=false;
 for(let i=0;i<150;i++){if(dialogMessages.slice(initialInvalidDialogs).some(m=>m.includes('Encrypted backup selection failed'))||await page.getByText('Encrypted backup selection failed',{exact:false}).filter({visible:true}).first().isVisible()){invalidReported=true;break;}await page.waitForTimeout(100);}
 assert.ok(invalidReported,'Unsupported file must report a selection error');
 assert.equal(await label('Backup passphrase').filter({visible:true}).count(),0,'Unsupported file cannot request a passphrase');
 await dismiss();
 await selectSealed(sealedBytes);
 await page.getByTestId('encrypted-file-selected').filter({visible:true}).first().waitFor();
 await label('Backup passphrase').fill('fictional cancelled passphrase');
 await text('Cancel encrypted backup').click();
 assert.equal(await label('Backup passphrase').filter({visible:true}).count(),0);
 await selectSealed(sealedBytes);await page.getByTestId('encrypted-file-selected').filter({visible:true}).first().waitFor();
 assert.equal(await label('Backup passphrase').inputValue(),'','Cancelled passphrase must not reappear');
 await text('Cancel encrypted backup').click();
 assert.deepEqual(identities((await exportVault()).data.dreams),beforeSealedRecovery,'Invalid file and cancelled unlock must not mutate vault');
 step('File-first recovery rejects unsupported file and clears cancelled unlock without changing vault');
 await recoverSealed('incorrect fictional passphrase',sealedBytes,'Encrypted backup operation failed');
 assert.deepEqual(identities((await exportVault()).data.dreams),beforeSealedRecovery);
 const damaged=JSON.parse(sealedBytes.toString('utf8'));const altered=Buffer.from(damaged.data,'base64');altered[0]^=1;damaged.data=altered.toString('base64');
 await recoverSealed(sealedPhrase,Buffer.from(JSON.stringify(damaged)),'Encrypted backup operation failed');
 assert.deepEqual(identities((await exportVault()).data.dreams),beforeSealedRecovery);
 // Recovery of a genuinely missing record must work with networking disabled.
 // The application and Settings are already loaded; this is not an offline cold-start test.
 await context.setOffline(true);
 try{
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await recoverSealed(sealedPhrase,sealedBytes,'Encrypted recovery complete');
  assert.deepEqual(identities((await exportVault()).data.dreams),originalIdentity,'Offline encrypted recovery must restore the missing dream');
  await text('Create encrypted backup').click();
  await label('Backup passphrase').fill(sealedPhrase);
  await label('Confirm backup passphrase').fill(sealedPhrase);
  const [offlineDownload]=await Promise.all([page.waitForEvent('download',{timeout:30000}),text('Encrypt and download').click()]);
  const offlineEnvelope=JSON.parse(await readFile(await offlineDownload.path(),'utf8'));
  assert.equal(offlineEnvelope.format,'rem-oracle-encrypted-backup');
  assert.notEqual(offlineEnvelope.salt,sealed.salt,'Offline export still uses independent random salt');
  assert.notEqual(offlineEnvelope.iv,sealed.iv,'Offline export still uses independent random nonce');
  await dismiss();await text('Create encrypted backup').waitFor();
  step('Encrypted backup export and missing-dream recovery work with browser networking disabled');
 }finally{await context.setOffline(false);}
 await recoverSealed(sealedPhrase,sealedBytes,'Encrypted recovery complete');
 assert.deepEqual(identities((await exportVault()).data.dreams),originalIdentity);
 step('Encrypted external backup roundtrip, wrong passphrase, tampering and idempotent merge verified');
 // Opt-in checkpoints are exercised only with this disposable fictional vault.
 const echoKey='rem-oracle.vault-echo.v1';
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),echoKey),null,'no hidden checkpoint before consent');
 await text('Enable Vault Echo').click();
 const enableEcho=text('Enable checkpoints');if(await enableEcho.isVisible())await enableEcho.click();
 await dismiss();
 await text('Disable Vault Echo').waitFor({timeout:15000});
 const originalEcho=await page.evaluate(key=>localStorage.getItem(key),echoKey);
 assert.ok(originalEcho,'checkpoint created after explicit consent');
 const echoDreams=raw=>JSON.parse(JSON.parse(JSON.parse(raw).checkpoint).payload).dreams;
 assert.deepEqual(identities(echoDreams(originalEcho)),originalIdentity);
 // A deliberate replacement must remove omitted records from the checkpoint.
 const subset={...original.data,dreams:original.data.dreams.slice(1)};
 await importVault(Buffer.from(JSON.stringify(subset)),'echo-privacy-subset.json','Vault restored');
 const subsetEcho=await page.evaluate(key=>localStorage.getItem(key),echoKey);
 assert.deepEqual(identities(echoDreams(subsetEcho)),identities(subset.dreams),'intentional removal must not leave an older local checkpoint');
 // Inject the previous fictional checkpoint to simulate a surviving second
 // storage medium after unexpected database loss; never do this in production.
 await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:echoKey,raw:originalEcho});
 await text('Refresh checkpoint status').click();
 await page.getByText(/Checkpoint comparison: 1 missing from journal · 0 missing from checkpoint/).filter({visible:true}).first().waitFor();
 // Deliberately attempt deletion of an unrelated remaining record. The
 // checkpoint and all current dreams must survive the rejected operation.
 // Cold-open the exact fictional ID on the same origin. This deliberately
 // isolates the deletion guard from journal navigation and lingering overlays;
 // ordinary journal navigation is tested separately above and below.
 await page.goto(base+'/dream/'+encodeURIComponent(subset.dreams[0].id),{waitUntil:'domcontentloaded'});
 await waitText(subset.dreams[0].title);
 await page.getByText(/^oracle summary$/i).filter({visible:true}).first().waitFor();
 const firstDeleteDialog=dialogMessages.length;
 await label('Delete dream').click();
 const deleteConfirm=text('Delete');
 if(await deleteConfirm.isVisible())await deleteConfirm.click();
 const guardMessage=/Recovery checkpoint contains other missing dreams/;
 for(let i=0;i<150;i++){
  if(dialogMessages.slice(firstDeleteDialog).some(m=>guardMessage.test(m))||await page.getByText(guardMessage).filter({visible:true}).first().isVisible())break;
  await page.waitForTimeout(100);
 }
 assert.ok(dialogMessages.slice(firstDeleteDialog).some(m=>guardMessage.test(m))||await page.getByText(guardMessage).filter({visible:true}).first().isVisible(),'Unrelated missing records must block deletion');
 await dismiss();
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),echoKey),originalEcho,'blocked deletion must preserve the exact checkpoint');
 await page.goto(base+'/settings',{waitUntil:'domcontentloaded'});await waitText('Refresh checkpoint status');
 assert.deepEqual(identities((await exportVault()).data.dreams),identities(subset.dreams),'blocked deletion must preserve every current record');
 step('Blocked individual deletion preserves both surviving journal and exact recovery checkpoint');
 await text('Refresh checkpoint status').click();
 await text('Recover missing dreams from Vault Echo').click();
 const recoverEcho=text('Recover checkpoint');if(await recoverEcho.isVisible())await recoverEcho.click();
 await waitText('Checkpoint recovery complete').catch(()=>{assert.ok(dialogMessages.some(m=>m.includes('Checkpoint recovery complete')));});
 await dismiss();
 assert.deepEqual(identities((await exportVault()).data.dreams),originalIdentity,'explicit checkpoint recovery restores missing record only');
 await text('Disable Vault Echo').click();
 const disableEcho=text('Disable and erase checkpoint');if(await disableEcho.isVisible())await disableEcho.click();
 await dismiss();await text('Enable Vault Echo').waitFor({timeout:15000});
 assert.equal(await page.evaluate(key=>localStorage.getItem(key),echoKey),null,'disable removes the local checkpoint and consent');
 step('Vault Echo consent, verified checkpoint, privacy invalidation, explicit recovery and disable verified');
 await page.goto(base,{waitUntil:'domcontentloaded'});await waitText('Dream Map');
 await text('Profile').click();await text('Settings & appearance').click();

 // Larger fictional fixture derived from the actual exported format rather than
 // bypassing the import service, vault storage or entitlement rules.
 const fixture={...original.data,dreams:Array.from({length:50},(_,i)=>{
   const d=original.data.dreams[i%original.data.dreams.length];
   const day=new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10);
   return {...d,id:'a5ce0000-0000-4000-8000-'+String(i+1).padStart(12,'0'),title:'QA memory '+String(i+1).padStart(2,'0'),dreamDate:day,createdAt:day+'T12:00:00.000Z',updatedAt:day+'T12:00:00.000Z',position:{x:Math.cos(i*2.399963)*Math.sqrt(i+1),y:Math.sin(i*2.399963)*Math.sqrt(i+1),z:(i%7-3)*.6}};
 })};
 await importVault(Buffer.from(JSON.stringify(fixture)),'fifty-fictional-oracle.json','Vault restored');
 await label('Back').click();await text('Map').click();
 // Map mode persists across tab visits and backup replacement. Explicitly
 // enter the 3D Universe; a Timeline containing 50 entries is not a render test.
 await label('Universe').click();
 await page.getByText(/^50 dreams · \d+ threads$/).filter({visible:true}).first().waitFor({timeout:30000});
 await page.locator('canvas').filter({visible:true}).first().waitFor({timeout:30000});
 await label('Recentre map').click();await page.waitForTimeout(8000);
 await capture('50-dream-universe');
 await label('Controls').click();await text('Map diagnostics').click();
 const largeReport=page.getByText(/Rendered nodes: 50/).filter({visible:true}).first();await largeReport.waitFor({timeout:30000});
 let largeMetrics=await largeReport.innerText();
 // Opening controls pauses rendering; resume briefly if the first sustained
 // sample was not yet collected on a slow software-rendered CI runner.
 for(let i=0;i<3&&!/Last frame sample: 50 dreams/.test(largeMetrics);i++){
   await text('Return to map').click();await page.getByTestId('formation-controls-sheet').waitFor({state:'hidden'});
   await page.waitForTimeout(8000);
   await label('Controls').click();await text('Map diagnostics').click();
   await largeReport.waitFor();largeMetrics=await largeReport.innerText();
 }
 assert.match(largeMetrics,/Renderer: ready/);
 assert.match(largeMetrics,/Mode: universe/);
 assert.match(largeMetrics,/Vault nodes: 50/);
 assert.match(largeMetrics,/Rendered nodes: 50/);
 assert.match(largeMetrics,/No renderer error/);
 assert.match(largeMetrics,/Last frame sample: 50 dreams/);
 const adaptiveScale=Number(/adaptive scale (\d+)%/.exec(largeMetrics)?.[1]);
 assert.ok(Number.isFinite(adaptiveScale)&&adaptiveScale>=55&&adaptiveScale<=100,'sampled adaptive detail must be reported within the supported range: '+adaptiveScale);
 assert.match(largeMetrics,/p95 [\d.]+ ms/);
 assert.match(largeMetrics,/Draw calls: [1-9]\d*/);
 const calls=Number(/Draw calls: (\d+)/.exec(largeMetrics)?.[1]);assert.ok(calls<40,'dense overview should reduce previous 56 draw calls; actual '+calls);
 step('50-dream actual renderer: '+largeMetrics.replace(/\n/g,' | '));
 await capture('50-dream-diagnostics');await text('Return to map').click();await page.getByTestId('formation-controls-sheet').waitFor({state:'hidden'});
 // Verify the mounted uniforms in the dense overview as well as the sparse visual comparison.
 await label('Universe Studio').click();await waitText('Sculpture material');
 await text('Compare materials on map').click();await label('Preview Ember').click();
 await waitFinish('ember');
 await capture('dense-material-ember');
 await text('Cancel preview').click();await waitText('Sculpture material');await text('Return to universe').click();
 await waitFinish('crystal');
 step('Dense overview shader finish changes and reverts after temporary preview');
 // Exercise focus and repeated selection without dropping the dense overview.
 for(const title of ['QA memory 01','QA memory 25']){
   await text('Dream Atlas').click();await label('Search map dreams').fill(title);await label('Focus '+title).click();
   const focus=page.getByTestId('dream-focus').filter({visible:true}).first();
   await focus.getByText(title,{exact:true}).waitFor({timeout:20000});
   await page.waitForTimeout(6500);
   await label('Controls').click();await text('Map diagnostics').click();await largeReport.waitFor();
   let report=await largeReport.innerText();
   for(let i=0;i<2&&!/Last frame sample: 50 dreams/.test(report);i++){
     await text('Return to map').click();await page.getByTestId('formation-controls-sheet').waitFor({state:'hidden'});await page.waitForTimeout(8000);
     await label('Controls').click();await text('Map diagnostics').click();await largeReport.waitFor();report=await largeReport.innerText();
   }
   assert.match(report,/Rendered nodes: 50/);assert.match(report,/No renderer error/);assert.match(report,/Last frame sample: 50 dreams/);
   step('50-dream focus '+title+': '+report.replace(/\n/g,' | '));
   await text('Return to map').click();await page.getByTestId('formation-controls-sheet').waitFor({state:'hidden'});
   await capture('dense-focus-'+title.slice(-2));await label('Close dream focus').click();
 }
 await label('Recentre map').click();
 await text('Profile').click();await text('Settings & appearance').click();
 const selectQuality=async quality=>{
  const control=page.getByTestId('map-quality-'+quality).filter({visible:true}).first();
  await control.click();
  await page.getByTestId('map-quality-current').filter({hasText:'Current quality: '+quality.toUpperCase()}).filter({visible:true}).first().waitFor().catch(async error=>{
   step('Graphics selection evidence '+JSON.stringify(await page.locator('[data-testid^="map-quality-"]').evaluateAll(nodes=>nodes.map(n=>({id:n.getAttribute('data-testid'),role:n.getAttribute('role'),checked:n.getAttribute('aria-checked'),disabled:n.getAttribute('aria-disabled'),text:n.textContent})))));
   throw error;
  });
 };
 await selectQuality('battery');
 await label('Back').click();await text('Map').click();
 await waitFinish('crystal');
 await page.waitForFunction(()=>{
  const canvases=[...document.querySelectorAll('canvas[data-rem-oracle-renderer="universe"][data-rem-oracle-active="true"]')].filter(n=>n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0);
  if(canvases.length!==1)return false;
  const report=JSON.parse(canvases[0].getAttribute('data-rem-oracle-finish-observed')||'null');
  return report&&report.count>0&&report.compact===report.count&&report.full===0&&report.ribbonBatches===0&&report.ribbonCount===0&&report.depthGain===0&&report.wakeBatches===0&&report.wakeCount===0&&report.liminalSky===0&&report.liminalBodies===0&&report.relicBodies===report.count;
 },null,{timeout:30000}).catch(async error=>{
  step('Battery mounted shader evidence '+JSON.stringify(await page.locator('canvas[data-rem-oracle-renderer="universe"]').evaluateAll(nodes=>nodes.map(node=>({active:node.getAttribute('data-rem-oracle-active'),observed:node.getAttribute('data-rem-oracle-finish-observed')})))));
  throw error;
 });
 await capture('twelfth-light-battery-50-dreams');
 step('Mounted battery shaders verified for individual and dense sculptures');
 await text('Profile').click();await text('Settings & appearance').click();
 await page.getByTestId('map-quality-current').filter({hasText:'Current quality: BATTERY'}).filter({visible:true}).first().waitFor();
 // Pin this motion test to a non-battery tier even on a slow software renderer.
 await selectQuality('balanced');
 // Exercise the rolling current in isolation so other phenomena cannot take priority.
 const trio={...original.data,dreams:fixture.dreams.slice(0,5).map((d,i)=>({
   ...fixture.dreams[0],id:d.id,title:d.title,dreamDate:d.dreamDate,createdAt:d.createdAt,updatedAt:d.updatedAt,isLucid:false,
   position:[{x:-4,y:-1,z:0},{x:0,y:2,z:1},{x:4,y:-1,z:0},{x:3,y:3,z:-1},{x:-3,y:1,z:1}][i]
 }))};
 await importVault(Buffer.from(JSON.stringify(trio)),'current-trio.json','Vault restored');
 await label('Back').click();await text('Map').click();await label('Universe').click();
 await label('Recentre map').click();
 await label('Explore dream phenomena').click();
 await activeDock.getByText('Dream current',{exact:true}).waitFor();
 await activeDock.getByText(/latest 3 of 5 dreams/).waitFor();
 await label('Show full dream route').click();
 await page.waitForFunction(()=>[...document.querySelectorAll('canvas[data-rem-oracle-active="true"]')].some(c=>{
   const report=JSON.parse(c.getAttribute('data-rem-oracle-finish-observed')||'{}');
   return report.phenomenonGates===3&&report.phenomenonPassages===2&&report.passageTargets===2;
 }));
 await cameraEvidence(await region('map-render-surface'),{settled:true});
 await capture('dream-current-trio');
 const earlierStop=label('Earlier dream in current'),laterStop=label('Later dream in current');
 await laterStop.waitFor();
 assert.ok(await laterStop.isDisabled());
 for(const index of [4,3,2,1,2,3,4,5].entries()){
   const [stepIndex,stop]=index;
   await (stepIndex<4?earlierStop:laterStop).click();
   await phenomenonFocus.getByText('QA memory 0'+stop,{exact:true}).waitFor();
   await activeDock.getByText(new RegExp('^'+stop+' of 5')).waitFor();
   await activeDock.getByText(new RegExp('^'+stop+' Jan 2026')).waitFor();
   if(stop===1)assert.ok(await earlierStop.isDisabled());
   if(stepIndex===1){
     await cameraEvidence(await region('map-render-surface'),{settled:true});
     await capture('current-history-midpoint');
   }
 }
 const playCurrent=label('Play dream current'),pauseCurrent=label('Pause dream current');
 assert.equal(await playCurrent.count(),0,'reduced motion keeps manual controls only');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await playCurrent.click();
 await activeDock.getByText(/^1 of 5/).waitFor();
 await pauseCurrent.waitFor();
 await page.waitForTimeout(1700);
 await capture('current-replay-phone');
 await activeDock.getByText(/^2 of 5/).waitFor();
 await pauseCurrent.click();
 await playCurrent.waitFor();
 await page.setViewportSize({width:1366,height:768});
 await page.getByTestId('landscape-map-heading').filter({visible:true}).first().waitFor();
 await page.waitForTimeout(5200);
 assert.ok(await activeDock.getByText(/^2 of 5/).isVisible(),'pause survives resize and a full beat');
 await capture('current-replay-laptop');
 await playCurrent.click();
 await activeDock.getByText(/^3 of 5/).waitFor();
 await page.emulateMedia({reducedMotion:'reduce'});
 await pauseCurrent.waitFor({state:'hidden'});
 await laterStop.click();
 await activeDock.getByText(/^4 of 5/).waitFor();
 await page.emulateMedia({reducedMotion:'no-preference'});
 await playCurrent.click();
 await activeDock.getByText(/^5 of 5/).waitFor();
 await playCurrent.waitFor();
 await page.emulateMedia({reducedMotion:'reduce'});
 await playCurrent.waitFor({state:'hidden'});
 await page.setViewportSize({width:412,height:840});
 await page.getByTestId('portrait-map-heading').filter({visible:true}).first().waitFor();
 step('Current replay restarted, paused, resumed, respected reduced motion and stopped at the end');
 await label('Focus current dream').click();
 for(const name of ['QA memory 01','QA memory 02','QA memory 03','QA memory 04','QA memory 05']){
   await label('Travel to next phenomenon evidence dream').click();
   await phenomenonFocus.getByText(name,{exact:true}).waitFor();
 }
 await label('Close dream phenomena').click();
 await label('Recentre map').click();
 step('Five-stop history in both directions, three gates and full travel cycle verified');
 await text('Profile').click();await text('Settings & appearance').click();
 await selectQuality('auto');
 await importVault(original.bytes,'restore-demo-oracle.json','Vault restored');
 assert.deepEqual(identities((await exportVault()).data.dreams),originalIdentity,'restore original demo after stress fixture');
 step('50-dream stress fixture removed and original fictional vault restored');
 await text('Tester: Return to Free').click();await dismiss();
 await waitText('Browser storage protection');
 assert.deepEqual(identities((await exportVault()).data.dreams),originalIdentity,'Free backup must preserve the original fictional vault');
 step('Free JSON backup export verified');
 await label('Back').click();await text('Insights').click();await chooseInsights('Resonance');
 await waitText('Reveal relationships between patterns');
 assert.equal(await text('Resonance field').count(),0,'free tier cannot render the Pro graph');
 await text('Map').click();await label('Timeline, Pro feature').waitFor();
 step('Fictional 12-dream vault, Pro features and Free entitlement restoration');

 await mkdir('browser-smoke',{recursive:true});await page.screenshot({path:'browser-smoke/insights.png',fullPage:true});
 // A new isolated browser profile must recover from the independent file
 // without any previous local storage, vault, checkpoint, account or paid tier.
 const firstPage=page;
 const recoveryContext=await browser.newContext({viewport:{width:412,height:840},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 try{
  page=await recoveryContext.newPage();page.setDefaultTimeout(20000);
  // Simulate browser decisions without touching actual vault storage or permissions.
  await page.addInitScript(()=>{let granted=false,requests=0;Object.defineProperty(navigator.storage,'persisted',{configurable:true,value:async()=>granted});Object.defineProperty(navigator.storage,'persist',{configurable:true,value:async()=>{requests++;if(requests===2)granted=true;return granted;}});});
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('dialog',dialog=>{dialogMessages.push(dialog.message());void dialog.accept();});
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.getByText('Skip',{exact:true}).or(page.getByText('Dream Map',{exact:true})).filter({visible:true}).first().waitFor({timeout:45000});
  if(await text('Skip').isVisible())await text('Skip').click();
  await waitText('Dream Map');await waitText('Light your first orb');
  assert.equal(await page.evaluate(()=>localStorage.getItem('rem-oracle.vault-echo.v1')),null);
  await text('Profile').click();await text('Settings & appearance').click();
  await page.getByTestId('tester-build-identity').filter({hasText:'Vault Sanctuary encrypted backup available'}).filter({visible:true}).first().waitFor();
  await text('Request storage protection').click();await page.getByTestId('storage-protection-result').filter({hasText:'Browser did not grant protection'}).filter({visible:true}).first().waitFor();
  await text('Request storage protection').click();await page.getByText('Browser protection granted. Keep an external backup as well.',{exact:true}).filter({visible:true}).first().waitFor();
  step('Storage protection request visibly reports simulated browser refusal and grant');
  await recoverSealed(sealedPhrase,sealedBytes,'Encrypted recovery complete');
  assert.deepEqual(identities((await exportVault()).data.dreams),originalIdentity,'Independent encrypted file restores all identities into a new isolated vault');
  assert.equal(await page.evaluate(phrase=>[...Object.values(localStorage),...Object.values(sessionStorage)].some(v=>typeof v==='string'&&v.includes(phrase)),sealedPhrase),false,'Do not persist the entered passphrase in web storage');
  await capture('fresh-profile-encrypted-recovery');
  step('Fresh isolated browser profile recovered all 12 fictional dream identities from encrypted file');
 }finally{await recoveryContext.close();page=firstPage;}
 assert.deepEqual(errors,[],'uncaught browser exceptions');
 step('All smoke checks passed');
}catch(e){
 await mkdir('browser-smoke',{recursive:true});
 if(page){await page.screenshot({path:'browser-smoke/failure.png',fullPage:true}).catch(()=>{});console.error('Visible page:',(await page.locator('body').innerText().catch(()=>'' )).slice(0,3500));}
 console.error('Page exceptions:',errors);throw e;
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}


