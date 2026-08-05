let heroScene = null;
let heroRenderer = null;
let heroAnimationFrame = null;
let heroMediaFrame = null;
let heroVisualsPaused = false;
let heroPointer = { x: 0, y: 0 };
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function drawHeroMedia(canvas) {
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, 'rgba(117, 167, 60, 0.22)');
    gradient.addColorStop(0.5, 'rgba(0, 217, 255, 0.12)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0.04)');

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(139, 214, 255, 0.16)';
    ctx.lineWidth = 1;
    const spacing = Math.max(80, width / 8);
    for (let x = 0; x <= width + spacing; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x - width * 0.16, height);
        ctx.stroke();
    }

    for (let y = 0; y <= height + spacing; y += spacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y - height * 0.16);
        ctx.stroke();
    }

    const nodes = [
        { x: width * 0.18, y: height * 0.22 },
        { x: width * 0.36, y: height * 0.38 },
        { x: width * 0.62, y: height * 0.28 },
        { x: width * 0.78, y: height * 0.5 },
        { x: width * 0.3, y: height * 0.7 }
    ];

    nodes.forEach((node, index) => {
        const pulse = 8 + Math.sin(Date.now() * 0.0012 + index) * 4;
        ctx.beginPath();
        ctx.arc(node.x, node.y, 2 + pulse * 0.03, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 217, 255, ${0.35 + index * 0.05})`;
        ctx.fill();
    });

    ctx.strokeStyle = 'rgba(117, 167, 60, 0.16)';
    ctx.beginPath();
    ctx.moveTo(nodes[0].x, nodes[0].y);
    nodes.slice(1).forEach(node => ctx.lineTo(node.x, node.y));
    ctx.stroke();
}

function animateHeroMedia() {
    const canvas = document.getElementById('heroMedia');
    if (!canvas || heroVisualsPaused || prefersReducedMotion) {
        drawHeroMedia(canvas);
        return;
    }

    drawHeroMedia(canvas);
    heroMediaFrame = window.requestAnimationFrame(animateHeroMedia);
}

function resizeHeroScene() {
    if (!heroRenderer) return;

    const container = document.getElementById('heroGlobeContainer');
    if (!container) return;

    const width = container.clientWidth || 280;
    const height = container.clientHeight || 280;
    heroRenderer.setSize(width, height);
    heroScene.camera.aspect = width / height;
    heroScene.camera.updateProjectionMatrix();
}

function setupHeroVisuals() {
    const container = document.getElementById('heroGlobeContainer');
    const mediaCanvas = document.getElementById('heroMedia');
    const hero = document.getElementById('hero');

    if (!container || !mediaCanvas || !hero) return;

    if (prefersReducedMotion) {
        container.classList.add('is-fallback');
        drawHeroMedia(mediaCanvas);
        return;
    }

    drawHeroMedia(mediaCanvas);

    if (!window.THREE || heroRenderer) {
        if (!heroVisualsPaused && heroRenderer) {
            animateHeroScene();
        }
        return;
    }

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 0, 4.2);

    const group = new THREE.Group();
    scene.add(group);

    const latticePositions = [];
    const latticeBonds = [];
    const cellSize = 0.7;
    const baseCells = [
        [0, 0, 0],
        [1, 1, 0],
        [1, 0, 1],
        [0, 1, 1],
        [1, 1, 1],
        [2, 0, 0],
        [0, 2, 0],
        [0, 0, 2],
        [2, 2, 1]
    ];

    const basis = [
        [0, 0, 0],
        [0.5, 0.5, 0.5],
        [0.5, 0.5, 0],
        [0, 0.5, 0.5],
        [0.5, 0, 0.5],
        [1, 1, 0],
        [1, 0, 1],
        [0, 1, 1]
    ];

    baseCells.forEach((cell, cellIndex) => {
        basis.forEach((point) => {
            const x = (cell[0] + point[0]) * cellSize;
            const y = (cell[1] + point[1]) * cellSize;
            const z = (cell[2] + point[2]) * cellSize;
            latticePositions.push(new THREE.Vector3(x - 1.4, y - 1.2, z - 1.0));
        });

        if (cellIndex < baseCells.length - 1) {
            const nextCell = baseCells[cellIndex + 1];
            if (Math.abs(cell[0] - nextCell[0]) + Math.abs(cell[1] - nextCell[1]) + Math.abs(cell[2] - nextCell[2]) <= 2) {
                latticeBonds.push([cellIndex, cellIndex + 1]);
            }
        }
    });

    const atomMaterial = new THREE.MeshBasicMaterial({ color: 0x8bd6ff, transparent: true, opacity: 0.95 });
    const bondMaterial = new THREE.LineBasicMaterial({ color: 0x75a73c, transparent: true, opacity: 0.72 });
    const latticeAtoms = [];

    latticePositions.forEach((position, index) => {
        const atom = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), atomMaterial);
        atom.position.copy(position);
        group.add(atom);
        latticeAtoms.push(atom);
    });

    latticePositions.forEach((position, index) => {
        latticePositions.forEach((otherPosition, otherIndex) => {
            if (otherIndex <= index) return;
            const distance = position.distanceTo(otherPosition);
            if (distance > 0.14 && distance < 0.28) {
                const geometry = new THREE.BufferGeometry().setFromPoints([position, otherPosition]);
                const line = new THREE.Line(geometry, bondMaterial);
                group.add(line);
            }
        });
    });

    const orbitRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.42, 0.0042, 8, 80),
        new THREE.MeshBasicMaterial({ color: 0x8bd6ff, transparent: true, opacity: 0.45 })
    );
    orbitRing.rotation.x = Math.PI / 2;
    group.add(orbitRing);

    heroRenderer = renderer;
    heroScene = { scene, camera, group, latticeAtoms };

    container.addEventListener('pointermove', (event) => {
        const rect = container.getBoundingClientRect();
        heroPointer.x = ((event.clientX - rect.left) / rect.width - 0.5) * 0.5;
        heroPointer.y = ((event.clientY - rect.top) / rect.height - 0.5) * 0.5;
    });

    container.addEventListener('pointerleave', () => {
        heroPointer.x = 0;
        heroPointer.y = 0;
    });

    window.addEventListener('resize', resizeHeroScene);

    animateHeroScene();
}

function animateHeroScene() {
    if (!heroRenderer || heroVisualsPaused || !heroScene) return;

    const time = performance.now() * 0.0004;
    heroScene.group.rotation.y += 0.0022;
    heroScene.group.rotation.x = THREE.MathUtils.lerp(heroScene.group.rotation.x, heroPointer.y * 0.22 + 0.14, 0.08);
    heroScene.group.rotation.z = THREE.MathUtils.lerp(heroScene.group.rotation.z, heroPointer.x * 0.16, 0.08);
    heroScene.group.children.forEach((child) => {
        if (child !== heroScene.group && child !== heroScene.latticeAtoms) {
            child.rotation.y += 0.008;
        }
    });

    heroScene.latticeAtoms.forEach((atom, index) => {
        atom.position.y += Math.sin(time + index * 0.2) * 0.0006;
        atom.rotation.y += 0.002;
    });

    heroRenderer.render(heroScene.scene, heroScene.camera);
    heroAnimationFrame = window.requestAnimationFrame(animateHeroScene);
}

function pauseHeroVisuals() {
    heroVisualsPaused = true;
    if (heroAnimationFrame) {
        window.cancelAnimationFrame(heroAnimationFrame);
        heroAnimationFrame = null;
    }
    if (heroMediaFrame) {
        window.cancelAnimationFrame(heroMediaFrame);
        heroMediaFrame = null;
    }
}

function resumeHeroVisuals() {
    heroVisualsPaused = false;
    if (!prefersReducedMotion) {
        animateHeroMedia();
        if (heroRenderer) {
            animateHeroScene();
        }
    }
}

function initializeHeroObserver() {
    const hero = document.getElementById('hero');
    if (!hero) return;

    if (window.initializeAtomHeroVisuals) {
        window.initializeAtomHeroVisuals();
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                setupHeroVisuals();
                resumeHeroVisuals();
            } else {
                pauseHeroVisuals();
            }
        });
    }, { threshold: 0.2, rootMargin: '0px 0px -100px 0px' });

    observer.observe(hero);
}

// ===== PARTICLES EFFECT =====
function initializeParticles() {
    const container = document.getElementById('particlesContainer');
    const particleCount = 50;
    
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.top = Math.random() * 100 + '%';
        particle.style.animationDelay = Math.random() * 20 + 's';
        particle.style.animationDuration = (Math.random() * 20 + 20) + 's';
        container.appendChild(particle);
    }
}

// ===== SMOOTH SCROLL NAVIGATION =====
document.querySelectorAll('nav a').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        const href = this.getAttribute('href') || '';
        if (!href.startsWith('#')) return;

        e.preventDefault();
        const target = document.querySelector(href);
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

// ===== NAVIGATION HIGHLIGHT ON SCROLL =====
window.addEventListener('scroll', () => {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('nav a');
    let currentSection = '';

    sections.forEach(section => {
        const top = section.offsetTop - 180;
        if (window.pageYOffset >= top) {
            currentSection = section.id;
        }
    });

    navLinks.forEach(link => {
        if (link.getAttribute('href') === `#${currentSection}`) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
});

