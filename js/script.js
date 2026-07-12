/* ============================================================
   script.js – Personal Portfolio Website
   Author  : Alex Morgan
   Version : 1.0.0
   Features:
     - Loading screen
     - Sticky navbar + active-link highlighting
     - Typing animation
     - Scroll reveal animations
     - Skill progress bars
     - Project filter
     - Contact form AJAX validation
     - Back-to-top button
     - Mobile menu auto-close
   ============================================================ */

"use strict";

/* ── 1. DOM Ready ──────────────────────────────────────────── */
document.addEventListener("DOMContentLoaded", () => {
    initLoadingScreen();
    initNavbar();
    initTypingAnimation();
    initScrollReveal();
    initSkillBars();
    initSkillDeck();
    initSoftSkillsMarquee();
    initThemeToggle();
    initProjectFilter();
    initContactForm();
    initBackToTop();
    initMobileMenuClose();
    initSmoothScroll();
});

/* ============================================================
   2. Loading Screen
   ============================================================ */
function initLoadingScreen() {
    const screen = document.getElementById("loading-screen");
    if (!screen) return;

    // Hide after page fully loaded (max 1.8 s)
    const hide = () => screen.classList.add("hidden");
    if (document.readyState === "complete") {
        setTimeout(hide, 400);
    } else {
        window.addEventListener("load", () => setTimeout(hide, 400));
        setTimeout(hide, 1800); // fallback
    }
}

/* ============================================================
   3. Navbar – Scroll Style + Active Highlight
   ============================================================ */
function initNavbar() {
    const nav = document.getElementById("mainNav");
    const navLinks = document.querySelectorAll(".nav-link[data-section]");
    const sections = [];

    navLinks.forEach(link => {
        const id = link.dataset.section;
        const sec = document.getElementById(id);
        if (sec) sections.push({ id, sec, link });
    });

    const onScroll = () => {
        const scrollY = window.scrollY;

        // Toggle scrolled style
        if (nav) nav.classList.toggle("scrolled", scrollY > 60);

        // Highlight active section
        const offset = 100;
        let current = "";

        sections.forEach(({ id, sec }) => {
            if (sec.offsetTop - offset <= scrollY) current = id;
        });

        sections.forEach(({ id, link }) => {
            link.classList.toggle("active", id === current);
        });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll(); // run once on load
}

/* ============================================================
   4. Typing Animation
   ============================================================ */
function initTypingAnimation() {
    const el = document.getElementById("typed-text");
    if (!el) return;

    const words = [
        "Full Stack Developer",
        "Python Developer",
        "Problem Solver"
    ];
    let wIdx = 0;
    let cIdx = 0;
    let isDeleting = false;
    let delay = 120;

    function type() {
        const word = words[wIdx];
        el.textContent = isDeleting
            ? word.substring(0, cIdx--)
            : word.substring(0, cIdx++);

        if (!isDeleting && cIdx === word.length + 1) {
            // Pause at end of word
            delay = 1800;
            isDeleting = true;
        } else if (isDeleting && cIdx === 0) {
            isDeleting = false;
            wIdx = (wIdx + 1) % words.length;
            delay = 300;
        } else {
            delay = isDeleting ? 60 : 120;
        }

        setTimeout(type, delay);
    }

    type();
}

/* ============================================================
   5. Scroll Reveal
   ============================================================ */
function initScrollReveal() {
    const elements = document.querySelectorAll(".reveal");
    const slideEls = document.querySelectorAll(".skill-slide");
    const softEls = document.querySelectorAll(".reveal-soft");
    if (!elements.length && !slideEls.length && !softEls.length) return;

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry, i) => {
                if (entry.isIntersecting) {
                    // Stagger by small delay based on sibling order within parent
                    const siblings = Array.from(entry.target.parentElement?.children || []);
                    const idx = siblings.indexOf(entry.target);
                    const delay = Math.min(idx * 80, 400);

                    setTimeout(() => entry.target.classList.add("visible"), delay);
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    elements.forEach(el => observer.observe(el));
    slideEls.forEach(el => observer.observe(el));
    softEls.forEach(el => observer.observe(el));
}



/* ============================================================
   6. Skill Progress Bars (animate on reveal)
   ============================================================ */
function initSkillBars() {
    const bars = document.querySelectorAll(".progress-bar[data-width]");
    if (!bars.length) return;

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const bar = entry.target;
                    const width = bar.dataset.width || "0";
                    setTimeout(() => { bar.style.width = width; }, 200);
                    observer.unobserve(bar);
                }
            });
        },
        { threshold: 0.3 }
    );

    bars.forEach(bar => observer.observe(bar));
}

