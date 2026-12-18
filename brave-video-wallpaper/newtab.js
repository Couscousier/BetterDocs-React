import { addVideo, listVideos, deleteVideo } from './db.js';

const DEFAULTS = {
  activeId: null,   // vidéo choisie en mode "single"
  lastId: null,     // dernière vidéo jouée (évite de rejouer la même en aléatoire)
  playlistIndex: -1,
  mode: 'single',
  speed: 1,
  muted: true,
  dim: 0.25,
  blur: 0,
  fit: 'cover',
  showClock: true,
  showSearch: true,
  engine: 'brave',
};
// Réglages exposés dans le panneau (id de l'élément = nom du réglage).
const CONTROLS = ['mode', 'speed', 'muted', 'dim', 'blur', 'fit', 'showClock', 'showSearch', 'engine'];

const ENGINES = {
  brave: 'https://search.brave.com/search?q=',
  google: 'https://www.google.com/search?q=',
  duckduckgo: 'https://duckduckgo.com/?q=',
  bing: 'https://www.bing.com/search?q=',
  ecosia: 'https://www.ecosia.org/search?q=',
};

const $ = (sel) => document.querySelector(sel);
const video = $('#bg');

let settings = { ...DEFAULTS };
let videos = [];
let currentId = null;
let objectUrl = null;

/* ---------------- Réglages ---------------- */

async function loadSettings() {
  settings = { ...DEFAULTS, ...(await chrome.storage.local.get(DEFAULTS)) };
}

function saveSettings(patch) {
  Object.assign(settings, patch);
  return chrome.storage.local.set(patch);
}

function applySettings() {
  document.documentElement.style.setProperty('--dim', settings.dim);
  const blur = Number(settings.blur);
  // Léger zoom quand c'est flou, pour masquer les bords transparents du filtre.
  video.style.filter = blur ? `blur(${blur}px)` : '';
  video.style.transform = blur ? `scale(${1 + blur / 150})` : '';
  video.style.objectFit = settings.fit;
  video.defaultPlaybackRate = video.playbackRate = Number(settings.speed);
  video.muted = settings.muted;
  video.loop = settings.mode !== 'playlist' || videos.length <= 1;
  $('#clock').hidden = !settings.showClock;
  $('#search').hidden = !settings.showSearch;
}

function bindControls() {
  for (const key of CONTROLS) {
    const el = document.getElementById(key);
    const out = el.parentElement.querySelector('output');
    const showValue = () => {
      if (!out) return;
      out.textContent = key === 'speed' ? `×${el.value}`
        : key === 'dim' ? `${Math.round(el.value * 100)}%`
        : `${el.value}px`;
    };
    if (el.type === 'checkbox') el.checked = settings[key];
    else el.value = settings[key];
    showValue();

    el.addEventListener('input', async () => {
      const value = el.type === 'checkbox' ? el.checked
        : el.type === 'range' ? Number(el.value)
        : el.value;
      showValue();
      await saveSettings({ [key]: value });
      applySettings();
      if (key === 'muted' && !value) video.play().catch(() => {});
    });
  }
}

/* ---------------- Lecture ---------------- */

function pickVideo() {
  if (!videos.length) return null;
  if (settings.mode === 'random') {
    const pool = videos.length > 1 ? videos.filter((v) => v.id !== settings.lastId) : videos;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  if (settings.mode === 'playlist') {
    const i = (settings.playlistIndex + 1) % videos.length;
    saveSettings({ playlistIndex: i });
    return videos[i];
  }
  return videos.find((v) => v.id === settings.activeId) ?? videos[0];
}

async function play(v) {
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = null;
  video.classList.remove('ready');

  if (!v) {
    currentId = null;
    video.removeAttribute('src');
    video.load();
    $('#empty').hidden = false;
    renderList();
    return;
  }

  $('#empty').hidden = true;
  currentId = v.id;
  video.src = v.blob ? (objectUrl = URL.createObjectURL(v.blob)) : v.url;
  applySettings();
  saveSettings({ lastId: v.id });
  renderList();

  try {
    await video.play();
  } catch {
    // Brave peut bloquer la lecture automatique avec le son : on relance en muet.
    video.muted = true;
    video.play().catch(() => {});
  }
}

video.addEventListener('playing', () => video.classList.add('ready'));
video.addEventListener('ended', () => {
  if (settings.mode === 'playlist') play(pickVideo());
});
video.addEventListener('error', () => {
  if (video.getAttribute('src')) toast('Impossible de lire cette vidéo (format ou lien invalide).');
});

// Économise le processeur : pause quand l'onglet n'est pas visible.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) video.pause();
  else if (video.getAttribute('src')) video.play().catch(() => {});
});