// ===== LAZY LOAD ANIMATIONS =====
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.animation = 'fadeInUp 0.8s ease-out forwards';
        }
    });
}, observerOptions);

document.querySelectorAll('.skill-card, .project-card, .timeline-item').forEach(el => {
    el.style.opacity = '0';
    observer.observe(el);
});

// ===== CONTACT FORM HANDLER =====
function setupContactForm() {
    const contactButtons = document.querySelectorAll('.btn');
    contactButtons.forEach(btn => {
        if (btn.textContent.includes('Get in Touch')) {
            btn.addEventListener('click', function() {
                const email = 'bikashananda40@mail.com';
                const subject = 'Let\'s Connect - Innovation & Tech Collaboration';
                window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}`;
            });
        }
    });
}

// ===== SOCIAL LINKS =====
function setupSocialLinks() {
    const socialData = [
        { icon: '🐙', link: 'https://github.com/bikash-ananda', title: 'GitHub' },
        { icon: '💼', link: 'https://www.linkedin.com/in/bikash-ananda', title: 'LinkedIn' },
        { icon: '👤', link: 'https://www.facebook.com/bikash.bhattarai.33053', title: 'Facebook' },
        { icon: '📸', link: 'https://www.instagram.com/bikash_ananda', title: 'Instagram' },
        { icon: '▶️', link: 'https://youtube.com/@bikashananda292', title: 'YouTube' }
    ];
    
    return socialData;
}

// ===== HEADER ACTIVE STATE =====
window.addEventListener('scroll', () => {
    const header = document.querySelector('header');
    if (window.scrollY > 100) {
        header.style.background = 'rgba(10, 14, 39, 0.95)';
    } else {
        header.style.background = 'rgba(10, 14, 39, 0.8)';
    }
});

// ===== MOUSE GLOW EFFECT (Optional - uncomment to enable) =====
function setupMouseGlow() {
    const container = document.body;
    
    document.addEventListener('mousemove', (e) => {
        const x = e.clientX;
        const y = e.clientY;
        
        const glow = document.createElement('div');
        glow.style.position = 'fixed';
        glow.style.left = x + 'px';
        glow.style.top = y + 'px';
        glow.style.width = '20px';
        glow.style.height = '20px';
        glow.style.background = 'radial-gradient(circle, rgba(0, 217, 255, 0.3) 0%, transparent 70%)';
        glow.style.borderRadius = '50%';
        glow.style.pointerEvents = 'none';
        glow.style.zIndex = '99';
        glow.style.animation = 'fadeOut 0.5s ease-out forwards';
        
        container.appendChild(glow);
        
        setTimeout(() => glow.remove(), 500);
    });
}

// ===== FADE OUT ANIMATION =====
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; transform: scale(1); }
        to { opacity: 0; transform: scale(0.5); }
    }
`;
document.head.appendChild(style);

// ===== INITIALIZE ON PAGE LOAD =====
document.addEventListener('DOMContentLoaded', () => {
    initializeParticles();
    setupContactForm();
    setupMouseGlow();
    initializeHeroObserver();
    
    // Scroll to top on page load
    window.scrollTo(0, 0);
    
    // Add loading animation
    document.body.style.opacity = '0';
    setTimeout(() => {
        document.body.style.animation = 'fadeIn 0.8s ease-out forwards';
    }, 100);
});

// ===== FADE IN ANIMATION =====
if (!document.querySelector('style[data-custom="fadeIn"]')) {
    const fadeInStyle = document.createElement('style');
    fadeInStyle.setAttribute('data-custom', 'fadeIn');
    fadeInStyle.textContent = `
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
    `;
    document.head.appendChild(fadeInStyle);
}

// ===== INTERSECTION OBSERVER FOR ANIMATIONS =====
function observeElements() {
    const elements = document.querySelectorAll('section, .skill-card, .project-card');
    
    elements.forEach(element => {
        observer.observe(element);
    });
}

// Initialize observer
observeElements();

// ===== CONSOLE MESSAGE =====
console.log('%cWelcome to Bikash Bhattarai\'s Portfolio', 'font-size: 20px; color: #00d9ff; font-weight: bold;');
console.log('%cAI & IoT Solutions for Nepal', 'font-size: 16px; color: #1e90ff;');
console.log('%cLet\'s build the future together! 🚀', 'font-size: 14px; color: #00d9ff;');