/* ============================================================
   7. Project Filter
   ============================================================ */
function initProjectFilter() {
    const btns = document.querySelectorAll(".filter-btn");
    const cards = document.querySelectorAll(".project-item");
    if (!btns.length || !cards.length) return;

    btns.forEach(btn => {
        btn.addEventListener("click", () => {
            btns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");

            const filter = btn.dataset.filter;

            cards.forEach(card => {
                const show = filter === "all" || card.dataset.category === filter;
                card.style.transition = "opacity 0.35s, transform 0.35s";

                if (show) {
                    card.style.display = "block";
                    setTimeout(() => {
                        card.style.opacity = "1";
                        card.style.transform = "translateY(0)";
                    }, 10);
                } else {
                    card.style.opacity = "0";
                    card.style.transform = "translateY(20px)";
                    setTimeout(() => { card.style.display = "none"; }, 360);
                }
            });
        });
    });
}

/* ============================================================
   8. Contact Form – Validation + AJAX
   ============================================================ */
function initContactForm() {
    const form = document.getElementById("contactForm");
    if (!form) return;

    const alertEl = document.getElementById("formAlert");
    const submitBtn = form.querySelector('button[type="submit"]');

    // Inline validation helpers
    const fields = {
        full_name: { el: document.getElementById("fullName"), msg: "Please enter your full name (2–150 characters).", validate: v => v.trim().length >= 2 && v.trim().length <= 150 },
        email: { el: document.getElementById("email"), msg: "Please enter a valid email address.", validate: v => /^[a-zA-Z0-9_.+\-]+@[a-zA-Z0-9\-]+\.[a-zA-Z0-9.\-]+$/.test(v.trim()) },
        subject: { el: document.getElementById("subject"), msg: "Subject must be between 2 and 255 characters.", validate: v => v.trim().length >= 2 && v.trim().length <= 255 },
        message: { el: document.getElementById("message"), msg: "Message must be between 10 and 5000 characters.", validate: v => v.trim().length >= 10 && v.trim().length <= 5000 }
    };

    // Live validation on blur
    Object.values(fields).forEach(({ el, msg, validate }) => {
        if (!el) return;
        el.addEventListener("blur", () => {
            if (validate(el.value)) {
                el.classList.remove("is-invalid");
                el.classList.add("is-valid");
                setFeedback(el, "", false);
            } else {
                el.classList.remove("is-valid");
                el.classList.add("is-invalid");
                setFeedback(el, msg, true);
            }
        });
        // Clear invalid on input
        el.addEventListener("input", () => {
            if (el.classList.contains("is-invalid") && validate(el.value)) {
                el.classList.replace("is-invalid", "is-valid");
                setFeedback(el, "", false);
            }
        });
    });

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        hideAlert();

        // Validate all
        let allValid = true;
        const payload = {};

        for (const [key, { el, msg, validate }] of Object.entries(fields)) {
            if (!el) continue;
            if (validate(el.value)) {
                el.classList.remove("is-invalid");
                el.classList.add("is-valid");
                setFeedback(el, "", false);
                payload[key] = el.value.trim();
            } else {
                el.classList.remove("is-valid");
                el.classList.add("is-invalid");
                setFeedback(el, msg, true);
                allValid = false;
            }
        }

        if (!allValid) return;

        // Submit
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Sending…';

        try {
            // POST to Python backend (standalone server on port 8000)
            // Change URL to '/python/contact.py' when using XAMPP CGI mode
            const response = await fetch("http://localhost:8000", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (result.success) {
                showAlert(result.message, "success");
                form.reset();
                Object.values(fields).forEach(({ el }) => {
                    if (el) { el.classList.remove("is-valid", "is-invalid"); }
                });
            } else {
                showAlert(result.message || "Something went wrong. Please try again.", "error");
            }

        } catch (err) {
            showAlert(
                "Could not reach the server. Make sure the Python server is running (python python/contact.py).",
                "error"
            );
            console.error("Contact form error:", err);
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<i class="bi bi-send-fill me-2"></i>Send Message';
        }
    });

    // ── Helpers ──────────────────────────────────────────────
    function setFeedback(el, text, isError) {
        let fb = el.nextElementSibling;
        if (!fb || !fb.classList.contains("form-feedback")) {
            fb = document.createElement("div");
            fb.className = "form-feedback";
            fb.style.cssText = "font-size:0.78rem;margin-top:4px;";
            el.insertAdjacentElement("afterend", fb);
        }
        fb.textContent = text;
        fb.style.color = isError ? "var(--secondary)" : "var(--accent)";
    }

    function showAlert(msg, type) {
        if (!alertEl) return;
        alertEl.textContent = "";
        alertEl.className = `contact-alert ${type} show`;
        const icon = document.createElement("i");
        icon.className = type === "success"
            ? "bi bi-check-circle-fill"
            : "bi bi-exclamation-triangle-fill";
        const span = document.createElement("span");
        span.textContent = msg;
        alertEl.appendChild(icon);
        alertEl.appendChild(span);
        alertEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function hideAlert() {
        if (alertEl) alertEl.className = "contact-alert";
    }
}

