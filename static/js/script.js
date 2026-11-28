// 初始化lucide图标
lucide.createIcons();
// ---------- 页面导航 ----------
const homeView = document.getElementById('homeView');
const productView = document.getElementById('productView');
const aiView = document.getElementById('aiView');
const videoView = document.getElementById('videosView');
const contactView = document.getElementById('contactView');
const navItems = document.querySelectorAll('.nav-item');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const mobileNavDrawer = document.getElementById('mobileNavDrawer');
const mobileNavMask = document.getElementById('mobileNavMask');
const mobileNavClose = document.getElementById('mobileNavClose');
const mobileThemeToggle = document.getElementById('mobileThemeToggle');
const userMenuWrap = document.getElementById('userMenuWrap');
const userAvatarBtn = document.getElementById('userAvatarBtn');
const userDropdown = document.getElementById('userDropdown');
const mobileDrawer = document.getElementById('mobileDrawerToggle');
const chatSidebar = document.getElementById('chatSidebar');
function switchView(viewId) {
    homeView.style.display = 'none';
    productView.style.display = 'none';
    aiView.style.display = 'none';
    videoView.style.display = 'none';
    contactView.style.display = 'none';
    // 导航切换时同时隐藏商城商品详情视图
    const productDetailView = document.getElementById('productDetailView');
    if (productDetailView) productDetailView.style.display = 'none';
    if (viewId === 'home') homeView.style.display = 'block';
    if (viewId === 'products') productView.style.display = 'block';
    if (viewId === 'ai') aiView.style.display = 'flex';
    if (viewId === 'videos') videoView.style.display = 'block';
    if (viewId === 'contact') contactView.style.display = 'block';
    // 更新激活样式
    navItems.forEach(item => {
        if (item.getAttribute('data-page') === viewId) item.classList.add('active');
        else item.classList.remove('active');
    });
    // 关闭移动端侧边栏（聊天侧边栏若打开则关掉）
    if (chatSidebar) chatSidebar.classList.remove('open');
    closeMobileNav();
    // 重新加载图标
    setTimeout(() => lucide.createIcons(), 50);
}
navItems.forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        const page = item.getAttribute('data-page');
        switchView(page);
    });
});
document.getElementById('exploreAiBtn')?.addEventListener('click', () => switchView('ai'));
// 移动菜单展开侧边栏 (聊天专用侧边栏)
if (mobileDrawer) {
    mobileDrawer.addEventListener('click', (e) => {
        if (aiView.style.display === 'flex') {
            chatSidebar.classList.toggle('open');
        } else {
            // 在其他页面点击跳转到AI并打开侧边栏
            switchView('ai');
            setTimeout(() => chatSidebar.classList.add('open'), 100);
        }
    });
}
function openMobileNav() {
    mobileNavDrawer?.classList.add('open');
    mobileNavMask?.classList.add('open');
    mobileMenuBtn?.setAttribute('aria-expanded', 'true');
}
function closeMobileNav() {
    mobileNavDrawer?.classList.remove('open');
    mobileNavMask?.classList.remove('open');
    mobileMenuBtn?.setAttribute('aria-expanded', 'false');
}
mobileMenuBtn?.addEventListener('click', () => {
    if (mobileNavDrawer?.classList.contains('open')) closeMobileNav();
    else openMobileNav();
});
mobileNavClose?.addEventListener('click', closeMobileNav);
mobileNavMask?.addEventListener('click', closeMobileNav);
// ---------- 夜间模式切换 ----------
const themeToggle = document.getElementById('themeToggle');
const currentTheme = localStorage.getItem('theme') || 'light';
if (currentTheme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
if (mobileThemeToggle) mobileThemeToggle.innerHTML = currentTheme === 'dark' ? '日间模式☀️' : '夜间模式🌙';
themeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('theme', 'light');
        themeToggle.innerHTML = '夜间模式🌙';
        if (mobileThemeToggle) mobileThemeToggle.innerHTML = '夜间模式🌙';
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
        themeToggle.innerHTML = '日间模式☀️';
        if (mobileThemeToggle) mobileThemeToggle.innerHTML = '日间模式☀️';
    }
    lucide.createIcons();
});
mobileThemeToggle?.addEventListener('click', () => themeToggle?.click());
userAvatarBtn?.addEventListener('click', (event) => {
    event.stopPropagation();
    const open = userDropdown?.classList.toggle('open');
    userAvatarBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
});
document.addEventListener('click', (event) => {
    if (userMenuWrap && !userMenuWrap.contains(event.target)) {
        userDropdown?.classList.remove('open');
        userAvatarBtn?.setAttribute('aria-expanded', 'false');
    }
});
// ---------- 登录状态：注册 / 登录 / 退出 / 手机号脱敏显示 ----------
const userPhoneLabel = document.getElementById('userPhoneLabel');
const authToken = localStorage.getItem('token') || '';

