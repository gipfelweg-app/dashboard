/* Macht aus der Handy-Seite eine eigene App. Spricht mit der Google-Brücke statt mit Claude und tut dabei so,
   als wäre sie die Verbindung zu Google Drive und Google Kalender. So bleibt handy.js für beide Wege gleich.
   Hier stehen weder Daten noch Adresse noch Schlüssel. Beides kommt einmal über den QR-Code vom Laptop. */
{
  const lies = () => { try { return JSON.parse(localStorage.getItem('zugang')); } catch { return null; } };
  const neu = new URLSearchParams(location.hash.slice(1)), a = neu.get('a'), k = neu.get('k');
  if (/^[\w-]{20,200}$/.test(a || '') && /^[\w-]{40,100}$/.test(k || '')) {
    localStorage.setItem('zugang', JSON.stringify({ a, k }));
    navigator.storage?.persist?.().catch(() => { });
  }
  if (location.hash) history.replaceState(null, '', location.pathname + location.search); // der Schlüssel soll nirgends stehen bleiben

  const fehler = code => Object.assign(new Error(code), { code });
  async function frage(was, mehr, geduld = 30000) {
    const z = lies(); if (!z) throw fehler('app_schluessel');
    if (navigator.onLine === false) throw fehler('app_offline');
    let r;
    try { // schlichter Text und keine Cookies, damit Google die Antwort durchlässt, egal welches Konto im Browser angemeldet ist
      const f = await fetch(`https://script.google.com/macros/s/${z.a}/exec`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ schluessel: z.k, was, ...mehr }), signal: AbortSignal.timeout(geduld) });
      r = await f.json();
    } catch { throw fehler(navigator.onLine === false ? 'app_offline' : 'app_stumm'); }
    if (r.fehler) throw fehler({ schluessel: 'app_schluessel', leer: 'app_leer' }[r.fehler] || 'app_stumm');
    return r;
  }
  const plusTag = d => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
  const WERKZEUG = {
    search_files: async () => ({ files: [{ id: 'stand', parentId: 'app', modifiedTime: '1' }] }),
    download_file_content: async () => ({ content: (await frage('stand')).daten }),
    list_calendars: async () => ({ calendars: [{ id: 'alle' }] }),
    list_events: async () => ({ events: (await frage('termine')).termine.map((t, i) => ({ id: 't' + i, summary: t.titel, start: t.zeit ? { dateTime: `${t.datum}T${t.zeit}:00` } : { date: t.datum }, end: t.zeit ? {} : { date: plusTag(t.datum) } })) }),
    create_event: async e => frage('termin', { titel: e.summary, datum: e.startTime.slice(0, 10), zeit: e.startTime.slice(11, 16), ende: e.endTime.slice(11, 16) }),
    create_file: async e => frage('senden', { aktionen: JSON.parse(e.textContent).aktionen }),
  };
  const mcp = { callTool: async (server, name, eingabe) => { if (!WERKZEUG[name]) throw fehler('app_stumm'); return { payload: await WERKZEUG[name](eingabe) }; } };

  // Diktieren mit der Spracherkennung vom Browser
  const Erkennung = window.SpeechRecognition || window.webkitSpeechRecognition;
  function diktat() {
    const hoerer = { teil: [], fertig: [], stand: [] }, sag = (w, e) => hoerer[w].forEach(f => f(e)); let r = null;
    return {
      active: () => !!r, stop: () => r?.stop(),
      onPartial: f => hoerer.teil.push(f), onFinal: f => hoerer.fertig.push(f), onState: f => hoerer.stand.push(f),
      start: () => new Promise((gut, schlecht) => {
        r = new Erkennung(); r.lang = 'de-DE'; r.interimResults = true; r.continuous = false;
        r.onstart = () => { sag('stand', { state: 'listening' }); gut(); };
        r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) sag(e.results[i].isFinal ? 'fertig' : 'teil', { text: e.results[i][0].transcript }); };
        r.onerror = e => schlecht(fehler(e.error === 'not-allowed' ? 'not_granted' : e.error)); r.onend = () => { r = null; sag('stand', { state: 'idle' }); gut(); };
        r.start();
      }),
    };
  }

  window.APP = { neu: !!(a && k), installiert: matchMedia('(display-mode: standalone)').matches, frage: null, verbunden: () => !!lies() };
  window.claude = { use: async n => n === 'mcp' ? (lies() ? mcp : null) : n === 'dictation' && Erkennung ? diktat() : null };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); APP.frage = e; dispatchEvent(new Event('app-bereit')); });
  addEventListener('appinstalled', () => { APP.frage = null; APP.installiert = true; dispatchEvent(new Event('app-bereit')); });
  navigator.serviceWorker?.register('sw.js').catch(() => { });
}
