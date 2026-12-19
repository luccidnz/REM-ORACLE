import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dreamStep,immersiveKey} from '../.core-build/src/core/map/horizonNavigation.js';

test('Immersive browsing follows only the supplied scene in both directions',()=>{
  const a={id:'a'},b={id:'b'},c={id:'c'};
  const scene=Object.freeze([a,b,c]);
  assert.equal(dreamStep([],null,1),null);
  assert.equal(dreamStep([a],null,1),a);
  assert.equal(dreamStep([a],'a',-1),null);
  assert.equal(dreamStep(scene,null,-1),c);
  assert.equal(dreamStep(scene,'a',-1),c);
  assert.equal(dreamStep(scene,'a',1),b);
  assert.equal(dreamStep(scene,'c',1),a);
  assert.equal(dreamStep([a,c],'b',1),a);
  assert.equal(dreamStep([a,c],'c',-1),a);
});

test('Immersive keys respect browser shortcuts, composition and held keys',()=>{
  for(const [key,action] of Object.entries({ArrowRight:'next',ArrowLeft:'previous','+':'in','=':'in','-':'out',Escape:'exit'})){
    assert.equal(immersiveKey({key}),action);
    for(const flag of ['altKey','ctrlKey','metaKey','repeat','isComposing','defaultPrevented'])
      assert.equal(immersiveKey({key,[flag]:true}),null);
  }
  assert.equal(immersiveKey({key:'+',shiftKey:true}),'in');
  assert.equal(immersiveKey({key:'ArrowLeft',shiftKey:true}),null);
  assert.equal(immersiveKey({key:'Tab'}),null);
});
