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
        "MySQL Enthusiast",
        "Bootstrap Expert",
        "Problem Solver",
        "UI/UX Craftsman",
        "Python Developer"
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
    if (!elements.length) return;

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