async function refreshLoginState() {
    if (!userPhoneLabel) return;
    try {
        const res = await fetch('/api/me', {
            headers: authToken ? { 'Authorization': 'Bearer ' + authToken } : {}
        });
        const data = await res.json();
        userPhoneLabel.textContent = data.logged_in ? data.phone_mask : '未登录';
        userPhoneLabel.classList.toggle('can-login', !data.logged_in);
    } catch (err) {
        userPhoneLabel.textContent = '未登录';
        userPhoneLabel.classList.add('can-login');
    }
}

document.querySelectorAll('.logout-item').forEach(item => {
    item.addEventListener('click', async (e) => {
        e.stopPropagation();
        try {
            await fetch('/api/logout', {
                method: 'POST',
                headers: authToken ? { 'Authorization': 'Bearer ' + authToken } : {}
            });
        } catch (err) {}
        localStorage.removeItem('token');
        if (userPhoneLabel) { userPhoneLabel.textContent = '未登录'; userPhoneLabel.classList.add('can-login'); }
        userDropdown?.classList.remove('open');
        userAvatarBtn?.setAttribute('aria-expanded', 'false');
    });
});

// 未登录时点击“未登录”跳转登录页
if (userPhoneLabel) {
    userPhoneLabel.addEventListener('click', () => {
        if (userPhoneLabel.classList.contains('can-login')) {
            window.location.href = '/login';
        }
    });
}

refreshLoginState();
// ---------- DeepSeek AI 多对话聊天 ----------
let sessionId = localStorage.getItem('chat_session_id') || null;
const messagesContainer = document.getElementById('messagesContainer');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');
const newChatBtn = document.getElementById('newChatBtn');
const convListEl = document.getElementById('convList');
const profilePanel = document.getElementById('profilePanel');
const profileOverlay = document.getElementById('profileOverlay');

function showConfirmToast(message) {
    return new Promise((resolve) => {
        let toast = document.getElementById('appConfirmToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'appConfirmToast';
            toast.className = 'app-confirm-toast';
            toast.innerHTML = `<span class="app-confirm-message"></span><span class="app-confirm-actions"><button type="button" data-confirm="cancel">取消</button><button type="button" data-confirm="ok">确定</button></span>`;
            document.body.appendChild(toast);
        }
        toast.querySelector('.app-confirm-message').textContent = message;
        toast.classList.add('is-visible');
        const finish = (confirmed) => {
            toast.classList.remove('is-visible');
            toast.querySelectorAll('[data-confirm]').forEach((button) => button.replaceWith(button.cloneNode(true)));
            setTimeout(() => { toast.remove(); }, 240);
            resolve(confirmed);
        };
        toast.querySelector('[data-confirm="ok"]').addEventListener('click', () => finish(true), { once: true });
        toast.querySelector('[data-confirm="cancel"]').addEventListener('click', () => finish(false), { once: true });
    });
}

