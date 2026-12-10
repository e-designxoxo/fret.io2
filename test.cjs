const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const all = {};
class El {
 constructor(){this.value='';this.checked=false;this.hidden=false;this.style={};this.events={};this.children=[];this.firstChild={textContent:''};this.attrs={};this.textContent='';}
 addEventListener(name,fn){this.events[name]=fn}
 setAttribute(k,v){this.attrs[k]=v}
 removeAttribute(k){delete this.attrs[k]}
 focus(){} scrollIntoView(){}
 replaceChildren(){this.children=[]}
 append(...nodes){this.children.push(...nodes)}
 reset(){}
}
const $ = id=>all[id]??=new El();
$('container-select').value='20';$('item-unit').value='m';
const store={};
const doc={getElementById:$,querySelectorAll:()=>[],createElement:()=>new El(),dispatchEvent:()=>{}};
vm.runInNewContext(fs.readFileSync(__dirname+'/maritime.js','utf8'),{document:doc,localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},confirm:()=>true,CustomEvent:class{},console});
const submit=()=> $('cargo-form').events.submit({preventDefault(){}});
$('item-name').value='Boxes';$('item-quantity').value='2';$('item-unit').value='cm';$('item-length').value='120';$('item-width').value='80';$('item-height').value='100';$('item-packaging').value='euro';
submit();assert.match($('form-error').textContent,/gross weight/);
$('item-weight').value='250';submit();
assert.equal($('metric-units').textContent,'2');assert.equal($('metric-volume').textContent,'1.920');assert.equal($('metric-weight').textContent,'0.500');assert.equal($('open-assessment').disabled,false);
const row=$('manifest-body').children[0];row.children.at(-1).children[0].events.click();
assert.equal($('item-name').value,'Boxes');assert.equal($('item-length').value,1.2);
$('cancel-edit').events.click();assert.equal($('metric-units').textContent,'2');
assert.equal(JSON.parse(store['fretio.maritime.v2.manifest']).length,1);
$('manifest-body').children[0].children.at(-1).children[1].events.click();assert.equal($('metric-units').textContent,'0');assert.equal($('open-assessment').disabled,true);
console.log('PASS: missing weight, explicit conversion, totals, edit/cancel, persistence, confirmed deletion.');
