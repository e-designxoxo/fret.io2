/* Presentation only. Cargo calculations stay in maritime.js. */
(() => {
  const stages = ['cargo','manifest','estimate'];
  const go = (stage, focus = true) => {
    if (!stages.includes(stage)) return;
    stages.forEach(key => document.getElementById('stage-'+key).hidden = key !== stage);
    document.querySelectorAll('.stage-link').forEach(button => {
      if (button.dataset.stage === stage) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
    if (focus) {
      const heading = document.querySelector('#stage-'+stage+' h2');
      heading.tabIndex = -1;
      heading.focus();
    }
  };
  document.querySelectorAll('[data-stage]').forEach(button => button.addEventListener('click', () => go(button.dataset.stage)));
  document.getElementById('open-assessment').addEventListener('click',()=>go('estimate'));
  document.addEventListener('fret:edit',()=>go('cargo',false));
  document.addEventListener('keydown', e => {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.querySelector('dialog[open]')) return;
    const target = {n:'cargo',r:'manifest',e:'estimate'}[e.key.toLowerCase()];
    if (target) { e.preventDefault(); go(target); if(target==='cargo')document.getElementById('item-name').focus(); }
  });
  const print = () => window.print();
  document.getElementById('print-plan').addEventListener('click',print);
  document.querySelector('.print-extra').addEventListener('click',print);
  window.addEventListener('beforeprint',()=> {
    const origin=document.getElementById('origin').value.trim(), destination=document.getElementById('destination-port').value.trim();
    document.querySelector('.print-only').textContent='Rapport préliminaire — ni devis ni validation du chargement.'+(origin||destination?' Trajet : '+(origin||'Non renseigné')+' → '+(destination||'Non renseigné')+'.':'');
  });
  const intro = document.getElementById('intro');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try { seen = sessionStorage.getItem('fretio.intro.seen') === '1'; } catch {}
  if (seen || reduced || typeof intro.showModal !== 'function') return;
  let timer;
  let closing = false;
  const finish = () => {
    if (closing) return;
    closing = true;
    clearTimeout(timer);
    try { sessionStorage.setItem('fretio.intro.seen','1'); } catch {}
    intro.classList.add('splash-out');
    setTimeout(() => { if (intro.open) intro.close(); }, 320);
  };
  intro.showModal();
  timer = setTimeout(finish, 1800);
  document.getElementById('skip-intro').addEventListener('click', finish);
  intro.addEventListener('cancel', e => { e.preventDefault(); finish(); });
})();
