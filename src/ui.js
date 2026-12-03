import { profile, experience, education, community, projects, skills, contact } from './data.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const PALM = `<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="M30 58c2-12 3-22 1-32h3c2 10 1 20-1 32z"/><path fill="currentColor" d="M32 25C24 17 12 17 5 24c8-3 17-2 27 1zM32 25c-4-9-14-15-24-13 9 2 17 7 24 13zM32 25c1-10 8-18 18-19-8 5-14 11-18 19zM32 25c7-6 18-7 27 0-9-2-18-2-27 0zM32 25c8 0 17 4 22 12-7-5-15-8-22-12zM32 25c-8 1-15 6-19 13 5-6 12-10 19-13z"/><path fill="currentColor" d="M8 60c10-5 38-6 48-2-14-2-34-1-48 2z"/></svg>`;

const SECTIONS = {
  experience: { label: 'Experience', icon: '📖' },
  projects: { label: 'Projects', icon: '📚' },
  skills: { label: 'Skills', icon: '📱' },
  contact: { label: 'Contact', icon: '✉️' },
};

function experienceHTML() {
  return `
  <div class="menu-paper">
    <div class="menu-head">${PALM}<div><small>Menu</small><h2>Experience</h2></div></div>
    <section class="chef">
      <h3>About the chef</h3>
      <p><strong>${esc(profile.name)}</strong> — ${esc(profile.role)} · ${esc(profile.location)}</p>
      <p>${esc(profile.summary)}</p>
    </section>
    <h3 class="course">Main courses</h3>
    ${experience.map((e) => `
      <article class="dish">
        <div class="dish-line"><span class="dish-name">${esc(e.role)}</span><span class="dots"></span><span class="dish-price">${esc(e.period)}</span></div>
        <div class="dish-company">${esc(e.company)}</div>
        <p>${esc(e.description)}</p>
        <div class="tags">${e.highlights.map((h) => `<span>${esc(h)}</span>`).join('')}</div>
      </article>`).join('')}
    <h3 class="course">Dessert · Education</h3>
    ${education.map((e) => `
      <article class="dish">
        <div class="dish-line"><span class="dish-name">${esc(e.course)}</span><span class="dots"></span><span class="dish-price">${esc(e.period)}</span></div>
        <div class="dish-company">${esc(e.school)}</div>
      </article>`).join('')}
    <h3 class="course">Coffee · Community &amp; writing</h3>
    ${community.map((c) => `
      <article class="dish">
        <div class="dish-line"><span class="dish-name">${esc(c.title)}</span><span class="dots"></span><span class="dish-price">${esc(c.period)}</span></div>
        <div class="dish-company">${c.link ? `<a href="${esc(c.link)}" target="_blank" rel="noopener">${esc(c.place)}</a>` : esc(c.place)}</div>
      </article>`).join('')}
  </div>`;
}

function projectsHTML() {
  return `
  <div class="book">
    <div class="book-title"><small>Volume I</small><h2>Projects</h2><p>History · Code · Landscapes</p></div>
    <div class="book-pages">
      ${projects.map((p, i) => `
        <article class="chapter">
          <div class="chapter-num">Chapter ${i + 1} · ${esc(p.year)}</div>
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.description)}</p>
          <div class="tags">${p.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
          ${p.link && p.link !== '#' ? `<a href="${esc(p.link)}" target="_blank" rel="noopener">View project →</a>` : ''}
        </article>`).join('')}
    </div>
  </div>`;
}

function skillsHTML() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0'), mm = String(now.getMinutes()).padStart(2, '0');
  return `
  <div class="phone">
    <div class="phone-notch"></div>
    <div class="phone-status"><span>${hh}:${mm}</span><span>5G ▮▮▮</span></div>
    <div class="phone-app">
      <h2>Skills</h2>
      <p class="phone-sub">${esc(profile.name)} · ${esc(profile.role)}</p>
      ${skills.map((g) => `
        <section class="skill-group">
          <h3>${esc(g.group)}</h3>
          <div class="skill-chips">${g.items.map((n) => `<span>${esc(n)}</span>`).join('')}</div>
        </section>`).join('')}
    </div>
    <div class="phone-home"></div>
  </div>`;
}

