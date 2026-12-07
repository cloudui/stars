// The Sun, Earth and Moon: what the page says about a moment, and the text. The positions come from ephem.js.
// Pure: no DOM, no three.js, so it runs in Node for checking.
//
// Sources for the figures in the text (each checked against the model where the model can compute it):
//  - The months, the orbit's tilt (5.145 degrees), the 18.6-year and 8.85-year turns of the orbit: Meeus,
//    "Astronomical Algorithms" (1998), and NASA's Moon fact sheet.
//  - Eclipse counts, limits and records (7 minutes 32 seconds; 2 to 5 solar eclipses a year; the saros): Espenak
//    & Meeus, "Five Millennium Canon of Solar Eclipses" (NASA TP-2006-214141) and NASA's eclipse pages.
//  - The equilibrium tide (the Moon raises about 54 cm from low to high, the Sun about 25): standard, from the
//    tide-raising potential (see e.g. NOAA's "Our Restless Tides"). The Moon's retreat, 3.8 cm a year: lunar laser
//    ranging (Dickey et al. 1994; Williams & Boggs 2016). The lengthening day: Stephenson, Morrison & Hohenkerk (2016).
//  - Libration and the 59% of the Moon seen from Earth: Meeus, chapter 53.

import { at, seek, lunation, moonShadow, earthShadow, apsis, dateOf, jdOf, clamp, wrap180, RE_KM, RM, SYNODIC, AU_KM, JD_LO, JD_HI } from './ephem.js';

export { JD_LO, JD_HI, clamp };
export const W_LO = 0.4, W_HI = 420; // width of the view from outside, in Earth radii
export const DEG_LO = 0.6, DEG_HI = 12; // width of the view from Earth, in degrees
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const two = (n) => String(n).padStart(2, '0');
export const fmt = (n) => Math.round(n).toLocaleString('en-US');
export function dateText(jd, time = true) {
  const d = dateOf(jd);
  return `${d.d} ${MONTHS[d.m - 1]} ${d.y}${time ? `, ${two(d.h)}:${two(d.min)} UTC` : ''}`;
}
const span = (sec) => (sec >= 3600 ? `${Math.floor(sec / 3600)} h ${Math.round((sec % 3600) / 60)} min` : sec >= 90 ? `${Math.floor(sec / 60)} min ${two(Math.round(sec % 60) % 60)} s` : `${Math.round(sec)} s`);
const days = (d) => (Math.abs(d) < 1 ? `${Math.max(1, Math.round(Math.abs(d) * 24))} hour${Math.round(Math.abs(d) * 24) > 1 ? 's' : ''}` : `${Math.abs(d).toFixed(Math.abs(d) < 10 ? 1 : 0)} days`);

export function phaseName(elong) {
  const a = Math.abs(elong);
  if (a < 6) return 'New moon';
  if (a > 174) return 'Full moon';
  if (a > 84 && a < 96) return elong > 0 ? 'First quarter' : 'Last quarter';
  return `${elong > 0 ? 'Waxing' : 'Waning'} ${a < 90 ? 'crescent' : 'gibbous'}`;
}
const MEAN_KM = 384400;

/**
 * How the Moon is turned (ecliptic coordinates). Its spin is steady: the middle of the near side points at where
 * Earth would be if the Moon moved evenly. Its axis leans 1.54 degrees from upright on Earth's orbit plane, away
 * from the lean of its own orbit (Cassini's laws, 1693). `libLon`, `libLat`: where on the Moon Earth is overhead,
 * degrees east and north of the middle of the near side.
 */
export function moonTurn(s) {
  const R = Math.PI / 180, I = 1.5424 * R, O = s.node * R, L = (s.meanLon + 180) * R;
  const pole = [-Math.sin(I) * Math.sin(O), Math.sin(I) * Math.cos(O), Math.cos(I)];
  let g = [Math.cos(L), Math.sin(L), 0];
  const k = g[0] * pole[0] + g[1] * pole[1] + g[2] * pole[2];
  g = g.map((v, i) => v - pole[i] * k); const gl = Math.hypot(...g); g = g.map((v) => v / gl);
  const y = [pole[1] * g[2] - pole[2] * g[1], pole[2] * g[0] - pole[0] * g[2], pole[0] * g[1] - pole[1] * g[0]];
  const d = Math.hypot(...s.moon), e = s.moon.map((v) => -v / d), dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return { pole, g, libLon: Math.atan2(dt(e, y), dt(e, g)) / R, libLat: Math.asin(dt(e, pole)) / R };
}

