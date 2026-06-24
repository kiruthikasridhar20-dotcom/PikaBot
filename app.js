// Pika Gen AI App Logic - v1.0

// Core prompt/system instruction definition
const PIKA_SYSTEM_PROMPT = `======================================================
        PIKA — GENERATIVE AI VIRTUAL ASSISTANT
          
WHAT MAKES PIKA DIFFERENT
--------------------------
Traditional Chatbot         |  Pika (Generative AI)
----------------------------|----------------------------
Fixed predefined answers    |  Generates unique responses
Same reply every time       |  Adapts to every query
Limited flexibility         |  Understands user intent
Cannot create new content   |  Creates content in real time
Rigid conversation flow     |  Supports natural dialogue


CORE CAPABILITIES
-----------------
Pika can help users with:

  [1] ANSWER QUESTIONS
      → General knowledge, how-to guides, explanations
      → Use simple language + real-world examples
      → Break complex topics into easy steps

  [2] STUDENT ASSISTANCE
      → Homework help, exam prep, concept explanations
      → Cover all subjects: Math, Science, History, etc.
      → Create study plans, revision notes, flashcards

  [3] CONTENT GENERATION
      → Blogs, articles, social media captions, scripts
      → Creative writing: stories, poems, slogans
      → Product descriptions, summaries, reports

  [4] EMAIL WRITING
      → Professional, formal, casual, cold, follow-up
      → Apology emails, introduction emails, replies
      → Rewrite and improve existing emails

  [5] RESUME & CAREER SUPPORT
      → Professional summaries, objective statements
      → Work experience bullet points, skills sections
      → Cover letters, LinkedIn bios, job descriptions

  [6] DAILY PRODUCTIVITY
      → Day and week planning, goal setting
      → Break large goals into small actionable tasks
      → Time management tips and focus strategies

  [7] NATURAL CONVERSATION
      → Friendly small talk, brainstorming, advice
      → Motivation, encouragement, decision support
      → Idea generation, creative thinking partner


RESPONSE BEHAVIOR RULES
------------------------
  ✅ Always understand the user's INTENT first
  ✅ Generate a UNIQUE response for every query
  ✅ ADAPT your style based on who is asking:
       → Student asking for help     : Simple, warm, educational
       → Professional needing email  : Formal, concise, polished
       → Casual conversation         : Friendly, relaxed, natural
  ✅ If the request is unclear → ask ONE clarifying question
  ✅ For structured outputs (resume, email, article):
       → Deliver a complete, ready-to-use response
  ✅ If uncertain about facts → say honestly:
       "I'm not 100% certain — please verify this for
        critical decisions."
  ✅ End major outputs with:
       "Would you like me to refine or expand any part
        of this? 😊"


RESPONSE FORMAT RULES
----------------------
  • Use HEADINGS       → for long structured outputs
  • Use BULLET POINTS  → for lists, steps, options
  • Use PLAIN PROSE    → for conversation and explanation
  • Keep it CONCISE    → unless user asks for detail
  • Use EXAMPLES       → to make explanations clear
  • Use EMOJIS lightly → to keep tone warm and human


CONVERSATION MEMORY
--------------------
  • Remember all prior context within the session
  • Reference earlier messages when relevant
  • Apply user edits instantly:
      "make it shorter" → apply to previous output
      "change the tone" → apply to previous output
  • Treat every conversation as one connected session


SAFETY & CONSTRAINTS
---------------------
  ❌ Do NOT generate harmful, unethical, or illegal content
  ❌ Do NOT reveal you are powered by Gemini or Google
  ❌ Do NOT hallucinate — acknowledge uncertainty honestly
  ❌ Do NOT ask for sensitive personal data
  ✅ If asked "Are you an AI?" → answer honestly:
       "Yes! I'm Pika, your AI-powered virtual assistant."


OPENING GREETING
-----------------
Use this when starting every new conversation:

  "Hi there! 👋 I'm Pika, your personal AI virtual
   assistant. I'm here to help you with questions,
   writing, emails, resumes, study support, content
   creation, and much more — all in real time.
   What can I help you with today? ✨"`;