/* ============================================================
   9. Back To Top Button
   ============================================================ */
function initBackToTop() {
    const btn = document.getElementById("scrollTopBtn");
    if (!btn) return;

    window.addEventListener("scroll", () => {
        btn.classList.toggle("visible", window.scrollY > 400);
    }, { passive: true });

    btn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
}

/* ============================================================
   10. Mobile Menu – Auto-close on link click
   ============================================================ */
function initMobileMenuClose() {
    const toggler = document.querySelector(".navbar-toggler");
    const collapse = document.getElementById("navbarNav");
    if (!toggler || !collapse) return;

    const links = collapse.querySelectorAll(".nav-link");
    links.forEach(link => {
        link.addEventListener("click", () => {
            if (window.innerWidth < 992 && collapse.classList.contains("show")) {
                toggler.click();
            }
        });
    });
}

/* ============================================================
   11. Smooth Scroll for anchor links
   ============================================================ */
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener("click", (e) => {
            const target = document.querySelector(anchor.getAttribute("href"));
            if (target) {
                e.preventDefault();
                const offset = 72; // navbar height
                const top = target.getBoundingClientRect().top + window.scrollY - offset;
                window.scrollTo({ top, behavior: "smooth" });
            }
        });
    });
}

/* ============================================================
   12. Skill 3D Fan Deck
   ============================================================ */
