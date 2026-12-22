// Everyone in the city, described for the tailor. Garments go on in order: legs, body, coat, over-layers, hair, hat, glasses.
import { person } from './tailor.js';

const def = (id, name, role, style, spec) => { const build = person({ id, seed: [...id].reduce((a, x) => a * 31 + x.charCodeAt(0), 7) >>> 0, ...spec }); return { id, name, role, build, style: { sway: spec.sex === 'f' ? 1 : 0.6, arms: 0.9, ...style } }; };
const BLACK = ['#29262c', '#17151a', '#4a454e'], DARK = ['#3a2b25', '#211815', '#5e483c'], BROWN = ['#6b4931', '#43301f', '#936b4a'], RED = ['#7d3c26', '#522417', '#ab6040'], BLONDE = ['#d6a552', '#a87c34', '#f4d083'], GREY = ['#8f8d90', '#66646a', '#bab8ba'], WHITE = ['#d3d0cb', '#a19e9c', '#efede9'];

export const MAIN = [
  def('audrey', 'Audrey', 'Brassmarket', { arms: 0.5 }, {
    sex: 'f', wide: 0.96, shape: [0.98, 0.95], skin: 'fair', eyes: 'green', eyeSize: 1.08, lids: 1.05, hair: ['#d8a95f', '#aa7c3c', '#f4d08a'], browColor: '#9a7040', lashes: 1.8, lip: '#d97f86',
    wear: [['skirt', { color: '#8fa595', full: 1.04, ruffles: [[0.30, 0.09, '#efe9da'], [0.20, 0.10, '#efe9da']], over: { color: '#a7b8a6', hem: 0.36, open: 0.8, trim: '#efe6cf' } }], ['bodice', { color: '#a7b8a6', lace: '#f6f1e6', sash: '#efe6cf', buttons: 6, bow: '#efe6cf', gem: '#2f7a58' }], ['sleeves', { kind: 'puff', color: '#a7b8a6', lower: '#f3ede0', cuff: '#efe6cf' }], ['necklace'], ['hands', { glove: '#fbf1e2' }], ['basket'],
      ['hair', { style: 'loose', front: 'curtain', length: 0.34, frame: 0.12, lift: 0.002, ribbon: true }], ['ribbon', { color: '#f6f1e6' }], ['earrings', { color: '#2f8a62' }]],
  }),
  def('alger', 'Alger', 'Cinderwater pilot', { sway: 0.9, brow: 0.45, greet: 'chest' }, {
    sex: 'm', tall: 1.04, wide: 1.07, shape: [1.03, 1.03], skin: 'tan', eyes: 'blue', lids: 0.86, brows: 1.25, stubble: 0.45, hair: ['#1f2944', '#131a2e', '#384a6b'], face: { jaw: 1, nose: 1.1 }, mouthW: 1.08,
    wear: [['trousers', { color: '#26262c', boots: { top: 0.44, color: '#2a1b14', fold: '#4c3220' } }], ['shirt', { color: '#e6dcc6', open: 1, lace: true }], ['coat', { color: '#34445e', lining: '#5d2b28', hem: 0.40, open: 1.15, buttons: 4, metal: '#c59547', lapel: 0.46, cuff: '#46597a', trim: '#22304a' }], ['sash', { color: '#5a3722', leather: true, w: 0.042 }], ['belt', { color: '#742f28', cloth: true, h: 0.040, off: 0.026 }], ['belt', { color: '#3a2417', h: 0.017, off: 0.032 }], ['mantle', { color: '#2b3a54', drop: 0.135, border: '#c59547', off: 0.002 }], ['hands', { glove: '#241c1b' }],
      ['hair', { style: 'collar', front: 'uneven', part: -1, mess: 0.6, length: 0.32, drop: 2 }]],
  }),
  def('klein', 'Klein', 'Saint Vey’s square', { greet: 'hat' }, {
    sex: 'm', tall: 0.985, wide: 0.93, shape: [0.96, 1.0], skin: 'fair', eyes: 'brown', lids: 0.95, hair: ['#33272a', '#1c1517', '#57433d'], face: { jaw: 0.65, nose: 0.9 },
    wear: [['trousers', { color: '#22222b' }], ['shirt', { color: '#ded7ca' }], ['neckwear', { kind: 'tie', color: '#17171d' }], ['waistcoat', { color: '#34333f', chain: true }], ['coat', { color: '#2b2c3a', hem: 0.40, buttons: 3, metal: '#8c8a92', open: 0.9 }], ['hands', { glove: '#15151a' }], ['hung', { kind: 'cane', side: 1 }],
      ['hair', { style: 'short', front: 'uneven', part: -1, drop: 1 }], ['hat', { kind: 'top', color: '#1d1d26', band: '#5a2327' }], ['spectacles', { color: '#c39a4c' }]],
  }),
  def('xio', 'Xio', 'Witness inquiry', { stride: 0.95 }, {
    sex: 'f', tall: 0.86, wide: 0.95, headScale: 1.02, shape: [1.04, 0.92], skin: 'rosy', eyes: 'green', eyeSize: 1.10, lids: 1.05, brows: 1.35, hair: ['#e0b96e', '#b48b46', '#f9de9c'], browColor: '#a0783a', lashes: 1.4, mouthW: 1.05,
    wear: [['trousers', { color: '#ded2bd', boots: { top: 0.40, color: '#3a2519', fold: '#6a4427' } }], ['shirt', { color: '#e4dccc' }], ['coat', { color: '#1d5654', lining: '#c9b27a', hem: 0.72, closed: true, buttons: 4, metal: '#d9b155', trim: '#e2d7bd', lapelColor: '#e2d7bd', slit: 0.35, cuff: '#e2d7bd' }], ['belt', { color: '#4a2c1c', y: 1.19 }], ['epaulettes'], ['neckwear', { kind: 'bow', color: '#1b1a20' }], ['hands'], ['book', { color: '#53382d' }],
      ['hair', { style: 'bob', front: 'uneven', mess: 0.6, drop: 2, lift: 0.004 }]],
  }),
  def('fors', 'Fors', 'Field notes', { sway: 1.15 }, {
    sex: 'f', tall: 0.97, wide: 0.95, shape: [0.95, 1.06], skin: 'fair', eyes: 'blue', lids: 0.84, hair: RED, lashes: 1.7, lip: '#c96f6a', browY: -0.0008,
    wear: [['skirt', { color: '#6b4c43', full: 0.95, hem: 0.07, bands: [[0.13, 0.006, '#e8dcc6'], [0.16, 0.004, '#e8dcc6']], over: { color: '#476174', hem: 0.44, open: 0.55, trim: '#d8c9ae' } }], ['bodice', { color: '#476174', vee: 0.75, under: '#efe6d6', trim: '#d8c9ae', sash: '#6b4c43', buttons: 5 }], ['sleeves', { kind: 'puff', size: 0.86, color: '#476174', lower: '#476174', cuff: '#e8dcc6' }], ['neckwear', { kind: 'cravat', color: '#e8dcc6', gem: '#3f6fa3' }], ['hands'], ['book', { color: '#3a2a35' }],
      ['hair', { style: 'loose', front: 'sweep', part: 1, length: 0.40, frame: 0.16, mess: 0.4, lift: 0.003 }]],
  }),
  def('derrick', 'Derrick', 'Lantern Row', { brow: 0.1, greet: 'chest' }, {
    sex: 'm', tall: 1.075, wide: 1.05, shape: [1.055, 0.96], skin: 'fair', eyes: 'brown', eyeSize: 1.04, brows: 1.2, hair: ['#cf9636', '#9c6d24', '#efc25f'], browColor: '#8f6a2c', mouthW: 1.08,
    wear: [['trousers', { color: '#614a30', boots: { top: 0.42, color: '#3b271b', fold: '#6b4a2f' } }], ['shirt', { color: '#cfc0a2', open: 0.4 }], ['coat', { color: '#dbc69f', lining: '#8d7446', hem: 0.60, open: 1.05, buttons: 3, metal: '#b98132', cuff: '#432829', cuffButtons: 0, trim: '#a5884f', lapelColor: '#c8ad7c' }], ['belt', { color: '#43282a', off: 0.030 }], ['hands', { glove: '#432829' }], ['hung', { kind: 'lantern', side: 1 }],
      ['hair', { style: 'short', front: 'uneven', mess: 0.7, lift: 0.004, frontLift: 0.004 }]],
  }),
  def('leonard', 'Leonard', 'Under the railway', { sway: 0.9, hang: 0.02, greet: 'chest' }, {
    sex: 'm', tall: 1.005, wide: 0.96, shape: [0.965, 1.05], skin: 'fair', eyes: 'green', lids: 0.82, tilt: 0.0004, hair: ['#25232c', '#141319', '#454452'], face: { jaw: 0.75, nose: 0.95 }, mouthW: 1.06,
    wear: [['trousers', { color: '#23232a' }], ['shirt', { color: '#e6dfd3', open: 0.85 }], ['waistcoat', { color: '#39353f' }], ['coat', { color: '#262a35', lining: '#6d2028', hem: 0.36, buttons: 3, metal: '#77757e', open: 1.1, lapel: 0.42 }], ['hands', { glove: '#a3252a' }],
      ['hair', { style: 'collar', front: 'uneven', part: 1, mess: 0.8, length: 0.22, drop: 4, lift: 0.003 }]],
  }),
  def('emlyn', 'Emlyn', 'Morrow Terrace', { sway: 0.45, brow: 0.35 }, {
    sex: 'm', tall: 1.005, wide: 0.92, shape: [0.95, 0.99], skin: 'pale', eyes: 'red', lids: 0.80, tilt: 0.0010, lashes: 1.15, hair: ['#2a2836', '#181722', '#4a4a5e'], face: { jaw: 0.55, nose: 0.9 }, lip: '#b9656a', mouthW: 0.94,
    wear: [['trousers', { color: '#211d26' }], ['shirt', { color: '#efe9e0' }], ['neckwear', { kind: 'cravat', color: '#f2ece2', gem: '#a5263a' }], ['waistcoat', { color: '#5b1f2b', chain: true, rough: 0.5 }], ['coat', { color: '#322934', lining: '#7d2230', hem: 0.34, buttons: 3, metal: '#c59a4e', lapelColor: '#1c171f', cuff: '#1c171f', trim: '#b08a48' }], ['hands', { glove: '#efe7d8' }], ['doll'],
      ['hair', { style: 'collar', front: 'back', length: 0.10, lift: 0.002 }]],
  }),
  def('dunn', 'Dunn', 'Nighthawks captain', { sway: 0.4, brow: 0.3, greet: 'hat' }, {
    sex: 'm', tall: 1.03, wide: 1.02, shape: [1.01, 1.03], skin: 'fair', eyes: 'grey', lids: 0.86, age: 0.75, stubble: 0.25, hair: BLACK, hairline: 5, brows: 1.15,
    wear: [['trousers', { color: '#1f2026' }], ['shirt', { color: '#d9d3c8' }], ['neckwear', { kind: 'tie', color: '#3a1f22' }], ['waistcoat', { color: '#3a3c44', chain: true }], ['coat', { color: '#25282f', hem: 0.30, buttons: 4, open: 0.85, lapel: 0.42, lapelColor: '#33363e' }], ['hands', { glove: '#17181c' }], ['hung', { kind: 'cane', color: '#1c1a1d', side: 1 }],
      ['hair', { style: 'short', front: 'back', lift: -0.005 }], ['hat', { kind: 'half', color: '#20242b', band: '#0f1114' }]],
  }),
  def('daly', 'Daly', 'Spirit medium', { sway: 1.1, arms: 0.45 }, {
    sex: 'f', tall: 1.0, wide: 0.95, shape: [0.95, 1.02], skin: 'pale', eyes: 'blue', eyeSize: 1.03, lids: 0.88, tilt: 0.0008, hair: ['#243c48', '#14252e', '#41606c'], lashes: 2.0, lip: '#8d4a63',
    wear: [['skirt', { color: '#1f2c35', full: 0.95, over: { color: '#315966', hem: 0.26, open: 0.7, trim: '#c09a55' } }], ['bodice', { color: '#24353f', vee: 0.5, under: '#315966', trim: '#c09a55', gem: '#4d86b8', sash: '#16212a' }], ['sleeves', { kind: 'puff', size: 0.8, color: '#24353f', lower: '#d6c5ba', cuff: '#c09a55' }], ['mantle', { color: '#1c2a33', full: true, drop: 0.20, off: 0.004, border: '#c09a55', clasp: '#c09a55' }], ['hands', { nail: '#3a4d63' }],
      ['hair', { style: 'loose', front: 'sweep', part: -1, length: 0.24, frame: 0.10 }], ['earrings', { color: '#3f7fc0' }], ['hood', { color: '#283a44' }]],
  }),
];