/* ---------------- Liste des vidéos ---------------- */

async function refreshVideos() {
  videos = await listVideos();
}

function renderList() {
  const list = $('#video-list');
  list.replaceChildren();
  if (!videos.length) {
    const li = document.createElement('li');
    li.className = 'none';
    li.textContent = 'Aucune vidéo ajoutée.';
    list.append(li);
    return;
  }
  for (const v of videos) {
    const li = document.createElement('li');
    if (v.id === currentId) li.classList.add('current');

    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = v.name;
    name.title = v.url ?? v.name;

    const kind = document.createElement('span');
    kind.className = 'kind';
    kind.textContent = v.blob ? formatSize(v.blob.size) : 'lien';

    const playBtn = document.createElement('button');
    playBtn.textContent = '▶';
    playBtn.title = 'Utiliser comme fond';
    playBtn.onclick = () => selectVideo(v.id);

    const delBtn = document.createElement('button');
    delBtn.textContent = '🗑';
    delBtn.title = 'Supprimer';
    delBtn.onclick = async () => {
      await deleteVideo(v.id);
      await refreshVideos();
      if (v.id === currentId) play(pickVideo());
      else renderList();
    };

    li.append(name, kind, playBtn, delBtn);
    list.append(li);
  }
}

async function selectVideo(id) {
  const v = videos.find((x) => x.id === id);
  const i = videos.indexOf(v);
  await saveSettings({ activeId: id, playlistIndex: i });
  play(v);
}

function formatSize(bytes) {
  return bytes > 1e9 ? `${(bytes / 1e9).toFixed(1)} Go` : `${Math.round(bytes / 1e6)} Mo`;
}

/* ---------------- Ajout de vidéos ---------------- */

async function addFiles(files) {
  const valid = [...files].filter((f) => f.type.startsWith('video/'));
  if (!valid.length) return toast('Ce fichier n’est pas une vidéo.');
  let lastId;
  try {
    for (const f of valid) lastId = await addVideo({ name: f.name, blob: f });
  } catch (e) {
    return toast(`Erreur d’enregistrement : ${e?.message ?? e}`);
  }
  await refreshVideos();
  toast(valid.length > 1 ? `${valid.length} vidéos ajoutées` : 'Vidéo ajoutée');
  selectVideo(lastId);
}

$('#file-input').addEventListener('change', (e) => {
  addFiles(e.target.files);
  e.target.value = '';
});

$('#url-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = $('#url-input');
  const url = input.value.trim();
  const name = decodeURIComponent(new URL(url).pathname.split('/').pop() || url);
  const id = await addVideo({ name, url });
  input.value = '';
  await refreshVideos();
  selectVideo(id);
});

// Glisser-déposer n'importe où sur la page.
let dragDepth = 0;
const hasFiles = (e) => e.dataTransfer?.types.includes('Files');
window.addEventListener('dragenter', (e) => {
  if (!hasFiles(e)) return;
  dragDepth++;
  $('#drop').hidden = false;
});
window.addEventListener('dragleave', () => {
  if (--dragDepth <= 0) { dragDepth = 0; $('#drop').hidden = true; }
});
window.addEventListener('dragover', (e) => hasFiles(e) && e.preventDefault());
window.addEventListener('drop', (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  dragDepth = 0;
  $('#drop').hidden = true;
  addFiles(e.dataTransfer.files);
});

/* ---------------- Interface ---------------- */

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 3000);
}

function tickClock() {
  const now = new Date();
  $('#time').textContent = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  $('#date').textContent = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

const panel = $('#settings');
const setPanel = (open) => {
  panel.classList.toggle('open', open);
  panel.setAttribute('aria-hidden', String(!open));
};
$('#toggle-settings').onclick = () => setPanel(!panel.classList.contains('open'));
$('#close-settings').onclick = () => setPanel(false);
document.addEventListener('keydown', (e) => e.key === 'Escape' && setPanel(false));

$('#search').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $('#q').value.trim();
  if (q) location.href = ENGINES[settings.engine] + encodeURIComponent(q);
});

/* ---------------- Démarrage ---------------- */

(async () => {
  tickClock();
  setInterval(tickClock, 1000);
  await Promise.all([loadSettings(), refreshVideos()]);
  bindControls();
  applySettings();
  play(pickVideo());
})();
