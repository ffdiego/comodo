import { PISO, PISOS, temSinal, T } from '../catalogo';
import { RAD, base, type Geometria } from '../geometria';
import type { Item, Peca, Ponto } from '../modelo/tipos';
import { atlas, atlasPronto } from './atlas';
import type { Camera, Raio } from './camera';
import { construir, deCostas, rgb, type EstadoCena, type FacePintavel, type Limites, type Malha } from './malha';
import { ALTURA_VIZINHOS } from '../sol/incidencia';
import { FD, FG, FS, VD, VG, VS } from './shaders';
import { LADO_SOMBRA, caixasDeSombra, matrizDoSol } from './sombra';

interface Programa {
  p: WebGLProgram;
  u(n: string): WebGLUniformLocation | null;
  a(n: string): number;
}
interface Recursos extends Limites {
  solido: Programa;
  efeito: Programa;
  vertices: WebGLBuffer;
  extras: WebGLBuffer;
  mapa: WebGLTexture;
  /** sombra do sol. Só existe depois que o sol aparece pela primeira vez */
  sombra?: { programa: Programa; quadro: WebGLFramebuffer; imagem: WebGLTexture; vertices: WebGLBuffer };
  /** imagens dos quadros */
  obras: WebGLTexture;
}
type Clique = { clientX: number; clientY: number };

/** Desenha a cena em WebGL. `mini` é a versão leve usada nas miniaturas do catálogo. */
export class Cena {
  rapido = false;
  /** resolução enquanto a câmera anda, de 0 a 1: cai em placas de vídeo lentas */
  nitidez = 1;
  /** chamada depois de cada desenho, para o que fica por cima acompanhar a câmera */
  aoPintar: (() => void) | null = null;
  private X: Recursos | null = null;
  private malha: Malha | null = null;
  /** vértices guardados no mapa de sombra; 0 = refazer */
  private nSombra = 0;
  private lado = '';
  private quadro = 0;
  private E: EstadoCena | null = null;

  /** Devolve null quando o navegador não tem WebGL. */
  static criar(cv: HTMLCanvasElement, camera: Camera, mini = false): Cena | null {
    const gl = cv.getContext('webgl', { antialias: true, alpha: mini, premultipliedAlpha: true });
    if (!gl) return null;
    try {
      return new Cena(cv, gl, camera, mini);
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  private constructor(
    private cv: HTMLCanvasElement,
    private gl: WebGLRenderingContext,
    public camera: Camera,
    private mini: boolean,
  ) {
    this.iniciar();
    if (!atlas)
      void atlasPronto.then(() => {
        this.enviarAtlas();
        if (this.E) this.pedir(false);
      });
    cv.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.X = null;
    });
    cv.addEventListener('webglcontextrestored', () => {
      try {
        this.iniciar();
        this.pedir();
      } catch (e) {
        console.error(e);
      }
    });
  }

  estado(e: EstadoCena): void {
    this.E = e;
  }
  /** Agenda um desenho. refaz = os móveis ou a planta mudaram; sem isso só a câmera se moveu. */
  pedir(refaz = true): void {
    if (refaz) {
      this.malha = null;
      this.nSombra = 0;
    }
    if (!this.quadro)
      this.quadro = requestAnimationFrame(() => {
        this.quadro = 0;
        this.pintar();
      });
  }
  pintarJa(): void {
    this.malha = null;
    this.nSombra = 0;
    this.pintar();
  }
  get luzes(): number {
    return this.malha?.luzes.length ?? 0;
  }

