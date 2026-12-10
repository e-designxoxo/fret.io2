/* FRET.IO maritime prototype v5 — plain JavaScript, no dependencies. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const STORAGE_KEY = 'fretio.maritime.v2.manifest';
  // Illustrative equipment dimensions/payloads; verify against actual carrier/container.
  const containers = {
    '20': { name: '20′ dry', length: 5.90, width: 2.35, height: 2.39, payloadKg: 28000 },
    '40': { name: '40′ dry', length: 12.03, width: 2.35, height: 2.39, payloadKg: 27000 },
    '40HC': { name: '40′ high cube', length: 12.03, width: 2.35, height: 2.69, payloadKg: 26000 }
  };
  const conversion = { m: 1, cm: .01, mm: .001 };
  const format = (n, digits = 0) => Number(n).toLocaleString('en-GB', { maximumFractionDigits: digits, minimumFractionDigits: digits });
  const packagingNames = {loose:'Loose cargo / boxes',euro:'Euro pallet',iso:'ISO pallet',other:'Other pallet / crate'};
  const volume = item => item.length * item.width * item.height;
  let items = readSaved();
  let editingId = null;
  function validItem(x) {
    return x && typeof x.id === 'string' && typeof x.name === 'string' && x.name.length <= 100 &&
      Number.isSafeInteger(x.qty) && x.qty >= 1 && x.qty <= 100000 &&
      [x.length,x.width,x.height].every(n => Number.isFinite(n) && n > 0 && n <= 1000) &&
      Number.isFinite(x.kg) && x.kg >= 0 && x.kg <= 1e9 &&
      typeof x.stackable === 'boolean' && typeof x.fragile === 'boolean' && typeof x.rotate === 'boolean';
  }
  function readSaved() {
    try { const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); return Array.isArray(parsed) ? parsed.filter(validItem).slice(0, 500) : []; }
    catch { return []; }
  }
  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); $('save-status').textContent='Cargo saved on this device'; }
    catch { $('save-status').textContent='Cargo not saved — storage unavailable'; }
  }
  function showError(text) { $('form-error').textContent = text; $('form-error').hidden = false; }
  function clearError() { document.querySelectorAll('[aria-invalid=true]').forEach(el=>{el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby');}); $('form-error').hidden = true; $('form-error').textContent = ''; }
  function total() { return items.reduce((a,x) => ({ units: a.units + x.qty, volume: a.volume + volume(x)*x.qty, kg: a.kg + x.kg*x.qty }), { units: 0, volume: 0, kg: 0 }); }
  function dimensionOptions(x) { return x.rotate ? [[x.length,x.width],[x.width,x.length]] : [[x.length,x.width]]; }
  function compatibility(item,c) {
    // A conservative necessary-condition test only: no proof that a set can be packed.
    const upright = item.height <= c.height;
    const footprint = dimensionOptions(item).some(([l,w])=>l <= c.length && w <= c.width);
    const mass = item.kg <= c.payloadKg;
    return { upright, footprint, mass, possible: upright && footprint && mass };
  }
  function renderManifest() {
    const t = total();
    $('metric-units').textContent = format(t.units);
    $('metric-volume').textContent = format(t.volume,3);
    $('metric-weight').textContent = format(t.kg/1000,3);
    $('line-count').textContent = `${items.length} line${items.length === 1 ? '' : 's'}`;
    $('empty-state').hidden = items.length > 0;
    $('manifest-wrap').hidden = items.length === 0;
    $('clear-all').hidden = items.length === 0;
    $('open-assessment').disabled = items.length === 0;
    const body = $('manifest-body'); body.replaceChildren();
    items.forEach(item => {
      const tr = document.createElement('tr');
      const cell = (txt,cls) => { const td=document.createElement('td'); if(cls) td.className=cls; td.textContent=txt; tr.append(td); return td; };
      const name = cell(item.name,'unit-name');
      const meta = document.createElement('small'); meta.className='unit-meta'; meta.textContent = [packagingNames[item.packaging] || 'Packaging unspecified',item.stackable?'Stackable':'Non-stackable',item.fragile?'Fragile':'Standard',item.rotate?'Can turn':'Fixed orientation'].join(' · ');name.append(meta);
      cell(format(item.qty)); cell(`${format(item.length,3)} × ${format(item.width,3)} × ${format(item.height,3)}`,'dimensions');
      cell(format(item.kg*item.qty,1));
      const action = document.createElement('td'); action.className='row-actions';
      for(const [label,handler] of [['Edit',()=>beginEdit(item.id)],['Delete',()=>deleteItem(item.id)]]) { const button=document.createElement('button');button.type='button';button.className='action-button '+label.toLowerCase();button.textContent=label;button.setAttribute('aria-label',`${label} ${item.name}`);button.addEventListener('click',handler); action.append(button); }
      tr.append(action);body.append(tr);
    });
    renderAssessment();
  }
  function refreshExamples() {
    const factor=conversion[$('item-unit').value];
    ['length','width','height'].forEach((key,i)=>$('item-'+key).placeholder='e.g. '+Number(([1.2,.8,1][i]/factor).toPrecision(10)));
  }
  function fieldError(id,message) {
    const el=$(id); el.setAttribute('aria-invalid','true');el.setAttribute('aria-describedby','form-error');showError(message);el.focus();
  }
  function beginEdit(id) {
    const x = items.find(item=>item.id===id); if(!x) return;
    editingId=id;
    document.dispatchEvent(new CustomEvent('fret:edit'));
    $('item-packaging').value=packagingNames[x.packaging]?x.packaging:'unspecified';$('item-name').value=x.name;$('item-quantity').value=x.qty;
    $('item-unit').value='m';refreshExamples();$('item-length').value=x.length;$('item-width').value=x.width;$('item-height').value=x.height;
    $('item-weight').value=x.kg;$('item-stackable').checked=x.stackable;$('item-fragile').checked=x.fragile;$('item-rotate').checked=x.rotate;
    $('save-item').firstChild.textContent='Save changes ';
    $('cancel-edit').hidden=false;clearError();$('cargo-form-heading').scrollIntoView({behavior:'smooth',block:'start'});$('item-name').focus();
  }
  function endEdit() { editingId=null;$('cargo-form').reset();$('item-rotate').checked=true;$('item-unit').value='m';refreshExamples();$('save-item').firstChild.textContent='Add cargo ';$('cancel-edit').hidden=true;clearError(); }
  function deleteItem(id) { const x=items.find(z=>z.id===id);if(!x || !confirm(`Delete “${x.name}” from the manifest?`))return;items=items.filter(z=>z.id!==id);if(editingId===id)endEdit();persist();renderManifest(); }
  function putNotice(root,kind,title,description) { const box=document.createElement('div');box.className=`notice ${kind}`;const strong=document.createElement('strong');strong.textContent=title;const p=document.createElement('p');p.textContent=description;box.append(strong,p);root.append(box); }
  function renderAssessment() {
    const c = containers[$('container-select').value];
    $('spec-length').textContent=`${format(c.length,2)} m`;$('spec-width').textContent=`${format(c.width,2)} m`;$('spec-height').textContent=`${format(c.height,2)} m`;
    const hasItems = items.length>0;$('assessment-empty').hidden=hasItems;$('assessment-results').hidden=!hasItems;
    if (!hasItems) return;
    const t=total(), capacity=c.length*c.width*c.height;
    const byVolume=Math.ceil(t.volume/capacity), byWeight=Math.ceil(t.kg/c.payloadKg), minimum=Math.max(1,byVolume,byWeight);
    $('result-estimate').textContent=`${format(minimum)} container${minimum===1?'':'s'}`;
    const percentVolume=t.volume/(minimum*capacity)*100, percentWeight=t.kg/(minimum*c.payloadKg)*100;
    $('vol-pct').textContent=`${format(percentVolume,1)}%`;$('weight-pct').textContent=`${format(percentWeight,1)}%`;
    $('vol-bar').style.width=`${Math.min(100,percentVolume)}%`;$('weight-bar').style.width=`${Math.min(100,percentWeight)}%`;
    $('assessment-detail').textContent=`Aggregate lower bound: ${byVolume} by volume, ${byWeight} by payload. Nominal capacity ${format(capacity,2)} m³ / ${format(c.payloadKg)} kg per container.`;
    const notices=$('assessment-notices');notices.replaceChildren();
    const incompatible=items.map(x=>({item:x,fit:compatibility(x,c)})).filter(x=>!x.fit.possible);
    if(incompatible.length) {
      incompatible.forEach(({item,fit})=>{const reasons=[];if(!fit.upright)reasons.push('height exceeds internal height');if(!fit.footprint)reasons.push('footprint does not fit in allowed orientation');if(!fit.mass)reasons.push('single-unit weight exceeds nominal payload');putNotice(notices,'danger',`Not compatible: ${item.name}`,reasons.join('; ')+'.');});
      putNotice(notices,'warn','Capacity count is not feasible as shown','At least one item fails an individual dimension or payload check. Choose alternative equipment or revise shipment packaging.');
    } else {
      putNotice(notices,'good','No individual envelope conflicts detected','Individual size and weight checks passed. Packing is not verified.');
    }
    if(items.some(x=>x.fragile || !x.stackable))putNotice(notices,'warn','Handling requirements recorded','Fragile or non-stackable cargo may need more space.');
    if(t.volume>0 && t.kg>0)putNotice(notices,'neutral','Commercial routing remains open','Compare LCL and FCL quotes before booking.');
  }
  $('cargo-form').addEventListener('submit',event=>{
    event.preventDefault();clearError();
    const raw=[$('item-length').value,$('item-width').value,$('item-height').value].map(Number);
    const multiplier=conversion[$('item-unit').value];
    const qty=Number($('item-quantity').value),kg=Number($('item-weight').value);
    const item={id:editingId || (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`),name:$('item-name').value.trim(),packaging:$('item-packaging').value,qty,length:raw[0]*multiplier,width:raw[1]*multiplier,height:raw[2]*multiplier,kg,stackable:$('item-stackable').checked,fragile:$('item-fragile').checked,rotate:$('item-rotate').checked};
    if(!item.name) return fieldError('item-name','Enter a cargo name.');
    if(!Number.isSafeInteger(qty)||qty<1||qty>100000) return fieldError('item-quantity','Enter a whole quantity from 1 to 100,000.');
    for(const key of ['length','width','height']){
      if(!$( 'item-'+key).value.trim() || !Number.isFinite(item[key]) || item[key]<=0 || item[key]>1000)
        return fieldError('item-'+key,'Enter a positive '+key+' (maximum 1,000 m).');
    }
    if(!$('item-weight').value.trim() || !Number.isFinite(kg)||kg<0||kg>1e9) return fieldError('item-weight','Enter gross weight in kg (0 or more, maximum 1 billion kg).');
    if(editingId){const i=items.findIndex(x=>x.id===editingId);if(i<0){endEdit();return;}items[i]=item;}
    else {if(items.length>=500){showError('Manifest limit reached (500 item lines).');return;}items.push(item);}
    endEdit();persist();renderManifest();$('item-name').focus();
  });
  $('item-unit').addEventListener('change',()=>{refreshExamples();clearError();});
  $('cargo-form').addEventListener('input',clearError);
  refreshExamples();
  $('cancel-edit').addEventListener('click',endEdit);
  $('clear-all').addEventListener('click',()=>{if(!confirm('Clear the entire maritime manifest?'))return;items=[];endEdit();persist();renderManifest();});
  $('container-select').addEventListener('change',renderAssessment);
  renderManifest();
})();
