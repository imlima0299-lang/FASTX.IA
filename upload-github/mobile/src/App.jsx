import React, { useEffect, useRef, useState } from 'react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import Markdown from './Markdown.jsx';
import { ALL_PRESET_MODELS, DEFAULT_MODEL_ID } from './models.js';

const STORE_KEY = 'fastx-mobile-v1';
const DEFAULT_CONFIG = {
  provider: 'openrouter',
  openrouterApiKey: '',
  cloudApiKey: '',
  model: DEFAULT_MODEL_ID,
  theme: 'dark',
  chatBackground: '',
  tabBackground: '',
  completionSound: true,
  tutorialDone: false
};
const DEFAULT_SESSION = { id: 'welcome', title: 'Novo chat', messages: [{ id: 'hi', role: 'assistant', content: 'Bem-vindo ao Fastx.IA Mobile. Configure sua chave e comece a conversar.' }] };

const uid = () => Math.random().toString(36).slice(2, 10);

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    return {
      config: { ...DEFAULT_CONFIG, ...(raw.config || {}) },
      sessions: Array.isArray(raw.sessions) && raw.sessions.length ? raw.sessions : [DEFAULT_SESSION],
      activeId: raw.activeId || 'welcome',
      skills: Array.isArray(raw.skills) ? raw.skills : []
    };
  } catch (_) {
    return { config: { ...DEFAULT_CONFIG }, sessions: [DEFAULT_SESSION], activeId: 'welcome', skills: [] };
  }
}

function parseSkillText(raw) {
  const text = String(raw || '').replace(/\r\n/g, '\n').trim();
  let name = '';
  let description = '';
  let body = text;
  const fm = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (fm) {
    body = text.slice(fm[0].length).trim();
    for (const line of fm[1].split('\n')) {
      const kv = /^(name|description)\s*:\s*(.+)$/i.exec(line.trim());
      if (kv) {
        const v = kv[2].trim().replace(/^['"]|['"]$/g, '');
        if (kv[1].toLowerCase() === 'name') name = v; else description = v;
      }
    }
  }
  if (!name) name = (/^#\s+(.+)$/m.exec(body) || [])[1] || 'Skill';
  if (!description) description = body.split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('#'))?.slice(0, 200) || '';
  return { name: name.slice(0, 120), description: description.slice(0, 300), content: body.slice(0, 24000) };
}

async function fetchText(url, token = '') {
  const headers = { 'User-Agent': 'FastxIA-Mobile/1.0', Accept: 'application/vnd.github+json,text/plain,*/*' };
  if (token && /github\.com/i.test(url)) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.text()).slice(0, 300000);
}

function playDoneSound() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const t = ctx.currentTime;
    [[880, 0], [1174.66, 0.085]].forEach(([f, d]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.linearRampToValueAtTime(0.06, t + d + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.18);
      o.connect(g).connect(ctx.destination);
      o.start(t + d); o.stop(t + d + 0.2);
    });
  } catch (_) {}
}

