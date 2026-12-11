import { bookingId, CHANNEL, message } from './source/shared/protocol.mjs';

let selected;
const panels = [...document.querySelectorAll('[data-panel]')].map(region => ({
  region,
  path: region.dataset.panel,
  fallback: region.querySelector('.fallback'),
  mount: region.querySelector('.embedding'),
  retry: region.querySelector('button'),
  status: region.querySelector('[role="status"]'),
  title: region.querySelector('h2').textContent,
}));

function updateJump() {
  document.getElementById('jump').hidden = !selected || !panels.find(panel => panel.path === 'invoice').ready;
}

function send(panel, type, payload) {
  panel.frame.contentWindow?.postMessage(message(type, payload), location.origin);
}

function start(panel) {
  clearTimeout(panel.timer);
  panel.ready = false;
  updateJump();
  panel.region.classList.remove('ready');
  panel.fallback.hidden = false;
  panel.retry.hidden = true;
  panel.status.textContent = 'Loading ' + panel.title.toLowerCase() + '…';

  const frame = document.createElement('iframe');
  frame.title = panel.title;
  frame.src = './' + panel.path + '/?embedded=1';
  panel.frame = frame;
  frame.addEventListener('load', () => {
    if (panel.frame === frame) send(panel, 'hello');
  });
  panel.mount.replaceChildren(frame);

  panel.timer = setTimeout(() => {
    if (panel.ready) return;
    panel.status.textContent = panel.title + ' is unavailable. Try again or use the other panel.';
    panel.retry.hidden = false;
  }, 3500);
}

window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.data?.channel !== CHANNEL) return;
  const panel = panels.find(item => item.frame?.contentWindow === event.source);
  if (!panel) return;
  const data = event.data;
  if (data.type === 'ready') {
    panel.ready = true;
    clearTimeout(panel.timer);
    panel.region.classList.add('ready');
    panel.fallback.hidden = true;
    if (selected) send(panel, 'selection', { id: selected });
    updateJump();
  } else if (data.type === 'size' && Number.isInteger(data.height) && data.height >= 0) {
    panel.frame.style.height = Math.max(180, Math.min(3000, data.height + 2)) + 'px';
  } else if (data.type === 'select' && panel.ready && bookingId(data.id)) {
    selected = data.id;
    updateJump();
    for (const peer of panels) {
      if (peer !== panel && peer.ready) send(peer, 'selection', { id: selected });
    }
  }
});

for (const panel of panels) {
  panel.retry.onclick = () => {
    start(panel);
    panel.region.querySelector('.standalone').focus();
  };
  start(panel);
}