function showToast(message, duration = 2200) {
    let toast = document.getElementById('appToast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'appToast';
        toast.className = 'app-toast';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.remove('is-visible');
    requestAnimationFrame(() => toast.classList.add('is-visible'));
    clearTimeout(window.__appToastTimer);
    window.__appToastTimer = setTimeout(() => toast.classList.remove('is-visible'), duration);
}
const profileModalClose = document.getElementById('profileModalClose');
const profileAge = document.getElementById('profileAge');
const profileSubmit = document.getElementById('profileSubmit');
const genderToggle = document.getElementById('genderToggle');

let conversationsCache = [];
let currentProfile = { age: null, gender: null };
let selectedGender = null;
let isLoading = false;
let thinkingDiv = null;

if (typeof marked !== 'undefined' && typeof marked.setOptions === 'function') {
    marked.setOptions({ breaks: true, gfm: true });
}

function isProfileComplete(profile) {
    return !!(profile && profile.age && profile.gender);
}

function addMessage(role, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    const text = (content || '').replace(/^\s+|\s+$/g, '');
    if (typeof marked !== 'undefined') {
        let html = marked.parse(text);
        html = html.replace(/<hr\s*\/?>/g, '');
        bubble.innerHTML = html;
    } else {
        bubble.innerHTML = text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br>');
    }
    messageDiv.appendChild(bubble);
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    return messageDiv;
}

/* 打字机逐字输出：AI 回复不一次性渲染，而是逐字追加显示 */
function typeMessage(content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message assistant';
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    messageDiv.appendChild(bubble);
    messagesContainer.appendChild(messageDiv);

    const text = (content || '').replace(/^\s+|\s+$/g, '');
    if (!text.length) return messageDiv;

    function render(chunk) {
        if (typeof marked !== 'undefined') {
            bubble.innerHTML = marked.parse(chunk).replace(/<hr\s*\/?>/g, '');
        } else {
            bubble.innerHTML = chunk.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
        }
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    let i = 0;
    const step = 2;
    const timer = setInterval(function () {
        i += step;
        if (i >= text.length) {
            i = text.length;
            clearInterval(timer);
            render(text);
            return;
        }
        render(text.slice(0, i));
    }, 28);
    return messageDiv;
}

function renderMessages(messages) {
    messagesContainer.innerHTML = '';
    (messages || []).forEach((m) => addMessage(m.role, m.content));
}

function updateProfilePanel() {
    const complete = isProfileComplete(currentProfile);
    if (profileOverlay) profileOverlay.hidden = complete;
    if (profileAge) profileAge.value = currentProfile.age || '';
    document.querySelectorAll('.gender-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.gender === selectedGender);
    });
    if (chatInput) {
        chatInput.placeholder = complete
            ? '说说你的饮食或健康需求...'
            : '也可直接回复年龄和性别，例如：我28岁，女';
    }
}

function showTyping() {
    if (thinkingDiv) return;
    thinkingDiv = document.createElement('div');
    thinkingDiv.className = 'message assistant';
    thinkingDiv.innerHTML = `<div class="bubble thinking"><span></span><span></span><span></span> 智膳调配中... </div>`;
    messagesContainer.appendChild(thinkingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function hideTyping() {
    if (thinkingDiv) {
        thinkingDiv.remove();
        thinkingDiv = null;
    }
}

function renderConvList() {
    if (!convListEl) return;
    convListEl.innerHTML = '';
    if (!conversationsCache.length) {
        const empty = document.createElement('li');
        empty.className = 'conv-empty';
        empty.textContent = '暂无对话，点击上方新建';
        convListEl.appendChild(empty);
        return;
    }
    conversationsCache.forEach((item) => {
        const li = document.createElement('li');
        li.className = item.id === sessionId ? 'active' : '';
        li.dataset.id = item.id;

        const title = document.createElement('span');
        title.className = 'conv-item-title';
        title.textContent = item.title || '新对话';

        li.appendChild(title);
        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'conv-delete-btn';
        deleteBtn.setAttribute('aria-label', `删除对话：${item.title || '新对话'}`);
        deleteBtn.textContent = '×';
        deleteBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            deleteConversation(item.id);
        });
        li.appendChild(deleteBtn);
        li.addEventListener('click', () => switchConversation(item.id));
        convListEl.appendChild(li);
    });
}

async function fetchConversations() {
    const res = await fetch('/api/conversations');
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || '加载对话失败');
    conversationsCache = data.conversations || [];
    renderConvList();
    return conversationsCache;
}

