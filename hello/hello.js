(() => {
  const host = document.getElementById('hello');
  const button = host.querySelector('button');
  const guest = document.getElementById('hello-guest');
  const canvas = guest.querySelector('canvas');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let model, loading, started = 0, remaining = 10000, timer, visible = false;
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
    host.classList.toggle('resting', !here);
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

  function toggle() {
    const open = guest.hidden;
    guest.hidden = !open;
    host.classList.toggle('open',open);
    button.setAttribute('aria-expanded',String(open));
    labels();
    if (open) {
      host.classList.add('discovered');
      if (model) model.wave();
      else preload();
      if (button.matches(':focus-visible')) guest.focus({preventScroll:true});
    } else {
      model?.pause();
      guest.classList.remove('ready');
    }
  }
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