/** Everything the page shows about one moment. */
export function moment(jd) {
  const s = at(jd);
  const lastNew = seek(jd + 1e-3, -1, (e) => e.kind === 'new'), nextNew = seek(jd, 1, (e) => e.kind === 'new'), nextFull = seek(jd, 1, (e) => e.kind === 'full');
  const ms = moonShadow(s), es = earthShadow(s);
  // The Moon's shadow on Earth, or Earth's on the Moon, right now.
  let solar = null, lunar = null;
  if (ms.ahead && ms.gamma < 1 + ms.pen) solar = !ms.hits ? 'partial' : ms.umbra > 0 ? 'total' : 'annular';
  if (es.behind && es.off - RM < es.pen) lunar = es.off + RM < es.umbra ? 'total' : es.off - RM < es.umbra ? 'partial' : 'penumbral';
  // The tide the two would raise on an Earth covered by deep water: low to high, meters.
  const hM = 0.358 * (MEAN_KM / s.distKm) ** 3, hS = 0.164 * (AU_KM / s.sunKm) ** 3;
  const tide = 1.5 * Math.sqrt(hM * hM + hS * hS + 2 * hM * hS * Math.cos(2 * s.elong * Math.PI / 180));
  return {
    ...s, ...moonTurn(s), name: phaseName(s.elong), age: lastNew ? jd - lastNew.jd : 0, lastNew, nextNew, nextFull,
    ms, es, solar, lunar, hM, hS, tide, tideMoon: 1.5 * hM, tideSun: 1.5 * hS,
    // Above or below Earth's orbit plane, km.
    heightKm: s.distKm * Math.sin(s.latM * Math.PI / 180),
  };
}

/** How long since new moon, or how soon the next one is when it is under a day off. */
function sinceNew(m) {
  const soon = m.nextNew ? m.nextNew.jd - m.jd : 99;
  if (Math.min(soon, m.lastNew ? m.age : 99) < 0.03) return 'within the hour of new moon';
  if (soon < 1) return `new moon in ${days(soon)}`;
  if (!m.lastNew) return '';
  return m.age < 1 ? `${days(m.age)} after new moon` : `${m.age.toFixed(1)} days after new moon`;
}
export function status(m) {
  return `${m.name} · ${Math.round(m.lit * 100)}% lit · ${fmt(m.distKm)} km away`;
}
const eclipseWords = (e) => (e.body === 'sun' ? `${e.type} eclipse of the Sun` : `${e.type === 'penumbral' ? 'faint (penumbral)' : e.type} eclipse of the Moon`);

export function vitals(m) {
  const peri = apsis(m.jd), apo = apsis(m.jd, true);
  const nearer = Math.abs(peri[0] - m.jd) < Math.abs(apo[0] - m.jd);
  const ne = seek(m.jd, 1, Object.assign((e) => e.eclipse && e.eclipse.type !== 'penumbral', { useMid: true }));
  return [
    ['Phase', `${m.name}, ${Math.round(m.lit * 100)}% lit`, sinceNew(m)],
    ['Distance', `${fmt(m.distKm)} km`, nearer ? `${peri[0] > m.jd ? 'nearest point in' : 'nearest point was'} ${days(peri[0] - m.jd)}${peri[0] > m.jd ? '' : ' ago'}: ${fmt(peri[1])} km` : `${apo[0] > m.jd ? 'farthest point in' : 'farthest point was'} ${days(apo[0] - m.jd)}${apo[0] > m.jd ? '' : ' ago'}: ${fmt(apo[1])} km`],
    ['Width in the sky', `${m.moonDeg.toFixed(3)}°`, `the Sun is ${m.sunDeg.toFixed(3)}° today`],
    ['Above Earth’s orbit plane', `${m.heightKm >= 0 ? '' : '−'}${fmt(Math.abs(m.heightKm))} km`, `${Math.abs(m.latM).toFixed(2)}° ${m.latM >= 0 ? 'north' : 'south'}; eclipses happen only under about 1.5°`],
    ['Next full moon', m.nextFull ? dateText(m.nextFull.jd) : 'after 2100', m.nextNew ? `next new moon ${dateText(m.nextNew.jd, false)}` : ''],
    ['Next eclipse', ne ? dateText(ne.eclipse.jd, false) : 'after 2100', ne ? eclipseWords(ne.eclipse) : ''],
  ];
}

// ---------- what to look at ----------

