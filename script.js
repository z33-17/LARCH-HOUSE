/**
 * LARCH HOUSE PREMIUM 3D FRONTEND
 * Static export — vanilla JS port of the original React implementation.
 * Behavior (Three.js hero scene, scroll progress, scroll-reveal) is preserved 1:1.
 */

/* ---------------------------------------------------------
   Scroll progress bar
--------------------------------------------------------- */
const progressBar = document.getElementById('scroll-progress');

function handleScroll() {
  const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
  const scrolled = scrollHeight > 0 ? window.scrollY / scrollHeight : 0;
  progressBar.style.width = `${scrolled * 100}%`;
}

window.addEventListener('scroll', handleScroll);
handleScroll();

/* ---------------------------------------------------------
   Reveal-on-scroll (replaces framer-motion's whileInView)
--------------------------------------------------------- */
const revealEls = document.querySelectorAll('.reveal');

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target); // once: true
      }
    });
  },
  { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
);

revealEls.forEach((el) => revealObserver.observe(el));

/* ---------------------------------------------------------
   Three.js hero scene
   (Direct port of the original hero WebGL scene: layered
   wireframe mountain ridges + falling pine needles.)
--------------------------------------------------------- */
async function initHeroScene() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;

  let THREE;
  try {
    THREE = await import('three');
  } catch (err) {
    console.error('Three.js failed to load from CDN; hero background will stay static.', err);
    return;
  }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0f1315, 0.04);

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.set(0, 3, 18);

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(5, 10, 7);
  scene.add(directionalLight);

  // Layered mountain ridges
  const createRidge = (width, depth, color, opacity, yOffset) => {
    const geometry = new THREE.PlaneGeometry(width, depth, 40, 24);
    geometry.rotateX(-Math.PI / 2);

    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      const noise = Math.sin(x * 0.15) * Math.cos(z * 0.1) * 3 + Math.sin(x * 0.04) * 2;
      positions.setY(i, noise);
    }
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
      color,
      wireframe: true,
      transparent: true,
      opacity,
      emissive: color,
      emissiveIntensity: 0.2,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = yOffset;
    return mesh;
  };

  scene.add(createRidge(70, 40, 0xc89b4b, 0.15, -2));
  scene.add(createRidge(90, 50, 0xdfe4df, 0.1, -4));
  scene.add(createRidge(120, 60, 0x3c3128, 0.12, -6));

  // Falling pine needles
  const needleCount = window.innerWidth < 768 ? 80 : 200;
  const needles = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.04, 0.35),
    new THREE.MeshBasicMaterial({ color: 0xc89b4b, transparent: true, opacity: 0.6 }),
    needleCount
  );

  const needleData = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < needleCount; i++) {
    const data = {
      x: (Math.random() - 0.5) * 40,
      y: Math.random() * 20 - 2,
      z: (Math.random() - 0.5) * 25 - 2,
      speed: 0.01 + Math.random() * 0.02,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.3 + Math.random() * 0.5,
      rotSpeed: (Math.random() - 0.5) * 0.02,
    };
    needleData.push(data);

    dummy.position.set(data.x, data.y, data.z);
    dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    dummy.updateMatrix();
    needles.setMatrixAt(i, dummy.matrix);
  }
  scene.add(needles);

  let mouseX = 0;
  let mouseY = 0;

  window.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 0.5;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 0.3;
  });

  const clock = new THREE.Clock();
  const animate = () => {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    camera.position.x += (mouseX - camera.position.x) * 0.02;
    camera.position.y += (3 - mouseY - camera.position.y) * 0.02;
    camera.lookAt(0, 1, -18);

    for (let i = 0; i < needleCount; i++) {
      const d = needleData[i];
      d.y -= d.speed;
      if (d.y < -4) d.y = 18 + Math.random() * 2;

      const sway = Math.sin(t * d.swaySpeed + d.sway) * 0.5;
      dummy.position.set(d.x + sway, d.y, d.z);
      dummy.rotation.set(t * d.rotSpeed * 3, t * d.rotSpeed * 4, t * d.rotSpeed);
      dummy.updateMatrix();
      needles.setMatrixAt(i, dummy.matrix);
    }
    needles.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
  };
  animate();

  const handleResize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', handleResize);
}

initHeroScene();
