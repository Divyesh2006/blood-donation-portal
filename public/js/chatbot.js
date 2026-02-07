// Lightweight chatbot client that forwards messages to server /api/chat
(function(){
  class SimpleChatbot {
    constructor() {
      this.userType = this.detectUserType();
      this.init();
    }

    detectUserType() {
      const url = window.location.href;
      if (url.includes('donor-dashboard')) return 'donor';
      if (url.includes('hospital-dashboard')) return 'hospital';
      if (url.includes('bloodbank-dashboard')) return 'bloodbank';
      if (url.includes('admin-dashboard')) return 'admin';
      return 'general';
    }

    init() {
      // build UI
      const html = `
        <div id="chbot" class="chbot-container">
          <div class="chbot-toggle" id="chbotToggle">💬 Chat</div>
          <div class="chbot-panel" id="chbotPanel" style="display:none;">
            <div class="chbot-header">
              <span>🩸 Blood Donation Assistant</span>
              <button id="chbotClose">×</button>
            </div>
            <div class="chbot-messages" id="chbotMessages"></div>
            <div class="chbot-input">
              <input id="chbotInput" placeholder="Ask me anything..." />
              <button id="chbotSend">Send</button>
            </div>
          </div>
        </div>
      `;

      document.body.insertAdjacentHTML('beforeend', html);
      this.cache();
      this.bind();
      this.postSystemMessage("Hi! Ask me about eligibility, camps, certificates, inventory, or any donation question.");
    }

    cache() {
      this.panel = document.getElementById('chbotPanel');
      this.toggle = document.getElementById('chbotToggle');
      this.closeBtn = document.getElementById('chbotClose');
      this.messages = document.getElementById('chbotMessages');
      this.input = document.getElementById('chbotInput');
      this.sendBtn = document.getElementById('chbotSend');
    }

    bind() {
      this.toggle.addEventListener('click', () => { 
        this.panel.style.display = 'block'; 
        this.toggle.style.display = 'none'; 
        this.input.focus(); 
      });
      this.closeBtn.addEventListener('click', () => { 
        this.panel.style.display = 'none'; 
        this.toggle.style.display = 'block'; 
      });
      this.sendBtn.addEventListener('click', () => this.handleSend());
      this.input.addEventListener('keypress', (e) => { 
        if (e.key === 'Enter') this.handleSend(); 
      });
    }

    appendMessage(from, text) {
      const el = document.createElement('div');
      el.className = 'chbot-msg ' + (from === 'user' ? 'user' : 'bot');
      el.innerText = text;
      this.messages.appendChild(el);
      this.messages.scrollTop = this.messages.scrollHeight;
    }

    postSystemMessage(text) { 
      this.appendMessage('bot', text); 
    }

    async handleSend() {
      const text = this.input.value.trim();
      if (!text) return;
      this.appendMessage('user', text);
      this.input.value = '';

      // show typing
      const typing = document.createElement('div');
      typing.className = 'chbot-msg bot typing';
      typing.innerText = '…';
      this.messages.appendChild(typing);
      this.messages.scrollTop = this.messages.scrollHeight;

      try {
        const payload = { message: text, userType: this.userType };
        const res = await fetch('/api/chat', {
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' }, 
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        typing.remove();
        if (data && data.success && data.reply) {
          this.appendMessage('bot', data.reply);
        } else if (data && data.message) {
          this.appendMessage('bot', 'Error: ' + data.message);
        } else {
          this.appendMessage('bot', 'Sorry, I could not get a reply.');
        }
      } catch (err) {
        typing.remove();
        console.error('Chat error', err);
        this.appendMessage('bot', 'Chat service unavailable. Please try again.');
      }
    }
  }

  // Initialize when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => new SimpleChatbot());
  } else {
    new SimpleChatbot();
  }
})();
