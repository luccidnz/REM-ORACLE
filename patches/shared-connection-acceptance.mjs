import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
// The legacy regression lives inside the immutable base ZIP. Keep every
// assertion, but point connection-source checks to the shared implementation.
// The overlay may already contain the migrated regression; validate either shape.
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
if(!/readSource\(['"][^'"]*\/ConnectionField\.tsx['"]\)/.test(updated)||
   !/assert\.match\(connections,\s*\/vertexColors\/\)/.test(updated)||
   !/assert\.match\(connections,\s*\/connectionColourForReasons\/\)/.test(updated))
  throw Error('Unexpected legacy renderer regression shape');
if(updated!==block)writeFileSync(path,before.slice(0,offset)+updated+before.slice(end));
console.log(updated===block?'Shared connection acceptance already migrated':'Legacy renderer acceptance redirected to shared connection implementation');
