// Run only on disposable assembled source, never on the production checkout.
import {cpSync,readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
const root=resolve(process.argv[2]??'');
if(!process.argv[2]||!existsSync(join(root,'package.json'))||!existsSync(join(root,'app.json'))||existsSync(join(root,'android')))throw new Error('Expected a fresh assembled Expo source without a generated Android project');
const path=join(root,'app.json'),config=JSON.parse(readFileSync(path,'utf8'));
if(config.expo?.android?.package!=='com.tohungatech.remoracle')throw new Error('Unexpected production package identity');
config.expo.name='REM ORACLE QA';
config.expo.scheme='remoracleqa';
config.expo.android.package='com.tohungatech.remoracle.qa';
writeFileSync(path,JSON.stringify(config,null,2)+'\n');
// Inject the diagnostics panel into the isolated QA assembly only.
const profilePath=join(root,'app','(tabs)','profile.tsx');
const profile=readFileSync(profilePath,'utf8');
const anchor='      <Text style={styles.section}>REM ORACLE</Text>';
if(!profile.includes(anchor)||profile.includes('NativeQaPanel'))throw Error('Unexpected profile assembly');
writeFileSync(join(root,'src','components','ui','NativeQaPanel.tsx'),readFileSync(new URL('./native-qa-panel.tsx',import.meta.url),'utf8'));
writeFileSync(profilePath,"import {NativeQaPanel} from '@/components/ui/NativeQaPanel';\n"+profile.replace(anchor,'      <NativeQaPanel/>\n'+anchor));
// Keep the real Codex path intact. Only the synthetic panel imports this sibling.
cpSync(new URL('./native-qa-android/',import.meta.url),join(root,'modules','oracle-qa-kdf'),{recursive:true});
const analysis=join(root,'src','core','analysis');
cpSync(new URL('./native-qa-runner.ts',import.meta.url),join(analysis,'qaRunner.ts'));
const original=readFileSync(join(analysis,'nativeCodexCipher.ts'),'utf8');
const begin=original.indexOf('async function key('),end=original.indexOf('export async function sealNativeCodex(');
if(begin<0||end<=begin||!original.includes('ITERATIONS=600_000'))throw Error('Review QA cipher adapter against updated production source');
const qaCipher=original.slice(0,begin).replace(/^import .* from '@noble\/hashes\/.*$/gm,'')+`
import {requireNativeModule} from 'expo-modules-core';
async function key(pass:string,salt:Uint8Array){
 const worker=requireNativeModule<{derive(pass:string,salt:string,iterations:number):Promise<string>}>('OracleQaKdf');
 const output=bytes(await worker.derive(pass,base64(salt),ITERATIONS),32);
 if(output.length!==32)throw Error('QA key unavailable');
 return output;
}
`+original.slice(end);
if(qaCipher.includes('pbkdf2Async'))throw Error('QA must never fall back to JS key derivation');
writeFileSync(join(analysis,'qaFixtureCipher.ts'),qaCipher);
// Metro consumes the real TypeScript, not the Node core-test output.
// Apply the same relative specifier normalisation as the hosted export.
function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())walk(p);else if(/\.(ts|tsx)$/.test(e.name)){const before=readFileSync(p,'utf8'),after=before.replace(/(['"])(\.\.?\/[^'"]+?)\.js\1/g,'$1$2$1');if(before!==after)writeFileSync(p,after);}}}
for(const dir of ['src','app'])if(existsSync(join(root,dir)))walk(join(root,dir));
console.log('QA package isolated:',config.expo.android.package);
