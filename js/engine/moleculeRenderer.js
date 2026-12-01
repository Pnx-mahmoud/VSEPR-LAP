import * as THREE from "../../assets/vendor/three-bundle.min.js";
import { add3, getDomainVectors, getUniqueAnglePairs, norm3 } from "./geometryMath.js";
import { renderMoleculeSVG } from "../ui/diagrams.js";
import { axe } from "../data/vseprData.js";

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Create a smooth teardrop / sp^n orbital lobe profile using LatheGeometry.
 * Base sits near origin and swells outward along +Y.
 */
function createLonePairLobeGeometry() {
  const pts = [];
  const steps = 22;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 -> 1 along y
    const y = 0.24 + t * 1.18;
    // Narrow neck near central atom, wide rounded dome toward t = 0.72..1
    const r = Math.sin(Math.pow(t, 0.72) * Math.PI) * 0.46;
    pts.push(new THREE.Vector2(Math.max(0.002, r), y));
  }
  return new THREE.LatheGeometry(pts, 28);
}

/**
 * Create a crisp high-DPI pill-backed sprite texture so angle/site labels stay legible.
 */
function createPillSprite(text, textColor, borderColor, scaleWidth = 1.25) {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 88;
  const ctx = canvas.getContext("2d");

  ctx.font = '700 34px "Segoe UI", system-ui, Roboto, sans-serif';
  const measured = ctx.measureText(text).width;
  const pillW = Math.min(300, Math.max(104, measured + 40));
  const pillH = 56;
  const px = (canvas.width - pillW) / 2;
  const py = (canvas.height - pillH) / 2;
  const radius = 26;

  ctx.beginPath();
  ctx.moveTo(px + radius, py);
  ctx.lineTo(px + pillW - radius, py);
  ctx.quadraticCurveTo(px + pillW, py, px + pillW, py + radius);
  ctx.lineTo(px + pillW, py + pillH - radius);
  ctx.quadraticCurveTo(px + pillW, py + pillH, px + pillW - radius, py + pillH);
  ctx.lineTo(px + radius, py + pillH);
  ctx.quadraticCurveTo(px, py + pillH, px, py + pillH - radius);
  ctx.lineTo(px, py + radius);
  ctx.quadraticCurveTo(px, py, px + radius, py);
  ctx.closePath();

  ctx.fillStyle = "rgba(9, 14, 28, 0.86)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = textColor;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({
    map: texture,
    depthTest: false,
    transparent: true
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scaleWidth, scaleWidth * (canvas.height / canvas.width), 1);
  return sprite;
}

function disposeGroup(group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      if (child.material.map) child.material.map.dispose();
      child.material.dispose();
    }
  }
}

export class MoleculeViewport {
  /**
   * @param {HTMLElement} container
   * @param {{ onStateChange?: Function }} options
   */
  constructor(container, options = {}) {
    this.container = container;
    this.onStateChange = options.onStateChange || (() => {});
    this.active = false;
    this.isFallback = false;
    this.dragging = false;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    this.state = {
      geom: null,
      mode: "mo", // 'mo' (Molecular) | 'el' (Electron)
      showLonePairs: false,
      angleModel: "observed", // 'observed' | 'ideal'
      showLabels: true,
      showMultipleBonds: true,
      autoRotate: !prefersReducedMotion
    };

    this.yaw = 0.52;
    this.pitch = 0.34;
    this.zoomZ = 7.9;

    this._initStage();
  }

  _initStage() {
    try {
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);
      this.camera.position.z = this.zoomZ;

      this.group = new THREE.Group();
      this.scene.add(this.group);

      // Balanced 3-point laboratory lighting
      this.scene.add(new THREE.AmbientLight(0xffffff, 0.58));
      this.scene.add(new THREE.HemisphereLight(0xaad4ff, 0x1b2342, 0.42));

      const keyLight = new THREE.DirectionalLight(0xffffff, 0.95);
      keyLight.position.set(4.5, 6.5, 5.5);
      this.scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x6ad8ff, 0.35);
      rimLight.position.set(-5, -3, -4);
      this.scene.add(rimLight);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.container.appendChild(this.renderer.domElement);

