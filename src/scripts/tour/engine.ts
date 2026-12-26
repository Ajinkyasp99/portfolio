import { clamp, random } from '../lib';
import { COUNT, INK_RGB, type SceneName } from './config';
import { FRAGMENT, VERTEX } from './shaders';
import { glyph, onSphere, type Point, type Shape } from './shapes/kit';

type Uniform = number | readonly number[];

/** Characters from light to heavy, for surfaces without text of their own. */
const SHADES = '.:-;=+*<>/{}[]1$0&%#@';

const FONT = '"Geist Mono Variable", ui-monospace, Menlo, Consolas, monospace';

/** Lets the page breathe between chunks of work. */
const pause = () => new Promise<void>((resolve) => setTimeout(resolve));

function pack([x, y, z, shade, ink, code = 0, size = 0, motion = 0]: Point, into: Float32Array, i: number) {
  const s = clamp(shade, 0, 0.99);
  const character = code || glyph(SHADES[clamp(Math.floor(s * 17 + random() * 4), 0, SHADES.length - 1)]);
  into.set([x, y, z, s + ink + 8 * character + 1024 * size + 4096 * motion], i * 4);
}

/** Draws the characters. Knows nothing about scrolling or the page. */
export class Engine {
  readonly canvas = document.createElement('canvas');
  private readonly gl: WebGLRenderingContext;
  private readonly program: WebGLProgram;
  private readonly locations = new Map<string, WebGLUniformLocation | null>();
  private readonly shapes = new Map<SceneName, WebGLBuffer>();
  private dice!: WebGLBuffer;

  /** Null when the browser cannot run the scene. */
  static create() {
    try {
      return new Engine();
    } catch (error) {
      console.warn('The animated scene is off:', error);
      return null;
    }
  }

  private constructor() {
    const gl = this.canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true });
    if (!gl) throw new Error('WebGL is not available');
    this.gl = gl;
    this.program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
      gl.attachShader(this.program, shader);
    }
    ['a', 'b', 'dice'].forEach((name, i) => gl.bindAttribLocation(this.program, i, name));
    gl.linkProgram(this.program);
    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) throw new Error('The shaders did not link');
    gl.useProgram(this.program);
    gl.uniform3fv(
      gl.getUniformLocation(this.program, 'inks[0]'),
      INK_RGB.flat().map((v) => v / 255),
    );
    for (const i of [0, 1, 2]) gl.enableVertexAttribArray(i);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
  }

  private buffer(data: Float32Array) {
    const buffer = this.gl.createBuffer()!;
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, buffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, data, this.gl.STATIC_DRAW);
    return buffer;
  }

  /** Font texture and the random numbers each character keeps. */
  async prepare() {
    const { gl } = this;
    await Promise.race([document.fonts.load(`600 48px ${FONT}`), new Promise((resolve) => setTimeout(resolve, 1200))]);
    const sheet = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 });
    const ctx = sheet.getContext('2d')!;
    ctx.font = `600 56px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    for (let i = 1; i < 95; i++) {
      ctx.fillText(String.fromCharCode(32 + i), ((i % 16) + 0.5) * 64, (Math.floor(i / 16) + 0.53) * 64);
    }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

    const dice = new Float32Array(COUNT * 4);
    for (let i = 0; i < COUNT; i++) dice.set([...onSphere(), random()], i * 4);
    this.dice = this.buffer(dice);
  }

  async add(name: SceneName, shape: Shape) {
    const data = new Float32Array(COUNT * 4);
    for (let i = 0; i < COUNT; i++) {
      if (i && i % 5000 === 0) await pause();
      pack(shape(), data, i);
    }
    this.shapes.set(name, this.buffer(data));
    await pause();
  }

  /** Replaces single characters of an object that has been added. */
  change(name: SceneName, points: [index: number, point: Point][]) {
    if (!points.length) return;
    const { gl } = this;
    const data = new Float32Array(4);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shapes.get(name)!);
    for (const [index, point] of points) {
      pack(point, data, 0);
      gl.bufferSubData(gl.ARRAY_BUFFER, index * data.BYTES_PER_ELEMENT * 4, data);
    }
  }

  has(name: SceneName) {
    return this.shapes.has(name);
  }

  resize(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
    this.gl.viewport(0, 0, width, height);
  }

  clear() {
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);
  }

  private set(name: string, value: Uniform) {
    const { gl, locations } = this;
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(this.program, name));
    const location = locations.get(name)!;
    if (typeof value === 'number') gl.uniform1f(location, value);
    else if (value.length === 2) gl.uniform2fv(location, value);
    else if (value.length === 3) gl.uniform3fv(location, value);
    else gl.uniform4fv(location, value);
  }

  draw(from: SceneName, to: SceneName, uniforms: Record<string, Uniform>) {
    const { gl } = this;
    [this.shapes.get(from)!, this.shapes.get(to)!, this.dice].forEach((buffer, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0);
    });
    for (const name in uniforms) this.set(name, uniforms[name]);
    gl.drawArrays(gl.POINTS, 0, COUNT);
  }
}