export const STORY = [
  def('mara', 'Mara Vale', 'Tenant struck off the register', { arms: 0.6 }, {
    sex: 'f', tall: 0.975, wide: 0.94, shape: [0.97, 0.98], skin: 'fair', eyes: 'grey', eyeSize: 1.05, hair: BROWN, lashes: 1.35,
    wear: [['skirt', { color: '#5a4a5e', full: 0.86, hem: 0.08 }], ['bodice', { color: '#d9cdb8', buttons: 7, sash: '#3c3040', collar: '#efe6d6' }], ['sleeves', { kind: 'puff', size: 0.9, color: '#d9cdb8', cuff: '#efe6d6' }], ['neckwear', { kind: 'bow', color: '#7a2f3a' }], ['shawl', { color: '#6d3541' }], ['hands'], ['hair', { style: 'bun', front: 'sweep', part: -1, loose: true }]],
  }),
  def('rill', 'H. Rill', 'Ferryman', { sway: 0.8, brow: 0.2, greet: 'chest' }, {
    sex: 'm', tall: 0.98, wide: 1.05, shape: [1.05, 1.0], skin: 'tan', eyes: 'grey', age: 0.9, lids: 0.84, hair: GREY, belly: 0.015, brows: 1.3,
    wear: [['trousers', { color: '#37342f', boots: { top: 0.42, color: '#1f1a17', fold: '#3a2d23' } }], ['shirt', { color: '#b9ad97' }], ['coat', { color: '#2f3d48', hem: 0.66, closed: true, buttons: 4, metal: '#a98a4e', slit: 0.22, trim: '#1f2830' }], ['scarf', { color: '#7a3b2e', tail: 0 }], ['hands', { glove: '#4a382a' }], ['hung', { kind: 'lantern', side: 1 }], ['hair', { style: 'short', front: 'side' }], ['beard', { kind: 'full', length: 0.016 }], ['cap', { color: '#27313a' }]],
  }),
  def('anselm', 'Father Anselm', 'Saint Vey’s nave', { sway: 0.4, greet: 'chest' }, {
    sex: 'm', tall: 1.0, wide: 1.02, shape: [1.03, 1.02], skin: 'fair', eyes: 'blue', age: 1, lids: 0.84, hair: WHITE, hairline: 10, belly: 0.025,
    wear: [['trousers', { color: '#1b1a1e' }], ['shirt', { color: '#1d1c21' }], ['coat', { color: '#24222a', hem: 0.09, closed: true, stand: true, single: true, buttons: 13, toHem: true, metal: '#3a3842', slit: 0.03, flare: 0.72 }], ['clerical'], ['belt', { color: '#4b3678', cloth: true, h: 0.032, off: 0.024 }], ['mantle', { color: '#2b2833', full: true, drop: 0.17, border: '#4b3678' }], ['necklace', { color: '#c09a55' }], ['hands'], ['book', { color: '#3a1d20' }], ['hair', { style: 'short', front: 'back', lift: -0.005 }], ['beard', { kind: 'full', length: 0.022 }]],
  }),
  def('cassian', 'Brother Cassian', 'Saint Vey’s nave', { sway: 0.5, greet: 'chest' }, {
    sex: 'm', tall: 1.01, wide: 0.95, shape: [0.98, 1.0], skin: 'brown', eyes: 'brown', hair: BLACK,
    wear: [['trousers', { color: '#2b2420' }], ['shirt', { color: '#3a3029' }], ['coat', { color: '#4b3f36', hem: 0.10, closed: true, stand: true, buttons: 0, slit: 0.03, flare: 0.75 }], ['clerical'], ['belt', { color: '#b39a6c', cloth: true, h: 0.011, off: 0.026 }], ['mantle', { color: '#42372f', full: true, drop: 0.19 }], ['hands'], ['hung', { kind: 'lantern', side: 1 }], ['hair', { style: 'short', front: 'side' }]],
  }),
  def('merlin', 'Merlin Hermes', 'Evening Post', { sway: 0.7, greet: 'hat' }, {
    sex: 'm', tall: 1.0, wide: 0.95, shape: [0.98, 1.01], skin: 'fair', eyes: 'brown', hair: BROWN, stubble: 0.15,
    wear: [['trousers', { color: '#4b4036' }], ['shirt', { color: '#e2d9c8' }], ['neckwear', { kind: 'bow', color: '#6b2f2a' }], ['waistcoat', { color: '#7a5b3a', stripe: true }], ['coat', { color: '#5f5142', hem: 0.56, buttons: 2 }], ['satchel', { papers: true }], ['hands'], ['book', { color: '#2f3a45' }], ['hair', { style: 'short', front: 'side', part: 1 }], ['hat', { kind: 'bowler', color: '#4a3d31', band: '#2b211a' }]],
  }),
  def('gehrman', 'Gehrman Sparrow', 'Café Wren', { sway: 0.4, brow: 0.7, greet: 'hat' }, {
    sex: 'm', tall: 1.02, wide: 0.96, shape: [0.955, 1.02], skin: 'pale', eyes: 'black', lids: 0.78, tilt: 0.0005, hair: BLACK, face: { jaw: 0.85, nose: 1 }, mouthW: 0.95,
    wear: [['trousers', { color: '#1a1a1f' }], ['shirt', { color: '#e6e1d8' }], ['neckwear', { kind: 'bow', color: '#141318' }], ['waistcoat', { color: '#2b2a31', chain: true }], ['coat', { color: '#1c1c22', hem: 0.28, buttons: 3, metal: '#8b8890', lapelColor: '#2a2932' }], ['hands', { glove: '#d8d2c6' }], ['hair', { style: 'short', front: 'side', part: -1 }], ['hat', { kind: 'half', color: '#17171c', band: '#2f2d36' }], ['spectacles', { color: '#8d8b90' }]],
  }),
  def('dwayne', 'Dwayne Dantès', 'Cathedral steps', { sway: 0.5, greet: 'hat' }, {
    sex: 'm', tall: 1.04, wide: 1.02, shape: [1.0, 1.03], skin: 'fair', eyes: 'blue', age: 0.7, lids: 0.88, hair: ['#4a4648', '#302d30', '#77737a'], hairline: 5, belly: 0.008,
    wear: [['trousers', { color: '#2c2a31' }], ['shirt', { color: '#efe9de' }], ['neckwear', { kind: 'cravat', color: '#63425a', gem: '#c09a55' }], ['waistcoat', { color: '#6a5a44', chain: true, rough: 0.5 }], ['coat', { color: '#323849', hem: 0.34, buttons: 4, lapelColor: '#3b283c', metal: '#c9a45a' }], ['brooch', { at: [0.50, 1.40] }], ['hands', { glove: '#e6dfd1' }], ['hung', { kind: 'cane', color: '#241c21', side: 1 }], ['hair', { style: 'short', front: 'back', lift: -0.005 }], ['beard', { kind: 'sideburns', color: '#8c8176' }], ['hat', { kind: 'top', color: '#372c3e', band: '#866654' }]],
  }),
  def('amon', 'Amon', 'Seen on the rooftops', { sway: 0.5, brow: 0.1, greet: 'hat' }, {
    sex: 'm', tall: 1.0, wide: 0.92, shape: [0.945, 1.0], skin: 'pale', eyes: 'black', lids: 0.84, tilt: 0.0006, hair: BLACK, face: { jaw: 0.55 }, mouthW: 1.12,
    wear: [['trousers', { color: '#15151a' }], ['shirt', { color: '#201f26', stand: true }], ['coat', { color: '#1a1a22', hem: 0.12, closed: true, stand: true, single: true, buttons: 8, metal: '#6e6b78', slit: 0.12, flare: 0.8 }], ['mantle', { color: '#15151b', full: true, drop: 0.24, border: '#34323e' }], ['hands'], ['hair', { style: 'collar', front: 'uneven', part: -1, mess: 0.4, length: 0.12, drop: 2 }], ['hat', { kind: 'pointed', color: '#1b1b24', band: '#3b3846' }], ['spectacles', { monocle: true, color: '#c9ccd2' }]],
  }),
  def('reinette', 'Reinette Tinekerr', '“Payment.” “Accepted.”', { sway: 0.9, arms: 0.35, hang: 0.34, greet: 'chest' }, {
    sex: 'f', headless: true, shape: [1, 1], skin: 'pale', eyes: 'red', lids: 0.95, hair: ['#d9bb7e', '#a88548', '#f0dcae'], browColor: '#a08048', lashes: 1.9, lip: '#b25a63', face: {},
    wear: [['skirt', { color: '#241a26', full: 1.0, ruffles: [[0.24, 0.10, '#3c2836'], [0.15, 0.10, '#3c2836']], over: { color: '#3a1826', hem: 0.30, open: 0.8, trim: '#8d7446' } }], ['bodice', { color: '#2c1a28', lace: '#4a3444', sash: '#17101a', buttons: 7, gem: '#a5263a' }], ['sleeves', { kind: 'puff', size: 1.05, color: '#3a1826', lower: '#241a26', cuff: '#8d7446' }], ['hands'], ['heads']],
  }),
  def('watchman', 'Night officer', 'Nighthawks patrol', { sway: 0.4, brow: 0.35, greet: 'hat' }, {
    sex: 'm', tall: 1.02, wide: 1.03, shape: [1.03, 1.0], skin: 'fair', eyes: 'grey', hair: DARK, stubble: 0.2,
    wear: [['trousers', { color: '#22262d', boots: { top: 0.40, color: '#17171a' } }], ['shirt', { color: '#1f242b' }], ['coat', { color: '#28303a', hem: 0.50, closed: true, stand: true, buttons: 5, metal: '#c9ced6', slit: 0.22, trim: '#7c8792' }], ['belt', { color: '#17171a', off: 0.026 }], ['sash', { color: '#17171a', leather: true, w: 0.032 }], ['hands', { glove: '#17181c' }], ['hung', { kind: 'lantern', side: 1 }], ['hair', { style: 'short', front: 'side' }], ['beard', { kind: 'moustache' }], ['hat', { kind: 'kepi', color: '#28303a', band: '#7c8792' }]],
  }),
];