// `cam` is where the picture is seen from. From outside: { w: width of view in Earth radii, tilt: degrees above
// Earth's orbit plane, az: degrees round from `frame` ('sun': the direction of the Sun, so sunlight always comes
// from the same side; 'node': the line where the Moon's orbit crosses Earth's orbit plane), on: what is in the
// middle }. From Earth: { from: 'center' or 'spot' (the place under the middle of the Moon's shadow), to: 'moon' or
// 'sun', deg: width of view in degrees }.
export const WHOLE = {
  id: null, name: 'The whole orbit', size: '768,800 km across', cam: { w: 150, tilt: 52, az: -90, frame: 'sun', on: 'earth' },
  title: 'The Moon’s orbit, to scale',
  what: 'Earth, the Moon and the gap between them at their real sizes: thirty Earths would fit in it.',
  text: 'Everything here is to scale, which is why the two bodies are small: the Moon is a quarter of Earth’s width and sits about thirty Earth-widths away. Sunlight comes from one side, from a Sun 390 times farther off than the Moon, so half of each body is always lit. The Moon goes round once in 27.3 days, counterclockwise seen from the north. Its path is not quite a circle and not quite in the plane of Earth’s orbit, and those two small departures are behind most of what this page shows: why the Moon changes size, and why eclipses are rare. The thin gray cones are the shadows of the two bodies. Earth’s reaches well past the Moon; the Moon’s only just reaches Earth.',
  facts: [['Mean distance', '384,400 km, center to center'], ['One orbit against the stars', '27.32 days'], ['Speed', 'about 1 km a second'], ['Light takes', '1.3 seconds to cross the gap']],
};
export const FEATURES = [
  {
    id: 'phases', name: 'Phases', size: 'new to full and back in 29.5 days', cam: { from: 'center', to: 'moon', deg: 1.15 },
    title: 'The phases of the Moon',
    what: 'The Moon as it looks from Earth: always half lit, seen from a changing side.',
    text: 'The Sun always lights half of the Moon. A phase is how much of that lit half is turned toward us, which depends only on where the Moon is in its orbit: between us and the Sun we see its dark side (new), at right angles half of the lit half (a quarter), opposite the Sun all of it (full). Earth’s shadow has nothing to do with it; that is an eclipse. The cycle takes 29.5 days, two days longer than one orbit, because while the Moon goes round, Earth moves a twelfth of the way around the Sun and the Moon has to travel that much farther to line up again. The same motion makes the Moon rise about 50 minutes later each day. The small picture shows where the Moon is in its orbit right now.',
    facts: [['New moon to new moon', '29.53 days on average; 29.27 to 29.83'], ['One orbit against the stars', '27.32 days'], ['Rises later each day by', 'about 50 minutes on average'], ['Full moon against the Sun', 'about 400,000 times fainter']],
  },
  {
    id: 'size', name: 'Near and far', size: '356,400 to 406,700 km', cam: { from: 'center', to: 'moon', deg: 1.15 },
    title: 'Nearest and farthest',
    what: 'The Moon’s orbit is an ellipse, so its distance and its size in the sky change through the month.',
    text: 'The orbit is an ellipse with Earth off-center, so every month the Moon comes in to a near point, perigee, and goes out to a far point, apogee. The Sun’s pull keeps reshaping the ellipse, so no two months repeat: perigee can be as near as 356,400 km or as far as 370,400. The dashed rings show how wide the Moon looks at the two extremes: 14% wider at its nearest than at its farthest, and so 30% brighter when full. A full moon near perigee is what newspapers call a supermoon. The eye cannot tell without something to compare, which is why the rings are here. The ellipse itself swings round once in 8.85 years, so the near point slowly moves through the phases.',
    facts: [['Nearest it comes', 'about 356,400 km'], ['Farthest it goes', 'about 406,700 km'], ['Perigee to perigee', '27.55 days on average'], ['Width in the sky', '0.49° to 0.56°']],
  },
  {
    id: 'face', name: 'One face, and a wobble', size: '59% of the surface seen', cam: { from: 'center', to: 'moon', deg: 0.8 },
    title: 'The same face, with a wobble',
    what: 'The Moon turns once for every trip round Earth, so one side always faces us. Not exactly.',
    text: 'The Moon spins once in exactly the time it takes to go round, so we always see the same side. This is not a coincidence: Earth’s gravity raised a bulge in the young Moon and tugged on it until the spin was slowed to match. Most large moons in the Solar System are locked like this. But the spin is steady while the Moon’s speed along its ellipse is not, so in the week after perigee the orbit runs ahead of the spin and we see a little round one edge, and in the week after apogee round the other. The Moon’s axis is also tipped 6.7° from its orbit, so we look over its north pole, then its south. The cross marks the middle of the near side: watch it wander as the days pass. Over time 59% of the surface comes into view. The far side gets as much sunlight as the near side: it is far, not dark.',
    facts: [['Side to side', 'up to about 8°'], ['Up and down', 'up to 6.7°'], ['Seen from Earth over time', '59% of the surface'], ['A day on the Moon', '29.5 Earth days, sunrise to sunrise']],
  },
  {
    id: 'tilt', name: 'Why not every month', size: 'an orbit tilted 5.1°', cam: { w: 150, tilt: 0.7, az: 0, frame: 'node', on: 'earth' },
    title: 'Why there is not an eclipse every month',
    what: 'The Moon’s orbit is tilted 5° to Earth’s, so most months the shadows miss.',
    text: 'This is the orbit seen from the side, along the line where it crosses the plane of Earth’s orbit. The tilt is only 5.1°, but at the Moon’s distance that carries it up to 37,000 km above or below the line from the Sun through Earth, and the shadows are far narrower than that. So at most new moons the Moon’s shadow passes over or under Earth, and at most full moons the Moon passes over or under Earth’s shadow. An eclipse needs a new or full moon to fall near one of the two crossing points, the nodes. The Sun lines up with a node twice a year, giving two eclipse seasons about 173 days apart, each about five weeks long: long enough that every season has at least one eclipse of each kind, and sometimes three eclipses. The chart on the right shows every new and full moon against this height.',
    facts: [['Tilt of the orbit', '5.145°'], ['Eclipse seasons', 'every 173.3 days, about 34 days long'], ['The crossing points slide', 'once round in 18.6 years'], ['Eclipses in a year', '4 to 7, counting faint ones']],
  },
  {
    id: 'shadow', name: 'Solar eclipse, from space', size: 'a dark spot a few hundred km wide', cam: { w: 3.4, tilt: 18, az: 28, frame: 'sun', on: 'earth' }, needs: 'sun',
    title: 'The Moon’s shadow on Earth',
    what: 'A solar eclipse seen from outside: a small dark spot crossing the daylit Earth.',
    text: 'The Moon’s shadow has two parts. From inside the dark core, the umbra, the Sun is completely hidden. From the wide, faint penumbra around it only part of the Sun is hidden. The umbra is a cone that narrows to a point almost exactly at Earth’s distance, so where it meets the ground square-on it is at most about 270 km wide, and often it does not reach at all. Where it lands at a slant, near the poles or the edge of the globe, the spot is stretched and its track can be several times wider. The spot crosses Earth from west to east at over 1,700 km an hour, because the Moon’s orbital speed outruns Earth’s turning. Only people inside the spot’s narrow track see a total eclipse; a whole hemisphere sees a partial one. For any one place, a total eclipse comes about once in 375 years on average. The shading on the globe is computed for every point: how much of the Sun the Moon covers from there.',
    facts: [['Width of the dark spot', 'up to about 270 km square-on; wider at a slant'], ['Speed of the shadow', 'at least 1,700 km an hour'], ['Solar eclipses a year', '2 to 5; over a quarter are total'], ['The same place sees totality', 'about once in 375 years']],
  },
  {
    id: 'ground', name: 'Solar eclipse, from the ground', size: 'up to 7 min 32 s of totality', cam: { from: 'spot', to: 'sun', deg: 2.6 }, needs: 'sun',
    title: 'A solar eclipse from under the shadow',
    what: 'The view from the place the middle of the shadow crosses: the Moon sliding over the Sun.',
    text: 'The Sun is 400 times wider than the Moon and, by coincidence, about 400 times farther away, so the two look almost the same size. Which one looks bigger on the day decides the kind of eclipse. If the Moon is near enough to look bigger, it covers the Sun completely: a total eclipse, when the sky goes dark and the Sun’s faint outer atmosphere, the corona, shows. If the Moon is far enough to look smaller, a ring of Sun is left around it: an annular eclipse, never dark enough to show the corona. Totality can last at most 7 minutes 32 seconds, and that long only when the Moon is at its nearest, the Sun at its farthest (early July) and the shadow falls near the equator, where Earth’s turning carries you along with it. The Moon is drifting away, so in several hundred million years it will always look too small.',
    facts: [['Longest possible totality', '7 minutes 32 seconds'], ['Longest possible ring', '12 minutes 30 seconds'], ['This century', '68 total, 72 annular, 7 hybrid, 77 partial'], ['The match in size', 'the Sun is 400 times wider and about 400 times farther']],
  },
  {
    id: 'lunar', name: 'Lunar eclipse', size: 'up to 107 minutes of totality', cam: { from: 'center', to: 'moon', deg: 2.6 }, needs: 'moon',
    title: 'The Moon in Earth’s shadow',
    what: 'A lunar eclipse: the full Moon passes through Earth’s shadow and turns red.',
    text: 'Earth’s shadow at the Moon’s distance is about 9,200 km wide, more than two and a half Moons, so the Moon can be inside it for over an hour and a half. The circles mark its two parts: in the outer one, the penumbra, Earth hides part of the Sun and the dimming is hard to notice; in the inner one, the umbra, it hides all of it. The Moon does not go black. Earth’s air bends sunlight around the planet’s edge into the shadow, and on that long path through the air the blue is scattered out, leaving red: the Moon is lit by every sunrise and sunset on Earth at once. How dark and how red depends on the state of the air: after big volcanic eruptions the eclipsed Moon has nearly vanished. Unlike a solar eclipse, this one is seen from the whole night side of Earth at once.',
    facts: [['Earth’s dark shadow at the Moon', 'about 9,200 km wide'], ['Longest totality', 'about 107 minutes'], ['Seen from', 'the whole night side of Earth'], ['Total ones', 'about 29% over the long run; more this century']],
  },
  {
    id: 'tides', name: 'Tides', size: 'two bulges, twice a day', cam: { w: 4.6, tilt: 74, az: -90, frame: 'sun', on: 'earth' },
    title: 'Why there are two tides a day',
    what: 'The Moon stretches the oceans along the line toward it. Earth turns under the two bulges.',
    text: 'The Moon pulls harder on the side of Earth facing it than on Earth’s center, and harder on the center than on the far side. Take away the average pull, which only keeps Earth in its orbit, and what is left stretches the planet along the line to the Moon: the near water is pulled ahead of Earth, and Earth is pulled out from under the far water. So there are two bulges, and a turning Earth meets both each day: two high tides, about 12 hours 25 minutes apart, because the Moon has moved on a little each time round. The Sun does the same with a little under half the strength. At new and full moon the two stretch along the same line and add: spring tides. At the quarters they are at right angles and partly cancel: neap tides. The blue shell is that stretch, enlarged several million times, against Earth’s true outline (dashed). Real tides are this forcing pushed through ocean basins: delayed by hours and far higher along some coasts.',
    facts: [['The Moon alone would raise', 'about 54 cm, low to high, in deep open water'], ['The Sun alone', 'about 25 cm: 46% of the Moon’s'], ['Largest real tides', 'about 16 m, Bay of Fundy'], ['The cost', 'the Moon retreats 3.8 cm a year; tides alone would lengthen the day 2.3 ms a century (1.8 is seen)']],
  },
];

