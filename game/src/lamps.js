// The headlights. One lamp stands in for the pair, dipped so that it lights the road and not the buildings (index.html
// makes a low lamp count on flat ground). It follows the car itself, so it is right in a jump, in a loop and in a
// replay. The player sets how strong it is in Settings.
//   LAMPS.set(100)   in per cent, 0 to 200, kept on the device
(function () {
  'use strict';
  const X = THREE, HIGH = 1.6, NOSE = 1.9, DIP = .38, MAX = 200;
  const TIME = [0, .3, 1];                                     // day, dusk, night
  const fw = new X.Vector3(), up = new X.Vector3();
  let k = 100; { const s = load('apex-lamps'), n = +s; if (s !== null && s !== '' && n >= 0 && n <= MAX) k = n; }
  beam.color.set(0xfff4e2); beam.angle = .98; beam.penumbra = 1; beam.distance = 150; beam.decay = 1.6;
  // The arenas have floodlights of their own.
  const power = () => 10 * k / 100 * TIME[tm] * (window.arena && window.arena.on ? .35 : 1);
  window.LAMPS = {
    get value() { return k; },
    set(n) { k = Math.max(0, Math.min(MAX, Math.round(+n) || 0)); save('apex-lamps', k); },
    /** Once a frame, after everything that moves the car. */
    frame() {
      if (garage) return; beam.intensity = power(); fw.set(0, 0, 1).applyQuaternion(car.quaternion); up.set(0, 1, 0).applyQuaternion(car.quaternion);
      beam.position.copy(car.position).addScaledVector(fw, NOSE).addScaledVector(up, HIGH);
      beam.target.position.copy(beam.position).addScaledVector(fw, 10).addScaledVector(up, -10 * Math.tan(DIP));
    },
  };
})();