export const TOWN = [
  def('tess', 'Tess Finch', 'Typesetter, Evening Post', { stride: 1 }, {
    sex: 'f', tall: 0.95, wide: 0.95, shape: [1.03, 0.95], skin: 'rosy', eyes: 'brown', hair: RED, brows: 1.15, lashes: 1.2,
    wear: [['skirt', { color: '#4a4f57', full: 0.8, hem: 0.12 }], ['shirt', { color: '#d5cab6' }], ['sleeves', { kind: 'shirt', color: '#d5cab6', rolled: true }], ['neckwear', { kind: 'tie', color: '#2a2d33' }], ['apron', { color: '#6b5a46', bib: true, hem: 0.34 }], ['hands'], ['hair', { style: 'bun', front: 'blunt', mess: 0.4 }]],
  }),
  def('bram', 'Bram Vale', 'Coffee roaster', { sway: 0.8, greet: 'chest' }, {
    sex: 'm', tall: 1.03, wide: 1.13, shape: [1.08, 0.98], skin: 'brown', eyes: 'brown', hair: BLACK, belly: 0.035, age: 0.35,
    wear: [['trousers', { color: '#3a3129' }], ['shirt', { color: '#cbb894' }], ['sleeves', { kind: 'shirt', color: '#cbb894', rolled: true }], ['waistcoat', { color: '#6c4128' }], ['apron', { color: '#8a6d49', hem: 0.50 }], ['hands'], ['hair', { style: 'short', front: 'side' }], ['beard', { kind: 'full', length: 0.014 }]],
  }),
  def('marr', 'Canon Marr', 'Cathedral canon', { sway: 0.35, brow: 0.3, greet: 'chest' }, {
    sex: 'm', tall: 0.99, wide: 0.98, shape: [0.98, 1.07], skin: 'pale', eyes: 'grey', age: 1, lids: 0.8, hair: GREY, hairline: 14,
    wear: [['trousers', { color: '#1b1a1e' }], ['shirt', { color: '#1b1a1e' }], ['coat', { color: '#3a1f2b', hem: 0.09, closed: true, stand: true, single: true, buttons: 13, toHem: true, metal: '#c09a55', slit: 0.03, flare: 0.72 }], ['clerical'], ['belt', { color: '#201018', cloth: true, h: 0.032, off: 0.024 }], ['mantle', { color: '#ded6c6', full: true, drop: 0.15, border: '#c09a55' }], ['hands'], ['hair', { style: 'short', front: 'back', lift: -0.005 }], ['spectacles', { color: '#c09a55' }]],
  }),
  def('eda', 'Eda Rill', 'Night watch', { sway: 0.7, brow: 0.2 }, {
    sex: 'f', tall: 1.0, wide: 1.0, shape: [1.02, 1.0], skin: 'tan', eyes: 'grey', lids: 0.88, hair: DARK, brows: 1.3, lashes: 1.0, age: 0.3,
    wear: [['trousers', { color: '#2b2f36', boots: { top: 0.38, color: '#1c1917' } }], ['shirt', { color: '#cfc7b7' }], ['coat', { color: '#38454f', hem: 0.42, closed: true, buttons: 4, metal: '#c9ced6', slit: 0.30, trim: '#1f272d' }], ['belt', { color: '#1c1917', y: 1.19 }], ['scarf', { color: '#8a6a3c', tail: 0 }], ['hands', { glove: '#2a2320' }], ['hung', { kind: 'lantern', side: 1 }], ['hair', { style: 'bun', front: 'sweep' }], ['cap', { color: '#2b343b' }]],
  }),
  def('hester', 'Hester Grew', 'Seamstress', { arms: 0.5 }, {
    sex: 'f', tall: 0.94, wide: 1.02, shape: [1.04, 0.99], skin: 'rosy', eyes: 'blue', age: 0.9, lids: 0.86, hair: GREY, lashes: 1.0,
    wear: [['skirt', { color: '#5d3f4d', full: 0.95 }], ['bodice', { color: '#6f4a5b', buttons: 6, collar: '#efe6d6', sash: '#4a303d' }], ['sleeves', { kind: 'puff', size: 0.9, color: '#6f4a5b', cuff: '#efe6d6' }], ['apron', { color: '#e0d7c6', hem: 0.28 }], ['shawl', { color: '#4d5a4f', drop: 0.17 }], ['hands'], ['hair', { style: 'bun', front: 'curtain', size: 0.026, knot: 18 }], ['spectacles', { color: '#b8924e' }]],
  }),
  def('ivo', 'Ivo Pike', 'Letter carrier', { stride: 1.05, greet: 'hat' }, {
    sex: 'm', tall: 0.98, wide: 0.95, shape: [1.02, 0.97], skin: 'dark', eyes: 'brown', hair: BLACK, mouthW: 1.08,
    wear: [['trousers', { color: '#2a3344' }], ['shirt', { color: '#ded6c6' }], ['coat', { color: '#34486a', hem: 0.70, closed: true, stand: true, single: true, buttons: 7, metal: '#d0a652', slit: 0.10, trim: '#a83a34', collarColor: '#a83a34' }], ['satchel', { papers: true, color: '#6a4227' }], ['hands'], ['hair', { style: 'short', front: 'side' }], ['hat', { kind: 'kepi', color: '#34486a', band: '#a83a34' }]],
  }),
  def('nell', 'Nell Wick', 'Dispensing chemist', {}, {
    sex: 'f', tall: 0.99, wide: 0.94, shape: [0.96, 1.03], skin: 'fair', eyes: 'violet', lids: 0.92, hair: BLACK, lashes: 1.4,
    wear: [['skirt', { color: '#3f4f49', full: 0.86 }], ['bodice', { color: '#efe8da', buttons: 6, sash: '#2e3a35' }], ['sleeves', { kind: 'puff', size: 0.86, color: '#efe8da', cuff: '#d9d0bf' }], ['neckwear', { kind: 'bow', color: '#4e7566' }], ['apron', { color: '#d5dcd4', bib: true, hem: 0.30 }], ['hands'], ['hair', { style: 'bob', front: 'blunt', lift: 0.002 }], ['spectacles', { color: '#77747a' }]],
  }),
  def('garr', 'Garr Denne', 'Foundry foreman', { sway: 0.8, brow: 0.4, greet: 'chest' }, {
    sex: 'm', tall: 1.05, wide: 1.13, shape: [1.08, 1.02], skin: 'tan', eyes: 'grey', lids: 0.84, bald: true, hair: DARK, age: 0.7, brows: 1.4, belly: 0.02,
    wear: [['trousers', { color: '#35312e', boots: { top: 0.30, color: '#241a14' } }], ['shirt', { color: '#8f8472', open: 0.6 }], ['sleeves', { kind: 'shirt', color: '#8f8472', rolled: true }], ['apron', { color: '#5a3a26', bib: true, hem: 0.44 }], ['hands', { glove: '#6b4a30' }], ['beard', { kind: 'full', length: 0.030 }]],
  }),
  def('sela', 'Sela Reed', 'Municipal lamplighter', { stride: 1.05 }, {
    sex: 'f', tall: 0.98, wide: 0.95, shape: [0.99, 0.96], skin: 'dark', eyes: 'gold', eyeSize: 1.03, hair: BLACK, lashes: 1.3,
    wear: [['trousers', { color: '#4a4338', boots: { top: 0.36, color: '#33241a', fold: '#5a3f2a' } }], ['shirt', { color: '#d8cbb0' }], ['waistcoat', { color: '#6a5231' }], ['coat', { color: '#7b5a2e', hem: 0.66, buttons: 2, metal: '#d0a652', open: 1.1 }], ['scarf', { color: '#b8642c', short: true }], ['hands', { glove: '#33241a' }], ['hung', { kind: 'lantern', side: 1 }], ['hair', { style: 'bob', front: 'curtain', frame: 0.0, mess: 0.4 }], ['cap', { color: '#4a4338' }]],
  }),
];

