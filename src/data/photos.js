// Real photographs of objects the site models, for comparing the model with
// what a telescope records. One place for every page that shows them.
//
// Each image is a resized copy (1600 pixels on its long side, plus a 240-pixel
// thumbnail) in public/photos/, of an image published by an observatory:
//   ESO, ESA/Hubble and NOIRLab release their images under Creative Commons
//   Attribution 4.0, on condition that the full credit line is shown, unaltered.
//   Chandra (NASA/CXC/SAO) claims no copyright and asks for its credit line.
//   NASA's own images (the Sun, from SDO) are not copyrighted; NASA asks for credit.
// The credit lines below are copied from each image's own page (`source`),
// checked 2026-12-03, as were the telescopes, filters and fields of view.
//
// `width` is the width of the whole picture (or, with `widthLabel`, another sense of scale), worked out from the field of view on the source page and the
// distance this site uses for the object (the angle in radians times the
// distance), rounded. Where the distance is uncertain the width is too.
//
// `light` says what light was recorded and how it was turned into color: a
// picture made from broad blue, green and red filters is close to natural
// color (though far deeper than an eye could see); one made from narrow
// filters that each pass one element's light, or from infrared or X-rays, has
// colors chosen by the people who made it.
//
// `focus` is where the thumbnail is centered when it is cropped to a square.

