import { FANS, GATES, SLOPE, WAVES } from './config';

/** A number as the shader language writes it. */
const float = (v: number) => v.toFixed(4);
const vec3 = (v: readonly number[]) => `vec3(${v.map(float).join(', ')})`;

/**
 * Each character is one point. `a` and `b` hold its place in the current and the next object:
 * x, y, z and a packed number with shade, colour, character, size and motion (see `pack` in engine.ts).
 */
export const VERTEX = `
precision highp float;
attribute vec4 a, b, dice;
uniform vec4 poseA, poseB;      // x, y, size, vertical stretch
uniform vec2 turnA, turnB, blastAt;
uniform vec3 inks[8], mouse, caption;
uniform float progress, time, blast, aspect, cell, ratio, intro, opacity, navTop;
varying vec4 color;
varying vec2 glyphAndTile;

// shade, ink, glyph, size
vec4 unpack(float w) {
  w = mod(w, 4096.);
  float size = floor(w / 1024.); w -= size * 1024.;
  float glyph = floor(w / 8.); w -= glyph * 8.;
  float ink = floor(w);
  return vec4(w - ink, ink, glyph, size < .5 ? 1. : size < 1.5 ? .5 : .34);
}

float motionOf(float w) { return floor(w / 4096.); }

// How far the paper is, counted in gates, and how visible. It rests between two gates, moves on
// through the next, fades out after the last one and starts again before the first.
vec2 journey() {
  float beat = time * .42 + 1.;
  float stop = mod(floor(beat), ${float(GATES.count + 1)});
  float go = smoothstep(.4, 1., fract(beat));
  float seen = stop < .5 ? smoothstep(0., .35, fract(beat)) : stop > ${float(GATES.count - 0.5)} ? 1. - go : 1.;
  return vec2(stop - .5 + go * (stop > ${float(GATES.count - 0.5)} ? .5 : 1.), seen);
}

// Where a character is by now, and how visible.
vec4 move(vec3 p, float motion) {
  if (motion < .5) return vec4(p, 1.);
  if (motion > 3.5) {
    float along = mod(p.z - ${float(SLOPE.from)} - time * ${float(SLOPE.speed)}, ${float(SLOPE.length)});
    p += vec3(0., ${float(-SLOPE.drop)}, 1.) * (along + ${float(SLOPE.from)} - p.z);
    return vec4(p, smoothstep(0., .45, along) * smoothstep(0., .3, ${float(SLOPE.length)} - along));
  }
  if (motion > 2.5) {
    vec3 way = p - ${vec3(WAVES.from)};
    float gone = mod(length(way) + time * ${float(WAVES.speed)}, ${float(WAVES.reach)});
    return vec4(${vec3(WAVES.from)} + normalize(way) * gone, smoothstep(0., .12, gone) * smoothstep(0., .22, ${float(WAVES.reach)} - gone));
  }
  if (motion > 1.5) {
    vec2 paper = journey();
    return vec4(p + ${vec3(GATES.step)} * paper.x, paper.y);
  }
  vec2 hub = vec2(p.x < ${float((FANS.x[0] + FANS.x[1]) / 2)} ? ${float(FANS.x[0])} : ${float(FANS.x[1])}, ${float(FANS.y)});
  float c = cos(time * 2.4), s = sin(time * 2.4);
  vec2 arm = p.xy - hub;
  return vec4(hub + vec2(arm.x * c + arm.y * s, arm.y * c - arm.x * s), p.z, 1.);
}

vec3 place(vec3 p, float ink, vec4 pose, vec2 turn) {
  float flows = step(5.5, ink) * step(ink, 6.5);
  p.y = mix(p.y, mod(p.y + 1. + time * .3, 2.) - 1., flows) * pose.w;
  p += .0016 * sin(time * 1.4 + dice.yzx * 40.);
  float c = cos(turn.y), s = sin(turn.y);
  p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
  c = cos(turn.x); s = sin(turn.x);
  p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
  return vec3(pose.xy, 0.) + p * pose.z;
}

vec3 paint(float shade, float ink) {
  int i = int(ink + .5);
  vec3 c = i == 0 ? inks[0] : i == 1 ? inks[1] : i == 2 ? inks[2] : i == 3 ? inks[3]
         : i == 4 ? inks[4] : i == 5 ? inks[5] : i == 6 ? inks[6] : inks[7];
  float blinkedOff = step(6.5, ink) * step(.5, fract(time * .5));
  return c * (.13 + .95 * shade) * (1. - .93 * blinkedOff);
}

void main() {
  vec4 from = unpack(a.w), to = unpack(b.w);

  // The object comes loose as a wave from one side to the other, with a little scatter.
  float order = clamp(.5 + .3 * a.x - .2 * a.y, 0., 1.);
  float t = clamp(progress * 1.36 - mix(order, dice.w, .3) * .36, 0., 1.);
  t = t * t * (3. - 2. * t);
  vec4 movedA = move(a.xyz, motionOf(a.w)), movedB = move(b.xyz, motionOf(b.w));
  vec3 p = mix(place(movedA.xyz, from.y, poseA, turnA), place(movedB.xyz, to.y, poseB, turnB), t);

  // Scrolling: open out and turn as one body, strongest half way.
  float air = 4. * t * (1. - t);
  float luck = fract(dice.w * 57.31);
  vec3 away = normalize(dice.xyz + vec3(0., 0., .25));
  vec2 centre = mix(poseA.xy, poseB.xy, t);
  float angle = air * (.55 + luck * .35);
  p.xy = centre + mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * (p.xy - centre);
  p += away * air * (.1 + .85 * luck * luck);
  // Neighbours drift the same way, like something carried by a current.
  p += air * .24 * vec3(sin(p.y * 2.1 + time * .5), cos(p.x * 2.1 - time * .45), sin(p.x * 1.6 + p.y * 1.6));

  // Clicking: a quick blast that settles again.
  float x = blast * 2.4;
  float hit = blast < 0. ? 0. : x * exp(1. - x) * smoothstep(3.2, 2.2, blast);
  vec2 gap = p.xy - blastAt;
  p += normalize(vec3(gap, .12) + dice.xyz * .45) * hit * (.25 + 1.05 * luck) * (.35 + .65 * exp(-dot(gap, gap) * .8));

  // First load: gather from far away.
  p += away * intro * (1.2 + 2.4 * luck);

  // The pointer pushes characters aside.
  vec2 m = p.xy - mouse.xy;
  float push = exp(-dot(m, m) * 30.) * mouse.z;
  p.xy += normalize(m + .0001) * push * .10;
  p.z = min(p.z + push * .14, 1.7);

  float loose = clamp(air + hit * .8 + intro + push * .5, 0., 1.);
  float near = 3.4 / (3.4 - p.z);
  gl_Position = vec4(p.x * near / aspect, p.y * near, -p.z / 5., 1.);
  float settled = max(mix(poseA.z * from.w, poseB.z * to.w, t) * cell, 4.5 * ratio);
  gl_PointSize = min(mix(settled, (7. + 13. * luck * luck) * ratio, loose) * near, 44. * ratio);

  // Stay out of the way of the menu, and of the caption during the intro and blasts.
  float alpha = opacity * (1. - .88 * loose * smoothstep(navTop - .05, navTop + .03, gl_Position.y));
  float overCaption = smoothstep(0., .3, dot(gl_Position.xy, caption.xy) + caption.z);
  alpha *= 1. - .93 * min(1., max(intro * 3., hit * 1.6)) * overCaption;
  // Two in three fade while in the air, so a burst stays light.
  alpha *= 1. - min(1., max(air * 1.15, hit * 1.6) + intro) * step(.34, fract(dice.w * 91.7));

  alpha *= mix(movedA.w, movedB.w, t);

  // The letter changes half way, while it is faint.
  float change = (t - .5) * 9.;
  alpha *= 1. - .85 * exp(-change * change);
  vec4 current = t < .5 ? from : to;
  vec3 still = mix(paint(from.x, from.y), paint(to.x, to.y), t);
  color = vec4(mix(still, paint(.8, current.y), loose * .75), alpha);
  glyphAndTile = vec2(current.z, 1. - smoothstep(.02, .3, loose));
}`;

/** A character on a dark tile. The tile hides what is behind it, and fades while in the air. */
export const FRAGMENT = `
precision highp float;
varying vec4 color;
varying vec2 glyphAndTile;
uniform sampler2D atlas;
uniform float fill;
uniform float light;

void main() {
  vec2 p = gl_PointCoord;
  float glyph = floor(glyphAndTile.x + .5);
  vec2 cell = vec2(mod(glyph, 16.), floor(glyph / 16.));
  float ink = min(1., texture2D(atlas, (cell + clamp(p, .02, .98)) / vec2(16., 8.), -.6).a * 1.45);
  float tile = glyphAndTile.y * step(abs(p.x - .5), .34);
  float alpha = max(ink, tile) * color.a;
  if (alpha < .06) discard;
  vec3 c = mix(color.rgb * fill, color.rgb * (1. + fill * .5), tile > 0. ? ink : 1.);
  alpha = min(1., alpha * light);
  gl_FragColor = vec4(min(c * light, 1.) * alpha, alpha);
}`;
