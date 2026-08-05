(function () {
    const container = document.getElementById('heroGlobeContainer');
    const heroSection = document.getElementById('hero');

    if (!container || !heroSection || !window.THREE) {
        return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rootStyles = getComputedStyle(document.documentElement);

    let renderer = null;
    let scene = null;
    let camera = null;
    let atomGroup = null;
    let animationFrameId = null;
    let observer = null;
    let isVisible = true;
    let pointer = { x: 0, y: 0 };

    const shellConfigs = [
        { radius: 1.04, electrons: 2, color: parseInt(rootStyles.getPropertyValue('--secondary').trim().replace('#', ''), 16) || 0x8bd6ff, opacity: 0.8 },
        { radius: 1.66, electrons: 8, color: parseInt(rootStyles.getPropertyValue('--secondary').trim().replace('#', ''), 16) || 0x8bd6ff, opacity: 0.72 },
        { radius: 2.34, electrons: 4, color: parseInt(rootStyles.getPropertyValue('--primary').trim().replace('#', ''), 16) || 0x75a73c, opacity: 0.9 }
    ];

    function initScene() {
        if (renderer) {
            return;
        }

        container.classList.remove('is-fallback');
        const width = container.clientWidth || 320;
        const height = container.clientHeight || 320;

        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(width, height);
        renderer.setClearColor(0x000000, 0);
        container.appendChild(renderer.domElement);

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 100);
        camera.position.set(0, 0, 5.2);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.28);
        scene.add(ambientLight);

        const rimLight = new THREE.PointLight(0x8bd6ff, 2.2, 20);
        rimLight.position.set(2.5, 1.4, 3.3);
        scene.add(rimLight);

        const coreLight = new THREE.PointLight(0xffe7b0, 3.2, 16);
        coreLight.position.set(0, 0, 0.6);
        scene.add(coreLight);

        atomGroup = new THREE.Group();
        atomGroup.rotation.set(0.2, 0.35, 0.1);
        scene.add(atomGroup);

        createNucleus();
        createShells();

        if (prefersReducedMotion) {
            renderFrame(true);
            return;
        }

        container.addEventListener('pointermove', onPointerMove);
        container.addEventListener('pointerleave', onPointerLeave);
        window.addEventListener('resize', onResize);
        setupObserver();
        animate();
    }

    function createNucleus() {
        const nucleusGroup = new THREE.Group();
        atomGroup.add(nucleusGroup);

        const protonMaterial = new THREE.MeshStandardMaterial({
            color: 0xffd08a,
            emissive: 0xffc36b,
            emissiveIntensity: 0.8,
            roughness: 0.35,
            metalness: 0.12
        });
        const neutronMaterial = new THREE.MeshStandardMaterial({
            color: 0x9fdcff,
            emissive: 0x6ad2ff,
            emissiveIntensity: 0.45,
            roughness: 0.4,
            metalness: 0.08
        });

        const clusterSeed = [
            [0.0, 0.0, 0.0],
            [0.08, -0.05, 0.03],
            [-0.07, 0.06, -0.02],
            [0.05, 0.07, -0.04],
            [-0.04, -0.06, 0.05],
            [0.09, 0.03, -0.06],
            [-0.06, 0.02, 0.08],
            [0.03, -0.08, -0.05],
            [-0.08, -0.03, -0.04],
            [0.04, 0.04, 0.08],
            [-0.02, 0.09, 0.02],
            [0.06, -0.04, 0.07]
        ];

        clusterSeed.forEach((point, index) => {
            const isProton = index % 2 === 0;
            const size = isProton ? 0.09 : 0.075;
            const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 1), isProton ? protonMaterial : neutronMaterial);
            mesh.position.set(point[0], point[1], point[2]);
            nucleusGroup.add(mesh);
        });

        const glow = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 24, 24),
            new THREE.MeshBasicMaterial({ color: 0xffe6b4, transparent: true, opacity: 0.12 })
        );
        nucleusGroup.add(glow);
    }

    function createShells() {
        shellConfigs.forEach((config, shellIndex) => {
            const shellGroup = new THREE.Group();
            shellGroup.rotation.set(shellIndex * 0.18, 0.1 + shellIndex * 0.08, 0.12 * (shellIndex + 1));
            atomGroup.add(shellGroup);

            const shellMaterial = new THREE.MeshBasicMaterial({
                color: config.color,
                transparent: true,
                opacity: config.opacity,
                side: THREE.DoubleSide
            });
            const shellRing = new THREE.Mesh(
                new THREE.TorusGeometry(config.radius, 0.006, 10, 120),
                shellMaterial
            );
            shellRing.rotation.x = Math.PI / 2;
            shellRing.scale.set(1, 0.75, 1);
            shellGroup.add(shellRing);

            for (let i = 0; i < config.electrons; i++) {
                const electronPivot = new THREE.Group();
                const electronAngle = (i / config.electrons) * Math.PI * 2;
                const electronOrbit = new THREE.Mesh(
                    new THREE.SphereGeometry(shellIndex === 2 ? 0.06 : 0.04, 16, 16),
                    new THREE.MeshBasicMaterial({
                        color: shellIndex === 2 ? 0xfff2bb : 0x8bd6ff,
                        transparent: true,
                        opacity: 0.95
                    })
                );
                electronOrbit.position.set(Math.cos(electronAngle) * config.radius, 0, Math.sin(electronAngle) * config.radius * 0.42);
                electronPivot.add(electronOrbit);
                shellGroup.add(electronPivot);

                electronOrbit.userData = {
                    revolutionSpeed: (0.018 - shellIndex * 0.0028) + i * 0.00035,
                    selfSpinSpeed: 0.02 + shellIndex * 0.004,
                    phaseOffset: electronAngle
                };
            }
        });
    }

    function onPointerMove(event) {
        const rect = container.getBoundingClientRect();
        pointer.x = ((event.clientX - rect.left) / rect.width - 0.5) * 0.5;
        pointer.y = ((event.clientY - rect.top) / rect.height - 0.5) * 0.5;
    }

    function onPointerLeave() {
        pointer.x = 0;
        pointer.y = 0;
    }

    function onResize() {
        if (!renderer || !camera) {
            return;
        }
        const width = container.clientWidth || 320;
        const height = container.clientHeight || 320;
        renderer.setSize(width, height);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
    }

    function renderFrame(staticOnly) {
        if (!renderer || !scene || !camera || !atomGroup) {
            return;
        }

        const time = performance.now() * 0.00045;

        if (!prefersReducedMotion && !staticOnly) {
            atomGroup.rotation.y += 0.0022;
            atomGroup.rotation.x = THREE.MathUtils.lerp(atomGroup.rotation.x, 0.18 + pointer.y * 0.18, 0.08);
            atomGroup.rotation.z = THREE.MathUtils.lerp(atomGroup.rotation.z, 0.1 + pointer.x * 0.16, 0.08);
            camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointer.x * 0.18, 0.08);
            camera.position.y = THREE.MathUtils.lerp(camera.position.y, pointer.y * 0.16, 0.08);
            camera.lookAt(0, 0, 0);

            scene.children.forEach((child) => {
                if (child.type === 'Group' && child !== atomGroup) {
                    child.rotation.y += 0.001;
                }
            });

            atomGroup.children.forEach((child, childIndex) => {
                if (child.type !== 'Group') {
                    return;
                }

                child.rotation.y += 0.0012 + childIndex * 0.00035;
                child.children.forEach((grandChild) => {
                    if (grandChild.type !== 'Group') {
                        return;
                    }

                    grandChild.rotation.y += 0.008 * (1 + childIndex * 0.16);
                    grandChild.children.forEach((electron) => {
                        if (!electron.userData) {
                            return;
                        }
                        electron.rotation.y += electron.userData.selfSpinSpeed * 0.5;
                    });
                });
            });
        }

        renderer.render(scene, camera);
    }

    function animate() {
        if (!isVisible || prefersReducedMotion) {
            renderFrame(false);
            return;
        }
        renderFrame(false);
        animationFrameId = window.requestAnimationFrame(animate);
    }

    function setupObserver() {
        if (!heroSection) {
            return;
        }

        observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                isVisible = entry.isIntersecting;
                if (!isVisible) {
                    if (animationFrameId) {
                        window.cancelAnimationFrame(animationFrameId);
                        animationFrameId = null;
                    }
                    return;
                }
                if (!animationFrameId) {
                    animate();
                }
            });
        }, { threshold: 0.2, rootMargin: '0px 0px -120px 0px' });

        observer.observe(heroSection);
    }

    function teardown() {
        if (animationFrameId) {
            window.cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
        }
        if (observer) {
            observer.disconnect();
        }
        if (renderer) {
            renderer.dispose();
        }
    }

    window.initializeAtomHeroVisuals = function () {
        initScene();
    };

    window.addEventListener('beforeunload', teardown);

    if (heroSection && heroSection.getBoundingClientRect().top < window.innerHeight * 1.2) {
        initScene();
    } else {
        initScene();
    }
})();
