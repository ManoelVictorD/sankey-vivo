// Sankey 3D extrudido — Three.js renderiza o layout calculado pelo d3-sankey.
// Nós viram caixas com profundidade; ligações viram fitas extrudidas cuja
// largura é o valor. A câmera desliza para o nó em foco a cada etapa da
// história; o usuário pode girar e dar zoom com o mouse (OrbitControls).

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  CORES_GRUPO,
  formatarBRLExato,
  formatarPercentual,
  type Fluxo,
} from "../lib/flow";
import {
  MonitorQualidadeAdaptativa,
  classificaGpuTier,
  movimentoReduzido,
  perfilQualidadeAdaptativa,
  pixelRatioDoTier,
  sondaSinaisGpu,
} from "../lib/gpu-quality";

export interface HoverInfo {
  titulo: string;
  valor: number;
  percentualReceita: number;
  detalhe: string;
}

interface Props {
  fluxo: Fluxo;
  /** Id do nó em foco na etapa atual da história (null = visão geral). */
  foco: string | null;
  onHover: (info: HoverInfo | null) => void;
}

const LARGURA_LAYOUT = 960;
const ALTURA_LAYOUT = 560;
const ESCALA = 0.022;

function para3D(x: number, y: number): { x: number; y: number } {
  return { x: (x - LARGURA_LAYOUT / 2) * ESCALA, y: (ALTURA_LAYOUT / 2 - y) * ESCALA };
}