const CC = { before: 'Shared under ', name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' };
const CHANDRA = { before: '', name: 'No copyright claimed', url: 'https://chandra.harvard.edu/photo/image_use.html' };
const NASA = { before: '', name: 'NASA image, not copyrighted', url: 'https://www.nasa.gov/nasa-brand-center/images-and-media/' };
// Roman's images are processed by STScI and Caltech/IPAC for NASA; STScI asserts no copyright and asks for credit.
const STSCI = { before: '', name: 'No copyright claimed', url: 'https://www.stsci.edu/copyright' };
//
// `also` lists other pictures of the same object; the viewer offers them as a switch, labeled by each one's `by`.

export const PHOTOS = {
  horsehead: {
    name: 'The Horsehead Nebula',
    taken: 'Very Large Telescope (ESO), Chile, 2000',
    light: 'Visible light through blue, green and red filters, shown in those colors: close to natural color.',
    width: 'about 3 light-years across',
    see: 'The horse’s head is cold dust standing in front of a sheet of hydrogen made to glow red by the hot star Sigma Orionis, off the picture. A dark nebula and an emission nebula in one view: parts of the same cloud, one in silhouette and one lit.',
    credit: 'ESO', license: CC, source: 'https://www.eso.org/public/images/eso0202a/',
  },
  barnard68: {
    name: 'Barnard 68',
    taken: 'Very Large Telescope (ESO), Chile, 1999',
    light: 'Blue and green visible light and near-infrared light at 806 nm, shown as blue, green and red. The infrared makes reddened stars stand out more than they would to the eye.',
    width: 'about a light-year across',
    see: 'Not one star shows in front of it, so it must be close. Stars seen through its thin edges are redder than the rest: the dust scatters away their blue light, the same effect that makes a reflection nebula blue. Inside it is about 10 K.',
    credit: 'ESO', license: CC, source: 'https://www.eso.org/public/images/eso9924a/',
  },
  coalsack: {
    name: 'The Coalsack',
    taken: 'An ordinary camera at the ALMA observatory, Chile, 2021',
    light: 'Natural color, as a long camera exposure records it.',
    widthLabel: 'Scale', width: 'a wide view of the sky; the dish in front is one of ALMA’s 12-meter radio antennas',
    see: 'The dark patch in the Milky Way just below the two bright stars of the Southern Cross at the top. It is visible to the naked eye from the southern hemisphere, and in Aboriginal Australian astronomy it is the head of the Emu in the Sky.',
    credit: 'ESO/ Y. Beletsky (LCO)', license: CC, source: 'https://www.eso.org/public/images/potw2112a/', focus: '45% 8%',
  },
  iris: {
    name: 'The Iris Nebula',
    taken: 'Mayall 4-meter telescope, Kitt Peak, Arizona, 2009',
    light: 'Blue, green and orange filters, plus one for hydrogen’s red line: close to natural color.',
    width: 'about 9 light-years across',
    see: 'Blue light from the hot star in the middle, HD 200775, scattered toward us by dust. Farther out the dust is brownish and blocks the stars behind it.',
    credit: 'T.A. Rector/University of Alaska Anchorage, H. Schweiker/WIYN and NOIRLab/NSF/AURA', license: CC, source: 'https://noirlab.edu/public/images/noao-ngc7023/',
  },
  m78: {
    name: 'Messier 78',
    taken: 'MPG/ESO 2.2-meter telescope, La Silla, Chile, 2011',
    light: 'Blue, green and red filters, plus one for hydrogen’s red line: close to natural color.',
    width: 'about 13 light-years across',
    see: 'Blue haze where dust scatters the light of young B-type stars, and dark lanes where thicker dust blocks it.',
    credit: 'ESO/Igor Chekalin', license: CC, source: 'https://www.eso.org/public/images/eso1105a/',
  },
  pleiades: {
    name: 'The Pleiades',
    taken: 'WIYN 0.9-meter telescope, Kitt Peak, Arizona',
    light: 'Blue and green visible light and near-infrared light, shown as blue, green and red, so cool stars look orange.',
    width: 'about 9 light-years across: the crowded middle of the cluster',
    see: 'The blue haze is starlight scattered by dust in a cloud the cluster happens to be passing through, not gas left over from its birth, which was used up or blown away long ago. The brightest stars are hot B-type stars, the heaviest still on the main sequence.',
    credit: 'NOIRLab/NSF/AURA/T.A. Rector (University of Alaska Anchorage), R. Cool (University of Arizona) and WIYN', license: CC, source: 'https://noirlab.edu/public/images/noao-m45/',
  },
  orionNebula: {
    name: 'The Orion Nebula',
    taken: 'Hubble Space Telescope, 2004 and 2005',
    light: 'Blue and green visible light, hydrogen’s red line and two bands of near-infrared, colored blue to red in order of wavelength.',
    width: 'about 11 light-years across, about the width of the full Moon in the sky',
    see: 'The four bright stars of the Trapezium, near the middle, light the whole nebula. The hottest, Theta¹ Orionis C at about 39,000 K, is the star this page starts with. Their light has hollowed out a cavity in the cloud, which is why we can see into it. More than 3,000 stars show here.',
    credit: 'NASA, ESA, M. Robberto (Space Telescope Science Institute/ESA) and the Hubble Space Telescope Orion Treasury Project Team', license: CC, source: 'https://esahubble.org/images/heic0601a/',
    by: 'Hubble', also: ['r-orion'],
  },
  lagoon: {
    name: 'The Lagoon Nebula',
    taken: 'VLT Survey Telescope (ESO), Chile, 2014',
    light: 'Five filters from near-ultraviolet to near-infrared, among them hydrogen’s red line, colored in order of wavelength.',
    width: 'about 70 to 85 light-years across',
    see: 'Red hydrogen made to glow by hot young O-type stars born inside it, crossed by dark lanes of dust.',
    credit: 'ESO/VPHAS+ team', license: CC, source: 'https://www.eso.org/public/images/eso1403a/',
  },
  carina: {
    name: 'The Carina Nebula',
    taken: 'VLT Survey Telescope (ESO), Chile, 2012',
    light: 'Blue, green and red filters plus hydrogen’s red line: close to natural color, with the hydrogen strengthened.',
    width: 'about 140 light-years across',
    see: 'Eta Carinae, one of this site’s nine stars, is the bright star just above the middle. Dozens of O-type stars here light one of the largest glowing clouds in the Milky Way, and dark dust lanes cut through it.',
    credit: 'ESO. Acknowledgement: VPHAS+ Consortium/Cambridge Astronomical Survey Unit', license: CC, source: 'https://www.eso.org/public/images/eso1250a/',
    by: 'VLT Survey Telescope', also: ['r-carina'],
  },
  catseye: {
    name: 'The Cat’s Eye Nebula',
    taken: 'Hubble Space Telescope, 2002',
    light: 'Three narrow filters, two for oxygen and one for hydrogen and nitrogen, each given a color: a map of where each element shines, not natural color.',
    width: 'about a light-year across',
    see: 'The faint rings around the bright core are the edges of shells the star shed, one pulse about every 1,500 years, before it threw off the bright inner nebula. Each holds about as much mass as all the Solar System’s planets. Real planetary nebulae are rarely the simple round shell drawn on this page.',
    credit: 'ESA, NASA, HEIC and The Hubble Heritage Team (STScI/AURA)', license: CC, source: 'https://esahubble.org/images/heic0414a/',
  },
  ring: {
    name: 'The Ring Nebula',
    taken: 'Hubble Space Telescope, released 2013',
    light: 'Seven filters, six of them narrow ones that each pass the light of one element (hydrogen, helium, oxygen, nitrogen, sulfur), with a color assigned to each: a map of the elements, not natural color.',
    width: 'about 1.6 light-years across',
    see: 'A ring only from here: it is a distorted doughnut seen nearly down its axis, with thinner gas filling the middle and stretching toward and away from us. The speck at the center is the star that shed it, on its way to becoming a white dwarf. Found in 1779 by Antoine Darquier, and by Messier the same month.',
    credit: 'NASA, ESA, and C. Robert O’Dell (Vanderbilt University)', license: CC, source: 'https://esahubble.org/images/heic1310a/',
  },
  helix: {
    name: 'The Helix Nebula',
    taken: 'MPG/ESO 2.2-meter telescope, La Silla, Chile, 2009',
    light: 'Blue, green and red filters: close to natural color.',
    width: 'about 5 light-years across',
    see: 'Blue-green from oxygen near the middle, where the central star’s ultraviolet is strongest; red from hydrogen and nitrogen farther out. That is the order this page’s spectrum predicts: oxygen needs the hottest light. Distant galaxies show through the thin gas.',
    credit: 'ESO', license: CC, source: 'https://www.eso.org/public/images/eso0907a/',
  },
  casa: {
    name: 'Cassiopeia A',
    taken: 'Chandra X-ray Observatory, a million seconds of exposure, 2004',
    light: 'X-rays only. Low, medium and high X-ray energies are shown as red, green and blue: nothing here is visible to the eye.',
    width: 'about 25 light-years; the outer green ring, the shock wave, is about 10 across',
    see: 'Gas heated to tens of millions of degrees by the blast, which is why a young remnant shines in X-rays. The point near the middle is the neutron star the explosion left, first seen in Chandra’s first image in 1999.',
    credit: 'NASA/CXC/GSFC/U.Hwang et al.', license: CHANDRA, source: 'https://chandra.harvard.edu/photo/2004/casa/',
  },
  tycho: {
    name: 'Tycho’s supernova remnant',
    taken: 'Chandra X-ray Observatory, with stars from the Digitized Sky Survey, 2011',
    light: 'X-rays: low energies in red (the star’s debris), high energies in blue (the blast wave). The stars around it are visible light.',
    width: 'about 55 light-years across, at a distance of about 10,000 light-years that is itself uncertain',
    see: 'No neutron star in the middle: a Type Ia supernova destroys the white dwarf completely. Tycho Brahe watched it appear in 1572.',
    credit: 'X-ray: NASA/CXC/Rutgers/K.Eriksen et al.; Optical: DSS', license: CHANDRA, source: 'https://chandra.harvard.edu/photo/2011/tycho/',
  },
  veil: {
    name: 'The Veil Nebula (western arc)',
    taken: 'WIYN 0.9-meter telescope, Kitt Peak, Arizona',
    light: 'Three narrow filters: hydrogen shown red, oxygen blue and sulfur green. Not natural color.',
    width: 'about 40 light-years across: one arc of the Cygnus Loop, which is several times larger',
    see: 'Thin threads where the shock wave runs into denser gas, glowing in the lines this page’s spectrum shows, sulfur among them. The bright star, 52 Cygni, is in the foreground and has nothing to do with it.',
    credit: 'T. A. Rector/University of Alaska Anchorage and WIYN/NOIRLab/NSF/AURA', license: CC, source: 'https://noirlab.edu/public/images/noao-veil-wiyn-0-9-m/',
  },
  orionCluster: {
    name: 'The Orion Nebula Cluster',
    taken: 'VLT Survey Telescope (ESO), Chile, 2017',
    light: 'Green, red and near-infrared filters plus hydrogen’s red line: close to natural color, with the hydrogen strengthened.',
    width: 'about 23 light-years across',
    see: 'Most of the cluster’s stars are hidden in the glow and dust of the cloud they formed in. In this survey’s measurements a 2017 study found three separate sequences of stars, which may be three bursts of star formation rather than one; this page gives a cluster’s stars a single age.',
    credit: 'ESO/G. Beccari', license: CC, source: 'https://www.eso.org/public/images/eso1723a/',
    by: 'VLT Survey Telescope', also: ['r-orion'],
  },
  hyades: {
    name: 'The Hyades',
    taken: 'Digitized Sky Survey 2: photographic plates from Schmidt telescopes, scanned',
    light: 'Plates taken through blue, red and near-infrared filters, shown as blue, green and red.',
    width: 'about 24 light-years across',
    see: 'A V of stars in Taurus, easy to see without a telescope. The brightest, Aldebaran, is not a member: it is about 65 light-years away, less than half as far. The cluster’s four red giants show orange, stars a little heavier than its turnoff that have left the main sequence.',
    credit: 'NOIRLab/NSF/AURA/Digitized Sky Survey 2', license: CC, source: 'https://noirlab.edu/public/images/noirlab2018e/', focus: '40% 50%',
  },
  m67: {
    name: 'Messier 67',
    taken: 'Mayall 4-meter telescope, Kitt Peak, Arizona, 1975',
    light: 'A black-and-white photographic plate.',
    width: 'about 29 light-years across',
    see: 'Hundreds of stars much like the Sun in age and makeup. With nothing heavier than about 1.3 Suns left on the main sequence, there are no bright blue stars.',
    credit: 'NOIRLab/NSF/AURA', license: CC, source: 'https://noirlab.edu/public/images/noao-02463/',
  },
  '47tuc': {
    name: '47 Tucanae',
    taken: 'VISTA survey telescope (ESO), Chile, 2013',
    light: 'Three bands of near-infrared light, shown blue to red in order of wavelength, so cool stars look orange as they would to the eye.',
    width: 'about 200 light-years across',
    see: 'The orange points scattered through it are red giants, the brightest stars left in a cluster 12 billion years old: the top right of the diagram in the panel.',
    credit: 'ESO/M.-R. Cioni/VISTA Magellanic Cloud survey. Acknowledgment: Cambridge Astronomical Survey Unit', license: CC, source: 'https://www.eso.org/public/images/eso1302a/',
  },
  m13: {
    name: 'Messier 13',
    taken: 'Mayall 4-meter telescope, Kitt Peak, Arizona',
    light: 'Blue and green visible light and near-infrared, shown as blue, green and red.',
    width: 'about 150 light-years across',
    see: 'Hundreds of thousands of old stars. The middle was built up from many short exposures so it would not burn out to white. The yellow-orange stars are red giants.',
    credit: 'T.A. Rector (University of Alaska Anchorage) and H. Schweiker (WIYN and NOIRLab/NSF/AURA)', license: CC, source: 'https://noirlab.edu/public/images/noao-m13kpno4m/',
  },
  // ---------- The star page (a note in "Worth knowing" carries each one) ----------
  sun: {
    name: 'Venus crossing the Sun',
    taken: 'Solar Dynamics Observatory (NASA), 6 June 2012',
    light: 'One narrow band of visible light near 617 nm, colored orange. The brightness is real; the color is not.',
    widthLabel: 'Scale', width: 'part of the Sun, which is 1.39 million kilometers across',
    see: 'Venus is the black disk at the edge. It is about a hundredth of the Sun’s width, close to Earth’s size, but at the time it was three to four times nearer to us than the Sun, so it looks about three and a half times bigger than it would beside it. The Sun’s edge is darker than its middle because there we see only its cooler outer layers; the dark spots are sunspots, cooler by roughly 1,500 to 2,000 K. Venus crosses the Sun in pairs eight years apart, more than a century between pairs: the next is in 2117.',
    credit: 'NASA/SDO, HMI', license: NASA, source: 'https://images.nasa.gov/details/GSFC_20171208_Archive_e001729', focus: '78% 35%',
  },
  proxima: {
    name: 'Proxima Centauri',
    taken: 'Hubble Space Telescope, released 2013',
    light: 'Red and near-infrared light, the colors where a red dwarf is brightest.',
    width: 'half an arcminute of sky',
    see: 'Even the nearest star is only a point. Its real disk is about a thousandth of an arcsecond wide, some 30,000 times narrower than this picture; the spikes and rings around it are made inside the telescope. It is far too faint to see without one.',
    credit: 'ESA/Hubble & NASA', license: CC, source: 'https://esahubble.org/images/potw1343a/',
  },
  sirius: {
    name: 'Sirius A and Sirius B',
    taken: 'Hubble Space Telescope, released 2005',
    light: 'Blue, red and near-infrared light.',
    width: 'about 40 times the Earth–Sun distance, at Sirius',
    see: 'Sirius A is overexposed on purpose so that Sirius B, the tiny dot at lower left, shows at all. The cross and the rings are made inside the telescope. The two circle each other every 50 years.',
    credit: 'NASA, ESA, H. Bond (STScI), and M. Barstow (University of Leicester)', license: CC, source: 'https://esahubble.org/images/heic0516a/',
  },
  siriusx: {
    name: 'Sirius in X-rays',
    taken: 'Chandra X-ray Observatory, 14 hours on 28 October 1999',
    light: 'Low-energy X-rays only, shown in pink and white by brightness.',
    width: 'about 200 times the Earth–Sun distance, at Sirius',
    see: 'Here the bright one is Sirius B. Its surface, about 25,000 K, gives off soft X-rays; Sirius A, at under 10,000 K, gives off almost none, and the faint smudge where it sits is probably its ultraviolet leaking through the detector’s filter. The six-pointed spike is made by a grating inside the telescope.',
    credit: 'NASA/SAO/CXC', license: CHANDRA, source: 'https://chandra.harvard.edu/photo/2000/0065/',
  },
  alphacen: {
    name: 'Alpha Centauri A and B',
    taken: 'Hubble Space Telescope, released 2016',
    light: 'Blue and near-infrared light.',
    width: 'about 70 times the Earth–Sun distance, at Alpha Centauri',
    see: 'A on the left, B on the right: two stars a little like the Sun, circling each other every 80 years. Proxima, the third member, is far off the picture.',
    credit: 'ESA/Hubble & NASA', license: CC, source: 'https://esahubble.org/images/potw1635a/',
  },
  betelgeuse: {
    name: 'Betelgeuse dimming',
    taken: 'Very Large Telescope (ESO), January 2019, then December 2019, January 2020 and March 2020',
    light: 'Visible light, sharpened by the telescope’s SPHERE instrument until the star’s disk shows; the color is added.',
    widthLabel: 'Size on the sky', width: 'the star’s disk is about 0.04 arcseconds wide, like a coin seen from 100 kilometers',
    see: 'One of the few stars whose surface can be pictured at all. Before, at left, it is evenly bright; during the Great Dimming its southern half, at the bottom, went dark. Astronomers concluded that a cloud of dust had formed in front of it from gas it had thrown off. Its brightness was back to normal by April 2020.',
    credit: 'ESO/M. Montargès et al.', license: CC, source: 'https://www.eso.org/public/images/eso2109a/', focus: '30% 50%',
  },
  etacar: {
    name: 'Eta Carinae and the Homunculus',
    taken: 'Hubble Space Telescope, released 2012',
    light: 'Three bands of ultraviolet, one of visible light and one for nitrogen’s red line, given colors: not natural color.',
    width: 'about a light-year across',
    see: 'The two lobes, called the Homunculus, are the more than ten Suns of gas and dust the star threw off in the Great Eruption of the 1840s, still flying outward. The star itself, with its companion, is the bright point where the lobes meet.',
    credit: 'ESA/Hubble & NASA', license: CC, source: 'https://esahubble.org/images/potw1208a/',
  },
  crab: {
    name: 'The Crab Nebula',
    taken: 'Hubble Space Telescope, 24 exposures, released 2005',
    light: 'Three narrow filters, for oxygen and sulfur, each given a color: a map of the elements, not natural color.',
    width: 'about 12 light-years across',
    see: 'The threads are the outer layers of the star that exploded in 1054, still flying outward. The pulsar is one of the two stars near the middle: the city-sized core left behind, spinning 30 times a second, whose wind of fast particles powers the nebula’s glow.',
    credit: 'NASA, ESA and Allison Loll/Jeff Hester (Arizona State University). Acknowledgement: Davide De Martin (ESA/Hubble)', license: CC, source: 'https://esahubble.org/images/heic0515a/',
  },
  // ---------- Stellar remnants ----------
  vela: {
    name: 'The Vela Pulsar',
    taken: 'Chandra X-ray Observatory, 89 hours in eight pointings, June to September 2010',
    light: 'X-rays only, shown in blue: nothing here is visible to the eye.',
    width: 'about 1.3 light-years across, at 950 light-years',
    see: 'The neutron star itself is the bright point in the middle, about 20 km across. The arcs and the curling jet are its wind: particles flung out by the spinning magnetic field at about half the speed of light, glowing in X-rays. Repeated images show the jet whipping about like a loose hose.',
    credit: 'NASA/CXC/Univ of Toronto/M.Durant et al', license: CHANDRA, source: 'https://chandra.harvard.edu/photo/2013/vela/',
  },

  // ---------- How stars are born ----------
  pillars: {
    name: 'The Pillars of Creation',
    taken: 'Hubble Space Telescope, 2014',
    light: 'Three narrow filters, for oxygen, hydrogen and sulfur, each given a color: not natural color.',
    width: 'about 7 light-years across; the tallest pillar is about 4 light-years tall',
    see: 'Columns of cold gas and dust in the Eagle Nebula, about 5,700 light-years away, being eaten away by ultraviolet light from hot young stars above the picture. The densest knots, at the pillars’ tips, are where new stars are still forming inside.',
    credit: 'NASA, ESA/Hubble and the Hubble Heritage Team', license: CC, source: 'https://esahubble.org/images/heic1501a/',
  },
  hh46: {
    name: 'The jets of HH 46/47',
    taken: 'ALMA radio telescopes and ESO’s New Technology Telescope, Chile, 2013',
    light: 'Visible light (pink and purple, left) with radio waves from carbon monoxide gas (orange and green, right).',
    width: 'about 3 light-years across',
    see: 'A star still forming, about 1,400 light-years away, shooting jets out of both poles at up to about 300 km/s. The jet coming toward us shows in visible light; the one going away is hidden behind dust and shows only to the radio telescopes. Where the jets hit the gas around them it glows: a Herbig–Haro object.',
    credit: 'ESO/ALMA (ESO/NAOJ/NRAO)/H. Arce. Acknowledgements: Bo Reipurth', license: CC, source: 'https://www.eso.org/public/images/eso1336a/',
  },
  hltau: {
    name: 'The disk around HL Tauri',
    taken: 'ALMA radio telescopes, Chile, 2014',
    light: 'Radio waves 1.3 millimeters long, from cold dust, colored orange: invisible to the eye.',
    width: 'about 250 times the Earth–Sun distance, about four times the width of Neptune’s orbit',
    see: 'A star no more than about a million years old, about 450 light-years away, inside a disk of gas and dust. The dark gaps may be lanes swept clear by planets forming in it. This was the sharpest picture ALMA had yet made.',
    credit: 'ALMA (ESO/NAOJ/NRAO)', license: CC, source: 'https://www.eso.org/public/images/eso1436a/',
  },

  // ---------- How stars die ----------
  sn1987a: {
    name: 'Supernova 1987A',
    taken: 'Hubble Space Telescope, January 2017',
    light: 'Blue, green, near-infrared and hydrogen’s red line: close to natural color, with the hydrogen strengthened.',
    width: 'about 120 light-years across, in the Large Magellanic Cloud, 168,000 light-years away',
    see: 'The nearest supernova seen since Kepler’s in 1604, and the first since then visible without a telescope. The bright ring is gas the star shed about 20,000 years before it exploded, now lit by the blast hitting it. Neutrinos from its collapsing core reached detectors on Earth hours before its light. In 2024 the Webb telescope found signs of the neutron star at its center.',
    credit: 'NASA, ESA, and R. Kirshner (Harvard-Smithsonian Center for Astrophysics and Gordon and Betty Moore Foundation) and P. Challis (Harvard-Smithsonian Center for Astrophysics)', license: CC, source: 'https://esahubble.org/images/heic1704a/',
  },
  n6946: {
    name: 'N6946-BH1: a star that vanished',
    taken: 'Hubble Space Telescope, 2007 (left) and 2015 (right)',
    light: 'Visible and near-infrared light, colored.',
    widthLabel: 'Scale', width: 'a small patch of the galaxy NGC 6946, 22 million light-years away',
    see: 'In 2007 a star of about 25 Suns shines in the circle. In 2009 it brightened to over a million Suns for a few months, then faded out of sight, with no supernova: it looked like a star collapsing straight into a black hole. That is now in doubt. In 2024 the Webb telescope found an infrared source there that may instead be two stars that merged.',
    credit: 'NASA, ESA, and C. Kochanek (OSU)', license: CC, source: 'https://esahubble.org/images/opo1719b/',
  },

  // ---------- Type Ia supernovae ----------
  sn1994d: {
    name: 'Supernova 1994D',
    taken: 'Hubble Space Telescope, 1994',
    light: 'Visible light.',
    widthLabel: 'Scale', width: 'the galaxy NGC 4526, in the Virgo Cluster, about 55 million light-years away',
    see: 'The bright point at lower left is a Type Ia supernova: one white dwarf, for a few weeks about as bright as the middle of its galaxy, which holds billions of stars. How bright one gets at its peak can be told from how fast it fades, and explosions like it are how astronomers found, in 1998, that the universe’s expansion is speeding up.',
    credit: 'NASA/ESA, The Hubble Key Project Team and The High-Z Supernova Search Team', license: CC, source: 'https://esahubble.org/images/opo9919i/',
  },
  sn1006: {
    name: 'The remnant of SN 1006',
    taken: 'Chandra X-ray Observatory, 24 pointings, released 2013',
    light: 'X-rays: low, medium and high energies shown as red, green and blue.',
    width: 'about 70 light-years across',
    see: 'What is left of the supernova of 1006, perhaps the brightest ever recorded: at its peak brighter than Venus. A Type Ia, so there is no neutron star in the middle, only the white dwarf’s debris and the blast wave running ahead of it.',
    credit: 'NASA/CXC/Middlebury College/F.Winkler', license: CHANDRA, source: 'https://chandra.harvard.edu/photo/2013/sn1006/',
  },
  kepler: {
    name: 'Kepler’s supernova remnant',
    taken: 'Chandra X-ray Observatory, with stars from the Digitized Sky Survey, released 2013',
    light: 'X-rays: low, medium and high energies shown as red, green and blue. The stars are visible light.',
    width: 'about 45 to 60 light-years across, depending on its distance, which is uncertain',
    see: 'Johannes Kepler watched it appear in 1604: the last supernova in the Milky Way seen with the naked eye. It was a Type Ia, and a long Chandra study found its blast running into gas shed before the explosion: evidence that the white dwarf was fed by a red giant companion rather than merging with another white dwarf.',
    credit: 'X-ray: NASA/CXC/NCSU/M.Burkey et al; Optical: DSS', license: CHANDRA, source: 'https://chandra.harvard.edu/photo/2013/kepler/',
  },
  // The Milky Way page. The panorama is kept at 2400 pixels wide, not 1600: it holds the whole sky.
  milkyway: {
    name: 'The Milky Way across the whole sky',
    taken: 'An ordinary digital camera, from ESO’s La Silla and Paranal observatories in Chile and from La Palma in the Canary Islands, August 2008 to February 2009',
    light: 'Visible light, processed to show the sky as the eye sees it on a dark night, though far deeper: close to natural color.',
    widthLabel: 'Covers', width: 'the entire sky, every direction around Earth, unrolled flat like a map of the world',
    see: 'Our galaxy’s disk, seen from inside it. The sky is laid out so the band runs straight across, with the center of the galaxy, toward Sagittarius, in the middle. There the bulge swells above and below the band, and dark lanes of dust split it. Below right are the Large and Small Magellanic Clouds; the small smudge at lower left is the Andromeda galaxy. Almost 300 patches of sky, each photographed four times: nearly 1,200 pictures.',
    credit: 'ESO/S. Brunier', license: CC, source: 'https://www.eso.org/public/images/eso0932a/',
  },
  sgra: {
    name: 'Sagittarius A*, the black hole at the center',
    taken: 'The Event Horizon Telescope: eight radio observatories around the world, from Hawaii to the South Pole, linked into one Earth-sized telescope. Observed April 2017, published May 2022',
    light: 'Radio waves 1.3 millimeters long, far too long for the eye. The brightness is measured; the orange is chosen.',
    widthLabel: 'Size on the sky', width: 'the ring is 52 millionths of an arcsecond across, like a doughnut on the Moon seen from Earth. At 27,000 light-years that is about 64 million kilometers, a little over half the width of Mercury’s orbit',
    see: 'Not the black hole itself, which gives off nothing, but hot gas swirling around it, its light bent by the hole’s gravity into a ring around a dark middle, the shadow. The ring is about two and a half times as wide as the black hole itself (25 million kilometers), just what Einstein’s theory predicts for 4 million Suns. The gas changes within minutes, so this is an average of thousands of pictures made from the data; the bright knots are less certain than the ring.',
    credit: 'EHT Collaboration', license: CC, source: 'https://www.eso.org/public/images/eso2208-eht-mwa/',
  },
  // The active galaxies page. Credits, filters and fields of view read from each image's page 2026-12-04; widths
  // use the distances that page gives. Markarian 421 and TON 618 have none: they are points of light.
  'a-cena': {
    name: 'Centaurus A: the galaxy, its jets and inner lobes',
    taken: 'Three telescopes: the MPG/ESO 2.2-meter telescope at La Silla, Chile (visible light), the APEX radio dish in Chile, and the Chandra X-ray Observatory. Published 2009',
    light: 'Visible light in close to natural color, with two kinds of light the eye cannot see laid over it in chosen colors: radio waves just under a millimeter long in orange, and X-rays in blue.',
    width: 'about 80,000 light-years across',
    see: 'The white glow is the elliptical galaxy, crossed by the dark lane of dust from a spiral it swallowed. Out of its center, at right angles to nothing in the galaxy, come two jets: the blue streak to the upper left is one of them in X-rays, and the orange clouds at both ends are the inner lobes they feed, glowing in radio waves. The blue arc at the lower right is gas heated where a lobe pushes outward. All of this is the inner part: the full radio lobes reach some twenty times farther on each side, far beyond this picture.',
    credit: 'ESO/WFI (Optical); MPIfR/ESO/APEX/A.Weiss et al. (Submillimetre); NASA/CXC/CfA/R.Kraft et al. (X-ray)', license: CC, source: 'https://www.eso.org/public/images/eso0903a/',
  },
  'a-n1068': {
    name: 'NGC 1068 (Messier 77)',
    taken: 'Hubble Space Telescope, published 2013',
    light: 'Yellow-green and near-infrared light, plus a narrow filter for the red light of glowing hydrogen: close to natural color, with the hydrogen clouds made pinker.',
    width: 'about 34,000 light-years across: the inner part of a galaxy about 100,000 wide',
    see: 'A spiral galaxy seen from above, with lanes of dust and pink clouds where stars are forming. The bright point at its center is all this picture shows of the engine: we see it from the side, through its dust ring, so the disk and fast clouds are hidden, and it was light bounced off gas above the ring that gave them away in 1985. Each pixel here is about 20 light-years wide, so the dust ring’s inner edge, the fast clouds, the disk and the black hole all fit well inside the single brightest one.',
    credit: 'NASA, ESA & A. van der Hoeven', license: CC, source: 'https://esahubble.org/images/heic1305a/',
  },
  'a-n4151': {
    name: 'NGC 4151, the middle of the galaxy',
    taken: 'Chandra X-ray Observatory (observed 2008), the 1-meter Jacobus Kapteyn Telescope on La Palma, and the Very Large Array radio telescope in New Mexico. Published 2011',
    light: 'None of it is visible color. X-rays are shown in blue, the red light of glowing hydrogen in yellow, and radio waves from cold hydrogen gas in red.',
    width: 'about 45,000 light-years across',
    see: 'The blue glow in the middle is gas a few thousand light-years out giving off X-rays, lit and heated by the nucleus: the page’s slow clouds, and proof that the black hole’s light and winds reach far into its galaxy. The red is cold hydrogen in the galaxy’s inner arms, some of it drifting inward, and the yellow dots along it are places where stars have just formed. The engine itself is the white point at the center.',
    credit: 'X-ray: NASA/CXC/CfA/J.Wang et al.; Optical: Isaac Newton Group of Telescopes, La Palma/Jacobus Kapteyn Telescope, Radio: NSF/NRAO/VLA', license: CHANDRA, source: 'https://chandra.harvard.edu/photo/2011/n4151/',
  },
  'a-3c273': {
    name: '3C 273, the first quasar, and its jet',
    taken: 'Hubble Space Telescope (Wide Field and Planetary Camera 2), published 2013',
    light: 'Blue and yellow-green light: close to natural color.',
    width: 'about 600,000 light-years across',
    see: 'It looks like a star, which is what “quasar” means: quasi-stellar. The point is the disk around the black hole, outshining its whole galaxy many times over; the four spikes are made inside the telescope, as for any bright point. The galaxy is the faint haze around it. The streak to the upper left is the jet, about 200,000 light-years long, seen in visible light. The other smudges are galaxies that happen to lie in the same direction.',
    credit: 'ESA/Hubble & NASA', license: CC, source: 'https://esahubble.org/images/potw1346a/',
  },
  'a-cyga': {
    name: 'Cygnus A in X-rays',
    taken: 'Chandra X-ray Observatory (23 days of exposure, 2016 to 2017) over a Hubble Space Telescope picture. Published 2019',
    light: 'X-rays, shown in purple, over visible light in natural color. The labels and the inset are Chandra’s.',
    width: 'about 540,000 light-years across',
    see: 'The galaxy is the bright spot in the middle, and the orange points are stars of our own galaxy in front. The purple is gas at tens of millions of degrees that fills the cluster of galaxies around it. The two jets have blown a hollow in that gas, shaped like a football, and at each end is a hot spot where a jet rams into the gas beyond, over 200,000 light-years from the black hole. The page’s radio lobes are the insides of this hollow; in X-rays they show as its edge.',
    credit: 'X-ray: NASA/CXC/Columbia Univ./A. Johnson et al.; Optical: NASA/STScI', license: CHANDRA, source: 'https://chandra.harvard.edu/photo/2019/cyga/',
  },
  // The active Sun page. Dates, instruments and credits read from each image's page 2026-12-06. The pages for the
  // coronal holes and the prominence do not say which ultraviolet band was used, so neither does this.
  's-ar2192': {
    name: 'The giant spot group of October 2014',
    taken: 'Solar Dynamics Observatory (NASA), 23 October 2014',
    light: 'One narrow band of visible light, colored orange. The brightness is real; the color is not: the Sun is white.',
    widthLabel: 'Scale', width: 'the whole Sun, 1.39 million kilometers across; the group is about 130,000 km long, ten Earths side by side',
    see: 'Region 12192, the largest group of spots in 24 years. Each spot has a black middle, the umbra, and a paler fringe, the penumbra; a group this size is dozens of them packed together. The Sun’s edge is darker than its middle because there we see only its higher, cooler gas. The few small groups elsewhere are what an ordinary one looks like.',
    credit: 'NASA/SDO', license: NASA, source: 'https://images.nasa.gov/details/GSFC_20171208_Archive_e000923', focus: '47% 66%',
  },
  's-loops': {
    name: 'Coronal loops over a group of spots',
    taken: 'Solar Dynamics Observatory (NASA), 24 October 2014',
    light: 'Two pictures laid together: an extreme-ultraviolet image, sharpened, in white, over a map of the magnetic field at the surface in chosen colors (blue and orange for the two directions).',
    widthLabel: 'Scale', width: 'a few hundred thousand kilometers across',
    see: 'The white threads are hot gas held along magnetic field lines. They rise from field of one direction and come down in field of the other, which is why this page draws its loops from one spot of a pair to the other. The longest reach far outside the group, to other patches of field.',
    credit: 'NASA/SDO/HMI/AIA/LMSAL', license: NASA, source: 'https://images.nasa.gov/details/GSFC_20171208_Archive_e000820',
  },
  's-prom': {
    name: 'A hedgerow prominence',
    taken: 'Solar Dynamics Observatory (NASA), 23 May 2017',
    light: 'Extreme ultraviolet, colored red.',
    widthLabel: 'Scale', width: 'about a third of the Sun’s width',
    see: 'At the edge, on the right, cooler gas hangs in the corona like a row of bushes, held up by magnetic field. Over two days it was pushed and pulled about as that field shifted. Seen against the disk instead of the sky, the same thing would be a dark thread: a filament.',
    credit: 'NASA/GSFC/Solar Dynamics Observatory', license: NASA, source: 'https://images.nasa.gov/details/PIA21650', focus: '70% 35%',
  },
  's-holes': {
    name: 'Two coronal holes',
    taken: 'Solar Dynamics Observatory (NASA), 16 March 2015',
    light: 'Extreme ultraviolet, from gas at around a million degrees, in a chosen color.',
    widthLabel: 'Scale', width: 'the whole Sun, 1.39 million kilometers across',
    see: 'The two dark patches are coronal holes: places where the field opens into space and the gas streams away instead of collecting and glowing. The one near the south pole covered 6 to 8 percent of the Sun, among the largest polar holes seen in decades. Arcs of closed field show everywhere else, clearest over the lower right edge.',
    credit: 'NASA/Goddard/SDO', license: NASA, source: 'https://images.nasa.gov/details/GSFC_20171208_Archive_e000759',
  },
  's-cme2012': {
    name: 'A filament erupts, 31 August 2012',
    taken: 'Solar Dynamics Observatory (NASA), 31 August 2012',
    light: 'Two bands of extreme ultraviolet blended: one from gas at tens of thousands of degrees (red) and one from gas near a million (gold). The colors are chosen.',
    widthLabel: 'Scale', width: 'the whole Sun, 1.39 million kilometers across',
    see: 'At the lower left a long filament that had hung in the corona for days lets go and is thrown into space: the start of a mass ejection, which left at over 1,400 km a second. It was not aimed at Earth but brushed past, and auroras followed three nights later.',
    credit: 'NASA/GSFC/SDO', license: NASA, source: 'https://images.nasa.gov/details/GSFC_20171208_Archive_e001661', focus: '22% 68%',
  },
  's-eclipse': {
    name: 'The total eclipse of 2 July 2019',
    taken: 'La Silla Observatory (ESO), Chile, 2 July 2019',
    light: 'Visible light, natural color.',
    widthLabel: 'Scale', width: 'the black disk is the Moon, the same size on the sky as the Sun: half a degree',
    see: 'With the Moon covering the Sun the corona shows: here in the shape it takes near the minimum of the cycle, drawn out along one line, the Sun’s equator, with little over the poles. The orange band is daylight from beyond the Moon’s shadow.',
    credit: 'ESO/P. Aniol, M. Druckmüller, P. Horálek', license: CC, source: 'https://www.eso.org/public/images/eso1912ad/', focus: '42% 25%',
  },
  // The kinds-of-galaxy page. Widths use the distances that page gives (the middle of a range where it gives one).
  'g-m87': {
    name: 'Messier 87 and its jet',
    taken: 'Hubble Space Telescope, published 2000',
    light: 'Ultraviolet, blue, green and near-infrared light, shown from blue to red: close to natural color, with the ultraviolet making the jet bluer.',
    width: 'about 8,000 light-years across: only the very middle of a galaxy over 100,000 light-years wide',
    see: 'The smooth yellow glow is what an elliptical is: billions of old stars and nothing else, with no dust, no arms and no young blue stars. The points scattered through it are globular clusters. The blue streak is a jet of particles thrown out at nearly the speed of light from beside the black hole at the bright center, about 5,000 light-years long.',
    credit: 'The Hubble Heritage Team (STScI/AURA) and NASA/ESA', license: CC, source: 'https://esahubble.org/images/opo0020a/', focus: '35% 35%',
  },
  'g-m32': {
    name: 'Messier 32, beside Andromeda',
    taken: '0.9-meter telescope, Kitt Peak, Arizona',
    light: 'Seven filters from violet to red, including hydrogen’s red line and oxygen’s green one, combined into natural color.',
    width: 'about 42,000 light-years across',
    see: 'Messier 32 is the small bright ball at the bottom, just off the edge of Andromeda’s disk: a whole galaxy of old stars packed into a few thousand light-years. The fuzzier oval at upper right is Andromeda’s other close companion, Messier 110, also an elliptical.',
    credit: 'T.A.Rector and B.A.Wolpa/NOIRLab/NSF/AURA/', license: CC, source: 'https://noirlab.edu/public/images/noao-m31/', focus: '50% 95%',
  },
  'g-m59': {
    name: 'Messier 59',
    taken: 'Hubble Space Telescope, published 2019',
    light: 'Visible light from blue-green to deep red, shown in those colors: close to natural color.',
    width: 'about 50,000 light-years across',
    see: 'An oval of old yellow stars, brightest in the middle and fading smoothly with no edge: the shape the slider draws at E5. The specks around it are its globular clusters and far more distant galaxies. Hubble did find one surprise here: a small disk with some young stars near the core.',
    credit: 'ESA/Hubble & NASA, P. Cote', license: CC, source: 'https://esahubble.org/images/potw1921a/',
  },
  'g-n5866': {
    name: 'NGC 5866, the Spindle galaxy',
    taken: 'Hubble Space Telescope, 2006',
    light: 'Blue, green and red filters, shown in those colors: close to natural color.',
    width: 'about 36,000 light-years across',
    see: 'A lenticular almost exactly edge-on. A thin dark lane of dust cuts across a bright bulge, with a flat disk of stars along it and a wide faint halo around both, but no arms and no pink clouds of star birth. The lane shows it has a disk; the missing arms and gas make it S0.',
    credit: 'NASA, ESA, and The Hubble Heritage Team (STScI/AURA)', license: CC, source: 'https://esahubble.org/images/opo0624a/',
  },
  'g-sombrero': {
    name: 'The Sombrero galaxy',
    taken: 'Hubble Space Telescope, 2003, published 2004',
    light: 'Blue, green and near-infrared light, shown as blue, green and red: close to natural color.',
    width: 'about 90,000 light-years across',
    see: 'A spiral seen from just six degrees above its edge. The dark ring is the dust in its disk; the white glow swelling above and below is its bulge, one of the largest of any spiral, which is why it sits at the Sa end. The real bulge is larger still than the one drawn on this page.',
    credit: 'NASA/ESA and The Hubble Heritage Team (STScI/AURA)', license: CC, source: 'https://esahubble.org/images/opo0328a/',
  },
  'g-m31': {
    name: 'The Andromeda galaxy',
    taken: '0.9-meter telescope, Kitt Peak, Arizona',
    light: 'Seven filters from violet to red, including hydrogen’s red line and oxygen’s green one, combined into natural color.',
    width: 'about 42,000 light-years across: the middle third of the galaxy',
    see: 'The yellow bulge of old stars fills the middle; around it dark lanes of dust and bluer arms wind tightly, seen at a steep slant (77 degrees from face-on). The pink dots along the arms are clouds where stars are forming. The bright ball below the disk is the dwarf elliptical Messier 32, and the oval at upper right Messier 110.',
    credit: 'T.A.Rector and B.A.Wolpa/NOIRLab/NSF/AURA/', license: CC, source: 'https://noirlab.edu/public/images/noao-m31/',
  },
  'g-m51': {
    name: 'The Whirlpool galaxy',
    taken: 'Hubble Space Telescope, January 2005',
    light: 'Blue, green and near-infrared light, plus a narrow filter for hydrogen’s red glow: close to natural color, with the star-forming clouds made to stand out.',
    width: 'roughly 75,000 light-years across; its distance is uncertain by a quarter',
    see: 'Two arms, traced from the yellow middle all the way out: a “grand design” spiral. Along the inside edge of each arm runs a dark lane of dust; just outside it, pink clouds where stars are being born; then the blue of the young stars themselves. The yellow smudge at the end of one arm is the companion galaxy NGC 5195, passing behind.',
    credit: 'NASA, ESA, S. Beckwith (STScI), and The Hubble Heritage Team (STScI/AURA)', license: CC, source: 'https://esahubble.org/images/heic0506a/',
  },
  'g-n1300': {
    name: 'NGC 1300',
    taken: 'Hubble Space Telescope, September 2004, published 2005',
    light: 'Blue, green and near-infrared light, plus a narrow filter for hydrogen’s red glow: close to natural color.',
    width: 'about 100,000 light-years across',
    see: 'A straight bar of old yellow stars across the middle, with thin dust lanes running along it, and one arm springing from each end. The arms do not reach the center, as they do in a spiral without a bar. Blue young stars and pink clouds are strung along the arms, not the bar.',
    credit: 'NASA, ESA, and The Hubble Heritage Team (STScI/AURA)', license: CC, source: 'https://esahubble.org/images/opo0501a/',
  },
  'g-m33': {
    name: 'The Triangulum galaxy',
    taken: 'VLT Survey Telescope (ESO), Chile, published 2014',
    light: 'Green and red filters plus a narrow one for hydrogen’s red glow, which makes the star-forming clouds stand out.',
    width: 'about 55,000 light-years across',
    see: 'Almost no bulge, and arms that are loose, patchy and branching rather than two clean curves. The red patches everywhere are clouds of hydrogen lit by newborn stars; the largest, NGC 604, is one of the biggest star nurseries known in our group of galaxies.',
    credit: 'ESO', license: CC, source: 'https://www.eso.org/public/images/eso1424a/',
  },
  'g-lmc': {
    name: 'The Large Magellanic Cloud',
    taken: 'Dark Energy Camera, Blanco 4-meter telescope, Cerro Tololo, Chile, published 2020',
    light: 'Visible light from green to deep red and a little near-infrared, shown as natural-looking color.',
    width: 'about 26,000 light-years across',
    see: 'A bar of stars with no bulge at its middle, and around it a lopsided haze with one ragged arm: a Magellanic spiral, the last step before irregular. The pink patches are star-forming clouds; the brightest, at the upper left end of the bar, is the Tarantula Nebula.',
    credit: 'CTIO/NOIRLab/NSF/AURA/SMASH/D. Nidever (Montana State University) Acknowledgment: Image processing: Travis Rector (University of Alaska Anchorage), Mahdi Zamani & Davide de Martin', license: CC, source: 'https://noirlab.edu/public/images/noirlab2030a/', focus: '40% 30%',
    by: 'Dark Energy Camera', also: ['r-lmc'],
  },
  'g-smc': {
    name: 'The Small Magellanic Cloud',
    taken: 'Dark Energy Camera, Blanco 4-meter telescope, Cerro Tololo, Chile, published 2020',
    light: 'Visible light from green to deep red and a little near-infrared, shown as natural-looking color.',
    width: 'about 19,000 light-years across',
    see: 'No middle, no arms, no symmetry: a blue haze of stars with pink star-forming clouds scattered across it. The bright ball at upper right is not part of it: that is 47 Tucanae, a globular cluster of the Milky Way, more than ten times nearer.',
    credit: 'CTIO/NOIRLab/NSF/AURA/SMASH/D. Nidever (Montana State University) Acknowledgment: Image processing: Travis Rector (University of Alaska Anchorage), Mahdi Zamani & Davide de Martin', license: CC, source: 'https://noirlab.edu/public/images/noirlab2030b/',
  },
  // The mergers page. Widths are each picture's field of view times the distance the page gives.
  'm-mice': {
    name: 'The Mice (NGC 4676)',
    taken: 'Hubble Space Telescope, April 2002',
    light: 'Blue, orange and near-infrared light: close to natural color.',
    width: 'about 280,000 light-years',
    see: 'Two spiral galaxies about 160 million years after their first close pass. The long straight tail on the right is a curved one seen edge-on; the left galaxy’s tail curls away toward the bottom. Blue knots along the tails are clusters of stars born since the pass. A bridge of stars joins the two bodies.',
    credit: 'NASA, Holland Ford (JHU), the ACS Science Team and ESA', license: CC, source: 'https://esahubble.org/images/heic0206b/',
  },
  'm-antennae': {
    name: 'The Antennae (NGC 4038 and 4039)',
    taken: 'Hubble Space Telescope, 2004 and 2005',
    light: 'Blue, green and near-infrared light, plus a narrow filter for hydrogen’s red glow: close to natural color, with the star-forming clouds made to stand out.',
    width: 'roughly 45,000 to 70,000 light-years; the distance is disputed',
    see: 'The two bodies, already overlapping; the long tails that give the pair its name lie far outside this picture. The two orange blobs are the old centers. Between and around them, dark dust, pink clouds of glowing hydrogen and blue clusters of newborn stars: the burst of star formation a merger sets off.',
    credit: 'NASA, ESA, and the Hubble Heritage Team (STScI/AURA)-ESA/Hubble Collaboration. Acknowledgement: B. Whitmore (Space Telescope Science Institute) and James Long (ESA/Hubble).', license: CC, source: 'https://esahubble.org/images/heic0615a/',
  },
  'm-cartwheel': {
    name: 'The Cartwheel galaxy',
    taken: 'James Webb Space Telescope, 2022',
    light: 'Infrared light, from just beyond red out to wavelengths thirty times longer, shown in chosen colors: blue for stars, orange-red for dust.',
    width: 'about 340,000 light-years',
    see: 'A ring galaxy, with two smaller companions on the left. The bright outer ring is the wave set off when a small galaxy fell through the middle, now squeezing gas into new stars; a second, smaller ring surrounds the center. The red spokes are dust. Which companion did it is not settled: it may be one outside this picture.',
    credit: 'NASA, ESA, CSA, STScI', license: CC, source: 'https://esawebb.org/images/weic2211a/',
  },
  'm-arp220': {
    name: 'Arp 220',
    taken: 'Hubble Space Telescope, released 2008',
    light: 'Blue and near-infrared light, with green made from the two: close to natural color.',
    width: 'about 200,000 light-years',
    see: 'One tangled body where two spirals have nearly finished merging. Dark dust lanes cross the middle and hide the two centers, about 1,200 light-years apart, and most of the galaxy’s light with them: in infrared it is a hundred times brighter than this picture suggests. Faint plumes of stars around it are what is left of the tails.',
    credit: 'NASA, ESA, the Hubble Heritage Team (STScI/AURA)-ESA/Hubble Collaboration and A. Evans (University of Virginia, Charlottesville/NRAO/Stony Brook University)', license: CC, source: 'https://esahubble.org/images/heic0810bf/',
  },
  'm-n7252': {
    name: 'NGC 7252, “Atoms for Peace”',
    taken: 'MPG/ESO 2.2-meter telescope, La Silla, Chile, released 2010',
    light: 'Blue and red light: close to natural color. This is the middle of a wider picture.',
    width: 'about 450,000 light-years',
    see: 'One galaxy made from two. The round, smooth body already looks like an elliptical, but two long tails and the loops and shells around the body are the wreckage of two disks, still falling back. The nickname comes from the loops, which reminded people of the drawing of an atom.',
    credit: 'ESO', license: CC, source: 'https://www.eso.org/public/images/eso1044a/',
  },
  // The Sun, Earth and Moon page.
  'l-epic2017': {
    name: 'The Moon’s shadow on the United States, 21 August 2017',
    taken: 'EPIC camera on the DSCOVR spacecraft, 1.5 million km from Earth toward the Sun, 21 August 2017',
    light: 'Visible light, natural color. One of twelve pictures the camera took of the shadow crossing North America.',
    widthLabel: 'Scale', width: 'Earth is 12,742 km wide; the dark smudge is the Moon’s shadow',
    see: 'The whole sunlit side of Earth, with the Moon’s shadow over the United States. Nearly all of the smudge is the outer shadow, where the Sun was partly covered; the spot where it was fully covered was about 115 km wide, too small to pick out here. It is the picture this page computes, with real clouds.',
    credit: 'NASA EPIC Team', license: NASA, source: 'https://www.nasa.gov/image-article/nasas-epic-view-of-2017-eclipse-across-america/',
  },
  'l-lunar': {
    name: 'The Moon in Earth’s shadow, 15 May 2022',
    taken: 'A small telescope at ESO’s Paranal Observatory, Chile, 15 May 2022, during totality',
    light: 'Visible light, natural color. A camera gathers light for longer than the eye: the eclipsed Moon looks far dimmer than this.',
    widthLabel: 'Scale', width: 'the Moon is 3,474 km wide and half a degree across on the sky',
    see: 'A different total eclipse from March 2025’s, three years earlier. The whole Moon is inside Earth’s dark shadow, lit only by sunlight bent through Earth’s air, which has lost its blue on the way. One side is brighter than the other, as the side nearer the shadow’s edge is.',
    credit: 'F. Aedo, F. Durán/ESO', license: CC, source: 'https://www.eso.org/public/images/potw2221a/',
  },
  // The Nancy Grace Roman Space Telescope's first images, released 7 December 2026. Fields of view, filters, colors
  // and credits read from each image's page on science.nasa.gov 2026-12-08; widths are the cropped picture's share
  // of the field of view times the distance this site uses. All were taken during commissioning, before the
  // telescope's focus was fully tuned. Abell 3128 (a galaxy cluster) is left out: no page here is about one.
  'r-orion': {
    name: 'The Orion Nebula, in infrared',
    taken: 'Nancy Grace Roman Space Telescope, 8 October 2026, early in its first weeks in space, before its focus was fully tuned: eight fields stitched together, about 10 hours in all',
    light: 'Red light and near-infrared through four filters, from 0.6 to 2.1 thousandths of a millimeter, colored blue to red in order of wavelength. The colors are chosen: most of this light is invisible to the eye.',
    width: 'about 35 light-years across, the whole nebula and the dark clouds around it',
    see: 'Infrared passes through dust that blocks visible light, so this shows what Hubble’s picture cannot: the blue glow in the middle is the cavity lit by the Trapezium’s stars, and above it, in the dark cloud that looks empty in visible light, are red young stars still wrapped in dust, and red and orange threads where their jets strike the gas around them and make its hydrogen molecules glow. Some of the faint smudges are galaxies far behind the cloud.',
    credit: 'Image: NASA, STScI, Caltech/IPAC; Image Processing: Joseph DePasquale (STScI), Robert Hurt (Caltech/IPAC), Alyssa Pagan (STScI), Dario Fadda (STScI), Maxime Rizzo (NASA-GSFC)', license: STSCI, source: 'https://science.nasa.gov/asset/roman/orion-nebula/',
    by: 'Roman, in infrared',
  },
  'r-carina': {
    name: 'Gum 31, in the Carina Nebula complex, in infrared',
    taken: 'Nancy Grace Roman Space Telescope, 23 October 2026: three fields stitched together, 9 hours in all',
    light: 'Red light and near-infrared through seven filters, from 0.6 to 2.1 thousandths of a millimeter, colored blue to red in order of wavelength. The colors are chosen.',
    width: 'about 160 light-years across',
    see: 'Not the part of the complex with Eta Carinae, which is off the picture about one and a half degrees away, but its northwest edge. The round bubble in the middle, Gum 31, was blown by the young star cluster NGC 3324 inside it, whose light and winds pushed the gas back and lit it; Webb’s “Cosmic Cliffs” are a small stretch of its rim. The spiky stars at lower right are an older cluster, NGC 3293. The twelve spikes on bright stars come from the struts that hold Roman’s second mirror.',
    credit: 'Image: NASA, STScI, Caltech/IPAC; Image Processing: Joseph DePasquale (STScI), Alyssa Pagan (STScI), Robert Hurt (Caltech/IPAC), Dario Fadda (STScI), Maxime Rizzo (NASA-GSFC)', license: STSCI, source: 'https://science.nasa.gov/asset/roman/carina-nebula-complex/',
    by: 'Roman, in infrared',
  },
  'r-lmc': {
    name: 'The bar of the Large Magellanic Cloud, in infrared',
    taken: 'Nancy Grace Roman Space Telescope, 9 and 10 November 2026: about 28 hours, while it was being calibrated',
    light: 'Red light and near-infrared through seven filters, from 0.6 to 2.1 thousandths of a millimeter, colored blue to red in order of wavelength. The colors are chosen.',
    width: 'about 4,000 light-years across: a slice of the bar, about an eighth of the galaxy’s width',
    see: 'Ten to fifteen million stars, each seen on its own. The orange ones are mostly red giants, the brightest old stars at this distance. The fuzzy white balls are star clusters, the violet wisps are gas lit by young stars, and the small orange ovals are galaxies far behind. Roman looked several times, and stars that changed between looks were found among them: pulsing RR Lyrae stars, and eclipsing pairs, which give the distance to the whole galaxy.',
    credit: 'Image: NASA, STScI, Caltech/IPAC; Image Processing: Alyssa Pagan (STScI), Joseph DePasquale (STScI), Robert Hurt (Caltech/IPAC), Dario Fadda (STScI), Maxime Rizzo (NASA-GSFC), Rachel Akeson (Caltech/IPAC), Andrea Bellini (STScI)', license: STSCI, source: 'https://science.nasa.gov/asset/roman/large-magellanic-cloud/',
    by: 'Roman, in infrared',
  },
  'r-center': {
    name: 'The middle of the Milky Way, in infrared',
    taken: 'Nancy Grace Roman Space Telescope, 7 to 20 October 2026, before its focus was fully tuned: 28 fields stitched together',
    light: 'Red light and near-infrared through five filters, from 0.6 to 2.1 thousandths of a millimeter, colored blue to red in order of wavelength. The colors are chosen.',
    width: 'about 1,500 light-years across',
    see: 'About 300 million stars, counted one by one. The disk runs across the picture; the black branching shapes are dust clouds in it, thick enough to block even infrared. Dust lets red light through more easily than blue, so the stars turn from blue at the top, away from the plane, to orange along it, behind more dust. The small, bright orange patch in the band, left of the middle, is the crowd of stars around Sagittarius A*, the black hole at the very center.',
    credit: 'Image: NASA, STScI, Caltech/IPAC; Image Processing: Alyssa Pagan (STScI), Joseph DePasquale (STScI), Robert Hurt (Caltech/IPAC), Dario Fadda (STScI), Maxime Rizzo (NASA-GSFC)', license: STSCI, source: 'https://science.nasa.gov/asset/roman/galactic-center/', focus: '40% 62%',
  },
  'r-fornaxa': {
    name: 'Fornax A, a galaxy still settling after a merger',
    taken: 'Nancy Grace Roman Space Telescope, 10 November 2026: one field, 9 hours',
    light: 'Red light and near-infrared through four filters, from 0.6 to 2.1 thousandths of a millimeter, colored blue to red in order of wavelength. The colors are chosen.',
    width: 'nearly a million light-years across, at about 65 million light-years away',
    see: 'The large galaxy in the middle, NGC 1316, is what galaxies that began merging about 3 billion years ago have become so far: the merger is well along but not finished. Around it, stars from them hang in faint shells and loops: stars that fell in on long, stretched orbits linger where they turn back, at the far ends of their swings, and pile up into arcs. The smaller galaxy up and to the left, NGC 1317, is a spiral seen face-on, with a ring around its middle. Behind both are thousands of far more distant galaxies.',
    credit: 'Image: NASA, STScI, Caltech/IPAC; Image Processing: Alyssa Pagan (STScI), Joseph DePasquale (STScI), Robert Hurt (Caltech/IPAC), Dario Fadda (STScI), Maxime Rizzo (NASA-GSFC)', license: STSCI, source: 'https://science.nasa.gov/asset/roman/fornax-a/', focus: '45% 45%',
  },
};
// File names in public/photos/ for the keys that differ from them.
const FILE = { orionNebula: 'orion-hst', orionCluster: 'orion-vst', 'g-m32': 'g-m31' };

export const photoSrc = (id) => `/photos/${FILE[id] ?? id}.jpg`;
export const thumbSrc = (id) => `/photos/thumb/${FILE[id] ?? id}.jpg`;