// Passers-by: a few silhouettes, recoloured and reshaped by number so no two in view match.
const pick = (a, r) => a[Math.floor(r() * a.length)], roll = (n) => { let s = (n * 2654435761 + 12345) >>> 0; return () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }; };
const CLOTH = ['#3b4350', '#4d4038', '#3f4a42', '#5a4a3a', '#4a3a45', '#2e3238', '#5c5247', '#3a4a55'], BRIGHT = ['#6d3541', '#3f5e5a', '#7a5b3a', '#5a5478', '#8a6a3c', '#46597a', '#6e4a5e'], LINEN = ['#ded5c4', '#d2c6ae', '#e6dfd2', '#c9bfae'], HAIRS = [BLACK, DARK, BROWN, BROWN, RED, BLONDE, GREY];
export function passer(n) {
  const r = roll(n + 1), sex = n % 2 ? 'f' : 'm', old = r() < 0.3, main = pick(CLOTH, r), hue = pick(BRIGHT, r), linen = pick(LINEN, r), skin = pick(['fair', 'rosy', 'fair', 'tan', 'brown', 'dark'], r), kind = Math.floor(n / 2) % 4, front = pick(['side', 'uneven', 'back'], r), hat = pick(['bowler', 'half', 'top', 'wide'], r);
  const body = { sex, tall: 0.95 + r() * 0.10, wide: 0.93 + r() * 0.15, shape: [0.95 + r() * 0.12, 0.95 + r() * 0.11], skin, eyes: skin === 'dark' || skin === 'brown' ? 'brown' : pick(['brown', 'grey', 'blue', 'green'], r), lids: 0.82 + r() * 0.2, hair: old ? pick([GREY, WHITE], r) : skin === 'dark' || skin === 'brown' ? BLACK : pick(HAIRS, r), age: old ? 0.9 : r() * 0.4, stubble: sex === 'm' && r() < 0.4 ? 0.35 : 0, belly: r() < 0.35 ? 0.025 : 0, brows: 0.9 + r() * 0.5, mouthW: 0.92 + r() * 0.18 };
  const men = [
    [['trousers', { color: '#33312f' }], ['shirt', { color: linen }], ['neckwear', { kind: 'tie', color: hue }], ['waistcoat', { color: hue }], ['coat', { color: main, hem: 0.44, buttons: 3 }], ['hands'], ['hair', { style: 'short', front }], ['hat', { kind: hat, color: '#26252a' }]],
    [['trousers', { color: main, boots: { top: 0.28 } }], ['shirt', { color: linen, open: 0.5 }], ['sleeves', { kind: 'shirt', color: linen, rolled: true }], ['waistcoat', { color: '#4a3b2d' }], ['scarf', { color: hue, tail: 0 }], ['hands'], ['hair', { style: 'short', front: 'side' }], ['cap', { color: '#4b4238' }]],
    [['trousers', { color: '#2b2b30' }], ['shirt', { color: linen }], ['coat', { color: main, hem: 0.32, closed: true, buttons: 4, slit: 0.2 }], ['mantle', { color: main, drop: 0.16 }], ['scarf', { color: hue }], ['hands', { glove: '#241f1d' }], ['hair', { style: 'short', front }], ['hat', { kind: 'top', color: '#1f1e23', band: hue }]],
    [['trousers', { color: '#3f3a34', boots: { top: 0.34, color: '#2a1d15' } }], ['shirt', { color: linen }], ['coat', { color: main, hem: 0.68, buttons: 2 }], ['satchel', { papers: n % 3 === 0 }], ['hands'], ['hair', { style: 'short', front: 'uneven', mess: 0.5 }], ['cap', { color: main }]],
  ][kind], beardy = old ? 'full' : pick(['moustache', 'sideburns', null, 'full', null], r);
  if (sex === 'm' && beardy) men.push(['beard', { kind: beardy, length: 0.012 }]);
  const women = [
    [['skirt', { color: main, full: 0.92 }], ['bodice', { color: main, buttons: 6, collar: linen, sash: hue }], ['sleeves', { kind: 'puff', color: main, cuff: linen }], ['hands', { glove: '#2a2526' }], ['hair', { style: 'bun', front: 'curtain' }], ['hat', { kind: 'boater', color: '#c7b187', band: hue, flower: hue }]],
    [['skirt', { color: hue, full: 0.86 }], ['bodice', { color: linen, buttons: 6, sash: main }], ['sleeves', { kind: 'puff', size: 0.86, color: linen }], ['shawl', { color: main }], ['hands'], ['hair', { style: 'bun', front: 'sweep', part: n % 3 ? 1 : -1, loose: true }]],
    [['skirt', { color: main, full: 1, over: { color: hue, hem: 0.38, open: 0.7, trim: linen } }], ['bodice', { color: hue, vee: 0.6, under: linen, sash: main }], ['sleeves', { kind: 'puff', color: hue, lower: linen, cuff: hue }], ['hands', { glove: linen }], ['hair', { style: 'loose', front: 'curtain', length: 0.2 }], ['hat', { kind: 'wide', color: main, band: hue, flower: '#d9c9b0' }]],
    [['skirt', { color: '#4a4440', full: 0.82, hem: 0.10 }], ['bodice', { color: hue, buttons: 5, collar: linen }], ['sleeves', { kind: 'shirt', color: hue }], ['apron', { color: linen, bib: true }], ['hands'], ['hair', { style: 'bun', front: 'blunt' }]],
  ][kind];
  return def(`passer${n}`, `Passer-by ${n + 1}`, 'City crowd', { stride: 0.95 + r() * 0.1, greet: sex === 'f' ? undefined : kind === 0 || kind === 2 ? 'hat' : 'chest' }, { ...body, wear: sex === 'm' ? men : women });
}
// Those who keep a counter.
const STAFF = [
  def('server', 'The server', 'Café Wren', { sway: 0.5, greet: 'chest' }, { sex: 'm', tall: 1.0, wide: 0.96, shape: [0.98, 1.02], skin: 'fair', eyes: 'brown', hair: DARK, age: 0.3, wear: [['trousers', { color: '#26262b' }], ['shirt', { color: '#efe8da' }], ['sleeves', { kind: 'shirt', color: '#efe8da', rolled: true }], ['neckwear', { kind: 'bow', color: '#1c1c22' }], ['waistcoat', { color: '#5a2a2c' }], ['apron', { color: '#e6dfd2', hem: 0.34 }], ['hands'], ['hair', { style: 'short', front: 'side' }], ['beard', { kind: 'moustache', length: 0.012 }]] }),
  def('baker', 'The baker', 'Three Loaves', {}, { sex: 'f', tall: 0.97, wide: 1.1, shape: [1.06, 0.97], skin: 'rosy', eyes: 'blue', hair: BLONDE, belly: 0.02, age: 0.45, wear: [['skirt', { color: '#5c5247', full: 0.9, hem: 0.12 }], ['bodice', { color: '#8a6a3c', buttons: 5, collar: '#efe8da' }], ['sleeves', { kind: 'shirt', color: '#8a6a3c', rolled: true }], ['apron', { color: '#efe8da', bib: true, hem: 0.3 }], ['hands'], ['hair', { style: 'bun', front: 'curtain' }]] }),
  def('nurse', 'The nurse', 'St Hilda’s Infirmary', {}, { sex: 'f', tall: 1.0, wide: 0.95, shape: [0.98, 1.0], skin: 'brown', eyes: 'brown', hair: BLACK, age: 0.25, wear: [['skirt', { color: '#4d6276', full: 0.86 }], ['bodice', { color: '#4d6276', buttons: 6, collar: '#f2ede0' }], ['sleeves', { kind: 'puff', size: 0.86, color: '#4d6276', cuff: '#f2ede0' }], ['apron', { color: '#f2ede0', bib: true, hem: 0.24 }], ['hands'], ['hair', { style: 'bun', front: 'sweep', part: 1 }]] }),
];
export const CROWD = Array.from({ length: 16 }, (_, i) => passer(i));
export const PEOPLE = Object.fromEntries([...MAIN, ...STORY, ...TOWN, ...STAFF, ...CROWD].map((d) => [d.id, d]));