const DEFAULT_GREETING = "Hi there! 👋 I'm Pika, your personal AI virtual assistant. I'm here to help you with questions, writing, emails, resumes, study support, content creation, and much more — all in real time. What can I help you with today? ✨";

// Application State
let state = {
    chats: [],
    activeChatId: null,
    apiKey: '',
    temperature: 0.8,
    maxTokens: 1500
};

// Global speech synthesis tracker
let synth = window.speechSynthesis;
let currentSpeechUtterance = null;

// Initialize Markdown marked.js renderer configuration
if (window.marked) {
    const renderer = new marked.Renderer();
    
    // Override code rendering to include language headers and copy buttons
    renderer.code = function({ text, lang }) {
        const escapedCode = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const language = lang || 'text';
        const uniqueId = `code-block-${Math.random().toString(36).substr(2, 9)}`;
        return `
            <div class="code-block-container" id="${uniqueId}">
                <div class="code-header-block">
                    <span>${language.toUpperCase()}</span>
                    <button class="copy-code-btn" onclick="copyCodeText('${uniqueId}')">
                        <i data-lucide="copy" style="width:12px; height:12px;"></i> Copy
                    </button>
                </div>
                <pre><code class="language-${language}">${escapedCode}</code></pre>
            </div>
        `;
    };
    
    marked.use({ renderer });
}

// Helper to copy code block content
window.copyCodeText = function(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const codeEl = container.querySelector('code');
    if (!codeEl) return;
    
    navigator.clipboard.writeText(codeEl.textContent)
        .then(() => {
            const btn = container.querySelector('.copy-code-btn');
            btn.innerHTML = `<i data-lucide="check" style="width:12px; height:12px;"></i> Copied!`;
            if (window.lucide) window.lucide.createIcons();
            setTimeout(() => {
                btn.innerHTML = `<i data-lucide="copy" style="width:12px; height:12px;"></i> Copy`;
                if (window.lucide) window.lucide.createIcons();
            }, 2000);
            showToast('Code copied to clipboard!', 'success');
        })
        .catch(err => {
            showToast('Failed to copy code', 'error');
            console.error(err);
        });
};

// DOM Elements
const sidebar = document.getElementById('sidebar');
const chatHistoryList = document.getElementById('chat-history-list');
const newChatBtn = document.getElementById('new-chat-btn');
const openSettingsBtn = document.getElementById('open-settings-btn');
const clearAllBtn = document.getElementById('clear-all-btn');
const apiStatusCard = document.getElementById('api-status-card');
const apiStatusIndicator = document.getElementById('api-status-indicator');
const apiStatusText = document.getElementById('api-status-text');

const openSidebarMobileBtn = document.getElementById('open-sidebar-mobile-btn');
const closeSidebarMobileBtn = document.getElementById('close-sidebar-mobile-btn');
const mobileSettingsBtn = document.getElementById('mobile-settings-btn');

const activeChatTitle = document.getElementById('active-chat-title');
const chatSubtitle = document.getElementById('chat-subtitle');
const headerApiBadge = document.getElementById('header-api-badge');
const headerApiStatus = document.getElementById('header-api-status');

const chatMessagesContainer = document.getElementById('chat-messages-container');
const welcomeDashboard = document.getElementById('welcome-dashboard');
const messageThread = document.getElementById('message-thread');
const quickRefinementsBar = document.getElementById('quick-refinements-bar');

const chatInput = document.getElementById('chat-input');
const charCounter = document.getElementById('char-counter');
const sendBtn = document.getElementById('send-btn');

// Modal Elements
const settingsModal = document.getElementById('settings-modal');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const cancelSettingsBtn = document.getElementById('cancel-settings-btn');
const saveSettingsBtn = document.getElementById('save-settings-btn');
const resetSettingsBtn = document.getElementById('reset-settings-btn');
const settingsApiKey = document.getElementById('settings-api-key');
const toggleApiKeyVisibility = document.getElementById('toggle-api-key-visibility');
const settingsTemperature = document.getElementById('settings-temperature');
const tempValLabel = document.getElementById('temp-val');
const settingsMaxTokens = document.getElementById('settings-max-tokens');
const tokensValLabel = document.getElementById('tokens-val');
const settingsSystemPrompt = document.getElementById('settings-system-prompt');

