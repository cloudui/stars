// Things in the sky that other pages of the site are about, so the constellations page can mark each one in
// its constellation and link to it.
//
// Places are J2000 right ascension and declination in degrees, good to a few arcminutes: enough for a marker.
// Sources: the Milky Way page's own list (src/galaxy/model.js, from SIMBAD; turned from galactic coordinates);
// NED for the galaxies; the HYG deep-sky list for nebulae and clusters; the catalog star itself where `star`
// names one (then the marker follows that star); and a pulsar's or survey object's own name, which is its
// place (PSR J0740+6620 is at 07h40m, +66°20′).
// `ly` is a rough distance used only to place nearby things in depth when the viewpoint leaves the Sun; the
// linked pages give the figures. `eye` marks what can be seen without a telescope from a dark place.

export const OBJECTS = [
  // Stars with a page of their own
  { id: 'betelgeuse', name: 'Betelgeuse', star: 'Betelgeuse', sub: 'a red supergiant near the end of its life', links: [['star?star=betelgeuse', 'Inside Betelgeuse']], eye: true },
  { id: 'sirius', name: 'Sirius', star: 'Sirius', sub: 'the brightest star at night, with a white dwarf in orbit', links: [['star?star=sirius', 'Inside Sirius A'], ['star?star=siriusb', 'Sirius B, its white dwarf'], ['binary?pair=sirius', 'The pair in orbit']], eye: true },
  { id: 'arcturus', name: 'Arcturus', star: 'Arcturus', sub: 'a red giant: the Sun’s own future', links: [['star?star=arcturus', 'Inside Arcturus']], eye: true },
  { id: 'deltacep', name: 'Delta Cephei', star: ['Del', 'Cep'], sub: 'the pulsating star the Cepheids are named for', links: [['star?star=deltacep', 'Inside Delta Cephei']], eye: true },
  { id: 'eta', name: 'Eta Carinae', star: ['Eta', 'Car'], sub: 'one of the heaviest stars known, in the Carina Nebula', links: [['star?star=eta', 'Inside Eta Carinae'], ['nebula?kind=emission', 'The Carina Nebula']], eye: true },
  { id: 'proxima', name: 'Proxima Centauri', ra: 217.43, dec: -62.68, ly: 4.25, sub: 'the nearest star: a red dwarf too faint for the eye', links: [['star?star=proxima', 'Inside Proxima Centauri']] },
  { id: 'alphacen', name: 'Alpha Centauri', star: 'Rigil Kentaurus', sub: 'two Sun-like stars, the nearest system', links: [['binary?pair=alphacen', 'The pair in orbit']], eye: true },
  { id: 'crab', name: 'The Crab Nebula', ra: 83.63, dec: 22.02, sub: 'the wreck of the supernova of 1054, with a pulsar inside', links: [['star?star=crab', 'Inside the Crab Pulsar'], ['remnants?r=crab', 'The pulsar as a neutron star']] },
  // Binaries
  { id: 'algol', name: 'Algol', star: 'Algol', sub: 'two stars, one feeding the other', links: [['binary?pair=algol', 'Algol in orbit']], eye: true },
  { id: 'wuma', name: 'W Ursae Majoris', ra: 145.94, dec: 55.95, ly: 170, sub: 'two stars touching', links: [['binary?pair=wuma', 'The pair']] },
  { id: 'tcrb', name: 'T Coronae Borealis', ra: 239.88, dec: 25.92, sub: 'a white dwarf near its limit, due to flare', links: [['binary?pair=tcrb', 'The pair']] },
  { id: 'cygx1', name: 'Cygnus X-1', ra: 299.59, dec: 35.2, sub: 'a black hole and a blue supergiant', links: [['binary?pair=cygx1', 'The pair'], ['remnants?r=cygx1', 'The black hole']] },
  { id: 'psr', name: 'The Hulse–Taylor pulsar', ra: 288.87, dec: 16.11, sub: 'two neutron stars spiraling together', links: [['binary?pair=psr', 'The pair']] },
  // Clusters
  { id: 'pleiades', name: 'The Pleiades', ra: 56.6, dec: 24.12, ly: 444, sub: 'a young open cluster: the Seven Sisters', links: [['cluster?c=pleiades', 'The Pleiades as a cluster'], ['nebula?kind=reflection', 'Their blue reflection nebula']], eye: true },
  { id: 'hyades', name: 'The Hyades', ra: 67.45, dec: 16.95, ly: 153, sub: 'the nearest open cluster: the Bull’s face', links: [['cluster?c=hyades', 'The Hyades as a cluster']], eye: true },
  { id: 'm67', name: 'Messier 67', ra: 132.84, dec: 11.81, sub: 'a rare old open cluster', links: [['cluster?c=m67', 'Messier 67']] },
  { id: 'm13', name: 'Messier 13', ra: 250.43, dec: 36.46, sub: 'a globular cluster in the halo', links: [['cluster?c=m13', 'Messier 13']], eye: true },
  { id: '47tuc', name: '47 Tucanae', ra: 6.01, dec: -72.08, sub: 'a globular cluster 12 billion years old', links: [['cluster?c=47tuc', '47 Tucanae']], eye: true },
  // Nebulae
  { id: 'orion', name: 'The Orion Nebula', ra: 83.82, dec: -5.39, sub: 'the nearest big star nursery', links: [['nebula?kind=emission', 'Emission nebulae'], ['cluster?c=orion', 'The cluster inside it'], ['birth', 'How stars are born']], eye: true },
  { id: 'horsehead', name: 'The Horsehead Nebula', ra: 85.25, dec: -2.46, sub: 'a dark cloud against glowing gas', links: [['nebula?kind=dark', 'Dark nebulae']] },
  { id: 'm78', name: 'Messier 78', ra: 86.69, dec: 0.08, sub: 'a reflection nebula', links: [['nebula?kind=reflection', 'Reflection nebulae']] },
  { id: 'lagoon', name: 'The Lagoon Nebula', ra: 270.91, dec: -24.39, sub: 'an emission nebula in the Sagittarius arm', links: [['nebula?kind=emission', 'Emission nebulae']], eye: true },
  { id: 'eagle', name: 'The Eagle Nebula', ra: 274.69, dec: -13.79, sub: 'a star nursery: the Pillars of Creation', links: [['birth', 'How stars are born']] },
  { id: 'coalsack', name: 'The Coalsack', ra: 192.5, dec: -62.5, sub: 'a dark nebula against the Milky Way', links: [['nebula?kind=dark', 'Dark nebulae']], eye: true },
  { id: 'b68', name: 'Barnard 68', ra: 260.66, dec: -23.83, sub: 'a small dark cloud on the way to collapse', links: [['nebula?kind=dark', 'Dark nebulae']] },
  { id: 'iris', name: 'The Iris Nebula', ra: 315.4, dec: 68.17, sub: 'a reflection nebula', links: [['nebula?kind=reflection', 'Reflection nebulae']] },
  { id: 'ring', name: 'The Ring Nebula', ra: 283.4, dec: 33.03, sub: 'a planetary nebula', links: [['nebula?kind=planetary', 'Planetary nebulae']] },
  { id: 'helix', name: 'The Helix Nebula', ra: 337.41, dec: -20.84, sub: 'one of the nearest planetary nebulae', links: [['nebula?kind=planetary', 'Planetary nebulae']] },
  { id: 'catseye', name: 'The Cat’s Eye Nebula', ra: 269.64, dec: 66.63, sub: 'a young planetary nebula', links: [['nebula?kind=planetary', 'Planetary nebulae']] },
  { id: 'veil', name: 'The Veil Nebula', ra: 312.74, dec: 30.67, sub: 'an old supernova remnant', links: [['nebula?kind=remnant', 'Supernova remnants']] },
  { id: 'casa', name: 'Cassiopeia A', ra: 350.86, dec: 58.82, sub: 'a supernova remnant about 350 years old', links: [['nebula?kind=remnant&age=350', 'Supernova remnants']] },
  // Supernovae seen in history
  { id: 'tycho', name: 'Tycho’s supernova, 1572', ra: 6.34, dec: 64.14, sub: 'a Type Ia supernova, now a remnant', links: [['typeia', 'Type Ia supernovae'], ['nebula?kind=remnant&age=454', 'Its remnant']] },
  { id: 'kepler', name: 'Kepler’s supernova, 1604', ra: 262.68, dec: -21.48, sub: 'the last supernova seen in our galaxy', links: [['typeia', 'Type Ia supernovae']] },
  { id: 'sn1006', name: 'The supernova of 1006', ra: 225.7, dec: -41.93, con: 'Lup', sub: 'the brightest in recorded history', links: [['typeia', 'Type Ia supernovae']] },
  // Remnants
  { id: 'vela', name: 'The Vela Pulsar', ra: 128.84, dec: -45.18, sub: 'a middle-aged pulsar in its supernova’s wreck', links: [['remnants?r=vela', 'The Vela Pulsar']] },
  { id: 'eri40b', name: '40 Eridani B', star: 'Keid', sub: 'a typical white dwarf, the first found', links: [['remnants?r=eri40b', '40 Eridani B']] },
  { id: 'procyonb', name: 'Procyon B', star: 'Procyon', sub: 'Procyon’s white dwarf companion', links: [['remnants?r=procyonb', 'Procyon B']] },
  { id: 'j0740', name: 'PSR J0740+6620', ra: 115.19, dec: 66.34, sub: 'one of the heaviest neutron stars known', links: [['remnants?r=j0740', 'PSR J0740+6620']] },
  { id: 'sgr1806', name: 'SGR 1806−20', ra: 272.16, dec: -20.41, sub: 'a magnetar', links: [['remnants?r=sgr1806', 'SGR 1806−20']] },
  { id: 'gaiabh1', name: 'Gaia BH1', ra: 262.17, dec: -0.58, sub: 'a black hole with a Sun-like star: the nearest known until 2026', links: [['remnants?r=gaiabh1', 'Gaia BH1']] },
  { id: 'gaiabh3', name: 'Gaia BH3', ra: 294.83, dec: 14.93, sub: 'a black hole of about 31 Suns, one of the heaviest known in our galaxy', links: [['remnants?r=gaiabh3', 'Gaia BH3']] },
  // The Milky Way's center and its companions
  { id: 'sgra', name: 'Sagittarius A*', ra: 266.42, dec: -29.01, sub: 'the black hole at the center of the Milky Way', links: [['galaxy?part=center', 'The center of the Milky Way'], ['active?r=sgra', 'Why it is so quiet']] },
  { id: 'lmc', name: 'Large Magellanic Cloud', ra: 80.89, dec: -69.76, sub: 'the Milky Way’s largest companion galaxy', links: [['galaxies?g=lmc', 'What kind of galaxy it is']], eye: true },
  { id: 'smc', name: 'Small Magellanic Cloud', ra: 13.15, dec: -72.8, sub: 'a smaller companion galaxy', links: [['galaxies?g=smc', 'What kind of galaxy it is']], eye: true },
  // Galaxies
  { id: 'm31', name: 'The Andromeda galaxy', ra: 10.68, dec: 41.27, sub: 'the nearest large galaxy, 2.5 million light-years off', links: [['galaxies?g=m31', 'What kind of galaxy it is'], ['mergers?r=andromeda', 'Its coming merger with the Milky Way']], eye: true },
  { id: 'm33', name: 'The Triangulum galaxy', ra: 23.46, dec: 30.66, sub: 'a small spiral in our group of galaxies', links: [['galaxies?g=m33', 'What kind of galaxy it is']] },
  { id: 'm51', name: 'The Whirlpool', ra: 202.48, dec: 47.23, sub: 'a spiral with a companion pulling on it', links: [['galaxies?g=m51', 'What kind of galaxy it is'], ['mergers?r=whirlpool', 'Its encounter']] },
  { id: 'm87', name: 'Messier 87', ra: 187.71, dec: 12.39, sub: 'a giant elliptical with a jet from its black hole', links: [['galaxies?g=m87', 'What kind of galaxy it is'], ['active?r=m87', 'Its black hole and jet']] },
  { id: 'm59', name: 'Messier 59', ra: 190.51, dec: 11.65, sub: 'a flattened elliptical in the Virgo Cluster', links: [['galaxies?g=m59', 'What kind of galaxy it is']] },
  { id: 'sombrero', name: 'The Sombrero', ra: 190.0, dec: -11.62, sub: 'a spiral seen nearly edge-on', links: [['galaxies?g=sombrero', 'What kind of galaxy it is']] },
  { id: 'n5866', name: 'NGC 5866', ra: 226.62, dec: 55.76, sub: 'a lenticular galaxy, edge-on', links: [['galaxies?g=n5866', 'What kind of galaxy it is']] },
  { id: 'n1300', name: 'NGC 1300', ra: 49.92, dec: -19.41, sub: 'a barred spiral', links: [['galaxies?g=n1300', 'What kind of galaxy it is']] },
  // Active galaxies
  { id: 'cena', name: 'Centaurus A', ra: 201.37, dec: -43.02, sub: 'the nearest radio galaxy', links: [['active?r=cena', 'Centaurus A']] },
  { id: 'n4151', name: 'NGC 4151', ra: 182.64, dec: 39.41, sub: 'a Seyfert galaxy', links: [['active?r=n4151', 'NGC 4151']] },
  { id: 'n1068', name: 'Messier 77', ra: 40.67, dec: -0.01, sub: 'a Seyfert galaxy with a hidden nucleus', links: [['active?r=n1068', 'NGC 1068 (Messier 77)']] },
  { id: '3c273', name: '3C 273', ra: 187.28, dec: 2.05, sub: 'the first quasar identified', links: [['active?r=3c273', '3C 273']] },
  { id: 'cyga', name: 'Cygnus A', ra: 299.87, dec: 40.73, sub: 'a powerful radio galaxy', links: [['active?r=cyga', 'Cygnus A']] },
  { id: 'mrk421', name: 'Markarian 421', ra: 166.11, dec: 38.21, sub: 'a blazar', links: [['active?r=mrk421', 'Markarian 421']] },
  { id: 'ton618', name: 'TON 618', ra: 187.1, dec: 31.48, sub: 'a quasar with one of the heaviest black holes known', links: [['active?r=ton618', 'TON 618']] },
  // Mergers
  { id: 'mice', name: 'The Mice', ra: 191.54, dec: 30.73, sub: 'two galaxies after a close pass', links: [['mergers?r=mice', 'The Mice']] },
  { id: 'antennae', name: 'The Antennae', ra: 180.47, dec: -18.87, sub: 'two galaxies merging', links: [['mergers?r=antennae', 'The Antennae']] },
  { id: 'cartwheel', name: 'The Cartwheel', ra: 9.42, dec: -33.72, sub: 'a ring made by a head-on collision', links: [['mergers?r=cartwheel', 'The Cartwheel']] },
  { id: 'arp220', name: 'Arp 220', ra: 233.74, dec: 23.5, sub: 'two galaxies in the last stage of merging', links: [['mergers?r=arp220', 'Arp 220']] },
  { id: 'n7252', name: 'NGC 7252', ra: 335.19, dec: -24.68, sub: 'what a merger leaves behind', links: [['mergers?r=n7252', 'NGC 7252']] },
];
