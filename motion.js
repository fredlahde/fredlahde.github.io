// All the drawings remain complete without this layer. No frame or scroll loop.
(() => {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  if (!('IntersectionObserver' in window)) return;
  const svg = (tag, attributes) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name,value] of Object.entries(attributes)) node.setAttribute(name,value);
    return node;
  };
  function overlay(scene, viewBox) {
    scene.querySelector('.trace')?.remove();
    const layer = svg(scene instanceof SVGElement ? 'g' : 'svg',
      {class:'trace', 'aria-hidden':'true', viewBox, fill:'none'});
    scene.append(layer);
    return layer;
  }
  function draw(scene) {
    const name = scene.dataset.scene;
    if (name === 'bay') {
      scene.classList.add('crossing');
      return;
    }
    const layer = overlay(scene, name === 'agents' ? '0 0 560 392' : '0 0 760 640');
    // Timings refer to each drawing's own clock, in milliseconds.
    const run = (d, at, duration) => {
      const segment = svg('path', {d, pathLength:1, class:'pulse'});
      segment.style.animationDelay = at+'ms';
      segment.style.animationDuration = duration+'ms';
      layer.append(segment);
    };
    const arrival = (cx,cy,at) => {
      const point = svg('circle',{cx,cy,r:5,class:'arrival'});
      point.style.animationDelay = at+'ms';
      layer.append(point);
    };
    switch (name) {
      case 'architecture':
        // Split around the upper tile. Only expose vertical runs between planes.
        arrival(346,105,120);
        for (const side of [-1,1]) {
          const x = 346+179.2*side;
          run(`M346 105 L${346+67.2*side} 134 L346 163`,180,690);
          run(`M346 384 L${x} 306`,1550,850);
          run(`M${x} 190 V304 L346 382`,740,1200);
          arrival(x,304,1120);
          run(`M${x} 346 V461 L346 539`,2210,1280);
          arrival(x,461,2660);
        }
        run('M346 265 V384',960,650);
        run('M346 430 V539',2080,740);
        arrival(346,539,2740);
        arrival(346,539,3380);
        break;
      case 'trust':
        // Both requests meet the policy. Only the authorised path continues.
        for (const x of [220,472]) {
          arrival(x,90,90);
          run(`M${x} 186 V273`,430,950);
        }
        run('M210 300 L230 320',1370,420);
        run('M230 300 L210 320',1370,420);
        run('M458 309 L468 319 L486 300',1370,535);
        run('M472 368 V399 L346 454',1960,1050);
        arrival(346,454,2940);
        break;
      case 'governance':
        for (let i=-2; i<=2; i++) {
          const x=346+98.56*i;
          run(`M346 66 L${x} 109 V129`,120,700);
          run(`M${x} 199 V286`,860+Math.abs(i)*155,650);
          arrival(x,286,1450+Math.abs(i)*155);
          run(`M${x} 341 V354 L346 391`,2200,800);
        }
        run('M346 391V419',2960,300);
        arrival(346,419,3200);
        break;
      case 'agents':
        [97,219,341,463].forEach((x,i) => {
          run(`M280 58 V86 H${x} V95`,120,750);
          // Independent tasks finish at different times. No review before the last check.
          const finish=[1420,1920,1280,1630][i];
          run(`M${x} 176 V219`,finish-520,520);
          arrival(x,219,finish-60);
          run(`M${x} 265 V284 H280`,2460,860);
        });
        run('M280 284 V333',3240,440);
        arrival(280,333,3600);
        break;
      case 'retry':
        run('M75 94 H475',120,990);
        arrival(475,127,1060);
        run('M475 160 H206',1380,780);
        arrival(194,160,2090);
        run('M75 226 H475',2890,990);
        break;
    }
  }

  const scenes = document.querySelectorAll('[data-scene]');
  const visible = new Set();
  function start(scene, replay = false) {
    if (preference.matches || (!replay && !visible.has(scene))) return;
    const image = scene.querySelector('img');
    if (image && (!image.complete || !image.naturalWidth)) return;
    draw(scene);
  }
  function reset(scene) {
    scene.querySelector('.trace')?.remove();
    scene.classList.remove('crossing');
  }
  const observer = new IntersectionObserver(entries => {
    for (const {target,intersectionRatio,isIntersecting} of entries) {
      if (!isIntersecting) {
        visible.delete(target);
        reset(target);
      } else if (intersectionRatio >= .4 && !visible.has(target)) {
        visible.add(target);
        start(target);
      }
    }
  },{threshold:[0,.4]});
  for (const scene of scenes) {
    const image = scene.querySelector('img');
    image?.addEventListener('load', () => start(scene));
    observer.observe(scene);
    if (!scene.matches('.drawing, .branching')) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'replay';
    button.setAttribute('aria-label', scene.matches('.drawing') ? 'Replay systems illustration' : 'Replay agent workflow');
    button.title='Replay animation';
    const icon = svg('svg', {viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.6,'aria-hidden':'true'});
    icon.append(svg('path',{d:'M4 10a8 8 0 1 1 1.6 7M4 4v6h6'}));
    button.append(icon);
    button.addEventListener('click', () => start(scene, true));
    scene.append(button);
  }

  const cycle = document.querySelector('.cycle');
  cycle?.addEventListener('trace-stage', event => {
    if (preference.matches) return;
    const {from,to} = event.detail;
    const point = i => [270+193*Math.sin(i*Math.PI/3),254-193*Math.cos(i*Math.PI/3)];
    const curved = Math.abs(from-to) === 2 || Math.abs(from-to) === 4;
    const d = 'M'+point(from)+(curved ? ' Q270 254 ' : ' L')+point(to);
    const layer = overlay(cycle,'0 0 540 510');
    layer.append(svg('path',{class:'pulse',d,pathLength:1}));
  });
  preference.addEventListener('change', () => {
    cycle?.querySelector('.trace')?.remove();
    scenes.forEach(reset);
    if (!preference.matches) visible.forEach(scene => start(scene));
  });
})();
