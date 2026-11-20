import test from 'node:test';
import assert from 'node:assert/strict';
import { SFX, MUSIC } from '../src/core/defs.js';
import { createBus } from '../src/core/events.js';
import { createAudio } from '../src/audio/audio.js';
import { SFX_DEFS, renderSfx } from '../src/audio/sfx.js';
import { TRACKS, renderTrack, trackSeconds } from '../src/audio/music.js';
import { stats } from '../tools/sfx-wav.mjs';

test('every SFX renders non-silent, no clipping', () => {
  for (const n of SFX) {
    assert.ok(SFX_DEFS[n], n);
    const s = stats(renderSfx(n));
    assert.ok(s.rms > 0.01, `${n} silent rms=${s.rms}`);
    assert.ok(s.peak <= 1 && s.peak > 0.2, `${n} peak=${s.peak}`);
    assert.ok(!renderSfx(n).some(Number.isNaN), n);
  }
});
test('every MUSIC track: >=8 bars, loopable, non-silent', () => {
  for (const n of MUSIC) {
    assert.ok(TRACKS[n].bars >= 8 && trackSeconds(TRACKS[n]) > 5, n);
    const f = renderTrack(n), s = stats(f);
    assert.ok(s.rms > 0.02 && s.peak <= 1, `${n} rms=${s.rms} peak=${s.peak}`);
    assert.ok(!f.some(Number.isNaN), n);
  }
  assert.equal(Object.keys(TRACKS).length, MUSIC.length);
});
function stubCtx() {
  const log = [];
  const param = () => ({ value: 1, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({ gain: param(), connect() {}, start() { log.push('start'); }, stop() { log.push('stop'); } });
  return { log, make: () => ({ state: 'suspended', currentTime: 0, destination: {}, resume: async () => {},
    createGain: node, createBufferSource: () => node(), createBuffer: (c, l) => ({ getChannelData: () => new Float32Array(l) }) }) };
}
test('node import without AudioContext is safe', () => {
  const bus = createBus(); const a = createAudio({ bus });
  bus.emit('sfx', { name: 'fire' }); bus.emit('music', { name: 'title' }); a.resume(); a.setMuted(true);
  assert.equal(a.muted, true);
});
test('stub context: events play, music loops, mute blocks', () => {
  const bus = createBus(), s = stubCtx(); const a = createAudio({ bus, ctxFactory: s.make });
  for (const n of SFX) bus.emit('sfx', { name: n });
  for (const n of MUSIC) bus.emit('music', { name: n });
  bus.emit('music', { name: null });
  assert.ok(s.log.filter((x) => x === 'start').length >= SFX.length);
  a.setMuted(true); const c = s.log.length; bus.emit('sfx', { name: 'fire' }); assert.equal(s.log.length, c);
  bus.emit('sfx', { name: 'nonsense' });
  a.setVolume({ master: 2 });
});