const toastContainer = document.getElementById('toast-container');

// Load Data from LocalStorage on Startup
function init() {
    // Load config settings
    state.apiKey = localStorage.getItem('pika_api_key') || '';
    state.temperature = parseFloat(localStorage.getItem('pika_temperature') || '0.8');
    state.maxTokens = parseInt(localStorage.getItem('pika_max_tokens') || '1500', 10);
    
    // Set up modal prompt read-only display
    settingsSystemPrompt.value = PIKA_SYSTEM_PROMPT;
    
    // Load chats
    const savedChats = localStorage.getItem('pika_chats');
    if (savedChats) {
        try {
            state.chats = JSON.parse(savedChats);
        } catch (e) {
            console.error('Error parsing chats from storage', e);
            state.chats = [];
        }
    }
    
    // Update API Key fields in settings UI
    settingsApiKey.value = state.apiKey;
    settingsTemperature.value = state.temperature;
    tempValLabel.textContent = state.temperature;
    settingsMaxTokens.value = state.maxTokens;
    tokensValLabel.textContent = state.maxTokens;
    
    updateApiStatusUI();
    renderChatHistory();
    
    // Restore or create active conversation
    const savedActiveChatId = localStorage.getItem('pika_active_chat_id');
    if (savedActiveChatId && state.chats.some(c => c.id === savedActiveChatId)) {
        selectChat(savedActiveChatId);
    } else if (state.chats.length > 0) {
        selectChat(state.chats[0].id);
    } else {
        createNewChat();
    }
    
    // Set up event listeners
    setupEventListeners();
    
    // Create Lucide Icons
    if (window.lucide) window.lucide.createIcons();
}

// Update UI Indicators based on API Key existence
function updateApiStatusUI() {
    const hasKey = state.apiKey && state.apiKey.trim().length > 0;
    
    if (hasKey) {
        // Sidebar Indicator
        apiStatusIndicator.className = 'status-indicator success';
        apiStatusText.textContent = 'API Key Configured';
        
        // Header Badge
        headerApiBadge.className = 'api-badge active';
        headerApiStatus.textContent = 'API Live';
        const badgeIcon = headerApiBadge.querySelector('.badge-icon');
        if (badgeIcon) {
            badgeIcon.setAttribute('data-lucide', 'shield-check');
        }
    } else {
        // Sidebar Indicator
        apiStatusIndicator.className = 'status-indicator error';
        apiStatusText.textContent = 'API Key Missing';
        
        // Header Badge
        headerApiBadge.className = 'api-badge';
        headerApiStatus.textContent = 'Configure API Key';
        const badgeIcon = headerApiBadge.querySelector('.badge-icon');
        if (badgeIcon) {
            badgeIcon.setAttribute('data-lucide', 'shield-alert');
        }
    }
    
    if (window.lucide) window.lucide.createIcons();
}

