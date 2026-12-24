// The optional AI panels on the agent page. Only loaded into the page's flow when the site was built with AI on.
// Nothing is sent until the farmer ticks the box and presses the button.
const EDGE = 1024, MAX = 900_000;

async function call(body) {
  const response = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(50_000) });
  if (response.status === 503) return { off: true };
  if (!response.ok) throw new Error(response.status);
  return response.json();
}

/** Drawing the photo again makes it small and leaves its hidden details, such as the location, behind. */
async function shrink(file) {
  const photo = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, EDGE / Math.max(photo.width, photo.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(photo.width * scale)), height: Math.max(1, Math.round(photo.height * scale)) });
  canvas.getContext('2d').drawImage(photo, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.8, 0.5]) {
    const data = canvas.toDataURL('image/jpeg', quality).split(',')[1];
    if (data.length <= MAX) return data;
  }
  throw new Error('photo is too large');
}

function speakButton({ T, h, plain }, box) {
  const Speech = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
  if (!Speech) return null;
  let ear = null;
  const b = plain(T.agent.ai.speak, () => {
    if (ear) return ear.stop();
    ear = Object.assign(new Speech(), { lang: T.voice, interimResults: false });
    ear.onresult = (e) => { box.value = `${box.value} ${e.results[0][0].transcript}`.trim().slice(0, box.maxLength); };
    ear.onend = () => { ear = null; b.textContent = T.agent.ai.speak; };
    b.textContent = T.agent.ai.stop;
    ear.start();
  });
  return h('div', {}, b, h('p', { class: 'small' }, T.agent.ai.speakNote));
}

/** "Write, speak or send a photo", offered beside the first question. */
export function readBlock(kit) {
  const { T, h, plain, form } = kit, X = T.agent.ai, area = h('section', { class: 'block ask-ai' });
  const open = plain(X.open, () => {
    const words = h('textarea', { rows: 4, maxlength: 600 }), photo = h('input', { type: 'file', accept: 'image/*' }), ok = h('input', { type: 'checkbox' });
    const status = h('p', { class: 'small', role: 'status' }), send = h('button', { class: 'btn' }, X.send);
    const submit = async () => {
      const text = words.value.trim(), file = photo.files[0], asked = kit.current();
      if (!text && !file) { status.textContent = X.need; return; }
      if (!ok.checked) { status.textContent = X.needOk; return; }
      send.disabled = true;
      status.textContent = X.wait;
      try {
        let small;
        try { small = file && await shrink(file); } catch { status.textContent = X.photoFail; return; }
        const r = await call({ do: 'read', lang: T.code, text, photo: small });
        if (kit.current() !== asked) return;
        if (r.off) status.textContent = X.off;
        else if (!kit.facts(r.facts).length) status.textContent = X.none;
        else confirm(r.facts);
      } catch { status.textContent = X.fail; } finally { send.disabled = false; }
    };
    area.replaceChildren(h('h3', {}, X.open), h('p', {}, X.intro), form(submit,
      h('label', { class: 'full' }, X.words, words), speakButton(kit, words), h('label', { class: 'full' }, X.photo, photo, h('span', { class: 'small' }, X.photoNote)),
      h('label', { class: 'tick' }, ok, h('span', {}, X.consent)), send, status));
    words.focus();
  });
  const confirm = (facts) => {
    const lines = kit.facts(facts);
    if (!lines.length) { area.replaceChildren(open); return; }
    const title = h('h3', { tabindex: -1 }, X.got);
    area.replaceChildren(title, h('p', { class: 'small' }, X.gotNote),
      h('ul', { class: 'read' }, lines.map(([key, name, value]) => h('li', {}, h('span', {}, name), h('b', {}, value), plain(X.remove, () => confirm(kit.drop(facts, key)))))),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => kit.use(facts) }, X.use), plain(X.back, () => area.replaceChildren(open))));
    title.focus();
  };
  area.append(open);
  return area;
}

/** The same steps in easier words. Our own steps stay on the page above it. */
export function simplerBlock({ T, h, plain }, problem) {
  const X = T.agent.ai, area = h('div', { class: 'simpler', role: 'status' });
  const b = plain(X.simple, async () => {
    b.disabled = true;
    area.replaceChildren(h('p', { class: 'small' }, X.wait));
    try {
      const r = await call({ do: 'simpler', lang: T.code, problem });
      area.replaceChildren(...(r.sentences ? [h('h4', {}, X.simpleTitle), ...r.sentences.map((s) => h('p', {}, s)), h('p', { class: 'small' }, X.simpleNote)] : [h('p', { class: 'small' }, r.off ? X.off : X.refused)]));
      b.hidden = Boolean(r.sentences);
    } catch { area.replaceChildren(h('p', { class: 'small' }, X.fail)); } finally { b.disabled = false; }
  });
  return h('div', {}, b, area);
}