export default function App() {
  const initial = useRef(loadState()).current;
  const [config, setConfig] = useState(initial.config);
  const [sessions, setSessions] = useState(initial.sessions);
  const [activeId, setActiveId] = useState(initial.activeId);
  const [skills, setSkills] = useState(initial.skills);
  const [tab, setTab] = useState('chat');
  const [input, setInput] = useState('');
  const [busySessions, setBusySessions] = useState(() => new Set());
  const [drawer, setDrawer] = useState(false);
  const [skillModal, setSkillModal] = useState(false);
  const [skillUrl, setSkillUrl] = useState('');
  const [skillQuery, setSkillQuery] = useState('');
  const [toast, setToast] = useState('');
  const [pendingImage, setPendingImage] = useState('');
  const abortRefs = useRef({});
  const endRef = useRef(null);
  const inputRef = useRef(null);

  const active = sessions.find((s) => s.id === activeId) || sessions[0];
  const messages = active?.messages || [];
  const busy = active ? busySessions.has(active.id) : false;
  const isLanding = messages.length <= 1 && messages[0]?.id === 'hi';

  function notify(text) {
    setToast(text);
    window.clearTimeout(notify._t);
    notify._t = window.setTimeout(() => setToast(''), 3200);
  }

  function patchConfig(patch) {
    setConfig((prev) => ({ ...prev, ...patch }));
  }

  useEffect(() => {
    localStorage.setItem(STORE_KEY, JSON.stringify({ config, sessions, activeId, skills }));
  }, [config, sessions, activeId, skills]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = config.theme === 'light' ? 'light' : 'dark';
    const url = (v) => (v ? `url("${String(v).replace(/"/g, '%22')}")` : 'none');
    root.style.setProperty('--chat-bg-image', url(config.chatBackground));
    root.style.setProperty('--tab-bg-image', url(config.tabBackground));
    root.classList.toggle('has-chat-bg', !!config.chatBackground);
    root.classList.toggle('has-tab-bg', !!config.tabBackground);
  }, [config.theme, config.chatBackground, config.tabBackground]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, busy]);

  function addSession() {
    const s = { id: uid(), title: 'Novo chat', messages: [{ id: 'hi', role: 'assistant', content: 'Nova conversa. Como posso ajudar?' }] };
    setSessions((prev) => [s, ...prev]);
    setActiveId(s.id);
    setDrawer(false);
  }

  function renameSession(id) {
    const s = sessions.find((x) => x.id === id);
    const title = window.prompt('Novo nome da conversa:', s?.title || '');
    if (title && title.trim()) setSessions((prev) => prev.map((x) => (x.id === id ? { ...x, title: title.trim() } : x)));
  }

  function deleteSession(id) {
    if (sessions.length <= 1) return;
    const next = sessions.filter((x) => x.id !== id);
    setSessions(next);
    if (activeId === id) setActiveId(next[0].id);
  }

  function updateMessages(sessionId, updater) {
    setSessions((prev) => prev.map((s) => (s.id === sessionId ? updater(s) : s)));
  }

  function systemPrompt() {
    const enabled = skills.filter((s) => s.enabled !== false && s.content);
    const extra = enabled.length
      ? `\n\n[SKILLS INSTALADAS — siga quando relevantes]\n${enabled.map((s) => `### ${s.name}\n${s.description}\n${s.content.slice(0, 8000)}`).join('\n\n').slice(0, 24000)}`
      : '';
    return `Você é o Fastx.IA, assistente mobile. Responda em português brasileiro, em Markdown (títulos com ##, negrito com **, listas, links e blocos de código). Seja direto, prático e honesto. Quando o usuário disser "continue", retome exatamente de onde parou sem repetir.${extra}`;
  }

  async function sendMessage() {
    const session = active;
    const text = input.trim();
    if (!session || (!text && !pendingImage) || busySessions.has(session.id)) return;
    const apiKey = config.provider === 'openrouter' ? config.openrouterApiKey : config.cloudApiKey;
    if (!apiKey) { notify('Configure sua API key em Configurações.'); setTab('settings'); return; }
    const endpoint = config.provider === 'openrouter'
      ? 'https://openrouter.ai/api/v1/chat/completions'
      : 'https://opencode.ai/inference/openai/v1/chat/completions';
    const model = config.model.startsWith('openrouter/') ? config.model.slice('openrouter/'.length) : config.model;
    const userMsg = { id: uid(), role: 'user', content: text || '📷 Foto', image: pendingImage || undefined };
    const assistantId = uid();
    updateMessages(session.id, (s) => ({ ...s, title: s.messages.length <= 1 ? (text || 'Foto').slice(0, 36) : s.title, messages: [...s.messages, userMsg, { id: assistantId, role: 'assistant', content: '' }] }));
    setInput('');
    setPendingImage('');
    setBusySessions((prev) => new Set(prev).add(session.id));
    const controller = new AbortController();
    abortRefs.current[session.id] = controller;
    const history = [
      { role: 'system', content: systemPrompt() },
      ...(session.messages || []).filter((m) => m.id !== 'hi' && m.content).map((m) => ({
        role: m.role,
        content: m.image
          ? [{ type: 'text', text: String(m.content || 'Analise esta imagem.') }, { type: 'image_url', image_url: { url: m.image } }]
          : String(m.content)
      })),
      { role: 'user', content: pendingImage
        ? [{ type: 'text', text: text || 'Analise esta foto.' }, { type: 'image_url', image_url: { url: pendingImage } }]
        : text }
    ].slice(-24);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          ...(config.provider === 'openrouter' ? { 'HTTP-Referer': 'https://fastx.ia.local', 'X-Title': 'Fastx.IA Mobile' } : {})
        },
        body: JSON.stringify({ model, messages: history, stream: true, temperature: 0.7 })
      });
      if (!res.ok) {
        const detail = (await res.text()).slice(0, 260);
        throw new Error(res.status === 401 ? 'Chave inválida.' : res.status === 429 ? 'Limite do provedor atingido.' : `Erro HTTP ${res.status}: ${detail}`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let full = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.trim().startsWith('data:')) continue;
          const data = line.trim().slice(5).trim();
          if (!data || data === '[DONE]') continue;
          try {
            const j = JSON.parse(data);
            const delta = j?.choices?.[0]?.delta?.content || j?.choices?.[0]?.message?.content || '';
            if (delta) {
              full += delta;
              updateMessages(session.id, (s) => ({ ...s, messages: s.messages.map((m) => (m.id === assistantId ? { ...m, content: full } : m)) }));
            }
          } catch (_) {}
        }
      }
      if (!full) updateMessages(session.id, (s) => ({ ...s, messages: s.messages.map((m) => (m.id === assistantId ? { ...m, content: '(Sem resposta do modelo.)' } : m)) }));
      if (config.completionSound) playDoneSound();
    } catch (e) {
      if (e?.name !== 'AbortError') {
        updateMessages(session.id, (s) => ({ ...s, messages: s.messages.map((m) => (m.id === assistantId ? { ...m, content: `⚠️ ${e?.message || e}` } : m)) }));
      }
    } finally {
      setBusySessions((prev) => { const next = new Set(prev); next.delete(session.id); return next; });
      delete abortRefs.current[session.id];
    }
  }

  async function addSkillFromGithub() {
    const url = skillUrl.trim();
    if (!url) { notify('Cole a URL do GitHub.'); return; }
    try {
      notify('Baixando skills...');
      const m = /^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)/i.exec(url);
      if (!m) throw new Error('URL inválida. Use github.com/usuario/repo');
      const owner = m[1]; const repo = m[2].replace(/\.git$/, '');
      const tree = JSON.parse(await fetchText(`https://api.github.com/repos/${owner}/${repo}/git/trees/HEAD?recursive=1`, config.githubToken || ''));
      const files = (tree.tree || []).filter((f) => f.type === 'blob' && /SKILL\.md$/i.test(f.path)).slice(0, 30);
      if (!files.length) throw new Error('Nenhum SKILL.md encontrado.');
      const imported = [];
      for (const f of files) {
        const raw = await fetchText(`https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${f.path}`, config.githubToken || '');
        const meta = parseSkillText(raw);
        imported.push({ id: `${owner}-${repo}-${f.path}`.slice(0, 100), ...meta, source: `${owner}/${repo}`, enabled: true });
      }
      setSkills((prev) => [...prev.filter((s) => !imported.some((i) => i.id === s.id)), ...imported]);
      setSkillUrl('');
      setSkillModal(false);
      notify(`${imported.length} skill(s) adicionada(s).`);
    } catch (e) { notify(`Erro: ${e?.message || e}`); }
  }

  function compressImage(dataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale) || 1;
        c.height = Math.round(img.height * scale) || 1;
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  async function takePhoto() {
    try {
      const photo = await Camera.getPhoto({
        quality: 70,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera
      });
      if (photo?.dataUrl) {
        setPendingImage(await compressImage(photo.dataUrl));
        notify('Foto pronta para enviar.');
      }
    } catch (e) {
      if (!/cancel/i.test(String(e?.message || e))) notify(`Não foi possível tirar a foto: ${e?.message || e}`);
    }
  }

  function pickImageFile() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f) return;
      const raw = await new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.readAsDataURL(f); });
      setPendingImage(await compressImage(raw));
      notify('Imagem pronta para enviar.');
    };
    input.click();
  }

  function pickBackground(field) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/jpg,image/webp';
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f) return;
      const raw = await new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.readAsDataURL(f); });
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        patchConfig({ [field]: c.toDataURL('image/jpeg', 0.82) });
      };
      img.src = raw;
    };
    input.click();
  }

  const filteredSkills = skills.filter((s) => !skillQuery.trim() || [s.name, s.description, s.source].join(' ').toLowerCase().includes(skillQuery.toLowerCase()));

  return (
    <div className="app">
      <header className="topbar">
        <button className="icon" onClick={() => setDrawer(true)}>☰</button>
        <div className="title"><strong>Fastx.IA</strong><small>{config.provider === 'openrouter' ? 'OpenRouter' : 'Cloud'}</small></div>
        <button className="icon" onClick={() => setTab(tab === 'chat' ? 'skills' : 'chat')}>{tab === 'chat' ? ' skills' : 'chat'}</button>
        <button className="icon" onClick={() => setTab('settings')}>⚙</button>
      </header>

      {tab === 'chat' && (
        <main className="chat">
          {isLanding
            ? <div className="wordmark">FASTX</div>
            : (
              <div className="timeline">
                {messages.map((m) => (
                  <div className={`msg ${m.role}`} key={m.id}>
                    <div className="avatar">{m.role === 'user' ? 'U' : 'F'}</div>
                    <div className="bubble">{m.image && <img className="msg-photo" src={m.image} alt="Foto enviada" />}{m.content ? <Markdown text={m.content} /> : <span className="typing">...</span>}</div>
                  </div>
                ))}
                <div ref={endRef} />
              </div>
            )}
          <div className="composer">
            {pendingImage && (
              <div className="photo-preview">
                <img src={pendingImage} alt="Foto para enviar" />
                <button className="ghost" onClick={() => setPendingImage('')}>Remover</button>
              </div>
            )}
            <textarea ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Escreva aqui..." rows={2} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} />
            <div className="composer-actions">
              <button className="ghost" title="Anexar imagem" onClick={pickImageFile}>📎</button>
              <button className="ghost" title="Tirar foto com a câmera" onClick={takePhoto}>📷 Foto</button>
              <button className="ghost" onClick={addSession}>+ Nova</button>
              {busy && <button className="ghost stop" onClick={() => abortRefs.current[active.id]?.abort()}>Parar</button>}
              <button className="send" onClick={sendMessage} disabled={(!input.trim() && !pendingImage) || busy}>Enviar</button>
            </div>
          </div>
        </main>
      )}

      {tab === 'skills' && (
        <main className="page">
          <div className="page-head"><div><h1>Skills</h1><p>{skills.length} skill(s) instalada(s).</p></div><button className="send" onClick={() => setSkillModal(true)}>+ Adicionar</button></div>
          <input className="search" placeholder="Buscar skill..." value={skillQuery} onChange={(e) => setSkillQuery(e.target.value)} />
          <div className="cards">
            {filteredSkills.map((s) => (
              <div className="card" key={s.id}>
                <div className="card-head"><strong>{s.name}</strong><small>{s.enabled === false ? 'desativada' : 'ativa'}</small></div>
                <small className="source">{s.source || s.id}</small>
                <p>{s.description}</p>
                {s._preview && <pre>{String(s.content || '').slice(0, 3000)}</pre>}
                <div className="card-actions">
                  <button className="ghost" onClick={() => setSkills((prev) => prev.map((x) => (x.id === s.id ? { ...x, enabled: x.enabled === false } : x)))}>{s.enabled === false ? 'Ativar' : 'Desativar'}</button>
                  <button className="ghost" onClick={() => setSkills((prev) => prev.map((x) => (x.id === s.id ? { ...x, _preview: !x._preview } : x)))}>Ver conteúdo</button>
                  <button className="ghost danger" onClick={() => setSkills((prev) => prev.filter((x) => x.id !== s.id))}>Remover</button>
                </div>
              </div>
            ))}
            {filteredSkills.length === 0 && <p className="empty">Nenhuma skill encontrada.</p>}
          </div>
        </main>
      )}

      {tab === 'settings' && (
        <main className="page">
          <div className="page-head"><div><h1>Configurações</h1><p>Chaves, modelo e aparência.</p></div></div>
          <div className="cards">
            <div className="card">
              <strong>Provedor</strong>
              <select value={config.provider} onChange={(e) => patchConfig({ provider: e.target.value })}>
                <option value="openrouter">OpenRouter (free)</option>
                <option value="cloud">OpenCode Cloud</option>
              </select>
              <label>API key {config.provider === 'openrouter' ? 'OpenRouter' : 'Cloud'}
                <input type="password" value={config.provider === 'openrouter' ? config.openrouterApiKey : config.cloudApiKey} placeholder={config.provider === 'openrouter' ? 'sk-or-v1-...' : 'oc_sk_...'} onChange={(e) => patchConfig(config.provider === 'openrouter' ? { openrouterApiKey: e.target.value } : { cloudApiKey: e.target.value })} />
              </label>
              <small>Crie sua chave em openrouter.ai/keys. Modelos :free custam US$ 0.</small>
            </div>
            <div className="card">
              <strong>Modelo</strong>
              <select value={config.model} onChange={(e) => patchConfig({ model: e.target.value })}>
                {ALL_PRESET_MODELS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="card">
              <strong>Aparência</strong>
              <label>Tema<select value={config.theme} onChange={(e) => patchConfig({ theme: e.target.value })}><option value="dark">Escuro</option><option value="light">Claro</option></select></label>
              <button className="ghost" onClick={() => pickBackground('chatBackground')}>Imagem do chat</button>
              <button className="ghost" onClick={() => pickBackground('tabBackground')}>Imagem das abas</button>
              {config.chatBackground && <button className="ghost" onClick={() => patchConfig({ chatBackground: '' })}>Remover imagem do chat</button>}
              <label className="check"><input type="checkbox" checked={config.completionSound} onChange={(e) => patchConfig({ completionSound: e.target.checked })} /> Som ao terminar</label>
            </div>
          </div>
        </main>
      )}

      {drawer && (
        <div className="overlay" onClick={() => setDrawer(false)}>
          <nav className="drawer" onClick={(e) => e.stopPropagation()}>
            <h2>Conversas</h2>
            <button className="ghost" onClick={addSession}>+ Nova sessão</button>
            {sessions.map((s) => (
              <div className={`session ${s.id === activeId ? 'active' : ''}`} key={s.id} onClick={() => { setActiveId(s.id); setDrawer(false); }}>
                <span>{s.title}</span>
                <button onClick={(e) => { e.stopPropagation(); renameSession(s.id); }}>✎</button>
                <button onClick={(e) => { e.stopPropagation(); deleteSession(s.id); }}>×</button>
              </div>
            ))}
          </nav>
        </div>
      )}

      {skillModal && (
        <div className="overlay" onClick={() => setSkillModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Adicionar skill</h2>
            <p>Cole o link do repositório GitHub com arquivos SKILL.md.</p>
            <input autoFocus value={skillUrl} placeholder="https://github.com/usuario/repo" onChange={(e) => setSkillUrl(e.target.value)} />
            <div className="modal-actions"><button className="ghost" onClick={() => setSkillModal(false)}>Cancelar</button><button className="send" onClick={addSkillFromGithub}>Baixar e adicionar</button></div>
          </div>
        </div>
      )}

      {!config.tutorialDone && (
        <div className="overlay">
          <div className="modal tutorial">
            <h1>Fastx.IA</h1>
            <p>Para usar, crie sua chave no <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer">OpenRouter</a> e cole abaixo. Modelos <strong>:free</strong> não cobram nada.</p>
            <input type="password" value={config.openrouterApiKey} placeholder="sk-or-v1-..." onChange={(e) => patchConfig({ openrouterApiKey: e.target.value })} />
            <div className="modal-actions"><button className="ghost" onClick={() => patchConfig({ tutorialDone: true })}>Depois</button><button className="send" onClick={() => { if (!config.openrouterApiKey.trim()) { notify('Cole a chave para continuar.'); return; } patchConfig({ tutorialDone: true, provider: 'openrouter' }); }}>Começar</button></div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