  private programa(v: string, f: string): Programa {
    const { gl } = this;
    const p = gl.createProgram()!;
    for (const [t, s] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ] as const) {
      const o = gl.createShader(t)!;
      gl.shaderSource(o, s);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw Error(gl.getShaderInfoLog(o) ?? 'shader');
      gl.attachShader(p, o);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
      throw Error(gl.getProgramInfoLog(p) ?? 'programa');
    const c = new Map<string, WebGLUniformLocation | null>();
    return {
      p,
      u: (n) => {
        if (!c.has(n)) c.set(n, gl.getUniformLocation(p, n));
        return c.get(n)!;
      },
      a: (n) => gl.getAttribLocation(p, n),
    };
  }
  private iniciar(): void {
    const { gl, mini } = this;
    const grande = !mini && gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) >= 230;
    const NL = mini ? 2 : grande ? 36 : 20;
    const NB = mini ? 4 : grande ? 40 : 20;
    this.X = {
      NL,
      NB,
      solido: this.programa(VS, FS(NL, NB)),
      efeito: this.programa(VG, FG),
      vertices: gl.createBuffer()!,
      extras: gl.createBuffer()!,
      mapa: gl.createTexture()!,
      obras: gl.createTexture()!,
    };
    this.enviarAtlas();
    this.malha = null;
    this.nSombra = 0;
  }

  private enviarAtlas(): void {
    const { gl, X } = this;
    if (!X || gl.isContextLost()) return;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, X.obras);
    if (atlas) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else {
      const papel = new Uint8Array([236, 228, 214, 255]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, papel);
    }
    gl.activeTexture(gl.TEXTURE0);
  }

  /** Uma fila por luz, com a distância até a primeira parede em cada direção. */
  private mapaDeParedes(G: Geometria, X: Recursos, malha: Malha): void {
    const { gl } = this;
    const n = G.N;
    const t = new Uint8Array(n * X.NL * 4);
    malha.luzes.forEach((l, f) => {
      const r = G.alcance(l.p[0], l.p[1]);
      l.f = (f + 0.5) / X.NL;
      for (let k = 0; k < n; k++) {
        const v = Math.min(65535, Math.round(r[k]! * 32));
        const o = (f * n + k) * 4;
        t[o] = v >> 8;
        t[o + 1] = v & 255;
        t[o + 3] = 255;
      }
    });
    gl.bindTexture(gl.TEXTURE_2D, X.mapa);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, X.NL, 0, gl.RGBA, gl.UNSIGNED_BYTE, t);
    for (const [a, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
      [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, a, v);
  }

  private pintar(): void {
    const { X, E, gl, cv, mini, camera } = this;
    if (!X || !E || gl.isContextLost()) return;
    const cl = mini ? cv.width : cv.clientWidth;
    const ca = mini ? cv.height : cv.clientHeight;
    if (!cl || !ca) return;
    const dp = mini
      ? 1
      : Math.min(this.rapido ? 1.25 : 2, window.devicePixelRatio || 1) * (this.rapido ? this.nitidez : 1);
    const w = Math.round(cl * dp);
    const h = Math.round(ca * dp);
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    const lado = [0, 1, 2, 3, 4, 5, 6, 7]
      .map((k) => +camera.longe(Math.sin((k * Math.PI) / 4), Math.cos((k * Math.PI) / 4)))
      .join('');
    if (!this.malha || this.lado !== lado) {
      this.malha = construir(E, X, (x, y) => camera.longe(x, y));
      this.lado = lado;
      gl.bindBuffer(gl.ARRAY_BUFFER, X.vertices);
      gl.bufferData(gl.ARRAY_BUFFER, this.malha.V, gl.DYNAMIC_DRAW);
      if (E.G && this.malha.luzes.length) this.mapaDeParedes(E.G, X, this.malha);
    }
    const malha = this.malha;
    const VP = camera.matriz(w, h);
    const SM = E.sol && E.G ? matrizDoSol(E.G.caixa, E.G.H, E.sol.dir) : null;
    if (SM) this.sombrear(X, E, SM);

    gl.viewport(0, 0, w, h);
    if (mini) gl.clearColor(0, 0, 0, 0);
    else if (E.noite) gl.clearColor(0.035, 0.045, 0.13, 1);
    else if (E.paredes === 'dentro') gl.clearColor(0.66, 0.79, 0.92, 1);
    else gl.clearColor(0.141, 0.278, 0.776, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    this.solidos(X, E, malha, VP, SM);
    this.efeitos(X, E, malha, VP, camera.escala(w, h));
    gl.depthMask(true);
    this.aoPintar?.();
  }

  private criarSombra(): NonNullable<Recursos['sombra']> {
    const { gl } = this;
    const quadro = gl.createFramebuffer()!;
    const imagem = gl.createTexture()!;
    const fundo = gl.createRenderbuffer()!;
    const n = LADO_SOMBRA;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, imagem);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const a of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, a, gl.NEAREST);
    for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, fundo);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, n, n);
    gl.bindFramebuffer(gl.FRAMEBUFFER, quadro);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, imagem, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, fundo);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0);
    return { programa: this.programa(VD, FD), quadro, imagem, vertices: gl.createBuffer()! };
  }
  /** Desenha a casa vista do sol, com paredes inteiras e teto: o que o sol não vê fica na sombra. */
  private sombrear(X: Recursos, E: EstadoCena, SM: Float32Array): void {
    const { gl } = this;
    const { casa, itens } = E.sol!;
    if (this.nSombra) return; // só a câmera se moveu
    const S = (X.sombra ??= this.criarSombra());
    const m = construir({ G: casa, itens, noite: false, piso: {}, paredes: 'dentro' }, X, () => true);
    const extra = caixasDeSombra(casa.P.vizinhos ?? [], ALTURA_VIZINHOS);
    const V = new Float32Array(m.V.length + extra.length);
    V.set(m.V);
    V.set(extra, m.V.length);
    this.nSombra = V.length / 11;
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.quadro);
    gl.viewport(0, 0, LADO_SOMBRA, LADO_SOMBRA);
    gl.clearColor(1, 1, 1, 1);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(S.programa.p);
    gl.uniformMatrix4fv(S.programa.u('SM'), false, SM);
    for (let j = 0; j < 4; j++) gl.disableVertexAttribArray(j);
    gl.bindBuffer(gl.ARRAY_BUFFER, S.vertices);
    gl.bufferData(gl.ARRAY_BUFFER, V, gl.DYNAMIC_DRAW);
    const p = S.programa.a('p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 44, 0);
    gl.drawArrays(gl.TRIANGLES, 0, this.nSombra);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private solidos(X: Recursos, E: EstadoCena, malha: Malha, VP: Float32Array, SM: Float32Array | null): void {
    const { gl } = this;
    const { p, u, a } = X.solido;
    const enche = (v: number[], n: number) => {
      const o = new Float32Array(n * 4);
      o.set(v.slice(0, n * 4));
      return o;
    };
    const L = malha.luzes;
    gl.useProgram(p);
    gl.uniformMatrix4fv(u('VP'), false, VP);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, X.mapa);
    gl.uniform1i(u('W'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, X.obras);
    gl.uniform1i(u('A'), 1);
    gl.activeTexture(gl.TEXTURE0);
    const { sol } = E;
    gl.uniform1i(u('S'), 2);
    gl.uniform4fv(u('Z'), SM && sol ? [...sol.dir, sol.forca] : [0, 0, 1, 0]);
    if (SM && sol && X.sombra) {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, X.sombra.imagem);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform3fv(u('Zc'), sol.cor);
      gl.uniformMatrix4fv(u('SM'), false, SM);
    }
    gl.uniform1f(u('night'), E.noite ? 1 : 0);
    gl.uniform1f(u('sel'), malha.sel);
    for (const k of [0, 1] as const)
      gl.uniform3fv(
        u(`F${k + 1}[0]`),
        PISOS.flatMap((p) => rgb(PISO[p]![k])),
      );
    gl.uniform4fv(
      u('L[0]'),
      enche(
        L.flatMap((l) => [...l.p, l.I]),
        X.NL,
      ),
    );
    gl.uniform4fv(
      u('D[0]'),
      enche(
        L.flatMap((l) => [...l.d, l.ab]),
        X.NL,
      ),
    );
    gl.uniform4fv(
      u('Q[0]'),
      enche(
        L.flatMap((l) => [l.f, l.al, l.q, 0]),
        X.NL,
      ),
    );
    gl.uniform4fv(u('B[0]'), enche(malha.OB, X.NB));
    gl.uniform4fv(u('H[0]'), enche(malha.OH, X.NB));
    for (let j = 0; j < 4; j++) gl.disableVertexAttribArray(j);
    gl.bindBuffer(gl.ARRAY_BUFFER, X.vertices);
    for (const [n, tam, de] of [
      ['p', 3, 0],
      ['n', 3, 12],
      ['c', 3, 24],
      ['m', 2, 36],
    ] as const) {
      gl.enableVertexAttribArray(a(n));
      gl.vertexAttribPointer(a(n), tam, gl.FLOAT, false, 44, de);
    }
    gl.drawArrays(gl.TRIANGLES, 0, malha.n);
  }

  /** Vidros, brilho das lâmpadas e contorno da peça selecionada. */
  private efeitos(X: Recursos, E: EstadoCena, malha: Malha, VP: Float32Array, escala: number): void {
    const { gl } = this;
    const { p, u, a } = X.efeito;
    gl.useProgram(p);
    gl.uniformMatrix4fv(u('VP'), false, VP);
    for (let j = 0; j < 4; j++) gl.disableVertexAttribArray(j);
    gl.bindBuffer(gl.ARRAY_BUFFER, X.extras);
    gl.enableVertexAttribArray(a('p'));
    gl.vertexAttribPointer(a('p'), 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.uniform1f(u('px'), escala);
    gl.uniform2fv(u('av'), this.camera.avanco);
    const risca = (v: Float32Array, modo: number, k: number[], ponto: number) => {
      if (!v.length) return;
      gl.uniform1f(u('g'), ponto);
      gl.uniform4fv(u('k'), k);
      gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW);
      gl.drawArrays(modo, 0, v.length / 4);
    };
    risca(malha.Vd, gl.TRIANGLES, E.noite ? [0.35, 0.5, 0.9, 0.16] : [0.8, 0.92, 1, 0.34], 0);
    if (E.noite) risca(malha.brilho, gl.POINTS, [1, 0.62, 0.25, 0.75], 1);
    const i = E.G && [...E.itens, ...E.G.P.fixos].find((q) => q.id === E.sel);
    if (i) {
      gl.disable(gl.DEPTH_TEST);
      risca(this.contorno(i), gl.LINES, [1, 0.82, 0.29, 1], 0);
    }
  }
  private contorno(i: Peca): Float32Array {
    const [w, d, z0, z1] = this.caixa(i);
    const co = Math.cos(i.r * RAD);
    const si = Math.sin(i.r * RAD);
    const v: number[] = [];
    const P = (x: number, y: number, z: number) => [i.x + x * co - y * si, i.y + x * si + y * co, z, 1];
    const cantos: Ponto[] = [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
    ];
    cantos.forEach(([x, y], j) => {
      const [e, r] = cantos[(j + 1) % 4]!;
      for (const z of [z0, z1]) v.push(...P(x, y, z), ...P(e, r, z));
      v.push(...P(x, y, z0), ...P(x, y, z1));
    });
    return new Float32Array(v);
  }

  /** Meia largura, meia profundidade, base e topo da área clicável de uma peça. */
  caixa(i: Peca): [number, number, number, number] {
    const t = T[i.t]!;
    const f = t.mod === 'moveis' || t.mod === 'fixo' ? 1.5 : 5;
    const z = base(i, this.E?.itens ?? [], this.E?.G?.P.fixos);
    return [i.w / 2 + f, i.d / 2 + (i.t === 'track' ? 8 : f), z, z + (i.h || t.h)];
  }
  private raio(e: Clique): Raio {
    const r = this.cv.getBoundingClientRect();
    return this.camera.raio(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
  }
  /** Ponto do clique no plano horizontal de altura z. */
  noPlano(e: Clique, z: number): Ponto {
    const q = this.raio(e);
    const t = (z - q.o[2]) / q.c[2];
    return [q.o[0] + q.c[0] * t, q.o[1] + q.c[1] * t];
  }
  /** Face de parede sob o clique, como está desenhada: parede baixa só vale até onde aparece. */
  escolherFace(e: Clique): FacePintavel | null {
    const { o, c, olho } = this.raio(e);
    let melhor: FacePintavel | null = null;
    const limite = olho ? 0 : 1e9;
    let achou = -1e9;
    for (const f of this.malha?.faces ?? []) {
      const [x, y] = f.a;
      const k = c[0] * f.n[0] + c[1] * f.n[1];
      if (k < 1e-6) continue; // de costas
      const t = ((x - o[0]) * f.n[0] + (y - o[1]) * f.n[1]) / k;
      if (t >= limite || t <= achou) continue;
      const z = o[2] + c[2] * t;
      const L = Math.hypot(f.b[0] - x, f.b[1] - y);
      const s = ((o[0] + c[0] * t - x) * (f.b[0] - x) + (o[1] + c[1] * t - y) * (f.b[1] - y)) / L;
      if (z < f.z0 || z > f.z1 || s < 0 || s > L) continue;
      achou = t;
      melhor = f;
    }
    return melhor;
  }
  /** Peça mais próxima da câmera sob o clique. */
  escolher<X extends Peca>(e: Clique, lista: X[]): X | null {
    const q = this.raio(e);
    let melhor: X | null = null;
    let perto = -1e9;
    for (const i of lista) {
      if (this.E && deCostas(this.E, i as Item, (x, y) => this.camera.longe(x, y))) continue;
      const [w, d, z0, z1] = this.caixa(i);
      const co = Math.cos(i.r * RAD);
      const si = Math.sin(i.r * RAD);
      const x = q.o[0] - i.x;
      const y = q.o[1] - i.y;
      const o = [x * co + y * si, -x * si + y * co, q.o[2]];
      const dir = [q.c[0] * co + q.c[1] * si, -q.c[0] * si + q.c[1] * co, q.c[2]];
      const lo = [-w, -d, z0];
      const hi = [w, d, z1];
      let t0 = -1e9;
      let t1 = 1e9;
      for (let k = 0; k < 3; k++) {
        const v = Math.abs(dir[k]!) < 1e-6 ? 1e-6 : dir[k]!;
        const a = (lo[k]! - o[k]!) / v;
        const b = (hi[k]! - o[k]!) / v;
        t0 = Math.max(t0, Math.min(a, b));
        t1 = Math.min(t1, Math.max(a, b));
      }
      const s = t1 - (temSinal(i.t, 'p') ? 500 : 0);
      if (t0 <= t1 && s > perto) {
        perto = s;
        melhor = i;
      }
    }
    return melhor;
  }
}