export default function Sankey3D({ fluxo, foco, onHover }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  // Detecta WebGL fora do efeito (o Three.js não pode ser criado sem ele);
  // sem WebGL a página mostra o fallback em texto, nunca quebra.
  // Tier de GPU medido (A169); ?sem-webgl=1 forca o fallback em tabela.
  const [tierInicial] = useState(() => classificaGpuTier(sondaSinaisGpu()));
  const [semWebGL, setSemWebGL] = useState(
    () =>
      new URLSearchParams(window.location.search).get("sem-webgl") === "1" ||
      tierInicial === "sem-webgl",
  );
  const [tooltip, setTooltip] = useState<{ x: number; y: number; info: HoverInfo } | null>(null);
  const focoRef = useRef(foco);
  const fluxoRef = useRef(fluxo);
  const onHoverRef = useRef(onHover);
  // Sincroniza as refs fora do render (o loop de animação lê por elas).
  useEffect(() => {
    focoRef.current = foco;
    fluxoRef.current = fluxo;
    onHoverRef.current = onHover;
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container || semWebGL) return;

    const perfil = perfilQualidadeAdaptativa(tierInicial);
    const reduzido = movimentoReduzido();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: perfil.antialias, alpha: true });
    } catch {
      // Falha de criacao: fallback visivel em tabela, nunca quebra.
      queueMicrotask(() => setSemWebGL(true));
      return;
    }
    renderer.setPixelRatio(pixelRatioDoTier(perfil, window.devicePixelRatio));
    renderer.shadowMap.enabled = perfil.sombras;
    const aoPerderContexto = () => setSemWebGL(true);
    renderer.domElement.addEventListener("webglcontextlost", aoPerderContexto);
    // three 0.187 removeu PCFSoftShadowMap (vira warning no console e quebra o A39); PCFShadowMap e o substituto valido.
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = null;

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    camera.position.set(0, 0, 26);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = perfil.rotacaoAutomatica && !reduzido;
    controls.dampingFactor = 0.08;
    controls.minDistance = 8;
    controls.maxDistance = 45;
    controls.maxPolarAngle = Math.PI * 0.75;

    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const sol = new THREE.DirectionalLight(0xffffff, 1.6);
    sol.position.set(6, 10, 12);
    sol.castShadow = perfil.sombras;
    sol.shadow.mapSize.set(perfil.mapaSombra, perfil.mapaSombra);
    scene.add(sol);
    const preenchimento = new THREE.DirectionalLight(0xd97706, 0.35);
    preenchimento.position.set(-8, -4, 6);
    scene.add(preenchimento);

    // Piso suave que recebe a sombra do Sankey.
    const piso = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 24),
      new THREE.ShadowMaterial({ opacity: 0.12 }),
    );
    piso.position.set(0, -7.4, -1.2);
    piso.receiveShadow = true;
    scene.add(piso);

    const grupo = new THREE.Group();
    scene.add(grupo);

    const clicaveis: THREE.Mesh[] = [];
    const rotulos: { el: HTMLDivElement; pos: THREE.Vector3 }[] = [];

    const rotuloNo = (id: string) =>
      fluxoRef.current.nos.find((n) => n.id === id)?.info.rotulo ?? id;

    // --- Nós: caixas extrudidas ---
    for (const no of fluxoRef.current.nos) {
      const a = para3D(no.x0 ?? 0, no.y0 ?? 0);
      const b = para3D(no.x1 ?? 0, no.y1 ?? 0);
      const largura = Math.max(Math.abs(b.x - a.x), 0.15);
      const altura = Math.max(Math.abs(a.y - b.y), 0.15);
      const centro = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const cor = CORES_GRUPO[no.info.grupo];
      const material = new THREE.MeshStandardMaterial({
        color: cor,
        roughness: 0.35,
        metalness: 0.15,
      });
      const caixa = new THREE.Mesh(new THREE.BoxGeometry(largura, altura, 0.9), material);
      caixa.position.set(centro.x, centro.y, 0);
      caixa.castShadow = perfil.sombras;
      caixa.receiveShadow = perfil.sombras;
      caixa.userData = {
        tipo: "no",
        titulo: no.info.rotulo,
        valor: no.value ?? 0,
        detalhe: no.info.descricao,
      };
      grupo.add(caixa);
      clicaveis.push(caixa);

      if (labelsRef.current) {
        const el = document.createElement("div");
        el.className = "rotulo-no";
        el.textContent = no.info.rotulo;
        labelsRef.current.appendChild(el);
        rotulos.push({ el, pos: new THREE.Vector3(centro.x, centro.y, 0.6) });
      }
    }

    // --- Ligações: fitas extrudidas (a largura é o valor) ---
    for (const lig of fluxoRef.current.ligacoes) {
      const origem = typeof lig.source === "object" ? lig.source : null;
      const destino = typeof lig.target === "object" ? lig.target : null;
      if (!origem || !destino) continue;
      const x0 = origem.x1 ?? 0;
      const x1 = destino.x0 ?? 0;
      const yTopo0 = lig.y0 ?? 0;
      const yTopo1 = lig.y1 ?? 0;
      const largura = lig.width ?? 0;
      if (largura <= 0.5) continue;
      const p0 = para3D(x0, yTopo0);
      const p1 = para3D(x1, yTopo1);
      const q0 = para3D(x0, yTopo0 + largura);
      const q1 = para3D(x1, yTopo1 + largura);
      const meioX = (p0.x + p1.x) / 2;

      const forma = new THREE.Shape();
      forma.moveTo(p0.x, p0.y);
      forma.bezierCurveTo(meioX, p0.y, meioX, p1.y, p1.x, p1.y);
      forma.lineTo(q1.x, q1.y);
      forma.bezierCurveTo(meioX, q1.y, meioX, q0.y, q0.x, q0.y);
      forma.closePath();

      const geometria = new THREE.ExtrudeGeometry(forma, {
        depth: 0.5,
        bevelEnabled: false,
      });
      geometria.translate(0, 0, -0.25);
      const cor = CORES_GRUPO[origem.grupo];
      const material = new THREE.MeshStandardMaterial({
        color: cor,
        roughness: 0.45,
        metalness: 0.1,
        transparent: true,
        opacity: 0.55,
      });
      const fita = new THREE.Mesh(geometria, material);
      fita.castShadow = perfil.sombras;
      fita.userData = {
        tipo: "ligacao",
        titulo: `${rotuloNo(typeof lig.source === "object" ? lig.source.id : "")} → ${rotuloNo(typeof lig.target === "object" ? lig.target.id : "")}`,
        valor: lig.value,
        detalhe: "Fluxo de dinheiro neste período.",
      };
      grupo.add(fita);
      clicaveis.push(fita);
    }

    // --- Hover (raycast) + tooltip ---
    const raycaster = new THREE.Raycaster();
    const ponteiro = new THREE.Vector2();
    let pairando: THREE.Mesh | null = null;

    const aoMoverPonteiro = (evento: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      ponteiro.x = ((evento.clientX - rect.left) / rect.width) * 2 - 1;
      ponteiro.y = -((evento.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ponteiro, camera);
      const acertos = raycaster.intersectObjects(clicaveis, false);
      const alvo = (acertos[0]?.object as THREE.Mesh | undefined) ?? null;
      if (alvo !== pairando) {
        if (pairando) {
          const mat = pairando.material as THREE.MeshStandardMaterial;
          mat.opacity = pairando.userData.tipo === "ligacao" ? 0.55 : 1;
          (pairando.material as THREE.MeshStandardMaterial).emissive?.setHex(0x000000);
        }
        pairando = alvo;
        if (pairando) {
          const mat = pairando.material as THREE.MeshStandardMaterial;
          mat.opacity = pairando.userData.tipo === "ligacao" ? 0.85 : 1;
          mat.emissive?.setHex(0x2e1065);
          const info: HoverInfo = {
            titulo: String(pairando.userData.titulo),
            valor: Number(pairando.userData.valor),
            percentualReceita:
              fluxoRef.current.totais.receita > 0
                ? (Number(pairando.userData.valor) / fluxoRef.current.totais.receita) * 100
                : 0,
            detalhe: String(pairando.userData.detalhe),
          };
          onHoverRef.current(info);
          setTooltip({ x: evento.clientX - rect.left, y: evento.clientY - rect.top, info });
        } else {
          onHoverRef.current(null);
          setTooltip(null);
        }
      } else if (pairando) {
        setTooltip((t) =>
          t ? { ...t, x: evento.clientX - rect.left, y: evento.clientY - rect.top } : t,
        );
      }
    };
    renderer.domElement.addEventListener("pointermove", aoMoverPonteiro);
    renderer.domElement.addEventListener("pointerleave", () => {
      onHoverRef.current(null);
      setTooltip(null);
    });

    // --- Redimensionamento ---
    const redimensionar = () => {
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 520;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    redimensionar();
    const observador = new ResizeObserver(redimensionar);
    observador.observe(container);

    // --- Câmera: desliza para o foco da etapa ---
    const alvoCamera = new THREE.Vector3(0, 0, 26);
    const alvoOlhar = new THREE.Vector3(0, 0, 0);
    const desejadoCamera = new THREE.Vector3(0, 0, 26);
    const desejadoOlhar = new THREE.Vector3(0, 0, 0);

    const atualizarDesejado = () => {
      const focoId = focoRef.current;
      if (!focoId) {
        desejadoCamera.set(0, 0, 26);
        desejadoOlhar.set(0, 0, 0);
        return;
      }
      const no = fluxoRef.current.nos.find((n) => n.id === focoId);
      if (!no) {
        desejadoCamera.set(0, 0, 26);
        desejadoOlhar.set(0, 0, 0);
        return;
      }
      const centro = para3D(((no.x0 ?? 0) + (no.x1 ?? 0)) / 2, ((no.y0 ?? 0) + (no.y1 ?? 0)) / 2);
      desejadoOlhar.set(centro.x, centro.y, 0);
      desejadoCamera.set(centro.x * 0.45, centro.y * 0.45 + 1.5, 15);
    };
    atualizarDesejado();

    let ultimoFoco = focoRef.current;
    let parado = false;
    // Benchmark de frame time (A169): ajusta pixelRatio e sombra.
    const monitor = new MonitorQualidadeAdaptativa(tierInicial, (tier) => {
      const novoPerfil = perfilQualidadeAdaptativa(tier);
      renderer.setPixelRatio(pixelRatioDoTier(novoPerfil, window.devicePixelRatio));
      renderer.shadowMap.enabled = novoPerfil.sombras;
      sol.castShadow = novoPerfil.sombras;
      redimensionar();
    });
    let ultimoFrame = performance.now();
    const vetor = new THREE.Vector3();
    const animar = () => {
      if (parado) return;
      requestAnimationFrame(animar);
      const agora = performance.now();
      monitor.registrarFrame(agora - ultimoFrame);
      ultimoFrame = agora;
      if (focoRef.current !== ultimoFoco) {
        ultimoFoco = focoRef.current;
        atualizarDesejado();
      }
      // Movimento reduzido: camera vai direto ao foco, sem deslize.
      alvoCamera.lerp(desejadoCamera, reduzido ? 1 : 0.045);
      alvoOlhar.lerp(desejadoOlhar, reduzido ? 1 : 0.06);
      camera.position.copy(alvoCamera);
      controls.target.copy(alvoOlhar);
      controls.update();
      renderer.render(scene, camera);

      // Rótulos HTML acompanham a projeção 3D.
      if (labelsRef.current) {
        const rect = container.getBoundingClientRect();
        for (const r of rotulos) {
          vetor.copy(r.pos).project(camera);
          const visivel = vetor.z < 1;
          r.el.style.display = visivel ? "block" : "none";
          // Rotulo sempre dentro da tela: centro limitado pela
          // metade do rotulo mais margem, nas duas bordas.
          const metadeLargura = r.el.offsetWidth / 2;
          const metadeAltura = r.el.offsetHeight / 2;
          const x = Math.min(
            Math.max((vetor.x * 0.5 + 0.5) * rect.width, metadeLargura + 4),
            Math.max(metadeLargura + 4, rect.width - metadeLargura - 4),
          );
          const y = Math.min(
            Math.max((-vetor.y * 0.5 + 0.5) * rect.height, metadeAltura + 4),
            Math.max(metadeAltura + 4, rect.height - metadeAltura - 4),
          );
          r.el.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
        }
      }
    };
    animar();

    return () => {
      parado = true;
      renderer.domElement.removeEventListener("webglcontextlost", aoPerderContexto);
      observador.disconnect();
      renderer.domElement.removeEventListener("pointermove", aoMoverPonteiro);
      controls.dispose();      grupo.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mat = obj.material as THREE.Material | THREE.Material[];
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
      });
      piso.geometry.dispose();
      (piso.material as THREE.Material).dispose();
      renderer.dispose();
      container.removeChild(renderer.domElement);
      for (const r of rotulos) r.el.remove();
    };
    // Reconstroi a cena quando o fluxo muda (filtros redesenham o Sankey).
  }, [fluxo, semWebGL, tierInicial]);

  if (semWebGL) {
    return (
      <div className="sem-webgl" role="alert" data-estado="erro" data-fallback-sem-webgl="true" data-gpu-tier={tierInicial}>
        <p>
          Seu navegador não conseguiu iniciar o WebGL, então o Sankey 3D não pode ser exibido
          aqui.
        </p>
        <p>
          A tabela completa com todos os fluxos está logo abaixo, nenhum dado se perde.
        </p>
      </div>
    );
  }

  return (
    <div className="sankey3d-wrap">
      <div ref={containerRef} className="sankey3d" data-gpu-tier={tierInicial} role="img" aria-label="Sankey 3D do fluxo financeiro. Arraste para girar, use a roda do mouse para zoom, passe o cursor sobre as faixas para ver os valores." />
      <div ref={labelsRef} className="rotulos-3d" aria-hidden="true" />
      {tooltip && (
        <div
          className="tooltip-3d"
          style={{ left: tooltip.x + 14, top: tooltip.y + 14 }}
          role="status"
        >
          <strong>{tooltip.info.titulo}</strong>
          <span>{formatarBRLExato(tooltip.info.valor)}</span>
          <span>{formatarPercentual(tooltip.info.percentualReceita)} da receita</span>
          <small>{tooltip.info.detalhe}</small>
        </div>
      )}
    </div>
  );
}