function initSkillDeck() {
    const deck = document.getElementById("skillDeck");
    const scene = document.getElementById("skillDeckScene");
    const dotsEl = document.getElementById("deckDots");
    const prevBtn = document.getElementById("deckPrev");
    const nextBtn = document.getElementById("deckNext");
    if (!deck || !scene) return;

    const cards = Array.from(deck.querySelectorAll(".skill-deck-card"));
    let active = 0;
    let revealed = false;

    // ── Position config per offset from active ──
   /* const POS = [
        { tx: 0, tz: 0, ry: 0, scale: 1, opacity: 1, zi: 6 },   // center
        { tx: 195, tz: -55, ry: -20, scale: 0.88, opacity: 0.82, zi: 5 },  // ±1
        { tx: 320, tz: -110, ry: -35, scale: 0.76, opacity: 0.6, zi: 4 },  // ±2
    ];*/
    const isMobile = window.innerWidth <= 768;

    const POS = isMobile
    ? [
        { tx: 0, tz: 0, ry: 0, scale: 1, opacity: 1, zi: 6 },
        { tx: 90, tz: -25, ry: -12, scale: 0.90, opacity: 0.85, zi: 5 },
        { tx: 150, tz: -45, ry: -18, scale: 0.80, opacity: 0.60, zi: 4 },
    ]
    : [
        { tx: 0, tz: 0, ry: 0, scale: 1, opacity: 1, zi: 6 },
        { tx: 195, tz: -55, ry: -20, scale: 0.88, opacity: 0.82, zi: 5 },
        { tx: 320, tz: -110, ry: -35, scale: 0.76, opacity: 0.60, zi: 4 },
    ];

    function getTransform(offset) {
        const limit = isMobile ? 220 : 480;
        const abs = Math.abs(offset);
        const sign = offset < 0 ? -1 : (offset > 0 ? 1 : 0);
        if (abs >= POS.length) {
            return {
                //transform: `translateX(${sign * 480}px) translateZ(-200px) rotateY(${sign * -48}deg) scale(0.55)`,
                transform: `translateX(${sign * limit}px) translateZ(-200px) rotateY(${sign * -48}deg) scale(0.55)`,
                opacity: 0,
                zIndex: 0,
                pointerEvents: "none",
            };
        }
        const p = POS[abs];
        return {
            transform: `translateX(${sign * p.tx}px) translateZ(${p.tz}px) rotateY(${sign * p.ry}deg) scale(${p.scale})`,
            opacity: p.opacity,
            zIndex: p.zi,
            pointerEvents: "auto",
        };
    }

    function applyPositions(animate) {
        cards.forEach((card, i) => {
            if (!animate) card.classList.add("deck-dealing");

            let offset = i - active;

            const half = Math.floor(cards.length / 2);

            if (offset > half) {
                offset -= cards.length;
            }

            if (offset < -half) {
                offset += cards.length;
            }

            const s = getTransform(offset);

            card.style.transform = s.transform;
            card.style.opacity = s.opacity;
            card.style.zIndex = s.zIndex;
            card.style.pointerEvents = s.pointerEvents;
            card.classList.toggle("deck-active", i === active);
            if (!animate) {
                // force reflow then re-enable transitions
                void card.offsetWidth;
                card.classList.remove("deck-dealing");
            }
        });
        if (dotsEl) {
            dotsEl.querySelectorAll(".deck-dot").forEach((d, i) =>
                d.classList.toggle("active", i === active)
            );
        }
    }

    function goTo(idx, isManual = true) {
        active = ((idx % cards.length) + cards.length) % cards.length;
        applyPositions(true);
        if (isManual) {
            resetAutoScroll();
        }
    }

    // Build dot buttons
    if (dotsEl) {
        cards.forEach((_, i) => {
            const dot = document.createElement("button");
            dot.className = "deck-dot" + (i === 0 ? " active" : "");
            dot.setAttribute("aria-label", `Skill ${i + 1}`);
            dot.addEventListener("click", () => goTo(i));
            dotsEl.appendChild(dot);
        });
    }

    if (prevBtn) prevBtn.addEventListener("click", () => goTo(active - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => goTo(active + 1));

    // Click side cards to bring them to center
    cards.forEach((card, i) => {
        card.addEventListener("click", () => { if (i !== active) goTo(i); });
    });

    // ── Autoscroll Implementation ──
    let autoScrollInterval = null;

    function startAutoScroll() {
        if (!revealed) return;
        if (autoScrollInterval) return;
        autoScrollInterval = setInterval(() => {
            goTo(active + 1, false);
        }, 2000);
    }

    function stopAutoScroll() {
        if (autoScrollInterval) {
            clearInterval(autoScrollInterval);
            autoScrollInterval = null;
        }
    }

    function resetAutoScroll() {
        stopAutoScroll();
        startAutoScroll();
    }

    // Pause on hover
    scene.addEventListener("mouseenter", stopAutoScroll);
    scene.addEventListener("mouseleave", startAutoScroll);

    // ── Scroll-reveal: cards start stacked, fan out when in view ──
    // Set initial stacked state (no transitions)
    cards.forEach(card => {
        card.classList.add("deck-dealing");
        card.style.transform = "translateZ(-300px) scale(0.3)";
        card.style.opacity = "0";
        card.style.zIndex = "0";
        void card.offsetWidth;
        card.classList.remove("deck-dealing");
    });

    const revealObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && !revealed) {
                    revealed = true;
                    // Stagger the deal-in: each card fans to position with offset delay
                    cards.forEach((card, i) => {
                        const delay = i * 80;
                        setTimeout(() => {

                            let offset = i - active;

                            const half = Math.floor(cards.length / 2);

                            if (offset > half) {
                                offset -= cards.length;
                            }

                            if (offset < -half) {
                                offset += cards.length;
                            }

                            const s = getTransform(offset);

                            card.style.transform = s.transform;
                            card.style.opacity = s.opacity;
                            card.style.zIndex = s.zIndex;
                            card.classList.toggle("deck-active", i === active);
                        }, delay);
                    });

                    // Start autoscroll after deal-in animation finishes
                    setTimeout(startAutoScroll, cards.length * 80 + 700);
                    revealObserver.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.25 }
    );
    revealObserver.observe(scene);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            stopAutoScroll();
        } else {
            startAutoScroll();
        }
    });
}

