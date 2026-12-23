/* Macht aus „Freitag 16 Uhr Zahnarzt“ einen Termin. Wird vom Laptop und vom Handy benutzt. */
const verstehen = (() => {
  const TAGE = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
  const MONATE = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];
  const Z = { ein: 1, eins: 1, eine: 1, einem: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12, dreizehn: 13, vierzehn: 14, fünfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19, zwanzig: 20, einundzwanzig: 21, zweiundzwanzig: 22, dreiundzwanzig: 23 };
  const zw = Object.keys(Z).sort((a, b) => b.length - a.length).join('|'), ZAHL = `(?:\\d{1,2}|${zw})`;
  const wert = s => /^\d+$/.test(s) ? +s : Z[s.toLowerCase()];
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const uhr = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  // \b kennt keine Umlaute, deshalb eigene Wortgrenzen
  const R = (muster) => new RegExp(`(?<![\\wäöüß])(?:${muster})(?![\\wäöüß])`, 'i');

  return function (eingabe, jetzt = new Date()) {
    let t = ` ${eingabe} `.replace(/\s+/g, ' '), datum = null, zeit = '', ende = '', lage = '';
    const heute = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate());
    const plus = n => { const d = new Date(heute); d.setDate(d.getDate() + n); return d; };
    const nimm = (muster, f) => { const m = R(muster).exec(t); if (!m || f(m) === false) return false; t = `${t.slice(0, m.index)} ${t.slice(m.index + m[0].length)}`; return true; };

    // Einleitungen, die man beim Diktieren sagt
    t = t.replace(/^\s*(?:hey |okay |ok |bitte |und )*(?:erinner[en]? mich(?: bitte)?(?: (?:daran|dran))?,?(?: dass ich)?|trag(?:e)?(?: mir)?(?: bitte)? ein,?:?|notier(?:e)?(?: mir)?(?: bitte)?,?:?|schreib(?:e)?(?: mir)? auf,?:?|neue[rs]? (?:aufgabe|termin|punkt):?|ich muss(?: noch)?|ich soll(?: noch)?)\s+/i, ' ');

    // Tageszeit
    const TZ = '(früh|morgens?|vormittags?|mittags?|nachmittags?|abends?|nachts?)';
    nimm(`(heute|morgen|übermorgen|${TAGE.join('|')}) ?${TZ.replace('morgens?|', 'morgens|')}`, m => { lage = m[2].toLowerCase(); t += ` ${m[1]} `; });
    if (!lage) nimm(`(?:am |in der )?(früh|vormittags?|mittags|nachmittags?|abends?)|(?:am )(mittag|morgen|abend)|(morgens|nachts)`, m => { lage = (m[1] || m[2] || m[3]).toLowerCase(); });
    const spaet = /^(nachm|abend|nacht)/.test(lage), frueh = /^(früh|morgen|vorm)/.test(lage);
    const stunde = h => h > 24 ? null : h === 24 ? 0 : h >= 13 || h === 0 ? h : frueh ? h : spaet ? (h < 12 ? h + 12 : h) : lage.startsWith('mittag') ? (h < 6 ? h + 12 : h) : h < 7 ? h + 12 : h;

    // Uhrzeit
    const setz = (h, m = 0) => { const s = stunde(h); if (s === null || m > 59) return false; zeit = uhr(s, m); };
    const bis = (h1, m1, h2, m2) => { if (setz(h1, m1) === false) return false; let s = h2 < 13 && h2 + 12 > +zeit.slice(0, 2) && h2 <= +zeit.slice(0, 2) ? h2 + 12 : h2; if (s > 23) return false; ende = uhr(s, m2); };
    nimm(`(?:von )?(\\d{1,2})(?:[:.](\\d{2}))?(?: uhr)? ?(?:bis|-|–) ?(\\d{1,2})(?:[:.](\\d{2}))? ?uhr`, m => bis(+m[1], +(m[2] || 0), +m[3], +(m[4] || 0)))
      || nimm(`von (${ZAHL})(?: uhr)? bis (${ZAHL})(?: uhr)?(?! ?\\.)`, m => bis(wert(m[1]), 0, wert(m[2]), 0))
      || nimm(`(?:um |gegen |ab )?(\\d{1,2})[:.](\\d{2}) ?uhr|(?:um |gegen |ab )?(\\d{1,2}):(\\d{2})`, m => setz(+(m[1] || m[3]), +(m[2] || m[4])))
      || nimm(`(?:um |gegen |ab )?halb (${ZAHL})`, m => setz(wert(m[1]) === 1 ? 12 : wert(m[1]) - 1, 30))
      || nimm(`(?:um |gegen |ab )?(?:dreiviertel|viertel vor) (${ZAHL})(?: uhr)?`, m => setz(wert(m[1]) === 1 ? 12 : wert(m[1]) - 1, 45))
      || nimm(`(?:um |gegen |ab )?viertel nach (${ZAHL})(?: uhr)?`, m => setz(wert(m[1]), 15))
      || nimm(`(?:um |gegen |ab )?viertel (${ZAHL})(?: uhr)?`, m => setz(wert(m[1]) === 1 ? 12 : wert(m[1]) - 1, 15))
      || nimm(`(?:um |gegen |ab )?(${ZAHL}) uhr(?: (\\d{1,2}|${zw}|dreißig))?`, m => { if (m[2] && !/^\d+$/.test(m[2]) && m[2].toLowerCase() !== 'dreißig' && !(wert(m[2]) >= 5)) return false; return setz(wert(m[1]), m[2] ? (m[2].toLowerCase() === 'dreißig' ? 30 : wert(m[2])) : 0); })
      || nimm(`(?:um|gegen|ab) (${ZAHL})(?! ?(?:\\.|euro|€|prozent|%|tage|wochen))`, m => setz(wert(m[1])));

    // Datum
    const mitJahr = (tag, mon, jahr) => { if (tag < 1 || tag > 31 || mon < 0 || mon > 11) return false; let j = jahr ? (jahr < 100 ? 2000 + jahr : jahr) : heute.getFullYear(), d = new Date(j, mon, tag); if (d.getMonth() !== mon) return false; if (!jahr && d < heute) d = new Date(j + 1, mon, tag); datum = d; };
    nimm(`(?:am |bis |bis zum |zum |den )?(?:(?:${TAGE.join('|')}),? (?:den |dem )?)?(\\d{1,2})\\. ?(\\d{1,2})\\.(?: ?(\\d{4}|\\d{2}))?`, m => mitJahr(+m[1], +m[2] - 1, +(m[3] || 0)))
      || nimm(`(?:am |bis |bis zum |zum |den )?(?:(?:${TAGE.join('|')}),? (?:den |dem )?)?(\\d{1,2})\\.? (${MONATE.join('|')})(?: (\\d{4}))?`, m => mitJahr(+m[1], MONATE.indexOf(m[2].toLowerCase()), +(m[3] || 0)))
      || nimm('(?:bis )?übermorgen', () => { datum = plus(2); })
      || nimm('(?:bis )?heute', () => { datum = plus(0); })
      || nimm('(?:bis |ab )?morgen', () => { datum = plus(1); })
      || nimm(`in (${ZAHL}) tag(?:en)?`, m => { datum = plus(wert(m[1])); })
      || nimm(`in (${ZAHL}) wochen?`, m => { datum = plus(7 * wert(m[1])); })
      || nimm(`in (${ZAHL}) monat(?:en)?`, m => { const n = wert(m[1]), d = new Date(heute.getFullYear(), heute.getMonth() + n, 1), l = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(heute.getDate(), l)); datum = d; })
      || nimm(`(?:am |bis |ab )?(?:(nächste[nr]?|kommende[nr]?|diese[nr]?) )?(${TAGE.join('|')})(?: (nächster|nächste|kommender) woche)?`, m => { const w = TAGE.indexOf(m[2].toLowerCase()); let n = (w - heute.getDay() + 7) % 7; if (m[3]) n = (8 - heute.getDay()) % 7 + ((heute.getDay() === 1) ? 7 : 0) + (w + 6) % 7; else if (n === 0) n = 7; datum = plus(n); })
      || nimm('(?:am |ab )?(?:nächste[rn]?|kommende[rn]?) woche', () => { datum = plus((8 - heute.getDay()) % 7 || 7); })
      || nimm('(?:am )?wochenende', () => { datum = plus((6 - heute.getDay() + 7) % 7); })
      || nimm('am (\\d{1,2})\\.', m => { const tag = +m[1]; if (tag < 1 || tag > 31) return false; let d = new Date(heute.getFullYear(), heute.getMonth(), tag); if (d < heute || d.getDate() !== tag) d = new Date(heute.getFullYear(), heute.getMonth() + 1, tag); datum = d; });

    // „Freitag abend“ ohne Uhrzeit bekommt eine übliche Uhrzeit
    if (!zeit && lage && datum) zeit = { fr: '08:00', mo: '08:00', vo: '10:00', mi: '12:00', na: '15:00', ab: '18:00' }[lage.slice(0, 2)] || '';
    if (/^nacht/.test(lage) && zeit === '15:00') zeit = '';
    if (zeit && !datum) { const jm = jetzt.getHours() * 60 + jetzt.getMinutes(); datum = plus(+zeit.slice(0, 2) * 60 + +zeit.slice(3) <= jm ? 1 : 0); }
    if (ende && ende <= zeit) ende = '';

    let text = t.replace(/\s+/g, ' ').replace(/\s+([,.!?])/g, '$1').replace(/^[\s,.:;–-]+|[\s,.:;–-]+$/g, '').replace(/^(?:um|am|an|den|dann|daran|dran|noch|zu(?:m|r)?) (?=\S)/i, '').trim();
    text = text.replace(/^(?:einen |eine |ein )?(?:termin|aufgabe)(?: (?:beim|bei der|bei|für|zum|zur|mit)(?= )|:)? /i, m => /beim|bei|mit/i.test(m) ? m : '').trim() || (eingabe.trim());
    return { text: text ? text[0].toUpperCase() + text.slice(1) : '', datum: datum ? iso(datum) : '', zeit, ende, art: zeit ? 'termin' : 'aufgabe' };
  };
})();
if (typeof module !== 'undefined') module.exports = verstehen;
