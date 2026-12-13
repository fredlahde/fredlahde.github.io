const menu = document.querySelector('.mobile');
if (menu) {
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target) || e.target.closest('a')) menu.open = false;
  });
}
const atlas = document.querySelector('.atlas');
if (atlas) {
  const slides = [
    ['architecture', 'Platform architecture', ['Application', 'Services', 'Infrastructure'], 'An exploded view connects application, services and infrastructure with vertical data paths.'],
    ['trust', 'Trust boundaries', ['Requests', 'Access policy', 'Service'], 'Two requests reach a trust boundary. The access policy denies one request and allows the other to reach the service.'],
    ['governance', 'Agentic engineering', ['Agents', 'Verification', 'Review'], 'Five agents submit work to shared checks before human review.']
  ];
  let index = 0;
  const image = atlas.querySelector('img');
  const controls = atlas.querySelector('.pager');
  controls.hidden = false;
  controls.querySelectorAll('button').forEach((button, direction) => {
    button.addEventListener('click', () => {
      index = (index + (direction ? 1 : -1) + slides.length) % slides.length;
      const [asset, title, labels, alt] = slides[index];
      atlas.querySelector('.drawing').dataset.scene = asset;
      atlas.querySelector('.trace')?.remove();
      image.src = 'assets/' + asset + '.svg';
      image.alt = alt;
      atlas.querySelectorAll('.callouts span').forEach((s,i) => s.textContent = labels[i]);
      atlas.querySelector('b').textContent = 'Fig. 0' + (index + 1);
      atlas.querySelector('.figure-title span').textContent = title;
      if (matchMedia('(prefers-reduced-motion: no-preference)').matches)
        image.animate([{opacity:.55},{opacity:1}], {duration:220});
    });
  });
}
let lastStage = 0;
const stages = [...document.querySelectorAll('.stages details')];
stages.forEach(stage => stage.addEventListener('toggle', () => {
  const selected = stages.findIndex(el => el.open);
  if (selected !== -1 && selected !== lastStage) {
    document.querySelector('.cycle').dispatchEvent(new CustomEvent('trace-stage', {
      detail: {from: lastStage, to: selected}
    }));
    lastStage = selected;
  }
  document.querySelectorAll('.cycle span').forEach((el,i) => el.classList.toggle('active', stages[i].open));
}));