/** The line under the heading that changes with the moment. */
export function caption(id, m) {
  const pct = Math.round(m.lit * 100);
  const e = m.elong, a = Math.abs(e);
  switch (id) {
    case 'phases': {
      if (a < 6) return `New moon: the Moon is between us and the Sun, ${m.latM > 0 ? 'above' : 'below'} the line by ${Math.abs(m.latM).toFixed(1)}°, with its lit side turned away. It rises and sets with the Sun and is lost in the daylight.`;
      if (a > 174) return 'Full moon: the Moon is opposite the Sun, so we look at its whole lit side. It rises at sunset and sets at sunrise.';
      const where = a < 90 ? `${Math.round(a)}° from the Sun in the sky` : `${Math.round(180 - a)}° short of opposite the Sun`;
      const quarter = a > 84 && a < 96;
      const when = e > 0 ? (a < 90 ? 'up in the afternoon and evening, setting before midnight' : 'up in the evening and most of the night') : (a < 90 ? 'rising after midnight, up in the morning sky' : 'rising in the evening, up most of the night and into the morning');
      return `${m.name}: ${pct}% lit, ${where}. ${quarter ? 'We see the lit half side-on, so half of the disk: a “quarter” because the Moon is a quarter of the way round.' : e > 0 ? 'The lit part grows from the side nearer the sunset.' : 'The lit part shrinks toward the side nearer the sunrise.'} It is ${when}.${a < 50 ? ' The faint glow on the dark part is earthshine: sunlight bounced off Earth, drawn brighter here than it is.' : ''}`;
    }
    case 'size': {
      const share = (m.moonDeg - 0.4895) / (0.5586 - 0.4895);
      return `Today the Moon is ${fmt(m.distKm)} km away and ${m.moonDeg.toFixed(3)}° wide: ${share > 0.8 ? 'close to the widest it gets' : share < 0.2 ? 'close to the smallest it gets' : `${Math.round(share * 100)}% of the way from its smallest to its widest`}. ${m.distKm < 362000 && a > 168 ? 'A full moon this near is a “supermoon”: about 8% wider than an average one.' : ''}`;
    }
    case 'face': return `Right now the orbit is ${Math.abs(m.libLon).toFixed(1)}° ${m.libLon > 0 ? 'ahead of' : 'behind'} the spin, so the cross sits to one side of the middle and we see a little way round the edge behind it, and we look ${Math.abs(m.libLat).toFixed(1)}° over its ${m.libLat > 0 ? 'north' : 'south'} pole.`;
    case 'tilt': {
      const near = Math.min(Math.abs(wrap180(m.lonS - m.node)), Math.abs(wrap180(m.lonS - m.node - 180)));
      const next = [m.nextNew, m.nextFull].filter((e) => e && e.eclipse).sort((p, q) => p.jd - q.jd);
      const where = `The Moon is ${fmt(Math.abs(m.heightKm))} km ${m.heightKm > 0 ? 'above' : 'below'} the plane of Earth’s orbit, and the Sun is ${near.toFixed(0)}° from the nearest crossing point.`;
      if (next.length) return `${where} This is an eclipse season: the ${next.map((e) => `${e.kind} moon of ${dateText(e.jd, false)} lines up closely enough for a ${eclipseWords(e.eclipse)}`).join(', and the ')}.`;
      if (near < 15) return `${where} That is close, but this season’s eclipses are over: by the next new and full moons the Sun will have moved on, and they will pass above or below.`;
      return `${where} That is too far for an eclipse: the next new and full moons will pass above or below.`;
    }
    case 'shadow': case 'ground': {
      if (!m.solar) {
        const n = seek(m.jd, 1, Object.assign((x) => x.eclipse && x.eclipse.body === 'sun', { useMid: true }));
        const then = n ? ` The next eclipse of the Sun is on ${dateText(n.eclipse.jd, false)}.` : '';
        if (!m.ms.ahead) return `No eclipse at this moment: the Moon is on the far side of its orbit from the Sun, and its shadow points away from Earth.${then}`;
        return `No eclipse at this moment: the Moon’s shadow is missing Earth by ${fmt(Math.max(0, m.ms.gamma - 1 - m.ms.pen) * RE_KM)} km.${then}`;
      }
      if (m.solar === 'partial') {
        const e = seek(m.jd - 0.5, 1, Object.assign((x) => x.eclipse && x.eclipse.body === 'sun', { useMid: true }));
        if (e && e.eclipse.type !== 'partial' && Math.abs(e.eclipse.jd - m.jd) < 0.5) return `Only the outer shadow is on Earth: the dark middle ${m.jd < e.eclipse.jd ? 'has not reached the globe yet' : 'has already left the globe'}. Under the outer shadow the Sun is partly covered.`;
        return `The edge of the Moon’s shadow is on Earth, but its middle passes ${fmt((m.ms.gamma - 1) * RE_KM)} km clear of the globe, off its ${m.ms.signed > 0 ? 'northern' : 'southern'} side: a partial eclipse, seen from high ${m.ms.signed > 0 ? 'northern' : 'southern'} latitudes.`;
      }
      const ratio = m.moonDeg / m.sunDeg;
      return m.solar === 'total'
        ? `Total: from the middle of the shadow the Moon looks ${((ratio - 1) * 100).toFixed(1)}% wider than the Sun and hides it. The dark spot is about ${fmt(Math.abs(m.ms.umbra) * 2 * RE_KM)} km wide where it meets the ground square-on.`
        : `Annular: the Moon is ${fmt(m.distKm)} km away and looks ${((1 - ratio) * 100).toFixed(1)}% narrower than the Sun, so a ring of Sun is left around it. The dark cone ends ${fmt(Math.abs(m.ms.umbra) / (109.1 - RM) * (m.sunKm / RE_KM) * RE_KM)} km above the ground.`;
    }
    case 'lunar': {
      if (!m.lunar) {
        const n = seek(m.jd, 1, Object.assign((x) => x.eclipse && x.eclipse.body === 'moon' && x.eclipse.type !== 'penumbral', { useMid: true }));
        const then = n ? ` The next one easy to see is on ${dateText(n.eclipse.jd, false)}.` : '';
        if (!m.es.behind) return `No eclipse at this moment: the Moon is on the Sun’s side of Earth, and Earth’s shadow points the other way.${then}`;
        return `No eclipse at this moment: the Moon is ${fmt(Math.max(0, m.es.off - RM - m.es.pen) * RE_KM)} km clear of Earth’s shadow.${then}`;
      }
      if (m.lunar === 'penumbral') return 'The Moon is in the outer shadow only. From there Earth covers part of the Sun, so the Moon dims a little on the side nearest the dark shadow: easy to miss.';
      if (m.lunar === 'partial') return `${Math.round(clamp(m.es.mag) * 100)}% of the Moon’s width is inside the dark shadow. The edge of the shadow is always curved: one of the earliest arguments that Earth is a ball, used by Aristotle.`;
      return 'Total: the whole Moon is inside the dark shadow, lit only by red light bent through Earth’s air. It is drawn here far brighter than it is: ten thousand to a million times fainter than the full Moon, depending on the eclipse.';
    }
    case 'tides': {
      const align = Math.abs(Math.cos(e * Math.PI / 180));
      return `${align > 0.94 ? 'Spring tides: the Sun and the Moon are stretching along the same line.' : align < 0.34 ? 'Neap tides: the Sun’s stretch is at right angles to the Moon’s and takes away from it.' : 'Between spring and neap: the Sun’s stretch is at an angle to the Moon’s.'} On a deep, all-ocean Earth the tide would be ${Math.round(m.tide * 100)} cm from low to high right now${m.distKm < 363000 ? ', more than usual because the Moon is near its closest' : m.distKm > 403000 ? ', less than usual because the Moon is near its farthest' : ''}.`;
    }
    default: return `${dateText(m.jd)}. The Moon is ${fmt(m.distKm)} km away, ${sinceNew(m) ? `${sinceNew(m)}, ` : ''}${fmt(Math.abs(m.heightKm))} km ${m.heightKm > 0 ? 'above' : 'below'} the plane of Earth’s orbit.`;
  }
}

