import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const canvas = document.getElementById('scene');
if (canvas) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => window.innerWidth < 768;

  // Smooth scrolling via Lenis
  const lenis = new Lenis({ smoothWheel: true, lerp: 0.08 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // Renderer
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile() ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  // Scene & Camera
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.05, 50);
  camera.position.set(0.0, 0.35, 1.35);

  // Warm 3-point studio lighting
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key = new THREE.DirectionalLight(0xfff4e6, 2.5);
  key.position.set(3, 5, 4);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdbe7ff, 0.75);
  fill.position.set(-4, 2, 2);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffcf99, 1.2);
  rim.position.set(0, 3, -4);
  scene.add(rim);

  // Loader
  const loader = new GLTFLoader();
  const groups = {
    hero: new THREE.Group(),
    cake: new THREE.Group(),
    ticket: new THREE.Group(),
  };
  Object.values(groups).forEach((g) => {
    g.visible = false;
    scene.add(g);
  });

  // Load models in background so page text renders immediately
  let latteGroup = null;
  let ticketGroup = null;
  let beansMesh = null;
  const beanData = [];
  const BEAN_COUNT = 50;

  function loadModel(url) {
    return loader.loadAsync(url).catch((err) => {
      console.warn('Could not load model:', url, err);
      return null;
    });
  }

  async function initModels() {
    const [latteGltf, croissantGltf, cakeGltf, ticketGltf, beanGltf] = await Promise.all([
      loadModel('./models/latte.glb'),
      loadModel('./models/croissant.glb'),
      loadModel('./models/strawberry_chocolate_cake.glb'),
      loadModel('./models/ticket.glb'),
      loadModel('./models/bean.glb'),
    ]);

    if (latteGltf) {
      latteGroup = latteGltf.scene;
      latteGroup.scale.setScalar(2.6);
      latteGroup.position.set(0.0, -0.06, 0.0);
      groups.hero.add(latteGroup);
    }

    if (croissantGltf) {
      const croissant = croissantGltf.scene;
      croissant.scale.setScalar(2.2);
      croissant.position.set(-0.34, -0.06, 0.08);
      croissant.rotation.y = 0.55;
      groups.hero.add(croissant);
    }

    if (cakeGltf) {
      const cake = cakeGltf.scene;
      cake.scale.setScalar(2.2);
      cake.position.set(0.0, -0.08, 0.0);
      groups.cake.add(cake);
    }

    if (ticketGltf) {
      ticketGroup = ticketGltf.scene;
      ticketGroup.scale.setScalar(0.32);
      ticketGroup.position.set(0.0, 0.0, 0.0);
      groups.ticket.add(ticketGroup);
    }

    if (beanGltf) {
      let mesh = null;
      beanGltf.scene.traverse((child) => {
        if (!mesh && child.isMesh) mesh = child;
      });
      if (mesh) {
        beansMesh = new THREE.InstancedMesh(mesh.geometry, mesh.material, BEAN_COUNT);
        beansMesh.visible = false;
        for (let i = 0; i < BEAN_COUNT; i++) {
          beanData.push({
            x: (Math.random() - 0.5) * 1.9,
            y: 0.75 + Math.random() * 0.9,
            z: (Math.random() - 0.5) * 0.9,
            speed: 0.65 + Math.random() * 0.65,
            spin: Math.random() * Math.PI * 2,
            scale: 1.6 + Math.random() * 1.1,
          });
        }
        scene.add(beansMesh);
      }
    }

    // Show hero on initial load
    groups.hero.visible = true;
    groups.hero.position.set(isMobile() ? 0.0 : 0.42, isMobile() ? -0.18 : -0.04, 0.0);
    groups.cake.position.set(isMobile() ? 0.0 : 0.48, -0.02, 0.0);
    groups.ticket.position.set(isMobile() ? 0.0 : 0.42, 0.0, 0.0);

    if (ticketGroup && !reduceMotion) {
      gsap.from(ticketGroup.rotation, {
        y: Math.PI,
        duration: 1.2,
        ease: 'power3.out',
        scrollTrigger: { trigger: '#specials', start: 'top 75%', once: true },
      });
    }
  }

  initModels();

  // Scroll keyframes
  const keyframes = [
    { id: 'home',     pos: [0.0, 0.35, 1.35],  look: [0.18, 0.02, 0.0], show: 'hero' },
    { id: 'about',    pos: [0.0, 0.15, 1.45],  look: [0.0, 0.0, 0.0],   show: 'beans' },
    { id: 'menu',     pos: [0.1, 0.42, 1.25],  look: [0.22, -0.02, 0.0],show: 'cake' },
    { id: 'specials', pos: [0.0, 0.18, 1.2],   look: [0.2, 0.0, 0.0],   show: 'ticket' },
    { id: 'hours',    pos: [0.0, 0.25, 1.6],   look: [0.0, 0.0, 0.0],   show: 'none' },
    { id: 'contact',  pos: [0.0, 0.25, 1.6],   look: [0.0, 0.0, 0.0],   show: 'none' },
  ];

  const desiredPos = new THREE.Vector3(0.0, 0.35, 1.35);
  const lookTarget = new THREE.Vector3(0.18, 0.02, 0.0);

  function setActive(i) {
    const k = keyframes[i];
    desiredPos.set(...k.pos);
    lookTarget.set(...k.look);
    groups.hero.visible = k.show === 'hero';
    groups.cake.visible = k.show === 'cake';
    groups.ticket.visible = k.show === 'ticket';
    if (beansMesh) beansMesh.visible = k.show === 'beans';
  }

  keyframes.forEach((k, i) => {
    const el = document.getElementById(k.id);
    if (!el) return;
    ScrollTrigger.create({
      trigger: el,
      start: 'top center',
      end: 'bottom center',
      onEnter: () => setActive(i),
      onEnterBack: () => setActive(i),
    });
  });

  // Scroll-driven coffee bean fall in #about
  let aboutProgress = 0.5;
  ScrollTrigger.create({
    trigger: '#about',
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (self) => {
      aboutProgress = self.progress;
    },
  });

  const dummy = new THREE.Object3D();
  function updateBeans() {
    if (!beansMesh || !beansMesh.visible) return;
    const prog = reduceMotion ? 0.65 : aboutProgress;
    for (let i = 0; i < BEAN_COUNT; i++) {
      const b = beanData[i];
      const y = b.y - prog * 1.85 * b.speed;
      dummy.position.set(b.x, Math.max(y, -0.45), b.z);
      dummy.rotation.set(b.spin + prog * 3.5, b.spin * 0.6 + prog * 2.2, b.spin);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      beansMesh.setMatrixAt(i, dummy.matrix);
    }
    beansMesh.instanceMatrix.needsUpdate = true;
  }

  // Pointer parallax
  const pointer = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }, { passive: true });

  // Interactive Spin Cup toast + keyboard-accessible button
  function showToast(msg) {
    let toast = document.getElementById('scene-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'scene-toast';
      toast.className = 'scene-toast';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('visible');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('visible'), 3200);
  }

  window.spinHeroCup = function spinHeroCup() {
    if (latteGroup) {
      gsap.to(groups.hero.rotation, { y: groups.hero.rotation.y + Math.PI * 2, duration: 1.2, ease: 'power2.inOut' });
    }
    showToast('☕ Freshly brewed — try our Iced Spanish Latte!');
  };

  // Subtle 3D tilt on hover for DOM menu cards
  document.querySelectorAll('.menu-card').forEach((card) => {
    if (reduceMotion) return;
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(700px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });

  // Resize handler
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile() ? 1.5 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    groups.hero.position.set(isMobile() ? 0.0 : 0.42, isMobile() ? -0.18 : -0.04, 0.0);
    groups.cake.position.set(isMobile() ? 0.0 : 0.48, -0.02, 0.0);
    groups.ticket.position.set(isMobile() ? 0.0 : 0.42, 0.0, 0.0);
  });

  // Render loop
  const clock = new THREE.Clock();
  function animate() {
    const delta = Math.min(clock.getDelta(), 0.05);
    const px = reduceMotion ? 0 : pointer.x * 0.14;
    const py = reduceMotion ? 0 : pointer.y * 0.07;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.x + px, 4, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.y + py, 4, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.z, 4, delta);
    camera.lookAt(lookTarget);

    if (!reduceMotion) {
      if (groups.hero.visible) groups.hero.rotation.y += delta * 0.22;
      if (groups.cake.visible) groups.cake.rotation.y += delta * 0.35;
    }

    updateBeans();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  animate();
}