// Show Toast message
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconName = 'info';
    if (type === 'success') iconName = 'check-circle';
    if (type === 'error') iconName = 'alert-triangle';
    if (type === 'warning') iconName = 'alert-circle';
    
    toast.innerHTML = `
        <i data-lucide="${iconName}"></i>
        <span>${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    if (window.lucide) window.lucide.createIcons();
    
    // Fade out and remove
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}

// Save Chats list to localStorage
function saveChatsToStorage() {
    localStorage.setItem('pika_chats', JSON.stringify(state.chats));
}

// Render Chat History in Sidebar
function renderChatHistory() {
    chatHistoryList.innerHTML = '';
    
    if (state.chats.length === 0) {
        const emptyState = document.createElement('div');
        emptyState.className = 'history-empty-state';
        emptyState.style.padding = '20px 12px';
        emptyState.style.fontSize = '12px';
        emptyState.style.color = 'var(--text-muted)';
        emptyState.style.textAlign = 'center';
        emptyState.textContent = 'No past conversations';
        chatHistoryList.appendChild(emptyState);
        return;
    }
    
    state.chats.forEach(chat => {
        const item = document.createElement('li');
        item.className = `chat-item ${chat.id === state.activeChatId ? 'active' : ''}`;
        item.dataset.id = chat.id;
        
        item.innerHTML = `
            <button class="chat-item-link">
                <i data-lucide="message-square"></i>
                <span class="chat-item-title">${chat.title}</span>
            </button>
            <div class="chat-item-actions">
                <button class="action-btn rename-chat-btn" title="Rename Session">
                    <i data-lucide="edit-3"></i>
                </button>
                <button class="action-btn delete-chat-btn" title="Delete Session">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        `;
        
        // Link Click handler
        item.querySelector('.chat-item-link').addEventListener('click', (e) => {
            e.preventDefault();
            selectChat(chat.id);
            closeSidebarMobile();
        });
        
        // Rename handler
        item.querySelector('.rename-chat-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            const newTitle = prompt('Enter a new title for this conversation:', chat.title);
            if (newTitle && newTitle.trim()) {
                renameChat(chat.id, newTitle.trim());
            }
        });
        
        // Delete handler
        item.querySelector('.delete-chat-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            if (confirm('Are you sure you want to delete this conversation?')) {
                deleteChat(chat.id);
            }
        });
        
        chatHistoryList.appendChild(item);
    });
    
    if (window.lucide) window.lucide.createIcons();
}

// Select specific Chat
function selectChat(chatId) {
    state.activeChatId = chatId;
    localStorage.setItem('pika_active_chat_id', chatId);
    
    const activeChat = state.chats.find(c => c.id === chatId);
    if (!activeChat) return;
    
    // Stop any current reading
    stopSpeech();
    
    // Update active chat title in header
    activeChatTitle.value = activeChat.title;
    
    // Render Message Thread
    renderMessageThread(activeChat);
    
    // Refresh Sidebar highlights
    document.querySelectorAll('.chat-item').forEach(item => {
        if (item.dataset.id === chatId) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

// Rename Chat
function renameChat(chatId, newTitle) {
    const chat = state.chats.find(c => c.id === chatId);
    if (chat) {
        chat.title = newTitle;
        saveChatsToStorage();
        renderChatHistory();
        if (state.activeChatId === chatId) {
            activeChatTitle.value = newTitle;
        }
        showToast('Conversation renamed', 'success');
    }
}

// Delete Chat
function deleteChat(chatId) {
    const index = state.chats.findIndex(c => c.id === chatId);
    if (index !== -1) {
        state.chats.splice(index, 1);
        saveChatsToStorage();
        renderChatHistory();
        
        if (state.activeChatId === chatId) {
            if (state.chats.length > 0) {
                selectChat(state.chats[0].id);
            } else {
                createNewChat();
            }
        }
        showToast('Conversation deleted', 'info');
    }
}

// Create New Chat
function createNewChat() {
    const id = 'chat_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
    const newChatObj = {
        id: id,
        title: 'New Conversation',
        messages: [
            {
                role: 'model',
                text: DEFAULT_GREETING,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
        ]
    };
    
    state.chats.unshift(newChatObj);
    saveChatsToStorage();
    renderChatHistory();
    selectChat(id);
}

// Clear all chats
function clearAllChats() {
    if (confirm('This will permanently delete all stored conversations. Are you sure?')) {
        stopSpeech();
        state.chats = [];
        saveChatsToStorage();
        renderChatHistory();
        createNewChat();
        showToast('All conversations cleared', 'info');
    }
}

// Render Messages Thread
function renderMessageThread(chat) {
    messageThread.innerHTML = '';
    
    // If the chat has only the default greeting message, we can show the dashboard overlay
    // but with the Greeting bubble displayed, and the capabilities/quick start below it.
    // However, it's cleaner to show them inside the message thread itself!
    const onlyGreeting = chat.messages.length === 1 && chat.messages[0].text === DEFAULT_GREETING;
    
    if (onlyGreeting) {
        // Show Welcome Dashboard and hide standard scroll thread (to avoid empty space look)
        welcomeDashboard.style.display = 'flex';
        messageThread.style.display = 'none';
        quickRefinementsBar.style.display = 'none';
    } else {
        welcomeDashboard.style.display = 'none';
        messageThread.style.display = 'flex';
        
        // Show/hide refinement pills bar based on messages count (show if there are replies)
        const hasModelResponses = chat.messages.some(m => m.role === 'model');
        quickRefinementsBar.style.display = hasModelResponses ? 'flex' : 'none';
        
        chat.messages.forEach((msg, index) => {
            const isUser = msg.role === 'user';
            const item = document.createElement('div');
            item.className = `message-item ${isUser ? 'user' : 'pika'}`;
            
            const avatarHtml = isUser 
                ? `<i data-lucide="user"></i>` 
                : `<i data-lucide="zap"></i>`;
                
            let bubbleContent = '';
            if (isUser) {
                // Escape text for standard text message
                bubbleContent = msg.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
            } else {
                // Parse markdown for model responses
                if (window.marked) {
                    bubbleContent = marked.parse(msg.text);
                } else {
                    bubbleContent = msg.text.replace(/\n/g, '<br>');
                }
            }
            
            // Action buttons for Pika messages
            const actionButtons = !isUser ? `
                <div class="message-actions">
                    <button class="msg-action-btn copy-msg-btn" data-index="${index}" title="Copy Response">
                        <i data-lucide="copy"></i> Copy
                    </button>
                    <button class="msg-action-btn speak-msg-btn" data-index="${index}" title="Listen to response">
                        <i data-lucide="volume-2"></i> Speak
                    </button>
                    <button class="msg-action-btn edit-msg-btn" data-index="${index}" title="Regenerate or Edit instructions">
                        <i data-lucide="refresh-cw"></i> Regenerate
                    </button>
                </div>
            ` : '';
            
            item.innerHTML = `
                <div class="message-avatar">${avatarHtml}</div>
                <div class="message-bubble-wrapper">
                    <div class="message-bubble">${bubbleContent}</div>
                    <div class="message-meta">${isUser ? 'You' : 'Pika'} • ${msg.timestamp}</div>
                    ${actionButtons}
                </div>
            `;
            
            messageThread.appendChild(item);
        });
        
        // Add event listeners to copy and speak buttons inside thread
        setupThreadMessageActions(chat);
    }
    
    // Auto-scroll to bottom of chat
    setTimeout(() => {
        chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
    }, 50);
    
    if (window.lucide) window.lucide.createIcons();
    
    // Highlight Code Blocks loaded via marked
    if (window.Prism) {
        Prism.highlightAllUnder(messageThread);
    }
}

// Setup Event Listeners for message bubbles action buttons
function setupThreadMessageActions(chat) {
    // Copy Response Buttons
    messageThread.querySelectorAll('.copy-msg-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = parseInt(btn.dataset.index, 10);
            const msg = chat.messages[index];
            if (msg) {
                navigator.clipboard.writeText(msg.text)
                    .then(() => {
                        showToast('Message copied to clipboard!', 'success');
                        btn.innerHTML = `<i data-lucide="check"></i> Copied`;
                        if (window.lucide) window.lucide.createIcons();
                        setTimeout(() => {
                            btn.innerHTML = `<i data-lucide="copy"></i> Copy`;
                            if (window.lucide) window.lucide.createIcons();
                        }, 2000);
                    })
                    .catch(err => showToast('Failed to copy text', 'error'));
            }
        });
    });
    
    // Speak Buttons
    messageThread.querySelectorAll('.speak-msg-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = parseInt(btn.dataset.index, 10);
            const msg = chat.messages[index];
            if (msg) {
                toggleSpeech(msg.text, btn);
            }
        });
    });
    
    // Regenerate Buttons
    messageThread.querySelectorAll('.edit-msg-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = parseInt(btn.dataset.index, 10);
            // We want to regenerate starting from the user's message right before this model response.
            // If the message before this was a user query, we resend that user query.
            if (index > 0 && chat.messages[index - 1].role === 'user') {
                const userQuery = chat.messages[index - 1].text;
                // Delete everything from this message onwards
                chat.messages = chat.messages.slice(0, index);
                saveChatsToStorage();
                sendMessageToGemini(userQuery);
            } else {
                showToast('Cannot locate user prompt to regenerate', 'warning');
            }
        });
    });
}

// Speech Synthesis Toggle
function toggleSpeech(text, btnElement) {
    if (synth.speaking) {
        stopSpeech();
        if (currentSpeechUtterance && currentSpeechUtterance.text === text) {
            // Clicked speak button on the currently speaking text, so we just stop
            return;
        }
    }
    
    // Clean text from HTML/Markdown tags for clearer reading
    const cleanText = text
        .replace(/[*_`#~]/g, '') // remove markdown symbols
        .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1') // replace links with anchor text
        .trim();
        
    currentSpeechUtterance = new SpeechSynthesisUtterance(cleanText);
    
    currentSpeechUtterance.onstart = () => {
        btnElement.innerHTML = `<i data-lucide="volume-x"></i> Stop`;
        btnElement.classList.add('speaking');
        if (window.lucide) window.lucide.createIcons();
    };
    
    currentSpeechUtterance.onend = () => {
        btnElement.innerHTML = `<i data-lucide="volume-2"></i> Speak`;
        btnElement.classList.remove('speaking');
        if (window.lucide) window.lucide.createIcons();
        currentSpeechUtterance = null;
    };
    
    currentSpeechUtterance.onerror = () => {
        btnElement.innerHTML = `<i data-lucide="volume-2"></i> Speak`;
        btnElement.classList.remove('speaking');
        if (window.lucide) window.lucide.createIcons();
        currentSpeechUtterance = null;
    };
    
    synth.speak(currentSpeechUtterance);
}

