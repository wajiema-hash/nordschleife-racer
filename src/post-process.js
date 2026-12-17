export const postProcessVertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const postProcessFragmentShader = `
uniform sampler2D uInput;
uniform vec2 uTexelSize;
uniform float uTime;
uniform float uFxaa;
uniform float uSharpen;
uniform float uChromatic;
uniform float uFilmGrain;
uniform float uBloom;
uniform float uGamma;
varying vec2 vUv;

float postLuminance(vec3 color) {
  return dot(color, vec3(0.299, 0.587, 0.114));
}

vec3 fxaaSample(vec2 uv) {
  vec3 center = texture2D(uInput, uv).rgb;
  vec3 northWest = texture2D(uInput, uv + vec2(-1.0, -1.0) * uTexelSize).rgb;
  vec3 northEast = texture2D(uInput, uv + vec2(1.0, -1.0) * uTexelSize).rgb;
  vec3 southWest = texture2D(uInput, uv + vec2(-1.0, 1.0) * uTexelSize).rgb;
  vec3 southEast = texture2D(uInput, uv + vec2(1.0, 1.0) * uTexelSize).rgb;
  float lumaCenter = postLuminance(center);
  float lumaNW = postLuminance(northWest);
  float lumaNE = postLuminance(northEast);
  float lumaSW = postLuminance(southWest);
  float lumaSE = postLuminance(southEast);
  float lumaMin = min(lumaCenter, min(min(lumaNW, lumaNE), min(lumaSW, lumaSE)));
  float lumaMax = max(lumaCenter, max(max(lumaNW, lumaNE), max(lumaSW, lumaSE)));
  vec2 direction = vec2(
    -((lumaNW + lumaNE) - (lumaSW + lumaSE)),
    (lumaNW + lumaSW) - (lumaNE + lumaSE)
  );
  float directionReduce = max((lumaNW + lumaNE + lumaSW + lumaSE) * 0.03125, 0.0078125);
  float reciprocalMin = 1.0 / (min(abs(direction.x), abs(direction.y)) + directionReduce);
  direction = clamp(direction * reciprocalMin, vec2(-8.0), vec2(8.0)) * uTexelSize;
  vec3 sampleA = 0.5 * (
    texture2D(uInput, uv + direction * (1.0 / 3.0 - 0.5)).rgb +
    texture2D(uInput, uv + direction * (2.0 / 3.0 - 0.5)).rgb
  );
  vec3 sampleB = sampleA * 0.5 + 0.25 * (
    texture2D(uInput, uv + direction * -0.5).rgb +
    texture2D(uInput, uv + direction * 0.5).rgb
  );
  float lumaB = postLuminance(sampleB);
  return (lumaB < lumaMin || lumaB > lumaMax) ? sampleA : sampleB;
}

float randomNoise(vec2 coordinate) {
  return fract(sin(dot(coordinate + uTime, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 uv = vUv;
  vec2 centered = uv - 0.5;
  float fringe = uChromatic * dot(centered, centered) * 0.018;
  vec3 color;
  if (uFxaa > 0.5) {
    color = fxaaSample(uv);
  } else {
    color = texture2D(uInput, uv).rgb;
  }
  if (uChromatic > 0.0) {
    float red = texture2D(uInput, uv + centered * fringe).r;
    float blue = texture2D(uInput, uv - centered * fringe).b;
    color = vec3(red, color.g, blue);
  }
  if (uSharpen > 0.0) {
    vec3 neighborhood = (
      texture2D(uInput, uv + vec2(uTexelSize.x, 0.0)).rgb +
      texture2D(uInput, uv - vec2(uTexelSize.x, 0.0)).rgb +
      texture2D(uInput, uv + vec2(0.0, uTexelSize.y)).rgb +
      texture2D(uInput, uv - vec2(0.0, uTexelSize.y)).rgb
    ) * 0.25;
    color += (color - neighborhood) * uSharpen * 0.8;
  }
  if (uBloom > 0.5) {
    vec3 glow = vec3(0.0);
    for (int x = -2; x <= 2; x++) {
      for (int y = -2; y <= 2; y++) {
        vec3 sampleColor = texture2D(uInput, uv + vec2(float(x), float(y)) * uTexelSize * 2.0).rgb;
        glow += max(sampleColor - vec3(0.72), vec3(0.0));
      }
    }
    color += glow * 0.035;
  }
  if (uFilmGrain > 0.0) {
    color += (randomNoise(gl_FragCoord.xy) - 0.5) * uFilmGrain * 0.09;
  }
  color = pow(max(color, vec3(0.0)), vec3(1.0 / uGamma));
  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;
