/* FRET.IO maritime prototype v5 — plain JavaScript, no dependencies. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const mode = document.body?.dataset.mode || 'maritime';
  const STORAGE_KEY = mode === 'maritime' ? 'fretio.maritime.v2.manifest' : 'fretio.'+mode+'.v6.manifest';
  // Illustrative equipment dimensions/payloads; verify against actual carrier/container.
  const containers = mode === 'road' ? {
    van:{length:4.3,width:1.8,height:1.9,payloadKg:1200}, rigid:{length:7.5,width:2.45,height:2.7,payloadKg:12000}, semi:{length:13.6,width:2.45,height:2.7,payloadKg:24000}, mega:{length:13.6,width:2.48,height:3,payloadKg:24000}
  } : {
    '20': { name: '20′ dry', length: 5.90, width: 2.35, height: 2.39, payloadKg: 28000 },
    '40': { name: '40′ dry', length: 12.03, width: 2.35, height: 2.39, payloadKg: 27000 },
    '40HC': { name: '40′ high cube', length: 12.03, width: 2.35, height: 2.69, payloadKg: 26000 }
  };
  const conversion = { m: 1, cm: .01, mm: .001 };
  const format = (n, digits = 0) => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: digits, minimumFractionDigits: digits });
  const packagingNames = {loose:'Colis non palettisés',euro:'Palette Europe',iso:'Palette 120 × 100 cm',other:'Autre palette / caisse'};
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
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); $('save-status').textContent='Marchandises enregistrées sur cet appareil'; }
    catch { $('save-status').textContent='Enregistrement impossible — stockage indisponible'; }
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
    $('line-count').textContent = `${items.length} ligne${items.length === 1 ? '' : 's'}`;
    $('empty-state').hidden = items.length > 0;
    $('manifest-wrap').hidden = items.length === 0;
    $('clear-all').hidden = items.length === 0;
    $('open-assessment').disabled = items.length === 0;
    const body = $('manifest-body'); body.replaceChildren();
    items.forEach(item => {
      const tr = document.createElement('tr');
      const cell = (txt,cls) => { const td=document.createElement('td'); if(cls) td.className=cls; td.textContent=txt; tr.append(td); return td; };
      const name = cell(item.name,'unit-name');
      const meta = document.createElement('small'); meta.className='unit-meta'; meta.textContent = [packagingNames[item.packaging] || 'Conditionnement non précisé',item.stackable?'Gerbable':'Non gerbable',item.fragile?'Fragile':'Non fragile',item.rotate?'Rotation autorisée':'Orientation fixe',...(item.hazmat?['Marchandise dangereuse déclarée']:[])].join(' · ');name.append(meta);
      cell(format(item.qty)); cell(`${format(item.length,3)} × ${format(item.width,3)} × ${format(item.height,3)}`,'dimensions');
      cell(format(item.kg*item.qty,1));
      const action = document.createElement('td'); action.className='row-actions';
      for(const [label,handler] of [[ 'Modifier',()=>beginEdit(item.id)],[ 'Supprimer',()=>deleteItem(item.id)]]) { const button=document.createElement('button');button.type='button';button.className='action-button '+(label==='Supprimer'?'delete':'edit');button.textContent=label;button.setAttribute('aria-label',`${label} ${item.name}`);button.addEventListener('click',handler); action.append(button); }
      tr.append(action);body.append(tr);
    });
    renderAssessment();
  }
  function refreshExamples() {
    const factor=conversion[$('item-unit').value];
    ['length','width','height'].forEach((key,i)=>$('item-'+key).placeholder='Ex. : '+Number(([1.2,.8,1][i]/factor).toPrecision(10)));
  }
  function fieldError(id,message) {
    const el=$(id); el.setAttribute('aria-invalid','true');el.setAttribute('aria-describedby','form-error');showError(message);el.focus();
  }
  function beginEdit(id) {
    const x = items.find(item=>item.id===id); if(!x) return;
    editingId=id;
    if(mode==='road') $('item-hazmat').checked=!!x.hazmat;
    document.dispatchEvent(new CustomEvent('fret:edit'));
    $('item-packaging').value=packagingNames[x.packaging]?x.packaging:'unspecified';$('item-name').value=x.name;$('item-quantity').value=x.qty;
    $('item-unit').value='m';refreshExamples();$('item-length').value=x.length;$('item-width').value=x.width;$('item-height').value=x.height;
    $('item-weight').value=x.kg;$('item-stackable').checked=x.stackable;$('item-fragile').checked=x.fragile;$('item-rotate').checked=x.rotate;
    $('save-item').firstChild.textContent='Enregistrer ';
    $('cancel-edit').hidden=false;clearError();$('cargo-form-heading').scrollIntoView({behavior:'smooth',block:'start'});$('item-name').focus();
  }
  function endEdit() { editingId=null;$('cargo-form').reset();$('item-rotate').checked=true;$('item-unit').value='m';refreshExamples();$('save-item').firstChild.textContent='Ajouter ';$('cancel-edit').hidden=true;clearError(); }
  function deleteItem(id) { const x=items.find(z=>z.id===id);if(!x || !confirm(`Supprimer « ${x.name} » du récapitulatif ?`))return;items=items.filter(z=>z.id!==id);if(editingId===id)endEdit();persist();renderManifest(); }
  function putNotice(root,kind,title,description) { const box=document.createElement('div');box.className=`notice ${kind}`;const strong=document.createElement('strong');strong.textContent=title;const p=document.createElement('p');p.textContent=description;box.append(strong,p);root.append(box); }
  function renderAssessment() {
    if(mode==='air') {
      const t=total(), divisor=Number($('container-select').value), hasItems=items.length>0;
      $('assessment-empty').hidden=hasItems;$('assessment-results').hidden=!hasItems;
      if(!hasItems)return;
      const volumetric=t.volume*1000000/divisor, taxable=Math.max(t.kg,volumetric);
      $('result-estimate').textContent=format(taxable,2)+' kg';
      $('vol-pct').textContent=format(volumetric,2)+' kg';$('weight-pct').textContent=format(t.kg,2)+' kg';
      $('vol-bar').style.width=(taxable?volumetric/taxable*100:0)+'%';$('weight-bar').style.width=(taxable?t.kg/taxable*100:0)+'%';
      $('assessment-detail').textContent='Estimation sans arrondi tarifaire : volume × 1 000 000 / diviseur.';
      const notices=$('assessment-notices');notices.replaceChildren();
      putNotice(notices,'neutral','À confirmer auprès du transporteur','Le poids taxable final dépend des règles de calcul, d’arrondi et du service choisi.');
      return;
    }
    const c = containers[$('container-select').value];
    $('spec-length').textContent=`${format(c.length,2)} m`;$('spec-width').textContent=`${format(c.width,2)} m`;$('spec-height').textContent=`${format(c.height,2)} m`;
    const hasItems = items.length>0;$('assessment-empty').hidden=hasItems;$('assessment-results').hidden=!hasItems;
    if (!hasItems) return;
    const t=total(), capacity=c.length*c.width*c.height;
    const byVolume=Math.ceil(t.volume/capacity), byWeight=Math.ceil(t.kg/c.payloadKg), minimum=Math.max(1,byVolume,byWeight);
    $('result-estimate').textContent=`${format(minimum)} ${mode==='road'?'véhicule':'conteneur'}${minimum===1?'':'s'}`;
    const percentVolume=t.volume/(minimum*capacity)*100, percentWeight=t.kg/(minimum*c.payloadKg)*100;
    $('vol-pct').textContent=`${format(percentVolume,1)}%`;$('weight-pct').textContent=`${format(percentWeight,1)}%`;
    $('vol-bar').style.width=`${Math.min(100,percentVolume)}%`;$('weight-bar').style.width=`${Math.min(100,percentWeight)}%`;
    $('assessment-detail').textContent=`Minimum théorique : ${byVolume} selon le volume, ${byWeight} selon la charge utile. Capacité indicative : ${format(capacity,2)} m³ / ${format(c.payloadKg)} kg par ${mode==='road'?'véhicule':'conteneur'}.`;
    const notices=$('assessment-notices');notices.replaceChildren();
    const incompatible=items.map(x=>({item:x,fit:compatibility(x,c)})).filter(x=>!x.fit.possible);
    if(incompatible.length) {
      incompatible.forEach(({item,fit})=>{const reasons=[];if(!fit.upright)reasons.push('hauteur supérieure à la hauteur intérieure');if(!fit.footprint)reasons.push('dimensions au sol incompatibles avec l’orientation autorisée');if(!fit.mass)reasons.push('poids unitaire supérieur à la charge utile indicative');putNotice(notices,'danger',`Incompatibilité : ${item.name}`,reasons.join('; ')+'.');});
      putNotice(notices,'warn','Estimation insuffisante','Au moins une unité dépasse les dimensions ou la charge utile indicative. Vérifiez le matériel ou le conditionnement.');
    } else {
      putNotice(notices,'good','Aucune incompatibilité dimensionnelle individuelle détectée','Les dimensions et le poids unitaires respectent les limites indicatives. Le chargement complet n’est pas vérifié.');
    }
    if(items.some(x=>x.fragile || !x.stackable))putNotice(notices,'warn','Contraintes de manutention','Les marchandises fragiles ou non gerbables peuvent nécessiter davantage de place.');
    if(t.volume>0 && t.kg>0)putNotice(notices,'neutral','Choix commercial à confirmer',mode==='road'?'Comparez les offres de groupage et de camion complet avant réservation.':'Comparez les offres de groupage et de conteneur complet avant réservation.');
    if(mode==='road' && items.some(x=>x.hazmat))putNotice(notices,'warn','Marchandise dangereuse déclarée','Faites vérifier les conditions de transport par votre transporteur ou conseiller compétent. Aucun contrôle réglementaire n’est réalisé.');
  }
  $('cargo-form').addEventListener('submit',event=>{
    event.preventDefault();clearError();
    const raw=[$('item-length').value,$('item-width').value,$('item-height').value].map(Number);
    const multiplier=conversion[$('item-unit').value];
    const qty=Number($('item-quantity').value),kg=Number($('item-weight').value);
    const item={id:editingId || (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`),name:$('item-name').value.trim(),packaging:$('item-packaging').value,qty,length:raw[0]*multiplier,width:raw[1]*multiplier,height:raw[2]*multiplier,kg,stackable:$('item-stackable').checked,fragile:$('item-fragile').checked,rotate:$('item-rotate').checked,hazmat:mode==='road' && $('item-hazmat').checked};
    if(!item.name) return fieldError('item-name','Saisissez une désignation.');
    if(!Number.isSafeInteger(qty)||qty<1||qty>100000) return fieldError('item-quantity','Saisissez une quantité entière comprise entre 1 et 100 000.');
    for(const key of ['length','width','height']){
      if(!$( 'item-'+key).value.trim() || !Number.isFinite(item[key]) || item[key]<=0 || item[key]>1000)
        return fieldError('item-'+key,'Saisissez '+({length:'une longueur',width:'une largeur',height:'une hauteur'}[key])+' positive (maximum 1 000 m).');
    }
    if(!$('item-weight').value.trim() || !Number.isFinite(kg)||kg<0||kg>1e9) return fieldError('item-weight','Saisissez le poids brut en kg (entre 0 et 1 milliard de kg).');
    if(editingId){const i=items.findIndex(x=>x.id===editingId);if(i<0){endEdit();return;}items[i]=item;}
    else {if(items.length>=500){showError('Limite de 500 lignes atteinte.');return;}items.push(item);}
    endEdit();persist();renderManifest();$('item-name').focus();
  });
  $('item-unit').addEventListener('change',()=>{refreshExamples();clearError();});
  $('cargo-form').addEventListener('input',clearError);
  refreshExamples();
  $('cancel-edit').addEventListener('click',endEdit);
  $('clear-all').addEventListener('click',()=>{if(!confirm('Supprimer toutes les marchandises de ce mode de transport ?'))return;items=[];endEdit();persist();renderManifest();});
  $('container-select').addEventListener('change',renderAssessment);
  renderManifest();
})();