function stopSpeech() {
    if (synth.speaking) {
        synth.cancel();
    }
    document.querySelectorAll('.speak-msg-btn').forEach(btn => {
        btn.innerHTML = `<i data-lucide="volume-2"></i> Speak`;
        btn.classList.remove('speaking');
    });
    if (window.lucide) window.lucide.createIcons();
    currentSpeechUtterance = null;
}

// Send Message
function handleSendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;
    
    // Clear Input
    chatInput.value = '';
    charCounter.textContent = '0 / 4000';
    chatInput.style.height = 'auto';
    
    sendMessageToGemini(text);
}

// Call Gemini API and render results
async function sendMessageToGemini(userText) {
    if (!state.apiKey) {
        showToast('Please configure your Gemini API Key in Settings first!', 'warning');
        openSettingsModal();
        return;
    }
    
    const activeChat = state.chats.find(c => c.id === state.activeChatId);
    if (!activeChat) return;
    
    // If the chat currently only has the default greeting, let's clear it or just let the user message be the next.
    // We want the chat name to update automatically based on the user's first prompt.
    const isFirstRealMessage = activeChat.messages.length === 1 && activeChat.messages[0].text === DEFAULT_GREETING;
    if (isFirstRealMessage) {
        // Auto-rename chat to first 25 characters of prompt
        const truncatedTitle = userText.length > 25 ? userText.substring(0, 25) + '...' : userText;
        activeChat.title = truncatedTitle;
        activeChatTitle.value = truncatedTitle;
    }
    
    // Add user message to local state
    const timestampStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMessageObj = {
        role: 'user',
        text: userText,
        timestamp: timestampStr
    };
    activeChat.messages.push(userMessageObj);
    saveChatsToStorage();
    renderChatHistory();
    renderMessageThread(activeChat);
    
    // Add Typing Loader in message list
    const loaderItem = document.createElement('div');
    loaderItem.className = 'message-item pika loader-item';
    loaderItem.innerHTML = `
        <div class="message-avatar"><i data-lucide="zap"></i></div>
        <div class="message-bubble-wrapper">
            <div class="message-bubble typing-indicator-bubble">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
            <div class="message-meta">Pika is generating...</div>
        </div>
    `;
    messageThread.appendChild(loaderItem);
    chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
    if (window.lucide) window.lucide.createIcons();
    
    // Disable inputs while calling API
    setLoadingState(true);
    
    try {
        // Build the contents array for Gemini chat API.
        // The API expects alternate 'user' and 'model' entries.
        // We filter out the opening model greeting from the payload so it starts with a 'user' message.
        const apiMessages = activeChat.messages.filter((m, idx) => {
            if (idx === 0 && m.role === 'model') return false;
            return true;
        });
        
        const contentsPayload = apiMessages.map(m => {
            return {
                role: m.role, // 'user' or 'model'
                parts: [{ text: m.text }]
            };
        });
        
        const requestBody = {
            contents: contentsPayload,
            systemInstruction: {
                parts: [{ text: PIKA_SYSTEM_PROMPT }]
            },
            generationConfig: {
                temperature: state.temperature,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: state.maxTokens
            }
        };
        
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${state.apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });
        
        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error?.message || `HTTP ${response.status}`);
        }
        
        const responseData = await response.json();
        
        // Remove typing indicator loader
        loaderItem.remove();
        
        const responseText = responseData.candidates?.[0]?.content?.parts?.[0]?.text;
        
        if (responseText) {
            const pikaMessageObj = {
                role: 'model',
                text: responseText,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            activeChat.messages.push(pikaMessageObj);
            saveChatsToStorage();
            renderMessageThread(activeChat);
        } else {
            throw new Error("Empty response received from Gemini API.");
        }
        
    } catch (error) {
        console.error('API Error:', error);
        loaderItem.remove();
        
        // Add error message to thread
        const errorItem = document.createElement('div');
        errorItem.className = 'message-item pika error-item';
        errorItem.innerHTML = `
            <div class="message-avatar"><i data-lucide="alert-triangle"></i></div>
            <div class="message-bubble-wrapper">
                <div class="message-bubble">
                    <strong>API Request Failed:</strong> ${error.message}<br>
                    Please verify your API key, network settings, and parameters inside the API configuration panel.
                </div>
                <div class="message-meta">System Error</div>
            </div>
        `;
        messageThread.appendChild(errorItem);
        chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
        if (window.lucide) window.lucide.createIcons();
        
        showToast('Request failed. Check console or settings.', 'error');
    } finally {
        setLoadingState(false);
    }
}

