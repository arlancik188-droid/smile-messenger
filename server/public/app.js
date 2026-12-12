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

  function toast(text, kind = "") {
    if (native && kind === "error" && document.hidden)
      nativeCall("toast", String(text));
    const node = document.createElement("div");
    node.className = `toast ${kind}`;
    node.textContent = text;
    $("#toastStack").append(node);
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
        xhr.status >= 200 && xhr.status < 300
          ? resolve(data)
          : reject(new Error(data.error || "Не удалось загрузить файл"));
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
    const initial = avatarInitial(user.nick);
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
    return chat.type === "group" ? chat.name : peer?.nick || "Друг";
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
      audio: "🎵 Голосовое / аудио",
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
        `${chatName(chat)} ${chat.last?.text || ""}`
          .toLocaleLowerCase("ru-RU")
          .includes(query),
    );
    $("#chatList").innerHTML = filtered.length
      ? filtered
          .map((chat, index) => {
            const peer = chatPeer(chat);
            return `<article class="chat-item ${chat.id === state.activeChatId ? "active" : ""}" data-chat-id="${esc(chat.id)}" style="animation-delay:${Math.min(index * 25, 200)}ms">
        ${chat.type === "group" ? groupAvatar(chat, 46) : avatarHtml(peer, 46, true, chat.online)}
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
            return `<article class="chat-item" data-chat-id="${esc(chat.id)}">${avatarHtml(peer, 46, true, chat.online)}<div class="chat-copy"><div class="chat-row"><span class="chat-name">${esc(peer?.nick || "")} ${esc(peer?.badge || "")}</span><button class="icon-btn mini" data-profile-nick="${esc(peer?.nick || "")}" title="Профиль">ⓘ</button></div><div class="chat-preview"><span>${chat.online ? "● в сети" : esc(peer?.status || "не в сети")}</span></div></div></article>`;
          })
          .join("")
      : `<div class="empty-list"><span>${query ? "⌕" : "☺"}</span>${query ? "Друзья не найдены" : "Добавь первого друга по нику —<br>подтверждение не нужно."}</div>`;

    $("#headerAvatar").innerHTML = avatarHtml(state.me, 40);
    $("#sidebarNick").innerHTML =
      `${esc(state.me.nick)}${state.me.badge ? ` ${esc(state.me.badge)}` : ""}`;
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
        ${avatarHtml(peer, 46, true, chat.online)}
        <div class="chat-copy"><div class="chat-row"><span class="chat-name">${esc(peer?.nick || "")} ${esc(peer?.badge || "")}</span></div><div class="chat-preview"><span>${chat.online ? "● в сети" : "не в сети"}</span></div></div>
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
      `<div class="more-profile">${avatarHtml(state.me, 82)}<h3>${esc(state.me.nick)} ${esc(state.me.badge || "")}</h3><p>${esc(state.me.status || "Без статуса")}</p></div>
      ${stats ? `<div class="stats-row"><div class="stat-box"><b>${stats.users}</b><small>людей</small></div><div class="stat-box"><b>${stats.chats}</b><small>чатов</small></div><div class="stat-box"><b>${stats.messages}</b><small>сообщений</small></div></div>` : ""}
      <div class="more-actions">
        <button class="more-action" data-action="decorations"><span>✨</span><div><b>Украшения и темы</b><small>Рамки, эффекты, пачки и аватарка</small></div>›</button>
        <button class="more-action" data-action="own-profile"><span>😎</span><div><b>Мой профиль</b><small>Как меня видят друзья</small></div>›</button>
        <button class="more-action" data-action="new-group"><span>👥</span><div><b>Собрать группу</b><small>До 10 своих людей</small></div>›</button>
        ${!native && "Notification" in window && Notification.permission !== "granted" ? `<button class="more-action" data-action="notifications"><span>🔔</span><div><b>Включить уведомления</b><small>Чтобы не пропускать сообщения</small></div>›</button>` : ""}
        <button class="more-action" data-action="copy-invite"><span>💌</span><div><b>Позвать друзей</b><small>Скопировать ссылку на Smile</small></div>›</button>
        <button class="more-action danger" data-action="logout"><span>🚪</span><div><b>Выйти из аккаунта</b><small>Вход не слетает сам — только по этой кнопке</small></div></button>
      </div>
      ${native ? `<div class="tip-card">🔋 <b>Чтобы пули приходили всегда:</b> открой настройки Smile на телефоне → «Батарея» → выбери «Без ограничений». Разреши уведомления, камеру и микрофон.</div>` : ""}
      <p class="muted" style="text-align:center;font-size:10px;margin-top:16px">Smile 1.1 • сделано с улыбкой 😊</p>`;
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
      if (error?.message === "unauthorized") logoutLocal();
    });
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
      }
    });
    socket.on("profile:update", (user) => {
      rememberUser(user);
      if (lower(user.nick) === lower(state.me?.nick)) state.me = user;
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
    $("#messages").innerHTML =
      '<div class="empty-list chat-loading"><span>😊</span>Загружаю переписку…</div>';
    renderChatHeader();
    renderSidebar();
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
    } else if (message.type === "audio") {
      bubble = `<div class="bubble audio-bubble"><audio controls preload="metadata" src="${safeUrl}"></audio>${caption}${meta}</div>`;
    } else if (message.type === "file") {
      bubble = `<div class="bubble"><a class="file-message" href="${safeUrl}" target="_blank" download="${esc(message.fileName || "file")}" rel="noopener"><span class="file-icon">📄</span><span class="file-copy"><b>${esc(message.fileName || "Файл")}</b><small>Нажми, чтобы открыть или скачать</small></span><span>⬇</span></a>${caption}${meta}</div>`;
    } else {
      bubble = `<div class="bubble"><span class="message-text">${linkify(message.text)}</span>${meta}</div>`;
    }
    return `<div class="message-row ${own ? "own" : ""}" data-message-id="${esc(message.id)}" data-ts="${message.ts}">
      ${!own ? `<button class="message-avatar" data-profile-nick="${esc(message.from)}" style="background:none;padding:0" title="${esc(message.from)}">${avatarHtml(sender, 29)}</button>` : ""}
      <div class="message-stack">${!own && chat.type === "group" && (!previous || previous.from !== message.from || previous.type === "system") ? `<div class="sender-name" data-profile-nick="${esc(message.from)}" style="color:${senderColor(message.from)}">${esc(message.from)} ${esc(sender.badge || "")}</div>` : ""}${bubble}</div></div>`;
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
    modal.hidden = true;
    if (modal.id === "profileModal") clearProfileEffects();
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
      for (let i = 0; i < 3; i++) {
        const face = document.createElement("span");
        face.className = "fx-redjohn-face";
        face.textContent = "🙂";
        Object.assign(
          face.style,
          [
            { left: "10%", top: "27%" },
            { right: "10%", top: "45%" },
            { left: "20%", bottom: "12%" },
          ][i],
        );
        face.style.animationDelay = `${i * 1.6}s`;
        layer.append(face);
      }
    }
    const config = {
      redjohn: ["🩸", 15],
      matrix: ["01", 26],
      sakura: ["🌸", 22],
      fire: ["🔥", 18],
      snow: ["❄️", 23],
      stars: ["✨", 20],
      neon: ["⚡", 12],
      horror: ["💀", 10],
      hearts: ["💖", 18],
      confetti: ["", 32],
    }[effect] || ["✨", 15];
    const addParticle = () => {
      if (layer.childElementCount > 48 || $("#profileModal").hidden) return;
      const particle = document.createElement("span");
      particle.className = `fx-particle ${effect === "matrix" ? "fx-matrix-char" : ""} ${effect === "confetti" ? "fx-confetti" : ""}`;
      if (effect === "matrix")
        particle.textContent = Math.random() > 0.5 ? "1" : "0";
      else if (effect === "confetti")
        particle.style.setProperty(
          "--c",
          `hsl(${Math.random() * 360} 90% 65%)`,
        );
      else particle.textContent = config[0];
      particle.style.left = `${Math.random() * 94}%`;
      particle.style.fontSize = `${12 + Math.random() * 15}px`;
      particle.style.setProperty("--dur", `${2.8 + Math.random() * 3.2}s`);
      particle.style.setProperty("--delay", `${-Math.random() * 4}s`);
      particle.style.setProperty("--drift", `${-55 + Math.random() * 110}px`);
      layer.append(particle);
      setTimeout(() => particle.remove(), 6500);
    };
    for (let i = 0; i < config[1]; i++) setTimeout(addParticle, i * 55);
    state.profileEffectTimer = setInterval(
      addParticle,
      effect === "redjohn" ? 360 : 230,
    );
  }

  function fillProfile(user, extra = {}) {
    const own = lower(user.nick) === lower(state.me?.nick);
    $("#profileBanner").style.backgroundImage = user.banner
      ? `url('${esc(user.banner)}')`
      : "";
    $("#profileAvatar").innerHTML = avatarHtml(user, 104);
    $("#profileNick").innerHTML =
      `${esc(user.nick)} <span>${esc(user.badge || "")}</span>`;
    $("#profileNick").dataset.nick = user.nick;
    $("#profilePresence").textContent = own
      ? "Это твой профиль ✨"
      : extra.online
        ? "● сейчас в сети"
        : "не в сети";
    $("#profilePresence").style.color =
      own || extra.online ? "var(--ok)" : "var(--muted)";
    $("#profileStatus").textContent =
      user.status || "Пока без подписи, но уже в Smile";
    const frameName =
      FRAMES.find(([id]) => id === user.frame)?.[1] || "Без рамки";
    const date = new Date(user.createdAt || Date.now()).toLocaleDateString(
      "ru-RU",
      { month: "long", year: "numeric" },
    );
    $("#profileMeta").innerHTML =
      `<span class="meta-pill">✨ ${esc(frameName)}</span><span class="meta-pill">📅 в Smile с ${esc(date)}</span>`;
    $("#profileActions").innerHTML = own
      ? `<button class="primary-btn" data-profile-action="decor">✨ Украсить профиль</button><button class="secondary-btn" data-close>Закрыть</button>`
      : `<button class="primary-btn" data-profile-action="write" data-nick="${esc(user.nick)}">💬 Написать</button>${extra.isFriend ? "" : `<button class="secondary-btn" data-profile-action="add" data-nick="${esc(user.nick)}">➕ Добавить</button>`}<button class="secondary-btn" data-close>Закрыть</button>`;
    if (own) clearProfileEffects();
    else spawnProfileEffect(user.effect);
  }

  async function openProfile(nick) {
    try {
      let user,
        extra = {};
      if (lower(nick) === lower(state.me?.nick)) user = state.me;
      else {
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

  function renderDecor(resetStatus = false) {
    const me = state.me;
    if (!me) return;
    $("#decorPreview").innerHTML = avatarHtml(me, 70);
    $("#frameGrid").innerHTML = FRAMES.map(
      ([id, name, emoji]) =>
        `<button class="option-button ${me.frame === id ? "selected" : ""}" data-frame="${id}"><span>${emoji}</span>${name}</button>`,
    ).join("");
    $("#effectGrid").innerHTML = EFFECTS.map(
      ([id, name, emoji]) =>
        `<button class="option-button ${me.effect === id ? "selected" : ""}" data-effect="${id}"><span>${emoji}</span>${name}</button>`,
    ).join("");
    $("#badgeGrid").innerHTML = BADGES.map(
      (badge) =>
        `<button class="badge-button ${(me.badge || "") === badge ? "selected" : ""}" data-badge="${esc(badge)}" title="${badge || "Без значка"}">${badge || "◯"}</button>`,
    ).join("");
    $("#themeGrid").innerHTML = THEMES.map(
      ([id, name, gradient]) =>
        `<button class="theme-button ${state.theme === id ? "selected" : ""}" data-theme="${id}"><div class="theme-swatch" style="background:${gradient}"></div>${name}</button>`,
    ).join("");
    $("#packGrid").innerHTML = PACKS.map(
      (pack) =>
        `<button class="pack-button" data-pack="${pack.id}"><span>${pack.emoji}</span>${pack.name}</button>`,
    ).join("");
    if (resetStatus) $("#ownStatus").value = me.status || "";
    $("#statusCount").textContent = `${$("#ownStatus").value.length}/80`;
  }

  async function saveProfile(patch, message = "Сохранено ✨") {
    const previous = state.me;
    state.me = { ...state.me, ...patch };
    rememberUser(state.me);
    renderDecor();
    renderSidebar();
    try {
      const { user } = await api("/api/profile", {
        method: "POST",
        body: patch,
      });
      state.me = user;
      rememberUser(user);
      renderDecor();
      renderSidebar();
      $("#decorSaved").textContent = message;
      setTimeout(() => {
        $("#decorSaved").textContent = "Выбор сохраняется сразу";
      }, 2200);
    } catch (error) {
      state.me = previous;
      renderDecor();
      renderSidebar();
      toast(error.message, "error");
    }
  }

  function applyPack(id) {
    let pack =
      id === "redjohn"
        ? {
            frame: "redjohn",
            effect: "redjohn",
            badge: "🩸",
            theme: "redjohn",
            name: "Кровавый Джон",
          }
        : id === "mentalist"
          ? {
              frame: "mentalist",
              effect: "stars",
              badge: "🎩",
              theme: "classic",
              name: "Менталист",
            }
          : PACKS.find((item) => item.id === id);
    if (!pack) return;
    applyTheme(pack.theme);
    saveProfile(
      { frame: pack.frame, effect: pack.effect, badge: pack.badge },
      `Пачка «${pack.name}» включена ✨`,
    );
  }

  async function compressImage(file, maxDimension) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 450 * 1024)
      return file;
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(
        1,
        maxDimension / Math.max(bitmap.width, bitmap.height),
      );
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas
        .getContext("2d")
        .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.88),
      );
      return blob
        ? new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, {
            type: "image/jpeg",
          })
        : file;
    } catch {
      return file;
    }
  }

  async function changeProfileImage(kind, file) {
    if (!file) return;
    if (!file.type.startsWith("image/"))
      return toast("Выбери картинку", "error");
    toast("Загружаю картинку…");
    try {
      const prepared = await compressImage(
        file,
        kind === "avatar" ? 900 : 1600,
      );
      const uploaded = await uploadFile(prepared);
      await saveProfile(
        { [kind]: uploaded.url },
        kind === "avatar" ? "Аватарка обновлена 😊" : "Баннер обновлён 🖼",
      );
    } catch (error) {
      toast(error.message, "error");
    }
  }

  /* Видеокружки */
  const round = {
    stream: null,
    recorder: null,
    chunks: [],
    timer: null,
    startedAt: 0,
    duration: 0,
    cancelled: false,
    blob: null,
    sending: false,
  };
  function supportedRecordingMime() {
    return (
      [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
        "video/mp4",
      ].find((mime) => MediaRecorder.isTypeSupported?.(mime)) || ""
    );
  }

  async function openRound() {
    if (!state.activeChatId) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      return toast(
        location.protocol === "http:"
          ? "Для камеры нужен защищённый адрес https://"
          : "Обнови Android System WebView или браузер для записи кружков",
        "error",
      );
    }
    Object.assign(round, {
      cancelled: false,
      blob: null,
      chunks: [],
      sending: false,
      duration: 0,
    });
    openModal("#roundModal");
    $("#roundHint").textContent =
      "Улыбнись! Запись начнётся сразу после разрешения камеры";
    $("#roundPlaceholder").hidden = false;
    $("#roundRecordBtn").disabled = true;
    $("#roundRecordBtn").classList.remove("recording");
    $("#roundStage").classList.remove("recording");
    $("#roundTimer").textContent = "00:00 / 01:00";
    $("#roundRing").style.setProperty("--progress", "0%");
    try {
      round.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 640 },
        },
        audio: true,
      });
      if (round.cancelled) {
        stopRoundTracks();
        return;
      }
      const preview = $("#roundPreview");
      preview.srcObject = round.stream;
      await preview.play().catch(() => {});
      $("#roundPlaceholder").hidden = true;
      const mimeType = supportedRecordingMime();
      round.recorder = new MediaRecorder(
        round.stream,
        mimeType ? { mimeType, videoBitsPerSecond: 1_500_000 } : undefined,
      );
      round.recorder.ondataavailable = (event) => {
        if (event.data?.size) round.chunks.push(event.data);
      };
      round.recorder.onstop = finishRoundRecording;
      round.recorder.onerror = () => {
        toast("Камера прервала запись. Попробуй ещё раз.", "error");
        cancelRound();
      };
      round.recorder.start(250);
      round.startedAt = Date.now();
      $("#roundStage").classList.add("recording");
      $("#roundRecordBtn").classList.add("recording");
      $("#roundRecordBtn").disabled = false;
      $("#roundHint").textContent = "Идёт запись • до 60 секунд";
      round.timer = setInterval(() => {
        round.duration = Math.min(60, (Date.now() - round.startedAt) / 1000);
        $("#roundTimer").textContent =
          `${formatDuration(round.duration)} / 01:00`;
        $("#roundRing").style.setProperty(
          "--progress",
          `${(round.duration / 60) * 100}%`,
        );
        if (round.duration >= 60) stopRoundRecording();
      }, 150);
    } catch (error) {
      $("#roundHint").textContent =
        "Разреши камеру и микрофон в настройках Smile";
      $("#roundPlaceholder").innerHTML = "📷<small>камера не открылась</small>";
      toast(
        error.name === "NotAllowedError"
          ? "Без разрешения на камеру и микрофон кружок не записать"
          : "Не удалось включить камеру",
        "error",
      );
    }
  }

  function stopRoundTracks() {
    round.stream?.getTracks().forEach((track) => track.stop());
    round.stream = null;
    const preview = $("#roundPreview");
    if (preview) preview.srcObject = null;
  }

  function stopRoundRecording() {
    if (round.recorder?.state === "recording") round.recorder.stop();
  }

  function cancelRound() {
    round.cancelled = true;
    clearInterval(round.timer);
    if (round.recorder && round.recorder.state !== "inactive") {
      try {
        round.recorder.stop();
      } catch {}
    } else stopRoundTracks();
    $("#roundModal").hidden = true;
  }

  async function finishRoundRecording() {
    clearInterval(round.timer);
    stopRoundTracks();
    $("#roundStage").classList.remove("recording");
    if (round.cancelled) return;
    const mime = round.recorder?.mimeType || "video/webm";
    round.blob = new Blob(round.chunks, { type: mime });
    if (!round.blob.size) {
      $("#roundModal").hidden = true;
      return toast("Запись получилась пустой. Попробуй ещё раз.", "error");
    }
    await uploadRoundBlob();
  }

  async function uploadRoundBlob() {
    if (round.sending || !round.blob) return;
    round.sending = true;
    $("#roundRecordBtn").disabled = true;
    $("#roundHint").textContent = "Отправляю твой кружок…";
    try {
      const ext = round.blob.type.includes("mp4") ? "mp4" : "webm";
      const file = new File([round.blob], `smile-round-${Date.now()}.${ext}`, {
        type: round.blob.type,
      });
      const uploaded = await uploadFile(file);
      await socketEmit(
        "msg:send",
        {
          chatId: state.activeChatId,
          type: "round",
          text: "",
          file: uploaded.url,
          fileName: file.name,
          dur: Math.max(1, Math.round(round.duration)),
        },
        15000,
      );
      $("#roundModal").hidden = true;
      toast("Видеокружок отправлен 🎥", "success");
      round.blob = null;
    } catch (error) {
      $("#roundHint").textContent =
        "Не отправилось. Нажми кнопку ниже — повторю.";
      $("#roundRecordBtn").disabled = false;
      $("#roundRecordBtn").classList.remove("recording");
      toast(error.message, "error");
    } finally {
      round.sending = false;
    }
  }

  /* WebRTC-звонки */
  let currentCall = null;
  const RTC_CONFIG = {
    iceServers: [
      {
        urls: [
          "stun:stun.l.google.com:19302",
          "stun:stun1.l.google.com:19302",
          "stun:stun.cloudflare.com:3478",
        ],
      },
    ],
    iceCandidatePoolSize: 4,
  };

  function setCallUi(mode) {
    const call = currentCall;
    if (!call) return;
    $("#callModal").hidden = false;
    $("#callName").textContent = call.peer;
    const peer = getUser(call.peer) || { nick: call.peer };
    $("#callAvatar").innerHTML = avatarHtml(peer, 112);
    $("#incomingControls").hidden = mode !== "incoming";
    $("#activeCallControls").hidden = mode === "incoming";
    $("#toggleCamera").hidden = !call.video;
    $("#localVideo").hidden = !call.video || mode === "incoming";
    $("#remoteVideo").hidden = mode === "incoming";
    $("#callBackdrop").classList.toggle("blurred", mode !== "connected");
    $("#callCenter").classList.toggle("connected", mode === "connected");
    nativeCall("keepScreenOn", true);
  }

  async function startCall(video) {
    const chat = activeChat();
    if (!chat || chat.type !== "dm") return;
    if (currentCall) return toast("Сначала заверши текущий звонок");
    if (!window.RTCPeerConnection || !navigator.mediaDevices?.getUserMedia)
      return toast(
        "Для звонков нужен современный WebView и адрес https://",
        "error",
      );
    const peer = chatPeer(chat);
    const id = crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    currentCall = {
      id,
      peer: peer.nick,
      video,
      incoming: false,
      pc: null,
      localStream: null,
      pendingIce: [],
      connected: false,
      timer: null,
      clockTimer: null,
      startedAt: 0,
    };
    $("#callStatus").textContent = video ? "Видеозвонок…" : "Гудки…";
    setCallUi("outgoing");
    Sound.startRing("outgoing");
    try {
      const result = await socketEmit(
        "call:invite",
        { to: peer.nick, from: state.me.nick, video, callId: id },
        12000,
      );
      if (result.callId) currentCall.id = result.callId;
      currentCall.timer = setTimeout(() => {
        if (currentCall?.id === id && !currentCall.connected) {
          toast("Никто не ответил");
          finishCall(true);
        }
      }, 45000);
    } catch (error) {
      finishCall(false);
      toast(error.message, "error");
    }
  }

  function handleIncomingCall({ from, video, callId }) {
    if (!state.me) {
      state.pendingNativeInvites.push({ from, video, callId });
      return;
    }
    if (currentCall?.id === callId) return;
    if (currentCall) {
      state.socket?.emit("call:reject", { from: state.me.nick, callId });
      return;
    }
    currentCall = {
      id: callId,
      peer: from,
      video: Boolean(video),
      incoming: true,
      pc: null,
      localStream: null,
      pendingIce: [],
      connected: false,
      timer: null,
      clockTimer: null,
      startedAt: 0,
    };
    $("#callStatus").textContent = video
      ? "Входящий видеозвонок"
      : "Входящий аудиозвонок";
    setCallUi("incoming");
    Sound.startRing("incoming");
    nativeCall("onIncomingCall", from, Boolean(video));
    currentCall.timer = setTimeout(() => {
      if (currentCall?.id === callId && currentCall.incoming) finishCall(true);
    }, 50000);
  }

  async function getCallMedia(video) {
    return navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: video
        ? { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }
        : false,
    });
  }

  function createPeerConnection() {
    const call = currentCall;
    const pc = new RTCPeerConnection(RTC_CONFIG);
    call.pc = pc;
    call.localStream
      .getTracks()
      .forEach((track) => pc.addTrack(track, call.localStream));
    pc.onicecandidate = (event) => {
      if (event.candidate && currentCall?.id === call.id)
        state.socket?.emit("call:ice", {
          from: state.me.nick,
          candidate: event.candidate.toJSON(),
          callId: call.id,
        });
    };
    pc.ontrack = (event) => {
      const remote = $("#remoteVideo");
      remote.srcObject = event.streams[0] || new MediaStream([event.track]);
      remote.play().catch(() => {});
    };
    pc.onconnectionstatechange = () => {
      if (currentCall?.id !== call.id) return;
      if (pc.connectionState === "connected") markCallConnected();
      else if (
        ["failed", "closed"].includes(pc.connectionState) &&
        call.connected
      ) {
        toast("Связь прервалась");
        finishCall(false);
      } else if (pc.connectionState === "failed") {
        toast(
          "Не удалось пробиться через сеть. Попробуйте с другого интернета.",
          "error",
        );
        finishCall(true);
      }
    };
    return pc;
  }

  function markCallConnected() {
    const call = currentCall;
    if (!call || call.connected) return;
    call.connected = true;
    call.startedAt = Date.now();
    clearTimeout(call.timer);
    Sound.stopRing();
    $("#localVideo").hidden = !call.video;
    $("#remoteVideo").hidden = false;
    $("#remoteVideo")
      .play()
      .catch(() => {});
    setCallUi("connected");
    nativeCall("onCallStarted");
    call.clockTimer = setInterval(() => {
      if (currentCall?.id === call.id)
        $("#callStatus").textContent = formatDuration(
          (Date.now() - call.startedAt) / 1000,
        );
    }, 1000);
  }

  async function flushIce(call) {
    const queued = call.pendingIce.splice(0);
    for (const candidate of queued) {
      try {
        await call.pc.addIceCandidate(candidate);
      } catch {}
    }
  }

  async function acceptCall() {
    const call = currentCall;
    if (!call?.incoming) return;
    $("#acceptIncoming").disabled = true;
    try {
      call.localStream = await getCallMedia(call.video);
      if (currentCall?.id !== call.id) {
        call.localStream.getTracks().forEach((track) => track.stop());
        return;
      }
      $("#localVideo").srcObject = call.localStream;
      createPeerConnection();
      call.incoming = false;
      await socketEmit("call:accept", { from: state.me.nick, callId: call.id });
      Sound.stopRing();
      nativeCall("onCallStarted");
      $("#callStatus").textContent = "Соединяем…";
      setCallUi("active");
      $("#localVideo").hidden = !call.video;
    } catch (error) {
      toast(
        error.name === "NotAllowedError"
          ? "Для звонка разреши микрофон и камеру"
          : error.message,
        "error",
      );
      finishCall(true);
    } finally {
      $("#acceptIncoming").disabled = false;
    }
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
      call.localStream = await getCallMedia(call.video);
      if (currentCall?.id !== call.id) {
        call.localStream.getTracks().forEach((track) => track.stop());
        return;
      }
      $("#localVideo").srcObject = call.localStream;
      $("#localVideo").hidden = !call.video;
      const pc = createPeerConnection();
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      state.socket.emit("call:offer", {
        from: state.me.nick,
        sdp: pc.localDescription.toJSON(),
        callId: call.id,
      });
    } catch (error) {
      toast(
        error.name === "NotAllowedError"
          ? "Разреши микрофон и камеру для звонка"
          : error.message,
        "error",
      );
      finishCall(true);
    }
  }

  async function handleCallOffer(data) {
    const call = currentCall;
    if (!call?.pc || call.id !== data.callId) return;
    try {
      const sdp =
        typeof data.sdp === "string"
          ? { type: "offer", sdp: data.sdp }
          : data.sdp;
      await call.pc.setRemoteDescription(sdp);
      await flushIce(call);
      const answer = await call.pc.createAnswer();
      await call.pc.setLocalDescription(answer);
      state.socket.emit("call:answer", {
        from: state.me.nick,
        sdp: call.pc.localDescription.toJSON(),
        callId: call.id,
      });
    } catch {
      toast("Не удалось установить звонок", "error");
      finishCall(true);
    }
  }

  async function handleCallAnswer(data) {
    const call = currentCall;
    if (!call?.pc || call.id !== data.callId) return;
    try {
      const sdp =
        typeof data.sdp === "string"
          ? { type: "answer", sdp: data.sdp }
          : data.sdp;
      await call.pc.setRemoteDescription(sdp);
      await flushIce(call);
    } catch {
      toast("Ошибка соединения", "error");
      finishCall(true);
    }
  }

  async function handleCallIce(data) {
    const call = currentCall;
    if (!call || call.id !== data.callId || !data.candidate) return;
    if (!call.pc || !call.pc.remoteDescription)
      call.pendingIce.push(data.candidate);
    else {
      try {
        await call.pc.addIceCandidate(data.candidate);
      } catch {}
    }
  }

  function finishCall(notifyPeer = true) {
    const call = currentCall;
    if (!call) return;
    if (notifyPeer && state.socket?.connected)
      state.socket.emit("call:end", { from: state.me.nick, callId: call.id });
    currentCall = null;
    clearTimeout(call.timer);
    clearInterval(call.clockTimer);
    Sound.stopRing();
    call.localStream?.getTracks().forEach((track) => track.stop());
    try {
      call.pc?.close();
    } catch {}
    $("#localVideo").srcObject = null;
    $("#remoteVideo").srcObject = null;
    $("#callModal").hidden = true;
    nativeCall("keepScreenOn", false);
    nativeCall("onCallStarted");
  }

  function toggleCallTrack(kind) {
    const call = currentCall;
    if (!call?.localStream) return;
    const tracks =
      kind === "audio"
        ? call.localStream.getAudioTracks()
        : call.localStream.getVideoTracks();
    const track = tracks[0];
    if (!track) return;
    track.enabled = !track.enabled;
    const button = kind === "audio" ? $("#toggleMic") : $("#toggleCamera");
    button.classList.toggle("off", !track.enabled);
    $("small", button).textContent = track.enabled
      ? kind === "audio"
        ? "Микрофон"
        : "Камера"
      : "Выключено";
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

  function logoutLocal() {
    state.socket?.disconnect();
    state.socket = null;
    finishCall(false);
    cancelRound();
    storage.set("smile-token", null);
    nativeCall("saveToken", "");
    nativeCall("setNick", "");
    Object.assign(state, {
      token: null,
      me: null,
      chats: [],
      activeChatId: null,
      connected: false,
    });
    state.messages.clear();
    state.users.clear();
    $("#appView").hidden = true;
    $("#authView").hidden = false;
    document.title = "Smile — мессенджер";
  }

  async function restoreSession() {
    if (!state.token) return;
    try {
      const { user } = await api("/api/me", { timeout: 35000 });
      state.me = rememberUser(user);
      nativeCall("setNick", user.nick);
      $("#authView").hidden = true;
      $("#appView").hidden = false;
      applyTheme(state.theme);
      renderSidebar();
      connectSocket();
      await loadChats();
      await openInitialDesktopChat();
      api("/api/stats")
        .then((stats) => {
          state.stats = stats;
          renderMore();
        })
        .catch(() => {});
      nativeCall("onReady");
      const queued = state.pendingNativeInvites.splice(0);
      queued.forEach(handleIncomingCall);
    } catch (error) {
      if (error.status === 401) logoutLocal();
      else showAuthOffline(error.message);
    }
  }

  function showAuthOffline(message) {
    $("#authView").hidden = false;
    $("#appView").hidden = true;
    $("#authError").textContent =
      `Не удалось связаться с сервером: ${message} Твой вход сохранён — проверим ещё раз автоматически.`;
    setTimeout(() => {
      if (state.token && !state.me) restoreSession();
    }, 12000);
  }

  async function submitAuth(event) {
    event.preventDefault();
    Sound.ensure();
    const nick = $("#authNick").value.trim();
    const pass = $("#authPass").value;
    const button = $("#authSubmit");
    button.disabled = true;
    $("#authError").textContent = "";
    $("span", button).textContent =
      state.authMode === "login" ? "Открываю Smile…" : "Создаю аккаунт…";
    try {
      if (
        !native &&
        "Notification" in window &&
        Notification.permission === "default"
      )
        Notification.requestPermission().catch(() => {});
      const session = await api(`/api/${state.authMode}`, {
        method: "POST",
        body: { nick, pass },
        timeout: 35000,
      });
      state.token = session.token;
      state.me = rememberUser(session.user);
      storage.set("smile-token", state.token);
      nativeCall("saveToken", state.token);
      nativeCall("setNick", session.user.nick);
      $("#authView").hidden = true;
      $("#appView").hidden = false;
      renderSidebar();
      connectSocket();
      await loadChats();
      await openInitialDesktopChat();
      nativeCall("onReady");
      toast(
        state.authMode === "register"
          ? `Добро пожаловать, ${session.user.nick}! Твой ник закреплён за тобой 😊`
          : `С возвращением, ${session.user.nick}! 😊`,
        "success",
      );
      $("#authPass").value = "";
    } catch (error) {
      $("#authError").textContent = error.message;
    } finally {
      button.disabled = false;
      $("span", button).textContent =
        state.authMode === "login" ? "Войти в Smile" : "Создать мой Smile";
    }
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
    else if (action === "decorations") {
      renderDecor(true);
      openModal("#decorModal");
    } else if (action === "notifications")
      Notification.requestPermission().then(() => {
        renderMore();
        toast("Уведомления включены 🔔", "success");
      });
    else if (action === "copy-invite") {
      const text = `Заходи в Smile 😊 ${location.origin} — мой ник: ${state.me.nick}`;
      navigator.clipboard
        ?.writeText(text)
        .then(() => toast("Приглашение скопировано 💌", "success"))
        .catch(() => toast(text));
    } else if (action === "logout") {
      confirmDialog(
        "Выйти из Smile?",
        "Переписка останется на сервере. В следующий раз войдёшь по нику и паролю.",
        "Выйти",
      ).then((yes) => {
        if (yes) logoutLocal();
      });
    }
  }

  function bindEvents() {
    document.addEventListener("pointerdown", () => Sound.ensure(), {
      once: true,
    });
    $("#authForm").addEventListener("submit", submitAuth);
    $$(".auth-tabs button").forEach((button) =>
      button.addEventListener("click", () => {
        state.authMode = button.dataset.authMode;
        $$(".auth-tabs button").forEach((item) =>
          item.classList.toggle("active", item === button),
        );
        const register = state.authMode === "register";
        $("#authTitle").textContent = register
          ? "Твой новый Smile ✨"
          : "С возвращением!";
        $("#authSubtitle").textContent = register
          ? "Выбери ник — он будет только твоим"
          : "Твои люди уже ждут в Smile";
        $("#authPass").autocomplete = register
          ? "new-password"
          : "current-password";
        $("#authSubmit span").textContent = register
          ? "Создать мой Smile"
          : "Войти в Smile";
        $("#authHint").textContent = register
          ? "Ник: 3–20 букв, цифр или _. Пароль: минимум 4 символа."
          : "Войди один раз — аккаунт не слетит после закрытия";
        $("#authError").textContent = "";
      }),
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
      const profileAction = event.target.closest("[data-profile-action]");
      if (profileAction) {
        const nick = profileAction.dataset.nick;
        closeModal("#profileModal");
        if (profileAction.dataset.profileAction === "decor") {
          renderDecor(true);
          openModal("#decorModal");
        } else {
          try {
            const { chat } = await api("/api/add-friend", {
              method: "POST",
              body: { nick },
            });
            await loadChats();
            openChat(chat.id);
          } catch (error) {
            toast(error.message, "error");
          }
        }
        return;
      }
      const frame = event.target.closest("[data-frame]");
      if (frame) return saveProfile({ frame: frame.dataset.frame });
      const effect = event.target.closest("[data-effect]");
      if (effect) return saveProfile({ effect: effect.dataset.effect });
      const badge = event.target.closest("[data-badge]");
      if (badge) return saveProfile({ badge: badge.dataset.badge });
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

    $("#ownStatus").addEventListener("input", () => {
      $("#statusCount").textContent = `${$("#ownStatus").value.length}/80`;
    });
    $("#saveStatusBtn").addEventListener("click", () =>
      saveProfile({ status: $("#ownStatus").value }, "Статус сохранён 💜"),
    );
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
    $("#audioCallBtn").addEventListener("click", () => startCall(false));
    $("#videoCallBtn").addEventListener("click", () => startCall(true));
    $("#acceptIncoming").addEventListener("click", acceptCall);
    $("#rejectIncoming").addEventListener("click", () => finishCall(true));
    $("#hangupBtn").addEventListener("click", () => finishCall(true));
    $("#toggleMic").addEventListener("click", () => toggleCallTrack("audio"));
    $("#toggleCamera").addEventListener("click", () =>
      toggleCallTrack("video"),
    );

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && state.me) {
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
      stopRoundTracks();
    });
  }

  function openGroupInfo(chat) {
    const members = chat.members
      .map((nick) => getUser(nick) || { nick })
      .map(
        (user) =>
          `<div class="chat-item" data-profile-nick="${esc(user.nick)}">${avatarHtml(user, 40)}<div class="chat-copy"><b>${esc(user.nick)} ${esc(user.badge || "")}</b><div class="chat-preview">${esc(user.status || "")}</div></div></div>`,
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
  restoreSession();
})();