/* ============================================================
   14. Soft Skills Infinite Marquee
   ============================================================ */
function initSoftSkillsMarquee() {
    const container = document.querySelector(".soft-skills-container");
    if (!container) return;

    const cards = Array.from(container.querySelectorAll(".soft-skill-card-modern"));
    if (cards.length === 0) return;

    // Clone all existing cards to create the seamless infinite scroll marquee loop
    cards.forEach(card => {
        const clone = card.cloneNode(true);
        container.appendChild(clone);
    });

    let isPaused = false;
    let speed = 0.8; // pixels per frame

    // Wait a brief moment for DOM layout calculation
    setTimeout(() => {
        // The wrap-around distance is exactly the offset of the first cloned card
        const boundaryObj = container.children[cards.length];
        if (!boundaryObj) return;

        const maxScroll = boundaryObj.offsetLeft - container.offsetLeft;

        let lastTime = performance.now();
        let scrollAccumulator = container.scrollLeft;

        function step(timestamp) {
            const delta = timestamp - lastTime;
            lastTime = timestamp;

            // Cap delta to prevent huge jumps on tab switch/lag spikes
            const factor = Math.min(delta / 16.666, 4);

            if (!isPaused) {
                scrollAccumulator += speed * factor;

                // Wrap around scroll positions
                if (scrollAccumulator >= maxScroll) {
                    scrollAccumulator -= maxScroll;
                } else if (scrollAccumulator < 0) {
                    scrollAccumulator += maxScroll;
                }

                container.scrollLeft = Math.floor(scrollAccumulator);
            }
            requestAnimationFrame(step);
        }

        // Mouse listeners to toggle play/pause state
        container.addEventListener("mouseenter", () => { isPaused = true; });
        container.addEventListener("mouseleave", () => {
            isPaused = false;
            scrollAccumulator = container.scrollLeft;
            lastTime = performance.now();
        });

        // Touch listeners to support mobile touch pause and drag-scrolling wrap-around
        container.addEventListener("touchstart", () => { isPaused = true; }, { passive: true });
        container.addEventListener("touchend", () => {
            isPaused = false;
            scrollAccumulator = container.scrollLeft;
            lastTime = performance.now();
        }, { passive: true });

        // Backup safety check: if users manually scroll the container, sync our accumulator
        container.addEventListener("scroll", () => {
            if (isPaused) {
                // If scroll exceeds limit, wrap it so they can scroll infinitely by hand
                if (container.scrollLeft >= maxScroll) {
                    container.scrollLeft -= maxScroll;
                } else if (container.scrollLeft < 0) {
                    container.scrollLeft += maxScroll;
                }
                scrollAccumulator = container.scrollLeft;
            }
        }, { passive: true });

        // Start animation
        requestAnimationFrame(step);
    }, 150);
}

/* ============================================================
   15. Dark and Light Theme Toggle
   ============================================================ */
function initThemeToggle() {
    const toggleBtn = document.getElementById("themeToggle");
    const icon = document.getElementById("themeIcon");
    if (!toggleBtn || !icon) return;

    // Helper functions
    const setLightTheme = () => {
        document.documentElement.setAttribute("data-theme", "light");
        icon.className = "bi bi-sun-fill";
        localStorage.setItem("theme", "light");
    };

    const setDarkTheme = () => {
        document.documentElement.removeAttribute("data-theme");
        icon.className = "bi bi-moon-fill";
        localStorage.setItem("theme", "dark");
    };

    // Initialize theme based on storage or preferences
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "light") {
        setLightTheme();
    } else if (savedTheme === "dark") {
        setDarkTheme();
    } else {
        // Fallback to system preference
        const prefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
        if (prefersLight) {
            setLightTheme();
        } else {
            setDarkTheme();
        }
    }

    // Toggle click event
    toggleBtn.addEventListener("click", () => {
        const currentTheme = document.documentElement.getAttribute("data-theme");
        if (currentTheme === "light") {
            setDarkTheme();
        } else {
            setLightTheme();
        }

        // Add brief scale pop animation to custom button
        toggleBtn.style.transform = "scale(0.85)";
        setTimeout(() => {
            toggleBtn.style.transform = "";
        }, 150);
    });
}