      this._bindInteractions(this.renderer.domElement);

      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.container);
      this.resize();

      const animate = () => {
        this.rafId = requestAnimationFrame(animate);
        if (!this.active || document.hidden) return;
        if (this.state.autoRotate && !this.dragging) {
          this.group.rotation.y += 0.0045;
          this.yaw = this.group.rotation.y;
        }
        this.renderer.render(this.scene, this.camera);
      };
      this.rafId = requestAnimationFrame(animate);
    } catch (_err) {
      // Graceful interactive SVG fallback when WebGL is unavailable
      this.isFallback = true;
      this.fallbackHost = document.createElement("div");
      this.fallbackHost.style.width = "100%";
      this.fallbackHost.style.height = "100%";
      this.container.appendChild(this.fallbackHost);
      this._bindInteractions(this.fallbackHost);
    }
  }

  _bindInteractions(target) {
    const pointers = new Map();
    let lastPinchDist = 0;

    target.addEventListener("pointerdown", (e) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (target.setPointerCapture) {
        try {
          target.setPointerCapture(e.pointerId);
        } catch (_ignored) {}
      }
      this.dragging = true;
    });

    const endPointer = (e) => {
      pointers.delete(e.pointerId);
      lastPinchDist = 0;
      if (pointers.size === 0) this.dragging = false;
    };

    target.addEventListener("pointerup", endPointer);
    target.addEventListener("pointercancel", endPointer);

    target.addEventListener("pointermove", (e) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;

      if (pointers.size === 2) {
        const entries = Array.from(pointers.entries());
        const other = entries.find(([id]) => id !== e.pointerId)?.[1];
        if (other) {
          const dist = Math.hypot(e.clientX - other.x, e.clientY - other.y);
          if (lastPinchDist) {
            this.zoomBy(-(dist - lastPinchDist) * 0.03);
          }
          lastPinchDist = dist;
        }
      } else {
        const dx = e.clientX - prev.x;
        const dy = e.clientY - prev.y;
        this.rotateBy(dx * 0.01, dy * 0.01);
      }

      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });

    target.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.zoomBy(e.deltaY * 0.0045);
      },
      { passive: false }
    );

    // Accessible keyboard rotation & zoom on container
    this.container.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        this.rotateBy(-0.14, 0);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        this.rotateBy(0.14, 0);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        this.rotateBy(0, -0.14);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        this.rotateBy(0, 0.14);
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        this.zoomBy(-0.8);
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        this.zoomBy(0.8);
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        this.resetView();
      } else if (e.key === " ") {
        e.preventDefault();
        this.setAutoRotate(!this.state.autoRotate);
        this.onStateChange(this.state);
      }
    });
  }

  rotateBy(dYaw, dPitch) {
    this.yaw += dYaw;
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch + dPitch));
    if (this.group) {
      this.group.rotation.y = this.yaw;
      this.group.rotation.x = this.pitch;
    }
    if (this.isFallback) this._renderFallback();
  }

  zoomBy(deltaZ) {
    this.zoomZ = Math.max(3.2, Math.min(13.0, this.zoomZ + deltaZ));
    if (this.camera) this.camera.position.z = this.zoomZ;
    if (this.isFallback) this._renderFallback();
  }

  resetView() {
    this.yaw = 0.52;
    this.pitch = 0.34;
    this.zoomZ = 7.9;
    if (this.group) {
      this.group.rotation.set(this.pitch, this.yaw, 0);
    }
    if (this.camera) {
      this.camera.position.z = this.zoomZ;
    }
    if (this.isFallback) this._renderFallback();
  }

  setActive(isActive) {
    this.active = isActive;
    if (isActive) {
      setTimeout(() => this.resize(), 25);
    }
  }

  setAutoRotate(enabled) {
    this.state.autoRotate = Boolean(enabled);
  }

  resize() {
    if (this.isFallback || !this.renderer) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (!width || !height) return;
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  update(nextState) {
    Object.assign(this.state, nextState);
    if (!this.state.geom) return;

    if (this.isFallback) {
      this._renderFallback();
      return;
    }

    this._rebuildThreeScene();
  }

  _renderFallback() {
    if (!this.fallbackHost || !this.state.geom) return;
    const showLP = this.state.mode === "el" || this.state.showLonePairs;
    const w = Math.max(320, this.container.clientWidth || 560);
    const h = Math.max(240, this.container.clientHeight || 420);
    this.fallbackHost.innerHTML = renderMoleculeSVG(this.state.geom, {
      width: w,
      height: h,
      showLonePairs: showLP,
      showLabels: this.state.showLabels,
      showAngles: this.state.showLabels,
      angleModel: this.state.mode === "el" ? "ideal" : this.state.angleModel,
      yaw: this.yaw,
      pitch: this.pitch,
      interactiveHint: true
    });
  }

  _rebuildThreeScene() {
    disposeGroup(this.group);

    const geom = this.state.geom;
    const isElectronMode = this.state.mode === "el";
    const effectiveAngleModel = isElectronMode ? "ideal" : this.state.angleModel;
    const showLP = isElectronMode || this.state.showLonePairs;
    const domains = getDomainVectors(geom, effectiveAngleModel);

    // Central atom sphere
    const centralMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 36, 26),
      new THREE.MeshPhongMaterial({ color: 0xff9f43, shininess: 95, specular: 0xffe4bd })
    );
    this.group.add(centralMesh);

    if (this.state.showLabels) {
      const cSprite = createPillSprite(geom.centralSymbol, "#ffcf96", "#ff9f43", 0.56);
      cSprite.position.set(0, -0.62, 0.25);
      this.group.add(cSprite);
    }

    const angleCandidateIndices = [];
    const lobeGeometry = createLonePairLobeGeometry();
    let lobeUsed = false;

    domains.forEach((domain, idx) => {
      const dVec = new THREE.Vector3(...domain.dir);
      const quat = new THREE.Quaternion().setFromUnitVectors(UP, dVec);

      if (domain.role === "bond") {
        // Bonded terminal atom
        const atomMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.28, 28, 20),
          new THREE.MeshPhongMaterial({ color: 0x4dd8ff, shininess: 90, specular: 0xdff9ff })
        );
        atomMesh.position.copy(dVec).multiplyScalar(1.78);
        this.group.add(atomMesh);

        // Bond cylinder(s): show double bond visually if enabled and applicable
        const useDouble = this.state.showMultipleBonds && geom.bondOrder === 2;
        if (useDouble) {
          const perp = new THREE.Vector3().crossVectors(dVec, new THREE.Vector3(0, 1, 0));
          if (perp.lengthSq() < 0.01) perp.crossVectors(dVec, new THREE.Vector3(0, 0, 1));
          perp.normalize().multiplyScalar(0.085);

          for (const sign of [-1, 1]) {
            const cyl = new THREE.Mesh(
              new THREE.CylinderGeometry(0.036, 0.036, 1.78, 14),
              new THREE.MeshPhongMaterial({ color: 0xd5dfff, shininess: 60 })
            );
            cyl.position.copy(dVec).multiplyScalar(0.89).addScaledVector(perp, sign);
            cyl.quaternion.copy(quat);
            this.group.add(cyl);
          }
        } else {
          const bondCyl = new THREE.Mesh(
            new THREE.CylinderGeometry(0.062, 0.062, 1.78, 16),
            new THREE.MeshPhongMaterial({ color: 0xcfd9ff, shininess: 60 })
          );
          bondCyl.position.copy(dVec).multiplyScalar(0.89);
          bondCyl.quaternion.copy(quat);
          this.group.add(bondCyl);
        }

        angleCandidateIndices.push(idx);

        if (this.state.showLabels) {
          const labelPos = dVec.clone().multiplyScalar(2.16);
          if (domain.site) {
            const siteLabel = createPillSprite(domain.site, "#d7e6ff", "#4f7cff", 0.92);
            siteLabel.position.copy(labelPos);
            this.group.add(siteLabel);
          } else {
            const symLabel = createPillSprite(geom.terminalSymbol, "#aeeeff", "#4dd8ff", 0.46);
            symLabel.position.copy(labelPos);
            this.group.add(symLabel);
          }
        }
      } else if (showLP) {
        // Translucent lone-pair teardrop orbital lobe + paired electron dots
        lobeUsed = true;
        const lobeMesh = new THREE.Mesh(
          lobeGeometry,
          new THREE.MeshPhongMaterial({
            color: 0xa678ff,
            transparent: true,
            opacity: 0.54,
            shininess: 85,
            side: THREE.DoubleSide,
            depthWrite: false
          })
        );
        lobeMesh.quaternion.copy(quat);
        this.group.add(lobeMesh);

        // Two bright electron dots inside the lobe dome
        const sideAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(quat).multiplyScalar(0.13);
        const dotBase = dVec.clone().multiplyScalar(1.06);
        for (const sign of [-1, 1]) {
          const eDot = new THREE.Mesh(
            new THREE.SphereGeometry(0.072, 14, 12),
            new THREE.MeshBasicMaterial({ color: 0xf4eaff })
          );
          eDot.position.copy(dotBase).addScaledVector(sideAxis, sign);
          this.group.add(eDot);
        }

        if (isElectronMode) {
          angleCandidateIndices.push(idx);
        }

        if (this.state.showLabels && domain.site) {
          const siteLabel = createPillSprite(`${domain.site} (LP)`, "#e8d6ff", "#a678ff", 1.15);
          siteLabel.position.copy(dVec).multiplyScalar(2.05);
          this.group.add(siteLabel);
        }
      }
    });

    if (!lobeUsed) {
      lobeGeometry.dispose();
    }

    // Angle arcs & numeric degree badges
    if (this.state.showLabels && angleCandidateIndices.length >= 2) {
      const pairs = getUniqueAnglePairs(domains, angleCandidateIndices, 3);
      for (const pair of pairs) {
        const d1 = new THREE.Vector3(...pair.d1);
        const d2 = new THREE.Vector3(...pair.d2);

        if (pair.deg > 179.2) {
          // 180 deg indicator slightly offset from axis
          const perp = d1.clone().cross(new THREE.Vector3(0.3, 0.5, 0.8)).normalize();
          const badge = createPillSprite(pair.labelText, "#ffd54a", "#ffd54a", 0.84);
          badge.position.copy(perp).multiplyScalar(0.68);
          this.group.add(badge);
        } else {
          const arcPoints = [];
          const arcSegments = 16;
          for (let s = 0; s <= arcSegments; s++) {
            const t = s / arcSegments;
            arcPoints.push(d1.clone().lerp(d2, t).normalize().multiplyScalar(0.84));
          }
          const arcLine = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(arcPoints),
            new THREE.LineBasicMaterial({ color: 0xffd54a })
          );
          this.group.add(arcLine);

          const midDir = new THREE.Vector3(...norm3(...add3(pair.d1, pair.d2)));
          const badge = createPillSprite(pair.labelText, "#ffd54a", "#ffd54a", 0.88);
          badge.position.copy(midDir).multiplyScalar(1.16);
          this.group.add(badge);
        }
      }
    }

    this.group.rotation.set(this.pitch, this.yaw, 0);
    this.container.setAttribute(
      "aria-label",
      `Interactive 3D model of ${geom.molecularGeometry} (${axe(geom.bonding, geom.lone)}, ${geom.example}). Use arrow keys or drag to rotate.`
    );
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.resizeObserver) this.resizeObserver.disconnect();
    if (this.group) disposeGroup(this.group);
    if (this.renderer) this.renderer.dispose();
  }
}