async function createConversation() {
    const res = await fetch('/api/conversations', { method: 'POST' });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || '创建对话失败');
    sessionId = data.conversation.id;
    localStorage.setItem('chat_session_id', sessionId);
    currentProfile = data.conversation.profile || { age: null, gender: null };
    selectedGender = null;
    renderMessages(data.conversation.messages);
    updateProfilePanel();
    await fetchConversations();
    return data.conversation;
}

async function loadConversation(id) {
    const res = await fetch(`/api/conversations/${id}`);
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || '对话不存在');
    const conv = data.conversation;
    sessionId = conv.id;
    localStorage.setItem('chat_session_id', sessionId);
    currentProfile = conv.profile || { age: null, gender: null };
    selectedGender = currentProfile.gender || null;
    renderMessages(conv.messages);
    updateProfilePanel();
    renderConvList();
    return conv;
}

async function switchConversation(id) {
    if (id === sessionId || isLoading) return;
    try {
        await loadConversation(id);
        if (chatSidebar) chatSidebar.classList.remove('open');
    } catch (err) {
        console.error(err);
        addMessage('assistant', '❌ 切换对话失败，请重试。');
    }
}

async function deleteConversation(id) {
    if (!(await showConfirmToast('确定删除这个对话吗？删除后记忆无法恢复。'))) return;
    try {
        const res = await fetch(`/api/conversations/${id}`, { method: 'DELETE' });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || '删除失败');

        const wasActive = id === sessionId;
        await fetchConversations();
        if (wasActive) {
            if (conversationsCache.length) await loadConversation(conversationsCache[0].id);
            else await createConversation();
        }
    } catch (err) {
        console.error(err);
        showToast('删除失败，请稍后再试');
    }
}

async function ensureConversation() {
    try {
        await fetchConversations();
        const saved = localStorage.getItem('chat_session_id');
        const exists = conversationsCache.some((c) => c.id === saved);
        if (exists) await loadConversation(saved);
        else if (conversationsCache.length) await loadConversation(conversationsCache[0].id);
        else await createConversation();
    } catch (err) {
        console.error(err);
        messagesContainer.innerHTML = '';
        addMessage('assistant', '❌ 无法加载对话，请刷新页面重试。');
    }
}

async function sendMessageToAI(userMsg) {
    if (!userMsg.trim() || isLoading) return;
    if (!sessionId) await createConversation();

    isLoading = true;
    addMessage('user', userMsg);
    chatInput.value = '';
    autoResizeTextarea();
    showTyping();

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: userMsg, session_id: sessionId }),
        });
        const data = await response.json();
        hideTyping();
        if (response.ok && data.success) {
            sessionId = data.session_id || sessionId;
            localStorage.setItem('chat_session_id', sessionId);
            if (data.profile) {
                currentProfile = data.profile;
                updateProfilePanel();
            }
            typeMessage(data.reply);
            await fetchConversations();
        } else {
            let errorText = data.error || '服务异常，请稍后再试';
            if (response.status === 402) errorText = '⚠️ API余额不足，请联系管理员。';
            addMessage('assistant', `❌ 抱歉，${errorText}`);
        }
    } catch (err) {
        hideTyping();
        addMessage('assistant', '❌ 网络错误，请检查连接后重试。');
        console.error(err);
    } finally {
        isLoading = false;
        autoResizeTextarea();
    }
}

async function submitProfile() {
    const age = parseInt(profileAge?.value, 10);
    if (!age || age < 1 || age > 120) {
        showToast('请填写有效年龄（1–120）');
        return;
    }
    if (!selectedGender) {
        showToast('请选择性别');
        return;
    }
    if (!sessionId) await createConversation();

    profileSubmit.disabled = true;
    try {
        const res = await fetch(`/api/conversations/${sessionId}/profile`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ age, gender: selectedGender, confirm_message: true }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || '保存失败');
        currentProfile = data.profile;
        renderMessages(data.conversation.messages);
        updateProfilePanel();
        await fetchConversations();
    } catch (err) {
        console.error(err);
        showToast(err.message || '保存档案失败');
    } finally {
        profileSubmit.disabled = false;
    }
}

