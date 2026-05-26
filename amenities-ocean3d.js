/* ══════════════════════════════════════════════════════════════
   THREE.JS — OCEANO 3D CINEMATOGRÁFICO
 
   Técnica: Gerstner Waves (ondas oceânicas físicas reais)
   ─────────────────────────────────────────────────────────────
   Gerstner Waves são a fórmula usada em jogos AAA (Unreal, Unity)
   para simular água. Diferente de simples seno/cosseno que
   deslocam só Y, Gerstner desloca X, Y e Z — criando a forma
   circular característica das ondas do oceano.
 
   Cada onda tem:
     Q  = steepness (quão "pontiaguda" é a crista)
     A  = amplitude (altura da onda)
     w  = frequência angular (velocidade)
     φ  = phase speed
     D  = direção (vetor 2D normalizado)
 
   No loop: recalculamos cada vértice do PlaneGeometry a cada
   frame aplicando a soma de 4 ondas com direções diferentes.
 
   Iluminação cinematográfica:
     - AmbientLight: luz difusa geral (céu)
     - DirectionalLight principal: "sol" em ângulo rasante
     - DirectionalLight secundária: reflexo do céu (fill light)
     - HemisphereLight: gradiente céu → oceano
 
   Câmera: posicionada atrás e acima, olhando para o horizonte
   com um leve balanço senoidal (câmera de barco).
══════════════════════════════════════════════════════════════ */
(function initOcean() {
  const canvas  = document.getElementById('amenidades-canvas');
  const section = document.getElementById('amenidades');
  if (!canvas || !window.THREE) return;
 
  /* ────────────────────────────────────────────────
     RENDERER
     antialias: true para suavizar a geometria do mar
     alpha: false — o CSS já define o fundo azul escuro
     logarithmicDepthBuffer: evita z-fighting nas ondas
  ──────────────────────────────────────────────── */
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    logarithmicDepthBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = false; // sombras seriam caras aqui
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // look cinematográfico
  renderer.toneMappingExposure = 1.1;
 
  /* ────────────────────────────────────────────────
     CENA — nevoeiro (Fog) cria horizonte difuso,
     essencial para parecer oceano real
  ──────────────────────────────────────────────── */
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02244a); // azul noturno profundo
  /* Fog exponencial: perto = sem névoa, longe = desaparece no azul */
  scene.fog = new THREE.FogExp2(0x062d5e, 0.012);
 
  /* ────────────────────────────────────────────────
     CÂMERA — perspectiva cinematográfica
     FOV 65°: próximo de câmera de cinema (mais natural que 90°)
     Posição: atrás e acima, olhando para o horizonte
  ──────────────────────────────────────────────── */
  const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 500);
  camera.position.set(0, 14, 40);
  camera.lookAt(0, 0, -30);
 
  /* ────────────────────────────────────────────────
     ILUMINAÇÃO CINEMATOGRÁFICA — 4 fontes de luz
 
     HemisphereLight(céu, chão): gradiente ambiente
     skyColor: azul claro do céu acima
     groundColor: azul profundo do oceano abaixo
  ──────────────────────────────────────────────── */
  const hemi = new THREE.HemisphereLight(
    0x8ec8f5,  // céu: azul claro
    0x013369,  // oceano: azul escuro
    0.7
  );
  scene.add(hemi);
 
  /* Luz direcional 1: sol em ângulo baixo (pôr do sol / amanhecer)
     vem de cima-esquerda, cria sombras longas nas cristas */
  const sunLight = new THREE.DirectionalLight(0xfff4e0, 1.4);
  sunLight.position.set(-40, 30, -20);
  scene.add(sunLight);
 
  /* Luz direcional 2: reflexo do céu (fill light suave) */
  const fillLight = new THREE.DirectionalLight(0x4db8ff, 0.35);
  fillLight.position.set(30, 20, 10);
  scene.add(fillLight);
 
  /* Luz pontual: reflexo brilhante na água (caustics)
     Fica oscilando levemente para dar vida */
  const caustic = new THREE.PointLight(0xaad8ff, 2.5, 60);
  caustic.position.set(5, 8, 5);
  scene.add(caustic);
 
  /* ────────────────────────────────────────────────
     GEOMETRIA DO OCEANO
     PlaneGeometry(largura, profundidade, segX, segZ)
     150 segmentos em cada eixo = 22.500 vértices
     Resolução suficiente para ondas suaves
  ──────────────────────────────────────────────── */
  const SEG  = 140;
  const SIZE = 160;
  const geo  = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  /* Rotaciona o plano para ficar horizontal (XZ) */
  geo.rotateX(-Math.PI / 2);
 
  /* Guardamos as posições ORIGINAIS do plano (y = 0 em todos)
     para aplicar o deslocamento de onda sem acúmulo de erro */
  const basePos = new Float32Array(geo.attributes.position.array);
 
  /* ────────────────────────────────────────────────
     MATERIAL DO OCEANO — MeshPhongMaterial
 
     Phong é ideal para água porque tem especularidade
     (o brilho "espelhado" na crista das ondas).
 
     color:     azul-turquesa base da água
     specular:  cor do reflexo especular (branco-azulado)
     shininess: 200 = muito brilhante (água limpa tropical)
     wireframe: false — superfície sólida
     side: FrontSide — só renderiza o lado de cima
 
     Nota: MeshStandardMaterial seria mais realista mas
     requer PBR/envmap; Phong roda melhor sem setup extra.
  ──────────────────────────────────────────────── */
  const mat = new THREE.MeshPhongMaterial({
    color:     new THREE.Color(0x006994), // azul oceano
    specular:  new THREE.Color(0xaadeff), // reflexo azul claro
    shininess: 180,
    transparent: true,
    opacity: 0.92,
    flatShading: false,
  });
 
  const ocean = new THREE.Mesh(geo, mat);
  scene.add(ocean);
 
  /* ────────────────────────────────────────────────
     ESPUMA NAS CRISTAS (opcional — layer de partículas)
     Pontos brancos que aparecem nas cristas das ondas
  ──────────────────────────────────────────────── */
  const foamCount = 400;
  const foamGeo   = new THREE.BufferGeometry();
  const foamPos   = new Float32Array(foamCount * 3);
  for (let i = 0; i < foamCount; i++) {
    foamPos[i * 3]     = (Math.random() - 0.5) * SIZE;
    foamPos[i * 3 + 1] = 0;
    foamPos[i * 3 + 2] = (Math.random() - 0.5) * SIZE;
  }
  foamGeo.setAttribute('position', new THREE.BufferAttribute(foamPos, 3));
  const foamMat = new THREE.PointsMaterial({
    color: 0xffffff, size: 0.3,
    transparent: true, opacity: 0.5,
    sizeAttenuation: true,
  });
  const foam = new THREE.Points(foamGeo, foamMat);
  scene.add(foam);
 
  /* ────────────────────────────────────────────────
     GERSTNER WAVES — 4 ondas sobrepostas
 
     Cada onda é definida por:
       dir: direção de propagação [x, z] normalizado
       A:   amplitude em metros (altura das cristas)
       w:   frequência angular = 2π / comprimento_de_onda
       q:   steepness (0 = seno simples, 0.5 = crista pontiaguda)
       phi: phase speed (velocidade de propagação)
 
     Sobreposição de múltiplas ondas com direções ligeiramente
     diferentes cria o padrão cruzado característico do oceano.
  ──────────────────────────────────────────────── */
  const waves = [
    /* Onda principal — vem do horizonte em direção à câmera */
    { dir: [0.0, 1.0],  A: 1.8, w: 0.18, q: 0.4, phi: 1.2 },
    /* Onda secundária — diagonal suave */
    { dir: [0.3, 0.95], A: 1.0, w: 0.25, q: 0.3, phi: 1.8 },
    /* Onda de alta frequência — pequenas ondulações na superfície */
    { dir: [-0.2, 1.0], A: 0.4, w: 0.45, q: 0.15, phi: 2.4 },
    /* Onda longa — swell de fundo (período longo) */
    { dir: [0.1, 0.99], A: 2.2, w: 0.09, q: 0.5, phi: 0.7 },
  ];
 
  /* Função que aplica Gerstner a um único vértice:
     Entrada: posição original (ox, oz) e tempo t
     Saída: deslocamento (dx, dy, dz) acumulado */
  function gerstner(ox, oz, t) {
    let dx = 0, dy = 0, dz = 0;
    for (const wave of waves) {
      const [dx_dir, dz_dir] = wave.dir;
      const dotD   = dx_dir * ox + dz_dir * oz; // projeção da posição na direção
      const phase  = wave.w * dotD + wave.phi * t;
      const cosP   = Math.cos(phase);
      const sinP   = Math.sin(phase);
      const qAw    = wave.q * wave.A * wave.w; // fator de steepness combinado
 
      /* Deslocamento horizontal (X e Z) — cria a forma circular de Gerstner */
      dx += qAw * dx_dir * cosP;
      dz += qAw * dz_dir * cosP;
      /* Deslocamento vertical (Y) — altura da onda */
      dy += wave.A * sinP;
    }
    return { dx, dy, dz };
  }
 
  /* ────────────────────────────────────────────────
     RESIZE — mantém o canvas preenchendo a seção
  ──────────────────────────────────────────────── */
  function resize() {
    const w = section.clientWidth;
    const h = section.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(section);
 
  /* ────────────────────────────────────────────────
     LOOP DE ANIMAÇÃO
 
     A cada frame:
     1. Calculamos t (tempo em segundos)
     2. Aplicamos Gerstner a cada vértice
     3. Recalculamos as normais (para a luz funcionar)
     4. Balançamos a câmera levemente (câmera de barco)
     5. Oscilamos a luz caustic para shimmer na água
     6. Renderizamos
  ──────────────────────────────────────────────── */
  let isVisible = true;
  let animId;
  const clock = new THREE.Clock();
 
  function animate() {
    animId = requestAnimationFrame(animate);
    if (!isVisible) return;
 
    const t   = clock.getElapsedTime();
    const pos = geo.attributes.position;
    const arr = pos.array;
    const n   = pos.count;
 
    /* Deslocamento de cada vértice */
    for (let i = 0; i < n; i++) {
      const ox = basePos[i * 3];      // x original (fixo)
      const oz = basePos[i * 3 + 2];  // z original (fixo)
 
      const { dx, dy, dz } = gerstner(ox, oz, t);
 
      arr[i * 3]     = ox + dx;  // x deslocado
      arr[i * 3 + 1] = dy;       // y (altura da onda)
      arr[i * 3 + 2] = oz + dz;  // z deslocado
    }
 
    pos.needsUpdate = true;
    /* Recalcula normais para que a iluminação siga as ondas */
    geo.computeVertexNormals();
 
    /* Câmera: balanço suave (movimento de barco no oceano) */
    camera.position.y = 14 + Math.sin(t * 0.3) * 0.8;
    camera.position.x = Math.sin(t * 0.15) * 2;
    camera.lookAt(0, 0, -30);
 
    /* Caustic shimmer — luz que dança na superfície */
    caustic.position.x = Math.sin(t * 0.7) * 8;
    caustic.position.z = Math.cos(t * 0.5) * 8;
    caustic.intensity  = 2.2 + Math.sin(t * 1.2) * 0.6;
 
    /* Espuma sobe e desce com as ondas (simplificado) */
    const fp = foam.geometry.attributes.position;
    for (let i = 0; i < foamCount; i++) {
      const fx = fp.array[i * 3];
      const fz = fp.array[i * 3 + 2];
      fp.array[i * 3 + 1] = gerstner(fx, fz, t).dy + 0.15;
    }
    fp.needsUpdate = true;
 
    renderer.render(scene, camera);
  }
 
  animate();
 
  /* Pausa quando fora da viewport (economiza GPU) */
  new IntersectionObserver(entries => {
    isVisible = entries[0].isIntersecting;
  }, { threshold: 0 }).observe(section);
})();