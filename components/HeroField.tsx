"use client";

import { useEffect, useRef } from "react";

// Three soft lights in the agents' colours orbit one point: the three agents at work.
// Plain WebGL, no libraries. Pauses off-screen, renders one still frame for reduced motion.

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision mediump float;
uniform vec2 u_res;
uniform float u_time;

float glow(vec2 uv, vec2 c, float r) {
  float d = length(uv - c);
  return exp(-(d * d) / (r * r));
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / u_res.y;
  vec2 p = vec2(uv.x * aspect, uv.y);

  float wide = step(1.1, aspect);              // desktop: orbit sits behind the form
  vec2 center = vec2(aspect * mix(0.92, 0.74, wide), mix(0.93, 0.55, wide)); // phones: tucked in the top corner
  float k = mix(0.5, 1.0, wide);                // and dimmer, so text keeps its contrast
  float t = u_time * 0.16;
  float R = 0.17;

  vec2 m = center + R * vec2(cos(t), sin(t)) + 0.03 * vec2(sin(t * 2.3), cos(t * 1.7));
  vec2 w = center + R * vec2(cos(t + 2.094), sin(t + 2.094)) + 0.03 * vec2(cos(t * 1.9), sin(t * 2.1));
  vec2 d = center + R * 1.15 * vec2(cos(t * 1.25 + 4.189), sin(t * 1.25 + 4.189));

  vec3 col = vec3(0.043);
  col += vec3(0.31, 0.61, 0.65) * glow(p, m, 0.32) * 0.55 * k;
  col += vec3(0.56, 0.70, 0.35) * glow(p, w, 0.30) * 0.45 * k;
  col += vec3(1.00, 0.36, 0.36) * glow(p, d, 0.24) * 0.40 * k;

  col = mix(vec3(0.043), col, smoothstep(0.0, 0.45, uv.y)); // fade into the page colour below
  col += (hash(gl_FragCoord.xy + u_time) - 0.5) * 0.015; // dither to avoid banding
  gl_FragColor = vec4(col, 1.0);
}`;

export default function HeroField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl", { antialias: false, premultipliedAlpha: false });
    if (!canvas || !gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "u_res");
    const uTime = gl.getUniformLocation(prog, "u_time");

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now() - 12_000;
    let raf = 0;
    let visible = true;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(canvas.clientWidth * dpr * 0.6); // soft image: render small, scale up
      canvas.height = Math.round(canvas.clientHeight * dpr * 0.6);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      if (reduced) draw();
    };
    const draw = () => {
      gl.uniform1f(uTime, (performance.now() - start) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = () => {
      draw();
      if (visible && !reduced) raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !document.hidden;
      cancelAnimationFrame(raf);
      if (visible && !reduced) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    loop();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      // No loseContext(): React may re-run this effect on the same canvas (Strict Mode), and a lost context cannot be revived.
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[min(980px,140svh)] overflow-hidden no-print" aria-hidden>
      <canvas ref={ref} className="h-full w-full opacity-90" />
    </div>
  );
}
