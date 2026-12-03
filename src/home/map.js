// The home page's map: every path a single star can take, by the mass it is
// born with. Lanes follow the five endings in ../death/fates.js. Each stage
// points at a real star at the moment it is living that stage, or at the event
// page for that moment.
//
// Figures are the same rounded values used on the star, birth and death pages.
// Distances: Proxima 4.24 ly, Sirius 8.6 ly, Betelgeuse about 550 ly (Joyce et
// al. 2020), Crab 6,500 ly, Eta Carinae 7,500 ly, Orion Nebula 1,300 ly.
// Cygnus X-1: 21 Suns (Miller-Jones et al. 2021).

const star = (id, label, u) => ({ href: `star?star=${id}${u == null ? '' : `&u=${u}`}`, label });
const birth = (m, label = 'How it is born') => ({ href: `birth?m=${m}`, label });
const death = (m, label = 'How it ends') => ({ href: `death?m=${m}`, label });

export const START = [
  {
    id: 'cloud', kind: 'cloud', name: 'Cold cloud', sub: 'where every star begins',
    text: 'A giant molecular cloud: hydrogen and a little dust at 10 to 20 degrees above absolute zero, tens of light-years across and holding up to a million Suns of gas. Gravity breaks it into clumps, and each clump becomes a star. The nearest large one is the Orion Nebula, about 1,300 light-years away.',
    links: [{ href: 'birth', label: 'Watch stars being born' }, { href: 'nebula?kind=dark', label: 'Dark, reflection and emission nebulae' }, { href: 'cluster', label: 'Stars are born together: star clusters' }],
  },
  {
    id: 'proto', kind: 'proto', name: 'Protostar', sub: 'shining before fusion starts',
    text: 'A clump falls in on itself and heats up. It shines from the heat of shrinking, not from fusion, feeds through a spinning disk and fires jets from its poles. The Sun took 40 to 50 million years to get from here to steady fusion. Young stars still settling are called T Tauri stars.',
    links: [birth(1, 'Watch a Sun-like star form'), birth(20, 'A massive one')],
  },
];

export const BROWN = {
  id: 'brown', kind: 'brown', name: 'Brown dwarf', mass: 'under 0.08 Suns', sub: 'under 0.08 Suns: never a star',
  text: 'Below about 0.08 Suns (80 Jupiters) the center never gets hot enough for lasting hydrogen fusion. Above 13 Jupiters it fuses deuterium, a rare heavy form of hydrogen, for a few million years, then cools and fades. Not a star, and not a planet.',
  links: [birth(0.05, 'Watch one fail to ignite')],
};

