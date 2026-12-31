// Una hoja de papel del proceso de un caso: un rectángulo redondeado con borde
// de 1 px de tinta y una sombra suave, todo en un quad (con varios `Rect`
// superpuestos, la hoja se transparentaría al entrar). La sombra crece con lo
// que la hoja se despega del papel (`u_lift`).

uniform vec2 u_size;      // px CSS, la hoja sin el margen de la sombra
uniform float u_margin;   // px CSS alrededor de la hoja, para la sombra
uniform float u_radius;
uniform float u_lift;     // 0 apoyada, 1 en la pila
uniform float u_opacity;
uniform vec3 u_paper;
uniform vec3 u_ink;
uniform vec3 u_edge;      // el borde, ya mezclado con el papel

varying vec2 v_uv;

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 p = (v_uv - 0.5) * (u_size + 2.0 * u_margin);
  float d = sdRoundedBox(p, u_size * 0.5, u_radius);
  float aa = max(fwidth(d), 1e-3);
  float sheet = 1.0 - smoothstep(-aa * 0.5, aa * 0.5, d);
  float border = sheet * smoothstep(-1.0 - aa * 0.5, -1.0 + aa * 0.5, d);

  // La sombra cae hacia abajo y se abre: más lejos del papel, más grande.
  float reach = mix(14.0, 34.0, u_lift);
  float fall = sdRoundedBox(p + vec2(0.0, mix(3.0, 12.0, u_lift)), u_size * 0.5 - reach * 0.35, u_radius);
  float shadow = 1.0 - smoothstep(-reach, reach, fall);
  shadow *= shadow * mix(0.045, 0.15, u_lift) * (1.0 - sheet);

  vec3 color = mix(u_paper, u_edge, border);
  float alpha = sheet + shadow;
  gl_FragColor = vec4((color * sheet + u_ink * shadow) / max(alpha, 1e-4), alpha * u_opacity);

  #include <colorspace_fragment>
}
