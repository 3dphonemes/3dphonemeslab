{
  // Exercises: built-in bank by levels, sets from teachers (copy-and-paste codes), results as error rate per words.
  const $ = (id) => document.getElementById(id);
  const E = window.PhonEngine;
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get(k, d) { try { const v = localStorage.getItem('3dp-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('3dp-' + k, JSON.stringify(v)); } catch (e) { } } };
  const SERIES = 10;
  let BANK = null, run = null;

  // ----- tabs -----
  const tabs = [['tabPractice', 'practiceTile'], ['tabEx', 'exPanel'], ['tabTeach', 'teachPanel']];
  function showTab(id) {
    tabs.forEach(([t, p]) => { const on = t === id; $(t).setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $('exPanel').hidden = id !== 'tabEx';
    $('teachPanel').hidden = id !== 'tabTeach';
    $('practiceTile').hidden = !(id === 'tabPractice' || (id === 'tabEx' && run && !run.finished));
    $('extraPractice').hidden = id !== 'tabPractice';
    if (id !== 'tabEx' && run && !run.finished) leaveRun(true);
    if (id === 'tabEx') renderLevels();
  }
  tabs.forEach(([t]) => $(t).addEventListener('click', () => showTab(t)));

  fetch('data/bank.json').then(r => r.json()).then(b => { BANK = b; renderLevels(); }).catch(() => { $('levels').textContent = 'The exercises could not be loaded. Please reload the page.'; });

  // ----- level list -----
  function seriesOf(level) { const out = []; for (let i = 0; i < level.items.length; i += SERIES) out.push(level.items.slice(i, i + SERIES)); return out; }
  function renderLevels() {
    if (!BANK || run && !run.finished) { $('levelsWrap').hidden = !!(run && !run.finished); return; }
    $('levelsWrap').hidden = false;
    const prog = store.get('progress', {});
    $('levels').innerHTML = BANK.levels.map(l => {
      const ser = seriesOf(l);
      return `<li class="level"><h3>Level ${l.id}. ${esc(l.title)}</h3><p class="hint">${esc(l.desc)}</p>
        <div class="row">${ser.map((s, i) => { const k = `L${l.id}S${i + 1}`, p = prog[k];
          const lab = `Series ${i + 1} (${s.length} item${s.length > 1 ? 's' : ''})`;
          return `<button type="button" data-level="${l.id}" data-series="${i}">${lab}${p ? ` <span class="done">· done, ${p.rate}% errors</span>` : ''}</button>`; }).join('')}</div></li>`;
    }).join('');
    $('levels').querySelectorAll('[data-level]').forEach(b => b.addEventListener('click', () => {
      const l = BANK.levels.find(x => x.id === +b.dataset.level), i = +b.dataset.series;
      startRun({ title: `Level ${l.id}. ${l.title}, series ${i + 1}`, key: `L${l.id}S${i + 1}`, mode: l.mode, connected: false, hints: true, exam: false, builtIn: true, items: seriesOf(l)[i].map(x => ({ text: x.text, keys: [x.key] })) });
    }));
  }

  // ----- running a series -----
  function startRun(set) {
    run = { set, idx: 0, answers: set.items.map(() => ({ user: '', first: null, last: null, attempts: 0, revealed: false })), finished: false };
    $('levelsWrap').hidden = true; $('results').hidden = true; $('runBar').hidden = false;
    $('practiceTile').hidden = false;
    window.App.ctx = {
      hints: set.exam ? false : set.hints, exam: set.exam, noReveal: set.exam,
      checker: (text, user, opts) => checkItem(set, run.idx, user),
      answer: () => { const it = set.items[run.idx]; return answerItem(set, it); },
      onResult: (r, user) => {
        const a = run.answers[run.idx]; a.attempts++; a.user = user; a.last = r; if (!a.first) a.first = r;
        if (set.exam) { if (run.idx < set.items.length - 1) { go(run.idx + 1); } else finishRun(); return true; }
        return false;
      },
      onReveal: () => { run.answers[run.idx].revealed = true; },
    };
    go(0);
  }
  function isSymbol(set) { return set.mode === 'symbol'; }
  function checkItem(set, idx, user) {
    const it = set.items[idx];
    if (isSymbol(set)) return E.checkSymbol(user, it.keys[0]);
    const opts = { mode: set.mode, connected: set.connected };
    const keys = (it.keys || []).filter(Boolean);
    if (!keys.length) return E.check(it.text, user, opts);
    const auto = E.answer(it.text, opts);
    if (auto.status === 'ok' && keys.length === 1 && (keys[0] === auto.model || keys[0] === auto.modelPlain)) return E.check(it.text, user, opts);
    return E.checkKey(it.text, user, keys, opts);
  }
  function answerItem(set, it) {
    if (isSymbol(set)) return { status: 'ok', model: it.keys[0], modelEspeak: E._toEspeak(E.parseUser(it.keys[0], 'phonemic').segs) };
    const keys = (it.keys || []).filter(Boolean);
    if (keys.length) return { status: 'ok', model: keys[0], modelEspeak: E._toEspeak(E.parseUser(keys[0], 'phonetic').segs) };
    return E.answer(it.text, { mode: set.mode, connected: set.connected });
  }
  function go(i) {
    const set = run.set; run.idx = i;
    const it = set.items[i];
    $('runTitle').textContent = set.title;
    $('runPos').textContent = `Item ${i + 1} of ${set.items.length}` + (set.exam ? ' · Exam mode: no hints, results at the end' : '');
    $('text').value = isSymbol(set) ? it.text : it.text; $('text').readOnly = true;
    $('textLabel').textContent = isSymbol(set) ? 'Write the symbol for' : 'Transcribe';
    document.querySelectorAll('input[name=mode]').forEach(r => { r.checked = r.value === (set.mode === 'phonetic' ? 'phonetic' : 'phonemic'); r.disabled = true; });
    $('connected').checked = !!set.connected; $('connected').disabled = true; window.App.updateOpts && window.App.updateOpts();
    $('hintsFirst').checked = !set.exam && set.hints; $('hintsFirst').disabled = true;
    $('trans').value = run.answers[i].user || '';
    $('result').innerHTML = ''; $('showAns').hidden = !!set.exam; $('clearBtn').hidden = true;
    $('prevItem').disabled = i === 0; $('nextItem').hidden = i === set.items.length - 1;
    $('finishRun').textContent = set.exam ? 'Finish and see results' : 'Finish series';
    $('checkBtn').textContent = set.exam ? (i === set.items.length - 1 ? 'Save and finish' : 'Save and next') : 'Check';
    window.App.newItem();
    $('runPos').focus();
  }
  $('prevItem').addEventListener('click', () => go(Math.max(0, run.idx - 1)));
  $('nextItem').addEventListener('click', () => { if (run.set.exam) saveExamAnswer(); go(Math.min(run.set.items.length - 1, run.idx + 1)); });
  $('finishRun').addEventListener('click', () => { if (run.set.exam) saveExamAnswer(); finishRun(); });
  $('leaveRun').addEventListener('click', () => leaveRun(false));
  function saveExamAnswer() {
    const a = run.answers[run.idx], u = $('trans').value.trim();
    if (u && u !== a.user) { const r = checkItem(run.set, run.idx, u); if (r.status === 'ok') { a.user = u; a.first = a.last = r; a.attempts = 1; } }
  }
  function restoreForm() {
    $('text').readOnly = false; $('textLabel').textContent = 'Word or phrase';
    document.querySelectorAll('input[name=mode]').forEach(r => { r.disabled = false; });
    $('connected').disabled = false; $('hintsFirst').disabled = false; $('showAns').hidden = false; $('clearBtn').hidden = false;
    $('text').value = ''; $('trans').value = ''; $('result').innerHTML = '';
    window.App.ctx = null; window.App.newItem(); window.App.restorePrefs();
  }
  function leaveRun(silent) {
    run = null; $('runBar').hidden = true; restoreForm();
    if (!silent) { $('practiceTile').hidden = true; renderLevels(); $('exH').focus(); }
  }

  // ----- results -----
  const countWords = (set, it) => isSymbol(set) ? 1 : Math.max(1, E.tokenizeText(it.text).length);
  function finishRun() {
    const set = run.set; run.finished = true;
    let words = 0, errs = 0;
    const rows = set.items.map((it, i) => {
      const a = run.answers[i], r = a.first, w = countWords(set, it); if (r) words += w;
      const e = r ? r.errors + 0.5 * r.typos : null; if (e != null) errs += e;
      const model = (r && r.model) || answerItem(set, it).model || '';
      return { i, it, a, r, w, e, model };
    });
    const answered = rows.filter(x => x.r).length;
    const rate = words ? Math.round(1000 * errs / words) / 10 : 0;
    if (set.key) { const p = store.get('progress', {}); p[set.key] = { rate, date: new Date().toISOString().slice(0, 10) }; store.set('progress', p); }
    $('runBar').hidden = true; $('practiceTile').hidden = true; restoreForm();
    const R = $('results'); R.hidden = false;
    const fmtE = (e) => e == null ? 'not answered' : (e === 1 ? '1 error' : `${e} errors`);
    R.innerHTML = `<h3 id="resH" tabindex="-1">Results: ${esc(set.title)}</h3>
      <p class="big-line"><b>${rate}%</b> errors per word <span class="stats">(${errs} error${errs === 1 ? '' : 's'} in ${words} word${words === 1 ? '' : 's'}; ${answered} of ${set.items.length} items answered)</span></p>
      <p class="hint">Errors are counted on the first attempt of each item, and only answered items count. A possible typing slip counts as half an error.</p>
      <div class="scroll"><table class="stack"><thead><tr><th>Item</th><th>Your answer</th><th>Model answer</th><th>Errors</th></tr></thead><tbody>
      ${rows.map(x => `<tr><td>${x.i + 1}. ${esc(x.it.text.length > 70 ? x.it.text.slice(0, 70) + '…' : x.it.text)}</td><td>${x.a.user ? E.fmtSym(x.a.user) : '—'}</td><td>${x.model ? E.fmtSym(x.model) : ''}</td><td>${fmtE(x.e)}</td></tr>`).join('')}
      </tbody></table></div>
      ${set.exam ? `<details><summary>Detailed feedback for each item</summary><div>${rows.filter(x => x.r && x.r.issues.length).map(x => `<h4>${x.i + 1}. ${esc(x.it.text.slice(0, 60))}</h4><ul class="fb">${x.r.issues.map(i => `<li class="${i.sev}">${i.pos ? `<b class="tag">${esc(i.pos)}:</b> ` : ''}${i.html}</li>`).join('')}</ul>`).join('') || '<p>No comments.</p>'}</div></details>` : ''}
      ${(window.App && window.App.nudgeHtml) ? window.App.nudgeHtml() : ''}
      <div class="row"><button type="button" class="primary" id="copyRes">Copy results</button><button type="button" id="againRes">Do it again</button><button type="button" id="backRes">Back to the levels</button></div>
      <p id="copyMsg" role="status" class="hint"></p>`;
    const text = [`3D Phonemes Lab: results`, set.title, new Date().toLocaleString(), '',
      ...rows.map(x => `${x.i + 1}. ${x.it.text}\n   Your answer: ${x.a.user || '(none)'}\n   Model: ${x.model}\n   ${fmtE(x.e)}`), '',
      `Total: ${errs} error(s) in ${words} word(s): ${rate}% errors per word.`].join('\n');
    $('copyRes').addEventListener('click', () => {
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => { $('copyMsg').textContent = 'Results copied. Paste them into a message to your teacher.'; })
        .catch(() => { $('copyMsg').textContent = 'Copying was not allowed. Select the table and copy it by hand.'; });
    });
    $('againRes').addEventListener('click', () => startRun(set));
    $('backRes').addEventListener('click', () => { R.hidden = true; run = null; renderLevels(); $('exH').focus(); });
    $('resH').focus();
  }

  // ----- sets from teachers: codes -----
  const toCode = (obj) => '3DP1:' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(obj))));
  function fromCode(code) {
    const m = code.trim().match(/3DP1:([A-Za-z0-9+/=\s]+)/); if (!m) throw new Error('code');
    const bin = atob(m[1].replace(/\s+/g, '')); const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    const o = JSON.parse(new TextDecoder().decode(bytes));
    if (!o || !Array.isArray(o.items) || !o.items.length) throw new Error('empty');
    return o;
  }
  function setFromObj(o) {
    return { title: String(o.title || 'Set from your teacher').slice(0, 120), key: null, mode: ['phonemic', 'phonetic'].includes(o.mode) ? o.mode : 'phonemic', connected: !!o.connected, hints: o.hints !== false, exam: !!o.exam,
      items: o.items.slice(0, 200).map(x => ({ text: String(x[0] || '').slice(0, 2000), keys: String(x[1] || '').split(';').map(s => s.trim()).filter(Boolean) })).filter(x => x.text) };
  }
  $('openSet').addEventListener('click', () => {
    try { const set = setFromObj(fromCode($('setCode').value)); $('openMsg').textContent = ''; startRun(set); }
    catch (e) { $('openMsg').textContent = 'This is not a valid set code. Paste the whole code your teacher sent, starting with 3DP1:'; }
  });

  // ----- teacher editor -----
  function parseLines() {
    return $('tItems').value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [t, k] = l.split('|'); return [ (t || '').trim(), (k || '').trim() ]; }).filter(x => x[0]);
  }
  function teacherObj() {
    return { title: $('tTitle').value.trim() || 'Untitled set', mode: $('tMode').value, connected: $('tConnected').checked, hints: $('tHints').checked, exam: $('tExam').checked, items: parseLines() };
  }
  $('tFill').addEventListener('click', () => {
    const o = teacherObj(); let missing = [], filled = 0;
    const lines = o.items.map(([t, k]) => {
      if (k) return `${t} | ${k}`;
      const a = E.answer(t, { mode: o.mode, connected: o.connected });
      if (a.status === 'ok') { filled++; return `${t} | ${a.model}`; }
      missing.push(a.word || t); return `${t} | `;
    });
    $('tItems').value = lines.join('\n');
    $('tMsg').textContent = `${filled} key${filled === 1 ? '' : 's'} added from the dictionary. Please check them.` + (missing.length ? ` Not in the dictionary: ${missing.join(', ')}. Write those keys yourself.` : '');
  });
  $('tTry').addEventListener('click', () => {
    const o = teacherObj(); if (!o.items.length) { $('tMsg').textContent = 'Add at least one item.'; return; }
    showTab('tabEx'); startRun(setFromObj(o));
  });
  $('tCopy').addEventListener('click', () => {
    const o = teacherObj(); if (!o.items.length) { $('tMsg').textContent = 'Add at least one item.'; return; }
    const code = toCode(o); $('tCode').value = code; $('tCodeWrap').hidden = false;
    (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(() => { $('tMsg').textContent = 'Set code copied. Send it to your students; they paste it in Exercises › Open a set from your teacher.'; })
      .catch(() => { $('tMsg').textContent = 'Copying was not allowed: select the code below and copy it.'; });
  });
}
