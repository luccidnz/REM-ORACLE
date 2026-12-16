import test from 'node:test';import assert from 'node:assert/strict';import {ambienceEnvelope,ambienceGain,parseUniversePreferences} from '../.core-build/src/core/map/universePreferences.js';
test('sound startup gain is smooth, monotone, bounded and handles invalid progress',()=>{for(const v of [.06,.16,.28,100,NaN,-1]){let last=0;for(let i=0;i<=100;i++){const g=ambienceEnvelope(v,i/100);assert.ok(g>=last&&g<=.22);last=g;}assert.equal(last,ambienceGain(v));assert.equal(ambienceEnvelope(v,NaN),0);assert.equal(ambienceEnvelope(v,-1),0);assert.equal(ambienceEnvelope(v,2),ambienceGain(v));}});
test('invalid preference patch cannot create unsupported soundscape or excessive volume',()=>{const v=parseUniversePreferences(JSON.stringify({soundscape:'bad',material:'bad',volume:2,waves:false,drift:false}));assert.equal(v.soundscape,'beyond-the-waking-veil');assert.equal(v.volume,.16);assert.equal(v.material,'original');assert.equal(v.waves,false);assert.equal(v.drift,false);});

test('retired soundscape preferences resolve to the signature track without changing other settings',()=>{for(const soundscape of ['tidal-veil','mist-forest','astral-current','beyond-the-waking-veil']){const v=parseUniversePreferences(JSON.stringify({soundscape,volume:.06,material:'ember',waves:false,drift:false}));assert.deepEqual(v,{soundscape:'beyond-the-waking-veil',volume:.06,material:'ember',waves:false,drift:false});}});

test('near-silent gain is lower than whisper, and every old preference remains valid',()=>{
 assert.ok(ambienceGain(.02)<ambienceGain(.06)/2);
 for(const v of [.02,.06,.16,.28])assert.equal(parseUniversePreferences(JSON.stringify({volume:v})).volume,v);
 assert.equal(ambienceEnvelope(.02,0),0);assert.equal(ambienceEnvelope(.02,1),ambienceGain(.02));
});
