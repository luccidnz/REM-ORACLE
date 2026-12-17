import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
// The legacy regression lives inside the immutable base ZIP. Keep every
// assertion, but point connection-source checks to the shared implementation.
const root=process.argv[2];
if(!root)throw Error('Missing assembled source directory');
const path=join(root,'tests/render-policy.test.mjs');
const before=readFileSync(path,'utf8');
const title='cinematic renderer consumes the adaptive render profile without extra line draw calls';
const offset=before.indexOf(title);
if(offset<0)throw Error('Legacy renderer regression not found');
const next=before.indexOf('\ntest(',offset);
const end=next<0?before.length:next;
const block=before.slice(offset,end);
const updated=block.replace(/DreamConnections(?:\.web)?\.tsx/g,'ConnectionField.tsx');
if(updated===block||!updated.includes('vertexColors'))throw Error('Unexpected legacy renderer regression shape');
writeFileSync(path,before.slice(0,offset)+updated+before.slice(end));
console.log('Legacy renderer acceptance redirected to shared connection implementation');
