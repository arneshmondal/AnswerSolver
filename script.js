const apiKeyInput = document.getElementById('api-key');
const saveKeyBtn = document.getElementById('save-key-btn');
const keyModal = document.getElementById('api-key-modal');
const resetKeyBtn = document.getElementById('reset-key-btn');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const messagesDiv = document.getElementById('messages');

let apiKey = localStorage.getItem('gemini_api_key');
let chatHistory = [];

if (apiKey) {
    keyModal.style.display = 'none';
}

function saveKey() {
    const key = apiKeyInput.value.trim();
    if (key) {
        apiKey = key;
        localStorage.setItem('gemini_api_key', apiKey);
        keyModal.style.display = 'none';
        messageInput.focus();
    }
}

saveKeyBtn.addEventListener('click', saveKey);
apiKeyInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') saveKey();
});

resetKeyBtn.addEventListener('click', () => {
    keyModal.style.display = 'flex';
    apiKeyInput.value = apiKey || '';
    apiKeyInput.focus();
});

function formatText(text) {
    // Escape HTML to prevent XSS
    let html = text.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    
    // Code blocks
    html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
    // Inline code
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    // Bold
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    // Italic
    html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    
    return html;
}

function addMessage(text, isUser) {
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message');
    msgDiv.classList.add(isUser ? 'user-message' : 'bot-message');
    
    if (isUser) {
        msgDiv.textContent = text;
    } else {
        msgDiv.innerHTML = formatText(text);
    }
    
    messagesDiv.appendChild(msgDiv);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

function showLoading() {
    const loadingDiv = document.createElement('div');
    loadingDiv.classList.add('message', 'bot-message', 'loading');
    loadingDiv.id = 'loading-indicator';
    loadingDiv.innerHTML = '<span class="dot"></span><span class="dot"></span><span class="dot"></span>';
    messagesDiv.appendChild(loadingDiv);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

function removeLoading() {
    const loadingDiv = document.getElementById('loading-indicator');
    if (loadingDiv) loadingDiv.remove();
}

async function sendMessage() {
    const text = messageInput.value.trim();
    if (!text) return;
    
    if (!apiKey) {
        alert("Please set your API key first.");
        keyModal.style.display = 'flex';
        return;
    }

    addMessage(text, true);
    messageInput.value = '';
    
    // Add to history
    chatHistory.push({
        role: "user",
        parts: [{ text: text }]
    });

    showLoading();

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: chatHistory
            })
        });

        const data = await response.json();
        removeLoading();

        if (response.ok && data.candidates && data.candidates.length > 0) {
            const reply = data.candidates[0].content.parts[0].text;
            addMessage(reply, false);
            
            chatHistory.push({
                role: "model",
                parts: [{ text: reply }]
            });
        } else {
            console.error("API Error Response:", data);
            addMessage(`Error: ${data.error?.message || 'Failed to get a response from the API.'}`, false);
            // Remove the last user message from history on failure
            chatHistory.pop();
        }
    } catch (error) {
        console.error("Fetch Error:", error);
        removeLoading();
        addMessage(`Network Error: ${error.message}. Please check your connection and API key.`, false);
        chatHistory.pop();
    }
}

sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});
