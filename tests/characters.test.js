import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { CAST } from '../src/chars/cast.js';
import { Character } from '../src/chars/character.js';

test('interrupting a greeting never snaps the hand', () => {
  const look = new Vector3(0, 1.5, 5), p = new Vector3(), last = new Vector3();
  for (const id of ['cattleya', 'investigator', 'audrey', 'klein', 'xio', 'derrick']) { const def = CAST[id];
    const c = new Character(def, 0.45), hand = c.root.getObjectByName('R_hand'); let worst = 0, started = false;
    const run = (name, frames) => { c.play(name); for (let i = 0; i < frames; i++) { c.update(1 / 60, { look }); hand.getWorldPosition(p); if (started) worst = Math.max(worst, p.distanceTo(last)); started = true; last.copy(p); } };
    c.play('idle'); for (let i = 0; i < 60; i++) c.update(1 / 60, { look });
    run('greet', 70); run('idle', 10); run('greet', 200); run('greet', 60); run('talk', 60);
    assert.ok(worst < 0.1, `${def.id}: hand moved ${worst.toFixed(2)} m in one frame`);
  }
});

test('a carried thing stays in the left hand through every action', () => {
  const look = new Vector3(0, 1.5, 5), p = new Vector3(), want = new Vector3();
  for (const id of ['audrey', 'xio', 'emlyn', 'anselm']) {
    const c = new Character(CAST[id], 0.45), hand = c.root.getObjectByName('L_hand'), chest = c.root.getObjectByName('chest');
    for (const [act, speed] of [['idle', 0], ['talk', 0], ['think', 0], ['greet', 0], ['idle', 1.25], ['idle', 3.6]]) {
      c.play(act); let worst = 0;
      for (let i = 0; i < 90; i++) { c.update(1 / 60, { look, speed }); hand.getWorldPosition(p); chest.localToWorld(want.copy(c.carry.at).sub(c.rest.chest)); worst = Math.max(worst, p.distanceTo(want)); }
      assert.ok(worst < 0.04, `${id} ${act}: hand is ${(worst * 100).toFixed(1)} cm from what it carries`);
    }
  }
});