/** A line about an eclipse in the list or under the chart. */
export function eclipseText(e) {
  const x = e.eclipse;
  if (x.body === 'sun') {
    const more = x.type === 'partial' ? 'the middle of the shadow misses Earth' : `${x.type === 'annular' ? 'ring' : 'totality'} up to ${span(x.seconds)}, track about ${fmt(x.widthKm)} km wide`;
    return `<b>${dateText(x.jd)}</b> · ${x.type} eclipse of the Sun: ${more}.`;
  }
  return `<b>${dateText(x.jd)}</b> · ${x.type} eclipse of the Moon${x.type === 'total' ? `: ${span(x.seconds)} of totality` : x.type === 'partial' ? `: ${Math.round(x.mag * 100)}% of its width in the dark shadow` : ': outer shadow only, hard to notice'}.`;
}

// ---------- real moments ----------

// Dates and figures: NASA's eclipse pages (Espenak) for the eclipses; Dyson, Eddington & Davidson (1920) for 1919;
// NASA for Apollo 11 (landed 20 July 1969, 20:17 UTC) and for the full moon of 14 November 2016 (356,509 km, the
// nearest since 26 January 1948 and until 25 November 2034). Each is set by its time; the page works out the rest.
export const REAL = [
  { id: 'e1919', name: 'The eclipse that tested Einstein, 1919', jd: jdOf(1919, 5, 29, 13, 8), feature: 'ground', text: 'On 29 May 1919 the Sun was eclipsed in front of the Hyades star cluster, for nearly seven minutes: one of the longest of the century. Expeditions to Príncipe and to Sobral in Brazil photographed the stars beside the darkened Sun and found them shifted outward by about the 1.75 arcseconds general relativity predicts for light passing the Sun. The result made Einstein famous overnight.' },
  { id: 'apollo', name: 'Apollo 11 lands, 1969', jd: jdOf(1969, 7, 20, 20, 17), feature: 'phases', text: 'The Eagle touched down on 20 July 1969 under a waxing crescent, six days after new moon. That was planned: the Sun stood only about 10° above the landing site in the Sea of Tranquility, so boulders and craters cast long shadows the crew could steer by, and the ground had not yet heated up. The site is on the lit part, near the edge of the dark.' },
  { id: 'super2016', name: 'The nearest full moon in 68 years, 2016', jd: jdOf(2016, 11, 14, 13, 52), feature: 'size', text: 'On 14 November 2016 the Moon was full within three hours of the nearest perigee of the year: 356,509 km, the closest full moon since January 1948. The next one nearer comes in November 2034. It looked 14% wider than the smallest full moons do.' },
  { id: 'e2017', name: 'The eclipse across America, 2017', jd: jdOf(2017, 8, 21, 18, 26), feature: 'shadow', photo: 'l-epic2017', text: 'On 21 August 2017 the Moon’s shadow crossed the United States from Oregon to South Carolina in an hour and a half, the first total eclipse to cross the country coast to coast since 1918. The dark track was about 115 km wide and totality lasted up to 2 minutes 40 seconds.' },
  { id: 'e2023', name: 'A ring of fire, 2023', jd: jdOf(2023, 10, 14, 18, 0), feature: 'ground', text: 'On 14 October 2023 the Moon crossed the middle of the Sun four days after apogee, too far away to cover it. From Oregon to Texas and on through Central America and Brazil, a ring of Sun stayed lit around it for up to 5 minutes 17 seconds.' },
  { id: 'e2024', name: 'The great eclipse of 2024', jd: jdOf(2024, 4, 8, 18, 17), feature: 'ground', text: 'On 8 April 2024 the shadow ran from Mexico through Texas to Newfoundland. The Moon was a day past perigee, so the track was wide, about 200 km, and totality lasted up to 4 minutes 28 seconds. The Sun was near the peak of its cycle, so the corona was bright all the way round.' },
  { id: 'l2025', name: 'A red Moon, 2025', jd: jdOf(2025, 3, 14, 6, 59), feature: 'lunar', photo: 'l-lunar', text: 'In the early hours of 14 March 2025 the full Moon spent 65 minutes wholly inside Earth’s dark shadow, seen from all of the Americas. It passed through the northern part of the shadow, so its northern edge, nearest the shadow’s rim, stayed the brightest.' },
  { id: 'e2027', name: 'The long one, 2027', jd: jdOf(2027, 8, 2, 10, 7), feature: 'ground', text: 'On 2 August 2027 the shadow crosses southern Spain, North Africa and Arabia, with 6 minutes 23 seconds of totality near Luxor in Egypt: the longest on land this century. Everything helps: the Moon is at perigee that day, the Sun is near its farthest, and the shadow passes close to the equator at midday.' },
];

