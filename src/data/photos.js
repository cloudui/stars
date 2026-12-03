// Real photographs of objects the site models, for comparing the model with
// what a telescope records. One place for every page that shows them.
//
// Each image is a resized copy (1600 pixels on its long side, plus a 240-pixel
// thumbnail) in public/photos/, of an image published by an observatory:
//   ESO, ESA/Hubble and NOIRLab release their images under Creative Commons
//   Attribution 4.0, on condition that the full credit line is shown, unaltered.
//   Chandra (NASA/CXC/SAO) claims no copyright and asks for its credit line.
// The credit lines below are copied from each image's own page (`source`),
// checked 2026-12-03, as were the telescopes, filters and fields of view.
//
// `width` is the width of the whole picture, worked out from the field of view on the source page and the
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
    width: 'a wide view of the sky; the dish in front is one of ALMA’s 12-meter radio antennas',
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
    see: 'Eta Carinae, one of this site’s eight stars, is the bright star just above the middle. Dozens of O-type stars here light one of the largest glowing clouds in the Milky Way, and dark dust lanes cut through it.',
    credit: 'ESO. Acknowledgement: VPHAS+ Consortium/Cambridge Astronomical Survey Unit', license: CC, source: 'https://www.eso.org/public/images/eso1250a/',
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
};

// File names in public/photos/ for the keys that differ from them.
const FILE = { orionNebula: 'orion-hst', orionCluster: 'orion-vst' };

export const photoSrc = (id) => `/photos/${FILE[id] ?? id}.jpg`;
export const thumbSrc = (id) => `/photos/thumb/${FILE[id] ?? id}.jpg`;
