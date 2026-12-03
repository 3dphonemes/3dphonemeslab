{
  const $ = (id) => document.getElementById(id);
  const E = window.PhonEngine, S = window.PHON_SYMBOLS;
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get(k, d) { try { const v = localStorage.getItem('3dp-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('3dp-' + k, JSON.stringify(v)); } catch (e) { } } };
  const state = { checked: 0, sum: 0, streak: 0, best: 0, last: null, dictReady: false, item: null };
  window.App = { ctx: null, newItem() { state.item = null; state.last = null; }, restorePrefs() {
    const m = store.get('mode', 'phonemic'); modeEls.forEach(r => r.checked = r.value === m);
    $('connected').checked = store.get('connected', false); $('hintsFirst').checked = store.get('hintsFirst', true); $('checkBtn').textContent = 'Check'; if (window.App.updateOpts) window.App.updateOpts(); } };

  // ----- reference tables -----
  const fmtKeys = (k) => k.split(' ').map(x => /^[\x21-\x7e]{1,2}$/.test(x) ? `<kbd>${esc(x)}</kbd>` : esc(x)).join(' ');
  const row = (x) => `<tr><td class="s ipa" aria-hidden="true">${esc(x.s)}</td><td>${esc(x.name)}</td><td>${fmtKeys(x.k)}</td></tr>`;
  const head = '<thead><tr><th><span aria-hidden="true">Symbol</span><span class="sr">Symbol (shown visually)</span></th><th>Name</th><th>IPA (SIL) keys</th></tr></thead>';
  $('tV').innerHTML = head + '<tbody>' + S.SYMBOLS.filter(x => x.type === 'v').map(row).join('') + '</tbody>';
  $('tC').innerHTML = head + '<tbody>' + S.SYMBOLS.filter(x => x.type === 'c').map(row).join('') + '</tbody>';
  $('tD').innerHTML = head + '<tbody>' + S.DIACRITICS.map(row).join('') + '</tbody>';

  // ----- prefs -----
  const modeEls = [...document.querySelectorAll('input[name=mode]')];
  const getMode = () => modeEls.find(r => r.checked).value;
  const mode0 = store.get('mode', 'phonemic'); modeEls.forEach(r => r.checked = r.value === mode0);
  $('connected').checked = store.get('connected', false);
  $('hintsFirst').checked = store.get('hintsFirst', true);
  $('hintsFirst').addEventListener('change', () => store.set('hintsFirst', $('hintsFirst').checked));
  $('speed').value = store.get('speed', '150');
  $('showScore').checked = store.get('showScore', false);
  const syncPlaceholder = () => { $('trans').placeholder = getMode() === 'phonetic' ? '[ˈkʰiˑp̚]' : '/ˈkiːp/'; };
  modeEls.forEach(r => r.addEventListener('change', () => { store.set('mode', getMode()); syncPlaceholder(); }));
  $('connected').addEventListener('change', () => store.set('connected', $('connected').checked));
  $('speed').addEventListener('change', () => store.set('speed', $('speed').value));
  $('showScore').addEventListener('change', () => { store.set('showScore', $('showScore').checked); renderScore(); if (state.last) renderResult(state.last); });
  syncPlaceholder();
  // options summary, so screen-reader users hear the current settings without opening the section
  function updateOpts() {
    const on = (id) => $(id).checked;
    const echoTxt = { names: 'symbol names read aloud', sound: 'sound after each word', both: 'names and sound after each word', off: 'nothing read after each word' }[$('echo').value];
    $('optSummary').textContent = `Options: hints ${on('hintsFirst') ? 'on' : 'off'}, connected speech ${on('connected') ? 'on' : 'off'}, IPA (SIL) shortcuts ${on('silKeys') ? 'on' : 'off'}, ${echoTxt}`;
  }
  window.App.updateOpts = updateOpts;
  ['hintsFirst', 'connected', 'silKeys', 'echo'].forEach(id => $(id).addEventListener('change', updateOpts));

  const status = (t) => { $('status').textContent = t; };

  // ----- dictionary -----
  status('Loading the dictionary…');
  fetch('data/dict.json').then(r => r.json()).then(d => { window.PHON_DICT = d; state.dictReady = true; status(''); })
    .catch(() => status('The dictionary could not be loaded. Please reload the page.'));

  // ----- proper names list -----
  fetch('data/names.json').then(r => r.json()).then(list => {
    const put = (id, kinds) => { $(id).innerHTML = list.filter(x => kinds.includes(x.kind)).map(x => `${esc(x.name)} <span aria-hidden="true">/${esc(x.ipa)}/</span><span class="sr">${esc(E.readable(x.ipa))}</span>`).join(' · '); };
    put('nFirst', ['F', 'M']); put('nSur', ['S']); put('nPlace', ['P']);
  }).catch(() => { });

  // ----- read each word as it is typed -----
  $('echo').value = store.get('echo', 'names');
  $('echo').addEventListener('change', () => store.set('echo', $('echo').value));
  const say = (text, ipa) => { const el = $('echoLine'); el.textContent = ''; setTimeout(() => { el.innerHTML = (ipa ? `<span class="ipa" aria-hidden="true">${esc(ipa)}</span><span aria-hidden="true">: </span>` : '') + esc(text); }, 60); };
  const cleanWord = (w) => w.replace(/[\/\[\]‿]/g, '').trim();
  function echoWord(word) {
    const mode = $('echo').value; word = cleanWord(word);
    if (!word || mode === 'off') return;
    if (mode === 'names' || mode === 'both') say(E.readable(word), word);
    if (mode === 'sound' || mode === 'both') { speakPhonemes(E._toEspeak(E.parseUser(word, getMode()).segs)); }
  }
  $('trans').addEventListener('input', (ev) => {
    if (ev.inputType && ev.inputType !== 'insertText') return;
    const t = $('trans'), pos = t.selectionStart ?? t.value.length;
    if (!/\s/.test(t.value[pos - 1] || '')) return;
    const before = t.value.slice(0, pos - 1);
    const m = before.match(/(\S+)$/); if (m) echoWord(m[1]);
  });
  $('spellBtn').addEventListener('click', () => {
    const v = $('trans').value.trim(); if (!v) { status('Type a transcription first.'); $('trans').focus(); return; }
    const words = v.split(/\s+/).map(cleanWord).filter(Boolean);
    say(words.map(w => E.readable(w)).join('. Space. '));
  });

  // ----- IPA (SIL) shortcuts without Keyman -----
  $('silKeys').checked = store.get('silKeys', true);
  $('silKeys').addEventListener('change', () => store.set('silKeys', $('silKeys').checked));
  const EXTRA_NAMES = { 'ɑ': 'open back vowel; add a length mark for the PALM vowel', 'ɔ': 'open-mid back vowel; add a length mark for the THOUGHT vowel', 'ɜ': 'open-mid central vowel; add a length mark for the NURSE vowel',
    'ɛ': 'open-mid front vowel (LPD uses e)', 'ɹ': 'r (LPD uses plain r)', 'ʘ': 'p equals, read as unaspirated p', 'ʼ': 'apostrophe mark; type ] once more for no audible release', 'ǃ': 'exclamation click' };
  $('trans').addEventListener('input', (ev) => {
    if (!$('silKeys').checked || ev.inputType !== 'insertText' || !ev.data || ev.data.length !== 1) return;
    const t = $('trans'), pos = t.selectionStart ?? t.value.length;
    const r = window.SilKeys.convert(t.value.slice(0, pos - 1), ev.data);
    if (!r) return;
    t.setRangeText(r.ins, pos - r.del, pos, 'end');
    const m = $('echo').value;
    if (m === 'names' || m === 'both') {
      const nameOf = (x) => EXTRA_NAMES[x] || window.PHON_SYMBOLS.NAME[x] || E.readable(x);
      const before = t.value.slice(0, t.selectionStart);
      const two = before.slice(-2); const sym = window.PHON_SYMBOLS.NAME[two] && two.length === 2 && !/\s/.test(two) ? two : r.ins;
      say(nameOf(sym), sym);
    }
  });

  // ----- on-screen IPA keyboard -----
  {
    const S2 = window.PHON_SYMBOLS;
    const groups = [
      ['Vowels', S2.SYMBOLS.filter(x => x.type === 'v' && x.s.length === 1 || ['iː', 'ɑː', 'ɔː', 'uː', 'ɜː'].includes(x.s))],
      ['Diphthongs', S2.SYMBOLS.filter(x => ['eɪ', 'aɪ', 'ɔɪ', 'əʊ', 'aʊ', 'ɪə', 'eə', 'ʊə'].includes(x.s))],
      ['Consonants', S2.SYMBOLS.filter(x => x.type === 'c')],
      ['Stress and length', [
        { s: 'ˈ', name: 'primary stress', k: '}' }, { s: 'ˌ', name: 'secondary stress', k: '} }' },
        { s: 'ː', name: 'long', k: ':' }, { s: 'ˑ', name: 'half-long', k: ': :' }]],
      ['Diacritics (added to the last symbol)', [
        { s: 'ʰ', name: 'aspirated', k: 'h ^' }, { s: '˭', name: 'unaspirated', k: '= (no Keyman key)' },
        { s: '\u0325', name: 'devoiced, ring below', k: '%' }, { s: '\u030A', name: 'devoiced, ring above (for ɡ, j, ʒ)', k: '@' },
        { s: '\u0329', name: 'syllabic', k: '$' }, { s: '\u032A', name: 'dental', k: '{' }, { s: '\u031A', name: 'no audible release', k: '] ] ]' }]],
      ['Linking (connected speech)', [
        { s: '\u203F', name: 'linking mark', k: '# =' }, { s: 'ʲ', name: 'linking j', k: 'j ^' },
        { s: 'ʷ', name: 'linking w', k: 'w ^' }, { s: 'ʳ', name: 'linking r', k: 'r ^' }]],
    ];
    const isComb = (x) => /^[\u0300-\u036f]$/.test(x);
    const all = [];
    $('kbBody').innerHTML = groups.map(([title, list]) => `<h3>${esc(title)}</h3><div class="kbrow">${list.map(x => { all.push(x);
      const shown = isComb(x.s) ? '\u25CC' + x.s : x.s;
      return `<button type="button" data-i="${all.length - 1}" aria-label="${esc(x.name)}" title="${esc(x.name)}${x.k ? ' (IPA (SIL): ' + esc(x.k) + ')' : ''}">${esc(shown)}</button>`; }).join('')}</div>`).join('');
    let pointer = false;
    $('kbBody').addEventListener('mousedown', (ev) => { if (ev.target.closest('button')) { pointer = true; ev.preventDefault(); } });
    $('kbBody').addEventListener('touchstart', () => { pointer = true; }, { passive: true });
    $('kbBody').addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-i]'); if (!b) return;
      const x = all[+b.dataset.i], t = $('trans');
      const a = t.selectionStart ?? t.value.length, z = t.selectionEnd ?? t.value.length;
      t.setRangeText(x.s, a, z, 'end');
      t.dispatchEvent(new Event('input', { bubbles: false }));
      if (pointer) t.focus();
      pointer = false;
      say(x.name, isComb(x.s) ? '\u25CC' + x.s : x.s);
    });
  }

  // ----- insert ˭ -----
  $('insUnasp').addEventListener('click', () => {
    const t = $('trans'); const a = t.selectionStart ?? t.value.length, b = t.selectionEnd ?? t.value.length;
    t.value = t.value.slice(0, a) + '˭' + t.value.slice(b); t.focus(); t.setSelectionRange(a + 1, a + 1);
    status('˭ inserted.');
  });

  // ----- speech: eSpeak NG (WebAssembly, runs locally) -----
  let esFactory = null, wasmMod = null, loading = null, actx = null;
  function audioCtx() { if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; actx = new AC(); } if (actx.state === 'suspended') actx.resume(); return actx; }
  function loadVoice() {
    if (esFactory) return Promise.resolve();
    if (!loading) {
      status('Loading the voice (about 18 MB, only the first time)…');
      loading = Promise.all([import('../espeak/espeak-ng.js'), fetch('espeak/espeak-ng.wasm').then(r => { if (!r.ok) throw new Error('wasm'); return r.arrayBuffer(); })])
        .then(([m, buf]) => WebAssembly.compile(buf).then(mod => { esFactory = m.default; wasmMod = mod; status(''); }))
        .catch(err => { loading = null; status('The voice could not be loaded in this browser. The checking still works.'); throw err; });
    }
    return loading;
  }
  async function speakPhonemes(ph) {
    if (!ph) { status('There is nothing to play.'); return; }
    const ctx = audioCtx();
    try { await loadVoice(); } catch (e) { return; }
    status('Playing…');
    try {
      const es = await esFactory({
        arguments: ['-v', 'en-gb', '-s', String($('speed').value), '-w', '/o.wav', '[[' + ph + ']]'],
        instantiateWasm: (imports, ok) => { WebAssembly.instantiate(wasmMod, imports).then(inst => ok(inst, wasmMod)); return {}; },
        print: () => { }, printErr: () => { },
      });
      const wav = es.FS.readFile('/o.wav');
      const buf = await ctx.decodeAudioData(wav.buffer.slice(wav.byteOffset, wav.byteOffset + wav.byteLength));
      const src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); src.start();
      src.onended = () => status('');
    } catch (e) { status('Sorry, the audio could not be produced.'); }
  }
  // device voice for the words themselves
  function deviceVoice() {
    if (!('speechSynthesis' in window)) return null;
    const vs = speechSynthesis.getVoices();
    return vs.find(v => /en[-_]GB/i.test(v.lang)) || null;
  }
  function sayWords(text) {
    const v = deviceVoice(); if (!v) { status('This device has no British English voice.'); return; }
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = $('speed').value === '115' ? 0.75 : 0.95;
    speechSynthesis.speak(u);
  }

  $('playMine').addEventListener('click', () => {
    const t = $('trans').value.trim(); if (!t) { status('Type a transcription first.'); $('trans').focus(); return; }
    const p = E.parseUser(t, getMode()); speakPhonemes(toEs(p.segs));
  });
  const toEs = (segs) => E._toEspeak(segs);

  // ----- checking -----
  const SEV = { error: 'Error', typo: 'Possible typing slip', warning: 'Warning', note: 'Note' };
  function renderScore() {
    const el = $('scoreline');
    if (!$('showScore').checked || !state.checked) { el.textContent = ''; return; }
    el.textContent = `Items checked: ${state.checked}. Average accuracy: ${Math.round(state.sum / state.checked)}%. Current streak: ${state.streak}. Best streak: ${state.best}.`;
  }
  function renderResult(r) {
    const R = $('result');
    if (r.status === 'unknown') {
      const ws = r.words || [r.word];
      R.innerHTML = `<h3>${ws.length > 1 ? 'Words' : 'Word'} not found</h3>
        <p>${ws.map(w => `“${esc(w)}”`).join(', ')} ${ws.length > 1 ? 'are' : 'is'} not in the app’s dictionary. Check the spelling, or change the word. Not all proper names are included.</p>
        <p>If you know the correct transcription, you can write it here and the app will use it as the key for this session.</p>
        ${ws.map((w, i) => `<label for="uk${i}">Transcription of “${esc(w)}”</label><input type="text" id="uk${i}" data-w="${esc(w)}" lang="und-fonipa" spellcheck="false" class="ukin">`).join('')}
        <div class="row"><button type="button" id="ukGo" class="primary">Use and check again</button></div><p id="ukMsg" role="status" class="hint"></p>`;
      R.querySelector('#ukGo').addEventListener('click', () => {
        let added = 0, bad = [];
        R.querySelectorAll('.ukin').forEach(inp => { const v = inp.value.trim(); if (!v) return; if (E.addWord(inp.dataset.w, v)) added++; else bad.push(inp.dataset.w); });
        if (bad.length) { R.querySelector('#ukMsg').textContent = `The transcription of ${bad.join(', ')} needs at least one vowel.`; return; }
        if (!added) { R.querySelector('#ukMsg').textContent = 'Write at least one transcription, or change the text.'; return; }
        $('form').requestSubmit();
      });
      return;
    }
    if (r.status === 'empty') { R.innerHTML = '<p>Type a word or phrase in ordinary spelling first (step 1).</p>'; return; }
    if (r.status === 'noinput') { R.innerHTML = '<p>Type your transcription first (step 3).</p>'; return; }
    if (r.status === 'answer') {
      R.innerHTML = `<h3>Model answer</h3><dl class="compare"><dt>Answer</dt><dd>${E.fmtSym(r.model)}</dd></dl>
        <div class="row"><button type="button" data-play="model">Play the answer</button><button type="button" data-say="1">Hear the words</button></div>`;
      bindPlay(R, r); return;
    }
    const sc = $('showScore').checked;
    const byOrd = (a, b) => ((a.ord || [0, 0])[0] - (b.ord || [0, 0])[0]) || ((a.ord || [0, 0])[1] - (b.ord || [0, 0])[1]);
    const groups = ['error', 'typo', 'warning', 'note'].map(sev => r.issues.filter(i => i.sev === sev).sort(byOrd)).flat();
    const it = state.item;
    const attemptTxt = it && it.attempts > 1 ? ` · Attempt ${it.attempts}` : '';
    const hintsOn = window.App.ctx ? window.App.ctx.hints : $('hintsFirst').checked;
    if (!r.correct && hintsOn && it && !it.revealed) {
      const hints = r.issues.filter(i => i.hint).sort(byOrd);
      const rest = r.issues.length - hints.length;
      R.innerHTML = `
        <h3 class="sr">Hints</h3>
        <div class="verdict"><span class="big" style="color:var(--typo)">Almost there</span>
          <span class="stats">${sc ? `Accuracy ${r.score}%` : ''}${attemptTxt}</span></div>
        <p class="stats">Check ${hints.length > 1 ? 'these points' : 'this point'}, correct your transcription and press Check again.</p>
        <dl class="compare"><dt>You wrote</dt><dd>${E.fmtSym(r.user)}</dd></dl>
        <ul class="fb">${hints.map(h => `<li class="${h.sev}"><b class="tag">${esc(h.pos || 'Hint')}:</b> ${esc(h.hint)}</li>`).join('')}</ul>
        ${rest > 0 ? `<p class="stats">${rest} more comment${rest > 1 ? 's' : ''} (warnings or notes) will appear with the answer.</p>` : ''}
        <div class="row">
          <button type="button" data-act="again" class="primary">Try again</button>
          <button type="button" data-play="mine">Play my transcription</button>
          <button type="button" data-act="reveal">Show the answer</button>
        </div>`;
      R.querySelector('[data-act=again]').addEventListener('click', () => { const t = $('trans'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); });
      R.querySelector('[data-act=reveal]').addEventListener('click', () => { reveal(); renderResult(r); $('result').focus(); });
      bindPlay(R, r);
      R.classList.remove('flash'); void R.offsetWidth; R.classList.add('flash');
      return;
    }
    const verdict = r.correct ? (r.warnings ? 'Correct, with comments' : 'Correct!') : 'Not quite';
    const counts = [r.errors ? `${r.errors} error${r.errors > 1 ? 's' : ''}` : '', r.typos ? `${r.typos} possible typing slip${r.typos > 1 ? 's' : ''}` : '', r.warnings ? `${r.warnings} warning${r.warnings > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ');
    R.innerHTML = `
      <h3 class="sr">Result</h3>
      <div class="verdict"><span class="big ${r.correct ? 'ok' : 'bad'}">${verdict}</span>
        <span class="stats">${sc ? `Accuracy ${r.score}% · Streak ${state.streak}` : ''}${attemptTxt}</span></div>
      ${counts ? `<p class="stats">${esc(counts)}.</p>` : ''}
      <dl class="compare">
        <dt>You wrote</dt><dd>${E.fmtSym(r.user)}</dd>
        <dt>${r.correct ? 'Model answer' : 'Correct answer'}</dt><dd>${E.fmtSym(r.model)}</dd>
        ${r.alts.length ? `<dt>Also accepted</dt><dd>${r.alts.map(a => E.fmtSym(a)).join(' · ')}</dd>` : ''}
      </dl>
      <div class="row">
        <button type="button" data-play="mine">Play my transcription</button>
        <button type="button" data-play="model">Play the correct version</button>
        <button type="button" data-say="1">Hear the words</button>
      </div>
      ${groups.length ? `<h3>Feedback</h3><ul class="fb">${groups.map(i => `<li class="${i.sev}"><b class="tag">${SEV[i.sev]}${i.pos ? ` · ${esc(i.pos)}` : ''}:</b> ${i.html}</li>`).join('')}</ul>` : ''}`;
    bindPlay(R, r);
    R.classList.remove('flash'); void R.offsetWidth; R.classList.add('flash');
  }
  function bindPlay(R, r) {
    R.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', () => speakPhonemes(b.dataset.play === 'mine' ? r.userEspeak : r.modelEspeak)));
    R.querySelectorAll('[data-say]').forEach(b => { if (!('speechSynthesis' in window)) b.hidden = true; b.addEventListener('click', () => sayWords(r.text)); });
  }
  function ensureReady() { if (!state.dictReady) { status('The dictionary is still loading. Try again in a moment.'); return false; } return true; }

  $('form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (!ensureReady()) return;
    const text = $('text').value.trim(), user = $('trans').value.trim();
    if (!text) { status('Type a word or phrase first.'); $('text').focus(); return; }
    if (!user) { status('Type your transcription first.'); $('trans').focus(); return; }
    status('Checking…'); $('checkBtn').disabled = true;
    setTimeout(() => {
    let r;
    const ctx = window.App.ctx;
    try { r = ctx ? ctx.checker(text, user, { mode: getMode(), connected: $('connected').checked }) : E.check(text, user, { mode: getMode(), connected: $('connected').checked }); }
    catch (e) { status('Sorry, something went wrong while checking.'); console.error(e); $('checkBtn').disabled = false; return; }
    $('checkBtn').disabled = false;
    r.text = text; r.user = user;
    if (r.status === 'ok') {
      const key = [text, getMode(), $('connected').checked].join('|');
      if (!state.item || state.item.key !== key) state.item = { key, attempts: 0, revealed: false, counted: false, solved: false };
      const it = state.item; it.attempts++;
      if (!it.counted) { it.counted = true; state.checked++; state.sum += r.score; }
      if (r.correct && !it.solved) { it.solved = true; if (!it.revealed) { state.streak++; state.best = Math.max(state.best, state.streak); } }
    }
    if (ctx && ctx.onResult && r.status === 'ok' && ctx.onResult(r, user)) { status('Answer saved.'); return; }
    state.last = r; renderResult(r); renderScore(); status('');
    if (r.status === 'ok' && r.correct) maybeNudge();
    $('result').focus();
    }, 30);
  });
  function reveal() { const it = state.item; if (window.App.ctx && window.App.ctx.onReveal) window.App.ctx.onReveal(); if (it && !it.revealed) { it.revealed = true; if (!it.solved) state.streak = 0; renderScore(); } }
  $('showAns').addEventListener('click', () => {
    if (!ensureReady()) return;
    const text = $('text').value.trim(); if (!text) { status('Type a word or phrase first.'); $('text').focus(); return; }
    const key = [text, getMode(), $('connected').checked].join('|');
    if (!state.item || state.item.key !== key) state.item = { key, attempts: 0, revealed: false, counted: false, solved: false };
    if (window.App.ctx && window.App.ctx.noReveal) { status('The answer is not available in exam mode.'); return; }
    reveal();
    const a = window.App.ctx ? window.App.ctx.answer() : E.answer(text, { mode: getMode(), connected: $('connected').checked });
    const r = a.status === 'ok' ? { status: 'answer', model: a.model, modelEspeak: a.modelEspeak, text } : a;
    state.last = r; renderResult(r); $('result').focus();
  });
  $('clearBtn').addEventListener('click', () => { state.item = null; $('text').value = ''; $('trans').value = ''; $('result').innerHTML = ''; $('nudge').hidden = true; state.last = null; status('Ready for a new item.'); $('text').focus(); });
  if ('speechSynthesis' in window) speechSynthesis.getVoices();
  updateOpts();
  // avoid a duplicate "Play my transcription" button while a result (which has its own) is shown
  new MutationObserver(() => { $('playMine').hidden = !!$('result').querySelector('[data-play="mine"]'); $('showAns').hidden = !!$('result').querySelector('[data-act="reveal"]') || !!(window.App.ctx && window.App.ctx.noReveal); }).observe($('result'), { childList: true });
  // open a guide when a link points to it (or the page is opened with #guide / #guideSR)
  function openTarget(id) {
    const d = document.getElementById(id); if (!d || d.tagName !== 'DETAILS') return false;
    d.open = true; const s = d.querySelector('summary'); d.scrollIntoView({ block: 'start' }); if (s) s.focus(); return true;
  }
  document.addEventListener('click', (ev) => { const a = ev.target.closest('a[href^="#guide"]'); if (a && openTarget(a.getAttribute('href').slice(1))) { ev.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); } });
  if (/^#guide/.test(location.hash)) openTarget(location.hash.slice(1));
  // installable app (PWA): offline use and an "Install" button where the browser offers one
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  let installEv = null;
  window.addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); installEv = ev; $('installRow').hidden = false; });
  $('installBtn').addEventListener('click', async () => {
    if (!installEv) return; installEv.prompt();
    const r = await installEv.userChoice; installEv = null; $('installRow').hidden = true;
    status(r.outcome === 'accepted' ? 'The app is being installed.' : 'Installation cancelled.');
  });
  window.addEventListener('appinstalled', () => { $('installRow').hidden = true; });
  // phonetic: show which diacritics are required
  function updDia() { const ph = document.querySelector('input[name="mode"][value="phonetic"]'); $('diaNote').hidden = !(ph && ph.checked); }
  document.querySelectorAll('input[name="mode"]').forEach(r => r.addEventListener('change', updDia)); updDia();
  $('diaMore').addEventListener('click', (ev) => { const d = document.getElementById('criteria'); if (d && d.tagName === 'DETAILS') { ev.preventDefault(); d.open = true; d.scrollIntoView({ block: 'start' }); const sm = d.querySelector('summary'); if (sm) sm.focus(); } });
  $('goEx').addEventListener('click', (ev) => { ev.preventDefault(); $('tabEx').click(); const h = document.querySelector('#exPanel h2, #exPanel h3'); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); } });
  // a gentle, once-per-session reminder of the support links, after several solved items (not announced)
  function nudgeShown() { try { return sessionStorage.getItem('3dp-nudge') === '1'; } catch (e) { return false; } }
  function markNudge() { try { sessionStorage.setItem('3dp-nudge', '1'); } catch (e) {} }
  let solvedThisSession = 0;
  function maybeNudge() {
    solvedThisSession++;
    if (solvedThisSession >= 5 && !nudgeShown()) { $('nudge').hidden = false; markNudge(); }
  }
  window.App = window.App || {};
  window.App.nudgeHtml = function () {
    if (nudgeShown()) return '';
    markNudge();
    return '<p class="nudge">' + $('nudge').innerHTML + '</p>';
  };
}
