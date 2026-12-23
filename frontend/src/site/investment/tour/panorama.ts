/** Minimal WebGL viewer for equirectangular (360°) images: one full-screen triangle, no 3D library needed. */

export interface Look { yaw: number; pitch: number; fov: number }

const VERT = 'attribute vec2 p; varying vec2 v; void main(){ v = p; gl_Position = vec4(p, 0., 1.); }';
const FRAG = `precision highp float;
varying vec2 v;
uniform sampler2D a, b;
uniform float fade, yaw, pitch, t, aspect;
const float PI = 3.141592653589793;
void main() {
  float x = v.x * t * aspect, y = v.y * t;
  float cp = cos(pitch), sp = sin(pitch), cy = cos(yaw), sy = sin(yaw);
  float up = y * cp + sp, f = cp - y * sp;
  vec3 d = normalize(vec3(x * cy + f * sy, up, f * cy - x * sy));
  vec2 uv = vec2(.5 + atan(d.x, d.z) / (2. * PI), .5 - asin(clamp(d.y, -1., 1.)) / PI);
  gl_FragColor = vec4(mix(texture2D(a, uv).rgb, texture2D(b, uv).rgb, fade), 1.);
}`;

const FADE_MS = 700;

export class Panorama {
  private gl: WebGLRenderingContext;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private from: WebGLTexture;
  private to: WebGLTexture;
  private fadeStart = -1;
  /** 0 → only the previous image, 1 → only the current one. */
  private fade = 1;

  /** Returns null when WebGL is not available. */
  static create(canvas: HTMLCanvasElement): Panorama | null {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return null;
    try {
      return new Panorama(gl);
    } catch {
      return null;
    }
  }

  private constructor(gl: WebGLRenderingContext) {
    this.gl = gl;
    const prog = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'WebGL link error');
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['a', 'b', 'fade', 'yaw', 'pitch', 't', 'aspect']) this.u[k] = gl.getUniformLocation(prog, k);
    gl.uniform1i(this.u.a, 0);
    gl.uniform1i(this.u.b, 1);
    this.from = this.emptyTexture();
    this.to = this.emptyTexture();
  }

  get maxTextureSize(): number {
    return this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number;
  }

  private emptyTexture(): WebGLTexture {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([216, 205, 186]));
    return tex;
  }

  /** `sharpen` replaces the current image by a larger version of itself, without a transition. */
  show(img: TexImageSource, now: number, sharpen: boolean) {
    const gl = this.gl;
    if (!sharpen) {
      [this.from, this.to] = [this.to, this.from];
      this.fade = 0;
      this.fadeStart = now;
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.to);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /** Draws one frame; true while a cross-fade still needs more frames. */
  draw(look: Look, now: number): boolean {
    const gl = this.gl;
    const { width, height } = gl.canvas;
    if (this.fade < 1) this.fade = Math.min(1, Math.max(0, (now - this.fadeStart) / FADE_MS));
    gl.viewport(0, 0, width, height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.from);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.to);
    gl.uniform1f(this.u.fade, this.fade * this.fade * (3 - 2 * this.fade));
    gl.uniform1f(this.u.yaw, look.yaw);
    gl.uniform1f(this.u.pitch, look.pitch);
    gl.uniform1f(this.u.t, Math.tan(look.fov / 2));
    gl.uniform1f(this.u.aspect, width / height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return this.fade < 1;
  }

  dispose() {
    this.gl.deleteTexture(this.from);
    this.gl.deleteTexture(this.to);
  }
}

/** Yaw / pitch from one point to another. Axes: x right, y up, -z ahead (yaw 0), as in tour.json. */
export function direction(from: readonly number[], to: readonly number[]) {
  const [x, y, z] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  return { yaw: Math.atan2(x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) };
}

/** Screen position (0..1) of a direction, or null when it is behind the viewer. */
export function project(dir: { yaw: number; pitch: number }, look: Look, aspect: number): [number, number] | null {
  const dy = dir.yaw - look.yaw;
  const x = Math.sin(dy) * Math.cos(dir.pitch);
  const f = Math.cos(dy) * Math.cos(dir.pitch);
  const y = Math.sin(dir.pitch);
  const depth = f * Math.cos(look.pitch) + y * Math.sin(look.pitch);
  if (depth < 0.05) return null;
  const t = Math.tan(look.fov / 2) * depth;
  return [0.5 + x / (t * aspect) / 2, 0.5 - (y * Math.cos(look.pitch) - f * Math.sin(look.pitch)) / t / 2];
}
