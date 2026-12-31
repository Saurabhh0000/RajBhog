import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Interactive Three.js hero canvas featuring 3D frosted glass cards
 * in RAJBHOG's locked palette (Crimson Burgundy, Warm Ivory Cream, Antique Gold)
 * that smoothly follow and tilt toward the user's cursor.
 */
export default function ThreeHeroCanvas({ className = "" }) {
  const hostRef = useRef(null);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return undefined;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let renderer;
    let frameId = 0;
    let disposed = false;

    try {
      const scene = new THREE.Scene();
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || 620;

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(0, 0, 8.5);

      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      container.appendChild(renderer.domElement);

      // Lighting in locked palette: Ivory Cream key, Antique Gold rim, Crimson fill
      const ambient = new THREE.AmbientLight(0xfaf6ee, 1.35);
      scene.add(ambient);

      const goldKey = new THREE.PointLight(0xd4961a, 24, 24);
      goldKey.position.set(4.5, 3.2, 5.2);
      scene.add(goldKey);

      const ivoryFill = new THREE.PointLight(0xfaf6ee, 16, 22);
      ivoryFill.position.set(-4.8, -2.2, 4.8);
      scene.add(ivoryFill);

      const crimsonRim = new THREE.DirectionalLight(0x5e0b22, 1.4);
      crimsonRim.position.set(0, -4, -3);
      scene.add(crimsonRim);

      // Rounded glass card geometry helper
      const makeCardGeo = (w, h, r, depth) => {
        const shape = new THREE.Shape();
        const hw = w / 2;
        const hh = h / 2;
        shape.moveTo(-hw + r, -hh);
        shape.lineTo(hw - r, -hh);
        shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
        shape.lineTo(hw, hh - r);
        shape.quadraticCurveTo(hw, hh, hw - r, hh);
        shape.lineTo(-hw + r, hh);
        shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
        shape.lineTo(-hw, -hh + r);
        shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

        const geo = new THREE.ExtrudeGeometry(shape, {
          depth,
          bevelEnabled: true,
          bevelThickness: 0.035,
          bevelSize: 0.035,
          bevelSegments: 3,
        });
        geo.center();
        return geo;
      };

      const glassMatPrimary = new THREE.MeshPhysicalMaterial({
        color: 0xfaf6ee,
        transmission: 0.68,
        opacity: 0.92,
        transparent: true,
        roughness: 0.14,
        metalness: 0.06,
        ior: 1.45,
        thickness: 0.75,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
      });

      const glassMatCrimson = new THREE.MeshPhysicalMaterial({
        color: 0x5e0b22,
        transmission: 0.45,
        opacity: 0.88,
        transparent: true,
        roughness: 0.18,
        metalness: 0.12,
        ior: 1.42,
        thickness: 0.65,
        clearcoat: 0.9,
      });

      const goldEdgeMat = new THREE.LineBasicMaterial({
        color: 0xd4961a,
        transparent: true,
        opacity: 0.65,
      });

      const cardSpecs = [
        { w: 2.5, h: 3.2, x: 2.4, y: 0.25, z: 0.2, rx: 0.1, ry: -0.28, rz: -0.06, mat: glassMatPrimary, depthWeight: 1.0 },
        { w: 2.1, h: 2.6, x: 3.75, y: -0.95, z: -0.95, rx: -0.08, ry: -0.35, rz: 0.09, mat: glassMatCrimson, depthWeight: 0.7 },
        { w: 1.75, h: 1.25, x: 1.05, y: -1.4, z: 0.75, rx: 0.14, ry: -0.18, rz: -0.08, mat: glassMatPrimary, depthWeight: 1.25 },
        { w: 1.65, h: 1.15, x: -3.2, y: 1.45, z: -0.7, rx: 0.12, ry: 0.24, rz: 0.07, mat: glassMatCrimson, depthWeight: 0.6 },
      ];

      const group = new THREE.Group();
      scene.add(group);

      const cards = cardSpecs.map((spec) => {
        const cardGroup = new THREE.Group();
        const geo = makeCardGeo(spec.w, spec.h, 0.18, 0.09);
        const mesh = new THREE.Mesh(geo, spec.mat);
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(geo, 22),
          goldEdgeMat
        );
        cardGroup.add(mesh);
        cardGroup.add(edges);
        cardGroup.position.set(spec.x, spec.y, spec.z);
        cardGroup.rotation.set(spec.rx, spec.ry, spec.rz);
        cardGroup.userData = {
          baseX: spec.x,
          baseY: spec.y,
          baseRx: spec.rx,
          baseRy: spec.ry,
          weight: spec.depthWeight,
          phase: Math.random() * Math.PI * 2,
        };
        group.add(cardGroup);
        return cardGroup;
      });

      // Subtle floating gold & ivory night stars
      const starCount = 70;
      const starPositions = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        starPositions[i * 3] = (Math.random() - 0.5) * 16;
        starPositions[i * 3 + 1] = (Math.random() - 0.5) * 10;
        starPositions[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1.5;
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
      const starMat = new THREE.PointsMaterial({
        color: 0xd4961a,
        size: 0.065,
        transparent: true,
        opacity: 0.72,
      });
      const stars = new THREE.Points(starGeo, starMat);
      scene.add(stars);

      const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

      const onPointerMove = (e) => {
        const rect = container.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        pointer.tx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.ty = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      };

      const onPointerLeave = () => {
        pointer.tx = 0;
        pointer.ty = 0;
      };

      window.addEventListener("pointermove", onPointerMove, { passive: true });
      container.addEventListener("pointerleave", onPointerLeave);

      const onResize = () => {
        if (!container || disposed) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || 620;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener("resize", onResize);

      const clock = new THREE.Clock();
      const renderLoop = () => {
        if (disposed) return;
        const t = clock.getElapsedTime();

        pointer.x += (pointer.tx - pointer.x) * 0.075;
        pointer.y += (pointer.ty - pointer.y) * 0.075;

        // Cursor-following parallax & 3D tilt on each glass card
        cards.forEach((c) => {
          const { baseX, baseY, baseRx, baseRy, weight, phase } = c.userData;
          const floatY = reducedMotion ? 0 : Math.sin(t * 0.9 + phase) * 0.09;
          c.position.x = baseX + pointer.x * 0.65 * weight;
          c.position.y = baseY + floatY + pointer.y * 0.45 * weight;
          c.rotation.y = baseRy + pointer.x * 0.34 * weight;
          c.rotation.x = baseRx - pointer.y * 0.26 * weight;
        });

        goldKey.position.x = 4.5 + pointer.x * 2.5;
        goldKey.position.y = 3.2 + pointer.y * 2.0;

        stars.rotation.y = pointer.x * 0.06 + (reducedMotion ? 0 : t * 0.015);
        stars.rotation.x = -pointer.y * 0.04;

        renderer.render(scene, camera);
        if (!reducedMotion) {
          frameId = window.requestAnimationFrame(renderLoop);
        }
      };

      renderLoop();

      return () => {
        disposed = true;
        if (frameId) window.cancelAnimationFrame(frameId);
        window.removeEventListener("pointermove", onPointerMove);
        container.removeEventListener("pointerleave", onPointerLeave);
        window.removeEventListener("resize", onResize);
        cards.forEach((c) => {
          c.children.forEach((child) => {
            child.geometry?.dispose?.();
          });
        });
        glassMatPrimary.dispose();
        glassMatCrimson.dispose();
        goldEdgeMat.dispose();
        starGeo.dispose();
        starMat.dispose();
        renderer?.dispose();
        if (renderer?.domElement?.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      return undefined;
    }
  }, []);

  return <div ref={hostRef} className={className} aria-hidden="true" />;
}
