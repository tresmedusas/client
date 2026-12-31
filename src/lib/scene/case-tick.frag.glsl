// La línea que separa dos datos de una etapa, con su tilde: la línea va
// entera hasta que el dato se tilda (`u_tick` 0 → 1); ahí se abre en el centro
// y el tilde se dibuja de un trazo en el hueco.

uniform vec2 u_size;     // px CSS
uniform float u_line;    // opacidad de la línea
uniform float u_tick;    // 0 a 1
uniform float u_opacity;
uniform vec3 u_ink;

varying vec2 v_uv;

const float HALF_GAP = 14.0;
const float STROKE = 0.75;
const vec2 A = vec2(-4.6, 0.2);
const vec2 B = vec2(-1.5, -3.0);
const vec2 C = vec2(4.6, 3.6);

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}

void main() {
  vec2 p = (v_uv - 0.5) * u_size;
  float aa = fwidth(p.x);

  float gap = HALF_GAP * smoothstep(0.0, 0.5, u_tick);
  float line = (1.0 - smoothstep(0.5 - aa * 0.5, 0.5 + aa * 0.5, abs(p.y))) * step(gap, abs(p.x)) * u_line;

  // El trazo, por su largo: primero la pata corta y después la larga.
  float shortLeg = distance(A, B);
  float drawn = smoothstep(0.15, 1.0, u_tick) * (shortLeg + distance(B, C));
  float d = sdSegment(p, A, mix(A, B, clamp(drawn / shortLeg, 0.0, 1.0)));
  if (drawn > shortLeg) d = min(d, sdSegment(p, B, mix(B, C, (drawn - shortLeg) / distance(B, C))));
  float tick = drawn > 0.01 ? 1.0 - smoothstep(STROKE - aa * 0.5, STROKE + aa * 0.5, d) : 0.0;

  gl_FragColor = vec4(u_ink, max(line, tick) * u_opacity);

  #include <colorspace_fragment>
}
