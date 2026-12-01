// Ukur tinggi navbar (saat menu HP tertutup) supaya posisi berhenti saat klik menu selalu presisi
const siteHeader = document.querySelector(".site-header");
function setNavHeight() {
  const menu = document.getElementById("nav");
  if (menu.classList.contains("show") || menu.classList.contains("collapsing")) return;
  document.documentElement.style.setProperty("--nav-h", siteHeader.offsetHeight + "px");
}
setNavHeight();
window.addEventListener("resize", setNavHeight);
window.addEventListener("load", setNavHeight);
document.getElementById("nav").addEventListener("hidden.bs.collapse", setNavHeight);

// Menu HP memakai komponen collapse Bootstrap; tutup otomatis setelah link dipilih
const navEl = document.getElementById("nav");
document.querySelectorAll(".navbar .nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    if (navEl.classList.contains("show")) bootstrap.Collapse.getOrCreateInstance(navEl).hide();
  });
});

// ===== Efek meledak pada tulisan nama di bagian hero =====
const title = document.querySelector(".hero h1");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (title && !reduceMotion) {
  const text = title.textContent.trim();
  title.setAttribute("aria-label", text); // pembaca layar tetap membaca nama utuh
  title.textContent = "";

  // Pecah tulisan jadi kata, lalu jadi huruf
  text.split(" ").forEach((word, i, words) => {
    const wordEl = document.createElement("span");
    wordEl.className = "word";
    wordEl.setAttribute("aria-hidden", "true");

    [...word].forEach((char) => {
      const letter = document.createElement("span");
      letter.className = "letter";
      letter.textContent = char;
      wordEl.appendChild(letter);
    });

    title.appendChild(wordEl);
    if (i < words.length - 1) title.appendChild(document.createTextNode(" "));
  });

  const letters = title.querySelectorAll(".letter");
  const rand = (min, max) => Math.random() * (max - min) + min;
  let playing = false;

  function explode() {
    if (playing) return;
    playing = true;

    const range = Math.min(160, window.innerWidth * 0.15);
    letters.forEach((letter) => {
      letter.style.setProperty("--dx", rand(-range, range) + "px");
      letter.style.setProperty("--dy", rand(-range, range) + "px");
      letter.style.setProperty("--rot", rand(-70, 70) + "deg");
      letter.style.setProperty("--s", rand(1.2, 1.8).toFixed(2));
      letter.style.setProperty("--delay", rand(0, 0.08).toFixed(2) + "s");
    });

    title.classList.add("boom");
    setTimeout(() => {
      title.classList.remove("boom");
      playing = false;
    }, 1400);
  }

  title.addEventListener("mouseenter", explode);
  title.addEventListener("click", explode); // supaya bisa dicoba juga dengan tap di HP
}

// ===== Menu aktif: garis hijau mengikuti bagian yang sedang dilihat =====
const navLinks = [...document.querySelectorAll(".navbar .nav-link")];
const spySections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

function setActive(id) {
  navLinks.forEach((link) => {
    link.classList.toggle("active", id !== null && link.getAttribute("href") === "#" + id);
  });
}

// Satu sumber kebenaran: posisi scroll menentukan menu mana yang aktif.
// Di paling atas halaman (hero) tidak ada menu yang aktif.
function updateActive() {
  if (window.scrollY < 80) {
    setActive(null);
    return;
  }
  // Mentok di dasar halaman: bagian terakhir (Kontak) yang aktif
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
    setActive(spySections[spySections.length - 1].id);
    return;
  }
  const line = window.innerHeight * 0.4; // garis acuan di 40% tinggi layar
  let current = null;
  spySections.forEach((section) => {
    if (section.getBoundingClientRect().top <= line) current = section.id;
  });
  setActive(current);
}

let spyQueued = false;
function queueUpdate() {
  if (spyQueued) return;
  spyQueued = true;
  requestAnimationFrame(() => {
    spyQueued = false;
    updateActive();
  });
}

window.addEventListener("scroll", queueUpdate, { passive: true });
window.addEventListener("resize", queueUpdate);
window.addEventListener("load", updateActive);
updateActive();

