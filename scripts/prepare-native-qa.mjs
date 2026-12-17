// Run only on disposable assembled source, never on the production checkout.
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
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
// Metro consumes the real TypeScript, not the Node core-test output.
// Apply the same relative specifier normalisation as the hosted export.
function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())walk(p);else if(/\.(ts|tsx)$/.test(e.name)){const before=readFileSync(p,'utf8'),after=before.replace(/(['"])(\.\.?\/[^'"]+?)\.js\1/g,'$1$2$1');if(before!==after)writeFileSync(p,after);}}}
for(const dir of ['src','app'])if(existsSync(join(root,dir)))walk(join(root,dir));
console.log('QA package isolated:',config.expo.android.package);
