/* Handy-Dashboard. Liest den Stand vom Laptop aus Google Drive, den Kalender live aus Google Kalender
   und schickt Haken und neue Einträge als kleine Datei zurück. Auf dieser Seite selbst stehen keine Daten. */
{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], DRIVE = 'Google Drive', KAL = 'Google Calendar';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const merk = { lies: (k, s) => { try { return JSON.parse(localStorage.getItem(k)) ?? s; } catch { return s; } }, setz: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
  const WT = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], MO = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, von = s => { const [j, m, t] = s.slice(0, 10).split('-').map(Number); return new Date(j, m - 1, t); };
  const heute = () => iso(new Date()), bis = s => Math.round((von(s) - von(heute())) / 864e5), kurz = s => { const d = von(s); return `${d.getDate()}.${d.getMonth() + 1}.`; }, zahl = n => Number(n).toLocaleString('de-DE'), viele = (n, a, b) => `${zahl(n)}\u00a0${n === 1 ? a : b}`, satz = s => s ? s[0].toUpperCase() + s.slice(1) : '';
  const wann = s => { const n = bis(s); return n === 0 ? 'heute' : n === 1 ? 'morgen' : n < 0 ? 'überfällig' : n < 7 ? `am ${WT[von(s).getDay()]}` : `in ${n} Tagen`; };
  const zeitpunkt = (d, z) => `${bis(d) === 0 ? 'heute' : bis(d) === 1 ? 'morgen' : `am ${WT[von(d).getDay()]}, ${kurz(d)}`}${z && z !== '00:00' ? ` um ${z} Uhr` : ''}`;
  const B = { heute: '<circle cx="12" cy="12" r="4.200"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700"/>', kalender: '<path d="M4 6h16v14H4zM4 10.500h16M8 3.500V8M16 3.500V8"/>', liste: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.500M4 12h.500M4 18h.500"/>', lernen: '<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>', mehr: '<path d="M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z"/>', beruf: '<path d="M3 8h18v11H3zM8 8V5h8v3M3 13h18"/>', vortrag: '<path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21"/>', video: '<path d="M3 6h18v12H3zM10 9.500v5l4.500-2.500z"/>', post: '<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>', technik: '<path d="M5 5h14v10H5zM2 19h20"/>', sport: '<path d="M7 6v12M4 9v6M17 6v12M20 9v6M7 12h10"/>', privat: '<path d="M12 20S4 15 4 9.500A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.500C20 15 12 20 12 20z"/>', eigen: '<path d="M5 4h14v16H5zM9 9h6M9 13h6"/>', haken: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', uhr: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>' };
  const bild = b => `<svg viewBox="0 0 24 24" aria-hidden="true">${B[b] || B.privat}</svg>`;
  const WETTER = c => c === 0 ? 'klar' : c <= 2 ? 'leicht bewölkt' : c === 3 ? 'bewölkt' : c <= 48 ? 'Nebel' : c <= 57 ? 'Nieselregen' : c <= 67 ? 'Regen' : c <= 77 ? 'Schneefall' : c <= 82 ? 'Regenschauer' : c <= 86 ? 'Schneeschauer' : 'Gewitter';

  let mcp = null, roh = merk.lies('stand', null), offen = merk.lies('offen', []), termine = merk.lies('termine', []), ordner = merk.lies('ordner', null), D = null, ort = 'heute', gruppe = null, fachNr = null, sendeUhr, problem = '', laedt = false;

  // ---------- Was der Laptop gleich tun wird, zeigt das Handy sofort ----------
  // Geschafftes wandert in die Liste darunter, die nächste Karte rückt nach. Genauso wählt auch der Laptop aus.
  function geschafft(d, id, titel, bereich, zurueck) {
    const i = d.plan.punkte.findIndex(p => p.schluessel === id), alt = d.plan.punkte[i]; if (!d.plan.geschafft.some(g => g.schluessel === id)) d.plan.geschafft.unshift({ schluessel: id, titel: alt?.titel || titel || 'Erledigter Punkt', bereich: bereich || 'eigen', runde: null, zurueck, alt }); if (i < 0) return;
    const im = new Set(d.plan.punkte.map(p => p.schluessel)), frei = f => d.aufgaben.find(a => !im.has(a.id) && !a.neu && !a.runde && !a.antworten && !a.info && f(a)); let neu = null;
    if (alt.platz !== 'training') { const a = frei(alt.platz === 'klein' ? a => a.klein && !a.spaeter : a => !!a.fuer && !a.spaeter) || frei(a => !a.spaeter); if (a) neu = { schluessel: a.id, titel: a.titel, text: a.text, fuer: a.fuer }; }
    d.plan.punkte.splice(i, 1, ...(neu ? [{ ...neu, platz: alt.platz }] : []));
  }
  function geholt(d, id) {
    const g = d.plan.geschafft.find(x => x.schluessel === id); if (!g) return; d.plan.geschafft = d.plan.geschafft.filter(x => x !== g);
    if (g.zurueck.art === 'erledigt' && !d.aufgaben.some(a => a.id === id)) d.aufgaben.unshift({ id, titel: g.titel, bereich: g.bereich, stufe: 2 });
    if (g.alt) { const i = d.plan.punkte.findIndex(p => p.platz === g.alt.platz); d.plan.punkte.splice(i < 0 ? d.plan.punkte.length : i, i < 0 ? 0 : 1, g.alt); }
  }
  function wirkung(d, a) {
    const weg = id => { const x = d.aufgaben.find(p => p.id === id); d.aufgaben = d.aufgaben.filter(p => p.id !== id); return x; }, plan = (id, f, titel, bereich, zurueck) => f ? geschafft(d, id, titel, bereich, zurueck) : geholt(d, id);
    if (a.art === 'erledigt' || a.art === 'antwort-frage' || a.art === 'streichen') { const x = a.an !== false ? weg(a.id) : null; plan(a.id, a.an !== false, x?.titel, x?.bereich, { art: 'erledigt', id: a.id, an: false }); }
    else if (a.art === 'gelernt') { if (a.an) d.gelernt[a.key] = heute(); else delete d.gelernt[a.key]; }
    else if (a.art === 'morgen') d.morgen = { datum: a.datum, id: a.id || '', titel: a.text || a.titel };
    else if (a.art === 'mensch') d.menschen.filter(m => m.id === a.id).forEach(m => { m.faellig = a.an === false; m.geburtstagIn = a.an === false ? m.geburtstagIn : null; });
    else if (a.art === 'planen') { const x = d.aufgaben.find(p => p.id === a.id); if (x) { x.entscheiden = false; x.wert = 9; } }
    else if (a.art === 'gewohnheit-neu') { if (!d.gewohnheiten.some(g => g.id === a.id)) d.gewohnheiten.push({ id: a.id, name: a.name, wann: a.wann || '', ruhig: false, ziel: a.ziel, seit: heute(), tage: [], autoTage: [] }); }
    else if (a.art === 'gewohnheit') { const g = d.gewohnheiten.find(g => g.id === a.id); if (g) g.tage = [...g.tage.filter(t => t !== a.datum || g.autoTage.includes(t)), ...(a.an && !g.autoTage.includes(a.datum) ? [a.datum] : [])]; }
    else if (a.art === 'aufgabe') d.aufgaben.unshift({ id: a.aid, titel: a.text, datum: a.datum || undefined, stufe: 2, bereich: 'eigen', klein: true, neu: true });
    else if (a.art === 'termin') d.kalender.find(t => t.datum === a.datum)?.eintraege.push({ titel: a.text, art: 'eigen', zeit: a.zeit || '' });
    else if (a.art === 'wiedervorlage') { const x = a.am ? weg(a.id) : d.ruhend.find(p => p.id === a.id); if (x) { d.ruhend = d.ruhend.filter(p => p.id !== a.id); if (a.am) d.ruhend.push({ ...x, wiederAm: a.am }); else d.aufgaben.unshift({ ...x, wiederAm: undefined }); } d.plan.punkte = d.plan.punkte.filter(p => p.schluessel !== a.id || !a.am); }
    else if (a.art === 'sport' || a.art === 'training-tag') { const t = a.datum || heute(); d.sport = d.sport.includes(t) ? d.sport.filter(x => x !== t) : [...d.sport, t]; if (t === heute()) plan('training', d.sport.includes(t), 'Training', 'sport', { art: a.art }); }
    else if (a.art === 'karte') { d.fragen.heute++; d.fragen.richtig += !!a.gewusst; d.karten = d.karten.filter(k => k.id !== a.id); }
  }
  function rechne() {
    if (!roh) return D = null;
    D = structuredClone(roh); D.plan.geschafft ||= []; D.plan.punkte = D.plan.punkte.filter(p => p.platz !== 'lernen'); D.gewohnheiten ||= []; D.menschen ||= []; D.vorschlaege ||= []; D.morgen ||= {}; D.plan.ziel ??= 3; const da = new Set(roh.erhalten || []); offen = offen.filter(a => !da.has(a.aid)); merk.setz('offen', offen);
    if (D.heute !== heute()) { D.plan.punkte = D.plan.punkte.filter(p => !p.fertig && p.platz !== 'training'); D.plan.geschafft = []; D.fragen = { ...D.fragen, heute: 0, richtig: 0 }; D.kalender = D.kalender.filter(t => t.datum >= heute()); }
    for (const a of offen) try { wirkung(D, a); } catch (e) { console.error(e); }
  }

  // ---------- Google Drive und Kalender ----------
  const RAT = { needs_reauth: s => `${s} muss neu verbunden werden: in Claude unter Einstellungen, Konnektoren.`, server_not_connected: s => `${s} ist nicht verbunden. Schau in Claude unter Einstellungen, Konnektoren.`, selection_required: s => `${s} ist doppelt verbunden. Wähl in Claude einen aus.`, not_in_manifest: s => `Diese Seite darf ${s} noch nicht benutzen.`, approval_required: s => `${s} wartet auf deine Erlaubnis.`, consent_required: s => `${s} wartet auf deine Erlaubnis.`, blocked_by_policy: s => `${s} ist hier nicht verfügbar.`,
    app_schluessel: () => 'Die App ist nicht mehr mit deinem Laptop verbunden. Scanne dort im Dashboard unter „Mehr“, „Handy-App“ den QR-Code.', app_offline: () => 'Kein Internet. Du siehst den letzten Stand.', app_leer: () => 'Der Laptop hat noch keinen Stand bereitgelegt. Öffne dort einmal das Dashboard.', app_stumm: () => 'Google antwortet gerade nicht. Später noch einmal.' };
  const rat = (e, s) => (RAT[e?.code] || (() => `${s} antwortet gerade nicht. Später noch einmal.`))(s);
  const entpacke = s => { // Base64, auch wenn unterwegs Leerzeichen oder Schrägstriche dazugekommen sind
    let t = String(s || ''); for (let i = 0; i < 3; i++) { if (t.trimStart().startsWith('{')) return JSON.parse(t); const b = t.replace(/[^A-Za-z0-9+/]/g, ''); t = new TextDecoder().decode(Uint8Array.from(atob(b.slice(0, b.length - (b.length % 4 === 1 ? 1 : 0))), c => c.charCodeAt(0))); } return JSON.parse(t);
  };
  const stuecke = r => [...(r.content || []).map(c => c.resource?.blob || c.resource?.text), r.payload?.content, r.payload?.fileContent, typeof r.payload === 'string' ? r.payload : ''].filter(x => typeof x === 'string' && x.length > 60);
  async function ruf(server, tool, input, opt) { try { return await mcp.callTool(server, tool, input, opt); } catch (e) { if (!e?.retryable || tool.startsWith('create')) throw e; await new Promise(r => setTimeout(r, Math.min(e.retryAfterMs || 1500, 8000) + Math.random() * 600)); return mcp.callTool(server, tool, input, opt); } }
  async function holeStand() {
    const l = (await ruf(DRIVE, 'search_files', { query: "title = 'fuer-handy.txt' and owner = 'me'", excludeContentSnippets: true }, { cache: false })).payload?.files || [], f = l.sort((a, b) => a.modifiedTime < b.modifiedTime ? 1 : -1)[0];
    if (!f) { problem = 'Der Laptop hat noch keinen Stand bereitgelegt. Öffne dort einmal das Dashboard und warte ein paar Minuten.'; return; }
    ordner = f.parentId; merk.setz('ordner', ordner); let neu = null;
    for (const tool of ['download_file_content', 'read_file_content']) { try { const r = await ruf(DRIVE, tool, { fileId: f.id }, { cache: false }); for (const s of stuecke(r)) { try { const x = entpacke(s); if (x?.plan) { neu = x; break; } } catch { } } } catch (e) { if (RAT[e?.code]) throw e; } if (neu) break; }
    if (!neu) { problem = 'Der Stand vom Laptop ließ sich nicht lesen.'; return; }
    if (!roh || neu.stand >= roh.stand) { roh = neu; merk.setz('stand', roh); }
  }
  async function holeKalender() {
    const k = (await ruf(KAL, 'list_calendars', {}, { cache: { staleTime: 36e5, gcTime: 36e5 } })).payload?.calendars || [], bisTag = new Date(); bisTag.setDate(bisTag.getDate() + 14); const alle = [];
    for (const c of k.filter(c => !/#holiday@|#contacts@/.test(c.id))) {
      const e = (await ruf(KAL, 'list_events', { calendarId: c.id, startTime: heute() + 'T00:00:00', endTime: iso(bisTag) + 'T00:00:00', orderBy: 'startTime', pageSize: 100 }, { cache: false })).payload?.events || [];
      for (const x of e) { if (x.status === 'cancelled' || !x.summary) continue; const t = x.start?.dateTime, d = t ? new Date(t) : null; if (d) alle.push({ id: x.id, datum: iso(d), zeit: d.toTimeString().slice(0, 5), titel: x.summary }); else for (let y = von(x.start.date); iso(y) < x.end.date; y.setDate(y.getDate() + 1)) alle.push({ id: x.id, datum: iso(y), zeit: '', titel: x.summary }); }
    }
    termine = alle; merk.setz('termine', termine);
  }
  async function frisch(laut) {
    if (!mcp || laedt) return; laedt = true; problem = ''; zeichne();
    const [a, b] = await Promise.allSettled([holeStand(), holeKalender()]); laedt = false;
    if (a.status === 'rejected') problem = rat(a.reason, 'Google Drive'); else if (b.status === 'rejected') problem = rat(b.reason, 'Google Kalender');
    rechne(); zeichne(); if (laut && !problem) melde('Alles frisch.'); if (offen.some(x => !x.gesendet)) senden();
  }
  function tu(a) { const x = { ...a, aid: `h${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}` }; offen.push(x); merk.setz('offen', offen); rechne(); zeichne(); clearTimeout(sendeUhr); sendeUhr = setTimeout(senden, 6000); return x.aid; }
  function zurueck(aid, gegen) { const i = offen.findIndex(a => a.aid === aid && !a.gesendet); if (i >= 0) { offen.splice(i, 1); merk.setz('offen', offen); rechne(); zeichne(); } else if (gegen) tu(gegen); }
  let sendet = false;
  async function senden() { // doppelt schicken schadet nicht, der Laptop kennt jede Kennung
    const l = offen.filter(a => !a.gesendet && !a.wartet); if (!l.length || sendet || !mcp) return; if (!ordner) { await frisch(); if (!ordner) return; } sendet = true;
    try { await mcp.callTool(DRIVE, 'create_file', { title: `vom-handy-${Date.now()}.json`, parentId: ordner, contentMimeType: 'application/json', disableConversionToGoogleType: true, textContent: JSON.stringify({ aktionen: l.map(({ gesendet, ...a }) => a) }) }); l.forEach(a => a.gesendet = true); merk.setz('offen', offen); problem = ''; }
    catch (e) { problem = `Noch nicht übertragen. ${rat(e, 'Google Drive')}`; }
    sendet = false; zeichneStand();
  }

  // ---------- Zeichnen ----------
  function zeichneStand() {
    const n = offen.filter(a => !a.gesendet).length, u = offen.length - n; $('#stand').innerHTML = problem ? `${esc(problem)} <button type="button" data-frisch="1">Noch einmal</button>` : laedt ? 'Wird aufgefrischt …' : roh ? `Laptop: ${bis(roh.stand) === 0 ? 'heute' : kurz(roh.stand)}, ${roh.stand.slice(11, 16)} Uhr${n ? `. ${viele(n, 'Änderung geht', 'Änderungen gehen')} gleich raus` : u ? `. ${viele(u, 'Änderung wartet', 'Änderungen warten')} auf den Laptop` : ''} <button type="button" data-frisch="1">Auffrischen</button>` : 'Noch keine Daten.';
  }
  const eintraege = d => { const pc = D?.kalender.find(t => t.datum === d)?.eintraege || [], hat = new Set(pc.map(e => e.titel.toLowerCase())); return [...pc, ...termine.filter(t => t.datum === d && !/^(wiedervorlage|aufgabe): /i.test(t.titel) && !hat.has(t.titel.toLowerCase())).map(t => ({ ...t, art: 'google' }))].sort((a, b) => (/^\d/.test(a.zeit) ? a.zeit : '') < (/^\d/.test(b.zeit) ? b.zeit : '') ? -1 : 1); };
  const lektionen = () => D.faecher.flatMap(f => f.lektionen);
  const PLATZ = { wichtig: 'Das zählt heute', klein: 'Kurz erledigt', danach: 'Danach', training: 'Bewegung' };
  const antworten = a => (a.antworten || []).map(x => `<button type="button" class="knopf leicht" data-antwort="${esc(x)}" data-zu="${esc(a.id)}">${esc(x)}</button>`).join('');
  function karte(p) {
    const a = D.aufgaben.find(x => x.id === p.schluessel), f = p.platz === 'training' ? 'sport' : a?.bereich || 'eigen';
    const haken = p.platz === 'training' ? 'data-trainiert="1"' : `data-fertig="${esc(p.schluessel)}"`;
    return `<article class="karte ${p.platz === 'wichtig' ? 'haupt' : ''}" style="--f:var(--${esc(f)})"><div class="bild">${bild(f)}</div><div class="oben">${a ? `<button type="button" class="uhr" data-wieder="${esc(a.id)}" aria-label="Wiedervorlage: ${esc(p.titel)}">${bild('uhr')}</button>` : ''}${a?.antworten ? '' : `<button type="button" class="haken" ${haken} aria-label="Erledigt: ${esc(p.titel)}">${bild('haken')}</button>`}</div><p class="platz">${p.selbst ? 'Das hast du dir ausgesucht' : PLATZ[p.platz]}</p><h3>${esc(p.titel)}</h3><p>${esc(satz(p.text))}</p>${p.fuer ? `<span class="fuer">Für dein Ziel: ${esc(p.fuer)}</span>` : ''}${a ? `<div class="reihe">${antworten(a)}</div>` : ''}</article>`;
  }
  function zeichne() {
    zeichneStand(); const h = new Date().getHours(), jetzt = new Date(), w = roh?.wetter, frischesWetter = w && Date.now() - new Date(w.stand) < 12 * 36e5;
    $('#datum').innerHTML = `${WT[jetzt.getDay()]}, ${jetzt.getDate()}. ${MO[jetzt.getMonth()]}${frischesWetter ? `<span>${w.grad}°, ${WETTER(w.code)}</span>` : ''}`; titel();
    const morgen = iso(new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + 1)); $('#bald').innerHTML = [['Heute', heute()], ['Morgen', morgen]].map(([n, d]) => `<h3>${n}</h3>${eintraege(d).map(e => `<p>${e.zeit ? `<b>${esc(e.zeit)}</b>` : ''}${esc(satz(e.titel))}${e.los ? `<small> Losfahren um ${esc(e.los)} Uhr</small>` : ''}</p>`).join('') || '<p>Nichts geplant</p>'}`).join('');
    $('#tage').innerHTML = Array.from({ length: 14 }, (_, i) => iso(new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + i))).map((d, i) => { const t = von(d), x = D?.kalender.find(k => k.datum === d)?.wetter; return `${i && t.getDate() === 1 ? `<h3 class="monat">${MO[t.getMonth()]} ${t.getFullYear()}</h3>` : ''}<div class="tag ${i ? '' : 'heute'}"><div><span>${i ? WT[t.getDay()].slice(0, 2) : 'Heute'}</span><b>${t.getDate()}</b>${x ? `<span>${x.max}°</span>` : ''}</div><div>${eintraege(d).map(e => `<div class="pille ${esc(e.art)}">${e.zeit ? `<small>${esc(e.zeit)}</small>` : ''}${esc(satz(e.titel))}</div>`).join('') || '<p class="frei">frei</p>'}</div></div>`; }).join('');
    $('#fragen').hidden = !D; $('#bald').hidden = !D && !termine.length;
    if (!D) { $('#satz').textContent = ''; $('#tag3').innerHTML = `<div class="feld"><h3>${mcp === null ? 'Einen Moment' : 'Fast geschafft'}</h3><p>${mcp === null ? 'Ich verbinde mich mit deinem Google Drive.' : 'Sobald Google Drive den Stand vom Laptop hochgeladen hat, erscheint hier dein Tag.'}</p></div>`; return; }
    const p = D.plan.punkte.filter(x => !x.fertig), g3 = D.plan.geschafft, zaehler = new Set(g3.map(x => x.runde || x.schluessel)).size, l = lektionen(), g = l.filter(x => D.gelernt[x.key]).length;
    $('#satz').textContent = `Noch ${bis(D.pruefung)} Tage bis zur Prüfung.`; if (frischesWetter) Szene.wetter(w.code, 5);
    const F = D.faecher.map(f => { const n = f.lektionen.filter(x => D.gelernt[x.key]).length; return { nr: f.nr, fertig: n === f.lektionen.length, anteil: n / f.lektionen.length, tipp: `${f.name}\n${n} von ${f.lektionen.length} Lektionen` }; }); Szene.lager(F);
    Orte.daten({ faecher: F, geschafft: zaehler, ziel: D.plan.ziel, wegtext: g === l.length ? 'Du stehst auf dem Gipfel!' : `${g} Lektionen geschafft, noch ${l.length - g} bis zum Gipfel.`,
      tage: Array.from({ length: 7 }, (_, i) => iso(new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + i))).map(d => { const e = eintraege(d), w = WT[von(d).getDay()]; return { t: w.slice(0, 2), n: e.length, tipp: `${w}, ${kurz(d)}\n${e.slice(0, 5).map(x => `${x.zeit ? x.zeit + ' ' : ''}${satz(x.titel)}`).join('\n') || 'frei'}` }; }) }); Szene.geheZu(.012 + (l.length ? g / l.length : 0) * .988);
    $('#tagInfo').textContent = !g3.length ? '' : zaehler >= D.plan.ziel ? 'Tagesziel geschafft. Alles Weitere ist Zugabe.' : `${zaehler} von ${D.plan.ziel} geschafft`; $('#geschafft').hidden = !g3.length; $('#geschafft b').textContent = g3.length; $('#geschafft ul').innerHTML = g3.map(x => `<li><span>${esc(x.titel)}</span><button type="button" class="knopf leicht" data-holen="${esc(x.schluessel)}" aria-label="Zurückholen: ${esc(x.titel)}">Zurückholen</button></li>`).join(''); $('#tag3').innerHTML = p.map(karte).join('') || '<div class="feld"><p>Der Plan für heute entsteht, sobald der Laptop an ist. Unter „Liste“ findest du alles Offene.</p></div>';
    const f = D.fragen; $('#fragen').innerHTML = `<b>${f.heute >= f.ziel ? `${f.richtig} von ${f.heute} gewusst` : f.heute ? `Noch ${f.ziel - f.heute} Fragen` : 'Fünf Fragen'}</b><span>${f.heute >= f.ziel ? 'Tippen für mehr' : 'Zwei Minuten, zum Beispiel im Bus'}</span><span class="punkte5">${Array.from({ length: f.ziel }, (_, i) => `<i class="${i < Math.min(f.heute, f.ziel) ? (i < f.richtig ? 'gut' : 'noch') : ''}"></i>`).join('')}</span>`;
    abend(morgen); leute(); gewohnheiten(); liste(); lernen(); mehr();
  }
  // Abends die eine große Sache für morgen aussuchen, dann ist sie aus dem Kopf
  function abend(morgen) {
    const spaet = new Date().getHours() >= 19, b = $('#abend'), g = D.morgen.datum === morgen && (D.morgen.titel || [...D.aufgaben, ...D.vorschlaege].find(a => a.id === D.morgen.id)?.titel); b.hidden = !spaet || (!g && !D.vorschlaege.length); if (b.hidden || (document.activeElement?.tagName === 'INPUT' && b.contains(document.activeElement))) return;
    b.innerHTML = g ? `<p class="klein">Morgen zählt</p><h3>${esc(g)}</h3><button type="button" class="tel" data-morgenneu="1">Etwas anderes</button>` : `<h3>Was soll morgen zählen?</h3><p class="klein">Eine Sache genügt.</p><div class="auswahl">${D.vorschlaege.map(v => `<button type="button" data-morgen="${esc(v.id)}"><b>${esc(v.titel)}</b>${v.fuer ? `<span>Für dein Ziel: ${esc(v.fuer)}</span>` : ''}</button>`).join('')}</div><form class="eigenes"><input type="text" maxlength="120" placeholder="Oder etwas anderes" aria-label="Etwas anderes für morgen"><button type="submit" class="knopf leicht">Nehmen</button></form>`;
    const f = b.querySelector('form'); if (f) f.onsubmit = e => { e.preventDefault(); const text = f.querySelector('input').value.trim(); if (text) { f.querySelector('input').blur(); tu({ art: 'morgen', datum: morgen, text }); melde('Notiert. Schlaf gut.'); } };
  }
  function leute() {
    const l = D.menschen.filter(m => m.faellig || (m.geburtstagIn != null && m.geburtstagIn <= 3)); $('#leute').hidden = !l.length;
    $('#leute').innerHTML = `<h3>Mal wieder melden</h3>${l.map(m => `<div class="mensch"><span><b>${esc(m.name)}</b><small>${m.geburtstagIn != null && m.geburtstagIn <= 3 ? `hat ${m.geburtstagIn === 0 ? 'heute' : m.geburtstagIn === 1 ? 'morgen' : `in ${m.geburtstagIn} Tagen`} Geburtstag` : `zuletzt vor ${viele(m.seit, 'Tag', 'Tagen')}`}</small></span><button type="button" class="knopf leicht" data-gemeldet="${esc(m.id)}">Gemeldet</button></div>`).join('')}`;
  }
  // ---------- Gewohnheiten ----------
  function gewohnheiten() {
    const l = D.gewohnheiten, h = heute(), mo = Gewohnheit.montag(h), n = l.filter(g => g.tage.includes(h)).length;
    $('#gewohnheiten').innerHTML = `<div class="gwoben"><h2>Gewohnheiten</h2>${l.length ? `<span class="klein">${n === l.length ? 'Heute alles geschafft' : `${n} von ${l.length} heute`}</span>` : ''}</div>${l.map(g => { const w = Gewohnheit.werte(g, h); return `<article class="feld gw"><h3>${esc(g.name)}</h3><p class="klein">${esc([g.wann && satz(g.wann), !g.ruhig && Gewohnheit.serienText(g, w), !g.ruhig && g.ziel < 7 && `diese Woche ${w.woche} von ${g.ziel}`, !g.ruhig && w.gesamt && `an ${w.gesamt} von ${viele(w.moeglich, 'Tag', 'Tagen')}`].filter(Boolean).join(', ') || satz(Gewohnheit.oft(g.ziel)))}</p><div class="gwwoche">${Array.from({ length: 7 }, (_, k) => { const t = Gewohnheit.plus(mo, k), an = g.tage.includes(t); return `<div><span>${WT[von(t).getDay()].slice(0, 2)}</span><button type="button" class="${an ? 'an' : ''} ${t === h ? 'heute' : ''}" data-gw="${esc(g.id)}" data-gt="${t}" aria-pressed="${an}" ${t > h ? 'disabled' : ''} aria-label="${esc(g.name)}, ${WT[von(t).getDay()]}">${bild('haken')}</button></div>`; }).join('')}</div></article>`; }).join('') || '<p class="klein">Was willst du regelmäßig schaffen? Hier hakst du es jeden Tag ab.</p>'}<button type="button" class="knopf leicht" data-gwneu="1">Neue Gewohnheit</button>`;
  }
  function gwNeu() {
    const b = blatt(`<h2 style="margin-top:0">Neue Gewohnheit</h2><div class="gwform"><input id="gwName" type="text" maxlength="60" placeholder="20 Minuten lesen" aria-label="Name der Gewohnheit"><input id="gwWann" type="text" maxlength="60" placeholder="Wann? Nach dem Frühstück" aria-label="Wann machst du das?"><select id="gwZiel" aria-label="Wie oft?">${[7, 6, 5, 4, 3, 2, 1].map(n => `<option value="${n}">${satz(Gewohnheit.oft(n))}</option>`).join('')}</select><button type="button" class="knopf" id="gwOk">Anlegen</button></div>`);
    $('#gwOk').onclick = () => { const name = $('#gwName').value.trim(); if (!name) return $('#gwName').focus(); tu({ art: 'gewohnheit-neu', id: `gw${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name, wann: $('#gwWann').value.trim(), ziel: +$('#gwZiel').value }); b.close(); melde(`„${name}“ ist angelegt.`); };
  }
  const GN = { entscheiden: 'Entscheiden', zuerst: 'Zuerst', fragen: 'Fragen an dich', info: 'Gut zu wissen', kurz: 'Schnell erledigt', runden: 'In einem Rutsch', gross: 'Braucht mehr Zeit', spaeter: 'Später', wieder: 'Geplant' };
  function liste() {
    const im = new Set(D.plan.punkte.map(p => p.schluessel)), G = { entscheiden: [], zuerst: [], fragen: [], info: [], kurz: [], runden: [], gross: [], spaeter: [], wieder: D.ruhend }; for (const a of [...D.aufgaben].sort((x, y) => (y.wert ?? 9) - (x.wert ?? 9))) if (!im.has(a.id)) G[a.info ? 'info' : a.spaeter ? 'spaeter' : a.antworten ? 'fragen' : a.runde ? 'runden' : a.entscheiden ? 'entscheiden' : (a.wert ?? 9) >= 4 ? 'zuerst' : a.klein ? 'kurz' : 'gross'].push(a);
    const da = Object.keys(G).filter(k => G[k].length); if (!da.includes(gruppe)) gruppe = da[0]; $('#chips').innerHTML = da.map(k => `<button type="button" class="chip" data-gruppe="${k}" aria-pressed="${k === gruppe}">${GN[k]}<b>${G[k].length}</b></button>`).join('');
    $('#liste').innerHTML = (G[gruppe] || []).map(a => `<li class="zeile"><div><b>${esc(a.titel)}</b>${a.datum && bis(a.datum) >= 0 ? `<span class="wann">${wann(a.datum)}</span>` : ''}<p>${esc(gruppe === 'wieder' ? (a.wiederAm ? `kommt ${zeitpunkt(a.wiederAm.slice(0, 10), a.wiederAm.slice(11))} wieder` : 'ohne Datum ausgeblendet') : satz(a.text))}</p><div class="reihe">${antworten(a)}${gruppe === 'entscheiden' ? `<button type="button" class="knopf leicht" data-heute="${esc(a.id)}">Heute machen</button><button type="button" class="knopf leicht" data-streichen="${esc(a.id)}">Streichen</button>` : ''}${gruppe === 'wieder' ? `<button type="button" class="knopf leicht" data-jetzt="${esc(a.id)}">Jetzt zeigen</button>` : ''}</div></div>${a.neu ? '<span></span>' : `<button type="button" class="uhr" data-wieder="${esc(a.id)}" aria-label="Wiedervorlage: ${esc(a.titel)}">${bild('uhr')}</button>`}${a.antworten || a.neu || gruppe === 'wieder' ? '<span></span>' : `<button type="button" class="haken" data-fertig="${esc(a.id)}" aria-label="Erledigt: ${esc(a.titel)}">${bild('haken')}</button>`}</li>`).join('');
  }
  function lernen() {
    const l = lektionen(), g = l.filter(x => D.gelernt[x.key]).length; $('#lernTitel').textContent = g === l.length ? 'Du stehst auf dem Gipfel' : `${g} geschafft, noch ${l.length - g} bis zum Gipfel`; if (!fachNr) { const offen = D.faecher.filter(f => f.lektionen.some(x => !D.gelernt[x.key])), da = f => f.lektionen.map(x => D.gelernt[x.key] || '').sort().at(-1); fachNr = (offen.sort((a, b) => da(a) < da(b) ? 1 : da(a) > da(b) ? -1 : 0)[0] || D.faecher[0])?.nr; } // das Fach, an dem ich gerade bin, nicht ein fertiges
    $('#faecher').innerHTML = D.faecher.map(f => { const n = f.lektionen.filter(x => D.gelernt[x.key]).length; return `<button type="button" class="fachz" data-fach="${esc(f.nr)}" aria-expanded="${f.nr === fachNr}"><b>${esc(f.name)}</b><span>${n} von ${f.lektionen.length}</span><i><u style="width:${100 * n / f.lektionen.length}%"></u></i></button>`; }).join('');
    const f = D.faecher.find(x => x.nr === fachNr); if (!f) return $('#fach').hidden = true; const n = f.lektionen.find(x => !D.gelernt[x.key]); $('#fach').innerHTML = `<h3>${esc(f.name)}</h3><p class="klein">Gelernt? Tippe auf die Lektion.</p><div class="stufen">${f.lektionen.map(x => `<button type="button" data-lektion="${esc(x.key)}" class="${D.gelernt[x.key] ? 'an' : ''} ${x === n ? 'jetzt' : ''}" aria-pressed="${!!D.gelernt[x.key]}"><i>${esc(x.v)}</i><span>${esc(x.titel)}</span></button>`).join('')}</div>`;
  }
  function mehr() {
    const t = D.training, k = D.kanal, s = D.sparziel, c = (D.claude?.fenster || []).map(f => ({ ...f, uebrig: new Date(f.neu) < new Date() ? 100 : 100 - f.verbraucht })), w = c.find(f => f.art === 'woche'), hs = D.sport.includes(heute());
    $('#mehr').innerHTML = `<div class="feld"><h3>${t.an ? `Training, Plan ${esc(t.heute)}` : 'Bewegung'}</h3>${t.an ? t.uebungen[t.heute].map(([u, tipp]) => { const g = (t.gewicht[u] || []).at(-1); return `<div class="uebung"><b>${esc(u)}</b><span>${esc(tipp)}${g ? `. Zuletzt ${zahl(g[1])} kg` : ''}</span></div>`; }).join('') : '<p>Heute Sport gemacht?</p>'}<div class="reihe"><button type="button" class="knopf ${hs ? 'leicht' : ''}" ${t.an ? 'data-trainiert="1"' : 'data-sport="1"'}>${hs ? 'Heute war Sport. Zurücknehmen' : 'Heute war Sport'}</button></div></div>
    ${k ? `<div class="feld"><h3>${zahl(k.gesamt)} Aufrufe</h3><p>${k.plus ? `${viele(k.plus, 'neuer Aufruf', 'neue Aufrufe')} seit ${bis(k.seit) === 0 ? '' : kurz(k.seit) + ' '}${k.seit.slice(11)} Uhr. ` : ''}${zahl(k.studio?.abos ?? k.abos ?? 0)}\u00a0Abos.</p>${k.studio ? `<p>Letzte 28 Tage: ${zahl(Math.round(k.studio.monat.minuten / 60))} Stunden angeschaut, ${k.studio.monat.gesehen}\u00a0% vom Video gesehen.</p>` : ''}<p class="klein">Stand ${esc(k.stand?.slice(11))} Uhr, ${kurz(k.stand)}</p></div>` : ''}
    ${w ? `<div class="feld"><h3>${w.uebrig} % Claude übrig</h3><div class="skala"><i style="width:${w.uebrig}%"></i></div><p class="klein">${c.filter(f => f !== w).map(f => `${esc(f.name)}: ${f.uebrig} %`).join(', ')}. Stand ${kurz(D.claude.stand)}, ${D.claude.stand.slice(11, 16)} Uhr</p></div>` : ''}
    ${s.ziel ? `<div class="feld"><h3>${esc(s.wofuer || 'Sparziel')}</h3><div class="skala"><i style="width:${Math.min(100, 100 * s.stand / s.ziel)}%"></i></div><p>${zahl(s.stand)} € von ${zahl(s.ziel)} € gespart</p></div>` : ''}
    ${D.vortrag ? `<div class="feld"><h3>Nächster Vortrag ${wann(D.vortrag.datum)}</h3><p>${D.vortrag.erinnert ? 'Der Redner ist erinnert.' : D.vortrag.abgehakt ? 'Das Erinnern hast du abgehakt. In der Excel fehlt „Erinnert“ noch, am Laptop trägst du es unter „Vorträge“ mit einem Klick ein.' : 'Der Redner ist noch nicht erinnert.'} Namen und Nummern stehen nur in deiner Excel-Datei.</p></div>` : ''}
    <p class="klein">Dein Laptop holt sich die Änderungen, sobald dort das Dashboard läuft. Wetter: Open-Meteo.com</p>`;
  }

  // ---------- Blätter von unten ----------
  const blatt = html => { const b = $('#blatt'); b.innerHTML = `<div>${html}</div>`; if (!b.open) b.showModal(); return b; };
  $('#blatt').addEventListener('click', e => { if (e.target === $('#blatt')) $('#blatt').close(); });
  function wiedervorlage(id) {
    const a = [...D.aufgaben, ...D.ruhend].find(x => x.id === id), plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); }, w = new Date().getDay(); if (!a) return;
    const W = [...(new Date().getHours() < 17 ? [['Heute Abend', heute() + 'T18:00']] : []), ['Morgen', plus(1) + 'T00:00'], ['In 3 Tagen', plus(3) + 'T00:00'], ['Nächsten Montag', plus((8 - w) % 7 || 7) + 'T00:00'], ['In 2 Wochen', plus(14) + 'T00:00']];
    const b = blatt(`<h2 style="margin-top:0">Wann wieder?</h2><p>${esc(a.titel)}</p><div class="wahl">${W.map(([t, am]) => `<button type="button" data-am="${am}"><b>${t}</b><span>${WT[von(am).getDay()].slice(0, 2)}, ${kurz(am)}</span></button>`).join('')}</div><div class="genau"><input type="date" id="wTag" min="${heute()}" aria-label="Tag"><input type="time" id="wZeit" aria-label="Uhrzeit"><button type="button" class="knopf" id="wOk">Vorlegen</button></div>${a.datum && bis(a.datum) >= 0 ? `<p class="wann">Der Termin dazu ist ${wann(a.datum)}.</p>` : ''}`);
    const leg = am => { b.close(); const x = tu({ art: 'wiedervorlage', id, am }); melde(`Kommt ${zeitpunkt(am.slice(0, 10), am.slice(11))} wieder.`, () => zurueck(x, { art: 'wiedervorlage', id })); };
    b.querySelectorAll('[data-am]').forEach(k => k.onclick = () => leg(k.dataset.am)); $('#wOk').onclick = () => { const t = $('#wTag').value; if (!t) return $('#wTag').focus(); const am = `${t}T${$('#wZeit').value || '00:00'}`; if (new Date(am) <= new Date() && $('#wZeit').value || t < heute()) return $('#wZeit').focus(); leg(am); };
  }
  function fragen() {
    const rest = Math.max(0, D.fragen.ziel - D.fragen.heute) || 5, l = D.karten.slice(0, rest); let i = 0, gut = 0; const folge = []; if (!l.length) return melde('Gerade sind keine Fragen da. Der Laptop legt neue bereit.');
    const zeig = um => {
      const k = l[i], punkte = `<div class="punkte5">${l.map((_, n) => `<i class="${folge[n] === true ? 'gut' : folge[n] === false ? 'noch' : n === i ? 'jetzt' : ''}"></i>`).join('')}</div>`;
      if (!k) { const b = blatt(`${punkte}<div class="fkarte"><p>${gut === l.length ? 'Alles gewusst. Stark!' : `${gut} von ${l.length} gewusst. Der Rest kommt morgen wieder.`}</p></div><button type="button" class="knopf" id="fZu">Fertig</button>`); $('#fZu').onclick = () => b.close(); return; }
      blatt(`${punkte}<div class="fkarte ${um ? 'um' : ''}"><span class="klein" style="color:inherit">${um ? 'Antwort' : `${esc(k.fach)}, ${esc(k.titel)}`}</span><p>${esc(um ? k.antwort : k.frage)}</p></div><div class="reihe">${um ? '<button type="button" class="knopf" id="fJa">Wusste ich</button><button type="button" class="knopf leicht" id="fNein">Noch nicht</button>' : '<button type="button" class="knopf" id="fUm">Antwort zeigen</button>'}</div>`);
      const w = ja => { folge.push(ja); gut += ja; i++; tu({ art: 'karte', id: k.id, gewusst: ja }); zeig(); }; if (um) { $('#fJa').onclick = () => w(true); $('#fNein').onclick = () => w(false); } else { $('#fUm').onclick = () => zeig(true); $('.fkarte').onclick = () => zeig(true); }
    }; zeig();
  }
  let meldeUhr; function melde(text, zur) { const m = $('#meldung'); m.innerHTML = `<span>${esc(text)}</span>${zur ? '<button type="button">Rückgängig</button>' : ''}`; m.classList.add('da'); if (zur) m.querySelector('button').onclick = () => { m.classList.remove('da'); zur(); }; clearTimeout(meldeUhr); meldeUhr = setTimeout(() => m.classList.remove('da'), zur ? 5500 : 3500); }

  // ---------- Eingabe ----------
  const feld = $('#neuText'), deute = () => { const v = feld.value.trim() ? verstehen(feld.value) : null; $('#neuHinweis').textContent = !v ? '' : v.zeit ? `Termin „${v.text}“ ${zeitpunkt(v.datum, v.zeit)}${v.ende ? ` bis ${v.ende} Uhr` : ''}. Kommt direkt in deinen Google Kalender.` : `Aufgabe „${v.text}“${v.datum ? ` für ${zeitpunkt(v.datum).replace(/^am /, '').replace(/\.$/, '')}` : ''}.`; return v; };
  feld.addEventListener('input', deute);
  $('#neu').addEventListener('submit', async e => {
    e.preventDefault(); const v = deute(); if (!v) return feld.focus(); feld.value = ''; deute(); feld.blur();
    if (!v.zeit) { const x = tu({ art: 'aufgabe', text: v.text, datum: v.datum }); return melde('Steht auf deiner Liste.', () => zurueck(x)); }
    const x = tu({ art: 'termin', text: v.text, datum: v.datum, zeit: v.zeit, ende: v.ende }), a = offen.find(o => o.aid === x); a.wartet = true; const [h, m] = v.zeit.split(':').map(Number), ende = v.ende || (h < 23 ? `${String(h + 1).padStart(2, '0')}:${String(m).padStart(2, '0')}` : '23:59');
    try { if (!mcp) throw 0; const r = await mcp.callTool(KAL, 'create_event', { summary: v.text, startTime: `${v.datum}T${v.zeit}:00`, endTime: `${v.datum}T${ende}:00`, overrideReminders: [{ method: 'popup', minutes: 60 }] }); a.gid = r.payload?.id || r.payload?.event?.id || 'handy'; melde(`Termin steht im Kalender: ${zeitpunkt(v.datum, v.zeit)}.`); }
    catch (f) { melde(f?.code === 'server_unavailable' || f?.code === 'upstream_error' || f?.code === 'app_stumm' ? 'Unklar, ob der Termin angekommen ist. Schau kurz in deinen Kalender.' : 'Der Kalender ging gerade nicht. Der Laptop trägt den Termin nach.'); if (f?.code === 'server_unavailable' || f?.code === 'upstream_error' || f?.code === 'app_stumm') a.gid = 'unklar'; }
    delete a.wartet; merk.setz('offen', offen); senden(); if (mcp) holeKalender().then(() => { rechne(); zeichne(); }).catch(() => { });
  });
  // ---------- Klicks ----------
  const ORTE = [['heute', 'Heute'], ['kalender', 'Kalender'], ['liste', 'Liste'], ['lernen', 'Lernen'], ['mehr', 'Mehr']];
  function geh(k) { if (window.APP && k !== ort) { if (k === 'heute' && history.state?.ort) return history.back(); if (k !== 'heute' && !history.state?.ort) history.pushState({ ort: 1 }, ''); } ort = k; $$('main>section').forEach(s => s.hidden = s.id !== 'b-' + k); $$('#dock button').forEach(b => b.dataset.ort === k ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); document.body.dataset.bereich = k; Orte.zeig(k); titel(); scrollTo(0, 0); }
  function titel() { const h = new Date().getHours(); $('#gruss').textContent = ort !== 'heute' ? ORTE.find(o => o[0] === ort)[1] : h < 4 ? 'Noch wach?' : h < 11 ? 'Guten Morgen' : h < 17 ? `Hallo${roh?.name ? `, ${roh.name}` : ''}` : h < 22 ? 'Guten Abend' : 'Gute Nacht'; }
  $('#dock').innerHTML = ORTE.map(([k, n]) => `<button type="button" data-ort="${k}">${bild(k)}<span>${n}</span></button>`).join(''); geh('heute');
  document.addEventListener('click', async ev => {
    const t = ev.target.closest('button'); if (!t || t.closest('#blatt')) return; const d = t.dataset;
    if (d.ort) geh(d.ort); else if (d.frisch) frisch(true); else if (t.id === 'fragen') { if (D) fragen(); } else if (d.gruppe) { gruppe = d.gruppe; liste(); } else if (d.fach) { fachNr = d.fach; lernen(); $('#fach').scrollIntoView({ behavior: RUHIG ? 'auto' : 'smooth', block: 'start' }); }
    else if (d.wieder) wiedervorlage(d.wieder); else if (d.jetzt) tu({ art: 'wiedervorlage', id: d.jetzt });
    else if (d.fertig) { const id = d.fertig; t.closest('.karte,.zeile').classList.add('weg'); navigator.vibrate?.(18); await new Promise(r => setTimeout(r, RUHIG ? 0 : 260)); const x = tu({ art: 'erledigt', id, an: true }); melde('Erledigt.', () => zurueck(x, { art: 'erledigt', id, an: false })); }
    else if (d.holen) { const x = D.plan.geschafft.find(g => g.schluessel === d.holen); if (x) { tu(x.zurueck); melde('Steht wieder auf deiner Liste.'); } }
    else if (d.antwort) { const id = d.zu, x = tu({ art: 'antwort-frage', id, antwort: d.antwort }); melde(`„${d.antwort}“ ist notiert.`, () => zurueck(x, { art: 'erledigt', id, an: false })); }
    else if (d.lektion) { const key = d.lektion, an = !D.gelernt[key], x = tu({ art: 'gelernt', key, an }); if (an) { navigator.vibrate?.(18); melde('Lektion geschafft. Dein Wanderer läuft.', () => zurueck(x, { art: 'gelernt', key, an: false })); } }
    else if (d.morgen) { const v = D.vorschlaege.find(v => v.id === d.morgen); tu({ art: 'morgen', datum: iso(new Date(new Date().setDate(new Date().getDate() + 1))), id: d.morgen, titel: v?.titel }); melde('Notiert. Schlaf gut.'); }
    else if (d.morgenneu) { D.morgen = {}; abend(iso(new Date(new Date().setDate(new Date().getDate() + 1)))); }
    else if (d.gemeldet) { const id = d.gemeldet, x = tu({ art: 'mensch', id }); melde('Schön, dass du dran denkst.', () => zurueck(x, { art: 'mensch', id, an: false })); }
    else if (d.heute) { tu({ art: 'planen', id: d.heute, datum: heute() }); melde('Kommt heute auf eine Karte.'); }
    else if (d.streichen) { const id = d.streichen, x = tu({ art: 'streichen', id }); melde('Gestrichen. Auch das ist geschafft.', () => zurueck(x, { art: 'erledigt', id, an: false })); }
    else if (d.gwneu) gwNeu();
    else if (d.gw) { const g = D.gewohnheiten.find(g => g.id === d.gw), an = !g.tage.includes(d.gt); if (g.autoTage.includes(d.gt)) return melde('Das zählt von selbst.'); navigator.vibrate?.(18); const x = tu({ art: 'gewohnheit', id: d.gw, datum: d.gt, an }); if (an) melde(D.gewohnheiten.every(g => g.tage.includes(heute())) ? 'Alle Gewohnheiten für heute geschafft!' : 'Abgehakt.', () => zurueck(x, { art: 'gewohnheit', id: d.gw, datum: d.gt, an: false })); }
    else if (d.trainiert || d.sport) { const a = d.trainiert ? { art: 'training-tag' } : { art: 'sport', datum: heute() }, x = tu(a); if (D.sport.includes(heute())) melde('Stark!', () => zurueck(x, a)); }
  });
  addEventListener('fach-gewaehlt', e => { fachNr = e.detail; if (D) lernen(); });
  new MutationObserver(() => Szene.himmel(document.documentElement.dataset.theme === 'dark' ? 'dunkel' : document.documentElement.dataset.theme === 'light' ? 'hell' : undefined)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // ---------- Nur in der eigenen App ----------
  if (window.APP) {
    addEventListener('popstate', () => { if (ort !== 'heute') { ort = 'heute'; geh('heute'); } }); // Zurück führt erst zu „Heute“, dann aus der App
    const farbe = () => $('meta[name=theme-color]').content = getComputedStyle(document.body).backgroundColor;
    new MutationObserver(farbe).observe(document.documentElement, { attributes: true }); farbe();
    const zeig = () => { // ein Tipp zum Installieren, solange die App noch im Browser steckt
      let b = $('#einbau'); if (APP.installiert || !APP.verbunden()) return b?.remove(); if (!b) { b = document.createElement('div'); b.id = 'einbau'; b.className = 'feld'; $('#b-heute').prepend(b); }
      b.innerHTML = APP.frage ? '<h3>Als App aufs Handy</h3><p>Mit eigenem Symbol und ohne Browser.</p><div class="reihe"><button type="button" class="knopf" id="einbauOk">Installieren</button></div>' : '<h3>Als App aufs Handy</h3><p>Öffne das Menü vom Browser und tippe auf „App installieren“ oder „Zum Startbildschirm hinzufügen“.</p>';
      if (APP.frage) $('#einbauOk').onclick = async () => { const f = APP.frage; APP.frage = null; await f.prompt(); await f.userChoice; zeig(); };
    };
    addEventListener('app-bereit', zeig); zeig(); if (APP.neu) melde('Verbunden mit deinem Laptop.');
  }

  // ---------- Start ----------
  rechne(); zeichne();
  const use = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
  use('mcp').then(m => { mcp = m || false; if (m) frisch(); else { problem = roh ? 'Ohne Verbindung. Du siehst den letzten Stand.' : window.APP ? 'Noch nicht verbunden. Scanne am Laptop im Dashboard unter „Mehr“, „Handy-App“ den QR-Code.' : 'Diese Seite braucht Claude und deine Google-Konnektoren. Öffne sie in der Claude-App.'; zeichne(); } });
  use('dictation').then(d => { // nur wo Claude es anbietet, sonst das Mikrofon der Tastatur
    if (!d) return; const m = $('#mikro'); m.hidden = false; let fest = '';
    m.onclick = () => { if (d.active()) return d.stop(); fest = ''; d.start({ language: 'de' }).catch(e => { if (e.code === 'not_granted' || e.code === 'unavailable') m.hidden = true; }); };
    d.onPartial(e => { feld.value = (fest + e.text).trimStart(); deute(); }); d.onFinal(e => { fest += e.text; feld.value = fest.trimStart(); deute(); }); d.onState(e => m.classList.toggle('hoert', e.state === 'listening'));
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(sendeUhr); senden(); } else { frisch(); Szene.himmel(document.documentElement.dataset.theme === 'dark' ? 'dunkel' : undefined); } });
}