function contactHTML() {
  return `
  <div class="letter">
    <div class="seal">${PALM}</div>
    <p class="letter-greet">Hello, visitor!</p>
    <p class="letter-body">${esc(contact.message)}</p>
    <p class="letter-sign">Warmly,<br>${esc(profile.name)}</p>
    <div class="letter-links">
      ${contact.email ? `<a href="mailto:${esc(contact.email)}">✉ ${esc(contact.email)}</a>` : ''}
      ${[['linkedin', 'in LinkedIn'], ['github', '⌥ GitHub'], ['medium', 'M Medium'], ['blog', '✎ Blog (pt-BR)']]
        .filter(([k]) => contact[k]).map(([k, t]) => `<a href="${esc(contact[k])}" target="_blank" rel="noopener">${t}</a>`).join('')}
      ${contact.cv ? `<a href="${esc(contact.cv)}" target="_blank" rel="noopener">⬇ Download résumé (PDF)</a>` : ''}
    </div>
  </div>`;
}

const RENDER = { experience: experienceHTML, projects: projectsHTML, skills: skillsHTML, contact: contactHTML };

export function initUI({ onSkip, onReplay, onOpen, onClose, audio }) {
  const $ = (s) => document.querySelector(s);
  $('#brand-name').textContent = profile.name;
  $('#brand-role').textContent = profile.role;
  $('#intro-name').textContent = profile.name;
  $('#intro-role').textContent = profile.role;
  $('#brand-logo').innerHTML = PALM;

  const labels = {};
  const labelsRoot = $('#labels');
  const nav = $('#nav');
  for (const [k, s] of Object.entries(SECTIONS)) {
    const el = document.createElement('button');
    el.className = 'label'; el.textContent = s.label; el.dataset.section = k;
    el.addEventListener('click', () => onOpen(k));
    labelsRoot.appendChild(el); labels[k] = el;
    const b = document.createElement('button');
    b.className = 'chip'; b.innerHTML = `<span>${s.icon}</span>${s.label}`;
    b.addEventListener('click', () => onOpen(k));
    nav.appendChild(b);
  }

  const modal = $('#modal'), content = $('#modal-content');
  let openSection = null;
  const close = () => { if (!openSection) return; modal.classList.remove('open'); modal.dataset.kind = ''; openSection = null; audio.play('close'); onClose(); };
  $('#modal-close').addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && openSection) close(); });

  // sound: starts with the first click/tap anywhere; this button mutes/unmutes
  const sb = $('#btn-sound');
  const syncSound = () => {
    const on = audio.started && !audio.muted;
    sb.classList.toggle('on', on);
    sb.setAttribute('aria-pressed', on);
    sb.innerHTML = !audio.started ? '♪ <span>Tap for sound</span>' : on ? '♪ <span>Sound on</span>' : '♪ <span>Muted</span>';
  };
  audio.onStart(syncSound);
  sb.addEventListener('click', () => { if (audio.started) audio.setMuted(!audio.muted); syncSound(); setTimeout(syncSound, 50); });
  syncSound();
  $('#btn-skip').addEventListener('click', onSkip);
  $('#btn-replay').addEventListener('click', onReplay);

  return {
    labels,
    isOpen: () => !!openSection,
    onStart() {
      document.body.classList.add('started');
      setTimeout(() => document.body.classList.add('intro-out'), 5200);
    },
    onSeated() {
      document.body.classList.add('seated');
      document.body.classList.add('intro-out');
    },
    onReplay() { document.body.classList.remove('seated', 'intro-out'); setTimeout(() => document.body.classList.add('intro-out'), 5200); },
    setHover(section) {
      for (const [k, el] of Object.entries(labels)) el.classList.toggle('hover', k === section);
    },
    open(section) {
      openSection = section;
      content.innerHTML = RENDER[section]();
      modal.dataset.kind = section;
      content.scrollTop = 0;
      requestAnimationFrame(() => modal.classList.add('open'));
    },
  };
}
