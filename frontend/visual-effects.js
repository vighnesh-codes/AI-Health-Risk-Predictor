// visual-effects.js - Maximum Visual Upgrade
// All UI math, strictly keeping app.js logic completely untouched

document.addEventListener('DOMContentLoaded', () => {
    initSplashScreen();
    initDualCursor();
    initHeroSplitText();
    initScrollProgress();
    initMagneticNav();
    init3DCardsWithSpecular();
    initStatCounters();
    initButtonRipple();
    initKonamiCode();
});

/* ==================================
   1.5s Splash Screen
   ================================== */
function initSplashScreen() {
    const splash = document.getElementById('splashScreen');
    const splashText = document.getElementById('splashText');
    if (!splash || !splashText) return;

    const textToType = "MINI CLINIC AI";
    let i = 0;

    // Type text
    const typeInterval = setInterval(() => {
        if (i < textToType.length) {
            splashText.textContent += textToType.charAt(i);
            i++;
        } else {
            clearInterval(typeInterval);
        }
    }, 50);

    // Fade out after 1.5s
    setTimeout(() => {
        splash.classList.add('splash-hidden');
        setTimeout(() => {
            splash.style.display = 'none';
            // Trigger Hero animation
            document.getElementById('heroHeadline2')?.classList.add('animate-letters');
        }, 500); // Wait for fade out
    }, 1500);
}

/* ==================================
   Hero Split Text
   ================================== */
function initHeroSplitText() {
    const headline = document.getElementById('heroHeadline2');
    if (!headline) return;

    const text1 = "Your Health.";
    let finalHtml = '';
    
    // Split into characters with spring stagger
    for (let i = 0; i < text1.length; i++) {
        let char = text1[i] === ' ' ? '&nbsp;' : text1[i];
        finalHtml += `<span class="char" style="animation-delay: ${0.5 + (i * 0.04)}s">${char}</span>`;
    }
    
    headline.innerHTML = finalHtml;
}

/* ==================================
   Dual-Layer Custom Cursor (Lerp + Squish)
   ================================== */
function initDualCursor() {
    const dot = document.getElementById('cursorDot');
    const ring = document.getElementById('cursorRing');
    if (!dot || !ring) return;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let isClicking = false;

    // 0.12 Lerp factor for spring lag
    const lerp = (start, end, amt) => (1 - amt) * start + amt * end;

    window.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        // Instantly move dot
        dot.style.transform = `translate(calc(${mouseX}px - 50%), calc(${mouseY}px - 50%))`;
    });

    window.addEventListener('mousedown', () => { isClicking = true; ring.classList.add('active'); });
    window.addEventListener('mouseup', () => { isClicking = false; ring.classList.remove('active'); });

    // Interactive Hover States
    const interactables = document.querySelectorAll('a, button, input, .feature-card, .result-card');
    interactables.forEach(el => {
        el.addEventListener('mouseenter', () => ring.classList.add('hover'));
        el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
    });

    const loop = () => {
        ringX = lerp(ringX, mouseX, 0.12);
        ringY = lerp(ringY, mouseY, 0.12);
        
        let scaleStr = isClicking ? ' scaleX(1.5) scaleY(0.6)' : '';
        ring.style.transform = `translate(calc(${ringX}px - 50%), calc(${ringY}px - 50%))${scaleStr}`;
        
        requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    // Hide default custom cursor from earlier phase
    const oldCursor = document.getElementById('customCursor');
    if (oldCursor) oldCursor.style.display = 'none';
}

/* ==================================
   Scroll Progress & Nav
   ================================== */
function initScrollProgress() {
    const progressBar = document.getElementById('progressBar');
    
    window.addEventListener('scroll', () => {
        const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
        const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scrolled = (winScroll / height) * 100;
        if (progressBar) progressBar.style.width = scrolled + "%";
    });
}

/* ==================================
   Magnetic Nav Links
   ================================== */
function initMagneticNav() {
    const links = document.querySelectorAll('.nav-links a');
    
    links.forEach(link => {
        link.addEventListener('mousemove', (e) => {
            const rect = link.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            
            // Move item slightly towards cursor
            link.style.transform = `translate(${x * 0.3}px, ${y * 0.4}px)`;
            link.style.transition = 'none'; // Disable transition while moving
        });
        
        link.addEventListener('mouseleave', () => {
            link.style.transform = `translate(0px, 0px)`;
            link.style.transition = 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
        });
    });
}

/* ==================================
   3D Cards & Specular Highlights
   ================================== */
function init3DCardsWithSpecular() {
    const cards = document.querySelectorAll('.feature-card, .result-card, .glass-panel');
    
    cards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left; // x position within the element.
            const y = e.clientY - rect.top;  // y position within the element.
            
            // For CSS radial gradient specular highlight
            card.style.setProperty('--mouse-x', `${x}px`);
            card.style.setProperty('--mouse-y', `${y}px`);

            // For CSS 3D Rotation (up to 12 degrees max)
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = ((y - centerY) / centerY) * -12;
            const rotateY = ((x - centerX) / centerX) * 12;

            card.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = `perspective(800px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
            card.style.setProperty('--mouse-x', `50%`);
            card.style.setProperty('--mouse-y', `50%`);
        });
    });
}

/* ==================================
   Number Counting (Intersection Observer)
   ================================== */
function easeOutExpo(x) {
    return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function initStatCounters() {
    const stats = document.querySelectorAll('.count-up');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const target = entry.target;
                const finalValue = parseInt(target.getAttribute('data-val') || '0', 10);
                const duration = 2000; // 2 seconds
                let startTimestamp = null;
                
                const step = (timestamp) => {
                    if (!startTimestamp) startTimestamp = timestamp;
                    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
                    const currentVal = Math.floor(easeOutExpo(progress) * finalValue);
                    
                    target.textContent = currentVal;
                    
                    if (progress < 1) {
                        window.requestAnimationFrame(step);
                    } else {
                        target.textContent = finalValue;
                    }
                };
                
                window.requestAnimationFrame(step);
                observer.unobserve(target); // Only animate once
            }
        });
    }, { threshold: 0.1 });
    
    stats.forEach(stat => observer.observe(stat));
}

/* ==================================
   Scan Button Ripple Effect
   ================================== */
function initButtonRipple() {
    const btn = document.querySelector('.apple-scan-btn');
    if (!btn) return;

    btn.addEventListener('click', function(e) {
        if (btn.classList.contains('scanning') || btn.classList.contains('complete')) return;

        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const ripple = document.createElement('span');
        ripple.classList.add('ripple');
        // Size it large enough to cover the button
        const size = Math.max(rect.width, rect.height);
        ripple.style.width = ripple.style.height = `${size}px`;
        ripple.style.left = `${x - size / 2}px`;
        ripple.style.top = `${y - size / 2}px`;

        btn.appendChild(ripple);

        setTimeout(() => {
            ripple.remove();
        }, 600);
    });
}

/* ==================================
   Konami Code Easter Egg
   ================================== */
function initKonamiCode() {
    const code = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
    let index = 0;

    document.addEventListener('keydown', (e) => {
        if (e.key === code[index]) {
            index++;
            if (index === code.length) {
                document.body.classList.add('rainbow-mode');
                // Optional: Play a sound or show a banner
                setTimeout(() => document.body.classList.remove('rainbow-mode'), 3000);
                index = 0;
            }
        } else {
            index = 0; // Reset
        }
    });
}
