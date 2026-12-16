// 3D Phonemes Lab: checking engine (phonemic and phonetic transcription, Modern RP / SSBE, Wells LPD conventions)
(function (g) {
  'use strict';
  const SYM = () => g.PHON_SYMBOLS;
  const SHORT_V = ['ɪ', 'e', 'æ', 'ɒ', 'ʌ', 'ʊ', 'ə', 'i', 'u'];
  const LONG_V = ['iː', 'ɑː', 'ɔː', 'uː', 'ɜː'];
  const DIPH = ['eɪ', 'aɪ', 'ɔɪ', 'əʊ', 'aʊ', 'ɪə', 'eə', 'ʊə'];
  const VOWELS = new Set([...SHORT_V, ...LONG_V, ...DIPH]);
  const VOWEL_CHARS = new Set('ɪeæɒʌʊəiuɑɔɜaoɛɐ'.split(''));
  const CONS = ['p', 'b', 't', 'd', 'k', 'ɡ', 'f', 'v', 'θ', 'ð', 's', 'z', 'ʃ', 'ʒ', 'h', 'tʃ', 'dʒ', 'm', 'n', 'ŋ', 'l', 'r', 'j', 'w', 'ʔ'];
  const PLOS = new Set(['p', 'b', 't', 'd', 'k', 'ɡ']);
  const FORTIS = new Set(['p', 't', 'k', 'f', 'θ', 's', 'ʃ', 'tʃ']);
  const VOICED_OBS = new Set(['b', 'd', 'ɡ', 'v', 'ð', 'z', 'ʒ', 'dʒ']);
  const APPROX = new Set(['l', 'r', 'j', 'w']);
  const ONSETS = new Set(('p b t d k ɡ f v θ ð s z ʃ ʒ h tʃ dʒ m n l r j w pl pr pj bl br bj tr tj tw dr dj dw kl kr kj kw ɡl ɡr ɡj ɡw fl fr fj θr θj θw ʃr vj mj nj hj lj sl sw sj sm sn sp st sk sf spl spr spj str stj skl skr skw skj').split(' '));
  const isVowel = b => VOWELS.has(b) || (b && VOWEL_CHARS.has(b[0]) && !CONS.includes(b));
  const isCons = b => !isVowel(b);
  const voiceless = b => ['p', 't', 'k', 'f', 'θ', 's', 'ʃ', 'h', 'tʃ'].includes(b);

  // ---------- function words (LPD strong / weak forms) ----------
  // weak: list of weak forms; preV: weak form before a vowel; both: strong and weak accepted without comment
  const FW = {
    a: { s: 'eɪ', w: ['ə'] }, an: { s: 'æn', w: ['ən'] },
    the: { s: 'ðiː', w: ['ðə'], preV: ['ði', 'ðə'] },
    and: { s: 'ænd', w: ['ənd', 'ən', 'n̩d', 'n̩'] }, but: { s: 'bʌt', w: ['bət'] }, of: { s: 'ɒv', w: ['əv'] },
    to: { s: 'tuː', w: ['tə'], preV: ['tu'] }, for: { s: 'fɔː', w: ['fə'] }, from: { s: 'frɒm', w: ['frəm'] },
    at: { s: 'æt', w: ['ət'] }, as: { s: 'æz', w: ['əz'] }, than: { s: 'ðæn', w: ['ðən'] },
    that: { s: 'ðæt', w: ['ðət'], both: true }, can: { s: 'kæn', w: ['kən'] }, could: { s: 'kʊd', w: ['kəd'] },
    would: { s: 'wʊd', w: ['wəd', 'əd'] }, should: { s: 'ʃʊd', w: ['ʃəd'] }, must: { s: 'mʌst', w: ['məst', 'məs'] },
    shall: { s: 'ʃæl', w: ['ʃəl'] }, has: { s: 'hæz', w: ['həz', 'əz'] }, have: { s: 'hæv', w: ['həv', 'əv'] },
    had: { s: 'hæd', w: ['həd', 'əd'] }, was: { s: 'wɒz', w: ['wəz'] }, were: { s: 'wɜː', w: ['wə'] },
    do: { s: 'duː', w: ['də'], preV: ['du'] }, does: { s: 'dʌz', w: ['dəz'] }, am: { s: 'æm', w: ['əm'] },
    are: { s: 'ɑː', w: ['ə'] }, been: { s: 'biːn', w: ['bɪn'] }, he: { s: 'hiː', w: ['hi', 'i'] },
    him: { s: 'hɪm', w: ['ɪm'], obj: true }, his: { s: 'hɪz', w: ['ɪz'] }, her: { s: 'hɜː', w: ['hə', 'ə'], obj: true },
    them: { s: 'ðem', w: ['ðəm'], obj: true }, us: { s: 'ʌs', w: ['əs'], obj: true }, you: { s: 'juː', w: ['ju'], obj: true },
    your: { s: 'jɔː', w: ['jə'] }, some: { s: 'sʌm', w: ['səm'], both: true }, there: { s: 'ðeə', w: ['ðə'], both: true },
    just: { s: 'dʒʌst', w: ['dʒəst'], both: true },
    we: { s: 'wiː', w: ['wi'], both: true }, she: { s: 'ʃiː', w: ['ʃi'], both: true }, me: { s: 'miː', w: ['mi'], both: true, obj: true },
    be: { s: 'biː', w: ['bi'], both: true }, will: { s: 'wɪl', w: ['wəl', 'əl'], both: true },
    into: { s: 'ˈɪn.tuː', w: ['ˈɪn.tə'], preV: ['ˈɪn.tu'] }, onto: { s: 'ˈɒn.tuː', w: ['ˈɒn.tə'], preV: ['ˈɒn.tu'] },
  };
  const EXTRA = { stella: ['ˈs t e . l ə'] };

  // split a phoneme string like "ðə" into phoneme list
  function splitPh(str) {
    const out = []; let i = 0;
    while (i < str.length) {
      const two = str.substr(i, 2);
      if (DIPH.includes(two) || LONG_V.includes(two) || two === 'tʃ' || two === 'dʒ') { out.push(two); i += 2; }
      else if (str[i] === '̩' && out.length) { out[out.length - 1] += str[i]; i += 1; }
      else { out.push(str[i]); i += 1; }
    }
    return out;
  }
  function monoSyl(str, st) {
    if (str.includes('.')) return str.split('.').map(p => { let t = 0; if (p[0] === 'ˈ') { t = st ? 1 : 0; p = p.slice(1); } return { segs: splitPh(p), st: t }; }).map((x, i, a) => (st === 0 && i === 0 && a.length > 1) ? Object.assign(x, { st: 1 }) : x);
    return [{ segs: splitPh(str), st }];
  }
  function parseDictVariant(v) {
    return v.split(' . ').map(s => {
      let st = 0;
      if (s[0] === 'ˈ') { st = 1; s = s.slice(1); } else if (s[0] === 'ˌ') { st = 2; s = s.slice(1); }
      return { segs: s.trim().split(' '), st };
    });
  }
  const clone = o => JSON.parse(JSON.stringify(o));

  // ---------- word lookup ----------
  function tokenizeText(text) { return tokenizePauses(text).map(x => x.w); }
  function tokenizePauses(text) {
    const t = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[.,;:!?¡¿—–()"“”ːǃ]+/g, ' | ').replace(/[^a-z'\-| ]+/g, ' ').replace(/-/g, ' ');
    const out = [];
    for (const tok of t.split(/\s+/)) {
      if (tok === '|') { if (out.length) out[out.length - 1].pause = true; continue; }
      const w = tok.replace(/^'+|'+$/g, ''); if (w) out.push({ w, pause: false });
    }
    return out;
  }
  const SIB = new Set(['s', 'z', 'ʃ', 'ʒ', 'tʃ', 'dʒ']);
  function lookupBase(w) { const D = g.PHON_DICT || {}; return D[w] || EXTRA[w] || null; }
  // turn a typed transcription such as /ˈsʌnbəri/ into a dictionary entry (syllables by maximal onset)
  function addWord(word, ipa) {
    const segs = parseUser(ipa, 'phonemic').segs; if (!segs.some(x => isVowel(x.key))) return false;
    const ph = []; let pend = 0;
    segs.forEach(x => { if (x.mark) pend = x.mark; const v = isVowel(x.key) || x.mods.has('syl'); ph.push({ p: x.key + (x.mods.has('syl') ? '̩' : ''), v, st: v ? pend : 0 }); if (v) pend = 0; });
    const nuc = ph.map((x, i) => x.v ? i : -1).filter(i => i >= 0);
    const sy = []; let start = 0;
    nuc.forEach((n, k) => {
      let end = ph.length;
      if (k < nuc.length - 1) { const nx = nuc[k + 1]; end = nx; for (let s = n + 1; s < nx; s++) { if (ONSETS.has(ph.slice(s, nx).map(x => x.p).join(''))) { end = s; break; } } }
      sy.push((ph[n].st === 1 ? 'ˈ' : ph[n].st === 2 ? 'ˌ' : '') + ph.slice(start, end).map(x => x.p).join(' ')); start = end;
    });
    const key = word.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    EXTRA[key] = [sy.join(' . ')];
    return true;
  }
  function addSuffix(vars, kind) {
    return vars.map(v => {
      const sy = v.split(' . '); const last = sy[sy.length - 1].trim().split(' '); const f = last[last.length - 1];
      if (kind === 's') { if (SIB.has(f)) return v + ' . ɪ z'; return v + (voiceless(f) ? ' s' : ' z'); }
      if (kind === 'd') { if (f === 't' || f === 'd') return v + ' . ɪ d'; return v + (voiceless(f) ? ' t' : ' d'); }
      if (kind === 'ing') return v + ' . ɪ ŋ';
      return v;
    });
  }
  function lookup(word) {
    let v = lookupBase(word); if (v) return v;
    const tryB = (b, k) => { const x = lookupBase(b); return x ? addSuffix(x, k) : null; };
    if (word.endsWith("'s")) return tryB(word.slice(0, -2), 's');
    if (word.endsWith('ies')) { const x = tryB(word.slice(0, -3) + 'y', 's'); if (x) return x; }
    if (word.endsWith('es')) { const x = tryB(word.slice(0, -2), 's'); if (x) return x; }
    if (word.endsWith('s')) { const x = tryB(word.slice(0, -1), 's'); if (x) return x; }
    if (word.endsWith('ied')) { const x = tryB(word.slice(0, -3) + 'y', 'd'); if (x) return x; }
    if (word.endsWith('ed')) { for (const b of [word.slice(0, -2), word.slice(0, -1), word.slice(0, -3)]) { const x = tryB(b, 'd'); if (x) return x; } }
    if (word.endsWith('ing')) { for (const b of [word.slice(0, -3), word.slice(0, -3) + 'e', word.slice(0, -4)]) { const x = tryB(b, 'ing'); if (x) return x; } }
    return null;
  }

  // ---------- user input parsing ----------
  const COMB = { '̥': 'devo', '̊': 'devo', '̩': 'syl', '̍': 'syl', '̪': 'dent', '̚': 'unrel',
    '̃': 'nas', '̟': 'adv', '̠': 'ret', '̴': 'dark', '̤': 'other', '̬': 'other', '̰': 'other', '̯': 'other' };
  const MODLET = { 'ʰ': 'asp', '˭': 'unasp', 'ʷ': 'lab', 'ⁿ': 'other', 'ˡ': 'other', 'ʲ': 'other', 'ˠ': 'other', 'ʼ': 'other' };

  function parseUser(raw, mode) {
    const notes = [];
    let s = (raw || '').normalize('NFD');
    const first = (s.trim()[0] || '');
    const hasSlash = first === '/', hasSq = first === '[';
    if (mode === 'phonemic' && hasSq && !hasSlash) notes.push({ sev: 'warning', cat: 'brackets', key: 'brk', html: 'Phonemic transcriptions go between slashes: / /. Square brackets [ ] are for phonetic transcriptions.' });
    if (mode === 'phonetic' && hasSlash) notes.push({ sev: 'warning', cat: 'brackets', key: 'brk', html: 'Phonetic transcriptions go between square brackets: [ ]. Slashes / / are for phonemic transcriptions.' });
    s = s.replace(/·/g, 'ˑ').replace(/⁼/g, '˭').replace(/‿/g, ' \u203F ');
    // linking glides between vowels become marks (‿j / ‿w), not sounds
    const glideRe = /([ɪeæɒʌʊəiuɑɔɜaʊːˑ]\s*)([ʲʷ])(?=\s*[ˈˌ]?[ɪeæɒʌʊəiuɑɔɜa])/g;
    s = s.replace(glideRe, (m, a, gl) => a + (gl === 'ʲ' ? ' \u2040j ' : ' \u2040w '));
    s = s.replace(/ʳ/g, 'r');
    s = s.replace(/[\/\[\]\(\)\.|‖]/g, ' ').replace(/,\s/g, ' ');
    s = s.replace(/͡|͜/g, '');
    const conv = (re, to, msg, key) => { if (re.test(s)) { s = s.replace(re, to); notes.push({ sev: 'note', cat: 'convention', key, html: msg }); } };
    s = s.replace(/g/g, 'ɡ').replace(/:/g, 'ː').replace(/['’ʹ]/g, 'ˈ').replace(/,/g, 'ˌ').replace(/ɫ/g, 'l̴');
    conv(/ɹ/g, 'r', 'LPD writes the English r as /r/. Your ɹ was read as r.', 'cv-r');
    conv(/ɛː/g, 'eə', 'LPD writes the SQUARE vowel as /eə/. Your ɛː was read as eə.', 'cv-sq');
    conv(/ɛ/g, 'e', 'LPD writes the DRESS vowel as /e/. Your ɛ was read as e.', 'cv-e');
    conv(/ɐ/g, 'ʌ', 'LPD writes the STRUT vowel as /ʌ/. Your ɐ was read as ʌ.', 'cv-ʌ');
    conv(/oʊ/g, 'əʊ', 'In Modern RP the GOAT diphthong is /əʊ/ (/oʊ/ is the American symbol). Your oʊ was read as əʊ.', 'cv-o');
    conv(/a(?![ɪʊiù-ͯ])/g, 'æ', 'LPD writes the TRAP vowel as /æ/. Your a was read as æ.', 'cv-a');
    conv(/ʘ/g, 'p˭', 'You typed p= (shown by Keyman as ʘ). It was read as unaspirated p˭.', 'cv-click');
    s = s.replace(/=/g, '˭');
    // atoms
    const atoms = []; let pendingStress = 0, wb = true, pendingLink = null;
    const chars = Array.from(s);
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      if (/\s/.test(c)) { wb = true; continue; }
      if (c === '\u203F') { wb = true; pendingLink = '‿'; continue; }
      if (c === '\u2040') { wb = true; pendingLink = chars[i + 1]; i++; continue; }
      if (c === 'ˈ') { pendingStress = 1; continue; }
      if (c === 'ˌ') { pendingStress = 2; continue; }
      if (COMB[c] || /[̀-ͯ]/.test(c)) { if (atoms.length) atoms[atoms.length - 1].mods.add(COMB[c] || 'other'); continue; }
      if (MODLET[c]) { if (atoms.length) atoms[atoms.length - 1].mods.add(MODLET[c]); continue; }
      if (c === 'ː') { if (atoms.length) atoms[atoms.length - 1].len = 'full'; continue; }
      if (c === 'ˑ') { if (atoms.length) { atoms[atoms.length - 1].len = 'half'; } continue; }
      atoms.push({ b: c, mods: new Set(), len: '', mark: pendingStress, wb, link: pendingLink }); pendingLink = null;
      pendingStress = 0; wb = false;
    }
    // merge diphthongs / affricates
    const segs = [];
    for (let i = 0; i < atoms.length; i++) {
      const a = atoms[i], n = atoms[i + 1];
      if (n && !n.wb && !n.mark && !a.len) {
        const pair = a.b + n.b;
        if (DIPH.includes(pair) || pair === 'tʃ' || pair === 'dʒ') {
          segs.push({ b: pair, mods: new Set([...a.mods, ...n.mods]), len: n.len, mark: a.mark, wb: a.wb, link: a.link }); i++; continue;
        }
      }
      segs.push(a);
    }
    for (const x of segs) {
      if (x.mods.has('dark') && x.b === 'l') x.dark = true;
      x.mods.delete('dark');
      if (x.len && (x.b + 'ː') && LONG_V.includes(x.b + 'ː')) { x.key = x.b + 'ː'; }
      else if (x.len && DIPH.includes(x.b)) { x.key = x.b; x.extraLen = true; }
      else if (x.len) { x.key = x.b + 'ː'; }
      else x.key = x.b;
      x.half = x.len === 'half';
      x.nuc = isVowel(x.key) || x.mods.has('syl');
    }
    return { segs, notes };
  }

  // ---------- candidate generation ----------
  function wordChoices(words, opts, pauses) {
    // returns per word: list of {sylls, sev, msg, fn, mono}
    const out = []; const missingAll = [];
    for (let i = 0; i < words.length; i++) {
      const w = words[i], next = pauses[i] ? null : words[i + 1];
      const isLast = i === words.length - 1 || pauses[i];
      const fw = FW[w];
      const choices = [];
      if (fw && words.length > 1 && (!isLast || fw.obj)) {
        const nextV = next && startsWithVowel(next);
        const weakList = (nextV && fw.preV) ? fw.preV : fw.w;
        weakList.forEach((f, k) => {
          const note = (nextV && fw.preV && k > 0) ? { sev: 'note', html: `Before a vowel, LPD gives <b>${fw.preV[0]}</b> as the usual weak form of “${w}”.` } : null;
          choices.push({ sylls: monoSyl(f, 0), weak: true, issue: note });
        });
        choices.push({ sylls: monoSyl(fw.s, 1), mono: true, fw: true, issue: (fw.both || (isLast && fw.obj)) ? null : { sev: 'error', cat: 'weak', w: 0.45, html: `Weak form expected: “${w}” is normally unstressed here, so its weak form ${fmtSym('/' + fw.w[0] + '/')} is used, not the strong form ${fmtSym('/' + fw.s + '/')}.` } });
      } else if (fw) {
        choices.push({ sylls: monoSyl(fw.s, 1), mono: true, fw: true });
        if (words.length > 1 && isLast) {
          fw.w.forEach(f => choices.push({ sylls: monoSyl(f, 0), weak: true, issue: { sev: 'error', cat: 'weak', w: 0.45, html: `Strong form expected: at the end of a phrase “${w}” keeps its strong form ${fmtSym('/' + fw.s + '/')}.` } }));
        }
      } else {
        const vars = lookup(w);
        if (!vars) { missingAll.push(w); out.push([{ sylls: [{ segs: ['ə'], st: 0 }] }]); continue; }
        const seen = new Set();
        for (const v of vars.slice(0, 3)) {
          const sy = parseDictVariant(v);
          const k = sy.map(x => x.segs.join('')).join('|');
          if (seen.has(k)) continue; seen.add(k);
          const mono = sy.length === 1; if (mono) sy[0].st = 1;
          choices.push({ sylls: sy, mono });
        }
        // keep only stressed variants of words whose dictionary also lists weak forms
        if (choices.length > 1 && choices.some(c => c.sylls.some(s => s.st === 1))) {
          const str = choices.filter(c => c.sylls.length > 1 || c.sylls[0].segs.some(x => !['ə', 'ɪ', 'ʊ'].includes(x)) );
          if (str.length) choices.splice(0, choices.length, ...str);
        }
      }
      out.push(choices);
    }
    if (missingAll.length) return { missing: [...new Set(missingAll)] };
    return { out };
  }
  function startsWithVowel(word) {
    if (FW[word]) return isVowel(splitPh(FW[word].s)[0]);
    const v = lookup(word); if (!v) return /^[aeiou]/.test(word);
    return isVowel(parseDictVariant(v[0])[0].segs[0]);
  }

  function product(lists, cap) {
    let acc = [[]];
    for (const l of lists) {
      const nx = [];
      for (const a of acc) for (const x of l) { nx.push([...a, x]); if (nx.length >= cap) break; }
      acc = nx;
    }
    return acc;
  }

  // Build candidate utterances: array of {words:[{text, sylls, mono, weak}], issues:[]}
  function buildCandidates(text, opts) {
    const tp = tokenizePauses(text); const words = tp.map(x => x.w), pauses = tp.map(x => x.pause);
    if (!words.length) return { error: 'empty' };
    const wc = wordChoices(words, opts, pauses);
    if (wc.missing) return { missing: wc.missing };
    return { words, pauses, choices: wc.out };
  }
  // plan = {w:[choice per word], j:[option per junction], s:[syllabic option per word]}
  function realize(P, plan, opts) {
    const { words, pauses, choices } = P;
    let c = { words: words.map((t, i) => { const ch = choices[i][plan.w[i]]; return { text: t, sylls: clone(ch.sylls), mono: !!ch.mono, weak: !!ch.weak, fw: !!ch.fw, pause: pauses[i] }; }),
      issues: words.map((t, i) => { const x = choices[i][plan.w[i]].issue; return x ? Object.assign({}, x, { wi: i }) : null; }).filter(Boolean) };
    const tag = (i) => c.issues.forEach(x => { if (x.wi == null) x.wi = i; });
    const jCount = [], sCount = [];
    for (let i = 0; i < words.length - 1; i++) {
      const vars = junctionVariants(c, i, opts); jCount[i] = vars.length;
      c = vars[Math.min(plan.j[i] || 0, vars.length - 1)]; tag(i);
    }
    for (let i = 0; i < words.length; i++) {
      const vars = syllabicVariants(c, opts, i); sCount[i] = vars.length;
      c = vars[Math.min(plan.s[i] || 0, vars.length - 1)]; tag(i);
    }
    return { cand: c, jCount, sCount };
  }
  const offNote = (what) => ({ sev: 'warning', cat: 'connected', html: `${what} is only checked with the “Connected speech” option. Turn it on, or write the citation form.` });

  const lastSeg = w => { const s = w.sylls[w.sylls.length - 1].segs; return s[s.length - 1]; };
  const firstSeg = w => w.sylls[0].segs[0];
  function junctionVariants(c, i, opts) {
    {
      {
        const w = c.words[i], n = c.words[i + 1];
        const ls = lastSeg(w), fs = firstSeg(n);
        const variants = [c];
        if (w.pause) return variants;
        const CS = opts.connected;
        const spellR = /r(e)?$/.test(w.text);
        // linking r / intrusive r
        if (isVowel(fs) && ['ə', 'ɑː', 'ɔː', 'ɜː', 'ɪə', 'eə', 'ʊə'].includes(ls)) {
          const withR = clone(c); const ww = withR.words[i]; ww.sylls[ww.sylls.length - 1].segs.push('r'); ww.linkR = true;
          if (spellR) {
            const noR = clone(c); noR.issues.push({ sev: (opts.mode === 'phonetic' && CS) ? 'error' : 'warning', w: 0.9, cat: 'linking', html: `Linking r expected: “${esc(w.text)}” ends in a written r and the next word begins with a vowel, so RP links them with ${fmtSym('/r/')}.` }); variants.splice(0, 1, withR, noR);
          } else if (!['ɜː'].includes(ls)) {
            withR.issues.push(CS ? { sev: 'note', html: `Intrusive r between “${esc(w.text)}” and “${esc(n.text)}”: common in RP, but optional.` } : offNote('Intrusive r'));
            variants.push(withR);
          }
        }
        {
          // yod coalescence
          if ((ls === 't' || ls === 'd') && fs === 'j') {
            const v = clone(c); const ww = v.words[i]; const sy = ww.sylls[ww.sylls.length - 1].segs; sy.pop();
            v.words[i + 1].sylls[0].segs[0] = ls === 't' ? 'tʃ' : 'dʒ';
            v.issues.push(!CS ? offNote('Coalescent assimilation') : { sev: 'note', html: `Coalescent assimilation: ${fmtSym('/' + ls + '/')} + ${fmtSym('/j/')} → ${fmtSym('/' + (ls === 't' ? 'tʃ' : 'dʒ') + '/')}.` });
            variants.push(v);
          }
          // place assimilation
          const assim = { t: { p: 'p', b: 'p', m: 'p', k: 'k', ɡ: 'k' }, d: { p: 'b', b: 'b', m: 'b', k: 'ɡ', ɡ: 'ɡ' }, n: { p: 'm', b: 'm', m: 'm', k: 'ŋ', ɡ: 'ŋ' }, s: { ʃ: 'ʃ', j: 'ʃ' }, z: { ʃ: 'ʒ', j: 'ʒ' } };
          if (assim[ls] && assim[ls][fs]) {
            const v = clone(c); const ww = v.words[i]; const sy = ww.sylls[ww.sylls.length - 1].segs; sy[sy.length - 1] = assim[ls][fs];
            v.issues.push(!CS ? offNote('Assimilation') : { sev: 'note', html: `Assimilation: final ${fmtSym('/' + ls + '/')} of “${w.text}” → ${fmtSym('/' + assim[ls][fs] + '/')} before ${fmtSym('/' + fs + '/')}.` });
            variants.push(v);
          }
          // elision of t / d
          const sy0 = w.sylls[w.sylls.length - 1].segs;
          if ((ls === 't' || ls === 'd') && sy0.length >= 2 && isCons(sy0[sy0.length - 2]) && isCons(fs) && fs !== 'h') {
            const v = clone(c); const ww = v.words[i]; ww.sylls[ww.sylls.length - 1].segs.pop();
            v.issues.push(!CS ? offNote('Elision') : { sev: 'note', html: `Elision: final ${fmtSym('/' + ls + '/')} of “${w.text}” can be dropped between consonants.` });
            variants.push(v);
          }
        }
        return variants;
      }
    }
  }

  const SYL_N = new Set(['t', 'd', 's', 'z', 'ʃ', 'ʒ', 'θ', 'ð', 'f', 'v', 'tʃ', 'dʒ']);
  function syllabicVariants(cand, opts, onlyWord) {
    const sites = [];
    cand.words.forEach((w, wi) => { if (wi !== onlyWord) return; w.sylls.forEach((s, si) => {
      const k = s.segs.indexOf('ə');
      if (k < 0 || s.st !== 0 || w.sylls.length < 2) return;
      const after = s.segs[k + 1];
      if (after !== 'n' && after !== 'l') return;
      if (s.segs[k + 2] && isVowel(s.segs[k + 2])) return;
      let prev = k > 0 ? s.segs[k - 1] : null;
      if (!prev && si > 0) { const ps = w.sylls[si - 1].segs; prev = ps[ps.length - 1]; }
      if (!prev || isVowel(prev)) return;
      if (after === 'n' && !SYL_N.has(prev)) return;
      if (after === 'l' && (APPROX.has(prev) || prev === 'l')) return;
      sites.push([wi, si, k]);
    }); });
    if (!sites.length) return [cand];
    const syl = clone(cand), schwa = clone(cand);
    // apply from the last site backwards so indices stay valid
    for (const [wi, si, k] of sites.slice().reverse()) {
      const segs = syl.words[wi].sylls[si].segs; segs.splice(k, 1); segs[k] = segs[k] + '̩';
      if (opts.mode === 'phonetic') { const cons = segs[k][0]; schwa.issues.push({ sev: 'warning', cat: 'syllabic', html: `A syllabic consonant is expected in “${esc(cand.words[wi].text)}”: ${fmtSym('[' + cons + '̩]')} rather than ${fmtSym('[ə' + cons + ']')}.` }); }
    }
    return opts.mode === 'phonetic' ? [syl, schwa] : [schwa, syl];
  }

  // one-syllable function words that are not stressed in a phrase (no stress mark shown in the model)
  const FUNC_WORDS = new Set(('i me my mine you your yours he him his she her hers it its we us our ours they them their theirs ' +
    'a an the this that these those some any each no ' +
    'and but or nor so if as than then when while though since ' +
    'at by for from in into of off on onto out to up with down near past till through ' +
    'am is are was were be been being do does did have has had can could shall should will would may might must ' +
    "not there what who whom whose which how where why i'm it's that's there's let's i'll you're we're they're don't can't won't she's he's we've i've you've they've i'd he'd she'd we'd they'd isn't aren't wasn't weren't doesn't didn't haven't hasn't hadn't").split(/\s+/));
  // ---------- flatten + phonetic rules ----------
  function flatten(cand, opts) {
    const segs = [];
    cand.words.forEach((w, wi) => {
      const nS = w.sylls.length;
      w.sylls.forEach((s, si) => {
        let nucIdx = s.segs.findIndex(x => isVowel(x) || x.endsWith('̩'));
        s.segs.forEach((b0, k) => {
          const syl = b0.endsWith('̩');
          const b = syl ? b0.slice(0, -1) : b0;
          const ruleStressed = s.st > 0 || (w.mono && !w.weak);
          segs.push({
            b, key: b, word: wi, syl: si, wordText: w.text, sylFirst: k === 0, onset: k < nucIdx, nuc: k === nucIdx,
            st: k === nucIdx ? s.st : 0, stOpt: w.mono && k === nucIdx, contentMono: w.mono && !w.weak && !w.fw && !FUNC_WORDS.has(String(w.text).toLowerCase().replace(/[^a-z']/g, '')), weak: w.weak, ruleStressed,
            wordFirst: si === 0 && k === 0, wordFirstSyl: si === 0, wordLast: si === nS - 1 && k === s.segs.length - 1, pause: !!w.pause,
            fullV: s.segs.some(x => isVowel(x) && !['ə', 'ɪ', 'i', 'u', 'ʊ'].includes(x)),
            req: new Map(), opt: new Set(), half: false, sylMark: syl,
          });
        });
      });
    });
    segs.forEach((x, i) => { x.i = i; });
    if (opts.mode === 'phonetic' && opts.connected) {
      const J = ['iː', 'i', 'eɪ', 'aɪ', 'ɔɪ'], Wg = ['uː', 'u', 'əʊ', 'aʊ'];
      segs.forEach((x, i) => {
        const p = segs[i - 1];
        if (!p || !x.wordFirst || p.word === x.word || p.pause || !isVowel(x.b)) return;
        const pw = cand.words[p.word];
        if (J.includes(p.b)) x.needLink = 'j';
        else if (Wg.includes(p.b)) x.needLink = 'w';
        else if (isCons(p.b) && !(pw.linkR && p.b === 'r' && p.wordLast)) x.needLink = '‿';
      });
    }
    if (opts.mode === 'phonetic') applyRules(segs, opts);
    else segs.forEach(x => { if (x.sylMark) x.req.set('syl', 'syl'); });
    return segs;
  }
  function applyRules(S, opts) {
    const N = S.length;
    for (let i = 0; i < N; i++) {
      const x = S[i], nx = S[i + 1], pv = S[i - 1];
      const sameOnsetPrev = pv && pv.word === x.word && pv.syl === x.syl && pv.onset;
      const utterFinal = i === N - 1 || (x.wordLast && x.pause);
      const nxp = (x.wordLast && x.pause) ? null : nx;
      if (x.sylMark) x.req.set('syl', 'syl');
      // aspiration / s-clusters / approximant devoicing
      if (['p', 't', 'k'].includes(x.b) && x.onset && x.weak) x.opt.add('asp');
      if (['p', 't', 'k'].includes(x.b) && x.onset && !x.weak) {
        const strong = x.ruleStressed; const initial = x.wordFirst;
        if (sameOnsetPrev && pv.b === 's') {
          if (strong || x.wordFirstSyl) x.req.set('unasp', 'unasp'); else x.opt.add('unasp');
        } else if (!sameOnsetPrev && (strong || initial)) {
          const ap = nx && nx.word === x.word && nx.syl === x.syl && nx.onset && APPROX.has(nx.b);
          if (ap && strong) { nx.req.set('devo', 'approx'); x.opt.add('asp'); }
          else if (initial && !strong) { x.opt.add('asp'); x.aspWeak = true; }
          else x.req.set('asp', 'asp');
        }
      }
      // final devoicing
      if (VOICED_OBS.has(x.b) && x.wordLast) {
        if (utterFinal) x.req.set('devo', 'devo');
        else if (nxp && voiceless(nxp.b)) x.opt.add('devo');
      }
      // dark l
      if (x.b === 'l') {
        const darkCtx = utterFinal || (nxp && isCons(nxp.b) && nxp.b !== 'j' && !nxp.sylMark);
        if (darkCtx || x.sylMark) x.req.set('dark', 'dark');
      }
      // dentalisation
      if (['t', 'd', 'n', 'l'].includes(x.b) && nxp && (nxp.b === 'θ' || nxp.b === 'ð')) x.req.set('dent', 'dent');
      // unreleased plosives
      if (PLOS.has(x.b) && ((nxp && (PLOS.has(nxp.b) || nxp.b === 'tʃ' || nxp.b === 'dʒ')) || utterFinal)) x.req.set('unrel', utterFinal ? 'unrelFinal' : 'unrel');
      // pre-fortis clipping (long vowels only)
      if (LONG_V.includes(x.b)) {
        for (let j = i + 1; j < N && S[j].word === x.word && !S[j].nuc; j++) {
          const c = S[j];
          if (FORTIS.has(c.b) && !(c.onset && c.syl !== x.syl && (c.ruleStressed || c.fullV))) { x.half = true; x.clipBy = c.b; break; }
        }
        if (!x.half && x.wordLast && nxp && FORTIS.has(nxp.b)) { x.clipBy = nxp.b; x.clipX = true; if (opts.connected) x.half = true; else x.halfOpt = true; }
      }
      // tolerated extras
      x.opt.add('lab'); x.opt.add('nas'); x.opt.add('adv'); x.opt.add('ret');
    }
  }

  // ---------- keyboard / typo helpers ----------
  const LETTER_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  const ROW_OFF = [0, 0.25, 0.75];
  function keyPos(c) { for (let r = 0; r < 3; r++) { const i = LETTER_ROWS[r].indexOf(c); if (i >= 0) return [r, i + ROW_OFF[r]]; } return null; }
  function lettersAdjacent(a, b) {
    const p = keyPos(a), q = keyPos(b); if (!p || !q || a === b) return false;
    if (p[0] === q[0]) return Math.abs(p[1] - q[1]) === 1;
    return Math.abs(p[0] - q[0]) === 1 && Math.abs(p[1] - q[1]) < 1;
  }
  function keysOf(sym) { const k = (SYM().KEYS[sym] || '').replace(/\s*\(.*\)/, ''); return k.replace(/\s+/g, ''); }
  function isTypo(a, b) {
    if (a.replace('ː', '') === b.replace('ː', '')) return false;
    const A = keysOf(a), B = keysOf(b);
    if (!A || !B) return false;
    if (A.replace(/:/g, '') === B.replace(/:/g, '')) return false;
    // OSA distance 1 with restricted substitutions
    if (Math.abs(A.length - B.length) > 1) return false;
    if (A.length === B.length) {
      const diff = []; for (let i = 0; i < A.length; i++) if (A[i] !== B[i]) diff.push(i);
      if (diff.length === 1) { const p = A[diff[0]], q = B[diff[0]]; const L = /[a-z]/; return (L.test(p) && L.test(q)) ? lettersAdjacent(p, q) : (!L.test(p) && !L.test(q) && p !== ':' && q !== ':'); }
      if (diff.length === 2 && diff[1] === diff[0] + 1 && A[diff[0]] === B[diff[1]] && A[diff[1]] === B[diff[0]]) return true;
      return false;
    }
    const [S, L] = A.length < B.length ? [A, B] : [B, A];
    for (let i = 0; i < L.length; i++) if (L.slice(0, i) + L.slice(i + 1) === S) return L[i] !== ':';
    return false;
  }

  // ---------- alignment ----------
  function subCost(u, e, ui, U) {
    if (u.key === e.key) return 0;
    if (e.b === 't' && u.key === 'θ' && U[ui - 1] && U[ui - 1].key === 's' && e.req.has('unasp')) return 0.05;
    if (u.key === 'r' && e.b === 'r') return 0;
    if (u.key.replace('ː', '') === e.key.replace('ː', '')) return 0.7;
    if (isTypo(u.key, e.key)) return 0.6;
    const uv = isVowel(u.key), ev = isVowel(e.key);
    return uv === ev ? 1 : 1.3;
  }
  function align(U, E) {
    const n = U.length, m = E.length;
    const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
    const P = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));
    for (let i = 1; i <= n; i++) { D[i][0] = i; P[i][0] = 1; }
    for (let j = 1; j <= m; j++) { D[0][j] = j; P[0][j] = 2; }
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
      const a = D[i - 1][j - 1] + subCost(U[i - 1], E[j - 1], i - 1, U), b = D[i - 1][j] + 1, c = D[i][j - 1] + 1;
      if (a <= b && a <= c) { D[i][j] = a; P[i][j] = 0; } else if (b <= c) { D[i][j] = b; P[i][j] = 1; } else { D[i][j] = c; P[i][j] = 2; }
    }
    const pairs = []; let i = n, j = m;
    while (i > 0 || j > 0) {
      const p = P[i][j];
      if (i > 0 && j > 0 && p === 0) { pairs.push([i - 1, j - 1]); i--; j--; }
      else if (i > 0 && (j === 0 || p === 1)) { pairs.push([i - 1, null]); i--; }
      else { pairs.push([null, j - 1]); j--; }
    }
    return pairs.reverse();
  }

  // ---------- formatting ----------
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function symName(sym) {
    const S = SYM(); const base = sym.replace(/[̀-ͯʰ˭ʷˑː]/g, '');
    let n = S.NAME[sym] || S.NAME[base] || S.NAME[sym.replace('ˑ', 'ː')];
    if (!n) return null; return n;
  }
  function readable(t) { // screen-reader text for a transcription
    const S = SYM();
    const parts = []; let s = t.normalize('NFD');
    const chars = Array.from(s);
    for (let i = 0; i < chars.length; i++) {
      let c = chars[i];
      if (c === '/' || c === '[' || c === ']') continue;
      if (c === ' ') { parts.push('space'); continue; }
      if (c === '‿') { parts.push('linking mark'); continue; }
      if (c === 'ʳ') { parts.push('linking r'); continue; }
      if ((c === 'ʲ' || c === 'ʷ') && (i === 0 || /[\sɪeæɒʌʊəiuɑɔɜaː]/.test(chars[i - 1]))) { parts.push(c === 'ʲ' ? 'linking j' : 'linking w'); continue; }
      if (chars[i + 1] === 'ˑ' && S.NAME[c + 'ː']) { parts.push(S.NAME[c + 'ː'] + ', half-long'); i++; continue; }
      if (c === 'ˈ') { parts.push('primary stress'); continue; } if (c === 'ˌ') { parts.push('secondary stress'); continue; }
      const two = c + (chars[i + 1] || '');
      if (S.NAME[two]) { parts.push(S.NAME[two]); i++; continue; }
      if (S.NAME[c]) { parts.push(S.NAME[c]); continue; }
      const mod = COMB[c] || MODLET[c] || (c === 'ˑ' ? 'half' : c === 'ː' ? 'long' : null);
      if (mod) { parts.push(mod === 'long' ? 'long' : (S.MOD_NAMES[mod] || 'diacritic')); continue; }
      parts.push(c);
    }
    return parts.join(', ');
  }
  function fmtSym(t) { return `<span class="ipa" aria-hidden="true">${esc(t)}</span><span class="sr">${esc(readable(t))}</span>`; }
  function keyTip(sym) { const k = SYM().KEYS[sym]; return k ? ` <span class="keys">IPA (SIL): ${fmtKeys(k)}</span>` : ''; }
  function fmtKeys(k) { return k.split(' ').map(x => x.startsWith('(') || x === 'or' || /[a-z]{3,}/.test(x) && x.length > 2 ? esc(x) : `<kbd>${esc(x)}</kbd>`).join(' '); }
  function nm(sym) { return symName(sym) || sym; }

  function renderSeg(e, mode) {
    let b = e.b; const r = e.req;
    if (mode === 'phonetic' && r.has('dark')) b = 'ɫ';
    let out = b;
    if (LONG_V.includes(e.b)) { out = e.b[0]; }
    if (mode === 'phonetic') {
      if (r.has('devo')) out += (['ɡ', 'j', 'ʒ', 'dʒ'].includes(e.b) ? '̊' : '̥');
      if (r.has('dent')) out += '̪';
    }
    if (r.has('syl') || e.sylMark) out += '̩';
    if (mode === 'phonetic' && r.has('unrel')) out += '̚';
    if (LONG_V.includes(e.b)) out += (mode === 'phonetic' && e.half) ? 'ˑ' : 'ː';
    if (mode === 'phonetic' && r.has('asp')) out += 'ʰ';
    if (mode === 'phonetic' && r.has('unasp')) out += '˭';
    if (e.b === 'tʃ' || e.b === 'dʒ') out = out; // affricate already 2 chars
    return out.normalize('NFC');
  }
  function renderCand(E, mode, plain) {
    let s = '';
    // in phrases, one-syllable content words show their stress mark (it is optional when checking)
    const multiWord = !plain && E.length && E[E.length - 1].word > 0;
    let units = false;
    E.forEach((e, i) => {
      if (i > 0 && e.word !== E[i - 1].word) {
        if (E[i - 1].pause) { s += ' / '; units = true; }
        else if (e.needLink === '‿') s += '‿';
        else if (e.needLink === 'j') s += ' ʲ ';
        else if (e.needLink === 'w') s += ' ʷ ';
        else s += ' ';
      }
      if (e.sylFirst) {
        const nuc = E.find(x => x.word === e.word && x.syl === e.syl && x.nuc);
        const st = nuc ? nuc.st : 0;
        if (st === 1 && (!nuc.stOpt || (multiWord && nuc.contentMono))) s += 'ˈ';
        if (st === 2) s += 'ˌ';
      }
      s += renderSeg(e, mode);
    });
    return mode === 'phonetic' ? `[${s}]` : (units ? `//${s}//` : `/${s}/`);
  }

  // ---------- evaluation ----------
  const RULE_TEXT = {
    asp: (e) => `${fmtSym('/' + e.b + '/')} begins a stressed syllable, so it is aspirated: ${fmtSym('[' + e.b + 'ʰ]')}.`,
    aspInit: (e) => `${fmtSym('/' + e.b + '/')} begins the word, so it is aspirated even though the syllable is unstressed: ${fmtSym('[' + e.b + 'ʰ]')}.`,
    unasp: (e) => `after ${fmtSym('/s/')}, ${fmtSym('/' + e.b + '/')} is unaspirated: ${fmtSym('[' + e.b + '˭]')}. Keyman has no key for ˭: use the “Insert ˭” button or type <kbd>=</kbd> after the consonant.`,
    approx: (e, E) => { const p = E[e.i - 1]; return `${fmtSym('/' + e.b + '/')} follows an aspirated ${fmtSym('/' + (p ? p.b : 'p') + '/')} in a stressed syllable, so it is devoiced: ${fmtSym('[' + e.b + (e.b === 'j' ? '̊' : '̥') + ']')}.`; },
    devo: (e) => `${fmtSym('/' + e.b + '/')} is in final position, so it is devoiced: ${fmtSym('[' + e.b + (e.b === 'ɡ' ? '̊' : '̥') + ']')}${e.b === 'ɡ' ? ' (with ɡ the ring goes above)' : ''}.`,
    dark: (e) => e.sylMark ? `syllabic ${fmtSym('/l/')} is dark: ${fmtSym('[ɫ̩]')}.` : `${fmtSym('/l/')} before a consonant or a pause is dark: ${fmtSym('[ɫ]')}.`,
    syl: (e) => `${fmtSym('/' + e.b + '/')} is syllabic here: ${fmtSym('[' + e.b + '̩]')}.`,
    dent: (e, E) => `${fmtSym('/' + e.b + '/')} is followed by ${fmtSym('/' + E[e.i + 1].b + '/')}, so it is dental: ${fmtSym('[' + e.b + '̪]')}.`,
    unrel: (e, E) => `${fmtSym('/' + e.b + '/')} is followed by another plosive or an affricate (${fmtSym('/' + E[e.i + 1].b + '/')}), so it has no audible release: ${fmtSym('[' + e.b + '̚]')}.`,
    unrelFinal: (e) => `${fmtSym('/' + e.b + '/')} is in final position, so it has no audible release: ${fmtSym('[' + e.b + '̚]')}.`,
  };
  const MOD_KEY = { asp: 'h ^', unasp: '=', devo: '%', syl: '$', dent: '{', unrel: '] ] ]', dark: 'l ~ ~' };
  const MOD_LABEL = { asp: 'aspiration', unasp: 'no-aspiration mark ˭', devo: 'devoicing mark', syl: 'syllabic mark', dent: 'dental mark', unrel: 'no-audible-release mark', dark: 'dark l' };


  // ---------- learner explanations: -ed / -s endings and silent letters ----------
  const segKeys = v => v.replace(/[ˈˌ.]/g, ' ').trim().split(/\s+/);
  function morphOf(text, segs) {
    const w = String(text || '').toLowerCase().replace(/[^a-z']/g, '');
    if (w.length < 4 || FUNC_WORDS.has(w)) return null;
    const tries = [];
    if (w.endsWith("'s")) tries.push([w.slice(0, -2), 's']);
    else {
      if (w.endsWith('ies')) tries.push([w.slice(0, -3) + 'y', 's']);
      if (w.endsWith('es')) tries.push([w.slice(0, -2), 's']);
      if (w.endsWith('s')) tries.push([w.slice(0, -1), 's']);
      if (w.endsWith('ied')) tries.push([w.slice(0, -3) + 'y', 'd']);
      if (w.endsWith('ed')) [w.slice(0, -2), w.slice(0, -1), w.slice(0, -3)].forEach(b => tries.push([b, 'd']));
    }
    for (const [b, kind] of tries) {
      if (b.length < 2) continue;
      const vars = lookupBase(b); if (!vars) continue;
      for (const v of vars) {
        const full = segKeys(addSuffix([v], kind)[0]);
        if (full.length === segs.length && full.every((k, i) => k === segs[i])) {
          const bk = segKeys(v); const last = bk[bk.length - 1];
          const ending = full.slice(bk.length);
          return { kind, base: b, baseFinal: last, ending, start: bk.length };
        }
      }
    }
    return null;
  }
  function morphRule(m) {
    const end = '/' + m.ending.join('') + '/', bf = fmtSym('/' + m.baseFinal + '/'), base = `“${esc(m.base)}”`;
    if (m.kind === 'd') {
      if (m.ending.length > 1) return { html: `The -ed ending is pronounced ${fmtSym('/ɪd/')} after ${fmtSym('/t/')} or ${fmtSym('/d/')}: ${base} ends in ${bf}.`, hint: `look at the last sound of ${base}: what happens to -ed after /t/ or /d/?` };
      if (m.ending[0] === 't') return { html: `The -ed ending is pronounced ${fmtSym('/t/')} after a voiceless sound: ${base} ends in ${bf}, which is voiceless.`, hint: `look at the last sound of ${base}: is it voiced or voiceless?` };
      return { html: `The -ed ending is pronounced ${fmtSym('/d/')} after a voiced sound: ${base} ends in ${bf}, which is voiced.`, hint: `look at the last sound of ${base}: is it voiced or voiceless?` };
    }
    if (m.ending.length > 1) return { html: `The -s ending is pronounced ${fmtSym('/ɪz/')} after ${fmtSym('/s z ʃ ʒ tʃ dʒ/')}: ${base} ends in ${bf}.`, hint: `look at the last sound of ${base}: is it a hissing or hushing sound?` };
    if (m.ending[0] === 's') return { html: `The -s ending is pronounced ${fmtSym('/s/')} after a voiceless sound: ${base} ends in ${bf}, which is voiceless.`, hint: `look at the last sound of ${base}: is it voiced or voiceless?` };
    return { html: `The -s ending is pronounced ${fmtSym('/z/')} after a voiced sound: ${base} ends in ${bf}, which is voiced.`, hint: `look at the last sound of ${base}: is it voiced or voiceless?` };
  }
  // silent letters: [spelling test, sound wrongly added, letter(s) shown to the learner]
  const SILENT = [
    [/^kn/, 'k', 'k'], [/^gn/, 'ɡ', 'g'], [/^wr/, 'w', 'w'], [/^ps/, 'p', 'p'],
    [/mb(s|ed|er|ing)?$/, 'b', 'b'], [/mn(s)?$/, 'n', 'n'], [/bt(s)?$/, 'b', 'b'],
    [/(stle|sten|stl|stn)/, 't', 't'], [/(alk|alm|olk|ould|alf|alv)/, 'l', 'l'],
    [/gh/, 'ɡ', 'gh'], [/ign(s|ed|ing)?$/, 'ɡ', 'g'], [/eign/, 'ɡ', 'g'],
    [/^(island|isle|aisle)/, 's', 's'], [/^(hour|honest|honour|honor|heir)/, 'h', 'h'], [/^wednesday/, 'd', 'first d'],
  ];
  function silentLetter(text, key) {
    const w = String(text || '').toLowerCase().replace(/[^a-z]/g, '');
    for (const [re, k, label] of SILENT) if (k === key && re.test(w)) return label;
    return null;
  }
  // put an explanation before the keyboard tip, if there is one
  const addText = (html, t) => { const k = html.indexOf(' <span class="keys">'); return k < 0 ? html + ' ' + t : html.slice(0, k) + ' ' + t + html.slice(k); };
  function explain(issues, U, E, wordOfU) {
    const segsOf = {}, morph = {};
    E.forEach(e => { (segsOf[e.word] = segsOf[e.word] || []).push(e); });
    const mOf = w => { if (!(w in morph)) { const ss = segsOf[w] || []; morph[w] = ss.length ? morphOf(ss[0].wordText, ss.map(x => x.b)) : null; } return morph[w]; };
    for (const it of issues) {
      if (!['typo', 'consonant', 'vowel', 'missing', 'extra'].includes(it.cat) || it.dbl || it.modTypo) continue;
      const w = it.ei != null ? E[it.ei].word : (it.ui != null ? wordOfU[it.ui] : null);
      if (w == null) continue;
      const ss = segsOf[w] || [];
      // silent letter written as a sound
      if (it.cat === 'extra' && it.ui != null && ss.length) {
        const lab = silentLetter(ss[0].wordText, U[it.ui].key);
        if (lab) { it.html = addText(it.html, `The ${esc(lab)} in “${esc(ss[0].wordText)}” is silent: it is written but not pronounced.`); it.hint = 'is every letter of this word pronounced?'; continue; }
      }
      const m = mOf(w); if (!m) continue;
      const first = ss[m.start] ? ss[m.start].i : null; if (first == null) continue;
      let inEnding = it.ei != null && it.ei >= first;
      if (!inEnding && it.ei == null && it.ui != null) {
        // an extra sound: is it inside the ending, or right before it?
        let nx = null; for (let k = it.ui + 1; k < U.length && wordOfU[k] === w; k++) { const e2 = issues.__umap && issues.__umap.get(k); if (e2 != null) { nx = e2; break; } }
        inEnding = nx == null || nx >= first;
      }
      if (!inEnding) continue;
      const r = morphRule(m);
      if (it.cat === 'typo') { it.sev = 'error'; it.cat = 'consonant'; it.html = it.html.replace(/^Possible typing slip/, 'Consonant error').replace(/ In IPA \(SIL\) they differ by one keystroke\. If it wasn’t a slip, review the difference between the two sounds\./, ''); }
      it.html = addText(it.html, r.html); it.hint = r.hint;
    }
  }
  function evaluate(U, E, mode, candIssues, ctx) {
    const issues = [];
    let cur = {};
    const add = (sev, cat, html, meta) => issues.push(Object.assign({ sev, cat, html }, cur, meta || {}));
    let lastUi = -1;
    const pairs = align(U, E);
    const map = new Map(); // expected idx -> user idx
    const umap = new Map();
    pairs.forEach(([ui, ei]) => { if (ui != null && ei != null) { map.set(ei, ui); umap.set(ui, ei); } });
    const where = (ei) => { const e = E[ei]; return ctx.multi ? ` in “${esc(e.wordText)}”` : ''; };
    for (const [ui, ei] of pairs) {
      const u = ui != null ? U[ui] : null, e = ei != null ? E[ei] : null;
      cur = { ui, ei, afterUi: ui == null ? lastUi : null };
      if (ui != null) lastUi = ui;
      if (u && e) {
        if (u.key !== e.key && !(e.b === 't' && u.key === 'θ' && subCost(u, e, ui, U) < 0.1)) {
          const uk = u.key, ek = e.key;
          if (uk.replace('ː', '') === ek.replace('ː', '')) {
            if (ek.endsWith('ː')) add('error', 'length', `Length error${where(ei)}: you wrote ${fmtSym(uk)} without a length mark, but the ${esc(nm(ek))} ${fmtSym(ek)} is long.${keyTip(ek)}`);
            else add('error', 'length', `Length error${where(ei)}: ${fmtSym(ek)} (${esc(nm(ek))}) is short; you added a length mark.`);
          } else if (isTypo(uk, ek)) {
            add('typo', 'typo', `Possible typing slip${where(ei)}: you wrote ${fmtSym(uk)} (${esc(nm(uk))}, ${fmtKeys(SYM().KEYS[uk] || uk)}) where ${fmtSym(ek)} (${esc(nm(ek))}, ${fmtKeys(SYM().KEYS[ek] || ek)}) is expected. In IPA (SIL) they differ by one keystroke. If it wasn’t a slip, review the difference between the two sounds.`);
          } else {
            const kind = isVowel(ek) ? 'Vowel error' : 'Consonant error';
            add('error', isVowel(ek) ? 'vowel' : 'consonant', `${kind}${where(ei)}: you wrote ${fmtSym(uk)} (${esc(nm(uk))}) where ${fmtSym(ek)} (${esc(nm(ek))}) is expected.${keyTip(ek)}`);
          }
        }
        if (e.b === 't' && u.key === 'θ' && subCost(u, e, ui, U) < 0.1) { u.mods.add('unasp'); add('note', 'convention', `You typed t= (shown by Keyman as θ) after /s/. It was read as unaspirated ${fmtSym('[t˭]')}. If you meant ${fmtSym('θ')}, check this word again.`); }
        if (u.extraLen) add('error', 'length', `Diphthongs take no length mark: ${fmtSym(e.b)}.`);
        compareMods(u, e, ei);
        if (e.needLink && u.link !== e.needLink) {
          const want = { '‿': `the linking mark ${fmtSym('‿')} between the final consonant and this vowel`, j: `the linking glide ${fmtSym('ʲ')} before this vowel`, w: `the linking glide ${fmtSym('ʷ')} before this vowel` }[e.needLink];
          const key = { '‿': '# =', j: 'j ^', w: 'w ^' }[e.needLink];
          add('error', 'link', `Missing linking${where(ei)}: in connected speech, write ${want}.${u.link ? ' The mark you wrote does not fit here.' : ''} <span class="keys">IPA (SIL): ${fmtKeys(key)}</span>`, { link: e.needLink });
        }
      } else if (e) {
        let pos = ei > 0 ? `after ${fmtSym(E[ei - 1].b)}` : 'at the beginning';
        add('error', 'missing', `Missing sound${where(ei)}: ${fmtSym(e.b)} (${esc(nm(e.b))}) is missing ${pos}.${keyTip(e.b)}`);
      } else if (u) {
        const prevU = U[ui - 1];
        if (u.key === 'ʔ' && mode === 'phonetic') add('note', 'extra', `Glottal stop ${fmtSym('ʔ')}: not required at this level, so it is not penalised.`);
        else if ((prevU && prevU.key === u.key && !u.wb) || (U[ui + 1] && U[ui + 1].key === u.key && !U[ui + 1].wb)) add('typo', 'typo', `Possible typing slip: ${fmtSym(u.key)} is typed twice.`, { dbl: true });
        else add('error', 'extra', `Extra sound: ${fmtSym(u.key)} (${esc(nm(u.key))}) should not be there.`);
      }
    }
    function compareMods(u, e, ei) {
      const um = new Set(u.mods); if (u.dark) um.add('dark');
      if (mode === 'phonemic') {
        const allo = [...um].filter(x => x !== 'syl');
        if (allo.length || u.half) add('warning', 'allophonic', `Phonemic transcription does not show allophonic detail (${esc([...allo.map(x => MOD_LABEL[x] || SYM().MOD_NAMES[x] || x), ...(u.half ? ['half-length mark'] : [])].join(', '))})${where(ei)}. Keep it for phonetic transcription.`);
        if (e.req.has('syl') && !um.has('syl')) add('warning', 'syllabic', `Syllabic consonant${where(ei)}: mark it with the syllabic diacritic, ${fmtSym('/' + e.b + '̩/')} (IPA (SIL): <kbd>$</kbd> after the consonant), or write the schwa.`);
        if (um.has('syl') && !e.req.has('syl')) add('error', 'diacritic', `${fmtSym(e.b)} is not syllabic here${where(ei)}.`, { extra: 'syl' });
        return;
      }
      if (e.aspWeak) add('note', 'diacritic', `Aspiration${where(ei)}: ${fmtSym('/' + e.b + '/')} begins the word but the syllable is unstressed, so its aspiration is weak. ${fmtSym('[' + e.b + 'ʰ]')} and ${fmtSym('[' + e.b + ']')} are both accepted.`);
      const missing = [...e.req.keys()].filter(c => !um.has(c));
      const extra = [...um].filter(c => !e.req.has(c) && !e.opt.has(c));
      // keyboard slip between $ (syllabic) and % (devoiced)
      if (missing.length === 1 && extra.length === 1 && ['syl', 'devo'].includes(missing[0]) && ['syl', 'devo'].includes(extra[0])) {
        add('typo', 'typo', `Possible typing slip${where(ei)}: you typed the ${MOD_LABEL[extra[0]]} (<kbd>${MOD_KEY[extra[0]]}</kbd>) instead of the ${MOD_LABEL[missing[0]]} (<kbd>${MOD_KEY[missing[0]]}</kbd>) on ${fmtSym(e.b)}. They are neighbouring keys.`, { modTypo: true });
        missing.length = 0; extra.length = 0;
      }
      for (const c of missing) {
        const rule = e.req.get(c); const txt = RULE_TEXT[rule] ? RULE_TEXT[rule](e, E) : `the model answer has ${fmtSym('[' + renderSeg(e, 'phonetic') + ']')}.`;
        const mk = (c === 'devo' && (e.b === 'ɡ' || e.b === 'j')) ? '@' : MOD_KEY[c];
        add('error', 'diacritic', `Missing ${MOD_LABEL[c]}${where(ei)}: ${txt} <span class="keys">IPA (SIL): ${fmtKeys(mk)}</span>`, { rule });
      }
      for (const c of extra) {
        if (c === 'asp' && ['p', 't', 'k'].includes(e.b) && !e.req.has('unasp')) add('warning', 'diacritic', `Aspiration${where(ei)}: ${fmtSym('/' + e.b + '/')} does not begin a stressed syllable, so its aspiration is weak and is not marked.`);
        else if (c === 'devo' && VOICED_OBS.has(e.b)) add('warning', 'diacritic', `Devoicing${where(ei)}: ${fmtSym('/' + e.b + '/')} is not in final position. Only final devoicing is marked at this level.`);
        else if (['lab', 'nas', 'adv', 'ret'].includes(c)) add('note', 'diacritic', `${esc(SYM().MOD_NAMES[c])} ${fmtSym(e.b)}${where(ei)}: not required at this level, so it is not penalised.`);
        else if (c === 'other') add('warning', 'diacritic', `Unrecognised diacritic on ${fmtSym(e.b)}${where(ei)}.`);
        else {
          const why = { asp: ['p', 't', 'k'].includes(e.b) ? `after ${fmtSym('/s/')} plosives are unaspirated, so ${fmtSym('[' + e.b + 'ʰ]')} is wrong here` : `only ${fmtSym('/p t k/')} are aspirated`,
            unasp: `${fmtSym('˭')} is only used for /p t k/ after /s/`, devo: `${fmtSym(e.b)} is not devoiced here`,
            dark: `${fmtSym('/l/')} before a vowel is clear: ${fmtSym('[l]')}`, syl: `${fmtSym(e.b)} is not syllabic here`,
            dent: `${fmtSym(e.b)} is only dental before ${fmtSym('/θ/')} or ${fmtSym('/ð/')}`,
            unrel: `${fmtSym(e.b)} is not followed by a plosive or an affricate, and it is not final` }[c] || 'not expected here';
          add('error', 'diacritic', `Unexpected ${MOD_LABEL[c] || c}${where(ei)}: ${why}.`, { extra: c });
        }
      }
      if (LONG_V.includes(e.b)) {
        if (e.half && !u.half && u.key === e.key && !e.clipBy) add('error', 'diacritic', `Missing half-length mark${where(ei)}: the model answer has ${fmtSym('[' + e.b[0] + 'ˑ]')}.`, { rule: 'clip' });
        else if (e.half && !u.half && u.key === e.key) add('error', 'diacritic', `Missing pre-fortis clipping${where(ei)}: the ${esc(nm(e.b))} is followed by the fortis consonant ${fmtSym('/' + e.clipBy + '/')}${e.clipX ? ' at the start of the next word' : ''}, so it is half-long: ${fmtSym('[' + e.b[0] + 'ˑ]')}. <span class="keys">IPA (SIL): <kbd>:</kbd> <kbd>:</kbd></span>`, { rule: 'clip' });
        if (!e.half && u.half && !e.halfOpt) add('error', 'diacritic', `Unexpected clipping${where(ei)}: no fortis consonant follows the ${esc(nm(e.b))}, so it keeps its full length: ${fmtSym('[' + e.b + ']')}.`, { extra: 'clip' });
      }
    }
    // stress
    const multi = ctx.multi;
    const uStress = new Map(); // user nucleus idx -> level
    let pend = 0, pendIdx = -1;
    U.forEach((u, i) => { if (u.mark) { pend = u.mark; pendIdx = i; } if (u.nuc && pend) { uStress.set(i, { lvl: pend, at: pendIdx }); pend = 0; } });
    const wordsWithIssue = new Set();
    const nucE = E.filter(e => e.nuc);
    const lvlOf = (x) => { const u2 = map.get(x.i); return u2 == null ? 0 : ((uStress.get(u2) || {}).lvl || 0); };
    nucE.forEach(e => { if (e.st === 1 && !e.stOpt && lvlOf(e) === 0 && nucE.some(x => x.word === e.word && x !== e && lvlOf(x) === 1)) wordsWithIssue.add(e.word); });
    for (const e of nucE) {
      const ui = map.get(e.i); if (ui == null) continue;
      cur = { ui: null, ei: e.i, stressWord: e.word };
      const us = uStress.get(ui); const ul = us ? us.lvl : 0;
      const wordNucs = E.filter(x => x.word === e.word && x.nuc).length;
      if (e.st === 1 && ul === 0 && !e.stOpt) {
        const otherP = E.filter(x => x.word === e.word && x.nuc && x !== e).some(x => { const u2 = map.get(x.i); return u2 != null && (uStress.get(u2) || {}).lvl === 1; });
        if (otherP) add('error', 'stress', `Stress error${multi ? ` in “${esc(e.wordText)}”` : ''}: the primary stress is on the wrong syllable. It falls on the syllable with ${fmtSym(e.b)}: ${fmtSym(renderStressHint(E, e, mode))}.`, { sk: 'wrong' });
        else add('error', 'stress', `Primary stress missing${multi ? ` in “${esc(e.wordText)}”` : ''}: it falls on the syllable with ${fmtSym(e.b)}. <span class="keys">IPA (SIL): ${fmtKeys('}')}</span>`, { sk: 'missing' });
      } else if (e.st === 1 && ul === 2 && !e.stOpt) add('error', 'stress', `Stress error${where(e.i)}: the syllable with ${fmtSym(e.b)} carries primary stress ${fmtSym('ˈ')}, not secondary ${fmtSym('ˌ')}.`, { sk: 'level' });
      else if (e.st === 2 && ul === 0) add('warning', 'stress', `Secondary stress missing${where(e.i)}: the syllable with ${fmtSym(e.b)} carries secondary stress ${fmtSym('ˌ')}. <span class="keys">IPA (SIL): ${fmtKeys('} }')}</span>`);
      else if (e.st === 2 && ul === 1) add('error', 'stress', `Stress error${where(e.i)}: the syllable with ${fmtSym(e.b)} carries secondary stress ${fmtSym('ˌ')}, not primary ${fmtSym('ˈ')}.`, { sk: 'level' });
      else if (e.st === 0 && ul === 1) {
        if (e.weak) add('warning', 'stress', `Weak forms are unstressed: remove the stress mark on “${esc(e.wordText)}”.`);
        else if (!wordsWithIssue.has(e.word)) add('error', 'stress', `Stress error${where(e.i)}: the syllable with ${fmtSym(e.b)} is unstressed.`, { sk: 'wrong' });
      } else if (e.st === 0 && ul === 2) {
        const postTonic = E.some(x => x.word === e.word && x.nuc && x.st === 1 && x.i < e.i);
        if (!postTonic) add('warning', 'stress', `No secondary stress is expected on the syllable with ${fmtSym(e.b)}${where(e.i)}.`);
      }
      // placement
      if (us && ul) {
        const sylStart = E.findIndex(x => x.word === e.word && x.syl === e.syl);
        const uStart = map.get(sylStart);
        const at = us.at;
        const onsetU = U.slice(at, ui).map(x => x.key).join('');
        const before = []; for (let k = at - 1; k >= 0 && !U[k].nuc && !U[k + 1].wb; k--) before.unshift(U[k].key);
        if (at === ui && before.length && !U[at].wb && E[sylStart] !== e) add('error', 'stress', `Stress mark misplaced${where(e.i)}: it goes before the whole syllable, not just before the vowel: ${fmtSym(renderStressHint(E, e, mode))}.`, { sk: 'misplaced' });
        else if (onsetU && !ONSETS.has(onsetU) && uStart !== at) add('warning', 'stress', `Unusual syllable division${where(e.i)}: ${fmtSym(onsetU)} cannot begin an English syllable. Move the stress mark: ${fmtSym(renderStressHint(E, e, mode))}.`);
      }
    }
    // positions (counted in phonemes, like tiles) and hints
    const wordOfU = U.map((u, i) => umap.has(i) ? E[umap.get(i)].word : null);
    for (let i = 0; i < U.length; i++) if (wordOfU[i] == null) wordOfU[i] = i > 0 ? wordOfU[i - 1] : null;
    for (let i = U.length - 1; i >= 0; i--) if (wordOfU[i] == null) wordOfU[i] = i < U.length - 1 ? wordOfU[i + 1] : 0;
    const symNo = (ui) => { let k = 0; for (let i = 0; i <= ui; i++) if (wordOfU[i] === wordOfU[ui]) k++; return k; };
    const wordLabel = (w) => { const x = E.find(e => e.word === w); return multi ? `Word ${w + 1} (“${esc(x ? x.wordText : '')}”)` : ''; };
    const join = (a, b) => a && b ? `${a}, ${b}` : (a || b);
    for (const it of issues) {
      if (it.ui != null) { it.pos = join(wordLabel(wordOfU[it.ui]), `symbol ${symNo(it.ui)}`); it.ord = [wordOfU[it.ui], symNo(it.ui)]; }
      else if (it.stressWord != null) { it.pos = wordLabel(it.stressWord) || 'Stress'; it.ord = [it.stressWord, 0]; }
      else if (it.ei != null) {
        const w = E[it.ei].word; const prev = it.afterUi != null && it.afterUi >= 0 && wordOfU[it.afterUi] === w ? it.afterUi : null;
        it.pos = join(wordLabel(w), prev != null ? `after symbol ${symNo(prev)}` : 'at the start'); it.ord = [w, prev != null ? symNo(prev) + 0.5 : 0.5];
      }
      if (it.pos) it.pos = it.pos.charAt(0).toUpperCase() + it.pos.slice(1);
      it.hint = hintFor(it, U, E);
    }
    issues.__umap = umap; explain(issues, U, E, wordOfU); delete issues.__umap;
    const candAll = candIssues.map(x => ({ sev: x.sev, cat: x.cat || 'connected', html: x.html, pos: x.wi != null ? (wordLabel(x.wi) || null) : null, ord: [x.wi != null ? x.wi : 0, 0] }));
    candAll.forEach(x => { x.hint = hintFor(x, U, E); });
    // scoring
    const all = [...issues, ...candAll];

    const errors = all.filter(x => x.sev === 'error').length, typos = all.filter(x => x.sev === 'typo').length;
    const units = E.length + (mode === 'phonetic' ? E.reduce((a, e) => a + e.req.size + (e.half ? 1 : 0) + (e.needLink ? 1 : 0), 0) : 0) + nucE.filter(e => e.st === 1 && !e.stOpt).length;
    const penalty = errors + 0.5 * typos;
    const rank = issues.filter(x => x.sev === 'error').length + 0.5 * typos + candIssues.reduce((a, x) => a + (x.sev === 'error' ? (x.w || 1) : 0), 0);
    let score = Math.max(0, Math.round(100 * (1 - penalty / Math.max(1, units))));
    if (penalty > 0 && score === 100) score = 99;
    const warnings = all.filter(x => x.sev === 'warning').length;
    return { issues: all, errors, typos, warnings, penalty, score, rank };
  }
  const CF = {};
  [['p', 0, 'bilabial', 'plosive'], ['b', 1, 'bilabial', 'plosive'], ['t', 0, 'alveolar', 'plosive'], ['d', 1, 'alveolar', 'plosive'], ['k', 0, 'velar', 'plosive'], ['ɡ', 1, 'velar', 'plosive'],
   ['f', 0, 'labiodental', 'fricative'], ['v', 1, 'labiodental', 'fricative'], ['θ', 0, 'dental', 'fricative'], ['ð', 1, 'dental', 'fricative'], ['s', 0, 'alveolar', 'fricative'], ['z', 1, 'alveolar', 'fricative'],
   ['ʃ', 0, 'palato-alveolar', 'fricative'], ['ʒ', 1, 'palato-alveolar', 'fricative'], ['h', 0, 'glottal', 'fricative'], ['tʃ', 0, 'palato-alveolar', 'affricate'], ['dʒ', 1, 'palato-alveolar', 'affricate'],
   ['m', 1, 'bilabial', 'nasal'], ['n', 1, 'alveolar', 'nasal'], ['ŋ', 1, 'velar', 'nasal'], ['l', 1, 'alveolar', 'lateral approximant'], ['r', 1, 'post-alveolar', 'approximant'], ['j', 1, 'palatal', 'approximant'],
   ['w', 1, 'labial-velar', 'approximant'], ['ʔ', 0, 'glottal', 'plosive']].forEach(([c, v, pl, mn]) => { CF[c] = { v, pl, mn }; });
  const WEAKV = new Set(['ə', 'i', 'u']);
  const RULE_HINT = {
    asp: 'what happens to /p t k/ at the start of a stressed syllable?',
    aspInit: 'what happens to /p t k/ at the start of a word?',
    unasp: 'what happens to /p t k/ after /s/?',
    approx: 'what happens to /l r j w/ after an aspirated plosive?',
    devo: 'what happens to a voiced obstruent before a pause?',
    dark: 'is this /l/ clear or dark here?',
    syl: 'is this consonant syllabic?',
    dent: 'look at the next sound: does it change the place of articulation?',
    unrel: 'look at the next sound: is this plosive released audibly?',
    unrelFinal: 'is a plosive released audibly before a pause?',
    clip: 'look at the consonant after this long vowel: does it change its length?',
  };
  function soundHint(uk, ek, e) {
    if (!uk || !ek) return null;
    if (CF[uk] && CF[ek]) {
      const a = CF[uk], b = CF[ek];
      const wrong = [], right = [];
      (a.v !== b.v ? wrong : right).push('voicing'); (a.pl !== b.pl ? wrong : right).push('the place of articulation'); (a.mn !== b.mn ? wrong : right).push('the manner of articulation');
      if (wrong.length === 3) return 'check this consonant: voicing, place and manner.';
      const lst = (x) => x.length > 1 ? x.slice(0, -1).join(', ') + ' and ' + x[x.length - 1] : x[0];
      return `check ${lst(wrong)}${right.length ? ` (${lst(right)} ${right.length > 1 ? 'are' : 'is'} right)` : ''}.`;
    }
    if (isVowel(uk) && isVowel(ek)) {
      if (WEAKV.has(ek) && !WEAKV.has(uk) && e && !e.ruleStressed) return 'this syllable is unstressed: check the vowel.';
      if (DIPH.includes(ek) && !DIPH.includes(uk)) return 'check the vowel: is it a diphthong?';
      if (!DIPH.includes(ek) && DIPH.includes(uk)) return 'check the vowel: should it be a diphthong?';
      if (LONG_V.includes(ek) !== LONG_V.includes(uk)) return 'check vowel quality and length.';
      return 'check the vowel quality.';
    }
    return isVowel(ek) ? 'a vowel is expected here.' : 'a consonant is expected here.';
  }
  function hintFor(it, U, E) {
    if (it.sev !== 'error' && it.sev !== 'typo') return null;
    const u = it.ui != null ? U[it.ui] : null, e = it.ei != null ? E[it.ei] : null;
    switch (it.cat) {
      case 'typo':
        if (it.dbl) return 'this symbol seems to be typed twice.';
        if (it.modTypo) return 'check the diacritic you typed: a neighbouring key?';
        { const f = u && e ? soundHint(u.key, e.key) : null;
          return 'check your typing (you are one keystroke away from the expected symbol)' + (f ? ', or ' + f : '.'); }
      case 'length':
        return u && u.extraLen ? 'diphthongs take no length mark.' : 'check vowel length.';
      case 'consonant': return soundHint(u && u.key, e && e.key) || 'check this consonant.';
      case 'vowel': return soundHint(u && u.key, e && e.key, e) || 'check this vowel.';
      case 'missing': return 'a sound is missing here.';
      case 'missing': return 'a sound is missing here.';
      case 'extra': return 'this sound should not be there.';
      case 'diacritic':
        if (it.rule && RULE_HINT[it.rule]) return RULE_HINT[it.rule];
        if (it.rule === null || it.rule === 'key') return 'a diacritic is missing on this symbol.';
        if (it.extra === 'clip') return 'check the length mark of this vowel.';
        if (it.extra) return 'one of the diacritics does not apply here.';
        return 'check the diacritics.';
      case 'stress':
        return { wrong: 'check which syllable carries the primary stress.', missing: 'the primary stress mark is missing.', level: 'check the stress level: primary or secondary?', misplaced: 'check where the stress mark goes: at the start of the syllable.' }[it.sk] || 'check the stress.';
      case 'weak': return 'strong form or weak form here?';
      case 'link': return it.link === '‿' ? 'how does this word link with the previous one?' : 'how do these two vowels link?';
      case 'linking': return 'how does this word link with the next one?';
      default: return 'check this part.';
    }
  }
  function renderStressHint(E, e, mode) {
    const W = E.filter(x => x.word === e.word);
    const t = renderCand(W, mode); return t;
  }

  // ---------- public check ----------
  function evalPlan(P, plan, U0, opts, multi) {
    const { cand, jCount, sCount } = realize(P, plan, opts);
    const E = flatten(cand, opts);
    const U = U0.map(s => Object.assign({}, s, { mods: new Set(s.mods) }));
    const r = evaluate(U, E, opts.mode, cand.issues, { multi });
    r.E = E; r.cand = cand; r.jCount = jCount; r.sCount = sCount;
    r.keyv = r.rank * 10 + r.warnings * 0.1;
    return r;
  }
  function check(text, user, opts) {
    opts = Object.assign({ mode: 'phonemic', connected: false }, opts || {});
    const P = buildCandidates(text, opts);
    if (P.error) return { status: 'empty' };
    if (P.missing) return { status: 'unknown', word: P.missing.join(', '), words: P.missing };
    const parsed = parseUser(user, opts.mode);
    if (!parsed.segs.length) return { status: 'noinput' };
    const n = P.words.length, multi = n > 1;
    let plan = { w: new Array(n).fill(0), j: new Array(n).fill(0), s: new Array(n).fill(0) };
    let best = evalPlan(P, plan, parsed.segs, opts, multi);
    let bestClean = best.cand.issues.some(x => x.sev === 'error') ? null : best;
    const zero = new Set(); if (best.penalty === 0) zero.add(renderCand(best.E, opts.mode));
    // coordinate descent over the choice points (word forms, junctions, syllabic consonants)
    for (let pass = 0; pass < 2; pass++) {
      let improved = false;
      const points = [];
      for (let i = 0; i < n; i++) points.push(['w', i, P.choices[i].length]);
      for (let i = 0; i < n - 1; i++) points.push(['j', i, 0]);
      for (let i = 0; i < n; i++) points.push(['s', i, 0]);
      for (const [kind, i, cnt0] of points) {
        const cnt = kind === 'w' ? cnt0 : kind === 'j' ? (best.jCount[i] || 1) : (best.sCount[i] || 1);
        for (let k = 0; k < cnt; k++) {
          if (plan[kind][i] === k) continue;
          const trial = { w: plan.w.slice(), j: plan.j.slice(), s: plan.s.slice() }; trial[kind][i] = k;
          const r = evalPlan(P, trial, parsed.segs, opts, multi);
          if (r.penalty === 0) zero.add(renderCand(r.E, opts.mode));
          if (!r.cand.issues.some(x => x.sev === 'error') && (!bestClean || r.keyv < bestClean.keyv)) bestClean = r;
          if (r.keyv < best.keyv - 1e-9) { best = r; plan = trial; improved = true; }
        }
      }
      if (!improved) break;
    }
    if (!bestClean) bestClean = evalPlan(P, { w: plan.w.map((x, i) => P.choices[i].findIndex(c => !c.issue || c.issue.sev !== 'error')), j: plan.j, s: plan.s }, parsed.segs, opts, multi);
    const shown = best.cand.issues.some(x => x.sev === 'error') ? bestClean : best;
    const model = renderCand(shown.E, opts.mode);
    const alts = [...zero].filter(x => x !== model).slice(0, 3);
    const issues = [...parsed.notes, ...best.issues];
    const seen = new Set(); const uniq = issues.filter(x => { const k = x.sev + x.html; if (seen.has(k)) return false; seen.add(k); return true; });
    const order = { error: 0, typo: 1, warning: 2, note: 3 };
    uniq.sort((a, b) => order[a.sev] - order[b.sev]);
    return {
      status: 'ok', mode: opts.mode, words: P.words, model, alts,
      issues: uniq, errors: best.errors, typos: best.typos, warnings: uniq.filter(x => x.sev === 'warning').length,
      score: best.score, correct: best.errors === 0 && best.typos === 0,
      userEspeak: toEspeak(parsed.segs), modelEspeak: toEspeakE(shown.E),
    };
  }
  // Build expected segments from a written key (teacher's answer)
  function keyToE(key, words) {
    const P = parseUser(key, 'phonetic').segs;
    const E = []; let w = -1, syl = 0, hasNuc = false;
    P.forEach((p, i) => {
      if (p.wb || i === 0) { w++; syl = 0; hasNuc = false; }
      if (p.mark && i > 0 && !p.wb) { syl++; hasNuc = false; }
      if (p.nuc && hasNuc && !p.mark) { syl++; }
      const prev = E[E.length - 1];
      const sylFirst = !prev || prev.word !== w || prev.syl !== syl;
      const req = new Map(); [...p.mods].forEach(m => { if (['asp', 'unasp', 'devo', 'syl', 'dent', 'unrel'].includes(m)) req.set(m, 'key'); });
      if (p.dark) req.set('dark', 'key');
      E.push({ b: LONG_V.includes(p.key) ? p.key : p.key, key: p.key, word: w, syl, sylFirst, wordText: words[w] || '', nuc: p.nuc, st: 0, mark: p.mark,
        stOpt: false, weak: false, ruleStressed: !!p.mark, req, opt: new Set(['lab', 'nas', 'adv', 'ret']), half: !!p.half, sylMark: p.mods.has('syl'), i: E.length });
      if (p.nuc) hasNuc = true;
    });
    // stress: a mark belongs to the next nucleus
    let pend = 0; E.forEach(e => { if (e.mark) pend = e.mark; if (e.nuc) { e.st = pend; pend = 0; } });
    const nucPerWord = {}; E.forEach(e => { if (e.nuc) nucPerWord[e.word] = (nucPerWord[e.word] || 0) + 1; });
    E.forEach(e => {
      if (e.nuc && nucPerWord[e.word] === 1) {
        e.stOpt = true;
        // an unmarked one-syllable content word in a teacher key: a stress mark there is also fine
        if (e.st === 0 && !FUNC_WORDS.has(String(e.wordText).toLowerCase().replace(/[^a-z']/g, ''))) { e.st = 1; e.contentMono = true; }
      }
    });
    return E;
  }
  function checkKey(text, user, keys, opts) {
    opts = Object.assign({ mode: 'phonemic' }, opts || {});
    const parsed = parseUser(user, opts.mode);
    if (!parsed.segs.length) return { status: 'noinput' };
    const words = tokenizeText(text || '');
    let best = null;
    for (const k of keys) {
      const E = keyToE(k, words);
      const U = parsed.segs.map(s => Object.assign({}, s, { mods: new Set(s.mods) }));
      const r = evaluate(U, E, opts.mode, [], { multi: E.length && E[E.length - 1].word > 0 });
      r.key = k; r.E = E;
      if (!best || r.rank < best.rank || (r.rank === best.rank && r.warnings < best.warnings)) best = r;
    }
    const order = { error: 0, typo: 1, warning: 2, note: 3 };
    const issues = [...parsed.notes, ...best.issues].sort((a, b) => order[a.sev] - order[b.sev]);
    const norm = (k) => { k = k.trim(); return /^[\/\[]/.test(k) ? k : (opts.mode === 'phonetic' ? `[${k}]` : `/${k}/`); };
    return { status: 'ok', mode: opts.mode, words, model: norm(best.key), alts: keys.filter(k => k !== best.key).map(norm),
      issues, errors: best.errors, typos: best.typos, warnings: issues.filter(x => x.sev === 'warning').length, score: best.score,
      correct: best.errors === 0 && best.typos === 0, userEspeak: toEspeak(parsed.segs), modelEspeak: toEspeak(parseUser(best.key, 'phonetic').segs) };
  }
  // Level 1: write the symbol for a name
  function checkSymbol(user, key) {
    const clean = (x) => parseUser(x, 'phonemic').segs.map(s => s.key).join(' ');
    const u = clean(user), k = clean(key);
    if (!u) return { status: 'noinput' };
    const ok = u === k;
    const nmU = u.split(' ').map(x => symName(x) || x).join(', ');
    const issues = ok ? [] : [{ sev: 'error', cat: 'symbol', html: `You wrote ${fmtSym(u.replace(/ /g, ''))} (${esc(nmU)}); the answer is ${fmtSym(key)} (${esc(symName(key) || key)}).${keyTip(key)}`,
      hint: `you wrote ${nmU}. Look again.`, pos: 'Symbol' }];
    return { status: 'ok', mode: 'symbol', words: [key], model: key, alts: [], issues, errors: ok ? 0 : 1, typos: 0, warnings: 0, score: ok ? 100 : 0, correct: ok,
      userEspeak: toEspeak(parseUser(user, 'phonemic').segs), modelEspeak: toEspeak(parseUser(key, 'phonemic').segs) };
  }
  function answer(text, opts) {
    opts = Object.assign({ mode: 'phonemic', connected: false }, opts || {});
    const P = buildCandidates(text, opts);
    if (P.error) return { status: 'empty' };
    if (P.missing) return { status: 'unknown', word: P.missing.join(', '), words: P.missing };
    const n = P.words.length;
    const { cand } = realize(P, { w: new Array(n).fill(0), j: new Array(n).fill(0), s: new Array(n).fill(0) }, opts);
    const E = flatten(cand, opts);
    return { status: 'ok', model: renderCand(E, opts.mode), modelPlain: renderCand(E, opts.mode, true), modelEspeak: toEspeakE(E) };
  }

  // ---------- eSpeak NG phoneme mnemonics ----------
  const ES = { 'ɪ': 'I', 'e': 'e', 'æ': 'a', 'ɒ': '0', 'ʌ': 'V', 'ʊ': 'U', 'ə': '@', 'i': 'i', 'u': 'u', 'iː': 'i:', 'ɑː': 'A:', 'ɔː': 'O:', 'uː': 'u:', 'ɜː': '3:',
    'eɪ': 'eI', 'aɪ': 'aI', 'ɔɪ': 'OI', 'əʊ': 'oU', 'aʊ': 'aU', 'ɪə': 'i@', 'eə': 'e@', 'ʊə': 'U@',
    'p': 'p', 'b': 'b', 't': 't', 'd': 'd', 'k': 'k', 'ɡ': 'g', 'f': 'f', 'v': 'v', 'θ': 'T', 'ð': 'D', 's': 's', 'z': 'z', 'ʃ': 'S', 'ʒ': 'Z', 'h': 'h',
    'tʃ': 'tS', 'dʒ': 'dZ', 'm': 'm', 'n': 'n', 'ŋ': 'N', 'l': 'l', 'r': 'r', 'j': 'j', 'w': 'w', 'ʔ': '?',
    'ɑ': 'A', 'ɔ': 'O', 'ɜ': '3', 'o': 'o', 'ɛ': 'E', 'y': 'y', 'x': 'x' };
  function toEspeak(segs) {
    let out = '';
    segs.forEach((s, i) => {
      if (s.wb && i > 0) out += ' ';
      if (s.mark === 1) out += "'"; else if (s.mark === 2) out += ',';
      let k = s.key;
      if (s.mods && s.mods.has('syl')) { out += s.b === 'l' ? '@L' : (s.b === 'n' ? 'n-' : s.b === 'm' ? 'm-' : (ES[s.b] || '')); return; }
      out += ES[k] || ES[s.b] || '';
    });
    return out.trim();
  }
  function toEspeakE(E) {
    let out = '';
    E.forEach((e, i) => {
      if (i > 0 && e.word !== E[i - 1].word) out += ' ';
      if (e.sylFirst) { const nuc = E.find(x => x.word === e.word && x.syl === e.syl && x.nuc); if (nuc && nuc.st === 1) out += "'"; else if (nuc && nuc.st === 2) out += ','; }
      if (e.sylMark || e.req.has('syl')) { out += e.b === 'l' ? '@L' : e.b === 'n' ? 'n-' : (ES[e.b] || ''); return; }
      out += ES[e.b] || '';
    });
    return out.trim();
  }

  g.PhonEngine = { _toEspeak: toEspeak, addWord, check, checkKey, checkSymbol, answer, parseUser, readable, fmtSym, tokenizeText, lookup, FW, _internals: { buildCandidates, flatten, isTypo, renderCand, realize } };
})(typeof window !== 'undefined' ? window : globalThis);
