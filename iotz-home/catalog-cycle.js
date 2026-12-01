/* Registered against the original square artwork. Each route follows a visible component. */
(function (scope) {
  "use strict";

  function line(medium, path, phase) {
    return { medium, path, phase };
  }

// Each coordinate is a percentage of the original square perspective sheet.
  const diagrams = {
    1: [
      line("pv-sun", "M26.72 18.95 L29.66 23.08", 0),
      line("pv-sun", "M31.98 16.00 L34.91 20.10", 0.025),
      line("pv-sun", "M36.96 13.22 L39.83 17.08", 0.05),
      line("pv-wire", "M70.58 39.40 V42.66", 0.26),
      line("pv-wire", "M73.98 59.13 V63.37", 0.42),
      line("pv-wire", "M73.98 64.78 V65.47 Q73.98 66.55 73.18 66.93 L63.87 71.20", 0.56),
      line("pv-wire", "M62.78 71.55 L58.78 73.26 Q57.98 73.63 57.32 73.38 Q56.58 73.13 56.29 72.49 L55.74 71.40 Q55.49 70.93 54.98 70.73", 0.76)
    ],
    2: [
      line("air", "M15.4 32.8 C21.1 32.4 23.0 39.0 31.5 37.0", 0),
      line("air", "M15.4 42.3 C21.3 42.4 22.9 48.6 31.4 46.6", .12),
      line("turn", "M40.4 46.8 C44.0 50.0 54.0 49.5 59.8 46.7", .28),
      line("energy", "M56.8 70.2 C59.3 71.0 58.0 76.3 61.0 75.0 L69.8 70.8 Q71.1 70.3 71.1 68 V64.0", .53)
    ],
    3: [
      line("light", "M40.5 38.9 L55.6 17.6", .02),
      line("warm", "M73.8 23.3 Q77.0 23.6 77.0 25.8 V44.6", .22),
      line("warm", "M76.8 51.5 V60.2 Q76.7 60.9 73.7 63.0 L64.1 59.8", .46),
      line("cool", "M64.2 72.5 L67.4 74.0 Q68.0 74.4 69.2 73.9 L76.2 70.9 Q77.0 70.3 77.0 68.2 V57.8", .71)
    ],
    4: [
      line("water", "M40.0 18.8 V24.1", 0),
      line("water", "M50.0 18.8 V25.2", .1),
      line("water", "M60.2 18.8 V24.1", .2),
      line("water", "M50.0 28.3 V39.2 Q50.0 41.5 52.0 42.0 V55.6", .35),
      line("water", "M52.3 58.2 V62.1 Q52.5 63.4 54.5 63.9 L57.5 65.1", .54),
      line("water", "M66.2 72.5 H74.5", .75)
    ],
    5: [
      line("water", "M18.0 23.1 L24.4 26.0 Q25.3 26.5 25.5 29.4", 0),
      line("water", "M26.6 38.7 L32.0 41.4 Q33.7 42.0 33.7 43.9 V54.7", .24),
      line("water", "M43.2 56.5 L47.4 58.1 Q48.6 59.0 48.6 60.6 V67.3", .39),
      line("water", "M61.5 75.0 V64.0", .59),
      line("water", "M65.0 58.7 L84.6 66.0", .75)
    ],
    6: [
      line("air", "M18.7 42.2 Q19.0 45.5 23.6 47.7", 0),
      line("air", "M82.5 46.7 Q82.1 49.5 78.0 51.6", .08),
      line("organic", "M54.0 35.0 C56.0 31.5 52.0 31.0 54.8 26.5", .29),
      line("organic", "M59.5 40.0 C62.4 36.7 58.1 33.2 60.6 30.4", .4),
      line("organic", "M35.0 69.2 L35.0 74.0 Q34.8 75.1 33.6 76.2", .69)
    ],
    7: [
      line("organic", "M27.9 33.7 V38.1 Q28.4 40.3 31.8 41.8 L36.5 44.0", 0),
      line("gas", "M44.7 30.4 V26 Q44.8 24.8 46.0 24.3 L51.6 21.3 Q52.2 21.0 53.2 21.7 L57.7 24.2", .25),
      line("gas", "M69.3 33.2 V44.7", .49),
      line("organic", "M44.6 63.2 V72.2", .65)
    ],
    8: [
      line("water", "M50.9 42.8 L64.8 37.1 Q67.0 36.3 68.9 38.0", .05),
      line("water", "M68.8 39.9 V56.4", .34),
      line("water", "M68.8 58.8 V76.5", .59)
    ],
    9: [
      line("air", "M12.2 56.5 Q24.1 56.6 35.2 48.9", 0),
      line("air", "M50.2 59.2 Q58.4 58.5 65.8 52.9", .14),
      line("air", "M50.3 24.4 Q53.6 19.9 54.6 11.6", .47)
    ],
    10: [
      line("air", "M90.5 56.6 Q86.5 56.6 82.3 53.2", 0),
      line("air", "M88.0 60.7 Q84.0 60.2 80.4 57.4", .12),
      line("warm", "M28.7 29.2 C31.2 24.7 27.0 20.7 26.8 16.5", .42),
      line("warm", "M74.7 29.8 C74.3 25.1 78.8 23.9 79.1 19.7", .52)
    ],
    11: [
      line("air", "M20.4 28.0 Q25.4 31.4 35.1 28.5", 0),
      line("air", "M20.7 34.4 Q27.1 37.6 35.4 34.7", .1),
      line("water", "M50.4 31.9 V48.9", .26),
      line("water", "M59.6 42.7 V55.2", .35),
      line("water", "M45.4 46.9 L50.7 49.5 V55.0 Q50.7 56.4 52.6 57.0 Q54.1 57.8 53.6 62.4", .55)
    ],
    12: [
      line("cool", "M41.8 19.0 L44.2 24.1", 0),
      line("cool", "M48.3 15.7 L51.5 21.3", .12),
      line("water", "M52.9 45.0 L73.4 36.1", .32),
      line("water", "M73.4 36.1 V39.4 Q73.4 40.5 75.2 40.8 V58.6 Q75.0 60.1 73.4 61.0 L72.3 63.1", .53)
    ],
    13: [
      line("water", "M48.3 71.9 V40.5 Q48.2 38.9 46.6 38.4", 0),
      line("water", "M43.2 44.3 L43.2 62.6", .26),
      line("water", "M30.5 37.8 V56.4", .36),
      line("air", "M13.4 39.3 Q19.7 47.0 28.7 40.1", .49),
      line("air", "M13.1 47.6 Q20.1 54.0 28.8 47.9", .61)
    ],
    14: [
      line("air", "M80.6 67.7 L75.5 65.1", 0),
      line("air", "M80.6 71.3 L75.6 68.3", .11),
      line("warm", "M67.1 60.5 V43.2", .28),
      line("warm", "M67.1 30.4 V19.0", .46),
      line("warm", "M67.6 9.9 V3.9", .64),
      line("warm", "M71.1 11.0 V6.0", .72)
    ],
    15: [
      line("air", "M14.9 27.8 Q17.1 31.0 22.0 31.0", 0),
      line("air", "M29.8 38.3 V58.8 Q29.9 60.8 33.3 62.0 L55.4 72.8 Q59.8 75.2 55.4 76.9", .18),
      line("cool", "M35.4 59.4 L58.2 71.1 Q60.0 72.3 62.2 71.1 L65.6 69.1 Q67.6 67.2 67.6 64.4 V46.1", .49),
      line("cool", "M68.0 36.7 V31.4", .78)
    ],
    16: [
      line("light", "M24.735 30.761 L48.237 44.119", .36),
      line("light", "M31.500 25.951 L55.846 39.642", .24),
      line("light", "M38.521 20.939 L63.541 34.648", .12),
      line("light", "M46.403 15.833 L71.881 29.373", 0)
    ],
    17: [
      line("light", "M36.5 12.6 L44.5 23.2", 0),
      line("light", "M41.4 10.4 L47.2 17.8", .1),
      line("light", "M51.9 36.5 V40.7 L46.7 46.4 L50.7 50.4", .27),
      line("light", "M47.6 64.1 V69.9", .57),
      line("light", "M53.0 64.2 V69.9", .64)
    ],
    18: [
      line("warm", "M31.2 26.1 V23.1 Q31.4 20.2 33.8 21.0 L59.0 33.8", 0),
      line("warm", "M59.2 36.8 V46.5 Q59.2 48.5 62.2 46.7", .24),
      line("cool", "M67.8 38.0 Q73.7 37.0 76.4 39.4 V55.4", .45),
      line("cool", "M76.5 56.9 V64.0 Q76.5 65.6 73.3 66.9", .62),
      line("warm", "M65.5 69.4 L60.5 66.1 Q59.3 65.4 59.3 63.3", .79)
    ],
    19: [
      line("cool", "M15.0 42.5 L23.7 39.4 Q26.5 39.0 27.5 36.9", 0),
      line("warm", "M14.8 61.2 L23.0 57.0 Q25.4 56.8 27.6 55.5", .12),
      line("cool", "M36.8 48.7 L47.8 55.2", .32),
      line("warm", "M59.0 47.8 L53.1 51.4", .4),
      line("warm", "M73.5 39.3 L84.7 42.8", .61),
      line("cool", "M73.3 57.6 L84.8 61.5", .72)
    ],
    20: [
      line("water", "M53.4 41.8 V49.6", 0),
      line("water", "M53.3 52.4 V58.8", .17),
      line("water", "M53.4 76.1 V78.2 Q53.4 80.5 56.2 79.8 L64.2 75.8", .42),
      line("warm", "M50.7 70.8 V57.4", .26),
      line("cool", "M54.0 70.7 Q57.0 71.2 57.6 69.7 L60.1 68.7 Q62.0 68.4 62.0 65.2 V51.6 Q61.9 49.6 65.7 48.6", .48),
      line("warm", "M67.6 42.4 V36.2", .75)
    ],
    21: [
      line("water", "M65.4 42.0 V45.5", 0),
      line("water", "M64.2 48.4 V56.5 Q64.2 59.5 66.1 60.5 L67.4 61.5 V63.9", .18),
      line("water", "M52.5 68.2 V46.2 Q52.5 45.0 51.0 44.5", .45),
      line("water", "M47.0 42.5 L31.0 33.9 Q29.8 33.3 29.8 35.1 V37.4", .61),
      line("water", "M37.8 37.7 V41.8", .77)
    ],
    22: [
      line("organic", "M29.6 31.3 V58.2", .12),
      line("organic", "M40.5 36.5 V63.4", .31),
      line("organic", "M51.1 41.1 V68.1", .47),
      line("water", "M26.8 62.0 L55.5 75.6", .65),
      line("organic", "M69.0 70.1 V58.5", .83),
      line("water", "M35.0 24.2 L44.5 29.0", 0)
    ],
    23: [
      line("water", "M62.1 71.0 L65.0 69.5", 0),
      line("water", "M72.4 66.1 V58.9", .16),
      line("water", "M74.9 38.8 V23.6 Q74.9 21.5 73.2 21.1 L69.7 19.4 Q67.1 18.0 66.3 20.1", .37),
      line("water", "M66.0 20.4 Q64.0 21.4 64.2 24.2", .5),
      line("water", "M45.6 47.5 V55.5", .72)
    ],
    24: [
      line("organic", "M33.2 14.8 Q36.5 15.7 37.4 21.9", 0),
      line("organic", "M35.0 42.8 C36.4 40.6 38.8 44.0 40.7 42.2", .32),
      line("organic", "M43.6 46.7 C45.4 47.3 45.6 44.5 47.6 45.5", .49),
      line("water", "M42.0 74.3 L41.1 75.0 V80.8", .72)
    ],
    25: [
      line("organic", "M38.5 12.2 V16.9", 0),
      line("warm", "M49.3 38.6 V31.5 Q49.3 28.0 52.8 28.9 L65.1 34.0", .2),
      line("warm", "M66.4 35.1 Q69.1 36.1 68.7 39.5", .39),
      line("warm", "M73.9 46.6 L86.5 52.2", .56),
      line("cool", "M86.6 56.2 L74.0 50.0", .77)
    ],
    26: [
      line("water", "M36.4 20.2 V24.9", 0),
      line("water", "M36.0 36.0 V41.9", .17),
      line("water", "M36.1 47.2 V59.0 Q36.1 60.8 38.0 61.9 L40.1 63.1 Q41.3 64.0 41.2 68.3", .35),
      line("water", "M74.1 33.4 Q80.4 34.5 83.1 40.8", .68)
    ],
    27: [
      line("energy", "M31.6 21.8 L44.4 27.4 Q46.0 28.2 46.0 30.1 V33.9", 0),
      line("energy", "M59.7 33.8 L54.9 31.6 Q52.3 30.4 52.1 32.3 V36.3", .2),
      line("energy", "M45.7 67.6 V70.0 Q45.7 72.0 43.9 72.4 L39.0 74.4", .49),
      line("energy", "M49.0 69.3 V72.7 Q48.8 74.5 51.2 75.6 L60.1 79.4", .66)
    ],
    28: [
      line("energy", "M48.1 14.2 L67.8 24.8 Q69.2 25.6 69.2 27.5 V30.1", 0),
      line("energy", "M71.9 51.7 V62.9 Q71.9 64.5 70.8 65.3 L65.6 68.1", .17),
      line("water", "M36.1 63.8 L40.1 65.4 Q40.4 65.6 40.2 63.3 V49.8", .38),
      line("gas", "M34.5 31.6 L32.4 32.6 L28.7 30.8 Q27.6 30.3 27.5 31.7 V33.2", .6),
      line("gas", "M36.0 66.1 L33.7 65.1 Q32.1 64.4 32.1 62.5 V48.5", .78)
    ],
    29: [
      line("vapour", "M42.4 43.5 C41.2 41.0 45.2 38.1 43.5 34.0", 0),
      line("vapour", "M52.3 48.4 C50.6 44.6 54.1 42.9 52.8 39.8", .1),
      line("cool", "M60.8 26.2 L64.1 31.4", .29),
      line("cool", "M69.4 33.6 L72.7 38.5", .4),
      line("water", "M78.5 40.4 L69.4 44.9 V50.7", .55),
      line("water", "M67.1 51.6 V66.4", .74)
    ],
    30: [
      line("water", "M40.6 66.2 V69.3 Q40.7 70.8 42.2 71.6 L55.6 78.5 Q56.8 79.0 58.6 77.6", 0),
      line("organic", "M80.3 65.0 C78.9 60.2 80.7 56.4 79.9 51.5", .22),
      line("air", "M60.8 22.2 C60.0 19.7 62.0 17.4 60.8 15.2 Q60.2 13.0 60.7 11.8", .5),
      line("air", "M68.8 27.5 C67.4 24.9 69.3 23.0 68.3 20.3 Q67.9 18.2 68.4 15.5", .64)
    ]
  };

  // These two closed paths are mechanical rotations on real, visible axes.
  const rotors = {
    2: { x: 50.0, y: 65.0, rx: 4.7, ry: 1.35, angle: 0 },
    21: { x: 55.6, y: 26.5, rx: 3.65, ry: 5.75, angle: -22 }
  };

  // Secondary effects stay inside the illustrated part or follow a printed air arrow.
  function box(x, y, medium, phase, content) {
    return `<g transform="translate(${x} ${y})" class="cc-fx cc-medium-${medium}" style="--cc-phase:${(-3.6 * (1-phase)).toFixed(3)}s">${content}</g>`;
  }

  function facet(points, medium, phase) {
    return box(0, 0, medium, phase, `<polygon class="cc-facet" points="${points}"/>`);
  }

  function segment(path, medium, phase) {
    return box(0, 0, medium, phase, `<path class="cc-segment" d="${path}"/>`);
  }

  function drop(x, y, dx, dy, phase, medium="water", radius=.57) {
    const shape = medium==="organic"
      ? `<ellipse rx="${radius*.85}" ry="${radius}"/>`
      : `<path d="M0 -1.4 Q.62 -.36 .62 .16 A.62 .62 0 1 1 -.62 .16 Q-.62 -.36 0 -1.4 Z" transform="scale(${radius/.62})"/>`;
    return box(x, y, medium, phase, `<g class="cc-drops" style="--cc-dx:${dx}px;--cc-dy:${dy}px">${shape}</g>`);
  }

  function ripple(x, y, rx, ry, angle, phase) {
    return box(x, y, "water", phase, `<g transform="rotate(${angle})"><g class="cc-ripple"><ellipse rx="${rx}" ry="${ry}"/><ellipse rx="${rx*.52}" ry="${ry*.52}"/></g></g>`);
  }

  function bubble(x, y, dy, phase) {
    return box(x, y, "organic", phase, `<g class="cc-bubbles" style="--cc-dy:${dy}px"><circle r=".55"/><circle cx=".85" cy="2.3" r=".32"/><circle cx="-.35" cy="3.5" r=".23"/></g>`);
  }

  function stream(x, y, dx, dy, bend, phase, medium="air") {
    const length = Math.hypot(dx,dy), angle = Math.atan2(dy,dx)*180/Math.PI;
    const ribbons = [0, 1].map(i => {
      const shift = i*.85, tip = length*(1-i*.19);
      const d = `M0 ${shift} C${length*.23} ${bend+shift} ${length*.63} ${bend*1.17+shift} ${tip} ${shift}`;
      return `<path d="${d}"/>`;
    }).join("");
    return box(x, y, medium, phase, `<g transform="rotate(${angle})"><g class="cc-stream">${ribbons}</g></g>`);
  }

  function sunlight(x, y, rx, ry, phase) {
    return box(x, y, "light", phase, `<ellipse class="cc-reflection" rx="${rx}" ry="${ry}"/>`);
  }

  function lamp(x,y,phase) {
    return box(x,y,"organic",phase,'<circle class="cc-indicator" r=".53"/>');
  }

  function vermiculture(x,y,angle,phase) {
    return box(x,y,"warm",phase,`<g transform="rotate(${angle})"><path class="cc-worm" d="M-1.8 0 Q-.9 -.9 0 0 T1.8 0"/></g>`);
  }

  function verticalRotor() {
    // The top ring and front frame cross the turbine. Only illuminate the exposed rotor.
    const paths=[0,1].map(i=>`<path class="cc-vane cc-vane-${i}" d="M-6.7 -13.5 C-7.7 -6 -4.1 8.2 1.0 15.1"/>`).join("");
    return box(49.9,46.9,"turn",0,paths);
  }

  function axialFan() {
    // Rotating fan blades remain inside the pitched, fixed grille.
    const blades=[0,60,120,180,240,300].map(a=>`<path transform="rotate(${a})" d="M.48 -.24 Q1.23 -2.3 3.28 -2.25 Q2.65 -1.03 .7 .24 Z"/>`).join("");
    return box(55.6,26.5,"air",0,`<g transform="rotate(-22) scale(.71 1.15)"><g class="cc-axial-fan">${blades}</g></g>`);
  }

  // Four interior corners measured on each of the six dark photovoltaic faces (1254px source).
  function pv01CellFace(corners, phase) {
    const [left, top, right, bottom] = corners;
    const at = (a, b, t) => a.map((v, i) => (v + t*(b[i]-v)).toFixed(3)).join(',');
    // The strips are subdivisions of the inset quadrilateral: no light spills over the frame.
    const bands = Array.from({length: 5}, (_, i) => {
      const a = i / 5, b = (i+1) / 5;
      const points = [at(left, top, a), at(left, top, b), at(bottom, right, b), at(bottom, right, a)];
      return facet(points.join(' '), 'pv-face', phase + .045*i);
    });
    return '<g class="cc-pv01-face">'+bands.join('')+'</g>';
  }

  const phenomena = {
    1: [
      pv01CellFace([[39.37,21.65],[50.17,13.55],[61.83,18.87],[51.1,27.36]], 0.07),
      pv01CellFace([[53.19,28.28],[63.77,19.79],[77.27,26.12],[66.39,34.76]], 0.09),
      pv01CellFace([[28.89,29.42],[37.46,23.01],[49.58,28.88],[40.78,35.44]], 0.16),
      pv01CellFace([[42.78,36.36],[51.44,29.81],[64.78,36.21],[55.91,43.08]], 0.18),
      pv01CellFace([[20.57,35.75],[27.2,30.73],[39.32,36.82],[32.61,42]], 0.25),
      pv01CellFace([[34.46,43],[41.17,37.76],[54.37,44.4],[47.35,49.8]], 0.27)
    ],
    2: [verticalRotor(),stream(16.0,38.5,14.4,3.2,1.1,.1)],
    3: [
      segment("M27.0 38.0 L48.7 14.6","warm",0),
      segment("M34.0 40.4 L55.2 17.3","warm",.14),
      segment("M43.0 45.2 L62.7 21.4","warm",.29)
    ],
    4: [drop(40,19.2,0,4.7,0),drop(50.0,19.6,0,5.5,.22),drop(60.1,19.3,0,4.9,.45),ripple(50.1,28.8,1.85,.62,0,.5)],
    5: [ripple(33.6,56.6,3.6,1.08,7,.06),ripple(61.6,67.2,4.4,1.38,8,.48),drop(33.7,50.4,0,4.6,.22)],
    6: [stream(54.2,34.9,.25,-8.2,1.1,.07,"organic"),stream(59.8,39.2,.2,-8.7,-1.1,.36,"organic")],
    7: [drop(28.0,30.7,.05,6.5,.04,"organic",.57),drop(29.2,30.4,-.65,5.5,.23,"organic",.46),segment("M45.4 25.5 L49.7 22.6","gas",.44),segment("M51.8 21.5 L56.5 23.8","gas",.6)],
    8: [drop(68.9,43.7,0,7.1,.11),drop(68.6,60.2,0,8.9,.54),segment("M52.8 43.4 L56.6 41.8","water",.11),segment("M58.2 41.0 L62.2 39.4","water",.27),segment("M63.4 38.8 L66.8 37.4","water",.43)],
    9: [stream(13.6,56.2,21.3,-7.7,2.0,0),stream(51.4,59.2,13.2,-6.3,1.6,.24),stream(50.5,23.5,4.0,-11.5,1.0,.51)],
    10: [stream(88.4,56.0,-6.2,-2.4,1.1,.05),stream(28.6,28.8,-1.9,-11.1,1.38,.39,"warm"),stream(75.0,28.4,3.7,-8.1,-.82,.53,"warm")],
    11: [drop(45.6,32.6,.02,10.3,.02),drop(53.9,37.2,0,11.4,.23),drop(59.2,44.3,-.02,8.0,.4),stream(21.2,34.3,13.1,.5,1.45,.53)],
    12: [drop(41.8,19.4,2.35,4.5,.08),drop(48.4,16.2,2.8,4.5,.35),drop(72.9,59.9,-.47,3.0,.68)],
    13: [drop(29.8,37.6,0,8.7,.06),drop(36.4,41.0,0,9.5,.29),stream(14.0,39.5,14.3,.83,2.5,.22),stream(13.7,48.4,13.2,.5,2.0,.54)],
    14: [stream(80.4,68.2,-4.0,-2.2,.48,.04),stream(67.7,9.4,-.1,-5.4,.46,.35,"warm"),stream(71.1,10.7,-.1,-4.4,-.42,.57,"warm")],
    15: [stream(15.4,28.7,6.7,2.4,1,.02),segment("M31.5 61.8 L39.0 65.5","cool",.21),segment("M41.0 66.6 L49.2 70.5","cool",.36),stream(68.1,36.6,0,-5.1,.4,.69,"cool")],
    16: [
      facet("25.417,27.292 50.833,41.979 48.542,45.938 23.021,31.354", "light", .36),
      facet("32.188,22.396 58.542,37.604 56.146,41.458 29.792,26.458", "light", .24),
      facet("39.062,17.396 66.250,32.708 63.854,36.458 36.875,21.354", "light", .12),
      facet("47.188,12.292 74.583,27.396 72.188,31.250 44.583,16.354", "light", 0)
    ],
    17: [sunlight(50,26.2,5.5,2.45,0),facet("47.6,61.7 52.8,61.7 55.4,68.8 45.4,68.8","light",.45)],
    18: [segment("M34.1 21.8 L40.8 25.0","warm",0),segment("M45.7 27.3 L52.6 30.5","warm",.19),segment("M64.1 33.6 L70.0 36.4","cool",.41),segment("M76.6 46.5 V53.8","cool",.61)],
    19: [stream(15.4,42.2,7.6,-2.5,.53,.04,"cool"),stream(15.1,60.9,7.4,-3.4,.5,.2,"warm"),segment("M41.5 49.2 L47.9 53.7","cool",.4),segment("M58.3 50.7 L51.4 55.4","warm",.54),stream(76.9,58.4,7.3,2.8,-.62,.69,"cool")],
    20: [segment("M52.0 61.5 Q55.0 62.6 56.1 60.5","cool",.08),segment("M52.1 64.1 Q55.1 65.1 56.1 63.0","cool",.24),segment("M52.0 66.5 Q55.0 67.4 56.1 65.3","cool",.4),segment("M50.8 66.4 V60.2","warm",.59)],
    21: [axialFan(),drop(64.4,43.4,0,2.1,.29),ripple(66.8,65.5,3.1,.9,-13,.54),drop(37.7,38.3,0,2.4,.79)],
    22: [bubble(29.8,55.5,-12,.02),bubble(40.4,60.1,-12.8,.24),bubble(51.1,65.2,-12.1,.48),bubble(68.8,52.0,-6.9,.7)],
    23: [drop(45.5,49.8,0,4.8,.05),ripple(45.5,55.0,4.8,1.35,8,.33),drop(64.9,21.3,-.67,2.8,.65)],
    24: [vermiculture(36.3,43.5,-5,.14),vermiculture(46.0,46.7,6,.4),drop(41.4,77.7,-.3,2.8,.67)],
    25: [drop(38.6,13.2,0,3.4,.07,"organic",.48),segment("M50.1 29.1 Q51.8 28.5 55.6 30.1","warm",.24),segment("M58.3 31.4 L64.0 33.7","warm",.4),segment("M75.3 47.4 L81.8 50.2","warm",.62)],
    26: [ripple(36.3,31.4,4.3,1.15,10,.07),drop(36.1,51.5,0,6.2,.32),ripple(41.0,68.7,3.7,1.15,9,.64)],
    27: [lamp(32.8,37.7,.03),lamp(32.8,45.4,.17),lamp(32.8,53.1,.31),lamp(32.8,60.8,.45),lamp(74.4,57.4,.57),lamp(74.4,49.5,.7),lamp(74.4,41.6,.84)],
    28: [segment("M50.0 15.1 L55.7 18.0","energy",.05),segment("M58.2 19.2 L64.0 22.3","energy",.22),segment("M72.1 54.0 V60.6","energy",.4),segment("M32.2 43.4 V37.1","gas",.65)],
    29: [stream(42.2,43.4,1.2,-9.1,1.1,.07,"vapour"),stream(52.2,48.1,.6,-8.0,-1.2,.29,"vapour"),drop(67.1,62.2,0,3.6,.59),ripple(66.9,66.0,1.4,.43,-3,.77)],
    30: [stream(60.6,23.2,.3,-11.0,-1.1,.07),stream(68.6,27.0,-.2,-10.4,1.1,.31),stream(45.2,68.8,.3,-5.2,-.45,.58)]
  };

  function rotorDrawing(rotor) {
    if (!rotor) return "";
    const { x, y, rx, ry, angle } = rotor;
    return `<ellipse class="cc-rotor" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${angle} ${x} ${y})" pathLength="100"/>`;
  }

  function catalogCycleOverlay(id) {
    const match = /^(?:CYC[-_ ]?)?(\d{1,2})$/i.exec(String(id).trim());
    if (!match) return "";
    const key = Number(match[1]);
    const routes = diagrams[key];
    if (!routes) return "";

    const cycleSeconds = 3.9;
    const strokes = routes.map(({ medium, path, phase }) => {
      const delay = ((phase - 1) * cycleSeconds).toFixed(3);
      return `<g class="cc-medium-${medium}" style="--cc-delay:${delay}s"><path class="cc-bed" d="${path}"/><path class="cc-trace" pathLength="100" d="${path}"/></g>`;
    });
    return `<svg class="catalog-cycle-overlay" viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet"><g transform="scale(10)">${strokes.join("")}${phenomena[key].join("")}${rotorDrawing(rotors[key])}</g></svg>`;
  }

  scope.catalogCycleOverlay = catalogCycleOverlay;
})(typeof window === "undefined" ? globalThis : window);
