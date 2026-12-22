import { build as cattleya } from './cattleya.js';
import { build as investigator } from './investigator.js';
import { PEOPLE } from './people.js';

export const CAST = {
  cattleya: { id: 'cattleya', name: 'Cattleya', role: 'Harbor survey', build: cattleya, style: { sway: 1.1, arms: 0.55, stride: 0.95, hang: 0.03 } },
  investigator: { id: 'investigator', name: 'The Investigator', role: 'You', build: investigator, style: { sway: 0.55, arms: 1, stride: 1, hang: -0.02, brow: 0.35, greet: 'hat' } },
  ...PEOPLE,
};