genderToggle?.addEventListener('click', (e) => {
    const btn = e.target.closest('.gender-btn');
    if (!btn) return;
    selectedGender = btn.dataset.gender;
    document.querySelectorAll('.gender-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
    });
});

profileSubmit?.addEventListener('click', submitProfile);

function closeProfileOverlay() {
    if (profileOverlay) profileOverlay.hidden = true;
}
profileModalClose?.addEventListener('click', closeProfileOverlay);
profileOverlay?.addEventListener('click', (event) => {
    if (event.target === profileOverlay) closeProfileOverlay();
});

newChatBtn?.addEventListener('click', async () => {
    if (isLoading) return;
    try {
        await createConversation();
        if (chatSidebar) chatSidebar.classList.remove('open');
    } catch (err) {
        console.error(err);
        showToast('新建对话失败');
    }
});

sendBtn.addEventListener('click', () => {
    const msg = chatInput.value.trim();
    if (msg) sendMessageToAI(msg);
});
chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessageToAI(chatInput.value.trim());
    }
});

function autoResizeTextarea() {
    const ta = chatInput;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
}
chatInput.addEventListener('input', autoResizeTextarea);

ensureConversation();


// 初始调整夜间模式图标文字
if (document.documentElement.getAttribute('data-theme') === 'dark') themeToggle.innerHTML = '日间模式☀️';
        if (mobileThemeToggle) mobileThemeToggle.innerHTML = '日间模式☀️';

// 默认显示首页；从详情页返回商城时用 sessionStorage 传递，避免 URL 带 ?view= 导致下次打开仍是商城
const validViews = ['home', 'products', 'ai', 'videos', 'contact'];
const pendingView = sessionStorage.getItem('pendingView');
sessionStorage.removeItem('pendingView');
const urlParams = new URLSearchParams(window.location.search);
const viewParam = urlParams.get('view');
let initialView = 'home';
if (pendingView && validViews.includes(pendingView)) {
    initialView = pendingView;
} else if (viewParam && validViews.includes(viewParam)) {
    initialView = viewParam;
}
switchView(initialView);
if (viewParam) {
    history.replaceState(null, '', window.location.pathname);
}

// 修复所有lucide重新渲染
setInterval(() => lucide.createIcons(), 500);
/* ===== AI 页面新交互：浮动 IP、快捷问题、移动端历史面板 ===== */
(() => {
    const spirit = document.getElementById('aiSpirit');
    const spiritBubble = document.getElementById('aiSpiritBubble');
    const input = document.getElementById('chatInput');
    const historyBtn = document.getElementById('aiHistoryBtn');
    const sidebar = document.getElementById('chatSidebar');
    const suggestions = document.querySelectorAll('.suggestion');
    const phrases = ['慢慢吃、好好睡，身体会记得你的温柔。','今天适合吃点温热清淡的食物～','记得给自己留一点放松的时间 🌿','先喝一杯温水，再开始今天的忙碌吧。'];
    let phraseIndex = 0;
    spirit?.addEventListener('click', () => {
        phraseIndex = (phraseIndex + 1) % phrases.length;
        if (spiritBubble) {
            spiritBubble.textContent = phrases[phraseIndex];
            spiritBubble.style.opacity = '1';
            spiritBubble.style.transform = 'translateY(0)';
            setTimeout(() => { spiritBubble.style.opacity = ''; spiritBubble.style.transform = ''; }, 2600);
        }
        input?.focus();
    });
    historyBtn?.addEventListener('click', () => sidebar?.classList.toggle('open'));
    suggestions.forEach(btn => btn.addEventListener('click', () => {
        if (!input) return;
        input.value = btn.dataset.suggestion || btn.textContent.trim();
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus();
    }));
})();

/* 视频分类筛选 */
(() => {
    const filters = document.querySelectorAll('.video-filter');
    const cards = document.querySelectorAll('#videoList .video-card');
    filters.forEach((filter) => filter.addEventListener('click', () => {
        const value = filter.dataset.filter;
        filters.forEach((item) => item.classList.toggle('active', item === filter));
        cards.forEach((card) => card.classList.toggle('is-hidden', value !== 'all' && card.dataset.category !== value));
    }));
})();
