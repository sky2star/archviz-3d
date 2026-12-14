import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { getSemanticColor, getGridCellStyle } from './palette.js';

/**
 * ArchViz 3D 高可读性科学可视化渲染引擎 (v2)
 * 核心能力：
 * 1. 单元格顶面高清 Canvas 丝印（直接在 3D 块顶面清晰标出物理编号、请求归属、碎片/共享状态）
 * 2. 单元级精确带箭头映射弧线（cellLinks，支持 1-to-1 / 多对一共享汇聚）
 * 3. 可追踪语义数据包流（带路径序号标、支持拥塞排队视觉）
 * 4. 规整低干扰标签布局与平滑机位运镜
 */
export class SceneEngine {
  constructor(canvasHost, labelHost) {
    this.canvasHost = canvasHost;
    this.labelHost = labelHost;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf4f6fa);
    this.scene.fog = new THREE.Fog(0xf4f6fa, 42, 84);

    const width = canvasHost.clientWidth || window.innerWidth;
    const height = canvasHost.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 160);
    this.camera.position.set(0, 15, 17);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.03;
    canvasHost.appendChild(this.renderer.domElement);

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(width, height);
    this.labelRenderer.domElement.style.position = 'absolute';
    this.labelRenderer.domElement.style.top = '0';
    this.labelRenderer.domElement.style.left = '0';
    this.labelRenderer.domElement.style.pointerEvents = 'none';
    labelHost.appendChild(this.labelRenderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.minDistance = 7;
    this.controls.maxDistance = 46;

    this.camAnim = null;
    this.controls.addEventListener('start', () => {
      this.camAnim = null;
    });

    this.setupLightingAndStage();

    this.paperGroup = new THREE.Group();
    this.scene.add(this.paperGroup);

    this.entityMap = new Map();
    this.linkList = [];

    this.cellLinkGroup = new THREE.Group();
    this.calloutGroup = new THREE.Group();
    this.flowGroup = new THREE.Group();
    this.paperGroup.add(this.cellLinkGroup, this.calloutGroup, this.flowGroup);

    this.activeFlows = [];
    this.textureCache = new Map();

    this.currentSpec = null;
    this.currentStageIndex = 0;
    this.isPlaying = true;
    this.labelsVisible = true;

    this.clock = new THREE.Clock();
    this.elapsed = 0;

    this._onResize = this.handleResize.bind(this);
    window.addEventListener('resize', this._onResize);

    this.animate();
  }

  setupLightingAndStage() {
    const hemi = new THREE.HemisphereLight(0xffffff, 0xdbe4f0, 1.25);
    hemi.position.set(0, 28, 0);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.92);
    keyLight.position.set(10, 26, 14);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 68;
    const d = 22;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0004;
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0ecff, 0.38);
    fillLight.position.set(-14, 14, -12);
    this.scene.add(fillLight);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.ShadowMaterial({ opacity: 0.06 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const grid = new THREE.GridHelper(52, 52, 0xd1dae6, 0xe6ecf3);
    grid.position.y = -0.01;
    grid.material.transparent = true;
    grid.material.opacity = 0.55;
    this.scene.add(grid);
  }

  /**
   * 为 memory_grid 单元格生成高清顶面丝印纹理（按实际槽位长宽比绘制，文字绝不拉伸）
   */
  getCellTopTexture(state, text = '', sub = '', aspect = 1.0) {
    const aKey = aspect.toFixed(2);
    const key = `${state}|${text}|${sub}|${aKey}`;
    if (this.textureCache.has(key)) return this.textureCache.get(key);

    const st = getGridCellStyle(state);
    const base = 256;
    const cw = aspect >= 1 ? Math.round(base * aspect) : base;
    const ch = aspect >= 1 ? base : Math.round(base / aspect);
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(512, Math.max(160, cw));
    canvas.height = Math.min(512, Math.max(160, ch));
    const W = canvas.width;
    const H = canvas.height;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = st.topBg;
    ctx.fillRect(0, 0, W, H);

    const bw = Math.max(6, Math.round(Math.min(W, H) * 0.04));
    ctx.strokeStyle = st.topBorder;
    ctx.lineWidth = bw;
    ctx.strokeRect(bw / 2, bw / 2, W - bw, H - bw);

    if (state === 'wasted' || state === 'fragment') {
      ctx.save();
      ctx.strokeStyle = state === 'wasted' ? 'rgba(220,38,38,0.12)' : 'rgba(217,119,6,0.15)';
      ctx.lineWidth = 12;
      for (let i = -H; i < W + H; i += 44) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + H, H);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const maxW = W * 0.86;
    const baseMin = Math.min(W, H);

    if (text && sub) {
      ctx.fillStyle = st.text;
      ctx.font = `700 ${Math.round(baseMin * 0.22)}px Inter, "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.fillText(text, W / 2, H * 0.37, maxW);

      ctx.fillStyle = st.sub;
      ctx.font = `600 ${Math.round(baseMin * 0.165)}px Inter, "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.fillText(sub, W / 2, H * 0.68, maxW);
    } else if (text) {
      ctx.fillStyle = st.text;
      ctx.font = `700 ${Math.round(baseMin * 0.23)}px Inter, "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.fillText(text, W / 2, H * 0.5, maxW);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    tex.colorSpace = THREE.SRGBColorSpace;
    this.textureCache.set(key, tex);
    return tex;
  }

  /**
   * 为 compute / switch / module 生成顶面丝印纹理（严格按真实 w:d 比例，绝不压扁变形）
   */
  getEntityTopTexture(colorName, mainText, subText = '', width = 2, depth = 1) {
    const aspect = width / Math.max(0.2, depth);
    const key = `ENT|${colorName}|${mainText}|${subText}|${aspect.toFixed(2)}`;
    if (this.textureCache.has(key)) return this.textureCache.get(key);

    const col = getSemanticColor(colorName);
    const W = aspect >= 1 ? 512 : Math.max(256, Math.round(512 * aspect));
    const H = aspect >= 1 ? Math.max(220, Math.round(512 / aspect)) : 512;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = col.css;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, W - 20, H - 20);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const maxW = W * 0.86;
    const mainSize = Math.min(46, Math.max(26, Math.round(Math.min(W * 0.14, H * 0.22))));
    const subSize = Math.min(28, Math.max(18, Math.round(mainSize * 0.62)));

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${mainSize}px Inter, "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.fillText(mainText, W / 2, subText ? H * 0.42 : H * 0.5, maxW);

    if (subText) {
      ctx.fillStyle = 'rgba(255,255,255,0.86)';
      ctx.font = `500 ${subSize}px "JetBrains Mono", Inter, "PingFang SC", sans-serif`;
      ctx.fillText(subText, W / 2, H * 0.64, maxW);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    tex.colorSpace = THREE.SRGBColorSpace;
    this.textureCache.set(key, tex);
    return tex;
  }

  clearGroupDOMAndMeshes(grp) {
    while (grp.children.length > 0) {
      const c = grp.children[0];
      c.traverse((node) => {
        if (node.element && node.element.parentNode) {
          node.element.parentNode.removeChild(node.element);
        }
        if (node.geometry) node.geometry.dispose();
        if (node.material) {
          if (Array.isArray(node.material)) node.material.forEach((m) => m.dispose());
          else node.material.dispose();
        }
      });
      grp.remove(c);
    }
  }

  clearPaper() {
    this.entityMap.forEach((entry) => {
      if (entry.labelObj && entry.labelObj.element && entry.labelObj.element.parentNode) {
        entry.labelObj.element.parentNode.removeChild(entry.labelObj.element);
      }
    });
    this.clearGroupDOMAndMeshes(this.cellLinkGroup);
    this.clearGroupDOMAndMeshes(this.calloutGroup);
    this.clearFlows();

    const keep = new Set([this.cellLinkGroup, this.calloutGroup, this.flowGroup]);
    for (let i = this.paperGroup.children.length - 1; i >= 0; i--) {
      const child = this.paperGroup.children[i];
      if (keep.has(child)) continue;
      child.traverse((node) => {
        if (node.geometry) node.geometry.dispose();
        if (node.material) {
          if (Array.isArray(node.material)) node.material.forEach((m) => m.dispose());
          else node.material.dispose();
        }
      });
      this.paperGroup.remove(child);
    }

    this.entityMap.clear();
    this.linkList = [];
  }

  loadPaper(spec) {
    this.clearPaper();
    this.currentSpec = spec;

    for (const ent of spec.entities || []) {
      const entry = this.buildEntity(ent);
      this.entityMap.set(ent.id, entry);
      this.paperGroup.add(entry.group);
    }

    for (const link of spec.links || []) {
      const built = this.buildLink(link);
      if (built) {
        this.linkList.push(built);
        this.paperGroup.add(built.obj);
      }
    }

    this.setStage(0, true);
  }

  buildEntity(spec) {
    const group = new THREE.Group();
    const [x, y, z] = spec.pos;
    const [w, h, d] = spec.size;
    const col = getSemanticColor(spec.color);

    group.position.set(x, y, z);

    const mainMeshes = [];
    const cells = [];

    if (spec.kind === 'chassis') {
      const geo = new THREE.BoxGeometry(w, h, d);
      const isNeutral = spec.color === 'neutral';
      const mat = new THREE.MeshStandardMaterial({
        color: isNeutral ? 0xf8fafc : col.hex,
        roughness: 0.78,
        metalness: 0.05,
        transparent: true,
        opacity: isNeutral ? 0.94 : 0.12
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = h / 2;
      mesh.receiveShadow = true;
      group.add(mesh);
      mainMeshes.push(mesh);

      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: isNeutral ? 0xcbd5e1 : col.hex, transparent: true, opacity: 0.55 })
      );
      edges.position.y = h / 2;
      group.add(edges);
    } else if (spec.kind === 'memory_grid') {
      // 底座托盘
      const trayH = Math.max(0.16, h * 0.28);
      const trayGeo = new THREE.BoxGeometry(w, trayH, d);
      const trayMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.65,
        metalness: 0.06,
        transparent: true,
        opacity: 0.96
      });
      const tray = new THREE.Mesh(trayGeo, trayMat);
      tray.position.y = trayH / 2;
      tray.castShadow = true;
      tray.receiveShadow = true;
      group.add(tray);
      mainMeshes.push(tray);

      const trayEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(trayGeo),
        new THREE.LineBasicMaterial({ color: col.hex, transparent: true, opacity: 0.6 })
      );
      trayEdges.position.y = trayH / 2;
      group.add(trayEdges);

      const rows = spec.grid?.rows || 3;
      const cols = spec.grid?.cols || 4;
      const padX = Math.min(0.24, w * 0.06);
      const padZ = Math.min(0.24, d * 0.06);
      const slotW = (w - padX * 2) / cols;
      const slotD = (d - padZ * 2) / rows;
      const cellAspect = slotW / Math.max(0.1, slotD);
      const blockH = Math.max(0.36, h * 0.78);
      const cellGeo = new THREE.BoxGeometry(slotW * 0.86, blockH, slotD * 0.86);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const sideMat = new THREE.MeshStandardMaterial({
            color: 0xe2e8f0,
            roughness: 0.42,
            metalness: 0.1,
            transparent: true,
            opacity: 0.92
          });
          const topMat = new THREE.MeshStandardMaterial({
            map: this.getCellTopTexture('free', '', '', cellAspect),
            roughness: 0.45,
            metalness: 0.05,
            transparent: true,
            opacity: 0.96
          });
          // BoxGeometry 面顺序: +x, -x, +y(顶面), -y, +z, -z
          const mats = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
          const cell = new THREE.Mesh(cellGeo, mats);
          const baseY = trayH + blockH / 2 + 0.02;
          const localX = -w / 2 + padX + (c + 0.5) * slotW;
          const localZ = -d / 2 + padZ + (r + 0.5) * slotD;
          cell.position.set(localX, baseY, localZ);
          cell.castShadow = true;
          cell.receiveShadow = true;
          group.add(cell);

          cells.push({
            mesh: cell,
            sideMat,
            topMat,
            aspect: cellAspect,
            localX,
            localZ,
            blockH,
            baseY,
            targetY: baseY,
            targetColor: new THREE.Color(0xe2e8f0),
            targetOpacity: 0.92
          });
        }
      }
    } else {
      // compute / switch / module：统一规整的顶面丝印工程块
      const bodyGeo = new THREE.BoxGeometry(w, h, d);
      const sideMat = new THREE.MeshStandardMaterial({
        color: col.hex,
        roughness: col.roughness,
        metalness: col.metalness,
        transparent: true,
        opacity: 0.94
      });
      const topTex = this.getEntityTopTexture(spec.color, spec.topText || spec.label, spec.sublabel || '', w, d);
      const topMat = new THREE.MeshStandardMaterial({
        map: topTex,
        roughness: 0.38,
        metalness: 0.08,
        transparent: true,
        opacity: 0.98
      });

      const body = new THREE.Mesh(bodyGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
      body.position.y = h / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);
      mainMeshes.push(body);

      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(bodyGeo),
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.38 })
      );
      edges.position.y = h / 2;
      group.add(edges);

      // switch 前沿端口微灯
      if (spec.kind === 'switch') {
        const portCount = Math.max(4, Math.min(8, Math.floor(w * 1.6)));
        const portGeo = new THREE.BoxGeometry(0.16, 0.10, 0.06);
        const portMat = new THREE.MeshStandardMaterial({
          color: 0xa7f3d0,
          emissive: 0x10b981,
          emissiveIntensity: 0.55
        });
        for (let i = 0; i < portCount; i++) {
          const px = -w * 0.36 + (i / (portCount - 1)) * (w * 0.72);
          const port = new THREE.Mesh(portGeo, portMat);
          port.position.set(px, h * 0.48, d / 2 + 0.02);
          group.add(port);
        }
      }
    }

    // 底部高亮状态边环
    const ringGeo = new THREE.BoxGeometry(w + 0.22, 0.05, d + 0.22);
    const ringMat = new THREE.MeshBasicMaterial({
      color: col.hex,
      transparent: true,
      opacity: 0.0
    });
    const highlightRing = new THREE.Mesh(ringGeo, ringMat);
    highlightRing.position.y = 0.025;
    group.add(highlightRing);

    // 极简底前缘标牌（仅对 memory_grid 和 chassis 展示外部标牌，compute/switch/module 已直接丝印在顶面，彻底消灭叠字！）
    let labelObj = null;
    if (spec.kind === 'memory_grid' || spec.kind === 'chassis') {
      const el = document.createElement('div');
      el.className = `entity-label kind-${spec.kind}`;

      const titleSpan = document.createElement('span');
      titleSpan.className = 'el-title';
      titleSpan.textContent = spec.label || '';
      el.appendChild(titleSpan);

      if (spec.sublabel) {
        const subSpan = document.createElement('span');
        subSpan.className = 'el-sub';
        subSpan.textContent = spec.sublabel;
        el.appendChild(subSpan);
      }

      labelObj = new CSS2DObject(el);
      labelObj.position.set(0, 0.12, d / 2 + 0.52);
      group.add(labelObj);
    }

    return {
      spec,
      group,
      mainMeshes,
      cells,
      highlightRing,
      labelObj,
      highlightMode: 'normal'
    };
  }

  getEntityAnchor(id, heightRatio = 0.62) {
    const entry = this.entityMap.get(id);
    if (!entry) return new THREE.Vector3();
    const [x, y, z] = entry.spec.pos;
    const [, h] = entry.spec.size;
    return new THREE.Vector3(x, y + h * heightRatio, z);
  }

  getCellTopWorldPos(entityId, cellIdx) {
    const entry = this.entityMap.get(entityId);
    if (!entry || !entry.cells[cellIdx]) return this.getEntityAnchor(entityId, 0.9);
    const cell = entry.cells[cellIdx];
    const [x, y, z] = entry.spec.pos;
    return new THREE.Vector3(
      x + cell.localX,
      y + cell.targetY + cell.blockH / 2 + 0.04,
      z + cell.localZ
    );
  }

  buildCurve(p0, p2, arcHeight = 0) {
    const mid = p0.clone().add(p2).multiplyScalar(0.5);
    const dist = p0.distanceTo(p2);
    mid.y = Math.max(p0.y, p2.y) + (arcHeight > 0 ? arcHeight : Math.min(2.0, dist * 0.14));
    return new THREE.QuadraticBezierCurve3(p0, mid, p2);
  }

  addArrowHead(parent, curve, colorHex, scale = 1.0) {
    const tip = curve.getPoint(0.985);
    const prev = curve.getPoint(0.93);
    const dir = tip.clone().sub(prev).normalize();
    const coneGeo = new THREE.ConeGeometry(0.11 * scale, 0.28 * scale, 12);
    coneGeo.rotateX(Math.PI / 2);
    const coneMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.22,
      roughness: 0.3
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.copy(tip);
    cone.lookAt(tip.clone().add(dir));
    parent.add(cone);
  }

  buildLink(linkSpec) {
    if (!this.entityMap.has(linkSpec.from) || !this.entityMap.has(linkSpec.to)) return null;
    const col = getSemanticColor(linkSpec.color);
    const p0 = this.getEntityAnchor(linkSpec.from, 0.65);
    const p2 = this.getEntityAnchor(linkSpec.to, 0.65);
    const holder = new THREE.Group();

    if (linkSpec.style === 'bus') {
      const curve = new THREE.LineCurve3(p0, p2);
      const mesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 8, 0.065, 8, false),
        new THREE.MeshStandardMaterial({ color: col.hex, roughness: 0.45, transparent: true, opacity: 0.55 })
      );
      holder.add(mesh);
    } else if (linkSpec.style === 'arc') {
      const curve = this.buildCurve(p0, p2, linkSpec.arcHeight ?? 1.5);
      const mesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 28, 0.042, 8, false),
        new THREE.MeshStandardMaterial({ color: col.hex, roughness: 0.35, transparent: true, opacity: 0.78 })
      );
      holder.add(mesh);
      if (linkSpec.arrow !== false) this.addArrowHead(holder, curve, col.hex, 0.95);
    } else {
      const curve = this.buildCurve(p0, p2, 0.12);
      const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(24));
      const mat = linkSpec.style === 'dashed'
        ? new THREE.LineDashedMaterial({ color: col.hex, dashSize: 0.3, gapSize: 0.16, transparent: true, opacity: 0.75 })
        : new THREE.LineBasicMaterial({ color: col.hex, transparent: true, opacity: 0.65 });
      const line = new THREE.Line(geo, mat);
      if (linkSpec.style === 'dashed') line.computeLineDistances();
      holder.add(line);
      if (linkSpec.arrow) this.addArrowHead(holder, curve, col.hex, 0.85);
    }

    return { spec: linkSpec, obj: holder };
  }

  buildCellLinks(cellLinks) {
    this.clearGroupDOMAndMeshes(this.cellLinkGroup);
    for (const cl of cellLinks || []) {
      const fromEnt = this.entityMap.get(cl.fromEntity);
      const toEnt = this.entityMap.get(cl.toEntity);
      if (!fromEnt || !toEnt || !fromEnt.group.visible || !toEnt.group.visible) continue;

      const p0 = this.getCellTopWorldPos(cl.fromEntity, cl.fromCell);
      const p2 = this.getCellTopWorldPos(cl.toEntity, cl.toCell);
      const col = getSemanticColor(cl.color);
      const curve = this.buildCurve(p0, p2, cl.arcHeight ?? 1.8);

      // 起点小锚点圆珠
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 12, 12),
        new THREE.MeshStandardMaterial({ color: col.hex, roughness: 0.3 })
      );
      dot.position.copy(p0);
      this.cellLinkGroup.add(dot);

      // 精细实心弧管
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 30, 0.044, 8, false),
        new THREE.MeshStandardMaterial({
          color: col.hex,
          emissive: col.hex,
          emissiveIntensity: 0.16,
          roughness: 0.32,
          transparent: true,
          opacity: 0.92
        })
      );
      this.cellLinkGroup.add(tube);

      // 终点清晰方向箭头
      this.addArrowHead(this.cellLinkGroup, curve, col.hex, 1.05);

      if (cl.label) {
        const el = document.createElement('div');
        el.className = `flow-badge tone-${cl.color || 'indigo'}`;
        el.textContent = cl.label;
        const lbl = new CSS2DObject(el);
        lbl.position.copy(curve.getPoint(0.5)).add(new THREE.Vector3(0, 0.28, 0));
        lbl.visible = this.labelsVisible;
        this.cellLinkGroup.add(lbl);
      }
    }
  }

  clearFlows() {
    for (const f of this.activeFlows) {
      for (const p of f.packets) {
        this.flowGroup.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
      }
      if (f.guideLine) {
        this.flowGroup.remove(f.guideLine);
        f.guideLine.geometry.dispose();
        f.guideLine.material.dispose();
      }
      if (f.badgeObj) {
        if (f.badgeObj.element && f.badgeObj.element.parentNode) {
          f.badgeObj.element.parentNode.removeChild(f.badgeObj.element);
        }
        this.flowGroup.remove(f.badgeObj);
      }
    }
    this.activeFlows = [];
  }

  setStage(stageIndex, immediateCamera = false) {
    if (!this.currentSpec) return;
    const stage = this.currentSpec.stages[stageIndex];
    if (!stage) return;
    this.currentStageIndex = stageIndex;

    const highlights = stage.highlights || {};
    const gridCells = stage.gridCells || {};
    const gridStatesLegacy = stage.gridStates || {};

    this.entityMap.forEach((entry, id) => {
      const wasHidden = !entry.group.visible;
      const visStages = entry.spec.visibleInStages;
      const visible = !visStages || visStages.includes(stageIndex);
      entry.group.visible = visible;
      if (entry.labelObj) {
        entry.labelObj.visible = visible && this.labelsVisible;
      }

      const mode = highlights[id] || 'normal';
      entry.highlightMode = mode;

      if (entry.labelObj && entry.labelObj.element) {
        entry.labelObj.element.classList.toggle('is-dim', mode === 'dim');
        entry.labelObj.element.classList.toggle('is-alert', mode === 'alert');
        entry.labelObj.element.classList.toggle('is-new', mode === 'new' || mode === 'focus');
      }

      const ringMat = entry.highlightRing.material;
      if (mode === 'alert') {
        ringMat.color.setHex(0xdc2626);
        ringMat.opacity = 0.85;
      } else if (mode === 'new') {
        ringMat.color.setHex(0x4f46e5);
        ringMat.opacity = 0.78;
      } else if (mode === 'focus') {
        ringMat.color.setHex(0x2563eb);
        ringMat.opacity = 0.55;
      } else {
        ringMat.opacity = 0.0;
      }

      entry.mainMeshes.forEach((mesh) => {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (!m) return;
          if (entry.spec.kind === 'chassis') {
            m.opacity = entry.spec.color === 'neutral' ? 0.94 : (mode === 'dim' ? 0.06 : 0.14);
          } else {
            m.opacity = mode === 'dim' ? 0.28 : 0.96;
          }
        });
      });

      // 更新 memory_grid 每个槽位的颜色与顶面丝印文字
      if (entry.cells.length > 0) {
        const richList = gridCells[id];
        const legacyList = gridStatesLegacy[id];

        entry.cells.forEach((cell, idx) => {
          let stName = 'free';
          let text = '';
          let sub = '';

          if (richList && richList[idx]) {
            const item = richList[idx];
            stName = typeof item === 'string' ? item : (item.state || 'free');
            text = typeof item === 'object' ? (item.text || '') : '';
            sub = typeof item === 'object' ? (item.sub || '') : '';
          } else if (legacyList && legacyList[idx]) {
            stName = legacyList[idx];
          }

          const style = getGridCellStyle(stName);
          cell.targetColor.setHex(style.hex);
          cell.targetOpacity = mode === 'dim' ? 0.26 : style.opacity;
          cell.targetY = cell.baseY + style.lift;

          // 顶面高清丝印立即切换，按槽位真实比例绝不拉伸
          cell.topMat.map = this.getCellTopTexture(stName, text, sub, cell.aspect || 1.0);
          cell.topMat.needsUpdate = true;
          cell.topMat.opacity = mode === 'dim' ? 0.30 : 0.99;

          if (immediateCamera || wasHidden) {
            cell.sideMat.color.copy(cell.targetColor);
            cell.sideMat.opacity = cell.targetOpacity;
            cell.mesh.position.y = cell.targetY;
          }
        });
      }
    });

    // 更新实体间连线可见性
    for (const item of this.linkList) {
      const vis = !item.spec.visibleInStages || item.spec.visibleInStages.includes(stageIndex);
      item.obj.visible = vis;
    }

    // 构建本阶段单元级精确箭头连线 (cellLinks)
    this.buildCellLinks(stage.cellLinks || []);

    // 构建本阶段极简空间注释 (callouts)
    const validTones = new Set(['neutral', 'blue', 'indigo', 'emerald', 'amber', 'red']);
    this.clearGroupDOMAndMeshes(this.calloutGroup);
    for (const c of stage.callouts || []) {
      const tone = validTones.has(c.tone) ? c.tone : 'neutral';
      const el = document.createElement('div');
      el.className = `callout-pill tone-${tone}`;

      const dot = document.createElement('span');
      dot.className = 'callout-dot';
      el.appendChild(dot);

      const textSpan = document.createElement('span');
      textSpan.textContent = c.text || '';
      el.appendChild(textSpan);

      const obj = new CSS2DObject(el);
      obj.position.set(c.pos[0], c.pos[1], c.pos[2]);
      obj.visible = this.labelsVisible;
      this.calloutGroup.add(obj);
    }

    // 构建本阶段可追踪数据包流 (flows)
    this.clearFlows();
    for (const fSpec of stage.flows || []) {
      if (!this.entityMap.has(fSpec.from) || !this.entityMap.has(fSpec.to)) continue;
      if (!this.entityMap.get(fSpec.from).group.visible || !this.entityMap.get(fSpec.to).group.visible) continue;

      const p0 = this.getEntityAnchor(fSpec.from, 0.8);
      const p2 = this.getEntityAnchor(fSpec.to, 0.8);
      const curve = this.buildCurve(p0, p2, fSpec.arcHeight ?? 1.4);
      const col = getSemanticColor(fSpec.color);

      const guideGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(32));
      const guideMat = new THREE.LineBasicMaterial({
        color: col.hex,
        transparent: true,
        opacity: fSpec.congested ? 0.50 : 0.32
      });
      const guideLine = new THREE.Line(guideGeo, guideMat);
      this.flowGroup.add(guideLine);

      // 流向序号语义标签，直接显示在轨迹拱顶上方
      let badgeObj = null;
      if (fSpec.label) {
        const el = document.createElement('div');
        el.className = `flow-badge tone-${fSpec.color || 'blue'}`;
        el.textContent = fSpec.label;
        badgeObj = new CSS2DObject(el);
        badgeObj.position.copy(curve.getPoint(0.5)).add(new THREE.Vector3(0, 0.36, 0));
        badgeObj.visible = this.labelsVisible;
        this.flowGroup.add(badgeObj);
      }

      const flowObj = {
        spec: fSpec,
        curve,
        colorHex: col.hex,
        guideLine,
        badgeObj,
        packets: [],
        spawnAcc: 0
      };

      const initialCount = fSpec.congested ? 4 : Math.max(2, Math.min(4, Math.round((fSpec.rate || 0.9) * 2.2)));
      for (let i = 0; i < initialCount; i++) {
        const tInit = fSpec.congested
          ? 0.22 + (i / initialCount) * 0.44
          : i / initialCount;
        this.spawnPacket(flowObj, tInit);
      }

      this.activeFlows.push(flowObj);
    }

    if (stage.camera) {
      this.flyToCamera(stage.camera.pos, stage.camera.target, immediateCamera);
    }
  }

  spawnPacket(flowObj, startT = 0) {
    const s = flowObj.spec.size || 0.24;
    let geo;
    if (flowObj.spec.packetShape === 'sphere') {
      geo = new THREE.SphereGeometry(s * 0.58, 14, 14);
    } else if (flowObj.spec.packetShape === 'pill') {
      geo = new THREE.CapsuleGeometry(s * 0.34, s * 0.8, 6, 10);
      geo.rotateX(Math.PI / 2);
    } else {
      geo = new THREE.BoxGeometry(s * 1.15, s * 0.7, s * 1.15);
    }

    const mat = new THREE.MeshStandardMaterial({
      color: flowObj.colorHex,
      emissive: flowObj.colorHex,
      emissiveIntensity: flowObj.spec.congested ? 0.32 : 0.20,
      roughness: 0.25,
      metalness: 0.14
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.position.copy(flowObj.curve.getPoint(startT));
    this.flowGroup.add(mesh);

    flowObj.packets.push({
      mesh,
      t: startT,
      phase: Math.random() * Math.PI * 2
    });
  }

  flyToCamera(pos, target, immediate = false) {
    const endPos = new THREE.Vector3(...pos);
    const endTarget = new THREE.Vector3(...target);
    if (immediate) {
      this.camera.position.copy(endPos);
      this.controls.target.copy(endTarget);
      this.controls.update();
      this.camAnim = null;
      return;
    }
    this.camAnim = {
      startPos: this.camera.position.clone(),
      endPos,
      startTarget: this.controls.target.clone(),
      endTarget,
      progress: 0,
      duration: 0.75
    };
  }

  resetCameraToCurrentStage() {
    if (!this.currentSpec) return;
    const stage = this.currentSpec.stages[this.currentStageIndex];
    if (stage?.camera) {
      this.flyToCamera(stage.camera.pos, stage.camera.target, false);
    }
  }

  setPlaying(playing) {
    this.isPlaying = playing;
  }

  setLabelsVisible(visible) {
    this.labelsVisible = visible;
    this.entityMap.forEach((entry) => {
      if (entry.labelObj) entry.labelObj.visible = entry.group.visible && visible;
    });
    this.calloutGroup.children.forEach((c) => { c.visible = visible; });
    this.cellLinkGroup.children.forEach((c) => {
      if (c.isCSS2DObject) c.visible = visible;
    });
    this.activeFlows.forEach((f) => {
      if (f.badgeObj) f.badgeObj.visible = visible;
    });
  }

  handleResize() {
    const width = this.canvasHost.clientWidth || window.innerWidth;
    const height = this.canvasHost.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.labelRenderer.setSize(width, height);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (this.isPlaying) {
      this.elapsed += dt;
    }

    if (this.camAnim) {
      this.camAnim.progress += dt / this.camAnim.duration;
      const t = Math.min(1, this.camAnim.progress);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camAnim.startPos, this.camAnim.endPos, ease);
      this.controls.target.lerpVectors(this.camAnim.startTarget, this.camAnim.endTarget, ease);
      if (t >= 1) this.camAnim = null;
    }

    this.controls.update();

    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.8);
    this.entityMap.forEach((entry) => {
      if (!entry.group.visible) return;
      if (entry.highlightMode === 'alert') {
        entry.highlightRing.material.opacity = 0.35 + pulse * 0.52;
      } else if (entry.highlightMode === 'new') {
        entry.highlightRing.material.opacity = 0.45 + pulse * 0.32;
      }

      if (entry.cells.length > 0) {
        const lerpK = Math.min(1, dt * 16.0);
        for (const cell of entry.cells) {
          cell.sideMat.color.lerp(cell.targetColor, lerpK);
          cell.sideMat.opacity += (cell.targetOpacity - cell.sideMat.opacity) * lerpK;
          cell.mesh.position.y += (cell.targetY - cell.mesh.position.y) * lerpK;
        }
      }
    });

    if (this.isPlaying) {
      for (const flow of this.activeFlows) {
        const rate = flow.spec.rate || 0.9;
        const baseSpeed = flow.spec.speed || 0.36;
        const congested = Boolean(flow.spec.congested);

        flow.spawnAcc += dt * rate;
        const maxPackets = congested ? 6 : 6;
        if (flow.spawnAcc >= 1 && flow.packets.length < maxPackets) {
          flow.spawnAcc = 0;
          this.spawnPacket(flow, 0);
        }

        for (let i = flow.packets.length - 1; i >= 0; i--) {
          const p = flow.packets[i];
          let speed = baseSpeed;
          if (congested && p.t > 0.25 && p.t < 0.72) {
            speed = baseSpeed * 0.24;
          }
          p.t += dt * speed;

          if (p.t >= 1) {
            this.flowGroup.remove(p.mesh);
            p.mesh.geometry.dispose();
            p.mesh.material.dispose();
            flow.packets.splice(i, 1);
            continue;
          }

          const pos = flow.curve.getPoint(p.t);
          if (congested && p.t > 0.25 && p.t < 0.72) {
            pos.y += Math.sin(this.elapsed * 8 + p.phase) * 0.04;
          }
          p.mesh.position.copy(pos);

          const tangent = flow.curve.getTangent(p.t);
          p.mesh.lookAt(pos.clone().add(tangent));

          const edgeScale = p.t < 0.08 ? p.t / 0.08 : (p.t > 0.92 ? (1 - p.t) / 0.08 : 1);
          p.mesh.scale.setScalar(Math.max(0.01, edgeScale));
        }
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);
  }
}
