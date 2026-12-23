/* Gewohnheiten: rechnet Serien und Quoten. Laptop und Handy benutzen dieselbe Datei, damit beide dasselbe zeigen. */
const Gewohnheit = (() => {
  const von = s => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t, 12); }; // mittags, damit die Zeitumstellung nichts verschiebt
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const plus = (s, n) => { const d = von(s); d.setDate(d.getDate() + n); return iso(d); };
  const montag = s => plus(s, -((von(s).getDay() + 6) % 7));
  const oft = n => n === 7 ? 'jeden Tag' : `${n}-mal pro Woche`;

  // Bei „jeden Tag“ zählt die Serie Tage, sonst Wochen, in denen das Ziel erreicht war. Ein freier Tag je Woche ist erlaubt und bricht nichts.
  function werte(g, heute) {
    const tage = new Set(g.tage), taeglich = g.ziel === 7, schritt = taeglich ? 1 : 7; let gut = tage;
    if (!taeglich) { const n = {}; for (const d of tage) { const m = montag(d); n[m] = (n[m] || 0) + 1; } gut = new Set(Object.keys(n).filter(m => n[m] >= g.ziel)); }
    const lauf = (d, richtung) => { // zählt ab d, solange es weitergeht
      let n = 0, frei = new Set(), pausen = 0, offen = 0; // zwei freie Tage hintereinander oder zwei in einer Woche beenden die Serie
      for (;; d = plus(d, richtung * schritt)) { if (gut.has(d)) { n++; pausen += offen; offen = 0; } else { const w = montag(d); if (!taeglich || offen || frei.has(w)) break; frei.add(w); offen = 1; } }
      return { n, pausen };
    };
    let d = taeglich ? heute : montag(heute); if (!gut.has(d)) d = plus(d, -schritt); // heute ist noch Zeit, das bricht keine Serie
    const jetzt = gut.size ? lauf(d, -1) : { n: 0, pausen: 0 }, serie = jetzt.n; let beste = serie; for (const s of gut) beste = Math.max(beste, lauf(s, 1).n);
    const start = [g.seit, ...g.tage].sort()[0], mo = montag(heute);
    return { serie, beste, pausen: jetzt.pausen, gesamt: tage.size, start, moeglich: Math.round((von(heute) - von(start)) / 864e5) + 1, woche: [...tage].filter(t => t >= mo && t <= heute).length, heute: tage.has(heute) };
  }
  const serienText = (g, w) => { const e = g.ziel === 7 ? ['Tag', 'Tage'] : ['Woche', 'Wochen']; return w.serie ? `${w.serie} ${w.serie === 1 ? e[0] : e[1]} in Folge` : ''; };
  return { werte, plus, montag, oft, serienText };
})();