export const FACTS = [
  '<b>Never look at the Sun</b> during a partial or annular eclipse without eclipse glasses. Only the minutes of totality are safe for bare eyes.',
  '<b>Eclipses repeat.</b> After 18 years, 11 days and 8 hours (223 new moons) the Sun, the Moon and the crossing points line up almost exactly as before, and a near copy of each eclipse comes round again a third of the way farther west. Babylonian astronomers knew the cycle; it is called the saros.',
  '<b>The Moon is dark.</b> It reflects about 12% of the light that hits it, like worn asphalt. It looks white only because the sky around it is black.',
  '<b>Earthshine was explained by Leonardo.</b> Around 1510 he worked out that the faint glow on the dark part of a thin crescent is sunlight reflected from Earth, which hangs nearly full in the Moon’s sky at that time.',
  '<b>The Moon is leaving.</b> The tidal bulge it raises is carried ahead of it by Earth’s spin and pulls it forward, widening its orbit by 3.8 cm a year, measured by timing laser pulses off reflectors the Apollo crews left. The same tug slows Earth’s spin.',
  '<b>Days used to be shorter.</b> Growth lines in fossil corals show that 400 million years ago the year had about 400 days of under 22 hours each.',
  '<b>How we know the dates.</b> The positions here come from a shortened form of the same theory of the Moon’s motion that almanacs used, so eclipse times a century away come out right to a minute or so.',
];

export const HONEST = 'Sizes, distances, directions and times are to scale and computed for the date shown, for the years 1900 to 2100: the Moon’s place is good to about a hundredth of a degree, eclipse times to about a minute, and the length of totality to several seconds (a minute or two for the Moon’s eclipses; one that only just reaches totality, like April 2015’s, can come out as partial). Not to scale or simplified: the Sun is 390 times farther than the Moon and is drawn only in the views from Earth; the stars behind are not the real sky; the tide’s bulge is enlarged several million times and is the simple pull on an all-ocean Earth, not the real, delayed tide; the eclipsed Moon and earthshine are drawn far brighter than they are beside the sunlit Moon; Earth’s clouds are left out; the corona is a drawing; the Moon’s spin is the steady average one.';

export const LINKS = [['sun', 'The active Sun'], ['sun?f=corona', 'The corona an eclipse shows'], ['star?star=sun', 'Inside the Sun']];

export { lunation, seek, dateOf, jdOf, at, apsis, SYNODIC };
