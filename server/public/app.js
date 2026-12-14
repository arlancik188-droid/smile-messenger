(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [
    ...root.querySelectorAll(selector),
  ];
  const lower = (value) =>
    String(value || "")
      .trim()
      .toLocaleLowerCase("ru-RU");
  const esc = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (ch) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[ch],
    );
  const storage = {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        value == null
          ? localStorage.removeItem(key)
          : localStorage.setItem(key, value);
      } catch {}
    },
  };
  const native =
    window.Android && typeof window.Android.getToken === "function"
      ? window.Android
      : null;
  const nativeCall = (method, ...args) => {
    try {
      if (native && typeof native[method] === "function")
        return native[method](...args);
    } catch {}
    return undefined;
  };
  const MOBILE_WIDTH = 720;
  const AVATAR_COLORS = [
    ["#f8dce6", "#bd758d"],
    ["#dceaf8", "#6d93b7"],
    ["#e7e1fa", "#8a72bd"],
    ["#d9eee5", "#5f9c83"],
    ["#f8e9d5", "#b5874e"],
    ["#e9dcff", "#8a68bb"],
  ];

  const FRAMES = [
    ["none", "Без рамки", "◯"],
    ["redjohn", "Кровавый Джон", "🩸"],
    ["mentalist", "Менталист", "🎩"],
    ["gamer", "Геймер", "🎮"],
    ["cinema", "Кино", "🎬"],
    ["neon", "Неон", "⚡"],
    ["gothic", "Готика", "🦇"],
    ["joker", "Джокер", "🃏"],
    ["space", "Космос", "🌌"],
    ["anime", "Аниме", "🌸"],
    ["horror", "Хоррор", "💀"],
    ["fire", "Огонь", "🔥"],
    ["ice", "Лёд", "❄️"],
    ["royal", "Королевская", "👑"],
  ];
  const EFFECTS = [
    ["none", "Без эффекта", "◯"],
    ["redjohn", "Кровавый Джон", "🩸"],
    ["matrix", "Матрица", "💚"],
    ["sakura", "Сакура", "🌸"],
    ["fire", "Пламя", "🔥"],
    ["snow", "Снег", "❄️"],
    ["stars", "Звёзды", "✨"],
    ["neon", "Неон", "⚡"],
    ["horror", "Хоррор", "👁️"],
    ["hearts", "Сердца", "💖"],
    ["confetti", "Конфетти", "🎉"],
  ];
  const BADGES = [
    "",
    "🩸",
    "🎩",
    "🎮",
    "📺",
    "🃏",
    "👑",
    "⚡",
    "🔥",
    "❄️",
    "🌌",
    "💀",
    "🦇",
    "🎭",
    "🦊",
    "🐺",
    "🥷",
    "🤖",
    "💯",
    "🌟",
    "🌸",
    "😊",
    "🛡️",
  ];
  const THEMES = [
    ["classic", "Классика", "linear-gradient(135deg,#a58aeb,#e9dcff)"],
    ["redjohn", "Кровавый Джон", "linear-gradient(135deg,#ff1744,#250208 75%)"],
    ["cyberpunk", "Киберпанк", "linear-gradient(135deg,#00e5ff,#7c4dff)"],
    ["sakura", "Сакура", "linear-gradient(135deg,#ff6ec7,#b266ff)"],
  ];
  const PACKS = [
    {
      id: "gamer",
      name: "Геймер",
      emoji: "🎮",
      frame: "gamer",
      effect: "neon",
      badge: "🎮",
      theme: "cyberpunk",
    },
    {
      id: "joker",
      name: "Джокер",
      emoji: "🃏",
      frame: "joker",
      effect: "confetti",
      badge: "🃏",
      theme: "classic",
    },
    {
      id: "gothic",
      name: "Готика",
      emoji: "🦇",
      frame: "gothic",
      effect: "horror",
      badge: "🦇",
      theme: "redjohn",
    },
    {
      id: "horror",
      name: "Хоррор",
      emoji: "💀",
      frame: "horror",
      effect: "horror",
      badge: "💀",
      theme: "redjohn",
    },
    {
      id: "space",
      name: "Космос",
      emoji: "🌌",
      frame: "space",
      effect: "stars",
      badge: "🌌",
      theme: "cyberpunk",
    },
    {
      id: "anime",
      name: "Аниме",
      emoji: "🌸",
      frame: "anime",
      effect: "sakura",
      badge: "🌸",
      theme: "sakura",
    },
    {
      id: "neon",
      name: "Неон",
      emoji: "⚡",
      frame: "neon",
      effect: "neon",
      badge: "⚡",
      theme: "cyberpunk",
    },
    {
      id: "fire",
      name: "Огонь",
      emoji: "🔥",
      frame: "fire",
      effect: "fire",
      badge: "🔥",
      theme: "redjohn",
    },
    {
      id: "ice",
      name: "Лёд",
      emoji: "❄️",
      frame: "ice",
      effect: "snow",
      badge: "❄️",
      theme: "cyberpunk",
    },
    {
      id: "royal",
      name: "Королевская",
      emoji: "👑",
      frame: "royal",
      effect: "confetti",
      badge: "👑",
      theme: "classic",
    },
    {
      id: "cinema",
      name: "Кино",
      emoji: "🎬",
      frame: "cinema",
      effect: "stars",
      badge: "📺",
      theme: "classic",
    },
    {
      id: "matrix",
      name: "Матрица",
      emoji: "🤖",
      frame: "neon",
      effect: "matrix",
      badge: "🤖",
      theme: "cyberpunk",
    },
  ];
  const EMOJIS =
    "😊 😂 😍 🥰 😎 🤗 🤔 😅 🙃 😉 😁 😭 😡 🥳 🤩 😴 🤯 🥺 😇 🤠 👻 🤖 🎃 ❤️ 💜 💖 🔥 ✨ 🌟 ⚡ 🎉 🎊 👍 👎 👏 🙏 🤝 💪 ✌️ 🤞 👀 🧠 🩸 🎩 🎮 🎬 🃏 🦇 🌌 🌸 💀 ❄️ 👑 🦊 🐺 🥷 💯 🎵 🎧 🍕 🍔 🍟 🍩 🍓 ☕ 🍵 🚀 ✈️ 🏆 ⚽ 🏀 🎁 💐 🌈 🌙 ☀️ 🐱 🐶 🦄 🐼".split(
      " ",
    );
  const GROUP_ICONS = [
    "😊",
    "🔥",
    "💜",
    "🚀",
    "🎮",
    "🎬",
    "🎵",
    "⚽",
    "🍕",
    "🐺",
    "🌸",
    "👑",
  ];

  const state = {
    token: native
      ? nativeCall("getToken") || storage.get("smile-token")
      : storage.get("smile-token"),
    me: null,
    socket: null,
    connected: false,
    chats: [],
    activeChatId: null,
    messages: new Map(),
    members: new Map(),
    users: new Map(),
    typing: new Map(),
    authMode: "login",
    sideTab: "chats",
    groupIcon: "😊",
    stats: null,
    theme: storage.get("smile-theme") || "classic",
    profileEffectTimer: null,
    pendingNativeInvites: [],
    lastTypingSent: 0,
    profileUser: null,
    passwordForced: false,
    passwordChangePending: false,
    revoking: false,
    announcement: null,
    adminTab: "overview",
    adminData: null,
    adminUsers: [],
    adminAudit: [],
    pendingModeration: null,
  };
  if (state.token) storage.set("smile-token", state.token);

  const Sound = {
    ctx: null,
    ringTimer: null,
    ensure() {
      if (!this.ctx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) this.ctx = new AudioContext();
      }
      if (this.ctx?.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    note(freq, at = 0, length = 0.14, volume = 0.045, type = "sine") {
      const ctx = this.ensure();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime + at);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + at);
      gain.gain.exponentialRampToValueAtTime(
        volume,
        ctx.currentTime + at + 0.018,
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        ctx.currentTime + at + length,
      );
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + at);
      osc.stop(ctx.currentTime + at + length + 0.02);
    },
    ping() {
      this.note(740, 0, 0.12, 0.035);
      this.note(1040, 0.09, 0.18, 0.025);
    },
    startRing(kind) {
      this.stopRing();
      const play = () => {
        if (kind === "incoming") {
          this.note(659, 0, 0.18, 0.04, "triangle");
          this.note(784, 0.2, 0.18, 0.04, "triangle");
          this.note(988, 0.4, 0.3, 0.045, "triangle");
          this.note(784, 0.76, 0.22, 0.035, "triangle");
        } else {
          this.note(425, 0, 0.85, 0.035, "sine");
        }
      };
      play();
      this.ringTimer = setInterval(play, kind === "incoming" ? 1900 : 3100);
    },
    stopRing() {
      clearInterval(this.ringTimer);
      this.ringTimer = null;
    },
  };

  function clearToasts() {
    $("#toastStack").replaceChildren();
  }

  function toast(text, kind = "") {
    if (native && kind === "error" && document.hidden)
      nativeCall("toast", String(text));
    const node = document.createElement("div");
    node.className = `toast ${kind}`;
    node.textContent = text;
    const stack = $("#toastStack");
    while (stack.children.length >= 2) stack.firstElementChild.remove();
    stack.append(node);
    setTimeout(
      () => {
        node.classList.add("out");
        setTimeout(() => node.remove(), 260);
      },
      kind === "error" ? 4700 : 2900,
    );
  }

  async function api(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (state.token) headers.Authorization = `Bearer ${state.token}`;
    let body = options.body;
    if (body && !(body instanceof FormData) && typeof body !== "string") {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    }
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      options.timeout || 20000,
    );
    try {
      const response = await fetch(path, {
        ...options,
        headers,
        body,
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(data.error || "Сервер временно недоступен");
        error.status = response.status;
        error.code = data.code || "";
        if (error.code === "PASSWORD_CHANGE_REQUIRED") openPasswordModal(true);
        const authRoute = ["/api/login", "/api/register", "/api/account/password", "/api/owner/bootstrap"].includes(path);
        if (state.me && !authRoute && (response.status === 401 || error.code === "ACCOUNT_BLOCKED")) {
          handleAuthRevoked(error.message);
        }
        throw error;
      }
      return data;
    } catch (error) {
      if (error.name === "AbortError")
        throw new Error(
          "Сервер долго отвечает. Если он спал — попробуй ещё раз через полминуты.",
        );
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  function uploadFile(file, onProgress) {
    return new Promise((resolve, reject) => {
      if (file.size > 200 * 1024 * 1024)
        return reject(new Error("Файл больше 200 МБ"));
      const form = new FormData();
      form.append("file", file, file.name || "smile-file");
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/upload");
      xhr.timeout = 10 * 60 * 1000;
      xhr.setRequestHeader("Authorization", `Bearer ${state.token}`);
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress)
          onProgress(event.loaded / event.total);
      };
      xhr.onload = () => {
        let data = {};
        try {
          data = JSON.parse(xhr.responseText);
        } catch {}
        if (xhr.status >= 200 && xhr.status < 300) return resolve(data);
        const error = new Error(data.error || "Не удалось загрузить файл");
        error.status = xhr.status;
        error.code = data.code || "";
        if (state.me && (xhr.status === 401 || error.code === "ACCOUNT_BLOCKED")) handleAuthRevoked(error.message);
        if (error.code === "PASSWORD_CHANGE_REQUIRED") openPasswordModal(true);
        reject(error);
      };
      xhr.onerror = () =>
        reject(new Error("Потерялась связь во время загрузки"));
      xhr.ontimeout = () =>
        reject(new Error("Загрузка заняла слишком много времени"));
      xhr.send(form);
    });
  }

  function socketEmit(event, payload, timeout = 9000) {
    return new Promise((resolve, reject) => {
      if (!state.socket?.connected)
        return reject(
          new Error("Нет связи. Сообщение можно отправить после подключения."),
        );
      let done = false;
      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          reject(new Error("Сервер не ответил. Проверь связь."));
        }
      }, timeout);
      state.socket.emit(event, payload, (response) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (response?.ok === false)
          reject(new Error(response.error || "Не получилось"));
        else resolve(response || {});
      });
    });
  }

  let redJohnSerial = 0;
  function bloodyJohnSvg(className = "", label = "") {
    const uid = `rj${++redJohnSerial}`;
    const accessible = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"';
    return `<svg class="bloody-john-svg ${esc(className)}" viewBox="0 0 120 120" ${accessible}>
      ${label ? `<title>${esc(label)}</title>` : ""}
      <defs>
        <radialGradient id="${uid}-bg" cx="38%" cy="28%" r="76%"><stop offset="0" stop-color="#4b0a1b"/><stop offset="0.56" stop-color="#21050e"/><stop offset="1" stop-color="#0b0207"/></radialGradient>
        <linearGradient id="${uid}-line" x1="20" y1="25" x2="98" y2="96" gradientUnits="userSpaceOnUse"><stop stop-color="#ff7691"/><stop offset="0.38" stop-color="#ff2b56"/><stop offset="1" stop-color="#b60830"/></linearGradient>
        <filter id="${uid}-glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.2" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <circle cx="60" cy="60" r="49" fill="url(#${uid}-bg)" stroke="#7e102a" stroke-width="1.5"/>
      <path d="M18 52C20 28 39 12 62 12c25 0 44 17 46 42M105 70c-5 22-23 37-46 37-21 0-38-13-44-32" fill="none" stroke="url(#${uid}-line)" stroke-width="2.6" stroke-linecap="round" opacity=".72"/>
      <path d="M28 31c12-12 32-17 48-12" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".09"/>
      <g fill="none" stroke="url(#${uid}-line)" stroke-linecap="round" filter="url(#${uid}-glow)">
        <path d="M33 45c5-6 12-6 18 0" stroke-width="5"/>
        <path d="M69 45c5-6 12-6 18 0" stroke-width="5"/>
        <path d="M29 62c10 24 42 37 63-3" stroke-width="6.2"/>
      </g>
      <path d="M90 63c2 7 1 13 2 18 .7 4 5 4 5.5 0 .5-5-2-12-3-18z" fill="#e71645" filter="url(#${uid}-glow)"/>
      <circle cx="95" cy="86" r="2.8" fill="#ff315d"/>
      <path d="M38 69c10 11 27 15 40 5" fill="none" stroke="#ffb0c0" stroke-width="1.7" stroke-linecap="round" opacity=".35"/>
      <circle cx="24" cy="77" r="2" fill="#ff315d" opacity=".7"/>
    </svg>`;
  }
  function isRedJohn(user) { return user?.frame === "redjohn" || user?.effect === "redjohn"; }
  function redJohnShowcaseHtml() {
    return `<div class="redjohn-showcase"><div class="rj-showcase-face">${bloodyJohnSvg("", "Улыбка Кровавого Джона")}</div><div class="rj-showcase-copy"><span>ФИРМЕННАЯ УЛЫБКА</span><b>Кровавый Джон</b><small>Улыбка, которую невозможно забыть. Декорация активна.</small></div></div>`;
  }
  function displayName(user) { return String(user?.displayName || user?.nick || "Друг"); }
  function formatElapsed(seconds) {
    const value = Math.max(0, Math.floor(Number(seconds) || 0));
    return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
  }
  function formatBytes(bytes) {
    const value = Math.max(0, Number(bytes) || 0);
    if (value < 1024) return `${value} Б`;
    if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} КБ`;
    if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} МБ`;
    return `${(value / 1024 ** 3).toFixed(2)} ГБ`;
  }
  function formatDateTime(value) {
    if (!value) return "ещё не было";
    return new Date(value).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  }
  function profileAvatarButton(user, size = 46, showOnline = false, online = false) {
    if (!user?.nick) return avatarHtml(user, size, showOnline, online);
    return `<button type="button" class="avatar-hit" data-profile-nick="${esc(user.nick)}" aria-label="Профиль ${esc(displayName(user))}">${avatarHtml(user, size, showOnline, online)}</button>`;
  }

  function applyTheme(theme) {
    if (!THEMES.some(([id]) => id === theme)) theme = "classic";
    state.theme = theme;
    document.body.className = `theme-${theme}`;
    storage.set("smile-theme", theme);
    const colors = {
      classic: "#eae8f3",
      redjohn: "#080304",
      cyberpunk: "#e7eef4",
      sakura: "#f4e9f1",
    };
    $('meta[name="theme-color"]')?.setAttribute("content", colors[theme]);
    nativeCall("applyTheme", theme);
  }

  function linkify(text) {
    const source = String(text || "");
    const re = /https?:\/\/[^\s<>"']+/gi;
    let result = "",
      last = 0,
      match;
    while ((match = re.exec(source))) {
      let raw = match[0];
      const trailing = raw.match(/[.,!?;:)\]]+$/)?.[0] || "";
      raw = raw.slice(0, raw.length - trailing.length);
      result += esc(source.slice(last, match.index));
      try {
        const url = new URL(raw);
        result += `<a href="${esc(url.href)}" target="_blank" rel="noopener noreferrer">${esc(raw)}</a>${esc(trailing)}`;
      } catch {
        result += esc(raw + trailing);
      }
      last = match.index + match[0].length;
    }
    return result + esc(source.slice(last));
  }

  function validFrame(frame) {
    return FRAMES.some(([id]) => id === frame) ? frame : "none";
  }
  function colorIndex(value) {
    let hash = 0;
    for (const ch of String(value || "?"))
      hash = ((hash << 5) - hash + ch.codePointAt(0)) | 0;
    return Math.abs(hash) % AVATAR_COLORS.length;
  }
  function avatarInitial(nick) {
    const value = String(nick || "?").trim();
    const parts = value.split(/[_\-.]+/).filter(Boolean);
    if (parts.length > 1 && [...parts[0]].length && [...parts[1]].length)
      return `${[...parts[0]][0]}${[...parts[1]][0]}`.toUpperCase();
    return ([...value][0] || "?").toUpperCase();
  }
  function avatarVars(value) {
    const [bg, fg] = AVATAR_COLORS[colorIndex(value)];
    return `--avatar-bg:${bg};--avatar-fg:${fg};`;
  }
  function avatarHtml(user, size = 48, showOnline = false, online = false) {
    if (!user)
      return `<span class="avatar frame-none" style="--size:${size}px;--avatar-bg:#e9dcff;--avatar-fg:#8a68bb">?</span>`;
    const image = /^\/uploads\//.test(user.avatar || "")
      ? `background-image:url('${esc(user.avatar)}')`
      : "";
    const initial = avatarInitial(displayName(user));
    return `<span class="avatar frame-${validFrame(user.frame)} ${image ? "has-image" : ""}" style="--size:${size}px;${avatarVars(user.nick)}${image}">${esc(initial)}${showOnline ? `<i class="online-dot ${online ? "on" : ""}"></i>` : ""}</span>`;
  }

  function groupAvatar(chat, size = 48) {
    return `<span class="avatar frame-none" style="--size:${size}px;${avatarVars(chat.name)}font-size:${Math.round(size * 0.43)}px">${esc(chat.icon || "😊")}</span>`;
  }

  function formatTime(ts) {
    const date = new Date(ts);
    const now = new Date();
    if (date.toDateString() === now.toDateString())
      return date.toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
      });
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) return "вчера";
    return date.toLocaleDateString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
    });
  }

  function formatDuration(seconds) {
    const value = Math.max(0, Math.round(Number(seconds) || 0));
    return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
  }

  function rememberUser(user) {
    if (user?.nick)
      state.users.set(lower(user.nick), {
        ...state.users.get(lower(user.nick)),
        ...user,
      });
    return user;
  }
  function getUser(nick) {
    return state.users.get(lower(nick));
  }
  function activeChat() {
    return state.chats.find((chat) => chat.id === state.activeChatId);
  }
  function chatPeer(chat) {
    return chat?.type === "dm" ? getUser(chat.peer?.nick) || chat.peer : null;
  }
  function chatName(chat) {
    const peer = chatPeer(chat);
    return chat.type === "group" ? chat.name : displayName(peer);
  }

  function previewText(chat) {
    const message = chat.last;
    if (!message)
      return chat.type === "group"
        ? `${chat.members.length} участников • напиши первым`
        : "Можно знакомиться — напиши первым 👋";
    if (message.type === "system") return message.text;
    const prefix =
      lower(message.from) === lower(state.me?.nick)
        ? "Вы: "
        : chat.type === "group"
          ? `${message.from}: `
          : "";
    const labels = {
      photo: "📷 Фото",
      video: "🎬 Видео",
      round: "🎥 Видеокружок",
      voice: `🎙 Голосовое${message.dur ? ` · ${formatDuration(message.dur)}` : ""}`,
      audio: "🎵 Аудио",
      file: `📎 ${message.fileName || "Файл"}`,
    };
    return (
      prefix +
      (message.type === "text"
        ? message.text
        : labels[message.type] || message.text || "Сообщение")
    );
  }

  function renderSidebar() {
    if (!state.me) return;
    const query = lower($("#chatSearch").value);
    const sorted = [...state.chats].sort(
      (a, b) => (b.last?.ts || b.createdAt) - (a.last?.ts || a.createdAt),
    );
    const filtered = sorted.filter(
      (chat) =>
        !query ||
        `${chatName(chat)} ${chatPeer(chat)?.nick || ""} ${chat.last?.text || ""}`
          .toLocaleLowerCase("ru-RU")
          .includes(query),
    );
    $("#chatList").innerHTML = filtered.length
      ? filtered
          .map((chat, index) => {
            const peer = chatPeer(chat);
            return `<article class="chat-item ${chat.id === state.activeChatId ? "active" : ""}" data-chat-id="${esc(chat.id)}" style="animation-delay:${Math.min(index * 25, 200)}ms">
        ${chat.type === "group" ? groupAvatar(chat, 46) : profileAvatarButton(peer, 46, true, chat.online)}
        <div class="chat-copy"><div class="chat-row"><span class="chat-name">${esc(chatName(chat))}${peer?.badge ? ` ${esc(peer.badge)}` : ""}</span><time class="chat-time">${chat.last ? formatTime(chat.last.ts) : ""}</time></div>
        <div class="chat-preview"><span>${esc(previewText(chat))}</span>${chat.unread ? `<b class="unread-badge">${chat.unread > 99 ? "99+" : chat.unread}</b>` : ""}</div></div></article>`;
          })
          .join("")
      : `<div class="empty-list"><span>${query ? "⌕" : "☺"}</span>${query ? "Чаты не найдены" : "Здесь появятся твои чаты.<br>Нажми <b>＋</b> и введи ник друга!"}</div>`;

    const friends = sorted.filter(
      (chat) =>
        chat.type === "dm" && (!query || lower(chatName(chat)).includes(query)),
    );
    $("#friendList").innerHTML = friends.length
      ? friends
          .map((chat) => {
            const peer = chatPeer(chat);
            return `<article class="chat-item" data-chat-id="${esc(chat.id)}">${profileAvatarButton(peer, 46, true, chat.online)}<div class="chat-copy"><div class="chat-row"><span class="chat-name">${esc(displayName(peer))} ${esc(peer?.badge || "")}</span><button class="icon-btn mini" data-profile-nick="${esc(peer?.nick || "")}" title="Профиль">ⓘ</button></div><div class="chat-preview"><span>${chat.online ? "● в сети" : esc(peer?.status || "не в сети")}</span></div></div></article>`;
          })
          .join("")
      : `<div class="empty-list"><span>${query ? "⌕" : "☺"}</span>${query ? "Друзья не найдены" : "Добавь первого друга по нику —<br>подтверждение не нужно."}</div>`;

    $("#headerAvatar").innerHTML = avatarHtml(state.me, 40);
    $("#sidebarNick").innerHTML =
      `${esc(displayName(state.me))}${state.me.role === "owner" ? " 🛡️" : state.me.badge ? ` ${esc(state.me.badge)}` : ""}`;
    $("#adminRailBtn").hidden = state.me.role !== "owner";
    $("#sidebarHandle").textContent = `@${state.me.nick}`;
    renderCalls(friends);
    renderMore();
    updateUnread();
  }

  function renderCalls(friends) {
    $("#callList").innerHTML = friends.length
      ? friends
          .map((chat) => {
            const peer = chatPeer(chat);
            return `<article class="chat-item call-item" data-chat-id="${esc(chat.id)}">
        ${profileAvatarButton(peer, 46, true, chat.online)}
        <div class="chat-copy"><div class="chat-row"><span class="chat-name">${esc(displayName(peer))} ${esc(peer?.badge || "")}</span></div><div class="chat-preview"><span>${chat.online ? "● в сети" : "не в сети"}</span></div></div>
        <div class="call-list-actions"><button class="icon-btn" type="button" data-call-chat="${esc(chat.id)}" data-call-video="false" title="Аудиозвонок" aria-label="Позвонить ${esc(peer?.nick || "")}">☎</button><button class="icon-btn" type="button" data-call-chat="${esc(chat.id)}" data-call-video="true" title="Видеозвонок" aria-label="Видеозвонок ${esc(peer?.nick || "")}">▣</button></div>
      </article>`;
          })
          .join("")
      : lower($("#chatSearch").value)
        ? `<div class="empty-list"><span>⌕</span>Друзья не найдены</div>`
        : `<div class="empty-list"><span>☎</span>Здесь появятся друзья для звонка.<br><button class="secondary-btn inline-empty-action" data-action="add-friend">＋ Добавить друга</button></div>`;
  }

  function renderMore() {
    if (!state.me) return;
    const stats = state.stats;
    $("#moreContent").innerHTML =
      `<div class="more-profile">${profileAvatarButton(state.me, 82)}<h3>${esc(displayName(state.me))} ${state.me.role === "owner" ? "🛡️" : esc(state.me.badge || "")}</h3><p>@${esc(state.me.nick)}</p><p>${esc(state.me.status || "Без статуса")}</p></div>
      ${stats ? `<div class="stats-row"><div class="stat-box"><b>${stats.users}</b><small>людей</small></div><div class="stat-box"><b>${stats.chats}</b><small>чатов</small></div><div class="stat-box"><b>${stats.messages}</b><small>сообщений</small></div></div>` : ""}
      <div class="more-actions">
        <button class="more-action" data-action="edit-profile"><span>✏️</span><div><b>Редактировать профиль</b><small>Имя, «о себе», аватар и баннер</small></div>›</button>
        <button class="more-action" data-action="decorations"><span>✨</span><div><b>Украшения и темы</b><small>Рамки, эффекты, значки и Bloody John</small></div>›</button>
        <button class="more-action" data-action="own-profile"><span>😎</span><div><b>Мой профиль</b><small>Как меня видят друзья</small></div>›</button>
        ${state.me.role === "owner" ? `<button class="more-action" data-action="admin"><span>🛡️</span><div><b>Панель владельца</b><small>Пользователи, Drive, объявления и аудит</small></div>›</button>` : ""}
        <button class="more-action" data-action="new-group"><span>👥</span><div><b>Собрать группу</b><small>До 10 своих людей</small></div>›</button>
        ${!native && "Notification" in window && Notification.permission !== "granted" ? `<button class="more-action" data-action="notifications"><span>🔔</span><div><b>Включить уведомления</b><small>Чтобы не пропускать сообщения</small></div>›</button>` : ""}
        <button class="more-action" data-action="copy-invite"><span>💌</span><div><b>Позвать друзей</b><small>Скопировать ссылку на Smile</small></div>›</button>
        <button class="more-action" data-action="change-password"><span>🔐</span><div><b>Сменить пароль</b><small>Другие устройства будут отключены</small></div>›</button>
        <button class="more-action danger" data-action="logout"><span>🚪</span><div><b>Выйти из аккаунта</b><small>Вход не слетает сам — только по этой кнопке</small></div></button>
      </div>
      ${native ? `<div class="tip-card">🔋 <b>Чтобы пули приходили всегда:</b> открой настройки Smile на телефоне → «Батарея» → выбери «Без ограничений». Разреши уведомления, камеру и микрофон.</div>` : ""}
      <p class="muted" style="text-align:center;font-size:10px;margin-top:16px">Smile 1.2 • сделано с улыбкой 😊</p>`;
  }

  function updateUnread() {
    const count = state.chats.reduce(
      (sum, chat) => sum + (chat.unread || 0),
      0,
    );
    const badge = $("#navUnread");
    badge.hidden = !count;
    badge.textContent = count > 99 ? "99+" : String(count);
    document.title = count
      ? `(${count}) Smile — новые сообщения`
      : "Smile — мессенджер";
  }

  async function loadChats() {
    const { chats } = await api("/api/chats");
    for (const chat of chats) if (chat.peer) rememberUser(chat.peer);
    if (state.activeChatId) {
      const currentNew = chats.find((chat) => chat.id === state.activeChatId);
      if (
        currentNew &&
        !document.hidden &&
        ($("#appView").classList.contains("chat-open") ||
          window.innerWidth > MOBILE_WIDTH)
      )
        currentNew.unread = 0;
    }
    state.chats = chats;
    renderSidebar();
    if (state.activeChatId) renderChatHeader();
  }

  function openInitialDesktopChat() {
    if (
      !state.me ||
      state.activeChatId ||
      window.innerWidth <= MOBILE_WIDTH ||
      !state.chats.length
    )
      return Promise.resolve();
    const lastId = storage.get(`smile-last-chat:${lower(state.me.nick)}`);
    const chat =
      state.chats.find((item) => item.id === lastId) || state.chats[0];
    return openChat(chat.id);
  }

  function setConnection(status) {
    const label = $("#connectionLabel");
    if (status === "online") {
      label.innerHTML = '<i class="status-dot online"></i> на связи';
      label.title = "Smile на связи";
    } else if (status === "offline") {
      label.innerHTML = '<i class="status-dot offline"></i> нет связи';
      label.title = "Нет связи — переподключаемся";
    } else {
      label.innerHTML = '<i class="status-dot"></i> подключаем…';
      label.title = "Подключаем…";
    }
  }

  function connectSocket() {
    if (state.me?.mustChangePassword) return;
    if (state.socket) state.socket.disconnect();
    setConnection("connecting");
    const socket = io({
      auth: { token: state.token },
      reconnection: true,
      reconnectionDelay: 700,
      reconnectionDelayMax: 6000,
    });
    state.socket = socket;
    socket.on("connect", async () => {
      state.connected = true;
      setConnection("online");
      try {
        await loadChats();
        await syncActiveChat();
      } catch {}
    });
    socket.on("disconnect", () => {
      state.connected = false;
      setConnection("offline");
    });
    socket.on("connect_error", (error) => {
      state.connected = false;
      setConnection("offline");
      if (["unauthorized", "account_blocked"].includes(error?.message)) handleAuthRevoked("Сессия завершена. Войди в Smile снова.");
      else if (error?.message === "password_change_required") openPasswordModal(true);
    });
    socket.on("auth:revoked", ({ reason } = {}) => {
      if (reason === "password_changed" && state.passwordChangePending) {
        state.socket?.disconnect();
        return;
      }
      const messages = {
        account_blocked: "Аккаунт заблокирован владельцем Smile.",
        password_reset: "Владелец сбросил пароль. Войди с временным паролем.",
        sessions_revoked: "Все сессии этого аккаунта были завершены.",
        password_changed: "Пароль изменён. Войди с новым паролем.",
      };
      handleAuthRevoked(messages[reason] || "Сессия завершена. Войди снова.");
    });
    socket.on("announcement", ({ announcement }) => showAnnouncement(announcement));
    socket.on("msg:new", ({ chatId, message }) =>
      handleNewMessage(chatId, message),
    );
    socket.on("msg:read", handleRead);
    socket.on("typing", handleTyping);
    socket.on("chat:new", async (chat) => {
      if (chat.peer) rememberUser(chat.peer);
      const index = state.chats.findIndex((item) => item.id === chat.id);
      if (index >= 0) state.chats[index] = chat;
      else state.chats.unshift(chat);
      renderSidebar();
    });
    socket.on("friend:added", ({ user }) => {
      rememberUser(user);
      loadChats().catch(() => {});
      if (!document.hidden)
        toast(`Теперь вы с ${user.nick} в общем чате 😊`, "success");
    });
    socket.on("presence", ({ nick, online }) => {
      const user = getUser(nick);
      if (user) user.online = online;
      for (const chat of state.chats)
        if (chat.peer && lower(chat.peer.nick) === lower(nick))
          chat.online = online;
      renderSidebar();
      if (activeChat()?.peer && lower(activeChat().peer.nick) === lower(nick))
        renderChatHeader();
      if (
        !$("#profileModal").hidden &&
        lower($("#profileNick").dataset.nick) === lower(nick)
      ) {
        $("#profilePresence").textContent = online
          ? "● сейчас в сети"
          : "не в сети";
        $("#profilePresence").style.color = online
          ? "var(--ok)"
          : "var(--muted)";
        $("#profileOnlineDot").classList.toggle("online", Boolean(online));
      }
    });
    socket.on("profile:update", (user) => {
      rememberUser(user);
      if (lower(user.nick) === lower(state.me?.nick)) state.me = { ...user, mustChangePassword: Boolean(state.me.mustChangePassword) };
      for (const chat of state.chats)
        if (chat.peer && lower(chat.peer.nick) === lower(user.nick))
          chat.peer = user;
      renderSidebar();
      if (
        activeChat()?.peer &&
        lower(activeChat().peer.nick) === lower(user.nick)
      )
        renderChatHeader();
      if (
        !$("#profileModal").hidden &&
        lower($("#profileNick").dataset.nick) === lower(user.nick)
      )
        fillProfile(user, {
          online: getUser(user.nick)?.online,
          isFriend: true,
        });
    });
    socket.on("call:invite", handleIncomingCall);
    socket.on("call:accept", handleCallAccept);
    socket.on("call:reject", (data) => {
      if (currentCall?.id === data.callId) {
        toast("Звонок отклонён");
        finishCall(false);
      }
    });
    socket.on("call:end", (data) => {
      if (currentCall?.id === data.callId) {
        toast("Звонок завершён");
        finishCall(false);
      }
    });
    socket.on("call:offer", handleCallOffer);
    socket.on("call:answer", handleCallAnswer);
    socket.on("call:ice", handleCallIce);
    socket.on("call:media", handleCallMedia);
  }

  function renderChatHeader() {
    const chat = activeChat();
    if (!chat) return;
    const peer = chatPeer(chat);
    $("#chatAvatar").innerHTML =
      chat.type === "group"
        ? groupAvatar(chat, 42)
        : avatarHtml(peer, 42, true, chat.online);
    $("#chatTitle").innerHTML =
      `${esc(chatName(chat))}${peer?.badge ? ` ${esc(peer.badge)}` : ""}`;
    const typing = state.typing.get(chat.id);
    if (typing?.names.size) {
      $("#chatStatus").textContent =
        `${[...typing.names].join(", ")} печатает…`;
      $("#chatStatus").className = "online";
    } else if (chat.type === "group") {
      $("#chatStatus").textContent =
        `${chat.members.length} участников: ${chat.members.slice(0, 4).join(", ")}${chat.members.length > 4 ? "…" : ""}`;
      $("#chatStatus").className = "";
    } else {
      $("#chatStatus").textContent = chat.online ? "● в сети" : "не в сети";
      $("#chatStatus").className = chat.online ? "online" : "";
    }
    $("#audioCallBtn").hidden = chat.type !== "dm";
    $("#videoCallBtn").hidden = chat.type !== "dm";
  }

  async function openChat(chatId) {
    if (voice.current?.sending && voice.current.chatId !== chatId) return toast("Дождись отправки голосового");
    if (voice.current && voice.current.chatId !== chatId) {
      cancelVoice();
      toast("Запись голосового отменена — чат изменён");
    }
    let chat = state.chats.find((item) => item.id === chatId);
    if (!chat) {
      try {
        await loadChats();
        chat = state.chats.find((item) => item.id === chatId);
      } catch {}
    }
    if (!chat) return toast("Этот чат больше недоступен", "error");
    state.activeChatId = chatId;
    storage.set(`smile-last-chat:${lower(state.me.nick)}`, chatId);
    chat.unread = 0;
    $("#emptyChat").hidden = true;
    $("#activeChat").hidden = false;
    $("#appView").classList.add("chat-open");
    $("#emojiPanel").hidden = true;
    pauseOtherPlayback();
    $("#messages").innerHTML =
      '<div class="empty-list chat-loading"><span>😊</span>Загружаю переписку…</div>';
    renderChatHeader();
    renderSidebar();
    updateComposerMode();
    if (window.innerWidth > MOBILE_WIDTH)
      $("#messageInput").focus({ preventScroll: true });
    try {
      const data = await api(`/api/messages/${encodeURIComponent(chatId)}`);
      if (state.activeChatId !== chatId) return;
      data.members.forEach(rememberUser);
      state.members.set(chatId, data.members);
      state.messages.set(chatId, data.messages);
      renderMessages();
      markActiveRead();
    } catch (error) {
      if (state.activeChatId === chatId)
        $("#messages").innerHTML =
          `<div class="empty-list"><span>📡</span>${esc(error.message)}<br><button class="secondary-btn" style="margin-top:12px" onclick="window.smileOpenChat('${esc(chatId)}')">Повторить</button></div>`;
    }
  }

  async function syncActiveChat() {
    const chat = activeChat();
    if (!chat || document.hidden) return;
    const list = state.messages.get(chat.id) || [];
    const after = list.length ? list[list.length - 1].ts : 0;
    try {
      const data = await api(
        `/api/messages/${encodeURIComponent(chat.id)}?after=${after}`,
      );
      data.members.forEach(rememberUser);
      state.members.set(chat.id, data.members);
      if (!after && data.messages.length) {
        state.messages.set(chat.id, data.messages);
        renderMessages();
      } else
        for (const message of data.messages)
          upsertActiveMessage(chat.id, message);
      if (data.messages.length) markActiveRead();
    } catch {}
  }

  function senderColor(nick) {
    if (state.theme === "redjohn") {
      let hash = 0;
      for (const ch of nick)
        hash = ((hash << 5) - hash + ch.codePointAt(0)) | 0;
      return `hsl(${Math.abs(hash) % 360} 82% 72%)`;
    }
    return AVATAR_COLORS[colorIndex(nick)][1];
  }

  function readState(message, chat) {
    if (
      lower(message.from) !== lower(state.me.nick) ||
      message.type === "system"
    )
      return "";
    const others = (chat?.members || []).filter(
      (nick) => lower(nick) !== lower(state.me.nick),
    );
    const readers = new Set((message.readBy || []).map(lower));
    const allRead =
      others.length > 0 && others.every((nick) => readers.has(lower(nick)));
    return `<span class="ticks ${allRead ? "read" : ""}" title="${allRead ? "Прочитано" : "Доставлено"}">${allRead ? "✓✓" : "✓"}</span>`;
  }

  function messageMeta(message, chat) {
    return `<span class="message-meta">${formatTime(message.ts)} ${readState(message, chat)}</span>`;
  }

  const VOICE_PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.3v13.4c0 .8.9 1.3 1.6.9l10-6.7c.6-.4.6-1.4 0-1.8l-10-6.7C8.9 4 8 4.5 8 5.3z"/></svg>';
  const VOICE_PAUSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/></svg>';

  function waveformFor(message, count = 36) {
    const source = Array.isArray(message.wave) ? message.wave.map(Number).filter(Number.isFinite) : [];
    if (source.length) {
      return Array.from({ length: count }, (_, index) => {
        const start = Math.floor((index * source.length) / count);
        const end = Math.max(start + 1, Math.floor(((index + 1) * source.length) / count));
        const slice = source.slice(start, end);
        const peak = Math.max(...slice, 0);
        return Math.max(0.12, Math.min(1, peak));
      });
    }
    let seed = 2166136261;
    for (const ch of String(message.id || message.ts || "smile")) seed = Math.imul(seed ^ ch.codePointAt(0), 16777619);
    return Array.from({ length: count }, (_, index) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const envelope = 0.65 + Math.sin(index * 0.47) * 0.2;
      return Math.max(0.15, Math.min(0.96, (0.25 + (seed / 4294967296) * 0.72) * envelope));
    });
  }

  function voiceBubbleHtml(message, sender, meta, caption) {
    const safeUrl = esc(message.file || "");
    const duration = Math.max(0, Number(message.dur) || 0);
    const bars = waveformFor(message).map((level) => `<i style="--level:${level.toFixed(2)}"></i>`).join("");
    const fileLabel = message.type === "audio" && message.fileName ? `<div class="voice-file-name">${esc(message.fileName)}</div>` : "";
    return `<div class="bubble voice-bubble"><div class="voice-player" data-voice-player data-duration="${duration}">
      <audio preload="metadata" src="${safeUrl}"></audio>
      <button class="voice-play" type="button" data-voice-toggle aria-label="Слушать голосовое">${VOICE_PLAY_ICON}</button>
      <div class="voice-track"><div class="voice-wave" aria-hidden="true">${bars}</div><input class="voice-seek" type="range" min="0" max="1000" value="0" aria-label="Позиция голосового" /><div class="voice-info"><span class="voice-time">${formatDuration(duration)}</span><button class="voice-speed" type="button" data-voice-speed aria-label="Скорость воспроизведения">1×</button></div></div>
      <span class="voice-avatar-mini">${avatarHtml(sender, 34)}<i>🎙</i></span>
    </div>${fileLabel}${caption}${meta}</div>`;
  }

  function pauseOtherPlayback(except = null) {
    $$(".voice-player audio, .round-wrap video").forEach((media) => {
      if (media !== except && !media.paused) media.pause();
    });
  }

  function updateVoicePlayer(player, ended = false) {
    const audio = $("audio", player);
    const declared = Number(player.dataset.duration) || 0;
    const actual = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : declared;
    const current = ended ? 0 : audio.currentTime || 0;
    const ratio = actual > 0 ? Math.max(0, Math.min(1, current / actual)) : 0;
    const playing = !audio.paused && !ended;
    $("[data-voice-toggle]", player).innerHTML = playing ? VOICE_PAUSE_ICON : VOICE_PLAY_ICON;
    $("[data-voice-toggle]", player).setAttribute("aria-label", playing ? "Пауза" : "Слушать голосовое");
    $(".voice-seek", player).value = String(Math.round(ratio * 1000));
    const bars = $$(".voice-wave i", player);
    bars.forEach((bar, index) => bar.classList.toggle("passed", index / bars.length <= ratio && ratio > 0));
    $(".voice-time", player).textContent = playing || current > 0.05
      ? `${formatElapsed(current)} / ${formatDuration(actual)}`
      : formatDuration(actual);
    if (ended) bars.forEach((bar) => bar.classList.remove("passed"));
  }

  function wireVoicePlayers(root = document) {
    $$('[data-voice-player]:not([data-wired])', root).forEach((player) => {
      player.dataset.wired = "1";
      const audio = $("audio", player);
      const toggle = $("[data-voice-toggle]", player);
      const seek = $(".voice-seek", player);
      let pendingSeek = null;
      toggle.addEventListener("click", async () => {
        if (!audio.paused) return audio.pause();
        pauseOtherPlayback(audio);
        if (audio.ended) audio.currentTime = 0;
        try { await audio.play(); }
        catch { toast("Не удалось включить запись. Нажми ещё раз.", "error"); }
      });
      $("[data-voice-speed]", player).addEventListener("click", (event) => {
        const speeds = [1, 1.5, 2];
        const next = (speeds.indexOf(audio.playbackRate) + 1) % speeds.length;
        audio.playbackRate = speeds[next];
        event.currentTarget.textContent = `${speeds[next]}×`;
      });
      seek.addEventListener("input", () => {
        const ratio = Number(seek.value) / 1000;
        if (Number.isFinite(audio.duration) && audio.duration > 0) audio.currentTime = ratio * audio.duration;
        else pendingSeek = ratio;
        const bars = $$(".voice-wave i", player);
        bars.forEach((bar, index) => bar.classList.toggle("passed", index / bars.length <= ratio));
      });
      audio.addEventListener("loadedmetadata", () => {
        if (pendingSeek != null && Number.isFinite(audio.duration)) {
          audio.currentTime = pendingSeek * audio.duration;
          pendingSeek = null;
        }
        updateVoicePlayer(player);
      });
      audio.addEventListener("timeupdate", () => updateVoicePlayer(player));
      audio.addEventListener("play", () => updateVoicePlayer(player));
      audio.addEventListener("pause", () => updateVoicePlayer(player));
      audio.addEventListener("ended", () => updateVoicePlayer(player, true));
    });
  }

  function messageHtml(message, chat, previous) {
    if (message.type === "system")
      return `<div class="message-row system" data-message-id="${esc(message.id)}"><div class="bubble">${esc(message.text)}</div></div>`;
    const own = lower(message.from) === lower(state.me.nick);
    const sender = getUser(message.from) || {
      nick: message.from,
      frame: "none",
    };
    const meta = messageMeta(message, chat);
    const safeUrl = esc(message.file || "");
    const caption =
      message.text && message.type !== "text"
        ? `<div class="message-text" style="padding:7px 7px 3px">${linkify(message.text)}</div>`
        : "";
    let bubble;
    if (message.type === "photo") {
      bubble = `<div class="bubble photo-message media-open" data-url="${safeUrl}" data-kind="image"><img loading="lazy" src="${safeUrl}" alt="${esc(message.fileName || "Фото")}">${meta}</div>${caption}`;
    } else if (message.type === "video") {
      bubble = `<div class="bubble video-message media-open" data-url="${safeUrl}" data-kind="video"><video src="${safeUrl}#t=0.1" preload="metadata" muted playsinline></video><span class="video-badge">▶ ${message.dur ? formatDuration(message.dur) : "Видео"}</span>${meta}</div>${caption}`;
    } else if (message.type === "round") {
      bubble = `<div class="bubble round-message"><div class="round-wrap" data-round><video src="${safeUrl}" preload="metadata" playsinline></video><button class="round-play" type="button" aria-label="Смотреть кружок">▶</button><span class="round-duration">🎥 ${formatDuration(message.dur)}</span></div>${meta}</div>${caption}`;
    } else if (message.type === "voice" || message.type === "audio") {
      bubble = voiceBubbleHtml(message, sender, meta, caption);
    } else if (message.type === "file") {
      bubble = `<div class="bubble"><a class="file-message" href="${safeUrl}" target="_blank" download="${esc(message.fileName || "file")}" rel="noopener"><span class="file-icon">📄</span><span class="file-copy"><b>${esc(message.fileName || "Файл")}</b><small>Нажми, чтобы открыть или скачать</small></span><span>⬇</span></a>${caption}${meta}</div>`;
    } else {
      bubble = `<div class="bubble"><span class="message-text">${linkify(message.text)}</span>${meta}</div>`;
    }
    return `<div class="message-row ${own ? "own" : ""}" data-message-id="${esc(message.id)}" data-ts="${message.ts}">
      ${!own ? `<button class="message-avatar" data-profile-nick="${esc(message.from)}" style="background:none;padding:0" title="@${esc(message.from)}">${avatarHtml(sender, 29)}</button>` : ""}
      <div class="message-stack">${!own && chat.type === "group" && (!previous || previous.from !== message.from || previous.type === "system") ? `<div class="sender-name" data-profile-nick="${esc(message.from)}" style="color:${senderColor(message.from)}" title="@${esc(message.from)}">${esc(displayName(sender))} ${esc(sender.badge || "")}</div>` : ""}${bubble}</div></div>`;
  }

  let lastDateKey = "";
  function dateKey(ts) {
    return new Date(ts).toDateString();
  }
  function dateHtml(ts) {
    const date = new Date(dateKey(ts));
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const label =
      date.toDateString() === today.toDateString()
        ? "Сегодня"
        : date.toDateString() === yesterday.toDateString()
          ? "Вчера"
          : date.toLocaleDateString("ru-RU", {
              day: "numeric",
              month: "long",
              year:
                date.getFullYear() !== today.getFullYear()
                  ? "numeric"
                  : undefined,
            });
    return `<div class="date-separator" data-date="${dateKey(ts)}">${label}</div>`;
  }

  function renderMessages() {
    pauseOtherPlayback();
    const chat = activeChat();
    if (!chat) return;
    const list = state.messages.get(chat.id) || [];
    lastDateKey = "";
    $("#messages").innerHTML = list.length
      ? list
          .map((message, index) => {
            let html = "";
            if (dateKey(message.ts) !== lastDateKey) {
              html += dateHtml(message.ts);
              lastDateKey = dateKey(message.ts);
            }
            return html + messageHtml(message, chat, list[index - 1]);
          })
          .join("")
      : `<div class="empty-list" style="margin:auto"><span>👋</span>Здесь пока тихо.<br>Напиши первое сообщение — оно прилетит мгновенно!</div>`;
    wireVoicePlayers($("#messages"));
    requestAnimationFrame(() => {
      $("#messages").scrollTop = $("#messages").scrollHeight;
    });
  }

  function upsertActiveMessage(chatId, message) {
    if (chatId !== state.activeChatId) return;
    const chat = activeChat();
    const list = state.messages.get(chatId) || [];
    if (list.some((item) => item.id === message.id)) return;
    list.push(message);
    list.sort((a, b) => a.ts - b.ts);
    state.messages.set(chatId, list);
    const box = $("#messages");
    const stick =
      box.scrollHeight - box.scrollTop - box.clientHeight < 160 ||
      lower(message.from) === lower(state.me.nick);
    $(".chat-loading", box)?.remove();
    $(".empty-list", box)?.remove();
    if (dateKey(message.ts) !== lastDateKey) {
      box.insertAdjacentHTML("beforeend", dateHtml(message.ts));
      lastDateKey = dateKey(message.ts);
    }
    box.insertAdjacentHTML(
      "beforeend",
      messageHtml(message, chat, list[list.indexOf(message) - 1]),
    );
    wireVoicePlayers(box);
    if (stick)
      requestAnimationFrame(() => {
        box.scrollTop = box.scrollHeight;
      });
  }

  function markActiveRead() {
    const chat = activeChat();
    if (!chat || document.hidden) return;
    const list = state.messages.get(chat.id) || [];
    const last = list[list.length - 1];
    if (last && state.socket?.connected)
      state.socket.emit("msg:read", { chatId: chat.id, ts: last.ts });
    chat.unread = 0;
    updateUnread();
  }

  function handleNewMessage(chatId, message) {
    rememberUser(getUser(message.from));
    const chat = state.chats.find((item) => item.id === chatId);
    if (!chat) {
      loadChats().catch(() => {});
      return;
    }
    const own = lower(message.from) === lower(state.me?.nick);
    chat.last = message;
    const activeVisible = chatId === state.activeChatId && !document.hidden;
    if (activeVisible) {
      upsertActiveMessage(chatId, message);
      markActiveRead();
    } else if (!own) chat.unread = (chat.unread || 0) + 1;
    renderSidebar();
    if (!own) {
      Sound.ping();
      if (!activeVisible) notifyMessage(chat, message);
    }
  }

  function handleRead({ chatId, by, ts }) {
    if (lower(by) === lower(state.me?.nick)) {
      const chat = state.chats.find((item) => item.id === chatId);
      if (chat) {
        chat.unread = 0;
        renderSidebar();
      }
      return;
    }
    const list = state.messages.get(chatId) || [];
    for (const message of list) {
      if (message.ts > ts || lower(message.from) !== lower(state.me?.nick))
        continue;
      message.readBy = message.readBy || [];
      if (!message.readBy.some((nick) => lower(nick) === lower(by)))
        message.readBy.push(by);
      if (chatId === state.activeChatId) {
        const node = $(`[data-message-id="${CSS.escape(message.id)}"] .ticks`);
        if (node) node.outerHTML = readState(message, activeChat());
      }
    }
  }

  function handleTyping({ chatId, by }) {
    if (lower(by) === lower(state.me?.nick)) return;
    let entry = state.typing.get(chatId);
    if (!entry) entry = { names: new Set(), timer: null };
    entry.names.add(by);
    clearTimeout(entry.timer);
    entry.timer = setTimeout(() => {
      state.typing.delete(chatId);
      updateTypingUi(chatId);
    }, 2300);
    state.typing.set(chatId, entry);
    updateTypingUi(chatId);
  }

  function updateTypingUi(chatId) {
    const entry = state.typing.get(chatId);
    if (chatId !== state.activeChatId) return;
    $("#typingIndicator").hidden = !entry?.names.size;
    $("#typingIndicator b").textContent = entry?.names.size
      ? `${[...entry.names].join(", ")} печатает…`
      : "";
    renderChatHeader();
  }

  function notifyMessage(chat, message) {
    if (
      native ||
      document.hasFocus() ||
      !("Notification" in window) ||
      Notification.permission !== "granted"
    )
      return;
    const labels = {
      photo: "📷 Фото",
      video: "🎬 Видео",
      round: "🎥 Видеокружок",
      voice: `🎙 Голосовое${message.dur ? ` · ${formatDuration(message.dur)}` : ""}`,
      audio: "🎵 Аудио",
      file: `📎 ${message.fileName || "Файл"}`,
    };
    try {
      const notification = new Notification(`${chatName(chat)} • Smile`, {
        body: message.type === "text" ? message.text : labels[message.type],
        tag: chat.id,
        icon: message.from ? undefined : "/favicon.ico",
      });
      notification.onclick = () => {
        window.focus();
        openChat(chat.id);
        notification.close();
      };
    } catch {}
  }

  async function sendText(event) {
    event.preventDefault();
    const input = $("#messageInput");
    const text = input.value.trim();
    if (!text || !state.activeChatId) return;
    input.value = "";
    autoGrowComposer();
    updateComposerMode();
    try {
      await socketEmit("msg:send", {
        chatId: state.activeChatId,
        type: "text",
        text,
      });
    } catch (error) {
      input.value = text;
      autoGrowComposer();
      toast(error.message, "error");
    }
  }

  function updateComposerMode() {
    const hasText = Boolean($("#messageInput").value.trim());
    $("#sendBtn").hidden = !hasText;
    $("#voiceBtn").hidden = hasText;
  }

  function autoGrowComposer() {
    const input = $("#messageInput");
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 115)}px`;
  }

  async function sendAttachments(files) {
    const chatId = state.activeChatId;
    if (!chatId || !files.length) return;
    const progress = $("#uploadProgress");
    const bar = $("#uploadProgress i");
    try {
      let index = 0;
      for (const file of files) {
        index++;
        progress.hidden = false;
        $("span", progress).textContent =
          files.length > 1
            ? `Загружаю ${index} из ${files.length}: ${file.name}`
            : `Загружаю: ${file.name}`;
        bar.style.width = "0%";
        const uploaded = await uploadFile(file, (ratio) => {
          bar.style.width = `${Math.round(ratio * 100)}%`;
        });
        const type = file.type.startsWith("image/")
          ? "photo"
          : file.type.startsWith("video/")
            ? "video"
            : file.type.startsWith("audio/")
              ? "audio"
              : "file";
        await socketEmit(
          "msg:send",
          {
            chatId,
            type,
            text: "",
            file: uploaded.url,
            fileName: uploaded.name,
            dur: 0,
          },
          15000,
        );
      }
      toast(
        files.length > 1 ? "Файлы отправлены ✓" : "Отправлено ✓",
        "success",
      );
    } catch (error) {
      toast(error.message, "error");
    } finally {
      progress.hidden = true;
      $("#fileInput").value = "";
    }
  }

  /* Голосовые сообщения: tap-to-record, живая волна, cancel/retry/send */
  const voice = { current: null, serial: 0 };

  function supportedVoiceMime() {
    return ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", "audio/webm"]
      .find((mime) => MediaRecorder.isTypeSupported?.(mime)) || "";
  }

  function downsampleWave(samples, count = 48) {
    if (!samples.length) return [];
    const total = Math.min(count, Math.max(12, Math.ceil(samples.length / 4)));
    return Array.from({ length: total }, (_, index) => {
      const start = Math.floor((index * samples.length) / total);
      const end = Math.max(start + 1, Math.floor(((index + 1) * samples.length) / total));
      return Number(Math.max(0.12, Math.min(1, Math.max(...samples.slice(start, end)))).toFixed(2));
    });
  }

  function drawVoiceWave(session, staticOnly = false) {
    const canvas = $("#voiceLiveWave");
    if (!canvas || voice.current !== session) return;
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(120, canvas.clientWidth || 220);
    const height = Math.max(36, canvas.clientHeight || 43);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const count = Math.max(24, Math.min(58, Math.floor(width / 5)));
    const source = session.samples.slice(-count);
    const accent = getComputedStyle(document.body).getPropertyValue("--ui-accent").trim() || "#a58aeb";
    const gradient = ctx.createLinearGradient(0, 0, width, 0);
    gradient.addColorStop(0, "rgba(165,138,235,.28)");
    gradient.addColorStop(0.65, accent);
    gradient.addColorStop(1, "#ef5576");
    ctx.fillStyle = gradient;
    const gap = 3;
    const barWidth = Math.max(2, (width - gap * (count - 1)) / count);
    for (let i = 0; i < count; i++) {
      const sampleIndex = i - (count - source.length);
      const level = sampleIndex >= 0 ? source[sampleIndex] : 0.08;
      const barHeight = Math.max(3, Math.min(height - 4, level * (height - 5)));
      const x = i * (barWidth + gap);
      ctx.beginPath();
      ctx.roundRect?.(x, (height - barHeight) / 2, barWidth, barHeight, barWidth / 2);
      if (ctx.roundRect) ctx.fill();
      else ctx.fillRect(x, (height - barHeight) / 2, barWidth, barHeight);
    }
    if (!staticOnly && session.phase === "recording") session.raf = requestAnimationFrame(() => drawVoiceWave(session));
  }

  function setupVoiceAnalyser(session) {
    try {
      const ctx = Sound.ensure();
      if (!ctx) return;
      session.audioContext = ctx;
      session.source = ctx.createMediaStreamSource(session.stream);
      session.analyser = ctx.createAnalyser();
      session.analyser.fftSize = 256;
      session.analyser.smoothingTimeConstant = 0.72;
      session.source.connect(session.analyser);
      session.audioData = new Uint8Array(session.analyser.fftSize);
    } catch {}
  }

  function sampleVoice(session) {
    const now = performance.now();
    if (session.analyser) {
      session.analyser.getByteTimeDomainData(session.audioData);
      let sum = 0, peak = 0;
      for (const value of session.audioData) {
        const normalized = (value - 128) / 128;
        sum += normalized * normalized;
        peak = Math.max(peak, Math.abs(normalized));
      }
      const rms = Math.sqrt(sum / session.audioData.length);
      const level = Math.min(1, rms * 5.2 + peak * 0.55);
      session.samples.push(Math.max(0.08, level));
    } else {
      session.samples.push(0.16 + (Math.sin(now / 170) + 1) * 0.11);
    }
  }

  function cleanupVoiceSession(session) {
    if (!session) return;
    clearInterval(session.timer);
    cancelAnimationFrame(session.raf);
    if (!session.cleaned) {
      try { session.source?.disconnect(); } catch {}
      try { session.analyser?.disconnect(); } catch {}
      session.cleaned = true;
    }
    // Поток может появиться уже после отмены запроса разрешения — останавливаем его в любом случае.
    session.stream?.getTracks().forEach((track) => track.stop());
  }

  function resetVoiceUi() {
    cleanupVoiceSession(voice.current);
    voice.current = null;
    $("#voiceRecorder").hidden = true;
    $("#voiceRecorder").classList.remove("sending");
    $("#composer").hidden = false;
    $("#voiceCancelBtn").disabled = false;
    $("#voiceSendBtn").disabled = false;
    nativeCall("keepScreenOn", Boolean(currentCall));
    updateComposerMode();
  }

  function cancelVoice(notify = false) {
    const session = voice.current;
    if (!session) return;
    if (session.sending) return;
    session.cancelled = true;
    voice.current = null;
    try { if (session.recorder && session.recorder.state !== "inactive") session.recorder.stop(); } catch {}
    cleanupVoiceSession(session);
    $("#voiceRecorder").hidden = true;
    $("#composer").hidden = false;
    nativeCall("keepScreenOn", Boolean(currentCall));
    updateComposerMode();
    if (notify) toast("Голосовое отменено");
  }

  async function startVoiceRecording() {
    if (!state.activeChatId) return;
    clearToasts();
    if (voice.current) return;
    if (currentCall || !$("#roundModal").hidden) return toast("Сначала заверши звонок или видеокружок", "error");
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      return toast(location.protocol === "http:" ? "Для микрофона нужен адрес https://" : "Обнови WebView или браузер для голосовых", "error");
    }
    const session = {
      id: ++voice.serial, chatId: state.activeChatId, stream: null, recorder: null,
      chunks: [], samples: [], timer: null, raf: 0, startedAt: 0, duration: 0,
      lastSampleAt: 0, phase: "requesting", cancelled: false, sending: false,
      blob: null, mime: "", cleaned: false, source: null, analyser: null,
    };
    voice.current = session;
    $("#emojiPanel").hidden = true;
    $("#composer").hidden = true;
    $("#voiceRecorder").hidden = false;
    $("#voiceRecorder").classList.remove("sending");
    $("#voiceTimer").textContent = "00:00";
    $("#voiceRecordingLabel").textContent = "Разреши микрофон…";
    $("#voiceCancelBtn").disabled = false;
    $("#voiceSendBtn").disabled = true;
    drawVoiceWave(session, true);
    try {
      session.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false,
      });
      if (session.cancelled || voice.current !== session) return cleanupVoiceSession(session);
      session.mime = supportedVoiceMime();
      session.recorder = new MediaRecorder(session.stream, session.mime ? { mimeType: session.mime, audioBitsPerSecond: 64000 } : undefined);
      session.recorder.ondataavailable = (event) => { if (event.data?.size) session.chunks.push(event.data); };
      session.recorder.onstop = () => finishVoiceCapture(session);
      session.recorder.onerror = () => {
        if (voice.current !== session || session.cancelled || session.phase !== "recording") return;
        toast("Микрофон прервался. Сохраняю записанную часть…", "error");
        finishVoiceRecording(session, false);
      };
      const audioTrack = session.stream.getAudioTracks()[0];
      if (audioTrack) audioTrack.onended = () => {
        if (voice.current === session && session.phase === "recording" && !session.cleaned) {
          toast("Микрофон отключился — запись остановлена", "error");
          finishVoiceRecording(session, false);
        }
      };
      setupVoiceAnalyser(session);
      session.recorder.start(200);
      session.phase = "recording";
      session.startedAt = Date.now();
      session.lastSampleAt = performance.now();
      nativeCall("keepScreenOn", true);
      $("#voiceRecordingLabel").textContent = "Запись · × отмена";
      $("#voiceSendBtn").disabled = false;
      session.timer = setInterval(() => {
        if (voice.current !== session || session.phase !== "recording") return;
        session.duration = Math.min(600, (Date.now() - session.startedAt) / 1000);
        $("#voiceTimer").textContent = formatElapsed(session.duration);
        if (performance.now() - session.lastSampleAt >= 72) {
          sampleVoice(session);
          session.lastSampleAt = performance.now();
        }
        if (session.duration >= 600) {
          toast("Достигнуты 10 минут — отправляю запись");
          finishVoiceRecording(session, true);
        }
      }, 80);
      drawVoiceWave(session);
    } catch (error) {
      if (voice.current === session) resetVoiceUi();
      else cleanupVoiceSession(session);
      toast(error.name === "NotAllowedError" ? "Разреши микрофон в настройках Smile" : "Не удалось включить микрофон", "error");
    }
  }

  function finishVoiceRecording(session, sendAutomatically) {
    if (!session || voice.current !== session || session.phase !== "recording") return;
    session.duration = Math.max(session.duration, (Date.now() - session.startedAt) / 1000);
    if (session.duration < 0.55 && sendAutomatically) {
      cancelVoice();
      return toast("Голосовое слишком короткое — удержи мысль хотя бы секунду 😊");
    }
    session.phase = "stopping";
    session.sendAutomatically = sendAutomatically;
    clearInterval(session.timer);
    cancelAnimationFrame(session.raf);
    sampleVoice(session);
    $("#voiceRecorder").classList.add("sending");
    $("#voiceRecordingLabel").textContent = "Сохраняю запись…";
    $("#voiceCancelBtn").disabled = true;
    $("#voiceSendBtn").disabled = true;
    try { session.recorder.stop(); }
    catch { finishVoiceCapture(session); }
  }

  function finishVoiceCapture(session) {
    if (session.cancelled || voice.current !== session) return cleanupVoiceSession(session);
    if (session.captured) return;
    session.captured = true;
    const type = session.recorder?.mimeType || session.mime || "audio/webm";
    session.blob = new Blob(session.chunks, { type });
    cleanupVoiceSession(session);
    if (!session.blob.size || session.duration < 0.35) {
      resetVoiceUi();
      return toast("Запись получилась пустой. Попробуй ещё раз.", "error");
    }
    session.phase = "ready";
    drawVoiceWave(session, true);
    if (session.sendAutomatically) uploadVoiceRecording(session);
    else {
      $("#voiceRecorder").classList.remove("sending");
      $("#voiceRecordingLabel").textContent = "Готово · ↗ отправить";
      $("#voiceCancelBtn").disabled = false;
      $("#voiceSendBtn").disabled = false;
      nativeCall("keepScreenOn", false);
    }
  }

  async function uploadVoiceRecording(session) {
    if (!session?.blob || voice.current !== session || session.sending) return;
    session.sending = true;
    session.phase = "uploading";
    $("#voiceRecorder").classList.add("sending");
    $("#voiceCancelBtn").disabled = true;
    $("#voiceSendBtn").disabled = true;
    $("#voiceRecordingLabel").textContent = "Отправляю голосовое…";
    try {
      const ext = session.blob.type.includes("ogg") ? "ogg" : session.blob.type.includes("mp4") ? "m4a" : "webm";
      const file = new File([session.blob], `smile-voice-${Date.now()}.${ext}`, { type: session.blob.type });
      const uploaded = await uploadFile(file, (ratio) => { if (voice.current === session) $("#voiceRecordingLabel").textContent = `Отправляю · ${Math.round(ratio * 100)}%`; });
      if (voice.current !== session) return;
      await socketEmit("msg:send", {
        chatId: session.chatId, type: "voice", text: "", file: uploaded.url,
        fileName: file.name, dur: Math.max(1, Math.round(session.duration)), wave: downsampleWave(session.samples),
      }, 15000);
      if (voice.current !== session) return;
      resetVoiceUi();
      toast("Голосовое отправлено 🎙", "success");
    } catch (error) {
      if (voice.current !== session) return;
      session.sending = false;
      session.phase = "ready";
      $("#voiceRecorder").classList.remove("sending");
      $("#voiceRecordingLabel").textContent = "Не ушло · ↗ повторить";
      $("#voiceCancelBtn").disabled = false;
      $("#voiceSendBtn").disabled = false;
      nativeCall("keepScreenOn", false);
      toast(error.message, "error");
    }
  }

  function openModal(id) {
    const modal = $(id);
    if (!modal) return;
    modal.hidden = false;
    const input = $("input:not([type=file]),textarea", modal);
    if (input && window.innerWidth > MOBILE_WIDTH)
      setTimeout(() => input.focus(), 100);
  }

  function closeModal(modal) {
    if (typeof modal === "string") modal = $(modal);
    if (!modal) return;
    if (modal.id === "roundModal") return cancelRound();
    if (modal.id === "passwordModal" && state.passwordForced) return;
    modal.hidden = true;
    if (modal.id === "profileModal") clearProfileEffects();
    if (modal.id === "tempPasswordModal") $("#tempPasswordValue").textContent = "";
    if (modal.id === "moderationModal") state.pendingModeration = null;
    if (modal.id === "mediaModal") {
      $("#mediaContent").innerHTML = "";
    }
  }

  function closeTopModal() {
    const open = $$(".modal:not([hidden])");
    if (!open.length) return false;
    closeModal(open[open.length - 1]);
    return true;
  }

  async function lookupFriend() {
    const nick = $("#friendNick").value.trim();
    const box = $("#friendLookup");
    if (nick.length < 3 || lower(nick) === lower(state.me?.nick)) {
      box.hidden = true;
      return;
    }
    try {
      const data = await api(`/api/user/${encodeURIComponent(nick)}`);
      if ($("#friendNick").value.trim() !== nick) return;
      rememberUser(data.user);
      box.innerHTML = `${avatarHtml(data.user, 44, true, data.online)}<div><b>${esc(data.user.nick)} ${esc(data.user.badge || "")}</b><small>${data.isFriend ? "Вы уже в общем чате" : data.online ? "в сети • можно писать сразу" : "найден • можно писать сразу"}</small></div>`;
      box.hidden = false;
      $("#friendError").textContent = "";
    } catch {
      box.hidden = true;
    }
  }

  async function submitFriend(event) {
    event.preventDefault();
    const button = $("#addFriendSubmit");
    const nick = $("#friendNick").value.trim();
    button.disabled = true;
    $("#friendError").textContent = "";
    try {
      const { chat, already } = await api("/api/add-friend", {
        method: "POST",
        body: { nick },
      });
      if (chat.peer) rememberUser(chat.peer);
      const existing = state.chats.findIndex((item) => item.id === chat.id);
      if (existing >= 0) state.chats[existing] = chat;
      else state.chats.unshift(chat);
      closeModal("#addFriendModal");
      await openChat(chat.id);
      // Для нового друга один тост уже приходит событием friend:added — не дублируем его.
      if (already) toast("Вы уже друзья — открыл ваш чат 😊");
      $("#friendNick").value = "";
      $("#friendLookup").hidden = true;
    } catch (error) {
      $("#friendError").textContent = error.message;
    } finally {
      button.disabled = false;
    }
  }

  async function submitGroup(event) {
    event.preventDefault();
    const button = $("#groupSubmit");
    button.disabled = true;
    $("#groupError").textContent = "";
    const members = $("#groupMembers")
      .value.split(/[,;\n]/)
      .map((nick) => nick.trim().replace(/^@/, ""))
      .filter(Boolean);
    try {
      const { chat } = await api("/api/group", {
        method: "POST",
        body: {
          name: $("#groupName").value.trim(),
          members,
          icon: state.groupIcon,
        },
      });
      const existing = state.chats.findIndex((item) => item.id === chat.id);
      if (existing >= 0) state.chats[existing] = chat;
      else state.chats.unshift(chat);
      closeModal("#groupModal");
      await openChat(chat.id);
      $("#groupForm").reset();
      toast("Группа готова! Все участники уже внутри 🎉", "success");
    } catch (error) {
      $("#groupError").textContent = error.message;
    } finally {
      button.disabled = false;
    }
  }

  function clearProfileEffects() {
    clearInterval(state.profileEffectTimer);
    state.profileEffectTimer = null;
    $("#profileFx").innerHTML = "";
  }

  function spawnProfileEffect(effect) {
    clearProfileEffects();
    if (!effect || effect === "none") return;
    const layer = $("#profileFx");
    if (effect === "redjohn") {
      layer.insertAdjacentHTML("beforeend", '<div class="fx-glitch"></div>');
      const positions = [
        { left: "7%", top: "12%" },
        { right: "8%", top: "17%" },
        { right: "3%", bottom: "12%" },
      ];
      positions.forEach((position, index) => {
        const face = document.createElement("span");
        face.className = "fx-redjohn-face";
        face.innerHTML = bloodyJohnSvg();
        Object.assign(face.style, position, { animationDelay: `${index * 1.6}s` });
        layer.append(face);
      });
    }
    const config = {
      redjohn: ["", 10], matrix: ["01", 24], sakura: ["🌸", 20], fire: ["🔥", 16],
      snow: ["❄️", 21], stars: ["✨", 18], neon: ["⚡", 12], horror: ["💀", 10],
      hearts: ["💖", 17], confetti: ["", 30],
    }[effect] || ["✨", 14];
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const addParticle = () => {
      if (layer.childElementCount > 44 || $("#profileModal").hidden) return;
      const particle = document.createElement("span");
      particle.className = `fx-particle ${effect === "matrix" ? "fx-matrix-char" : ""} ${effect === "confetti" ? "fx-confetti" : ""}`;
      if (effect === "matrix") particle.textContent = Math.random() > 0.5 ? "1" : "0";
      else if (effect === "confetti") particle.style.setProperty("--c", `hsl(${Math.random() * 360} 90% 65%)`);
      else if (effect === "redjohn") particle.classList.add("fx-blood-drop");
      else particle.textContent = config[0];
      particle.style.left = `${Math.random() * 94}%`;
      particle.style.fontSize = `${12 + Math.random() * 14}px`;
      particle.style.setProperty("--dur", `${2.8 + Math.random() * 3.2}s`);
      particle.style.setProperty("--delay", `${-Math.random() * 4}s`);
      particle.style.setProperty("--drift", `${-55 + Math.random() * 110}px`);
      layer.append(particle);
      setTimeout(() => particle.remove(), 6500);
    };
    for (let i = 0; i < (reduced ? 4 : config[1]); i++) setTimeout(addParticle, i * 55);
    if (!reduced) state.profileEffectTimer = setInterval(addParticle, effect === "redjohn" ? 390 : 250);
  }

  function fillProfile(user, extra = {}) {
    const own = lower(user.nick) === lower(state.me?.nick);
    state.profileUser = { user, extra };
    const card = $("#profileCard");
    const accent = /^#[0-9a-f]{6}$/i.test(user.accent || "") ? user.accent : "#8b5cf6";
    card.style.setProperty("--profile-accent", accent);
    card.classList.toggle("redjohn-profile", isRedJohn(user));
    $("#profileBanner").style.backgroundImage = user.banner ? `url("${String(user.banner).replace(/["\\]/g, "")}")` : "";
    $("#profileBannerArt").innerHTML = isRedJohn(user) ? bloodyJohnSvg("rj-watermark") : "";
    $("#profileAvatar").innerHTML = avatarHtml(user, 96);
    $("#profileAvatarEdit").hidden = !own;
    $("#profileBannerEdit").hidden = !own;
    $("#profileDisplayName").textContent = displayName(user);
    $("#profileOwnerBadge").hidden = user.role !== "owner";
    $("#profileNick").textContent = user.nick;
    $("#profileNick").dataset.nick = user.nick;
    $("#profilePronouns").textContent = user.pronouns || "";
    $("#profilePronouns").hidden = !user.pronouns;
    const online = own ? true : Boolean(extra.online ?? getUser(user.nick)?.online);
    $("#profileOnlineDot").classList.toggle("online", online);
    $("#profileOnlineDot").title = online ? "В сети" : "Не в сети";
    $("#profilePresence").textContent = own ? "Это твой профиль ✨" : online ? "● сейчас в сети" : "не в сети";
    $("#profilePresence").style.color = online ? "var(--ok)" : "var(--muted)";
    $("#profileStatus").textContent = user.status || (own ? "Добавь короткий статус в редакторе профиля ✨" : "");
    $("#profileAbout").textContent = user.about || (own ? "Расскажи немного о себе в редакторе профиля…" : "Пока ничего не рассказал(а) о себе.");
    $("#profileAbout").classList.toggle("empty", !user.about);
    $("#profileRedJohn").innerHTML = isRedJohn(user) ? redJohnShowcaseHtml() : "";

    const rawBadges = Array.isArray(user.badges) ? user.badges : (user.badge ? [user.badge] : []);
    const badges = [...new Set(rawBadges)].filter((badge) => !(user.role === "owner" && badge === "🛡️")).slice(0, 8);
    const shelf = [];
    if (user.role === "owner") shelf.push('<span class="profile-badge-item" title="Владелец Smile">🛡️</span>');
    if (isRedJohn(user) && !badges.includes("🩸")) shelf.push(`<span class="profile-badge-item" title="Кровавый Джон">${bloodyJohnSvg()}</span>`);
    for (const badge of badges) {
      shelf.push(`<span class="profile-badge-item" title="${badge === "🩸" ? "Кровавый Джон" : `Значок Smile ${esc(badge)}`}">${badge === "🩸" ? bloodyJohnSvg() : esc(badge)}</span>`);
    }
    $("#profileBadges").innerHTML = shelf.join("") || '<span class="profile-badge-empty">Полка пока пуста — значки выбираются в редакторе.</span>';

    const frameName = FRAMES.find(([id]) => id === user.frame)?.[1] || "Без рамки";
    const effectName = EFFECTS.find(([id]) => id === user.effect)?.[1] || "Без эффекта";
    const date = new Date(user.createdAt || Date.now()).toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
    $("#profileMeta").innerHTML = `<span class="meta-pill">✨ ${esc(frameName)}</span><span class="meta-pill">✦ ${esc(effectName)}</span><span class="meta-pill">📅 в Smile с ${esc(date)}</span>`;
    $("#profileActions").innerHTML = own
      ? '<button class="primary-btn" data-profile-action="edit">✏️ Редактировать профиль</button><button class="secondary-btn" data-profile-action="decor">✨ Украшения</button>'
      : `<button class="primary-btn" data-profile-action="write" data-nick="${esc(user.nick)}">💬 Написать</button>${extra.isFriend ? `<button class="secondary-btn" data-profile-action="call" data-nick="${esc(user.nick)}" data-video="false" title="Аудиозвонок"><svg class="ui-icon" viewBox="0 0 24 24"><path d="M21 16.5v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 1.1 3.7 2 2 0 0 1 3.1 1.5h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L7.1 9.4a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2.1z"/></svg>Аудио</button><button class="secondary-btn" data-profile-action="call" data-nick="${esc(user.nick)}" data-video="true" title="Видеозвонок"><svg class="ui-icon" viewBox="0 0 24 24"><rect x="2.5" y="5" width="13.5" height="14" rx="3"/><path d="m16 10 5.5-3v10L16 14z"/></svg>Видео</button>` : `<button class="secondary-btn" data-profile-action="add" data-nick="${esc(user.nick)}">➕ Добавить</button>`}`;
    spawnProfileEffect(user.effect);
  }

  async function openProfile(nick) {
    if (!nick || !state.me) return;
    try {
      let user, extra = {};
      if (lower(nick) === lower(state.me.nick)) {
        user = state.me;
        extra = { online: true, isFriend: false };
      } else {
        const cached = getUser(nick);
        if (cached) {
          fillProfile(cached, { online: cached.online, isFriend: Boolean(findChatWith(nick)) });
          openModal("#profileModal");
        }
        const data = await api(`/api/user/${encodeURIComponent(nick)}`);
        user = rememberUser(data.user);
        extra = data;
      }
      fillProfile(user, extra);
      openModal("#profileModal");
    } catch (error) {
      toast(error.message, "error");
    }
  }

  function findChatWith(nick) {
    return state.chats.find((chat) => chat.type === "dm" && lower(chat.peer?.nick) === lower(nick));
  }

  function updateProfileFieldCounts() {
    $("#statusCount").textContent = `${$("#ownStatus").value.length}/80`;
    $("#aboutCount").textContent = `${$("#ownAbout").value.length}/600`;
    $("#displayNameCount").textContent = `${$("#ownDisplayName").value.length}/32`;
  }

  function renderDecor(resetFields = false) {
    const me = state.me;
    if (!me) return;
    const badges = Array.isArray(me.badges) ? me.badges : (me.badge ? [me.badge] : []);
    $("#decorPreview").innerHTML = `${avatarHtml(me, 64)}<div class="decor-preview-copy"><b>${esc(displayName(me))}</b><small>@${esc(me.nick)}</small>${isRedJohn(me) ? `<span class="decor-redjohn-mini">${bloodyJohnSvg()} Bloody John активен</span>` : ""}</div>`;
    $("#frameGrid").innerHTML = FRAMES.map(([id, name, emoji]) =>
      `<button type="button" class="option-button ${me.frame === id ? "selected" : ""}" data-frame="${id}"><span>${emoji}</span>${name}</button>`).join("");
    $("#effectGrid").innerHTML = EFFECTS.map(([id, name, emoji]) =>
      `<button type="button" class="option-button ${me.effect === id ? "selected" : ""}" data-effect="${id}"><span>${emoji}</span>${name}</button>`).join("");
    $("#badgeGrid").innerHTML = BADGES.map((badge) =>
      `<button type="button" class="badge-button ${badge ? (badges.includes(badge) ? "selected" : "") : (!badges.length ? "selected" : "")}" data-badge="${esc(badge)}" title="${badge ? (badges.includes(badge) ? "Убрать с полки" : "Добавить на полку") : "Очистить полку"}" aria-pressed="${badge && badges.includes(badge)}">${badge === "🩸" ? bloodyJohnSvg() : badge || "◯"}</button>`).join("");
    $("#themeGrid").innerHTML = THEMES.map(([id, name, gradient]) =>
      `<button type="button" class="theme-button ${state.theme === id ? "selected" : ""}" data-theme="${id}"><div class="theme-swatch" style="background:${gradient}"></div>${name}</button>`).join("");
    $("#packGrid").innerHTML = PACKS.map((pack) =>
      `<button type="button" class="pack-button" data-pack="${pack.id}"><span>${pack.emoji}</span>${pack.name}</button>`).join("");
    const accents = ["#8b5cf6", "#e54868", "#b51235", "#3b82f6", "#10b981", "#f59e0b", "#ec4899", "#334155"];
    $("#accentPresets").innerHTML = accents.map((color) => `<button type="button" data-accent="${color}" class="${lower($("#ownAccent").value) === color ? "selected" : ""}" style="--swatch:${color}" aria-label="Цвет ${color}"></button>`).join("");
    $("#editImmutableNick").textContent = `@${me.nick}`;
    if (resetFields) {
      $("#ownDisplayName").value = me.displayName || me.nick;
      $("#ownPronouns").value = me.pronouns || "";
      $("#ownStatus").value = me.status || "";
      $("#ownAbout").value = me.about || "";
      $("#ownAccent").value = /^#[0-9a-f]{6}$/i.test(me.accent || "") ? me.accent : "#8b5cf6";
    }
    updateProfileFieldCounts();
    $$("[data-accent]").forEach((item) => item.classList.toggle("selected", item.dataset.accent === lower($("#ownAccent").value)));
  }

  async function saveProfile(patch, message = "Сохранено ✨") {
    const previous = state.me;
    const optimistic = { ...patch };
    if (optimistic.badges) optimistic.badge = optimistic.badges[0] || "";
    state.me = { ...state.me, ...optimistic };
    rememberUser(state.me);
    renderDecor();
    renderSidebar();
    try {
      const { user } = await api("/api/profile", { method: "POST", body: patch });
      state.me = { ...user, mustChangePassword: Boolean(previous.mustChangePassword) };
      rememberUser(state.me);
      renderDecor();
      renderSidebar();
      if (!$("#profileModal").hidden && lower($("#profileNick").dataset.nick) === lower(user.nick)) fillProfile(state.me, { online: true });
      $("#decorSaved").textContent = message;
      setTimeout(() => { $("#decorSaved").textContent = "Украшения сохраняются сразу"; }, 2400);
      return user;
    } catch (error) {
      state.me = previous;
      rememberUser(previous);
      renderDecor();
      renderSidebar();
      toast(error.message, "error");
      return null;
    }
  }

  function toggleBadgeShelf(badge) {
    const current = Array.isArray(state.me.badges) ? [...state.me.badges] : (state.me.badge ? [state.me.badge] : []);
    if (!badge) return saveProfile({ badges: [] }, "Полка значков очищена");
    const index = current.indexOf(badge);
    if (index >= 0) current.splice(index, 1);
    else {
      if (current.length >= 8) return toast("На полке помещается до 8 значков", "error");
      current.push(badge);
    }
    return saveProfile({ badges: current }, "Полка значков обновлена ✨");
  }

  async function saveProfileFields() {
    const button = $("#saveStatusBtn");
    button.disabled = true;
    const saved = await saveProfile({
      displayName: $("#ownDisplayName").value,
      pronouns: $("#ownPronouns").value,
      status: $("#ownStatus").value,
      about: $("#ownAbout").value,
      accent: $("#ownAccent").value,
    }, "Профиль сохранён 💜");
    button.disabled = false;
    if (saved) toast("Профиль обновлён ✨", "success");
  }

  function applyPack(id) {
    const pack = id === "redjohn"
      ? { frame: "redjohn", effect: "redjohn", badge: "🩸", theme: "redjohn", name: "Кровавый Джон", accent: "#b51235" }
      : id === "mentalist"
        ? { frame: "mentalist", effect: "stars", badge: "🎩", theme: "classic", name: "Менталист" }
        : PACKS.find((item) => item.id === id);
    if (!pack) return;
    applyTheme(pack.theme);
    const current = Array.isArray(state.me.badges) ? state.me.badges : [];
    const badges = [...new Set([pack.badge, ...current])].slice(0, 8);
    const patch = { frame: pack.frame, effect: pack.effect, badge: pack.badge, badges };
    if (pack.accent) {
      patch.accent = pack.accent;
      $("#ownAccent").value = pack.accent;
    }
    saveProfile(patch, `Пачка «${pack.name}» включена ✨`);
  }

  async function compressImage(file, maxDimension, square = false) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 350 * 1024) return file;
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
      const sourceSize = Math.min(bitmap.width, bitmap.height);
      const width = square ? Math.max(1, Math.round(sourceSize * scale)) : Math.max(1, Math.round(bitmap.width * scale));
      const height = square ? width : Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = height;
      const sx = square ? (bitmap.width - sourceSize) / 2 : 0;
      const sy = square ? (bitmap.height - sourceSize) / 2 : 0;
      canvas.getContext("2d").drawImage(bitmap, sx, sy, square ? sourceSize : bitmap.width, square ? sourceSize : bitmap.height, 0, 0, width, height);
      bitmap.close();
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
      return blob ? new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" }) : file;
    } catch { return file; }
  }

  async function changeProfileImage(kind, file) {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return toast("Выбери JPG, PNG, WebP или GIF", "error");
    if (file.size > 25 * 1024 * 1024) return toast("Для профиля выбери картинку до 25 МБ", "error");
    const status = $("#decorSaved");
    try {
      status.textContent = "Готовлю картинку…";
      const prepared = await compressImage(file, kind === "avatar" ? 720 : 1600, kind === "avatar");
      const uploaded = await uploadFile(prepared, (ratio) => { status.textContent = `Загружаю картинку · ${Math.round(ratio * 100)}%`; });
      await saveProfile({ [kind]: uploaded.url }, kind === "avatar" ? "Аватарка обновлена 😊" : "Баннер обновлён 🖼");
    } catch (error) {
      toast(error.message, "error");
    } finally {
      $(kind === "avatar" ? "#avatarInput" : "#bannerInput").value = "";
    }
  }

  function openProfileEditor(focusFields = false) {
    renderDecor(true);
    openModal("#decorModal");
    if (focusFields) setTimeout(() => {
      $("#ownDisplayName").scrollIntoView({ block: "center", behavior: "smooth" });
      if (window.innerWidth > MOBILE_WIDTH) $("#ownDisplayName").focus({ preventScroll: true });
    }, 100);
  }

  /* Видеокружки: непрерывный canvas-трек позволяет менять камеру прямо во время REC */
  const round = {
    session: 0, chatId: null, cameraStream: null, audioTrack: null, recordingStream: null,
    canvasTrack: null, recorder: null, chunks: [], timer: null, startedAt: 0, duration: 0,
    cancelled: false, blob: null, sending: false, stopping: false, facingMode: "user",
    deviceId: "", flipping: false, holdFrame: false, hasFrame: false, raf: 0,
    canvasSupported: true, lastFrame: null, pendingCameraStream: null, capturedSession: 0,
  };

  function supportedRecordingMime() {
    return ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"]
      .find((mime) => MediaRecorder.isTypeSupported?.(mime)) || "";
  }

  function setRoundBadge(text, active) {
    const badge = $("#roundRecBadge");
    badge.innerHTML = `<i></i> ${text}`;
    badge.classList.toggle("active", Boolean(active));
  }

  function updateRoundProgress() {
    $("#roundTimer").innerHTML = `<b>${formatElapsed(round.duration)}</b><span> / 01:00</span>`;
    const percent = Math.min(100, (round.duration / 60) * 100);
    $("#roundRing").style.setProperty("--progress", `${percent}%`);
    $("#roundProgressBar").style.width = `${percent}%`;
  }

  function waitForVideoFrames(video, timeout = 4500) {
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (error) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        video.removeEventListener("loadeddata", check);
        video.removeEventListener("playing", check);
        video.removeEventListener("resize", check);
        video.removeEventListener("error", onError);
        error ? reject(error) : resolve();
      };
      const check = () => { if (video.videoWidth > 0 && video.readyState >= 2) finish(); };
      const onError = () => finish(new Error("Видеопоток камеры недоступен"));
      const timer = setTimeout(() => finish(new Error("Камера не выдала кадры вовремя")), timeout);
      video.addEventListener("loadeddata", check);
      video.addEventListener("playing", check);
      video.addEventListener("resize", check);
      video.addEventListener("error", onError);
      video.play().catch(() => {});
      check();
    });
  }

  function paintRoundFrame() {
    if (round.cancelled) return;
    const canvas = $("#roundCanvas");
    const video = $("#roundPreview");
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!round.holdFrame && video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
      const width = video.videoWidth, height = video.videoHeight;
      const size = Math.min(width, height);
      const sx = (width - size) / 2, sy = (height - size) / 2;
      ctx.save();
      if (round.facingMode === "user") { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
      ctx.drawImage(video, sx, sy, size, size, 0, 0, canvas.width, canvas.height);
      ctx.restore();
      if (!round.hasFrame) {
        round.hasFrame = true;
        $("#roundPlaceholder").hidden = true;
      }
    } else if (round.holdFrame && round.lastFrame) {
      ctx.drawImage(round.lastFrame, 0, 0);
    }
    round.raf = requestAnimationFrame(paintRoundFrame);
  }

  function handleRoundTrackEnded() {
    if (round.cancelled || round.flipping || round.stopping || round.recorder?.state !== "recording") return;
    toast("Камера прервалась — сохраняю записанный фрагмент", "error");
    stopRoundRecording();
  }

  async function openRound() {
    clearToasts();
    if (!state.activeChatId) return;
    if (voice.current) return toast("Сначала отправь или отмени голосовое", "error");
    if (currentCall) return toast("Во время звонка кружок записать нельзя", "error");
    if (round.sending) return toast("Подожди — предыдущий кружок ещё загружается");
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      return toast(location.protocol === "http:" ? "Для камеры нужен защищённый адрес https://" : "Обнови Android System WebView или браузер для записи кружков", "error");
    }
    const sessionId = ++round.session;
    Object.assign(round, {
      chatId: state.activeChatId, cancelled: false, blob: null, chunks: [], sending: false,
      stopping: false, duration: 0, startedAt: 0, facingMode: "user", deviceId: "",
      flipping: false, holdFrame: false, hasFrame: false,
    });
    openModal("#roundModal");
    $("#roundHint").textContent = "Запись начнётся сразу после разрешения камеры и микрофона";
    $("#roundPlaceholder").innerHTML = "📷<small>включаем камеру…</small>";
    $("#roundPlaceholder").hidden = false;
    $("#roundSwitching").hidden = true;
    $("#roundRecordBtn").disabled = true;
    $("#roundRecordBtn").classList.remove("recording");
    $("#roundStage").classList.remove("recording");
    $("#roundFlipBtn").disabled = true;
    $("#roundFlipBtn").classList.remove("flipping");
    $("#roundCancel").disabled = false;
    $("#roundCancelText").disabled = false;
    setRoundBadge("REC", false);
    updateRoundProgress();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "user" }, width: { ideal: 640 }, height: { ideal: 640 } }, audio: true,
      });
      if (round.cancelled || sessionId !== round.session) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      round.cameraStream = stream;
      round.audioTrack = stream.getAudioTracks()[0] || null;
      const videoTrack = stream.getVideoTracks()[0];
      if (!videoTrack) throw new Error("Камера не выдала видеотрек");
      round.facingMode = videoTrack.getSettings?.().facingMode || "user";
      round.deviceId = videoTrack.getSettings?.().deviceId || "";
      videoTrack.onended = handleRoundTrackEnded;
      if (round.audioTrack) round.audioTrack.onended = () => {
        if (!round.cancelled && sessionId === round.session && !round.stopping) toast("Микрофон отключился — продолжаю без звука", "error");
      };
      const preview = $("#roundPreview");
      preview.srcObject = stream;
      const canvas = $("#roundCanvas");
      const ctx = canvas.getContext("2d", { alpha: false });
      ctx.fillStyle = "#0d0913"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      round.canvasSupported = typeof canvas.captureStream === "function";
      if (round.canvasSupported) {
        const streamFromCanvas = canvas.captureStream(30);
        round.canvasTrack = streamFromCanvas.getVideoTracks()[0];
        round.recordingStream = new MediaStream([round.canvasTrack, ...(round.audioTrack ? [round.audioTrack] : [])]);
      } else {
        round.recordingStream = new MediaStream([videoTrack, ...(round.audioTrack ? [round.audioTrack] : [])]);
      }
      nativeCall("keepScreenOn", true);
      paintRoundFrame();
      await waitForVideoFrames(preview);
      if (round.cancelled || sessionId !== round.session) return stopRoundTracks();
      const mimeType = supportedRecordingMime();
      round.recorder = new MediaRecorder(round.recordingStream, mimeType ? { mimeType, videoBitsPerSecond: 1_500_000 } : undefined);
      round.recorder.ondataavailable = (event) => { if (event.data?.size) round.chunks.push(event.data); };
      round.recorder.onstop = () => finishRoundRecording(sessionId);
      round.recorder.onerror = () => {
        if (sessionId !== round.session || round.cancelled || round.stopping) return;
        toast("Запись прервалась — сохраняю полученный фрагмент", "error");
        stopRoundRecording();
      };
      round.recorder.start(250);
      round.startedAt = Date.now();
      $("#roundStage").classList.add("recording");
      $("#roundRecordBtn").classList.add("recording");
      $("#roundRecordBtn").disabled = false;
      $("#roundFlipBtn").disabled = !round.canvasSupported;
      $("#roundFlipBtn").title = round.canvasSupported ? "Переключить камеру во время записи" : "Этот WebView не поддерживает смену камеры во время REC";
      setRoundBadge("REC", true);
      $("#roundHint").textContent = "Идёт запись · можно переключить камеру 🔄";
      round.timer = setInterval(() => {
        if (sessionId !== round.session || round.stopping) return;
        round.duration = Math.min(60, (Date.now() - round.startedAt) / 1000);
        updateRoundProgress();
        if (round.duration >= 60) {
          toast("60 секунд записано — отправляю кружок 🎥");
          stopRoundRecording();
        }
      }, 100);
    } catch (error) {
      if (sessionId !== round.session) return;
      stopRoundTracks();
      nativeCall("keepScreenOn", false);
      setRoundBadge("REC", false);
      $("#roundHint").textContent = "Разреши камеру и микрофон в настройках Smile";
      $("#roundPlaceholder").innerHTML = "📷<small>камера не открылась</small>";
      $("#roundPlaceholder").hidden = false;
      toast(error.name === "NotAllowedError" ? "Без разрешения на камеру и микрофон кружок не записать" : "Не удалось включить камеру", "error");
    }
  }

  function stopRoundTracks() {
    cancelAnimationFrame(round.raf);
    round.raf = 0;
    const tracks = new Set();
    round.cameraStream?.getTracks().forEach((track) => tracks.add(track));
    round.pendingCameraStream?.getTracks().forEach((track) => tracks.add(track));
    round.recordingStream?.getTracks().forEach((track) => tracks.add(track));
    if (round.audioTrack) tracks.add(round.audioTrack);
    if (round.canvasTrack) tracks.add(round.canvasTrack);
    tracks.forEach((track) => { track.onended = null; try { track.stop(); } catch {} });
    round.cameraStream = null;
    round.pendingCameraStream = null;
    round.recordingStream = null;
    round.audioTrack = null;
    round.canvasTrack = null;
    const preview = $("#roundPreview");
    if (preview) preview.srcObject = null;
  }

  function stopRoundRecording() {
    if (!round.recorder || round.stopping) return;
    if (round.recorder.state === "recording" || round.recorder.state === "paused") {
      round.stopping = true;
      round.duration = Math.min(60, (Date.now() - round.startedAt) / 1000);
      updateRoundProgress();
      clearInterval(round.timer);
      $("#roundRecordBtn").disabled = true;
      $("#roundFlipBtn").disabled = true;
      $("#roundHint").textContent = "Сохраняю видеокружок…";
      try { round.recorder.stop(); } catch { finishRoundRecording(round.session); }
    }
  }

  function cancelRound() {
    if (round.sending) return toast("Кружок уже загружается — ещё несколько секунд");
    round.cancelled = true;
    round.session++;
    clearInterval(round.timer);
    if (round.recorder && round.recorder.state !== "inactive") {
      round.recorder.onstop = stopRoundTracks;
      try { round.recorder.stop(); } catch { stopRoundTracks(); }
    } else stopRoundTracks();
    round.recorder = null;
    round.flipping = false;
    nativeCall("keepScreenOn", Boolean(currentCall));
    $("#roundStage").classList.remove("recording");
    setRoundBadge("REC", false);
    $("#roundModal").hidden = true;
  }

  async function finishRoundRecording(sessionId) {
    if (sessionId !== round.session || round.cancelled || round.capturedSession === sessionId) return;
    round.capturedSession = sessionId;
    clearInterval(round.timer);
    stopRoundTracks();
    nativeCall("keepScreenOn", false);
    $("#roundStage").classList.remove("recording");
    $("#roundSwitching").hidden = true;
    setRoundBadge("ГОТОВО", false);
    const mime = round.recorder?.mimeType || "video/webm";
    round.blob = new Blob(round.chunks, { type: mime });
    if (!round.blob.size || round.duration < 0.35) {
      $("#roundModal").hidden = true;
      round.blob = null;
      return toast("Запись получилась слишком короткой. Попробуй ещё раз.", "error");
    }
    await uploadRoundBlob(sessionId);
  }

  async function uploadRoundBlob(sessionId = round.session) {
    if (round.sending || !round.blob || sessionId !== round.session) return;
    round.sending = true;
    $("#roundRecordBtn").disabled = true;
    $("#roundFlipBtn").disabled = true;
    $("#roundCancel").disabled = true;
    $("#roundCancelText").disabled = true;
    $("#roundHint").textContent = "Отправляю твой кружок…";
    try {
      const ext = round.blob.type.includes("mp4") ? "mp4" : "webm";
      const file = new File([round.blob], `smile-round-${Date.now()}.${ext}`, { type: round.blob.type });
      const uploaded = await uploadFile(file, (ratio) => {
        if (sessionId === round.session) $("#roundHint").textContent = `Отправляю кружок · ${Math.round(ratio * 100)}%`;
      });
      if (sessionId !== round.session) return;
      await socketEmit("msg:send", {
        chatId: round.chatId, type: "round", text: "", file: uploaded.url,
        fileName: file.name, dur: Math.max(1, Math.round(round.duration)),
      }, 15000);
      if (sessionId !== round.session) return;
      $("#roundModal").hidden = true;
      toast("Видеокружок отправлен 🎥", "success");
      round.blob = null;
    } catch (error) {
      if (sessionId !== round.session) return;
      $("#roundHint").textContent = "Не отправилось. Нажми круглую кнопку — повторю без новой записи.";
      $("#roundRecordBtn").disabled = false;
      $("#roundRecordBtn").classList.remove("recording");
      setRoundBadge("ПОВТОР", false);
      toast(error.message, "error");
    } finally {
      if (sessionId === round.session) {
        round.sending = false;
        $("#roundCancel").disabled = false;
        $("#roundCancelText").disabled = false;
      }
    }
  }

  async function cameraChoice(currentId, targetFacing, size = { width: 640, height: 640 }) {
    try {
      const devices = (await navigator.mediaDevices.enumerateDevices()).filter((device) => device.kind === "videoinput");
      if (devices.length > 1) {
        const index = devices.findIndex((device) => device.deviceId === currentId);
        const next = devices[(index + 1 + devices.length) % devices.length];
        return { constraints: { deviceId: { exact: next.deviceId }, width: { ideal: size.width }, height: { ideal: size.height } } };
      }
    } catch {}
    return { constraints: { facingMode: { ideal: targetFacing }, width: { ideal: size.width }, height: { ideal: size.height } } };
  }

  async function acquireRoundCamera(choice) {
    const stream = await navigator.mediaDevices.getUserMedia({ video: choice.constraints, audio: false });
    if (round.cancelled || round.stopping) { stream.getTracks().forEach((track) => track.stop()); return null; }
    round.pendingCameraStream = stream;
    const preview = $("#roundPreview");
    preview.srcObject = stream;
    try { await waitForVideoFrames(preview, 4000); }
    catch (error) { stream.getTracks().forEach((track) => track.stop()); throw error; }
    if (round.cancelled || round.stopping) { stream.getTracks().forEach((track) => track.stop()); return null; }
    return stream;
  }

  async function flipRoundCamera() {
    if (round.flipping || round.stopping || round.recorder?.state !== "recording" || !round.canvasSupported) return;
    const sessionId = round.session;
    const oldTrack = round.cameraStream?.getVideoTracks()[0];
    if (!oldTrack) return;
    const oldFacing = round.facingMode;
    const oldDevice = round.deviceId;
    const targetFacing = oldFacing === "user" ? "environment" : "user";
    round.flipping = true;
    const button = $("#roundFlipBtn");
    button.disabled = true;
    button.classList.add("flipping");
    $("#roundSwitching").hidden = false;
    $("#roundHint").textContent = "Переключаю камеру · запись и звук продолжаются";
    try {
      const canvas = $("#roundCanvas");
      const held = document.createElement("canvas");
      held.width = canvas.width; held.height = canvas.height;
      held.getContext("2d").drawImage(canvas, 0, 0);
      round.lastFrame = held;
      round.holdFrame = true;
      const nextChoice = await cameraChoice(oldDevice, targetFacing);
      if (sessionId !== round.session || round.cancelled) return;
      oldTrack.onended = null;
      oldTrack.stop(); // важно для Android, где две камеры не всегда могут быть открыты одновременно
      await new Promise((resolve) => setTimeout(resolve, 90));
      let stream = null, restored = false;
      try {
        stream = await acquireRoundCamera(nextChoice);
      } catch {
        const fallbackChoice = oldDevice
          ? { constraints: { deviceId: { exact: oldDevice }, width: { ideal: 640 }, height: { ideal: 640 } } }
          : { constraints: { facingMode: { ideal: oldFacing }, width: { ideal: 640 }, height: { ideal: 640 } } };
        try { stream = await acquireRoundCamera(fallbackChoice); restored = true; } catch {}
      }
      if (sessionId !== round.session || round.cancelled || round.stopping) {
        stream?.getTracks().forEach((track) => track.stop());
        return;
      }
      if (!stream) {
        $("#roundHint").textContent = "Камера недоступна · останови REC, чтобы сохранить фрагмент";
        toast("Не удалось снова включить камеру. Звук и записанная часть сохранены.", "error");
        return;
      }
      round.pendingCameraStream = null;
      round.cameraStream = stream;
      const track = stream.getVideoTracks()[0];
      track.onended = handleRoundTrackEnded;
      round.deviceId = track.getSettings?.().deviceId || oldDevice;
      round.facingMode = restored ? oldFacing : (track.getSettings?.().facingMode || targetFacing);
      round.holdFrame = false;
      round.hasFrame = true;
      $("#roundPlaceholder").hidden = true;
      if (restored) toast("Вторая камера недоступна — продолжаю с текущей");
    } finally {
      if (sessionId === round.session) {
        round.flipping = false;
        button.classList.remove("flipping");
        button.disabled = round.stopping || round.recorder?.state !== "recording" || !round.cameraStream;
        $("#roundSwitching").hidden = true;
        if (round.recorder?.state === "recording" && round.cameraStream) $("#roundHint").textContent = "Идёт запись · можно переключить камеру 🔄";
      }
    }
  }

  /* WebRTC-звонки: голос в <audio>, видео появляется только после настоящих кадров */
  let currentCall = null;
  const RTC_CONFIG = {
    iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }],
    iceCandidatePoolSize: 4,
  };

  function newCallState({ id, peer, video, incoming }) {
    return {
      id, peer, video: Boolean(video), incoming: Boolean(incoming), pc: null, localStream: null,
      pendingIce: [], connected: false, timer: null, clockTimer: null, startedAt: 0,
      uiMode: incoming ? "incoming" : "outgoing", remoteAudioStream: null, remoteVideoStream: null,
      remoteVideoTrack: null, hasRemoteVideo: false, hasLocalVideo: false, peerVideoEnabled: Boolean(video),
      requiresFreshFrame: true, freshFrame: false, frameBaseline: 0, frameCallbackId: 0, videoPollTimer: null,
      facingMode: "user", deviceId: "", cameraWanted: Boolean(video), flipping: false, pendingCameraStream: null,
      // В браузере эта кнопка включает/выключает звук; на Android выбирает динамик или динамик уха.
      speakerOn: native ? Boolean(video) : true, meterRaf: 0, meterSource: null, meterAnalyser: null,
    };
  }

  function syncCallControls(call) {
    if (currentCall?.id !== call.id) return;
    const audioTrack = call.localStream?.getAudioTracks()[0];
    const videoTrack = call.localStream?.getVideoTracks().find((track) => track.readyState === "live");
    const mic = $("#toggleMic");
    mic.disabled = !audioTrack || call.uiMode === "incoming";
    mic.classList.toggle("off", Boolean(audioTrack && !audioTrack.enabled));
    $("#toggleMic .call-control-icon").textContent = audioTrack && !audioTrack.enabled ? "🔇" : "🎙";
    $("#toggleMic small").textContent = audioTrack && !audioTrack.enabled ? "Микрофон выкл." : "Микрофон";
    const camera = $("#toggleCamera");
    camera.disabled = call.uiMode === "incoming" || (!videoTrack && !call.pc);
    camera.classList.toggle("off", !videoTrack?.enabled);
    $("#toggleCamera .call-control-icon").textContent = videoTrack?.enabled ? "📷" : "🚫";
    $("#toggleCamera small").textContent = videoTrack?.enabled ? "Камера" : "Камера выкл.";
    const speaker = $("#toggleSpeaker");
    speaker.classList.toggle("off", !call.speakerOn);
    $("#toggleSpeaker .call-control-icon").textContent = call.speakerOn ? "🔊" : "🔇";
    $("#toggleSpeaker small").textContent = call.speakerOn ? (native ? "Динамик" : "Звук") : (native ? "На ухо" : "Без звука");
    $("#flipCallCamera").disabled = call.flipping || !call.pc || call.uiMode === "incoming";
  }

  function setCallUi(mode) {
    const call = currentCall;
    if (!call) return;
    call.uiMode = mode;
    const modal = $("#callModal");
    modal.hidden = false;
    modal.classList.toggle("audio-mode", !call.video);
    modal.classList.toggle("video-mode", call.video);
    modal.classList.toggle("ringing", mode === "incoming" || mode === "outgoing");
    modal.classList.toggle("has-remote-video", Boolean(call.hasRemoteVideo && call.video && mode !== "incoming"));
    const peer = getUser(call.peer) || { nick: call.peer };
    $("#callName").textContent = displayName(peer);
    $("#callAvatar").innerHTML = avatarHtml(peer, 126);
    $("#incomingControls").hidden = mode !== "incoming";
    $("#activeCallControls").hidden = mode === "incoming";
    $("#toggleCamera").hidden = !call.video;
    $("#flipCallCamera").hidden = !call.video;
    $("#remoteVideo").hidden = !(call.hasRemoteVideo && call.video && mode !== "incoming");
    const showLocalWrap = call.video && mode !== "incoming" && (call.hasLocalVideo || call.flipping);
    $("#localVideoWrap").hidden = !showLocalWrap;
    $("#localVideo").hidden = !(showLocalWrap && call.hasLocalVideo);
    $("#localVideo").classList.toggle("mirror", call.facingMode === "user");
    $("#localVideoSwitching").hidden = !call.flipping;
    $("#callBackdrop").classList.toggle("blurred", mode !== "connected" && !call.hasRemoteVideo);
    $("#callCenter").classList.toggle("connected", mode === "connected");
    $("#callVoiceWaves").hidden = mode !== "connected" || call.hasRemoteVideo;
    $("#callModeHint").textContent = call.video
      ? (call.peerVideoEnabled ? "Видеозвонок · ожидаем видео" : "Камера собеседника выключена · аудио активно")
      : "Аудиозвонок · голосовая связь";
    syncCallControls(call);
    nativeCall("keepScreenOn", true);
  }

  function playRemoteAudio(call) {
    if (currentCall?.id !== call.id || !call.remoteAudioStream) return;
    const audio = $("#remoteAudio");
    if (audio.srcObject !== call.remoteAudioStream) audio.srcObject = call.remoteAudioStream;
    audio.muted = !native && !call.speakerOn;
    audio.play().then(() => { if (currentCall?.id === call.id) $("#callAudioUnlock").hidden = true; }).catch(() => {
      if (currentCall?.id === call.id) $("#callAudioUnlock").hidden = false;
    });
  }

  async function attachLocalVideo(call) {
    if (!call.video || !call.localStream) return;
    const track = call.localStream.getVideoTracks().find((item) => item.readyState === "live");
    const video = $("#localVideo");
    if (!track || !track.enabled || !call.cameraWanted) {
      call.hasLocalVideo = false;
      if (currentCall?.id === call.id) setCallUi(call.uiMode);
      return;
    }
    video.srcObject = call.localStream;
    try { await waitForVideoFrames(video, 4000); } catch {}
    if (currentCall?.id !== call.id) return;
    call.hasLocalVideo = Boolean(track.enabled && track.readyState === "live" && video.videoWidth > 0);
    setCallUi(call.uiMode);
  }

  function updateRemoteVideoVisibility(call) {
    if (currentCall?.id !== call.id || !call.remoteVideoTrack) return;
    const video = $("#remoteVideo");
    const track = call.remoteVideoTrack;
    const frameAdvanced = video.currentTime > (call.frameBaseline || 0) + 0.008;
    const fresh = call.freshFrame || (!video.requestVideoFrameCallback && frameAdvanced);
    const visible = Boolean(
      call.video && call.peerVideoEnabled && track.readyState === "live" && !track.muted &&
      video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0 && fresh
    );
    if (call.hasRemoteVideo !== visible) {
      call.hasRemoteVideo = visible;
      setCallUi(call.uiMode);
      if (!visible && call.connected) startCallVoiceMeter(call);
      if (visible) stopCallVoiceMeter(call);
    }
  }

  function armRemoteVideo(call) {
    if (currentCall?.id !== call.id || !call.remoteVideoTrack) return;
    const video = $("#remoteVideo");
    call.freshFrame = false;
    call.requiresFreshFrame = true;
    call.frameBaseline = video.currentTime || 0;
    if (call.frameCallbackId && video.cancelVideoFrameCallback) {
      try { video.cancelVideoFrameCallback(call.frameCallbackId); } catch {}
    }
    if (video.requestVideoFrameCallback) {
      call.frameCallbackId = video.requestVideoFrameCallback(() => {
        if (currentCall?.id !== call.id) return;
        call.freshFrame = true;
        updateRemoteVideoVisibility(call);
      });
    }
    clearTimeout(call.videoPollTimer);
    const poll = () => {
      if (currentCall?.id !== call.id || !call.remoteVideoTrack) return;
      updateRemoteVideoVisibility(call);
      call.videoPollTimer = setTimeout(poll, 140);
    };
    poll();
  }

  function attachRemoteVideo(call, track) {
    clearTimeout(call.videoPollTimer);
    call.remoteVideoTrack = track;
    call.remoteVideoStream = new MediaStream([track]);
    call.hasRemoteVideo = false;
    const video = $("#remoteVideo");
    video.srcObject = call.remoteVideoStream;
    video.play().catch(() => {});
    track.onunmute = () => { if (currentCall?.id === call.id) { video.play().catch(() => {}); armRemoteVideo(call); } };
    track.onmute = () => {
      if (currentCall?.id !== call.id) return;
      call.hasRemoteVideo = false;
      setCallUi(call.uiMode);
    };
    track.onended = track.onmute;
    video.onloadeddata = () => updateRemoteVideoVisibility(call);
    video.onplaying = () => updateRemoteVideoVisibility(call);
    armRemoteVideo(call);
  }

  function handleCallMedia(data) {
    const call = currentCall;
    if (!call || call.id !== data.callId) return;
    call.peerVideoEnabled = Boolean(data.videoEnabled);
    if (!call.peerVideoEnabled) {
      call.hasRemoteVideo = false;
      setCallUi(call.uiMode);
      if (call.connected) startCallVoiceMeter(call);
    } else if (call.remoteVideoTrack) {
      $("#remoteVideo").play().catch(() => {});
      armRemoteVideo(call);
    }
  }

  function signalCallMedia(call, videoEnabled) {
    if (state.socket?.connected) state.socket.emit("call:media", { from: state.me.nick, callId: call.id, videoEnabled: Boolean(videoEnabled) });
  }

  async function startCall(video) {
    clearToasts();
    const chat = activeChat();
    if (!chat || chat.type !== "dm") return;
    if (currentCall) return toast("Сначала заверши текущий звонок");
    if (voice.current || !$("#roundModal").hidden) return toast("Сначала заверши запись", "error");
    if (!window.RTCPeerConnection || !navigator.mediaDevices?.getUserMedia) return toast("Для звонков нужен современный WebView и адрес https://", "error");
    const peer = chatPeer(chat);
    const id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    currentCall = newCallState({ id, peer: peer.nick, video, incoming: false });
    $("#toggleMic").classList.remove("off");
    $("#toggleCamera").classList.remove("off");
    $("#callAudioUnlock").hidden = true;
    $("#callStatus").textContent = video ? "Видеозвонок…" : "Гудки…";
    setCallUi("outgoing");
    Sound.startRing("outgoing");
    try {
      const result = await socketEmit("call:invite", { to: peer.nick, from: state.me.nick, video, callId: id }, 12000);
      if (!currentCall || currentCall.id !== id) return;
      if (result.callId) currentCall.id = result.callId;
      currentCall.timer = setTimeout(() => {
        if (currentCall?.id === id && !currentCall.connected) { toast("Никто не ответил"); finishCall(true); }
      }, 45000);
    } catch (error) {
      finishCall(false);
      toast(error.message, "error");
    }
  }

  function handleIncomingCall({ from, video, callId }) {
    clearToasts();
    if (!state.me) { state.pendingNativeInvites.push({ from, video, callId }); return; }
    if (currentCall?.id === callId) return;
    if (currentCall || voice.current || round.recorder?.state === "recording") { state.socket?.emit("call:reject", { from: state.me.nick, callId }); return; }
    currentCall = newCallState({ id: callId, peer: from, video: Boolean(video), incoming: true });
    $("#callAudioUnlock").hidden = true;
    $("#callStatus").textContent = video ? "Входящий видеозвонок" : "Входящий аудиозвонок";
    setCallUi("incoming");
    Sound.startRing("incoming");
    nativeCall("onIncomingCall", from, Boolean(video));
    currentCall.timer = setTimeout(() => {
      if (currentCall?.id === callId && currentCall.incoming) finishCall(true, "reject");
    }, 50000);
  }

  async function getCallMedia(video) {
    return navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: video ? { facingMode: { ideal: "user" }, width: { ideal: 1280 }, height: { ideal: 720 } } : false,
    });
  }

  function prepareCallLocalStream(call, stream) {
    call.localStream = stream;
    const videoTrack = stream.getVideoTracks()[0];
    if (videoTrack) {
      const settings = videoTrack.getSettings?.() || {};
      call.facingMode = settings.facingMode || "user";
      call.deviceId = settings.deviceId || "";
      videoTrack.onended = () => {
        if (currentCall?.id !== call.id || call.flipping) return;
        call.hasLocalVideo = false;
        call.cameraWanted = false;
        signalCallMedia(call, false);
        setCallUi(call.uiMode);
        toast("Камера отключилась — звонок продолжается по аудио", "error");
      };
    }
    const audioTrack = stream.getAudioTracks()[0];
    if (audioTrack) audioTrack.onended = () => {
      if (currentCall?.id === call.id) { toast("Микрофон отключился", "error"); finishCall(true); }
    };
    nativeCall("beginCallAudio", call.video);
    if (call.video) attachLocalVideo(call);
  }

  function createPeerConnection() {
    const call = currentCall;
    const pc = new RTCPeerConnection(RTC_CONFIG);
    call.pc = pc;
    call.localStream.getTracks().forEach((track) => pc.addTrack(track, call.localStream));
    pc.onicecandidate = (event) => {
      if (event.candidate && currentCall?.id === call.id) state.socket?.emit("call:ice", { from: state.me.nick, candidate: event.candidate.toJSON(), callId: call.id });
    };
    pc.ontrack = (event) => {
      if (currentCall?.id !== call.id) return;
      if (event.track.kind === "audio") {
        if (!call.remoteAudioStream) call.remoteAudioStream = new MediaStream();
        if (!call.remoteAudioStream.getAudioTracks().some((track) => track.id === event.track.id)) call.remoteAudioStream.addTrack(event.track);
        event.track.onended = () => {
          call.remoteAudioStream?.removeTrack(event.track);
          if (currentCall?.id === call.id && !call.remoteAudioStream?.getAudioTracks().length) stopCallVoiceMeter(call);
        };
        playRemoteAudio(call);
        if (call.connected) startCallVoiceMeter(call);
      } else if (event.track.kind === "video") attachRemoteVideo(call, event.track);
    };
    pc.onconnectionstatechange = () => {
      if (currentCall?.id !== call.id) return;
      if (pc.connectionState === "connected") markCallConnected();
      else if (["failed", "closed"].includes(pc.connectionState) && call.connected) { toast("Связь прервалась"); finishCall(false); }
      else if (pc.connectionState === "failed") { toast("Не удалось пробиться через сеть. Попробуйте с другого интернета.", "error"); finishCall(true); }
    };
    syncCallControls(call);
    return pc;
  }

  function startCallVoiceMeter(call) {
    if (call.meterRaf || !call.remoteAudioStream || currentCall?.id !== call.id || !call.connected) return;
    try {
      const ctx = Sound.ensure();
      if (!ctx) return;
      call.meterSource = ctx.createMediaStreamSource(call.remoteAudioStream);
      call.meterAnalyser = ctx.createAnalyser();
      call.meterAnalyser.fftSize = 64;
      call.meterAnalyser.smoothingTimeConstant = 0.76;
      call.meterSource.connect(call.meterAnalyser);
      const data = new Uint8Array(call.meterAnalyser.frequencyBinCount);
      const bars = $$("#callVoiceWaves i");
      const draw = () => {
        if (currentCall?.id !== call.id || !call.connected) return;
        call.meterAnalyser.getByteFrequencyData(data);
        const now = performance.now() / 420;
        bars.forEach((bar, index) => {
          const level = data[Math.min(data.length - 1, 1 + index * 2)] / 255;
          const idle = 0.045 + (Math.sin(now + index * 0.72) + 1) * 0.025;
          bar.style.height = `${7 + Math.max(level, idle) * 31}px`;
        });
        call.meterRaf = requestAnimationFrame(draw);
      };
      draw();
    } catch {}
  }

  function stopCallVoiceMeter(call) {
    cancelAnimationFrame(call.meterRaf);
    call.meterRaf = 0;
    try { call.meterSource?.disconnect(); } catch {}
    try { call.meterAnalyser?.disconnect(); } catch {}
    call.meterSource = null; call.meterAnalyser = null;
  }

  function markCallConnected() {
    const call = currentCall;
    if (!call || call.connected) return;
    call.connected = true;
    call.startedAt = Date.now();
    clearTimeout(call.timer);
    Sound.stopRing();
    $("#callStatus").textContent = "00:00";
    setCallUi("connected");
    playRemoteAudio(call);
    startCallVoiceMeter(call);
    nativeCall("onCallStarted");
    call.clockTimer = setInterval(() => {
      if (currentCall?.id === call.id) $("#callStatus").textContent = formatElapsed((Date.now() - call.startedAt) / 1000);
    }, 1000);
  }

  async function flushIce(call) {
    const queued = call.pendingIce.splice(0);
    for (const candidate of queued) { try { await call.pc.addIceCandidate(candidate); } catch {} }
  }

  async function acceptCall() {
    const call = currentCall;
    if (!call?.incoming) return;
    $("#acceptIncoming").disabled = true;
    try {
      const stream = await getCallMedia(call.video);
      if (currentCall?.id !== call.id) { stream.getTracks().forEach((track) => track.stop()); return; }
      prepareCallLocalStream(call, stream);
      createPeerConnection();
      call.incoming = false;
      await socketEmit("call:accept", { from: state.me.nick, callId: call.id });
      Sound.stopRing();
      nativeCall("onCallStarted");
      $("#callStatus").textContent = "Соединяем…";
      setCallUi("active");
    } catch (error) {
      toast(error.name === "NotAllowedError" ? "Для звонка разреши микрофон и камеру" : error.message, "error");
      finishCall(true, "reject");
    } finally { $("#acceptIncoming").disabled = false; }
  }

  async function handleCallAccept(data) {
    const call = currentCall;
    if (!call || call.id !== data.callId || call.incoming) return;
    try {
      clearTimeout(call.timer);
      Sound.stopRing();
      nativeCall("onCallStarted");
      $("#callStatus").textContent = "Соединяем…";
      setCallUi("active");
      const stream = await getCallMedia(call.video);
      if (currentCall?.id !== call.id) { stream.getTracks().forEach((track) => track.stop()); return; }
      prepareCallLocalStream(call, stream);
      const pc = createPeerConnection();
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      state.socket.emit("call:offer", { from: state.me.nick, sdp: pc.localDescription.toJSON(), callId: call.id });
    } catch (error) {
      toast(error.name === "NotAllowedError" ? "Разреши микрофон и камеру для звонка" : error.message, "error");
      finishCall(true);
    }
  }

  async function handleCallOffer(data) {
    const call = currentCall;
    if (!call?.pc || call.id !== data.callId) return;
    try {
      const sdp = typeof data.sdp === "string" ? { type: "offer", sdp: data.sdp } : data.sdp;
      await call.pc.setRemoteDescription(sdp);
      await flushIce(call);
      const answer = await call.pc.createAnswer();
      await call.pc.setLocalDescription(answer);
      state.socket.emit("call:answer", { from: state.me.nick, sdp: call.pc.localDescription.toJSON(), callId: call.id });
    } catch { toast("Не удалось установить звонок", "error"); finishCall(true); }
  }

  async function handleCallAnswer(data) {
    const call = currentCall;
    if (!call?.pc || call.id !== data.callId) return;
    try {
      const sdp = typeof data.sdp === "string" ? { type: "answer", sdp: data.sdp } : data.sdp;
      await call.pc.setRemoteDescription(sdp);
      await flushIce(call);
    } catch { toast("Ошибка соединения", "error"); finishCall(true); }
  }

  async function handleCallIce(data) {
    const call = currentCall;
    if (!call || call.id !== data.callId || !data.candidate) return;
    if (!call.pc || !call.pc.remoteDescription) call.pendingIce.push(data.candidate);
    else { try { await call.pc.addIceCandidate(data.candidate); } catch {} }
  }

  function finishCall(notifyPeer = true, eventName = "end") {
    const call = currentCall;
    if (!call) return;
    if (notifyPeer && state.socket?.connected) state.socket.emit(eventName === "reject" ? "call:reject" : "call:end", { from: state.me.nick, callId: call.id });
    currentCall = null;
    clearTimeout(call.timer);
    clearInterval(call.clockTimer);
    clearTimeout(call.videoPollTimer);
    const remoteVideo = $("#remoteVideo");
    if (call.frameCallbackId && remoteVideo.cancelVideoFrameCallback) { try { remoteVideo.cancelVideoFrameCallback(call.frameCallbackId); } catch {} }
    Sound.stopRing();
    stopCallVoiceMeter(call);
    const tracks = new Set(call.localStream?.getTracks() || []);
    call.pendingCameraStream?.getTracks().forEach((track) => tracks.add(track));
    tracks.forEach((track) => { track.onended = null; try { track.stop(); } catch {} });
    try { call.pc?.close(); } catch {}
    $("#localVideo").srcObject = null;
    remoteVideo.pause(); remoteVideo.srcObject = null;
    const remoteAudio = $("#remoteAudio");
    remoteAudio.pause(); remoteAudio.srcObject = null;
    $("#callModal").classList.remove("has-remote-video", "ringing");
    $("#callModal").hidden = true;
    $("#callAudioUnlock").hidden = true;
    nativeCall("keepScreenOn", Boolean(voice.current?.phase === "recording"));
    nativeCall("endCallAudio");
    nativeCall("onCallStarted");
  }

  function toggleCallTrack(kind) {
    const call = currentCall;
    if (!call?.localStream) return;
    const tracks = kind === "audio" ? call.localStream.getAudioTracks() : call.localStream.getVideoTracks().filter((track) => track.readyState === "live");
    const track = tracks[0];
    if (!track) {
      if (kind === "video") flipCallCamera(true);
      return;
    }
    track.enabled = !track.enabled;
    if (kind === "video") {
      call.cameraWanted = track.enabled;
      call.hasLocalVideo = track.enabled && $("#localVideo").videoWidth > 0;
      signalCallMedia(call, track.enabled);
      if (track.enabled) attachLocalVideo(call);
      else setCallUi(call.uiMode);
    }
    syncCallControls(call);
  }

  function toggleCallSpeaker() {
    const call = currentCall;
    if (!call) return;
    call.speakerOn = !call.speakerOn;
    if (native) nativeCall("setSpeakerphoneOn", call.speakerOn);
    else $("#remoteAudio").muted = !call.speakerOn;
    syncCallControls(call);
  }

  async function acquireCallCamera(call, choice) {
    const stream = await navigator.mediaDevices.getUserMedia({ video: choice.constraints, audio: false });
    if (currentCall?.id !== call.id) { stream.getTracks().forEach((track) => track.stop()); return null; }
    call.pendingCameraStream = stream;
    const track = stream.getVideoTracks()[0];
    const previewStream = new MediaStream([track]);
    $("#localVideo").srcObject = previewStream;
    try { await waitForVideoFrames($("#localVideo"), 4000); }
    catch (error) { stream.getTracks().forEach((item) => item.stop()); throw error; }
    return stream;
  }

  async function flipCallCamera(forceEnable = false) {
    const call = currentCall;
    if (!call?.video || !call.pc || call.flipping) return;
    const oldTrack = call.localStream?.getVideoTracks().find((track) => track.readyState === "live") || null;
    const sender = call.pc.getSenders().find((item) => item.track?.kind === "video" || (!item.track && call.video));
    if (!sender && !oldTrack) return toast("Видеотракт ещё не готов — попробуй через секунду", "error");
    const oldFacing = call.facingMode;
    const oldDevice = call.deviceId || oldTrack?.getSettings?.().deviceId || "";
    const targetFacing = oldFacing === "user" ? "environment" : "user";
    const wanted = forceEnable || call.cameraWanted;
    call.flipping = true;
    call.hasLocalVideo = false;
    signalCallMedia(call, false);
    setCallUi(call.uiMode);
    try {
      const choice = await cameraChoice(oldDevice, targetFacing, { width: 1280, height: 720 });
      if (currentCall?.id !== call.id) return;
      if (sender) await sender.replaceTrack(null);
      if (oldTrack) { oldTrack.onended = null; oldTrack.stop(); call.localStream.removeTrack(oldTrack); }
      await new Promise((resolve) => setTimeout(resolve, 90));
      let stream = null, restored = false;
      try { stream = await acquireCallCamera(call, choice); }
      catch {
        const fallback = oldDevice
          ? { constraints: { deviceId: { exact: oldDevice }, facingMode: { ideal: oldFacing }, width: { ideal: 1280 }, height: { ideal: 720 } } }
          : { constraints: { facingMode: { ideal: oldFacing }, width: { ideal: 1280 }, height: { ideal: 720 } } };
        try { stream = await acquireCallCamera(call, fallback); restored = true; } catch {}
      }
      if (currentCall?.id !== call.id) { stream?.getTracks().forEach((track) => track.stop()); return; }
      if (!stream) {
        call.cameraWanted = false;
        toast("Камера недоступна — звонок продолжается по аудио", "error");
        return;
      }
      const track = stream.getVideoTracks()[0];
      track.enabled = wanted;
      if (sender) await sender.replaceTrack(track);
      else call.pc.addTrack(track, call.localStream);
      call.localStream.addTrack(track);
      call.pendingCameraStream = null;
      call.deviceId = track.getSettings?.().deviceId || oldDevice;
      call.facingMode = restored ? oldFacing : (track.getSettings?.().facingMode || targetFacing);
      call.cameraWanted = wanted;
      track.onended = () => {
        if (currentCall?.id !== call.id || call.flipping) return;
        call.hasLocalVideo = false; call.cameraWanted = false;
        signalCallMedia(call, false); setCallUi(call.uiMode);
      };
      signalCallMedia(call, wanted);
      if (wanted) await attachLocalVideo(call);
      if (restored) toast("Вторая камера недоступна — вернул прежнюю");
    } catch (error) {
      if (currentCall?.id === call.id) toast("Не удалось переключить камеру. Аудио продолжает работать.", "error");
    } finally {
      if (currentCall?.id === call.id) {
        call.flipping = false;
        call.pendingCameraStream = null;
        setCallUi(call.uiMode);
      }
    }
  }

  function openMedia(url, kind) {
    $("#mediaContent").innerHTML =
      kind === "video"
        ? `<video src="${esc(url)}" controls autoplay playsinline></video>`
        : `<img src="${esc(url)}" alt="Фото">`;
    $("#mediaDownload").href = url;
    openModal("#mediaModal");
  }

  function confirmDialog(title, text, yesText = "Да") {
    return new Promise((resolve) => {
      $("#confirmTitle").textContent = title;
      $("#confirmText").textContent = text;
      $("#confirmYes").textContent = yesText;
      $("#confirmYes").onclick = () => {
        closeModal("#confirmModal");
        resolve(true);
      };
      $("#confirmModal").dataset.cancelBound = "1";
      openModal("#confirmModal");
      const handler = (event) => {
        if (
          event.target.closest("[data-close]") ||
          event.target === $("#confirmModal")
        ) {
          $("#confirmModal").removeEventListener("click", handler);
          resolve(false);
        }
      };
      $("#confirmModal").addEventListener("click", handler);
    });
  }

  function setAuthMode(mode) {
    state.authMode = mode === "register" ? "register" : "login";
    $$(".auth-tabs button").forEach((item) => item.classList.toggle("active", item.dataset.authMode === state.authMode));
    const register = state.authMode === "register";
    $("#authTitle").textContent = register ? "Твой новый Smile ✨" : "С возвращением!";
    $("#authSubtitle").textContent = register ? "Выбери ник — он будет только твоим" : "Твои люди уже ждут в Smile";
    $("#authPass").autocomplete = register ? "new-password" : "current-password";
    $("#authSubmit span").textContent = register ? "Создать мой Smile" : "Войти в Smile";
    $("#authHint").textContent = register
      ? "Ник: 3–20 букв, цифр или _. Пароль: минимум 4 символа."
      : "Войди один раз — аккаунт не слетит после закрытия";
    $("#authError").textContent = "";
  }

  function logoutLocal() {
    state.socket?.disconnect();
    state.socket = null;
    finishCall(false);
    if (voice.current) { voice.current.sending = false; cancelVoice(); }
    round.sending = false;
    cancelRound();
    pauseOtherPlayback();
    storage.set("smile-token", null);
    nativeCall("setPasswordChangeRequired", false);
    nativeCall("saveToken", "");
    nativeCall("setNick", "");
    Object.assign(state, {
      token: null, me: null, chats: [], activeChatId: null, connected: false,
      passwordForced: false, passwordChangePending: false, profileUser: null,
      adminData: null, adminUsers: [], adminAudit: [],
    });
    state.messages.clear();
    state.members.clear();
    state.users.clear();
    state.typing.clear();
    $$(".modal, .media-modal").forEach((modal) => { modal.hidden = true; });
    clearProfileEffects();
    $("#appView").hidden = true;
    $("#authView").hidden = false;
    $("#authPass").value = "";
    setAuthMode("login");
    document.title = "Smile — мессенджер";
    nativeCall("onReady");
    checkOwnerSetup();
  }

  function handleAuthRevoked(message) {
    if (state.revoking) return;
    state.revoking = true;
    clearToasts();
    const hadSession = Boolean(state.token || state.me);
    logoutLocal();
    if (hadSession && message) toast(message, "error");
    setTimeout(() => { state.revoking = false; }, 500);
  }

  function applySession(session) {
    state.token = session.token;
    state.me = rememberUser(session.user);
    storage.set("smile-token", state.token);
    nativeCall("setPasswordChangeRequired", Boolean(session.user.mustChangePassword));
    nativeCall("saveToken", state.token);
    nativeCall("setNick", session.user.nick);
  }

  async function enterApp(session, greeting = "") {
    clearToasts();
    applySession(session);
    $("#authView").hidden = true;
    $("#appView").hidden = false;
    applyTheme(state.theme);
    renderSidebar();
    loadAnnouncement();
    nativeCall("onReady");
    if (session.user.mustChangePassword) {
      openPasswordModal(true);
      return;
    }
    state.passwordForced = false;
    $("#passwordModal").hidden = true;
    connectSocket();
    await loadChats();
    await openInitialDesktopChat();
    api("/api/stats").then((stats) => { state.stats = stats; renderMore(); }).catch(() => {});
    const queued = state.pendingNativeInvites.splice(0);
    queued.forEach(handleIncomingCall);
    if (greeting) toast(greeting, "success");
  }

  async function restoreSession() {
    if (!state.token) return;
    try {
      const { user } = await api("/api/me", { timeout: 35000 });
      await enterApp({ token: state.token, user });
    } catch (error) {
      if (error.status === 401) logoutLocal();
      else showAuthOffline(error.message);
    }
  }

  function showAuthOffline(message) {
    $("#authView").hidden = false;
    $("#appView").hidden = true;
    $("#authError").textContent = `Не удалось связаться с сервером: ${message} Твой вход сохранён — проверим ещё раз автоматически.`;
    nativeCall("onReady");
    setTimeout(() => { if (state.token && !state.me) restoreSession(); }, 12000);
  }

  async function submitAuth(event) {
    event.preventDefault();
    Sound.ensure();
    const nick = $("#authNick").value.trim();
    const pass = $("#authPass").value;
    const button = $("#authSubmit");
    button.disabled = true;
    $("#authError").textContent = "";
    $("span", button).textContent = state.authMode === "login" ? "Открываю Smile…" : "Создаю аккаунт…";
    try {
      if (!native && "Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => {});
      const mode = state.authMode;
      const session = await api(`/api/${mode}`, { method: "POST", body: { nick, pass }, timeout: 35000 });
      $("#authPass").value = "";
      await enterApp(session, mode === "register"
        ? `Добро пожаловать, ${session.user.nick}! Твой ник закреплён за тобой 😊`
        : `С возвращением, ${displayName(session.user)}! 😊`);
    } catch (error) {
      $("#authError").textContent = error.message;
    } finally {
      button.disabled = false;
      $("span", button).textContent = state.authMode === "login" ? "Войти в Smile" : "Создать мой Smile";
    }
  }

  function openPasswordModal(forced = false) {
    if (!state.me && forced) return;
    if (forced) clearToasts();
    state.passwordForced = Boolean(forced);
    $("#passwordForm").reset();
    $("#passwordError").textContent = "";
    $("#passwordClose").hidden = state.passwordForced;
    $("#passwordLogout").hidden = !state.passwordForced;
    $("#passwordTitle").textContent = state.passwordForced ? "Нужен новый пароль" : "Сменить пароль";
    $("#passwordDescription").textContent = state.passwordForced
      ? "Владелец выдал временный пароль. В целях безопасности установи свой — только после этого откроются чаты."
      : "После смены старые сессии на других устройствах будут закрыты.";
    openModal("#passwordModal");
  }

  async function submitPassword(event) {
    event.preventDefault();
    const currentPassword = $("#currentPassword").value;
    const newPassword = $("#newPassword").value;
    const errorBox = $("#passwordError");
    if (newPassword !== $("#confirmPassword").value) {
      errorBox.textContent = "Новые пароли не совпадают";
      return;
    }
    const button = $("#passwordSubmit");
    button.disabled = true;
    errorBox.textContent = "";
    state.passwordChangePending = true;
    try {
      const session = await api("/api/account/password", { method: "POST", body: { currentPassword, newPassword } });
      state.passwordForced = false;
      $("#passwordModal").hidden = true;
      $("#passwordForm").reset();
      await enterApp(session, "Пароль обновлён 🔐");
    } catch (error) {
      errorBox.textContent = error.message;
    } finally {
      state.passwordChangePending = false;
      button.disabled = false;
    }
  }

  async function checkOwnerSetup() {
    try {
      const status = await api("/api/owner/status", { timeout: 10000 });
      state.ownerStatus = status;
      $("#ownerSetupLink").hidden = !(status.setupRequired && status.setupAvailable);
      $("#ownerPassLabel").textContent = status.accountExists ? "Текущий пароль аккаунта ApJIaH" : "Придумай пароль владельца";
    } catch { $("#ownerSetupLink").hidden = true; }
  }

  async function submitOwnerSetup(event) {
    event.preventDefault();
    const setupKey = $("#ownerSetupKey").value;
    const pass = $("#ownerSetupPass").value;
    $("#ownerSetupKey").value = "";
    const button = $("#ownerSetupSubmit");
    button.disabled = true;
    $("#ownerSetupError").textContent = "";
    try {
      const session = await api("/api/owner/bootstrap", {
        method: "POST", body: { nick: "ApJIaH", setupKey, pass }, timeout: 35000,
      });
      $("#ownerSetupPass").value = "";
      $("#ownerSetupLink").hidden = true;
      closeModal("#ownerSetupModal");
      await enterApp(session, "Владелец ApJIaH закреплён 🛡️");
    } catch (error) {
      $("#ownerSetupError").textContent = error.message;
    } finally {
      button.disabled = false;
      $("#ownerSetupKey").value = "";
    }
  }

  function showAnnouncement(announcement) {
    state.announcement = announcement || null;
    const bar = $("#announcementBar");
    if (!announcement?.text || storage.get("smile-announcement-dismissed") === String(announcement.updatedAt)) {
      bar.hidden = true;
      return;
    }
    $("#announcementText").textContent = announcement.text;
    bar.hidden = false;
  }

  async function loadAnnouncement() {
    try { const { announcement } = await api("/api/announcement"); showAnnouncement(announcement); } catch {}
  }

  async function copyText(text, successMessage = "Скопировано") {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const area = document.createElement("textarea");
        area.value = text; area.style.position = "fixed"; area.style.opacity = "0";
        document.body.append(area); area.select();
        const copied = document.execCommand("copy"); area.remove();
        if (!copied) throw new Error("copy");
      }
      toast(successMessage, "success");
      return true;
    } catch { toast(text); return false; }
  }

  /* Центр владельца — только публичные профили и агрегированные метаданные */
  let adminRequestSerial = 0;
  let adminSearchTimer = null;
  const ADMIN_ACTION_NAMES = {
    "owner.bootstrap": "Назначен владелец", "owner.password_changed": "Смена пароля владельца",
    "user.block": "Блокировка", "user.unblock": "Разблокировка",
    "user.sessions_revoke": "Отзыв сессий", "user.password_reset": "Сброс пароля",
    "announcement.publish": "Объявление опубликовано", "announcement.hide": "Объявление скрыто",
    "storage.manual_backup": "Ручная резервная копия",
  };

  function storageStatusHtml(storage, detailed = false) {
    if (!storage?.enabled) return `<div class="storage-status"><span class="storage-status-icon">💾</span><div><b>Локальное хранилище</b><p>Аккаунты на ephemeral-диске могут исчезнуть после пересоздания инстанса. Для staging подключи приватный Google Drive.</p></div><span class="storage-pill warn">НЕ НАСТРОЕНО</span></div>`;
    const failed = storage.lastError || storage.mediaSync?.failed;
    const pending = storage.pending || storage.mediaSync?.running;
    const stateClass = failed ? "error" : pending ? "warn" : "";
    const label = failed ? "ОШИБКА" : pending ? "СИНХРОНИЗАЦИЯ" : "ЗАЩИЩЕНО";
    const media = storage.mediaSync || {};
    return `<div class="storage-status"><span class="storage-status-icon">☁️</span><div><b>Google Drive · ${esc(storage.namespace)}</b><p>${failed ? `Требуется внимание: ${esc(storage.lastError || `не скопировано файлов: ${media.failed}`)}` : `Последняя копия: ${esc(formatDateTime(storage.lastBackupAt))} · ${storage.lastBackupDurationMs || 0} мс`}${detailed ? `<br>Медиа: ${media.uploaded || 0} скопировано, ${media.skipped || 0} уже в Drive, ${media.pending || 0} в очереди, ${media.failed || 0} ошибок.` : ""}</p></div><span class="storage-pill ${stateClass}">${label}</span></div>`;
  }

  function adminUsersHtml() {
    if (!state.adminUsers.length) return '<div class="admin-empty">По этому запросу никого не найдено.</div>';
    return state.adminUsers.map((user) => {
      const own = user.role === "owner";
      return `<article class="admin-user ${user.blockedAt ? "blocked" : ""}">
        ${avatarHtml(user, 44, true, user.online)}
        <div class="admin-user-name"><b>${esc(displayName(user))} ${own ? "🛡️" : esc(user.badge || "")}</b><small>@${esc(user.nick)}${user.pronouns ? ` · ${esc(user.pronouns)}` : ""}</small></div>
        <div class="admin-user-meta">${user.online ? "● в сети" : `был(а): ${esc(formatDateTime(user.lastSeenAt))}`}<br>${user.chatCount} чатов · ${user.messageCount} сообщений · сессий: ${user.activeSessions}${user.blockedAt ? `<br><span style="color:#d94463">Блок: ${esc(user.blockedReason || "без причины")}</span>` : ""}${user.mustChangePassword ? "<br>Ждёт смены временного пароля" : ""}</div>
        <div class="admin-user-actions">${own ? '<span class="storage-pill">ВЛАДЕЛЕЦ</span>' : `
          <button type="button" class="secondary-btn" data-admin-action="${user.blockedAt ? "unblock" : "block"}" data-nick="${esc(user.nick)}">${user.blockedAt ? "Разблокировать" : "Блокировать"}</button>
          <button type="button" class="secondary-btn" data-admin-action="revoke" data-nick="${esc(user.nick)}">Сессии</button>
          <button type="button" class="secondary-btn danger-outline" data-admin-action="reset" data-nick="${esc(user.nick)}">Сброс пароля</button>`}</div>
      </article>`;
    }).join("");
  }

  function renderAdmin() {
    const data = state.adminData;
    if (!data) return;
    $$("[data-admin-tab]").forEach((button) => button.classList.toggle("active", button.dataset.adminTab === state.adminTab));
    const content = $("#adminContent");
    if (state.adminTab === "overview") {
      const hours = Math.floor(data.uptimeSeconds / 3600), minutes = Math.floor((data.uptimeSeconds % 3600) / 60);
      content.innerHTML = `<div class="admin-stat-grid">
        <div class="admin-stat"><span>😊</span><b>${data.users}</b><small>аккаунтов · блок: ${data.blockedUsers}</small></div>
        <div class="admin-stat"><span>🟢</span><b>${data.onlineUsers}</b><small>сейчас в сети</small></div>
        <div class="admin-stat"><span>💬</span><b>${data.chats}</b><small>чатов · групп: ${data.groups}</small></div>
        <div class="admin-stat"><span>✉️</span><b>${data.messages}</b><small>сообщений · только счётчик</small></div>
      </div>
      <section class="admin-section"><h3>Постоянное хранилище</h3><p>Сервер восстанавливает базу до приёма подключений и честно сообщает о деградации.</p>${storageStatusHtml(data.storage, true)}</section>
      <section class="admin-section"><h3>Состояние сервера</h3><p>Аптайм: ${hours} ч ${minutes} мин · Node ${esc(data.node)}<br>База: ${formatBytes(data.databaseBytes)} · локальный кэш медиа: ${data.media.files} файлов, ${formatBytes(data.media.bytes)}</p></section>
      <div class="admin-privacy-note"><span>🔒</span><div><b>Приватность по архитектуре.</b> В панели нет API для чтения личных сообщений, просмотра токенов или хешей паролей. Временный пароль после сброса показывается один раз и не пишется в аудит.</div></div>`;
    } else if (state.adminTab === "users") {
      content.innerHTML = `<div class="admin-search"><input id="adminUserSearch" type="search" maxlength="40" placeholder="Ник или отображаемое имя…" value="${esc(state.adminQuery || "")}" autocomplete="off" /><button type="button" class="secondary-btn" data-admin-action="search">Найти</button></div><div id="adminUserList" class="admin-user-list">${adminUsersHtml()}</div><div class="admin-privacy-note"><span>🛡️</span>Блокировка и сброс пароля мгновенно закрывают все активные socket и REST-сессии пользователя. Аккаунт владельца защищён от этих действий.</div>`;
    } else if (state.adminTab === "broadcast") {
      const item = data.announcement || {};
      content.innerHTML = `<form id="adminAnnouncementForm" class="admin-section admin-form-card"><h3>📣 Объявление для всех</h3><p>Появится поверх Smile у подключённых пользователей сразу и у остальных при следующем входе. Личные чаты не затрагиваются.</p><label class="field"><span>Текст · до 280 символов</span><textarea id="adminAnnouncementText" maxlength="280" rows="4" placeholder="Например: сегодня обновление Smile…">${esc(item.text || "")}</textarea></label><label class="switch-line"><input id="adminAnnouncementEnabled" type="checkbox" ${item.enabled ? "checked" : ""} /> Показывать объявление</label><button id="adminAnnouncementSubmit" class="primary-btn" type="submit">Опубликовать</button>${item.updatedAt ? `<p style="margin-top:12px">Последнее изменение: ${esc(formatDateTime(item.updatedAt))} · ${esc(item.by || "")}</p>` : ""}</form>`;
    } else {
      const backups = data.backups?.length
        ? data.backups.map((file) => `<div class="admin-backup-row"><code>${esc(file.name)}</code><span>${formatBytes(file.size)} · ${esc(formatDateTime(file.createdAt))}</span></div>`).join("")
        : `<div class="admin-empty">${data.backupsError ? esc(data.backupsError) : "Автоматические дневные копии появятся после первой синхронизации Drive."}</div>`;
      const audit = state.adminAudit.length
        ? state.adminAudit.map((entry) => {
          const details = Object.entries(entry.details || {}).map(([key, value]) => `${key}: ${value}`).join(" · ");
          return `<div class="admin-audit-row"><time>${esc(formatDateTime(entry.at))}</time><div><b>${esc(ADMIN_ACTION_NAMES[entry.action] || entry.action)}</b> · ${esc(entry.actor)}${entry.target ? ` → @${esc(entry.target)}` : ""}${details ? `<p>${esc(details)}</p>` : ""}</div></div>`;
        }).join("")
        : '<div class="admin-empty">История действий пока пуста.</div>';
      content.innerHTML = `<section class="admin-section"><div class="admin-section-head"><h3>☁️ Google Drive</h3><button type="button" id="adminBackupBtn" class="primary-btn" data-admin-action="backup" ${data.storage.enabled ? "" : "disabled"}>Создать копию сейчас</button></div>${storageStatusHtml(data.storage, true)}<p style="margin-top:12px">Ежедневный снапшот создаётся автоматически. Ручная копия сначала проверяет, что все локальные медиа догружены в Drive.</p><div class="admin-backup-list">${backups}</div></section><section class="admin-section"><h3>Журнал действий</h3><p>Последние ${state.adminAudit.length} событий. Содержимое сообщений и секреты сюда не записываются.</p><div class="admin-audit-list">${audit}</div></section>`;
    }
  }

  async function refreshAdmin(showLoading = true) {
    if (state.me?.role !== "owner") return;
    const serial = ++adminRequestSerial;
    const content = $("#adminContent");
    if (showLoading) content.innerHTML = '<div class="admin-loading"><span></span>Загружаю безопасные метаданные…</div>';
    $("#adminNotice").hidden = true;
    try {
      const requests = [api("/api/admin/overview")];
      if (state.adminTab === "users") requests.push(api(`/api/admin/users?limit=100&q=${encodeURIComponent(state.adminQuery || "")}`));
      if (state.adminTab === "storage") requests.push(api("/api/admin/audit?limit=150"));
      const [overview, extra] = await Promise.all(requests);
      if (serial !== adminRequestSerial) return;
      state.adminData = overview;
      if (state.adminTab === "users" && extra) state.adminUsers = extra.users;
      if (state.adminTab === "storage" && extra) state.adminAudit = extra.audit;
      renderAdmin();
    } catch (error) {
      if (serial !== adminRequestSerial) return;
      const notice = $("#adminNotice");
      notice.textContent = error.message; notice.className = "admin-notice error"; notice.hidden = false;
      if (!state.adminData) content.innerHTML = `<div class="admin-empty">${esc(error.message)}<br><br><button type="button" class="secondary-btn" data-admin-action="retry">Повторить</button></div>`;
    }
  }

  async function refreshAdminUsers() {
    if (state.me?.role !== "owner" || state.adminTab !== "users") return;
    const serial = ++adminRequestSerial;
    try {
      const { users } = await api(`/api/admin/users?limit=100&q=${encodeURIComponent(state.adminQuery || "")}`);
      if (serial !== adminRequestSerial) return;
      state.adminUsers = users;
      const list = $("#adminUserList");
      if (list) list.innerHTML = adminUsersHtml();
    } catch (error) { toast(error.message, "error"); }
  }

  function openAdmin(tab = "overview") {
    if (state.me?.role !== "owner") return toast("Панель доступна только владельцу", "error");
    state.adminTab = tab;
    state.adminData = null;
    openModal("#adminModal");
    $$("[data-admin-tab]").forEach((button) => button.classList.toggle("active", button.dataset.adminTab === tab));
    refreshAdmin();
  }

  function switchAdminTab(tab) {
    if (!["overview", "users", "broadcast", "storage"].includes(tab)) return;
    state.adminTab = tab;
    state.adminData = null;
    refreshAdmin();
  }

  function openModeration(action, nick) {
    const configs = {
      block: ["Заблокировать аккаунт?", `@${nick} сразу потеряет доступ к чатам и звонкам. Переписка не удаляется.`, "Заблокировать", true],
      unblock: ["Снять блокировку?", `@${nick} снова сможет войти со своим паролем. Старые сессии не восстанавливаются.`, "Разблокировать", false],
      revoke: ["Завершить все сессии?", `Все устройства @${nick} будут отключены. Пользователь сможет войти снова по паролю.`, "Завершить сессии", false],
      reset: ["Сбросить пароль?", `Старый пароль и все сессии @${nick} перестанут работать. Smile создаст одноразовый временный пароль.`, "Сбросить пароль", false],
    };
    if (!configs[action]) return;
    const [title, text, button, reason] = configs[action];
    state.pendingModeration = { action, nick };
    $("#moderationTitle").textContent = title;
    $("#moderationText").textContent = text;
    $("#moderationSubmit").textContent = button;
    $("#moderationSubmit").classList.toggle("danger-btn", action !== "unblock");
    $("#moderationReasonWrap").hidden = !reason;
    $("#moderationReason").value = reason ? "Нарушение правил Smile" : "";
    $("#moderationError").textContent = "";
    openModal("#moderationModal");
  }

  async function submitModeration(event) {
    event.preventDefault();
    const pending = state.pendingModeration;
    if (!pending) return;
    const routes = {
      block: "/block", unblock: "/block", revoke: "/sessions/revoke", reset: "/password-reset",
    };
    const body = pending.action === "block" ? { blocked: true, reason: $("#moderationReason").value } : pending.action === "unblock" ? { blocked: false } : {};
    const button = $("#moderationSubmit");
    button.disabled = true;
    try {
      const data = await api(`/api/admin/users/${encodeURIComponent(pending.nick)}${routes[pending.action]}`, { method: "POST", body });
      closeModal("#moderationModal");
      if (pending.action === "reset") {
        $("#tempPasswordNick").textContent = `@${pending.nick}`;
        $("#tempPasswordValue").textContent = data.temporaryPassword;
        openModal("#tempPasswordModal");
      }
      const notice = $("#adminNotice");
      notice.textContent = pending.action === "reset" ? `Пароль @${pending.nick} сброшен. Все старые сессии закрыты.` : "Действие выполнено и записано в аудит ✓";
      notice.className = "admin-notice"; notice.hidden = false;
      state.pendingModeration = null;
      await refreshAdminUsers();
    } catch (error) { $("#moderationError").textContent = error.message; }
    finally { button.disabled = false; }
  }

  async function submitAdminAnnouncement(event) {
    event.preventDefault();
    const button = $("#adminAnnouncementSubmit");
    button.disabled = true;
    try {
      const enabled = $("#adminAnnouncementEnabled").checked;
      await api("/api/admin/announcement", { method: "POST", body: { text: $("#adminAnnouncementText").value, enabled } });
      toast(enabled ? "Объявление опубликовано 📣" : "Объявление скрыто", "success");
      await refreshAdmin(false);
    } catch (error) { toast(error.message, "error"); }
    finally { button.disabled = false; }
  }

  async function createAdminBackup() {
    const button = $("#adminBackupBtn");
    if (button) { button.disabled = true; button.textContent = "Проверяю медиа и Drive…"; }
    try {
      const data = await api("/api/admin/backup", { method: "POST", body: {}, timeout: 10 * 60 * 1000 });
      toast(`Копия создана: ${data.snapshot.name}`, "success");
      await refreshAdmin(false);
    } catch (error) { toast(error.message, "error"); if (button) { button.disabled = false; button.textContent = "Повторить копию"; } }
  }

  function switchTab(tab) {
    const pages = {
      chats: ["Сообщения", "Поиск по чатам"],
      friends: ["Друзья", "Поиск по друзьям"],
      calls: ["Звонки", "Поиск по друзьям"],
      more: ["Настройки", "Поиск"],
    };
    if (!pages[tab]) tab = "chats";
    state.sideTab = tab;
    $$(".side-page").forEach((page) =>
      page.classList.toggle("active", page.dataset.page === tab),
    );
    $$(".app-rail [data-tab]").forEach((button) =>
      button.classList.toggle("active", button.dataset.tab === tab),
    );
    $("#appView").dataset.sideTab = tab;
    $("#sideTitle").textContent = pages[tab][0];
    $("#chatSearch").placeholder = pages[tab][1];
    $("#appView").classList.remove("chat-open");
    if (tab === "more")
      api("/api/stats")
        .then((stats) => {
          state.stats = stats;
          renderMore();
        })
        .catch(() => {});
  }

  function handleAction(action) {
    if (action === "add-friend") {
      $("#friendError").textContent = "";
      $("#friendLookup").hidden = true;
      openModal("#addFriendModal");
    } else if (action === "new-group") {
      $("#groupError").textContent = "";
      openModal("#groupModal");
    } else if (action === "own-profile") openProfile(state.me.nick);
    else if (action === "more") switchTab("more");
    else if (action === "decorations") openProfileEditor(false);
    else if (action === "edit-profile") openProfileEditor(true);
    else if (action === "admin") openAdmin();
    else if (action === "change-password") openPasswordModal(false);
    else if (action === "notifications") Notification.requestPermission().then(() => { renderMore(); toast("Уведомления включены 🔔", "success"); });
    else if (action === "copy-invite") copyText(`Заходи в Smile 😊 ${location.origin} — мой ник: ${state.me.nick}`, "Приглашение скопировано 💌");
    else if (action === "logout") {
      confirmDialog("Выйти из Smile?", "Переписка останется на сервере. В следующий раз войдёшь по нику и паролю.", "Выйти").then((yes) => { if (yes) logoutLocal(); });
    }
  }

  function bindEvents() {
    document.addEventListener("pointerdown", () => Sound.ensure(), {
      once: true,
    });
    $("#authForm").addEventListener("submit", submitAuth);
    $("#ownerSetupLink").addEventListener("click", () => { $("#ownerSetupError").textContent = ""; openModal("#ownerSetupModal"); });
    $("#ownerSetupForm").addEventListener("submit", submitOwnerSetup);
    $("#passwordForm").addEventListener("submit", submitPassword);
    $("#passwordLogout").addEventListener("click", () => { state.passwordForced = false; logoutLocal(); });
    $("#dismissAnnouncement").addEventListener("click", () => {
      if (state.announcement?.updatedAt) storage.set("smile-announcement-dismissed", String(state.announcement.updatedAt));
      $("#announcementBar").hidden = true;
    });
    $("#adminRefresh").addEventListener("click", () => refreshAdmin());
    $("#moderationForm").addEventListener("submit", submitModeration);
    $("#copyTempPassword").addEventListener("click", () => copyText($("#tempPasswordValue").textContent, "Временный пароль скопирован"));
    document.addEventListener("submit", (event) => {
      if (event.target.id === "adminAnnouncementForm") submitAdminAnnouncement(event);
    });
    document.addEventListener("input", (event) => {
      if (event.target.id !== "adminUserSearch") return;
      state.adminQuery = event.target.value;
      clearTimeout(adminSearchTimer);
      adminSearchTimer = setTimeout(refreshAdminUsers, 280);
    });
    $$(".auth-tabs button").forEach((button) =>
      button.addEventListener("click", () => setAuthMode(button.dataset.authMode)),
    );
    $("#showPass").addEventListener("click", () => {
      const input = $("#authPass");
      input.type = input.type === "password" ? "text" : "password";
    });

    document.addEventListener("click", async (event) => {
      const close = event.target.closest("[data-close]");
      if (close) {
        closeModal(close.closest(".modal, .media-modal"));
        return;
      }
      if (event.target.classList.contains("modal")) {
        closeModal(event.target);
        return;
      }
      const adminTab = event.target.closest("[data-admin-tab]")?.dataset.adminTab;
      if (adminTab) { switchAdminTab(adminTab); return; }
      const adminButton = event.target.closest("[data-admin-action]");
      if (adminButton) {
        const command = adminButton.dataset.adminAction;
        if (["block", "unblock", "revoke", "reset"].includes(command)) openModeration(command, adminButton.dataset.nick);
        else if (command === "backup") createAdminBackup();
        else if (command === "retry") refreshAdmin();
        else if (command === "search") refreshAdminUsers();
        return;
      }
      const action = event.target.closest("[data-action]")?.dataset.action;
      if (action) {
        handleAction(action);
        return;
      }
      const tab = event.target.closest("[data-tab]")?.dataset.tab;
      if (tab) {
        switchTab(tab);
        return;
      }
      const profileButton = event.target.closest("[data-profile-nick]");
      if (profileButton) {
        event.stopPropagation();
        openProfile(profileButton.dataset.profileNick);
        return;
      }
      const quickCall = event.target.closest("[data-call-chat]");
      if (quickCall) {
        event.stopPropagation();
        const chatId = quickCall.dataset.callChat;
        const video = quickCall.dataset.callVideo === "true";
        await openChat(chatId);
        if (state.activeChatId === chatId) startCall(video);
        return;
      }
      const chatItem = event.target.closest("[data-chat-id]");
      if (chatItem) {
        openChat(chatItem.dataset.chatId);
        return;
      }
      const media = event.target.closest(".media-open");
      if (media) {
        openMedia(media.dataset.url, media.dataset.kind);
        return;
      }
      const roundNode = event.target.closest("[data-round]");
      if (roundNode) {
        const video = $("video", roundNode);
        if (video.paused) {
          pauseOtherPlayback(video);
          video.muted = false;
          video.currentTime = 0;
          video.play().catch(() => toast("Нажми ещё раз, чтобы включить звук"));
          roundNode.classList.add("playing");
        } else {
          video.pause();
          roundNode.classList.remove("playing");
        }
        video.onended = () => roundNode.classList.remove("playing");
        return;
      }
      const profileMedia = event.target.closest("[data-profile-media]");
      if (profileMedia) {
        $(profileMedia.dataset.profileMedia === "avatar" ? "#avatarInput" : "#bannerInput").click();
        return;
      }
      const profileAction = event.target.closest("[data-profile-action]");
      if (profileAction) {
        const kind = profileAction.dataset.profileAction;
        const nick = profileAction.dataset.nick;
        closeModal("#profileModal");
        if (kind === "decor" || kind === "edit") {
          openProfileEditor(kind === "edit");
        } else {
          try {
            const { chat } = await api("/api/add-friend", { method: "POST", body: { nick } });
            await loadChats();
            await openChat(chat.id);
            if (kind === "call") startCall(profileAction.dataset.video === "true");
          } catch (error) { toast(error.message, "error"); }
        }
        return;
      }
      const frame = event.target.closest("[data-frame]");
      if (frame) return saveProfile({ frame: frame.dataset.frame });
      const effect = event.target.closest("[data-effect]");
      if (effect) return saveProfile({ effect: effect.dataset.effect });
      const badge = event.target.closest("[data-badge]");
      if (badge) return toggleBadgeShelf(badge.dataset.badge);
      const accent = event.target.closest("[data-accent]");
      if (accent) {
        $("#ownAccent").value = accent.dataset.accent;
        $$("[data-accent]").forEach((item) => item.classList.toggle("selected", item === accent));
        return;
      }
      const theme = event.target.closest("[data-theme]");
      if (theme) {
        applyTheme(theme.dataset.theme);
        renderDecor();
        return;
      }
      const pack = event.target.closest("[data-pack]");
      if (pack) applyPack(pack.dataset.pack);
      const groupIcon = event.target.closest("[data-group-icon]");
      if (groupIcon) {
        state.groupIcon = groupIcon.dataset.groupIcon;
        $("#groupIconPreview").textContent = state.groupIcon;
        $$("[data-group-icon]").forEach((item) =>
          item.classList.toggle("active", item === groupIcon),
        );
      }
    });

    $("#chatSearch").addEventListener("input", renderSidebar);
    $("#backToChats").addEventListener("click", () => {
      if (voice.current) cancelVoice();
      $("#appView").classList.remove("chat-open");
      state.activeChatId = null;
      $("#activeChat").hidden = true;
      $("#emptyChat").hidden = false;
      renderSidebar();
    });
    $("#chatPeerButton").addEventListener("click", () => {
      const chat = activeChat();
      if (chat?.type === "dm") openProfile(chatPeer(chat).nick);
      else if (chat) openGroupInfo(chat);
    });
    $("#chatInfoBtn").addEventListener("click", () => {
      const chat = activeChat();
      if (chat?.type === "dm") openProfile(chatPeer(chat).nick);
      else if (chat) openGroupInfo(chat);
    });
    $("#composer").addEventListener("submit", sendText);
    $("#messageInput").addEventListener("input", () => {
      autoGrowComposer();
      updateComposerMode();
      if (Date.now() - state.lastTypingSent > 1100 && state.activeChatId) {
        state.lastTypingSent = Date.now();
        state.socket?.emit("typing", { chatId: state.activeChatId });
      }
    });
    $("#messageInput").addEventListener("keydown", (event) => {
      if (
        event.key === "Enter" &&
        !event.shiftKey &&
        window.innerWidth > MOBILE_WIDTH
      ) {
        event.preventDefault();
        $("#composer").requestSubmit();
      }
    });
    $("#attachBtn").addEventListener("click", () => $("#fileInput").click());
    $("#fileInput").addEventListener("change", () =>
      sendAttachments([...$("#fileInput").files]),
    );
    $("#voiceBtn").addEventListener("click", startVoiceRecording);
    $("#voiceCancelBtn").addEventListener("click", () => cancelVoice(true));
    $("#voiceSendBtn").addEventListener("click", () => {
      const session = voice.current;
      if (!session) return;
      if (session.phase === "ready") uploadVoiceRecording(session);
      else finishVoiceRecording(session, true);
    });
    $("#roundBtn").addEventListener("click", openRound);
    $("#emojiBtn").addEventListener("click", () => {
      $("#emojiPanel").hidden = !$("#emojiPanel").hidden;
    });
    $("#emojiPanel").innerHTML = EMOJIS.map(
      (emoji) =>
        `<button type="button" data-emoji="${emoji}">${emoji}</button>`,
    ).join("");
    $("#emojiPanel").addEventListener("click", (event) => {
      const button = event.target.closest("[data-emoji]");
      if (!button) return;
      const input = $("#messageInput");
      const start = input.selectionStart;
      const end = input.selectionEnd;
      input.value =
        input.value.slice(0, start) +
        button.dataset.emoji +
        input.value.slice(end);
      input.selectionStart = input.selectionEnd =
        start + button.dataset.emoji.length;
      input.focus();
      autoGrowComposer();
      updateComposerMode();
    });

    let lookupTimer;
    $("#friendNick").addEventListener("input", () => {
      clearTimeout(lookupTimer);
      lookupTimer = setTimeout(lookupFriend, 420);
    });
    $("#addFriendForm").addEventListener("submit", submitFriend);
    $("#groupForm").addEventListener("submit", submitGroup);
    $("#groupIcons").innerHTML = GROUP_ICONS.map(
      (icon) =>
        `<button type="button" class="${icon === state.groupIcon ? "active" : ""}" data-group-icon="${icon}">${icon}</button>`,
    ).join("");

    ["#ownStatus", "#ownAbout", "#ownDisplayName"].forEach((selector) => $(selector).addEventListener("input", updateProfileFieldCounts));
    $("#ownAccent").addEventListener("input", () => $$("[data-accent]").forEach((item) => item.classList.toggle("selected", item.dataset.accent === lower($("#ownAccent").value))));
    $("#saveStatusBtn").addEventListener("click", saveProfileFields);
    $("#bannerRemoveBtn").addEventListener("click", () => saveProfile({ banner: "" }, "Баннер убран · используется твой цвет"));
    $("#avatarUploadBtn").addEventListener("click", () =>
      $("#avatarInput").click(),
    );
    $("#bannerUploadBtn").addEventListener("click", () =>
      $("#bannerInput").click(),
    );
    $("#avatarInput").addEventListener("change", () =>
      changeProfileImage("avatar", $("#avatarInput").files[0]),
    );
    $("#bannerInput").addEventListener("change", () =>
      changeProfileImage("banner", $("#bannerInput").files[0]),
    );

    $("#roundRecordBtn").addEventListener("click", () => {
      if (round.blob) uploadRoundBlob();
      else stopRoundRecording();
    });
    $("#roundCancel").addEventListener("click", cancelRound);
    $("#roundCancelText").addEventListener("click", cancelRound);
    $("#roundFlipBtn").addEventListener("click", flipRoundCamera);
    $("#audioCallBtn").addEventListener("click", () => startCall(false));
    $("#videoCallBtn").addEventListener("click", () => startCall(true));
    $("#acceptIncoming").addEventListener("click", acceptCall);
    $("#rejectIncoming").addEventListener("click", () => finishCall(true, "reject"));
    $("#hangupBtn").addEventListener("click", () => finishCall(true));
    $("#toggleMic").addEventListener("click", () => toggleCallTrack("audio"));
    $("#toggleCamera").addEventListener("click", () => toggleCallTrack("video"));
    $("#toggleSpeaker").addEventListener("click", toggleCallSpeaker);
    $("#flipCallCamera").addEventListener("click", () => flipCallCamera());
    $("#callAudioUnlock").addEventListener("click", () => { Sound.ensure(); if (currentCall) playRemoteAudio(currentCall); });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (voice.current?.phase === "recording") finishVoiceRecording(voice.current, false);
        if (round.recorder?.state === "recording" && !round.stopping) {
          toast("Smile свёрнут — записанный кружок сохраняется");
          stopRoundRecording();
        }
      } else if (state.me && !state.me.mustChangePassword) {
        loadChats().catch(() => {});
        syncActiveChat();
        markActiveRead();
      }
    });
    document.addEventListener("keydown", (event) => {
      if (
        event.key === "Escape" &&
        !closeTopModal() &&
        !$("#mediaModal").hidden
      )
        closeModal("#mediaModal");
    });
    window.addEventListener("pagehide", () => {
      if (voice.current) {
        voice.current.cancelled = true;
        try { if (voice.current.recorder?.state !== "inactive") voice.current.recorder.stop(); } catch {}
        cleanupVoiceSession(voice.current);
        voice.current = null;
      }
      if (!$("#roundModal").hidden && !round.sending) cancelRound();
      else stopRoundTracks();
    });
  }

  function openGroupInfo(chat) {
    const members = chat.members
      .map((nick) => getUser(nick) || { nick })
      .map(
        (user) =>
          `<div class="chat-item" data-profile-nick="${esc(user.nick)}">${avatarHtml(user, 40)}<div class="chat-copy"><b>${esc(displayName(user))} ${esc(user.badge || "")}</b><div class="chat-preview">@${esc(user.nick)}${user.status ? ` · ${esc(user.status)}` : ""}</div></div></div>`,
      )
      .join("");
    $("#groupInfoContent").innerHTML =
      `<div class="modal-icon">${esc(chat.icon || "😊")}</div><h2 style="text-align:center">${esc(chat.name)}</h2><p class="muted" style="text-align:center">${chat.members.length} участников</p><div style="max-height:52vh;overflow:auto;margin-top:14px">${members}</div>`;
    openModal("#groupInfoModal");
  }

  function initFloatingEmojis() {
    const icons = [
      "😊",
      "💜",
      "✨",
      "💬",
      "🎥",
      "🩸",
      "🎩",
      "🌸",
      "🔥",
      "🎮",
      "😎",
      "⚡",
      "🃏",
      "🌌",
    ];
    $("#floatEmojis").innerHTML = Array.from(
      { length: 18 },
      (_, i) =>
        `<span class="float-emoji" style="left:${(i * 17) % 96}%;font-size:${20 + (i % 4) * 9}px;animation-duration:${11 + (i % 6) * 2}s;animation-delay:${-i * 1.7}s">${icons[i % icons.length]}</span>`,
    ).join("");
  }

  window.smileOpenChat = (chatId) => {
    if (state.me) openChat(chatId);
    else setTimeout(() => window.smileOpenChat(chatId), 700);
  };
  window.smileIncomingCall = (from, video, callId) =>
    handleIncomingCall({
      from,
      video: Boolean(video),
      callId: callId || `native-${Date.now()}`,
    });
  window.smileBack = () => {
    if (currentCall) {
      finishCall(true);
      return true;
    }
    if (!$("#mediaModal").hidden) {
      closeModal("#mediaModal");
      return true;
    }
    if (closeTopModal()) return true;
    if (!$("#emojiPanel").hidden) {
      $("#emojiPanel").hidden = true;
      return true;
    }
    if (voice.current && $("#appView").classList.contains("chat-open")) {
      cancelVoice(true);
      return true;
    }
    if ($("#appView").classList.contains("chat-open")) {
      $("#backToChats").click();
      return true;
    }
    return false;
  };

  let mobileLayout = window.innerWidth <= MOBILE_WIDTH;
  window.addEventListener("resize", () => {
    const nextMobile = window.innerWidth <= MOBILE_WIDTH;
    if (mobileLayout && !nextMobile) openInitialDesktopChat();
    mobileLayout = nextMobile;
  });
  applyTheme(state.theme);
  initFloatingEmojis();
  bindEvents();
  updateComposerMode();
  checkOwnerSetup();
  restoreSession();
})();
