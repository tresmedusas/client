// La imagen de un plano de la historia: un recorte redondeado que se hunde en
// el color del fondo con la distancia. Hasta que la imagen carga, es ese color.

uniform sampler2D u_texture;
uniform float u_ready;
uniform vec4 u_crop;   // x, y (desde abajo), ancho y alto, en uv
uniform vec2 u_size;
uniform float u_radius;
uniform vec3 u_stage;
uniform float u_fog;

varying vec2 v_uv;

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  float d = sdRoundedBox((v_uv - 0.5) * u_size, u_size * 0.5, u_radius);
  // El borde mide un píxel de pantalla, también inclinado.
  float soft = max(fwidth(d), 1e-4) * 0.75;
  float alpha = 1.0 - smoothstep(-soft, soft, d);
  vec3 image = texture2D(u_texture, u_crop.xy + v_uv * u_crop.zw).rgb;
  gl_FragColor = vec4(mix(u_stage, image, u_ready * (1.0 - u_fog)), alpha);

  #include <colorspace_fragment>
}
