/* Die Berglandschaft: Himmel nach Uhrzeit, Weg zum Gipfel = Lernfortschritt */
const RUHIG = matchMedia('(prefers-reduced-motion:reduce)').matches;
const Szene = (() => {
  let still = false, weiter = null, neige = () => { }; // weiter setzt bewegen(), sobald etwas läuft
  const url = new URLSearchParams(location.search);
  // Hell oder dunkel: am Handy gibt die Claude-App es vor, am Laptop der Knopf oben rechts
  const wunsch = () => { const t = document.documentElement.dataset.theme; if (t) return t === 'dark' ? 'dunkel' : 'hell'; try { return localStorage.licht; } catch { return undefined; } };
  const jetzt = () => { const d = new Date(); const h = url.get('stunde'); return h == null ? d.getHours() + d.getMinutes() / 60 : +h; };
  // Frühling: 0 bis Mitte Februar, 1 ab dem Prüfungstag. Dazwischen wird das Tal langsam grün.
  const datum = () => url.get('tag') ? new Date(url.get('tag') + 'T12:00') : new Date();
  const monat = () => datum().getMonth() + 1;
  const fruehling = () => { const d = datum(), j = d.getFullYear(), m = monat(); if (m > 10) return 0; const a = new Date(j, 1, 15), b = new Date(j, 3, 20); return Math.max(0, Math.min(1, (d - a) / (b - a))); };
  const misch = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

  // Sonnenauf- und -untergang für Oberbayern, auf ein paar Minuten genau
  function sonne() {
    const d = new Date(), tag = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
    const b = 2 * Math.PI * (tag - 81) / 364, zg = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
    const dek = 23.45 * Math.sin(b) * Math.PI / 180, br = 47.9 * Math.PI / 180;
    const w = Math.acos((Math.sin(-0.0145) - Math.sin(br) * Math.sin(dek)) / (Math.cos(br) * Math.cos(dek))) * 12 / Math.PI;
    const mittag = 12 - zg / 60 - 11.45 / 15 - d.getTimezoneOffset() / 60;
    return { auf: mittag - w, unter: mittag + w };
  }
  function phase() {
    const h = jetzt(), s = sonne();
    if (h < s.auf - .7 || h > s.unter + 1) return 'nacht';
    if (h < s.auf + 1.2) return 'morgen';
    if (h > s.unter - 1) return 'abend';
    return 'tag';
  }
  const FARBEN = {
    morgen: { h1: '#9fc7ea', h2: '#ffd8b8', h3: '#fff0d6', ink: '#12303f', fern: '#d3c3d6', mitte: '#a9a5cb', berg: '#8b90bd', schatten: '#666f9f', schnee: '#fff4ea', wald: '#2f5f6d', wald2: '#1f4756', huegel: '#4e9a83', huegelW: '#f3ece9', gestirn: '#ffcf70' },
    tag: { h1: '#83cdf0', h2: '#cfeef5', h3: '#fff6e0', ink: '#0c2c3a', fern: '#b4dbe8', mitte: '#86bcd2', berg: '#6f9fbe', schatten: '#4d7d9f', schnee: '#ffffff', wald: '#1f6f6c', wald2: '#125450', huegel: '#46a981', huegelW: '#eef7fa', gestirn: '#ffd35c' },
    abend: { h1: '#2b2c66', h2: '#b05a80', h3: '#ffa871', ink: '#ffffff', fern: '#c9788c', mitte: '#8d5a88', berg: '#6f4f86', schatten: '#4c3a70', schnee: '#ffd9c7', wald: '#35295c', wald2: '#241c47', huegel: '#3d5a6b', huegelW: '#b697bd', gestirn: '#ffd08a' },
    nacht: { h1: '#0b1838', h2: '#1f3d6e', h3: '#4a6d9d', ink: '#ffffff', fern: '#335583', mitte: '#284770', berg: '#35588a', schatten: '#1f3b66', schnee: '#cfe0f4', wald: '#13294a', wald2: '#0b1b34', huegel: '#214a5c', huegelW: '#5f80a8', gestirn: '#fdf3d0' },
  };
  const y = v => 400 + (v - 180) * .667;
  const druck = p => p.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (m, a, b) => `${a} ${y(+b).toFixed(1)}`);
  const BERG = 'M380 830 C560 720 640 610 720 545 C780 500 820 470 860 420 C930 330 1000 270 1060 215 L1120 180 L1165 222 C1230 290 1290 330 1340 410 C1400 500 1500 640 1720 830 Z';
  const SCHATTEN = 'M1120 180 L1165 222 C1230 290 1290 330 1340 410 C1400 500 1500 640 1720 830 L1210 830 C1250 690 1140 610 1190 505 C1215 430 1120 365 1138 290 C1144 250 1126 215 1120 180 Z';
  const SCHNEE = 'M1120 180 L1060 215 C1020 250 985 285 938 330 L972 326 L996 304 L1022 352 L1058 312 L1084 372 L1116 320 L1142 384 L1172 322 L1210 360 L1230 322 L1282 352 C1240 298 1195 255 1165 222 Z';
  const WEG = 'M232 818 C330 838 430 812 530 780 C640 745 700 712 790 708 C890 704 940 668 885 634 C835 603 775 585 850 552 C930 518 1040 552 1066 498 C1086 452 958 446 986 398 C1012 352 1112 382 1106 322 C1102 282 1086 250 1118 188';
  const tanne = (x, h, g, f) => `<path fill="var(${f})" d="M${x} ${g - h}l${h * .2} ${h * .38}h${-h * .08}l${h * .16} ${h * .3}h${-h * .09}l${h * .14} ${h * .32}h${-h * .66}l${h * .14} ${-h * .32}h${-h * .09}l${h * .16} ${-h * .3}h${-h * .08}z"/>`;
  let zufall = 7; const z = () => (zufall = (zufall * 16807) % 2147483647) / 2147483647;
  const svg = document.querySelector('#szene'), kopf = document.querySelector('#berg');
  let weg, laenge, pos = 0, ziel = 0, lauf = 0, wetterCode = null, wind = 0;
  const LAGER = [.17, .345, .515, .69, .86];
  // Vorberg: Auf seinem Rücken läuft der erste Teil des Wegs, sonst hingen Weg und Zelte in der Luft
  const VORBERG = 'M250 832 C340 846 430 822 530 790 C640 755 700 722 790 718 C880 714 930 690 930 660 C990 706 1080 742 1190 776 C1300 808 1400 822 1500 842 L1500 900 L250 900 Z';
  const VORSCHATTEN = 'M930 660 C990 706 1080 742 1190 776 C1300 808 1400 822 1500 842 L1500 900 L1010 900 C1030 840 930 800 960 740 C972 712 946 690 930 660 Z';
  // Echte Mondphase: 0 Neumond, .5 Vollmond
  const mond = () => { const p = ((datum() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588) % 1; return p < 0 ? p + 1 : p; };
  const mondform = r => { const p = mond(), k = Math.cos(2 * Math.PI * p), zu = p < .5; return `M0 ${-r}A${r} ${r} 0 0 ${zu ? 1 : 0} 0 ${r}A${Math.abs(k * r).toFixed(1)} ${r} 0 0 ${(k > 0) === zu ? 0 : 1} 0 ${-r}Z`; };

  function bauen() {
    const sterne = Array.from({ length: 140 }, () => { const x = z() * 2840 - 620, yy = z() * 560; return x < 760 && yy > 150 && yy < 500 ? '' : `<circle class="stern" cx="${x}" cy="${yy}" r="${.8 + z() * 1.7}" style="animation-delay:${-z() * 4}s"/>`; }).join('');
    const wolke = (x, yy, s, d) => `<g transform="translate(${x} ${yy}) scale(${s})"><g class="wolke" style="animation-delay:${d}s"><g data-spiel="wolke"><path d="M-4 42c-30 0-36-36-8-40C-10-22 26-40 50-14 66-34 108-24 106 4c30 0 32 38 4 38z"/><path d="M-20 32c8 8 20 10 30 10h100c12 0 20-6 22-14-30 10-110 12-152 4z" fill="#8fb2cc" opacity=".35"/></g></g></g>`;
    let hinten = '', vorn = '';
    for (let i = -15; i < 56; i++) { const x = i * 40 + z() * 26; if ((x > 84 && x < 270) || (x > 340 && x < 940)) continue; hinten += tanne(x, 34 + z() * 30, 806 + 14 * Math.sin(x / 190), '--wald'); }
    for (const [x, h] of [[-90, 104], [-190, 158], [-300, 120], [-420, 166], [-540, 128], [1710, 150], [1820, 112], [1950, 164], [2080, 124], [2180, 158], [28, 150], [92, 118], [150, 86], [1330, 96], [1402, 140], [1478, 108], [1546, 168], [1608, 130]]) vorn += tanne(x, h, 956, '--wald2');
    const blumen = Array.from({ length: 46 }, (_, i) => { const x = 330 + z() * 1240, g = 838 + z() * 70, f = ['#ffd35c', '#ff8fb0', '#ffffff', '#b79bff'][i % 4]; return `<g class="blume" data-ab="${(.25 + z() * .7).toFixed(2)}" transform="translate(${x.toFixed(0)} ${g.toFixed(0)}) scale(${(.8 + z() * .7).toFixed(2)})"><path d="M0 0V-13" stroke="#2f8f63" stroke-width="2.500"/><g fill="${f}"><circle cx="-4" cy="-15" r="3.600"/><circle cx="4" cy="-15" r="3.600"/><circle cy="-19" r="3.600"/><circle cy="-11" r="3.600"/></g><circle cy="-15" r="2.400" fill="#f0a030"/></g>`; }).join('');
    svg.innerHTML = `
<defs>
 <linearGradient id="himmel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--h1)"/><stop offset=".62" style="stop-color:var(--h2)"/><stop offset="1" style="stop-color:var(--h3)"/></linearGradient>
 <linearGradient id="hanglicht" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".55" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
 <linearGradient id="dunst" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--h3)" stop-opacity="0"/><stop offset="1" style="stop-color:var(--h3)" stop-opacity=".38"/></linearGradient>
 <radialGradient id="schein"><stop offset="0" style="stop-color:var(--gestirn)" stop-opacity=".55"/><stop offset="1" style="stop-color:var(--gestirn)" stop-opacity="0"/></radialGradient>
</defs>
<rect x="-620" y="-700" width="2840" height="720" style="fill:var(--h1)"/><rect x="-620" width="2840" height="960" fill="url(#himmel)"/>
<g id="sterne" fill="#fff">${sterne}</g>
<g id="gestirn"><circle r="150" fill="url(#schein)"/><g data-spiel="gestirn"><circle id="scheibe" r="44" fill="var(--gestirn)"/><g id="krater"><path fill="var(--gestirn)" d="${mondform(44)}"/><g fill="#d9c995" opacity=".55"><circle cx="-13" cy="-9" r="8"/><circle cx="14" cy="12" r="11"/><circle cx="10" cy="-19" r="5"/><circle cx="-16" cy="17" r="5"/></g></g></g></g>
<g id="schnuppe" opacity="0"><path d="M0 0L-120 -46" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/><circle r="4" fill="#fff"/></g>
<g class="lage" data-t="6"><g fill="#fff" id="wolken" opacity=".8">${wolke(120, 560, 1.2, -20)}${wolke(720, 330, .9, -55)}${wolke(1330, 420, 1.35, -8)}${wolke(-380, 470, 1, -33)}${wolke(1850, 520, 1.1, -62)}</g></g>
<g class="lage" data-t="5"><path class="hoch" style="animation-delay:.1s" fill="var(--fern)" d="M-620 760 L-500 696 L-380 726 L-250 648 L-140 716 L-60 740 L70 690 L160 716 L300 632 L420 700 L540 652 L680 712 L820 640 L980 700 L1120 640 L1290 690 L1420 612 L1540 676 L1660 640 L1780 694 L1900 632 L2040 702 L2220 650 L2220 900 L-620 900Z"/></g>
<g class="lage" data-t="10"><path class="hoch" style="animation-delay:.22s" fill="var(--mitte)" d="M-620 770 C-480 720 -380 790 -250 760 C-160 742 -120 806 -60 800 C60 752 110 732 210 742 C330 754 380 690 480 712 C600 738 700 770 820 742 C1000 700 1260 760 1390 688 C1470 648 1560 720 1660 700 C1760 684 1860 760 1980 722 C2060 698 2140 744 2220 720 L2220 900 L-620 900Z"/><g id="dorf" fill="#ffd56b">${[[-210, 772], [-196, 778], [-178, 770], [296, 764], [309, 758], [322, 766], [338, 757], [352, 765], [369, 760], [1576, 726], [1590, 732], [1606, 725], [1846, 758], [1860, 764]].map(([a, b], i) => `<rect class="licht" style="animation-delay:${-i * .9}s" x="${a}" y="${b}" width="6" height="6" rx="1.5"/>`).join('')}</g></g>
<g class="lage" data-t="16"><g class="hoch" style="animation-delay:.34s">
 <path fill="var(--berg)" d="${druck(BERG)}"/><path fill="url(#hanglicht)" d="${druck(BERG)}"/><path fill="var(--schatten)" d="${druck(SCHATTEN)}"/><path fill="var(--schnee)" d="${druck(SCHNEE)}"/>
 <path fill="var(--schatten)" opacity=".45" d="${druck('M720 545 C780 590 760 640 820 690 C780 660 700 640 640 700 C660 640 690 590 720 545Z M860 420 C900 470 880 520 930 560 C890 540 850 530 800 580 C820 520 840 470 860 420Z')}"/>
 <path fill="#fff" opacity=".1" d="${druck('M1050 250 C1000 330 950 400 965 470 C975 520 930 560 945 640 C905 590 915 530 905 480 C895 420 960 330 1050 250Z M1100 340 C1080 420 1120 470 1090 560 C1075 610 1110 660 1100 740 C1060 680 1050 620 1060 560 C1072 480 1050 420 1100 340Z')}"/>
 <path fill="url(#dunst)" d="${druck('M560 720 C640 610 640 610 720 545 L1420 545 C1500 640 1600 730 1720 830 L380 830 Z')}"/>
 <path fill="var(--vor)" d="${druck(VORBERG)}"/><path fill="var(--schatten)" opacity=".3" d="${druck(VORSCHATTEN)}"/><path fill="url(#hanglicht)" opacity=".6" d="${druck(VORBERG)}"/>
 </g></g>
<g class="lage" data-t="20"><g class="hoch" style="animation-delay:.46s">${hinten}</g></g>
<g class="lage" data-t="24"><g class="hoch" style="animation-delay:.56s">
 <path fill="var(--huegel)" d="M-620 806 C-440 784 -240 850 -60 824 C120 782 330 806 560 826 C820 850 1180 836 1660 790 C1840 772 2020 806 2220 784 L2220 1240 L-620 1240Z"/>
 <path fill="url(#hanglicht)" opacity=".5" d="M-620 806 C-440 784 -240 850 -60 824 C120 782 330 806 560 826 C820 850 1180 836 1660 790 C1840 772 2020 806 2220 784 L2220 1240 L-620 1240Z"/>
 <g fill="none" stroke="var(--schatten)" stroke-width="5" stroke-linecap="round" opacity=".16"><path d="M430 872c90 14 170 12 250 0M760 892c120 12 240 8 330-8M1180 868c90 6 170-2 240-14M260 906c60 10 120 10 170 4"/></g>
 <g id="reh" data-spiel="reh" transform="translate(1176 872)"><rect x="-50" y="-92" width="104" height="98" fill="transparent"/><g class="rehkoerper"><ellipse cy="2" rx="34" ry="4" fill="var(--schatten)" opacity=".3"/><g stroke="#6d452d" stroke-width="4.200" stroke-linecap="round" fill="none"><path d="M-20 -28L-22 -14L-20 0M18 -28L17 -14L19 0"/><path stroke="#8a5a3c" d="M-13 -28L-12 -14L-14 0M11 -28L12 -14L10 0"/></g><path fill="#96643f" d="M-28 -36C-26 -48 -10 -47 4 -46C14 -46 20 -48 24 -42C27 -32 20 -24 10 -24H-16C-26 -24 -30 -28 -28 -36Z"/><path d="M-27 -41l-6 5" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path fill="#fff" opacity=".25" d="M-16 -25h26c4 0 7-2 9-4c-12 2-26 2-38 0c0 2 1 4 3 4z"/><g class="rehkopf"><path fill="#96643f" d="M12 -38L22 -62C24 -69 32 -70 36 -65L45 -60C47 -58 46 -54 42 -54L32 -53L25 -34Z"/><path fill="#7d5234" d="M24 -65C16 -70 12 -70 10 -68C13 -63 18 -61 24 -61Z"/><path d="M28 -67C27 -76 22 -80 18 -82M25 -76L30 -82M33 -67C36 -76 41 -78 46 -79M37 -74L36 -82" stroke="#5a3a26" stroke-width="2.600" stroke-linecap="round" fill="none"/><circle cx="35" cy="-61" r="1.900" fill="#1c1208"/><circle cx="45" cy="-58" r="1.800" fill="#1c1208"/></g></g></g>
 <g id="schneemann" data-spiel="schneemann" transform="translate(352 906) scale(1.12)"><ellipse cy="2" rx="26" ry="5" fill="var(--schatten)" opacity=".3"/><circle cy="-13" r="17" fill="#fff"/><circle cy="-39" r="12" fill="#fff"/><path d="M10 -13a17 17 0 0 1-20 16a17 17 0 0 0 26-22z" fill="#b9cfe2" opacity=".7"/><circle cx="-4" cy="-41" r="1.700" fill="#1c2b45"/><circle cx="5" cy="-41" r="1.700" fill="#1c2b45"/><path d="M1 -38l13 3l-13 2z" fill="#ff8a3c"/><path d="M-12 -30q12 7 24 0" stroke="#e4492b" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M12 -31l5 14" stroke="#e4492b" stroke-width="4.500" stroke-linecap="round"/><g class="hut"><path d="M-14 -49h28" stroke="#1c2b45" stroke-width="4" stroke-linecap="round"/><path d="M-9 -50v-15h18v15z" fill="#1c2b45"/><path d="M-9 -53h18" stroke="#ffb03b" stroke-width="3"/></g><path d="M-15 -20l-16 -10M15 -20l15 -12" stroke="#5a3a26" stroke-width="2.600" stroke-linecap="round"/></g>
 <g id="huette" data-spiel="huette" transform="translate(-92 -2)"><ellipse id="huettenschein" cx="216" cy="826" rx="86" ry="16" fill="#ffd56b" opacity="0"/><path fill="#7a4a35" d="M196 776h78v44h-78z"/><path fill="#5c3527" d="M244 776h30v44h-30z"/><path fill="var(--dach)" d="M184 780l51-40 51 40-8 7-43-33-43 33z"/><path fill="#5c3527" d="M256 742h11v18h-11z"/><rect id="fenster" x="206" y="790" width="20" height="16" rx="2"/><path d="M216 790v16M206 798h20" stroke="#5c3527" stroke-width="2"/><path fill="#3d2219" d="M249 794h15v26h-15z"/><g stroke="#5c3527" stroke-width="1.500" opacity=".5"><path d="M196 786h48M196 812h48"/></g><g id="kette">${[190, 202, 214, 226, 238, 250, 262, 274].map((a, i) => `<circle class="birne" style="animation-delay:${-i * .37}s" cx="${a + 4}" cy="${782 - (i < 4 ? i : 7 - i) * 8.500 + 5}" r="2.700" fill="${['#ffd35c', '#ff6a45', '#7fe0c0', '#ff9ec4'][i % 4]}"/>`).join('')}</g>
 <circle class="rauch" cx="262" cy="734" r="8" fill="#fff"/><circle class="rauch" style="animation-delay:1.7s" cx="262" cy="734" r="8" fill="#fff"/><circle class="rauch" style="animation-delay:3.3s" cx="262" cy="734" r="8" fill="#fff"/></g></g></g>
<g class="lage" data-t="16"><g class="hoch" style="animation-delay:.34s">
 <g fill="none" stroke-linecap="round" stroke-linejoin="round"><path stroke="var(--schatten)" stroke-width="17" opacity=".34" transform="translate(0 6)" d="${druck(WEG)}"/><path stroke="var(--schnee)" stroke-width="15" opacity=".3" d="${druck(WEG)}"/></g>
 <g>${[[598, 60, 846], [630, 46, 842], [664, 34, 838], [836, 56, 840], [868, 42, 836], [1012, 40, 806], [936, 50, 838]].map(([a, h, g]) => tanne(a, h, g, '--wald')).join('')}</g>
 <path id="wegleer" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 13" d="${druck(WEG)}"/>
 <clipPath id="imschnee"><path d="${druck(SCHNEE)}"/></clipPath><path clip-path="url(#imschnee)" fill="none" stroke="var(--schatten)" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 13" d="${druck(WEG)}"/>
 <path id="weg" fill="none" stroke="#ffb03b" stroke-width="8" stroke-linecap="round" d="${druck(WEG)}"/>
 <g id="lager"></g>
 <g id="fahne" data-spiel="fahne" transform="translate(1120 ${y(180)})"><rect x="-16" y="-76" width="88" height="84" fill="transparent"/><path d="M0 2V-66" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path id="tuch" fill="#ff6a45"/></g>
 <g id="wanderer" data-spiel="wanderer"><rect x="-30" y="-76" width="60" height="82" fill="transparent"/><g class="figur"><g transform="translate(0 -2)">
  <path class="bein" d="M-3 -19V0h6" fill="none" stroke="#1c2b45" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><path class="bein b" d="M3 -19V0h6" fill="none" stroke="#2c4066" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
  <g class="atmet"><rect x="-19" y="-44" width="14" height="24" rx="6" fill="#ffb03b"/><rect x="-19" y="-48" width="14" height="7" rx="3.5" fill="#1f8f8f"/><rect x="-8" y="-45" width="17" height="28" rx="8" fill="#e4492b"/><circle cx="2" cy="-54" r="9" fill="#ffd9b8"/><path d="M-8 -56c0-13 20-13 20 0z" fill="#1c2b45"/><path d="M3 -36l13 9" stroke="#e4492b" stroke-width="5.5" stroke-linecap="round"/><path d="M17 -33l5 33" stroke="#7a4a35" stroke-width="3" stroke-linecap="round"/></g></g></g></g>
</g></g>
<g class="lage" data-t="28"><g id="blumen">${blumen}</g></g>
<g class="lage" data-t="34" id="vorn"><g class="hoch" style="animation-delay:.7s">${vorn}</g></g>
<g id="nebel" fill="#fff"><rect x="-900" y="520" width="3300" height="70" rx="35"/><rect x="-700" y="620" width="3200" height="90" rx="45"/><rect x="-1000" y="730" width="3400" height="80" rx="40"/></g>
<g class="vogel" id="voegel" fill="none" stroke="var(--schatten)" stroke-width="3" stroke-linecap="round"><path d="M0 420q9-10 18 0q9-10 18 0"/><path d="M52 440q8-9 16 0q8-9 16 0"/><path d="M30 462q7-8 14 0q7-8 14 0"/></g>
<g id="gipfeltext" class="lage" data-t="16"></g>`;
    weg = svg.querySelector('#weg'); laenge = weg.getTotalLength();
    weg.style.strokeDasharray = laenge; weg.style.strokeDashoffset = laenge;
    svg.querySelector('#lager').innerHTML = LAGER.map((p, i) => { const q = weg.getPointAtLength(laenge * p); return `<g class="lagerplatz" data-lager="${i}" data-p="${p}" transform="translate(${q.x} ${q.y - 3})"><circle cy="-12" r="34" fill="transparent"/><path fill="var(--schatten)" opacity=".4" d="M-26 4C-14 11 26 12 44 4C30 1 -14 1 -26 4Z"/><path fill="var(--schnee)" opacity=".85" d="M-25 3C-16 -3 -4 -3 6 -3C22 -3 34 -2 42 3C28 7 -12 7 -25 3Z"/><g class="glut"><circle cx="25" cy="-9" r="30" fill="#ffb03b" opacity=".28"/></g><g class="zelt"><path d="M-21 2L0 -30L21 2z" fill="#fff"/><path d="M0 -30L21 2H7z" fill="#c9d6e2"/><path class="tuer" d="M-8 2L0 -15L8 2z" fill="#8aa0ad"/><path d="M0 -30V-37" stroke="#ffb03b" stroke-width="2.500" stroke-linecap="round"/><path d="M0 -37l9 3l-9 3z" fill="#ff6a45"/></g><g class="flamme" transform="translate(27 0)"><path d="M-9 0L9 -4M9 0L-9 -4" stroke="#5a3524" stroke-width="4" stroke-linecap="round"/><path class="zunge" fill="#ff7a3c" d="M-8 -3C-11 -13 -2 -16 -2 -25C6 -19 10 -12 8 -3z"/><path class="zunge b" fill="#ffd35c" d="M-4 -3C-6 -9 0 -11 0 -17C4 -12 6 -8 4 -3z"/></g></g>`; }).join('');
    stelle(0);
  }
  function stelle(p) {
    pos = p; const q = weg.getPointAtLength(laenge * p), r = weg.getPointAtLength(Math.min(laenge, laenge * p + 4));
    svg.querySelector('#wanderer').setAttribute('transform', `translate(${q.x} ${q.y - 2}) scale(${r.x < q.x - .3 ? -1.12 : 1.12} 1.12)`);
    weg.style.strokeDashoffset = laenge * (1 - p); weg.style.opacity = p > .02 ? 1 : 0;
    svg.querySelectorAll('.lagerplatz').forEach(l => l.querySelector('.tuer').setAttribute('fill', p >= +l.dataset.p ? '#ffb03b' : '#8aa0ad'));
  }
  function geheZu(p, dauer) {
    ziel = Math.max(0, Math.min(1, p)); cancelAnimationFrame(lauf);
    const von = pos; if (Math.abs(von - ziel) < 1e-4) return stelle(ziel);
    if (RUHIG || document.hidden) return stelle(ziel);
    const w = svg.querySelector('#wanderer'), t0 = performance.now(); dauer = dauer || 900 + Math.abs(ziel - von) * 9000;
    w.classList.add('geht');
    (function tick(t) { const k = Math.min(1, Math.max(0, (t - t0) / dauer)), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; stelle(von + (ziel - von) * e); if (k < 1) lauf = requestAnimationFrame(tick); else w.classList.remove('geht'); })(t0);
  }
  function himmel(wahl) {
    const p = phase(), f = FARBEN[p], kalt = [11, 12, 1, 2, 3, 4].includes(monat()), gruen = kalt ? fruehling() : 1, winter = gruen < .4, st = kopf.style;
    const art = wetterCode === null ? '' : wetterCode >= 95 ? 'gewitter' : wetterCode >= 85 || (wetterCode >= 71 && wetterCode <= 77) ? 'schnee' : wetterCode >= 51 ? 'regen' : wetterCode >= 45 ? 'nebel' : wetterCode === 3 ? 'wolken' : wetterCode === 0 ? 'klar' : 'heiter';
    for (const k in f) st.setProperty('--' + (k === 'ink' ? 'himmel-ink' : k), f[k]);
    st.setProperty('--vor', misch(misch(f.berg, f.huegelW, .42), misch(f.berg, f.huegel, .62), gruen)); kopf.dataset.phase = p; kopf.dataset.winter = winter ? 1 : 0;
    for (const [q, an] of [['#dorf', p === 'nacht' || p === 'abend'], ['#schneemann', winter], ['#kette', [12, 1].includes(monat())]]) svg.querySelector(q).style.display = an ? '' : 'none';
    st.setProperty('--huegel', misch(f.huegelW, monat() >= 9 && monat() <= 10 ? misch(f.huegel, '#c98a3a', .45) : f.huegel, gruen));
    svg.querySelectorAll('.blume').forEach(b => { b.style.display = gruen > +b.dataset.ab && monat() < 10 ? '' : 'none'; });
    svg.querySelector('#nebel').style.opacity = art === 'nebel' ? (p === 'nacht' ? .16 : .42) : 0;
    st.setProperty('--dach', winter ? (p === 'nacht' ? '#dbe8f6' : '#ffffff') : '#a34a32');
    svg.querySelector('#sterne').style.opacity = p === 'nacht' ? 1 : p === 'abend' ? .35 : 0;
    svg.querySelector('#krater').style.opacity = p === 'nacht' ? 1 : 0; svg.querySelector('#scheibe').style.opacity = p === 'nacht' ? .16 : 1; svg.querySelector('#huettenschein').style.opacity = p === 'nacht' || p === 'abend' ? .3 : 0;
    svg.querySelector('#wolken').style.opacity = (p === 'nacht' ? .13 : p === 'abend' ? .3 : .85) * ({ klar: .15, heiter: .8, '': 1 }[art] ?? 1.15);
    if (['regen', 'gewitter', 'wolken', 'schnee', 'nebel'].includes(art)) svg.querySelector('#sterne').style.opacity = p === 'nacht' ? .3 : 0;
    svg.querySelector('#gestirn').style.opacity = ['regen', 'gewitter', 'schnee'].includes(art) ? .25 : art === 'wolken' || art === 'nebel' ? .55 : 1;
    svg.querySelector('#voegel').style.display = p === 'nacht' || art === 'regen' || art === 'gewitter' ? 'none' : '';
    svg.querySelector('#fenster').setAttribute('fill', p === 'nacht' || p === 'abend' ? '#ffd56b' : '#bfe3ee');
    const s = sonne(), h = jetzt();
    let k = p === 'nacht' ? ((h - s.unter + 24) % 24) / (24 - (s.unter - s.auf)) : (h - s.auf) / (s.unter - s.auf);
    k = Math.max(.02, Math.min(.98, k));
    svg.querySelector('#gestirn').setAttribute('transform', `translate(${860 + k * 760} ${640 - Math.sin(k * Math.PI) * 235})`);
    document.documentElement.dataset.licht = wahl === 'hell' || wahl === 'dunkel' ? wahl : p === 'nacht' ? 'dunkel' : 'hell';
    return p;
  }
  let textgroesse = 1, gText = null;
  function gipfeltext(a, b) {
    gText = [a, b];
    const t = svg.querySelector('#gipfeltext');
    t.innerHTML = `<g transform="translate(1194 ${y(180) - 46}) scale(${textgroesse.toFixed(3)})" fill="var(--himmel-ink)" font-family="Segoe UI Variable Display,Segoe UI,sans-serif"><text font-size="34" font-weight="700" letter-spacing="-.6"></text><text y="28" font-size="20"></text></g>`;
    const [x1, x2] = t.querySelectorAll('text'); x1.textContent = a; x2.textContent = b;
  }
  // Dauerbewegung: Fahne, Schnee, Tiefe bei Mausbewegung. Pausiert, wenn der Berg nicht zu sehen ist.
  function bewegen() {
    const tuch = svg.querySelector('#tuch'), lagen = [...svg.querySelectorAll('.lage')], c = document.querySelector('#luft'), g = c.getContext('2d');
    weiter = () => requestAnimationFrame(bild); let mx = 0, my = 0, ax = 0, ay = 0, sichtbar = true, b = 0, hh = 0, flocken = [], art = '', blitz = 0;
    const fahne = t => { let o = '', u = ''; for (let i = 0; i <= 8; i++) { const x = i * 7, w = Math.sin(t / 260 - i * .75) * i * .75; o += `${i ? 'L' : 'M'}${x} ${-64 + w} `; u = `L${x} ${-32 + w} ` + u; } tuch.setAttribute('d', o + u + 'Z'); };
    fahne(0); if (RUHIG) return;
    const groesse = () => { const r = devicePixelRatio || 1; b = c.clientWidth; hh = c.clientHeight; c.width = b * r; c.height = hh * r; g.setTransform(r, 0, 0, r, 0, 0); };
    const groessenWaechter = new ResizeObserver(groesse); groessenWaechter.observe(c); groesse();
    const mische = () => { // ohne Wetterdaten schneit es im Winter ein wenig, sonst zählt, was draußen wirklich ist
      const c = wetterCode, neu = c === null ? ([12, 1, 2].includes(monat()) ? 'schnee' : '') : c >= 95 ? 'gewitter' : (c >= 71 && c <= 77) || c >= 85 ? 'schnee' : c >= 51 ? 'regen' : '';
      if (neu === art) return; art = neu; const n = art === 'schnee' ? 110 : art ? 150 : 0;
      flocken = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.4, v: art === 'schnee' ? .00035 + Math.random() * .0007 : .011 + Math.random() * .006, s: Math.random() * 6 }));
    };
    neige = (x, y) => { mx = x; my = y; }; kopf.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
    const sichtWaechter = new IntersectionObserver(e => { const war = sichtbar; sichtbar = e[0].isIntersecting; if (sichtbar && !war) requestAnimationFrame(bild); }); sichtWaechter.observe(kopf);
    function bild(t) {
      if (!sichtbar || still) return;
      mische(); fahne(t * (1 + Math.min(40, wind) / 40)); ax += (mx - ax) * .05; ay += (my - ay) * .05;
      for (const l of lagen) l.style.transform = `translate(${(-ax * l.dataset.t).toFixed(2)}px,${(-ay * l.dataset.t * .35).toFixed(2)}px)`;
      g.clearRect(0, 0, b, hh);
      if (art === 'schnee') { g.fillStyle = 'rgba(255,255,255,.85)'; for (const f of flocken) { f.y += f.v; f.x += wind * .000012; if (f.y > 1.02 || f.x > 1.03) { f.y = f.x > 1.03 ? f.y : -.02; f.x = f.x > 1.03 ? -.02 : Math.random(); } const x = (f.x + Math.sin(t / 2600 + f.s) * .012 - ax * f.r * .02) * b; g.beginPath(); g.arc(x, f.y * hh, f.r, 0, 7); g.fill(); } }
      else if (art) {
        g.strokeStyle = 'rgba(205,228,248,.5)'; g.lineWidth = 1.4; const schr = .1 + wind * .006; g.beginPath(); for (const f of flocken) { f.y += f.v; f.x += f.v * schr; if (f.y > 1.03) { f.y = -.04; f.x = Math.random() * 1.1 - .1; } const x = f.x * b, yy = f.y * hh, l = 9 + f.r * 5; g.moveTo(x, yy); g.lineTo(x - l * schr, yy - l); } g.stroke();
        if (art === 'gewitter') { if (Math.random() < .0016) blitz = 1; if (blitz > .02) { g.fillStyle = `rgba(255,255,255,${blitz * .55})`; g.fillRect(0, 0, b, hh); blitz *= .86; } }
      }
      requestAnimationFrame(bild);
    }
    requestAnimationFrame(bild);
  }
  function rahmen() { if (!kopf.clientHeight) return; const v = kopf.clientWidth / kopf.clientHeight, schmal = v < 1.1, k = Math.max(0, Math.min(1, (kopf.clientHeight - 235) / 75)), voll = Math.min(2800, Math.max(1600, v * 650)), w = schmal ? 1180 : 1720 + (voll - 1720) * k, h = w / v, tief = 70 * (1 - k); // k: 0 schmaler Kopf, 1 ganze Landschaft
    kopf.classList.toggle('flach', k < .5);
    svg.setAttribute('viewBox', schmal ? `90 ${950 - h} ${w} ${h}` : `${(1600 - w) / 2} ${k < 1 ? 940 - tief - h : Math.min(940 - h, 292)} ${w} ${h}`); svg.querySelector('#gipfeltext').style.display = schmal ? 'none' : ''; textgroesse = Math.max(1, w / kopf.clientWidth * .94); if (gText) gipfeltext(...gText); }
  bauen(); himmel(wunsch()); setTimeout(() => document.documentElement.classList.add('bereit'), 2500); rahmen(); const rahmenWaechter = new ResizeObserver(rahmen); rahmenWaechter.observe(kopf); bewegen();
  /* Ein Lager pro Fach. Ist das Fach geschafft, brennt dort ein Feuer. */
  function lager(faecher) { svg.querySelectorAll('.lagerplatz').forEach((l, i) => { const f = faecher[i]; l.style.display = f ? '' : 'none'; if (!f) return; l.dataset.fach = f.nr; l.dataset.tipp = f.tipp; l.classList.toggle('brennt', f.fertig); }); }
  function wetter(code, w = 0) { if (url.get('wetter')) code = +url.get('wetter'); if (code === wetterCode && w === wind) return; wetterCode = code ?? null; wind = w; himmel(wunsch()); }
  function pause(an) { if (an === still) return; still = an; if (!an) weiter?.(); }
  return { himmel, geheZu, gipfeltext, phase, stunde: jetzt, lager, wetter, fruehling, pause, mondform, neige: (x, y) => neige(x, y) };
})();
