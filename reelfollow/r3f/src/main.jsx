import React, { useEffect, useMemo, useRef } from "react";
import { createRoot } from "react-dom/client";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/* Deterministic frame page for the S4 golden shop-sign insert.
   Frame index comes from ?f=N (0..134); time = f/60; the sign group turns
   around Y at a calm 20 deg/s from -25 deg to +20 deg over 2.25 s.
   frameloop="never": a <RenderOnce> draws exactly one frame from the
   index-derived angle, then flags readiness for the screenshot driver. */

const FRAME = (() => {
  const raw = new URLSearchParams(location.search).get("f");
  const n = parseInt(raw || "0", 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), 134) : 0;
})();
const ANGLE = THREE.MathUtils.degToRad(-25 + 20 * (FRAME / 60));

function stripeTexture() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const g = c.getContext("2d");
  const cols = ["#b85a1a", "#f6ead2"];
  const w = 512 / 8;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = cols[i % 2];
    g.fillRect(i * w, 0, w, 128);
  }
  g.fillStyle = "rgba(56,34,18,0.16)";
  g.fillRect(0, 104, 512, 24); // shaded hem
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function signFaceTexture() {
  // Brass plaque face: warm gradient + cream storefront glyph (awning/door/windows)
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 268;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 268);
  grad.addColorStop(0, "#dcb264");
  grad.addColorStop(0.5, "#c9973f");
  grad.addColorStop(1, "#a97a2c");
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 268);
  g.strokeStyle = "rgba(84,54,16,0.85)";
  g.lineWidth = 10;
  g.strokeRect(14, 14, 996, 240);
  // glyph, centered (512, 134): awning
  g.fillStyle = "#f6ead2";
  g.beginPath();
  g.moveTo(382, 118); g.lineTo(642, 118); g.lineTo(612, 74); g.lineTo(412, 74);
  g.closePath(); g.fill();
  g.fillStyle = "#8a5a1e";
  for (let i = 0; i < 5; i++) g.fillRect(424 + i * 40, 80, 18, 34);
  // door + windows
  g.fillStyle = "#f6ead2";
  g.fillRect(482, 128, 60, 66);
  g.fillRect(404, 136, 56, 44);
  g.fillRect(560, 136, 56, 44);
  g.fillRect(382, 194, 260, 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function Shop() {
  const stripes = useMemo(stripeTexture, []);
  const signFace = useMemo(signFaceTexture, []);
  const brass = { color: "#c9973f", metalness: 0.85, roughness: 0.38 };
  const brassDark = { color: "#a97a2c", metalness: 0.85, roughness: 0.45 };
  return (
    <group rotation={[0, ANGLE, 0]}>
      {/* shop body — dark wood */}
      <mesh position={[0, -0.35, 0]}>
        <boxGeometry args={[2.3, 1.5, 1.25]} />
        <meshStandardMaterial color="#3d2415" roughness={0.85} metalness={0.05} />
      </mesh>
      {/* brass counter trim */}
      <mesh position={[0, 0.44, 0]}>
        <boxGeometry args={[2.42, 0.12, 1.36]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      {/* door — warm glowing glass */}
      <mesh position={[-0.52, -0.56, 0.635]}>
        <boxGeometry args={[0.62, 1.04, 0.05]} />
        <meshStandardMaterial color="#5a3a1a" emissive="#ffb85c" emissiveIntensity={0.55} roughness={0.4} />
      </mesh>
      {/* window — brass frame + warm glass */}
      <mesh position={[0.5, -0.34, 0.63]}>
        <boxGeometry args={[1.02, 0.68, 0.05]} />
        <meshStandardMaterial {...brassDark} />
      </mesh>
      <mesh position={[0.5, -0.34, 0.665]}>
        <boxGeometry args={[0.9, 0.56, 0.05]} />
        <meshStandardMaterial color="#5a3a1a" emissive="#ffb85c" emissiveIntensity={0.6} roughness={0.4} />
      </mesh>
      {/* striped awning, slanted over the front */}
      <mesh position={[0, 0.66, 0.86]} rotation={[-0.42, 0, 0]}>
        <boxGeometry args={[2.5, 0.09, 0.95]} />
        <meshStandardMaterial map={stripes} roughness={0.8} metalness={0.0} />
      </mesh>
      {/* sign posts */}
      {[-1.05, 1.05].map((x) => (
        <mesh key={x} position={[x, 0.72, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.42, 12]} />
          <meshStandardMaterial color="#3d2415" roughness={0.85} />
        </mesh>
      ))}
      {/* brass sign board with glyph face */}
      <mesh position={[0, 1.3, 0]}>
        <boxGeometry args={[2.75, 0.72, 0.16]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      <mesh position={[0, 1.3, 0.085]}>
        <planeGeometry args={[2.68, 0.66]} />
        <meshStandardMaterial map={signFace} metalness={0.25} roughness={0.5} />
      </mesh>
      {/* finial */}
      <mesh position={[0, 1.78, 0]}>
        <sphereGeometry args={[0.09, 20, 16]} />
        <meshStandardMaterial {...brass} />
      </mesh>
    </group>
  );
}

function Env() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.55;
    return () => { scene.environment = null; env.dispose(); pmrem.dispose(); };
  }, [gl, scene]);
  return null;
}

function RenderOnce() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    gl.render(scene, camera);
    window.__FRAME_READY = true;
    document.title = "READY";
  }, [gl, scene, camera]);
  return null;
}

createRoot(document.getElementById("root")).render(
  <Canvas
    frameloop="never"
    dpr={1}
    gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
    camera={{ position: [0, 1.05, 6.4], fov: 34 }}
    onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
  >
    <ambientLight intensity={0.55} />
    <directionalLight position={[4, 6, 5]} intensity={1.6} color="#ffe2b0" />
    <directionalLight position={[-5, 3, -4]} intensity={0.35} color="#cfd8ff" />
    <pointLight position={[0, 1, 5]} intensity={0.35} color="#ffd9a0" />
    <Shop />
    <Env />
    <RenderOnce />
  </Canvas>
);
