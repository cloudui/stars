import sun from './sun.js';
import proxima from './proxima.js';
import sirius from './sirius.js';
import betelgeuse from './betelgeuse.js';
import deltacep from './deltacep.js';
import eta from './eta.js';
import siriusb from './siriusb.js';
import crab from './crab.js';
import arcturus from './arcturus.js';

// The Sun first, because it is where the page opens. The picker groups them by stage.
export const STARS = [sun, proxima, sirius, arcturus, deltacep, betelgeuse, eta, siriusb, crab];
export const GROUPS = ['In their prime', 'Late in life', 'Remnants'];