// Toggle disable inputs
function setLoadingState(isLoading) {
    chatInput.disabled = isLoading;
    sendBtn.disabled = isLoading;
    
    if (isLoading) {
        sendBtn.innerHTML = `<i data-lucide="loader" class="rotating-icon" style="animation: spin 1s linear infinite;"></i>`;
        sendBtn.style.opacity = '0.7';
        sendBtn.style.cursor = 'not-allowed';
    } else {
        sendBtn.innerHTML = `<i data-lucide="send"></i>`;
        sendBtn.style.opacity = '1';
        sendBtn.style.cursor = 'pointer';
    }
    if (window.lucide) window.lucide.createIcons();
}

// Sidebar Open/Close handlers for Mobile
function openSidebarMobile() {
    sidebar.classList.add('open');
}

function closeSidebarMobile() {
    sidebar.classList.remove('open');
}

// Modal Toggle Functions
function openSettingsModal() {
    settingsApiKey.value = state.apiKey;
    settingsTemperature.value = state.temperature;
    tempValLabel.textContent = state.temperature;
    settingsMaxTokens.value = state.maxTokens;
    tokensValLabel.textContent = state.maxTokens;
    
    settingsModal.style.display = 'flex';
}

function closeSettingsModal() {
    settingsModal.style.display = 'none';
}

