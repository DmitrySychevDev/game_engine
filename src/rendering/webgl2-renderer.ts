import type { WorldState } from '../physics/types';
import type { Renderer } from './renderer';

const VERTEX_SHADER = `#version 300 es
layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec2 a_position;
layout(location = 2) in float a_radius;
layout(location = 3) in vec3 a_color;
uniform vec2 u_worldSize;
out vec2 v_corner;
out vec3 v_color;
void main() {
  vec2 point = a_position + a_corner * a_radius;
  vec2 clip = vec2(point.x / u_worldSize.x * 2.0 - 1.0, 1.0 - point.y / u_worldSize.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  v_corner = a_corner;
  v_color = a_color;
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 v_corner;
in vec3 v_color;
out vec4 outColor;
void main() {
  float distanceToCenter = length(v_corner);
  float edgeWidth = fwidth(distanceToCenter);
  float alpha = 1.0 - smoothstep(1.0 - edgeWidth, 1.0 + edgeWidth, distanceToCenter);
  outColor = vec4(v_color, alpha);
}`;

export class WebGL2Renderer implements Renderer {
  private readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private readonly vao: WebGLVertexArrayObject;
  private readonly quadBuffer: WebGLBuffer;
  private readonly instanceBuffer: WebGLBuffer;
  private readonly worldSizeLocation: WebGLUniformLocation;
  private capacity = 0;

  /** Creates an instanced WebGL 2 renderer for the supplied canvas. */
  public constructor(private readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: true });
    if (!gl) throw new Error('WebGL 2 is not supported by this browser.');
    this.gl = gl;
    this.program = createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);
    const vao = gl.createVertexArray();
    const instanceBuffer = gl.createBuffer();
    if (!vao || !instanceBuffer) throw new Error('Unable to create WebGL resources.');
    this.vao = vao;
    this.instanceBuffer = instanceBuffer;
    const location = gl.getUniformLocation(this.program, 'u_worldSize');
    if (!location) throw new Error('Shader uniform u_worldSize was not found.');
    this.worldSizeLocation = location;
    this.quadBuffer = this.configureBuffers();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** Draws all active bodies from the supplied world state. */
  public render(state: WorldState): void {
    const { gl } = this;
    this.resizeCanvas();
    const visibleBodies = state.bodies.filter((body) => body.active);
    const data = new Float32Array(visibleBodies.length * 6);
    visibleBodies.forEach((body, index) => {
      const offset = index * 6;
      data[offset] = body.position.x;
      data[offset + 1] = body.position.y;
      data[offset + 2] = body.radius;
      data[offset + 3] = body.color.r;
      data[offset + 4] = body.color.g;
      data[offset + 5] = body.color.b;
    });
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0.035, 0.055, 0.09, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (visibleBodies.length === 0) return;
    gl.useProgram(this.program);
    gl.uniform2f(this.worldSizeLocation, state.width, state.height);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuffer);
    if (visibleBodies.length > this.capacity) {
      this.capacity = Math.max(visibleBodies.length, this.capacity * 2, 16);
      gl.bufferData(gl.ARRAY_BUFFER, this.capacity * 6 * Float32Array.BYTES_PER_ELEMENT, gl.DYNAMIC_DRAW);
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, visibleBodies.length);
    gl.bindVertexArray(null);
  }

  /** Releases the GPU resources owned by this renderer. */
  public dispose(): void {
    const { gl } = this;
    gl.deleteBuffer(this.instanceBuffer);
    gl.deleteBuffer(this.quadBuffer);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
  }

  private configureBuffers(): WebGLBuffer {
    const { gl } = this;
    const quadBuffer = gl.createBuffer();
    if (!quadBuffer) throw new Error('Unable to create WebGL geometry buffer.');
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuffer);
    const stride = 6 * Float32Array.BYTES_PER_ELEMENT;
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, stride, 2 * Float32Array.BYTES_PER_ELEMENT);
    gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, stride, 3 * Float32Array.BYTES_PER_ELEMENT);
    gl.vertexAttribDivisor(3, 1);
    gl.bindVertexArray(null);
    return quadBuffer;
  }

  private resizeCanvas(): void {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(this.canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(this.canvas.clientHeight * ratio));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }
}

const createProgram = (gl: WebGL2RenderingContext, vertexSource: string, fragmentSource: string): WebGLProgram => {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  if (!program) throw new Error('Unable to create WebGL program.');
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(`WebGL program link failed: ${log ?? 'unknown error'}`);
  }
  return program;
};

const compileShader = (gl: WebGL2RenderingContext, type: number, source: string): WebGLShader => {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to create WebGL shader.');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`WebGL shader compilation failed: ${log ?? 'unknown error'}`);
  }
  return shader;
};
