/**
 * Bookish Talents — Private Messaging (Author <-> Creator)
 */
const BT_MESSAGING = {
  conversations: [],
  activeConversationId: null,

  openStartModal({ creatorId, creatorName, relatedItemType, relatedItemId, relatedTitle }) {
    const session = BT_API.getSession();
    if (!session) {
      const ret = encodeURIComponent(window.location.href);
      window.location.href = `login.html?redirect=${ret}`;
      return;
    }
    if (session.role !== "Author") {
      BT_UI.toast("Only registered Authors can initiate new creator conversations.");
      return;
    }

    let modal = document.getElementById("bt-start-msg-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "bt-start-msg-modal";
      modal.className = "modal-backdrop";
      document.body.appendChild(modal);
    }

    modal.innerHTML = `
      <div class="modal-box">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
          <h3 style="margin:0;">Message ${BT_UI.escapeHtml(creatorName)}</h3>
          <button type="button" class="btn btn-sm btn-white" id="close-msg-modal">Close</button>
        </div>
        <p style="font-size:0.9rem;">Regarding: <strong>${BT_UI.escapeHtml(relatedTitle)}</strong></p>
        <form id="start-conversation-form">
          <div class="form-group">
            <label>Your Message</label>
            <textarea class="form-control" name="messageText" rows="5" required placeholder="Introduce your book project, timeline, or enquiry..."></textarea>
          </div>
          <button type="submit" class="btn btn-pink">Send Message</button>
        </form>
      </div>
    `;
    modal.classList.add("open");

    document.getElementById("close-msg-modal").addEventListener("click", () => modal.classList.remove("open"));
    document.getElementById("start-conversation-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const messageText = e.target.querySelector("[name='messageText']").value.trim();
      try {
        await BT_API.request("startConversation", {
          creatorId,
          relatedItemType,
          relatedItemId,
          messageText
        });
        modal.classList.remove("open");
        BT_UI.toast("Message sent! View replies in My Messages.");
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  async initDashboardPane(containerId) {
    const root = document.getElementById(containerId);
    if (!root) return;

    root.innerHTML = `
      <div class="messaging-layout">
        <div class="conversation-list" id="bt-conv-list"><div style="padding:1rem;">Loading conversations...</div></div>
        <div class="chat-pane">
          <div class="chat-header" id="bt-chat-header">Select a conversation</div>
          <div class="chat-messages" id="bt-chat-messages">
            <div class="empty-state" style="margin:auto;"><p>Choose a thread on the left to read and reply.</p></div>
          </div>
          <form class="chat-compose" id="bt-chat-compose" style="display:none;">
            <input type="text" class="form-control" name="messageText" placeholder="Write a reply..." required />
            <button type="submit" class="btn btn-pink">Send</button>
          </form>
        </div>
      </div>
    `;

    try {
      const data = await BT_API.request("getConversations", {});
      this.conversations = data.conversations || [];
      this.renderConversationList();
    } catch (err) {
      document.getElementById("bt-conv-list").innerHTML = `<div style="padding:1rem;">${BT_UI.escapeHtml(err.message)}</div>`;
    }

    document.getElementById("bt-chat-compose").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!this.activeConversationId) return;
      const input = e.target.querySelector("[name='messageText']");
      const text = input.value.trim();
      if (!text) return;
      try {
        await BT_API.request("sendMessage", { conversationId: this.activeConversationId, messageText: text });
        input.value = "";
        await this.openConversation(this.activeConversationId);
      } catch (err) {
        BT_UI.toast(err.message);
      }
    });
  },

  renderConversationList() {
    const listEl = document.getElementById("bt-conv-list");
    if (!this.conversations.length) {
      listEl.innerHTML = `<div style="padding:1.25rem;">No conversations yet.</div>`;
      return;
    }
    listEl.innerHTML = this.conversations.map((c) => `
      <div class="conversation-item ${c.ConversationID === this.activeConversationId ? 'active' : ''}" data-conv-id="${BT_UI.escapeHtml(c.ConversationID)}">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>${BT_UI.escapeHtml(c.CounterpartyName || "Member")}</strong>
          ${c.UnreadCount > 0 ? `<span class="sticker-tag sticker-pink">${c.UnreadCount} new</span>` : ""}
        </div>
        <div style="font-size:0.8rem; color:var(--color-charcoal-soft);">${BT_UI.escapeHtml(c.RelatedItemType || "General")} &bull; ${BT_UI.formatDate(c.LastMessageAt)}</div>
        <div style="font-size:0.84rem; margin-top:0.25rem;">${BT_UI.escapeHtml((c.LastPreview || "").slice(0, 55))}</div>
      </div>
    `).join("");

    listEl.querySelectorAll(".conversation-item").forEach((el) => {
      el.addEventListener("click", () => this.openConversation(el.dataset.convId));
    });
  },

  async openConversation(conversationId) {
    this.activeConversationId = conversationId;
    this.renderConversationList();
    const session = BT_API.getSession();
    const msgsEl = document.getElementById("bt-chat-messages");
    const headerEl = document.getElementById("bt-chat-header");
    const composeEl = document.getElementById("bt-chat-compose");

    try {
      const data = await BT_API.request("getMessages", { conversationId });
      await BT_API.request("markMessagesRead", { conversationId });
      const conv = this.conversations.find((c) => c.ConversationID === conversationId);
      headerEl.textContent = conv ? `Conversation with ${conv.CounterpartyName} (${conv.RelatedItemType})` : "Conversation";
      composeEl.style.display = "flex";

      const messages = data.messages || [];
      msgsEl.innerHTML = messages.map((m) => {
        const isMine = m.SenderID === session.userId;
        return `
          <div class="msg-bubble ${isMine ? 'mine' : 'theirs'}">
            <div>${BT_UI.escapeHtml(m.MessageText)}</div>
            <div style="font-size:0.74rem; opacity:0.75; margin-top:0.35rem; display:flex; justify-content:space-between; gap:0.75rem;">
              <span>${BT_UI.formatDate(m.Timestamp)}</span>
              ${!isMine ? `<button type="button" style="background:none;border:none;text-decoration:underline;cursor:pointer;font-size:0.74rem;" onclick="BT_MESSAGING.reportMsg('${BT_UI.escapeHtml(m.MessageID)}')">Report</button>` : ""}
            </div>
          </div>
        `;
      }).join("");
      msgsEl.scrollTop = msgsEl.scrollHeight;
    } catch (err) {
      msgsEl.innerHTML = `<p>${BT_UI.escapeHtml(err.message)}</p>`;
    }
  },

  async reportMsg(messageId) {
    const reason = prompt("Please describe why you are reporting this message:");
    if (!reason) return;
    try {
      await BT_API.request("reportMessage", { messageId, reason });
      BT_UI.toast("Message reported to Bookish Talents moderators.");
    } catch (err) {
      BT_UI.toast(err.message);
    }
  }
};