// Top to bottom, heaviest first, the way mass runs up an HR diagram.
export const LANES = [
  {
    fate: 'bh', mass: 'over 25 Suns', pick: 60,
    nodes: [
      { id: 'o', kind: 'star', T: 45000, r: 12, name: 'O-type star', sub: 'Eta Carinae when young',
        text: 'The heaviest stars: spectral type O, hotter than 30,000 K and hundreds of thousands of times brighter than the Sun. Fewer than one star in a million is this heavy, and none lasts more than a few million years.',
        links: [star('eta', 'Eta Carinae, newly formed', 0.1), birth(60)] },
      { id: 'lbv', kind: 'star', T: 16000, r: 15, name: 'Luminous blue variable', sub: 'Eta Carinae today',
        text: 'A star so bright that its own light nearly blows it apart. It throws off whole shells of gas in outbursts. Eta Carinae, 7,500 light-years away, shed more than ten Suns of gas in its Great Eruption of the 1840s and briefly became the second-brightest star in the sky.',
        links: [star('eta', 'Eta Carinae')] },
      { id: 'wr', kind: 'star', T: 80000, r: 7, name: 'Wolf–Rayet star', sub: 'Eta Carinae, stripped bare',
        text: 'A massive star with its hydrogen envelope gone. What is left is the bare helium core: small, hotter than 50,000 K, and losing mass in a wind of thousands of kilometers a second. A few hundred thousand years remain.',
        links: [star('eta', 'Eta Carinae as a Wolf–Rayet star', 0.64)] },
      { id: 'collapse', kind: 'event', name: 'Core collapse', sub: 'with or without a supernova',
        text: 'The iron core collapses, and it is too heavy for neutrons to hold up. Either a supernova begins and much of it falls back in, or the star vanishes with barely a flash. Stars that lost their hydrogen first explode as Type Ib or Ic supernovae.',
        links: [death(60, 'Watch the collapse'), star('eta', 'Eta Carinae’s last moments', 0.87)] },
      { id: 'hole', kind: 'hole', name: 'Black hole', sub: 'Eta Carinae’s end',
        text: 'A collapsed core heavier than about 2.2 to 2.5 Suns (the limit is not known exactly). Inside its event horizon, a few tens of kilometers across, nothing gets out, light included. Cygnus X-1, the first one identified, holds about 21 Suns.',
        links: [star('eta', 'What Eta Carinae leaves', 0.95), { href: 'remnants?m=10', label: 'What a black hole is' }, death(60), { href: 'binary?pair=cygx1', label: 'Cygnus X-1 and its star' }] },
    ],
  },
  {
    fate: 'sn', mass: '10 to 25 Suns', pick: 18,
    nodes: [
      { id: 'b', kind: 'star', T: 30000, r: 10, name: 'Massive blue star', sub: 'Betelgeuse when young',
        text: 'Blue, tens of thousands of times brighter than the Sun and gone within about 30 million years. The core is convective and fuses hydrogen through the CNO cycle, which uses carbon, nitrogen and oxygen as go-betweens.',
        links: [star('betelgeuse', 'Betelgeuse on the main sequence', 0.1), birth(18)] },
      { id: 'rsg', kind: 'star', T: 3600, r: 18, name: 'Red supergiant', sub: 'Betelgeuse today',
        text: 'The largest stars there are. Betelgeuse, about 550 light-years away at Orion’s shoulder, is some 760 times the Sun’s width: in the Sun’s place it would swallow Mars and reach most of the way to Jupiter. Inside, shells of fusion are nested like an onion.',
        links: [star('betelgeuse', 'Betelgeuse'), star('betelgeuse', 'Its last day, fusing silicon', 0.88)] },
      { id: 'sn', kind: 'event', name: 'Supernova', sub: 'core collapse, Type II',
        text: 'The core fuses its way up to iron, which gives no energy back. It collapses in under a second and the rebound, driven by a flood of neutrinos, blows the star apart. With hydrogen still on the star it is classed as Type II. Supernova 1987A was one; the supernova of 1054 left the Crab Nebula.',
        links: [death(18, 'Watch the explosion'), { href: 'nebula?kind=remnant', label: 'What the explosion leaves: a supernova remnant' }, star('betelgeuse', 'From inside Betelgeuse', 0.925), star('crab', 'The supernova of 1054', 0.785)] },
      { id: 'ns', kind: 'ns', name: 'Neutron star', sub: 'the Crab Pulsar',
        text: 'More than the Sun’s mass in a ball about 24 km across, held up by neutron degeneracy pressure: neutrons refusing to be packed any closer. The Crab Pulsar, 6,500 light-years away, spins 30 times a second and sweeps beams of radiation past Earth.',
        links: [star('crab', 'The Crab Pulsar'), { href: 'remnants?r=crab', label: 'Neutron stars, pulsars and magnetars' }, death(18), { href: 'binary?pair=psr', label: 'Two neutron stars in orbit' }] },
    ],
  },
  {
    fate: 'edge', mass: '8 to 10 Suns', pick: 9,
    nodes: [
      { id: 'edgeMs', kind: 'star', T: 22000, r: 9, name: 'Blue-white star', sub: 'on the borderline',
        text: 'Stars of 8 to 10 Suns sit on the line between the two great endings. On the main sequence they are hot stars of spectral type B that last a few tens of millions of years. No star in this collection sits here yet.',
        links: [birth(9), death(9)] },
      { id: 'sagb', kind: 'star', T: 3500, r: 16, name: 'Super-AGB giant', sub: 'a giant with a neon core',
        text: 'Just heavy enough to fuse carbon into oxygen, neon and magnesium, and not heavy enough to go further. The name comes from the asymptotic giant branch (AGB), the second red giant stage, which these stars reach with an unusually heavy core.',
        links: [death(9, 'Watch the borderline ending')] },
      { id: 'one', kind: 'wd', T: 30000, name: 'Oxygen–neon white dwarf', sub: 'or, rarely, a supernova',
        text: 'Most end as the heaviest white dwarfs there are, close to the 1.4-Sun Chandrasekhar limit. In some the core collapses instead, an electron-capture supernova that leaves a neutron star. Where the line falls is uncertain: estimates run from 7 to 11 Suns.',
        links: [death(9, 'Watch the borderline ending'), { href: 'remnants?m=1.25', label: 'The heaviest white dwarfs' }] },
    ],
  },
  {
    fate: 'pn', mass: '0.5 to 8 Suns', pick: 1,
    nodes: [
      { id: 'sunlike', kind: 'star', T: 5772, r: 8, name: 'Low or middle-mass star', sub: 'the Sun, Sirius A',
        text: 'Stars from about 0.5 to 8 Suns spend most of their lives quietly fusing hydrogen into helium in the core: about 10 billion years for the Sun, whose core runs out at 8.5 billion and which then changes little for another billion and a half; about a billion for Sirius A at twice the mass. Heavier means hotter, brighter and shorter-lived: a heavier star needs a hotter core to hold up its weight, and a hotter core burns far faster.',
        links: [star('sun', 'The Sun'), star('sirius', 'Sirius A'), birth(1)] },
      { id: 'rg', kind: 'star', T: 4200, r: 14, name: 'Red giant', sub: 'Arcturus; the Sun in 7 billion years',
        text: 'When the core runs out of hydrogen it shrinks and heats, fusion moves to a shell around it, and the outer layers swell and cool. Exactly why they swell so far is, surprisingly, still argued over. The Sun will grow to more than 200 times its present width, about the size of Earth’s orbit.',
        links: [star('arcturus', 'Arcturus, a red giant today'), star('sun', 'The Sun as a red giant', 0.68), star('sirius', 'Sirius A as a red giant', 0.65)] },
      { id: 'cep', kind: 'star', T: 5900, r: 12, name: 'Cepheid variable', sub: 'Delta Cephei',
        text: 'A giant that swells and shrinks on a regular beat. Delta Cephei does it every 5.37 days. Brighter Cepheids pulse more slowly, a rule Henrietta Leavitt found in 1912, and that lets astronomers measure distances to other galaxies. Only stars above roughly 4 Suns pass through this stage.',
        links: [star('deltacep', 'Delta Cephei')] },
      { id: 'pn', kind: 'event', name: 'Planetary nebula', sub: 'the outer layers drift away',
        text: 'Pulses and a dense wind lift the giant’s outer layers away, and the bare, hot core lights them up for 10,000 to 20,000 years. Nothing to do with planets: William Herschel named them for how they looked in his telescope.',
        links: [death(1, 'Watch it happen'), { href: 'nebula?kind=planetary', label: 'Age a planetary nebula' }, star('sun', 'The Sun shedding its layers', 0.93), star('siriusb', 'Sirius B, 120 million years ago', 0.57)] },
      { id: 'wd', kind: 'wd', T: 25000, name: 'White dwarf', sub: 'Sirius B',
        text: 'The core left behind: roughly the Sun’s mass in a ball the size of Earth, held up by electron degeneracy pressure, which is electrons refusing to be packed any closer. No fusion. It only cools. About 97% of all stars end this way. Sirius B, 8.6 light-years away, is the nearest.',
        links: [star('siriusb', 'Sirius B'), { href: 'remnants?m=0.6', label: 'White dwarfs: why heavier is smaller' }, star('sun', 'The Sun as a white dwarf', 0.98), death(1), { href: 'binary?pair=sirius', label: 'Sirius A and B as a pair' }, { href: 'typeia', label: 'With a close partner: a Type Ia supernova' }] },
    ],
  },
  {
    fate: 'fade', mass: '0.08 to 0.5 Suns', pick: 0.2,
    nodes: [
      { id: 'rd', kind: 'star', T: 3000, r: 6, name: 'Red dwarf', sub: 'Proxima Centauri',
        text: 'The smallest true stars: cool, dim, and in the lightest ones stirred by convection all the way through, so they burn nearly all of their hydrogen and last for trillions of years. About three in four stars in the Milky Way are red dwarfs. Proxima Centauri, 4.24 light-years away, is the nearest star to the Sun.',
        links: [star('proxima', 'Proxima Centauri'), birth(0.12)] },
      { id: 'bd', kind: 'star', T: 5600, r: 6, name: 'Blue dwarf', sub: 'predicted, none exists yet',
        text: 'A prediction, not an observation. As a red dwarf runs low on hydrogen it grows hotter and bluer instead of swelling into a giant. The universe is 13.8 billion years old, far too young for any red dwarf to have got this far.',
        links: [star('proxima', 'Proxima as a blue dwarf', 0.8)] },
      { id: 'hewd', kind: 'wd', T: 7000, name: 'Helium white dwarf', sub: 'Proxima’s end',
        text: 'With the hydrogen gone and the core far too cool to fuse helium (that takes about 100 million K), the star shrinks to a ball of helium not much bigger than Earth and cools forever. No nebula and no explosion.',
        links: [star('proxima', 'Proxima as a white dwarf', 0.96), { href: 'remnants?m=0.3', label: 'Helium white dwarfs' }, death(0.12)] },
    ],
  },
];
