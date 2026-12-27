(() => {
  const host = document.getElementById('hello');
  const button = host.querySelector('button');
  const guest = document.getElementById('hello-guest');
  const target = guest.href;
  const canvas = guest.querySelector('canvas');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let model, loading, checking, started = 0, remaining = 10000, timer, visible = false;
  button.disabled = true;
  function labels() {
    const english = document.documentElement.lang === 'en';
    button.setAttribute('aria-label', guest.hidden
      ? (english ? 'Say hello to my mini-me' : '让小小的我出来打招呼')
      : (english ? 'Hide my mini-me' : '收起分身'));
    guest.setAttribute('aria-label',english ? 'Visit my 3D home' : '去我的 3D 小屋');
  }
  labels();
  new MutationObserver(labels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

  function preload() {
    if (!loading) loading = import('./figure.js')
      .then(module => module.create(canvas))
      .then(actor => {
        model = actor;
        if (!guest.hidden && visible && !document.hidden) actor.wave();
      })
      .catch(() => { loading = null; }); // Keep the transparent portrait and link on unsupported devices.
  }
  function awaken() {
    host.classList.add('awake');
    button.disabled = false;
    remaining = 0;
    if (!navigator.connection?.saveData) preload();
  }
  function visibility() {
    const here = visible && !document.hidden;
    if (remaining > 0) {
      if (here && !timer) {
        started = performance.now();
        timer = setTimeout(awaken, remaining);
      } else if (!here && timer) {
        clearTimeout(timer);
        timer = null;
        remaining = Math.max(1,remaining - (performance.now() - started));
      }
    }
    if (model) {
      if (here && !guest.hidden) model.resume();
      else model.pause();
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visibility();
  }).observe(host);
  document.addEventListener('visibilitychange',visibility);

  // Both domains host the same house. Keep a secure route while the new certificate is pending.
  async function chooseEntry() {
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 3500);
    try {
      const response = await fetch(target, {credentials:'omit',referrerPolicy:'no-referrer',signal:abort.signal,redirect:'error'});
      guest.href = response.ok ? target : 'https://jianqiaoji.me/';
    } catch { guest.href = 'https://jianqiaoji.me/'; }
    finally { clearTimeout(timeout); }
  }
  function toggle() {
    const open = guest.hidden;
    guest.hidden = !open;
    host.classList.toggle('open',open);
    button.setAttribute('aria-expanded',String(open));
    labels();
    if (open) {
      if (!checking) checking = chooseEntry().finally(()=>{checking=null});
      if (model) model.wave();
      else preload();
      if (button.matches(':focus-visible')) guest.focus({preventScroll:true});
    } else {
      model?.pause();
      guest.classList.remove('ready');
    }
  }
  guest.addEventListener('click', async event => {
    if (!checking || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    await checking;
    if (!guest.hidden) location.assign(guest.href);
  });
  button.addEventListener('click',toggle);
  document.addEventListener('keydown',event=>{
    if (event.key === 'Escape' && !guest.hidden) {
      const focused = host.contains(document.activeElement);
      toggle();
      if (focused) button.focus({preventScroll:true});
    }
  });
  motion.addEventListener('change',()=>{if (model && !guest.hidden) model.wave()});
})();