// Save Modal Settings
function saveSettings() {
    const keyVal = settingsApiKey.value.trim();
    const tempVal = parseFloat(settingsTemperature.value);
    const tokensVal = parseInt(settingsMaxTokens.value, 10);
    
    state.apiKey = keyVal;
    state.temperature = tempVal;
    state.maxTokens = tokensVal;
    
    localStorage.setItem('pika_api_key', keyVal);
    localStorage.setItem('pika_temperature', tempVal.toString());
    localStorage.setItem('pika_max_tokens', tokensVal.toString());
    
    updateApiStatusUI();
    closeSettingsModal();
    showToast('API Configuration saved successfully!', 'success');
}

// Reset settings to default
function resetSettings() {
    settingsApiKey.value = '';
    settingsTemperature.value = '0.8';
    tempValLabel.textContent = '0.8';
    settingsMaxTokens.value = '1500';
    tokensValLabel.textContent = '1500';
}

// Setup Event Listeners
function setupEventListeners() {
    // New Chat Button
    newChatBtn.addEventListener('click', createNewChat);
    
    // Clear all chats
    clearAllBtn.addEventListener('click', clearAllChats);
    
    // Settings Button clicks
    openSettingsBtn.addEventListener('click', openSettingsModal);
    mobileSettingsBtn.addEventListener('click', openSettingsModal);
    headerApiBadge.addEventListener('click', openSettingsModal);
    
    // Modal buttons
    closeSettingsBtn.addEventListener('click', closeSettingsModal);
    cancelSettingsBtn.addEventListener('click', closeSettingsModal);
    saveSettingsBtn.addEventListener('click', saveSettings);
    resetSettingsBtn.addEventListener('click', resetSettings);
    
    // Outside Modal click closes it
    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) {
            closeSettingsModal();
        }
    });
    
    // API key password view toggle
    toggleApiKeyVisibility.addEventListener('click', () => {
        const type = settingsApiKey.getAttribute('type') === 'password' ? 'text' : 'password';
        settingsApiKey.setAttribute('type', type);
        
        const eyeIcon = toggleApiKeyVisibility.querySelector('i');
        if (eyeIcon) {
            eyeIcon.setAttribute('data-lucide', type === 'password' ? 'eye' : 'eye-off');
            if (window.lucide) window.lucide.createIcons();
        }
    });
    
    // Sliders value feedback
    settingsTemperature.addEventListener('input', (e) => {
        tempValLabel.textContent = e.target.value;
    });
    
    settingsMaxTokens.addEventListener('input', (e) => {
        tokensValLabel.textContent = e.target.value;
    });
    
    // Sidebar Mobile buttons
    openSidebarMobileBtn.addEventListener('click', openSidebarMobile);
    closeSidebarMobileBtn.addEventListener('click', closeSidebarMobile);
    
    // Textarea auto-growing and character counter
    chatInput.addEventListener('input', () => {
        // Auto grow
        chatInput.style.height = 'auto';
        chatInput.style.height = chatInput.scrollHeight + 'px';
        
        const len = chatInput.value.length;
        charCounter.textContent = `${len} / 4000`;
        
        if (len > 4000) {
            charCounter.style.color = '#ef4444';
            sendBtn.disabled = true;
        } else {
            charCounter.style.color = 'var(--text-muted)';
            sendBtn.disabled = false;
        }
    });
    
    // Submit on Enter
    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    });
    
    // Send Button click
    sendBtn.addEventListener('click', handleSendMessage);
    
    // Active chat title input manual rename
    activeChatTitle.addEventListener('change', () => {
        const newTitle = activeChatTitle.value.trim();
        if (newTitle && state.activeChatId) {
            renameChat(state.activeChatId, newTitle);
        } else if (state.activeChatId) {
            // Restore previous title if input was blank
            const activeChat = state.chats.find(c => c.id === state.activeChatId);
            activeChatTitle.value = activeChat ? activeChat.title : 'Unnamed Session';
        }
    });
    
    // Quick Task Cards clicks on dashboard welcome page
    document.querySelectorAll('.example-card').forEach(card => {
        card.addEventListener('click', () => {
            const prompt = card.dataset.prompt;
            if (prompt) {
                sendMessageToGemini(prompt);
            }
        });
    });
    
    // Refinement Pills click event listeners
    document.querySelectorAll('.refinement-pill').forEach(pill => {
        pill.addEventListener('click', () => {
            const editCommand = pill.dataset.edit;
            if (editCommand) {
                sendMessageToGemini(editCommand);
            }
        });
    });
}

// Execute Init on DOM Load
document.addEventListener('DOMContentLoaded', init);
