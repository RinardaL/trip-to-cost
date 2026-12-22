/* "Plan B" chat on itinerary pages: alternatives when a stop does not work out. */
(async function () {
  const trip = location.pathname.replace(/^\/+|\.html$|\/+$/g, "");
  try {
    const status = await fetch("/api/chat").then((r) => r.json());
    if (!status.ready) return;
  } catch {
    return; // no backend here (for example a plain file preview)
  }

  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };

  const openButton = el("button", "planb-open", "Plan not working? Ask");
  openButton.type = "button";
  openButton.setAttribute("aria-expanded", "false");

  const panel = el("section", "planb");
  panel.hidden = true;
  panel.setAttribute("aria-label", "Plan B chat");

  const head = el("div", "planb-head");
  const closeButton = el("button", "planb-close", "×");
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Close chat");
  head.append(el("strong", "", "Need a Plan B?"), closeButton);

  const log = el("div", "planb-log");
  log.setAttribute("aria-live", "polite");
  log.append(el("p", "planb-msg is-bot", "Tell me what went wrong and where. I'll suggest something nearby."));

  const chips = el("div", "planb-chips");
  const form = el("form", "planb-form");
  const input = el("input");
  input.type = "text";
  input.maxLength = 400;
  input.placeholder = "What went wrong?";
  input.setAttribute("aria-label", "Your question");
  const sendButton = el("button", "planb-send", "Send");
  sendButton.type = "submit";
  form.append(input, sendButton);

  const note = el("p", "planb-note", "Answers are AI-generated and can be wrong. Check opening hours before you go, and don't share personal details.");
  panel.append(head, log, chips, form, note);
  document.body.append(openButton, panel);

  // Chips that need a place name prefill the box; the others send at once.
  [
    ["Long queue", "The queue is too long at ", false],
    ["It's closed", "It's closed: ", false],
    ["It's raining", "It's raining. What can we do instead today?", true],
    ["Too expensive", "Today's plan is too expensive. What is cheaper nearby?", true],
  ].forEach(([label, text, sendNow]) => {
    const chip = el("button", "planb-chip", label);
    chip.type = "button";
    chip.addEventListener("click", () => {
      if (sendNow) return ask(text);
      input.value = text;
      input.focus();
    });
    chips.append(chip);
  });

  function toggle(open) {
    panel.hidden = !open;
    openButton.hidden = open;
    openButton.setAttribute("aria-expanded", String(open));
    (open ? input : openButton).focus();
  }
  openButton.addEventListener("click", () => toggle(true));
  closeButton.addEventListener("click", () => toggle(false));
  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") toggle(false);
  });

  // [[Place]] in an answer becomes a map link. Everything is added as text, never as HTML.
  function renderReply(node, reply) {
    node.textContent = "";
    reply.split(/\[\[([^\]]+)\]\]/).forEach((part, i) => {
      if (i % 2 === 0) return node.append(part);
      const link = el("a", "", part);
      link.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(part + " " + trip);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      node.append(link);
    });
  }

  const history = [];
  let busy = false;

  async function ask(question) {
    if (busy || !question.trim()) return;
    busy = true;
    sendButton.disabled = true;
    input.value = "";
    log.append(el("p", "planb-msg is-user", question));
    const answer = el("p", "planb-msg is-bot", "Looking for options…");
    log.append(answer);
    log.scrollTop = log.scrollHeight;

    const openDay = Array.from(document.querySelectorAll(".day-item")).findIndex((d) => d.classList.contains("open"));
    const messages = [...history.slice(-6), { role: "user", content: question }];
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trip, day: openDay + 1 || undefined, messages }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      renderReply(answer, data.reply);
      history.push({ role: "user", content: question }, { role: "assistant", content: data.reply });
    } catch (error) {
      answer.textContent = error.message || "Something went wrong. Please try again.";
      input.value = question;
    }
    busy = false;
    sendButton.disabled = false;
    answer.scrollIntoView({ block: "nearest" });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    ask(input.value);
  });
})();
