// Adapted from AMD FidelityFX FSR 1 EASU (MIT).
// Copyright (c) 2021 Advanced Micro Devices, Inc. All rights reserved.
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
// The above copyright notice and this permission notice shall be included in
// all copies or substantial portions of the Software.
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
// THE SOFTWARE.

export const fsr1EasuFragmentShader = `
uniform sampler2D uInput;
uniform vec2 uInputSize;
uniform vec2 uOutputSize;

vec3 easuSample(vec2 pixel) {
  vec2 uv = (clamp(pixel, vec2(0.0), uInputSize - 1.0) + 0.5) / uInputSize;
  return texture2D(uInput, uv).rgb;
}

void easuSet(inout vec2 dir, inout float len, vec2 pp,
             bool biS, bool biT, bool biU, bool biV,
             float lA, float lB, float lC, float lD, float lE) {
  float w = 0.0;
  if (biS) w = (1.0 - pp.x) * (1.0 - pp.y);
  if (biT) w = pp.x * (1.0 - pp.y);
  if (biU) w = (1.0 - pp.x) * pp.y;
  if (biV) w = pp.x * pp.y;
  float dc = lD - lC;
  float cb = lC - lB;
  float lenX = max(abs(dc), abs(cb));
  lenX = 1.0 / max(lenX, 1e-6);
  float dirX = lD - lB;
  dir.x += dirX * w;
  lenX = clamp(abs(dirX) * lenX, 0.0, 1.0);
  len += lenX * lenX * w;
  float ec = lE - lC;
  float ca = lC - lA;
  float lenY = max(abs(ec), abs(ca));
  lenY = 1.0 / max(lenY, 1e-6);
  float dirY = lE - lA;
  dir.y += dirY * w;
  lenY = clamp(abs(dirY) * lenY, 0.0, 1.0);
  len += lenY * lenY * w;
}

void easuTap(inout vec3 color, inout float weightSum, vec2 offset,
             vec2 dir, vec2 len, float lob, float clp, vec3 sampleColor) {
  vec2 v = vec2(offset.x * dir.x + offset.y * dir.y,
                offset.x * -dir.y + offset.y * dir.x) * len;
  float d2 = min(dot(v, v), clp);
  float wB = 0.4 * d2 - 1.0;
  float wA = lob * d2 - 1.0;
  wB *= wB;
  wA *= wA;
  wB = 1.5625 * wB - 0.5625;
  float weight = wB * wA;
  color += sampleColor * weight;
  weightSum += weight;
}

void main() {
  vec2 scale = uInputSize / uOutputSize;
  vec2 pp = gl_FragCoord.xy * scale + 0.5 * scale - 0.5;
  vec2 fp = floor(pp);
  pp -= fp;

  vec3 b = easuSample(fp + vec2(0.0, -1.0));
  vec3 c = easuSample(fp + vec2(1.0, -1.0));
  vec3 e = easuSample(fp + vec2(-1.0, 0.0));
  vec3 f = easuSample(fp);
  vec3 g = easuSample(fp + vec2(1.0, 0.0));
  vec3 h = easuSample(fp + vec2(2.0, 0.0));
  vec3 i = easuSample(fp + vec2(-1.0, 1.0));
  vec3 j = easuSample(fp + vec2(0.0, 1.0));
  vec3 k = easuSample(fp + vec2(1.0, 1.0));
  vec3 l = easuSample(fp + vec2(2.0, 1.0));
  vec3 n = easuSample(fp + vec2(0.0, 2.0));
  vec3 o = easuSample(fp + vec2(1.0, 2.0));

  float bL = b.b * 0.5 + (b.r * 0.5 + b.g);
  float cL = c.b * 0.5 + (c.r * 0.5 + c.g);
  float eL = e.b * 0.5 + (e.r * 0.5 + e.g);
  float fL = f.b * 0.5 + (f.r * 0.5 + f.g);
  float gL = g.b * 0.5 + (g.r * 0.5 + g.g);
  float hL = h.b * 0.5 + (h.r * 0.5 + h.g);
  float iL = i.b * 0.5 + (i.r * 0.5 + i.g);
  float jL = j.b * 0.5 + (j.r * 0.5 + j.g);
  float kL = k.b * 0.5 + (k.r * 0.5 + k.g);
  float lL = l.b * 0.5 + (l.r * 0.5 + l.g);
  float nL = n.b * 0.5 + (n.r * 0.5 + n.g);
  float oL = o.b * 0.5 + (o.r * 0.5 + o.g);

  vec2 dir = vec2(0.0);
  float len = 0.0;
  easuSet(dir, len, pp, true, false, false, false, bL, eL, fL, gL, jL);
  easuSet(dir, len, pp, false, true, false, false, cL, fL, gL, hL, kL);
  easuSet(dir, len, pp, false, false, true, false, fL, iL, jL, kL, nL);
  easuSet(dir, len, pp, false, false, false, true, gL, jL, kL, lL, oL);

  float dirR = dot(dir, dir);
  bool zeroDirection = dirR < 1.0 / 32768.0;
  dir *= zeroDirection ? 1.0 : inversesqrt(dirR);
  if (zeroDirection) dir.x = 1.0;
  len = len * 0.5;
  len *= len;
  float stretch = dot(dir, dir) / max(max(abs(dir.x), abs(dir.y)), 1e-6);
  vec2 len2 = vec2(1.0 + (stretch - 1.0) * len, 1.0 - 0.5 * len);
  float lob = 0.5 + (0.25 - 0.04 - 0.5) * len;
  float clp = 1.0 / lob;

  vec3 min4 = min(min(f, g), min(j, k));
  vec3 max4 = max(max(f, g), max(j, k));
  vec3 color = vec3(0.0);
  float weightSum = 0.0;
  easuTap(color, weightSum, vec2(0.0, -1.0) - pp, dir, len2, lob, clp, b);
  easuTap(color, weightSum, vec2(1.0, -1.0) - pp, dir, len2, lob, clp, c);
  easuTap(color, weightSum, vec2(-1.0, 1.0) - pp, dir, len2, lob, clp, i);
  easuTap(color, weightSum, vec2(0.0, 1.0) - pp, dir, len2, lob, clp, j);
  easuTap(color, weightSum, vec2(0.0, 0.0) - pp, dir, len2, lob, clp, f);
  easuTap(color, weightSum, vec2(-1.0, 0.0) - pp, dir, len2, lob, clp, e);
  easuTap(color, weightSum, vec2(1.0, 1.0) - pp, dir, len2, lob, clp, k);
  easuTap(color, weightSum, vec2(2.0, 1.0) - pp, dir, len2, lob, clp, l);
  easuTap(color, weightSum, vec2(2.0, 0.0) - pp, dir, len2, lob, clp, h);
  easuTap(color, weightSum, vec2(1.0, 0.0) - pp, dir, len2, lob, clp, g);
  easuTap(color, weightSum, vec2(1.0, 2.0) - pp, dir, len2, lob, clp, o);
  easuTap(color, weightSum, vec2(0.0, 2.0) - pp, dir, len2, lob, clp, n);

  gl_FragColor = vec4(clamp(color / max(weightSum, 1e-6), min4, max4), 1.0);
  #include <colorspace_fragment>
}
`;

export const bilinearUpscaleFragmentShader = `
uniform sampler2D uInput;
varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(uInput, vUv);
  #include <colorspace_fragment>
}
`;

export const upscaleVertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;
