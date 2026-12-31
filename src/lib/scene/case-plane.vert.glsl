// Un plano en perspectiva dentro de la escena, que es ortográfica: se gira y se
// aleja acá, y la división por w le da la perspectiva (también a los uv).

uniform vec2 u_size;    // px CSS
uniform vec3 u_pose;    // y, z (hacia quien mira) y giro sobre el eje horizontal
uniform float u_camera; // distancia de la cámara, px

varying vec2 v_uv;

void main() {
  v_uv = uv;
  vec2 p = position.xy * u_size;
  float c = cos(u_pose.z);
  float s = sin(u_pose.z);
  vec3 q = vec3(p.x, p.y * c + u_pose.x, p.y * s + u_pose.y);
  float w = max(0.05, 1.0 - q.z / u_camera);
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(q.xy / w, 0.0, 1.0);
  gl_Position = vec4(clip.xyz * w, w);
}
