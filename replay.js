// A small, deliberately pinned failure case. Virtual time is independent of playback.
(() => {
  function schedule(seed) {
    // The scenario fixes the fault order. The seed fixes the delivery delays.
    let state = seed >>> 0;
    function jitter() {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state % 160;
    }
    const first = 150 + jitter();
    const lost = first + 245 + jitter();
    const reboot = lost + 265 + jitter();
    const retry = 1500 + jitter();
    return [
      {at:first, type:'deliver', id:80},
      {at:lost, type:'drop'},
      {at:reboot, type:'restart'},
      {at:retry, type:'deliver', id:80},
      {at:retry + 310 + jitter(), type:'ack'}
    ];
  }

  // Model exactly one crossing. A durable update saves count and ID atomically.
  function apply(state, event, durable) {
    switch (event.type) {
      case 'deliver':
        if (state.lastID === event.id) return state;
        return {...state, lastID:event.id, laps:state.laps + 1};
      case 'drop': return state;
      case 'restart': return durable ? state : {...state, lastID:null};
      case 'ack': return {...state, acknowledged:true};
      default: throw new Error('Unexpected timing event');
    }
  }

  function simulate(seed, durable) {
    const crossings = new Set();
    let state = {laps:0, lastID:null, acknowledged:false};
    let safe = true;
    return schedule(seed).map(event => {
      if (event.type === 'deliver') crossings.add(event.id);
      state = apply(state, event, durable);
      safe = safe && state.laps <= crossings.size;
      return {at:event.at, safe, laps:state.laps, acknowledged:state.acknowledged};
    });
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {simulate, schedule, apply};
    return;
  }

  const example = document.querySelector('.race');
  if (!example) return;
  const seed = 42;
  const events = [...example.querySelectorAll('.event')];
  const options = example.querySelector('.race-options');
  const controls = example.querySelector('.race-run');
  const result = example.querySelector('.outcome');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const replay = controls.querySelector('button');
  const y = [78,127,167,225,278];
  const samples = schedule(seed);
  events.forEach((row,i) => {
    const stamp = document.createElementNS('http://www.w3.org/2000/svg','text');
    stamp.setAttribute('class','stamp');
    stamp.setAttribute('x', 67);
    stamp.setAttribute('y', y[i]+5);
    stamp.textContent = (samples[i].at / 1000).toFixed(2)+'s';
    row.append(stamp);
  });

  function show(animate) {
    const durable = options.querySelector(':checked').value === 'durable';
    const trace = simulate(seed, durable);
    const last = trace[trace.length-1];
    const play = animate && !motion.matches && typeof Element.prototype.animate === 'function';
    for (const [i,row] of events.entries()) {
      row.getAnimations?.().forEach(animation => animation.cancel());
      if (play) row.animate([{opacity:.18},{opacity:1}], {
        duration:185, delay:trace[i].at, fill:'backwards', easing:'ease-out'
      });
    }
    result.getAnimations?.().forEach(animation => animation.cancel());
    const title = document.createElement('strong');
    const explanation = document.createElement('p');
    title.textContent = last.laps + (last.laps === 1 ? ' lap' : ' laps') + ' recorded';
    explanation.textContent = last.safe
      ? 'The ID survived the restart. The counter recognises the retry and keeps the count at one.'
      : 'The restart erased the ID. The retry adds a second lap, breaking the safety rule.';
    if (last.acknowledged) explanation.textContent += ' The sender gets its reply.';
    result.replaceChildren(title, explanation);
    if (play) result.animate([{opacity:.18},{opacity:1}],{duration:240,delay:last.at,fill:'backwards'});
  }
  show(false);
  options.hidden = controls.hidden = false;
  replay.hidden = typeof Element.prototype.animate !== 'function';
  options.addEventListener('change', () => show(false));
  replay.addEventListener('click', () => show(true));
  motion.addEventListener('change', () => show(false));
})();
