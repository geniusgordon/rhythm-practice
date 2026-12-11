import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptsPracticeKey} from '../src/practice-keyboard.js';
const event=(tagName,type,extra={})=>({target:{tagName,type},...extra});
test('page practice accepts letters after speed buttons and number fields without taking arrow keys',()=>{
  for(const tag of ['BODY','BUTTON','DIV'])assert.equal(acceptsPracticeKey(event(tag)),true);
  assert.equal(acceptsPracticeKey(event('INPUT','number')),true);
  for(const tag of ['SELECT','TEXTAREA'])assert.equal(acceptsPracticeKey(event(tag)),false);
  assert.equal(acceptsPracticeKey(event('INPUT','text')),false);
  assert.equal(acceptsPracticeKey({target:{isContentEditable:true}}),false);
  assert.equal(acceptsPracticeKey(event('BUTTON',null,{defaultPrevented:true})),false);
  for(const role of ['combobox','listbox','option','dialog']) {
    const target={tagName:'SPAN',closest:selector=>selector.includes(`[role="${role}"]`)?{}:null};
    assert.equal(acceptsPracticeKey({target}),false,role);
  }
  for(const flag of ['repeat','isComposing','ctrlKey','altKey','metaKey'])assert.equal(acceptsPracticeKey(event('BODY',null,{[flag]:true})),false);
});