// ===== Serpihan yang mengikuti pointer =====
// Tidak jalan kalau pengguna mematikan animasi di perangkatnya.
// Laptop layar sentuh kadang tidak dikenali sebagai "perangkat mouse",
// jadi efek ini tidak lagi bergantung pada pengecekan itu.
if (!reduceMotion) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:100;";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  // Warna serpihan: ubah di sini kalau mau warna lain
  const COLORS = ["#22c58b", "#2cc4b8", "#0a8a8f", "#0ea5e9", "#7dd3fc"];
  const MAX_PARTICLES = 160;
  const rnd = (min, max) => Math.random() * (max - min) + min;

  let particles = [];
  let running = false;
  let lastTime = 0;
  let lastX = null;
  let lastY = null;

  function addShard(x, y, vx, vy) {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    // bentuk serpihan: segitiga tidak beraturan
    const pts = [0, 1, 2].map((i) => {
      const a = i * 2.1 + rnd(-0.5, 0.5);
      const r = rnd(0.5, 1);
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    const life = rnd(0.7, 1.3);
    particles.push({
      x, y, vx, vy, pts,
      rot: rnd(0, Math.PI * 2),
      vr: rnd(-6, 6),
      size: rnd(5, 11),
      life,
      max: life,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    });
    if (!running) {
      running = true;
      lastTime = performance.now();
      requestAnimationFrame(tick);
    }
  }

  function tick(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    particles = particles.filter((p) => p.life > 0);
    particles.forEach((p) => {
      p.life -= dt;
      p.vy += 160 * dt;                     // jatuh pelan
      p.vx *= 1 - 1.5 * dt;                 // melambat
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;

      const t = Math.max(p.life / p.max, 0); // 1 = baru muncul, 0 = hilang
      const s = p.size * (0.3 + 0.7 * t);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.min(1, t * 1.6);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      p.pts.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px * s, py * s);
        else ctx.lineTo(px * s, py * s);
      });
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    if (particles.length) {
      requestAnimationFrame(tick);
    } else {
      running = false;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  // Serpihan keluar saat pointer bergerak
  window.addEventListener("mousemove", (e) => {
    if (lastX !== null) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const dist = Math.hypot(dx, dy);
      if (dist > 3) {
        const count = Math.min(4, 1 + Math.floor(dist / 18));
        for (let i = 0; i < count; i++) {
          addShard(
            e.clientX + rnd(-4, 4),
            e.clientY + rnd(-4, 4),
            rnd(-1.2, 1.2) - dx * 0.04,
            rnd(-40, 20) - dy * 0.5
          );
        }
      }
    }
    lastX = e.clientX;
    lastY = e.clientY;
  });

  // Klik: serpihan menyebar ke segala arah
  window.addEventListener("click", (e) => {
    for (let i = 0; i < 22; i++) {
      const angle = rnd(0, Math.PI * 2);
      const speed = rnd(2, 6);
      addShard(e.clientX, e.clientY, Math.cos(angle) * speed, Math.sin(angle) * speed * 60);
    }
  });
}

// ===== Notifikasi (Toast Bootstrap) untuk semua tombol unduh (CV dan laporan proyek) =====
document.querySelectorAll("a[download]").forEach((link) => {
  link.addEventListener("click", () => {
    const okToast = bootstrap.Toast.getOrCreateInstance(document.getElementById("cvToastOk"));
    const failToast = bootstrap.Toast.getOrCreateInstance(document.getElementById("cvToastFail"));
    okToast.hide();
    failToast.hide();
    // Cek dulu apakah filenya ada. Kalau tidak bisa dicek (misalnya web dibuka langsung
    // dari file, bukan lewat Live Server), anggap berhasil.
    fetch(link.getAttribute("href"), { method: "HEAD" })
      .then((res) => (res.ok ? okToast : failToast).show())
      .catch(() => okToast.show());
  });
});

// ===== Proyek: sampul otomatis dari YouTube + jendela video (satu proyek bisa punya banyak video) =====
const isYouTubeId = (id) => /^[\w-]{11}$/.test(id || "");
const watchUrl = (id) => "https://www.youtube.com/watch?v=" + id;
const embedUrl = (id) => "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";

// Ambil daftar video dari kartu; baris yang ID-nya belum diisi dilewati
function projectVideos(card) {
  return [...card.querySelectorAll(".project-videos li")]
    .map((li) => ({ id: (li.dataset.id || "").trim().split(/[&?#]/)[0], title: li.dataset.judul || "" })) // buang sisa "&t=..." kalau ID disalin dari alamat video
    .filter((v) => isYouTubeId(v.id));
}

// Sampul kartu = sampul video pertama, plus label jumlah video
document.querySelectorAll(".project-card").forEach((card) => {
  const videos = projectVideos(card);
  const box = card.querySelector(".shot");
  if (!box || !videos.length) return;
  const id = videos[0].id;
  const img = document.createElement("img");
  img.alt = "Sampul video " + card.dataset.title;
  img.loading = "lazy";
  img.src = "https://img.youtube.com/vi/" + id + "/maxresdefault.jpg"; // resolusi tinggi
  img.onerror = () => {
    if (img.dataset.fallback) { img.remove(); return; }   // gagal juga: tampil kotak sementara
    img.dataset.fallback = "1";
    img.classList.add("thumb-hq");                         // video lama tidak punya resolusi tinggi
    img.src = "https://img.youtube.com/vi/" + id + "/hqdefault.jpg";
  };
  box.prepend(img);
  if (videos.length > 1) {
    const badge = document.createElement("span");
    badge.className = "video-badge";
    badge.innerHTML = '<i class="bi bi-collection-play me-1"></i>' + videos.length + " video";
    box.appendChild(badge);
  }
});

// Satu jendela dipakai bersama; isinya mengikuti kartu yang diklik.
// Video ditampilkan sebagai slider (carousel Bootstrap): geser atau pakai panah untuk pindah video.
const videoModal = document.getElementById("modal-video");
if (videoModal) {
  const main = document.getElementById("video-main");
  const carouselEl = document.getElementById("video-carousel");
  const slidesEl = document.getElementById("video-slides");
  const dotsEl = document.getElementById("video-dots");
  const prevBtn = document.getElementById("video-prev");
  const nextBtn = document.getElementById("video-next");
  const nowEl = document.getElementById("video-now");
  const countEl = document.getElementById("video-count");
  const empty = document.getElementById("video-empty");
  const titleEl = document.getElementById("judul-video");
  const descEl = document.getElementById("video-desc");
  const ytLink = document.getElementById("video-yt");
  const BLANK = "about:blank";
  let videos = [];
  let carousel = null;

  // Hanya video yang sedang tampil yang dimuat; yang lain dihentikan
  function showVideo(i) {
    [...slidesEl.children].forEach((slide, idx) => {
      const frame = slide.querySelector("iframe");
      if (idx === i) {
        if (frame.dataset.on !== "1") { frame.src = embedUrl(videos[idx].id); frame.dataset.on = "1"; }
      } else if (frame.dataset.on === "1") {
        frame.src = BLANK;
        frame.dataset.on = "0";
      }
    });
    nowEl.textContent = videos[i].title || "Video " + (i + 1);
    countEl.textContent = "Video " + (i + 1) + " dari " + videos.length;
    ytLink.href = watchUrl(videos[i].id);
  }

  function reset() {
    if (carousel) { carousel.dispose(); carousel = null; }
    slidesEl.innerHTML = "";
    dotsEl.innerHTML = "";
    videos = [];
  }

  carouselEl.addEventListener("slid.bs.carousel", (e) => showVideo(e.to));

  videoModal.addEventListener("show.bs.modal", (e) => {
    const card = e.relatedTarget && e.relatedTarget.closest(".project-card");
    if (!card) return;
    reset();
    videos = projectVideos(card);
    const has = videos.length > 0;
    const many = videos.length > 1;
    titleEl.textContent = card.dataset.title;
    descEl.textContent = card.dataset.desc || "";
    main.classList.toggle("d-none", !has);
    ytLink.classList.toggle("d-none", !has);
    empty.classList.toggle("d-none", has);
    prevBtn.classList.toggle("d-none", !many);   // satu video saja: panah dan titik tidak perlu
    nextBtn.classList.toggle("d-none", !many);
    dotsEl.classList.toggle("d-none", !many);
    countEl.classList.toggle("d-none", !many);
    if (!has) return;

    videos.forEach((v, i) => {
      const slide = document.createElement("div");
      slide.className = "carousel-item" + (i === 0 ? " active" : "");
      slide.innerHTML =
        '<div class="ratio ratio-16x9 video-frame">' +
        '<iframe src="about:blank" allowfullscreen ' +
        'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ' +
        'referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
      slide.querySelector("iframe").title = v.title || "Video " + (i + 1);
      slidesEl.appendChild(slide);

      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("data-bs-target", "#video-carousel");
      dot.setAttribute("data-bs-slide-to", i);
      dot.setAttribute("aria-label", "Video " + (i + 1));
      if (i === 0) { dot.className = "active"; dot.setAttribute("aria-current", "true"); }
      dotsEl.appendChild(dot);
    });

    carousel = new bootstrap.Carousel(carouselEl, { interval: false, ride: false, touch: true, wrap: true });
    showVideo(0);
  });

  // Saat ditutup, video dihentikan
  videoModal.addEventListener("hidden.bs.modal", reset);
}