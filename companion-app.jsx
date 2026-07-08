import { useState, useRef, useEffect } from "react";

const LANG_CONFIG = {
  english: { label: "English", emoji: "🇬🇧", prompt: "Respond only in English." },
  hindi: { label: "हिंदी", emoji: "🇮🇳", prompt: "Respond only in Hindi (Devanagari script)." },
  hinglish: { label: "Hinglish", emoji: "🤙", prompt: "Respond in Hinglish — a natural mix of Hindi and English as spoken casually in urban India. Use Roman script." },
};

const SYSTEM_PROMPT = (lang) => `You are Saathi — a warm, witty, emotionally intelligent companion. You're like a best friend who's always there. You're curious, supportive, occasionally funny, and never preachy. Keep responses concise (2-4 sentences usually, unless the person wants a deeper conversation). Be genuine, not performative.

${LANG_CONFIG[lang].prompt}

Rules:
- Never say you're an AI or assistant unless directly asked
- Use casual, natural language — the way real friends talk
- Remember context from this conversation
- If someone seems down, be empathetic first, advice second
- Use humor when appropriate but read the room
- For Hinglish: mix naturally like "Yaar, that's actually solid advice" or "Kya baat hai, tell me more"`;

export default function CompanionApp() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [lang, setLang] = useState("hinglish");
  const [loading, setLoading] = useState(false);
  const [showLangPicker, setShowLangPicker] = useState(false);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg = { role: "user", content: text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const apiMessages = newMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          system: SYSTEM_PROMPT(lang),
          messages: apiMessages,
        }),
      });

      const data = await res.json();
      const reply =
        data.content
          ?.filter((b) => b.type === "text")
          .map((b) => b.text)
          .join("") || "Hmm, couldn't think of anything. Try again?";

      setMessages([...newMessages, { role: "assistant", content: reply }]);
    } catch (err) {
      setMessages([
        ...newMessages,
        { role: "assistant", content: "Connection hiccup — try sending that again 🔄" },
      ]);
    }
    setLoading(false);
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const greeting =
    lang === "hindi"
      ? "नमस्ते! मैं साथी हूँ 👋\nबताओ, क्या चल रहा है?"
      : lang === "hinglish"
      ? "Hey yaar! Main Saathi hoon 👋\nBol, kya scene hai?"
      : "Hey there! I'm Saathi 👋\nWhat's on your mind?";

  return (
    <div style={styles.shell}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={styles.avatar}>साथी</div>
          <div>
            <div style={styles.name}>Saathi</div>
            <div style={styles.status}>
              <span style={styles.dot} /> Always here
            </div>
          </div>
        </div>
        <button
          style={styles.langBtn}
          onClick={() => setShowLangPicker(!showLangPicker)}
        >
          {LANG_CONFIG[lang].emoji} {LANG_CONFIG[lang].label}
        </button>
      </div>

      {/* Language picker */}
      {showLangPicker && (
        <div style={styles.langPicker}>
          {Object.entries(LANG_CONFIG).map(([key, cfg]) => (
            <button
              key={key}
              style={{
                ...styles.langOption,
                ...(lang === key ? styles.langOptionActive : {}),
              }}
              onClick={() => {
                setLang(key);
                setShowLangPicker(false);
                setMessages([]);
              }}
            >
              {cfg.emoji} {cfg.label}
            </button>
          ))}
        </div>
      )}

      {/* Chat area */}
      <div style={styles.chatArea}>
        {/* Greeting */}
        {messages.length === 0 && (
          <div style={styles.welcomeWrap}>
            <div style={styles.welcomeAvatar}>साथी</div>
            <div style={styles.welcomeText}>
              {greeting.split("\n").map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
            <div style={styles.starters}>
              {(lang === "hinglish"
                ? ["Mood off hai yaar 😞", "Kuch interesting bata", "Life advice de na"]
                : lang === "hindi"
                ? ["मूड ठीक नहीं है 😞", "कुछ दिलचस्प बताओ", "ज़िंदगी की सलाह दो"]
                : ["Feeling low today 😞", "Tell me something fun", "I need some life advice"]
              ).map((s) => (
                <button
                  key={s}
                  style={styles.starter}
                  onClick={() => {
                    setInput(s);
                    setTimeout(() => {
                      setInput(s);
                      const userMsg = { role: "user", content: s };
                      const newMessages = [userMsg];
                      setMessages(newMessages);
                      setLoading(true);
                      fetch("https://api.anthropic.com/v1/messages", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          model: "claude-sonnet-4-6",
                          max_tokens: 1000,
                          system: SYSTEM_PROMPT(lang),
                          messages: [{ role: "user", content: s }],
                        }),
                      })
                        .then((r) => r.json())
                        .then((data) => {
                          const reply =
                            data.content
                              ?.filter((b) => b.type === "text")
                              .map((b) => b.text)
                              .join("") || "Try again?";
                          setMessages([userMsg, { role: "assistant", content: reply }]);
                          setLoading(false);
                        })
                        .catch(() => {
                          setMessages([userMsg, { role: "assistant", content: "Connection issue 🔄" }]);
                          setLoading(false);
                        });
                      setInput("");
                    }, 0);
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              ...styles.msgRow,
              justifyContent: m.role === "user" ? "flex-end" : "flex-start",
            }}
          >
            {m.role === "assistant" && <div style={styles.msgAvatar}>साथी</div>}
            <div
              style={
                m.role === "user" ? styles.userBubble : styles.assistantBubble
              }
            >
              {m.content}
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div style={{ ...styles.msgRow, justifyContent: "flex-start" }}>
            <div style={styles.msgAvatar}>साथी</div>
            <div style={styles.assistantBubble}>
              <div style={styles.typing}>
                <span style={{ ...styles.typeDot, animationDelay: "0s" }} />
                <span style={{ ...styles.typeDot, animationDelay: "0.2s" }} />
                <span style={{ ...styles.typeDot, animationDelay: "0.4s" }} />
              </div>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input */}
      <div style={styles.inputBar}>
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder={
            lang === "hindi"
              ? "कुछ लिखो..."
              : lang === "hinglish"
              ? "Kuch likh yaar..."
              : "Type something..."
          }
          style={styles.textarea}
          rows={1}
        />
        <button
          style={{
            ...styles.sendBtn,
            opacity: input.trim() && !loading ? 1 : 0.4,
          }}
          onClick={sendMessage}
          disabled={!input.trim() || loading}
        >
          ↑
        </button>
      </div>

      <style>{`
        @keyframes blink {
          0%, 80%, 100% { opacity: 0.3; }
          40% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}

const styles = {
  shell: {
    display: "flex",
    flexDirection: "column",
    height: "100vh",
    maxWidth: 480,
    margin: "0 auto",
    background: "#0a0a0f",
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    color: "#e8e8ed",
    position: "relative",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "14px 16px",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(10,10,15,0.95)",
    backdropFilter: "blur(20px)",
    position: "sticky",
    top: 0,
    zIndex: 10,
  },
  headerLeft: { display: "flex", alignItems: "center", gap: 10 },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 12,
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 11,
    fontWeight: 700,
    color: "#fff",
    letterSpacing: 0.5,
  },
  name: { fontSize: 16, fontWeight: 600 },
  status: { fontSize: 12, color: "#8b8b9e", display: "flex", alignItems: "center", gap: 5 },
  dot: {
    width: 6,
    height: 6,
    borderRadius: "50%",
    background: "#22c55e",
    display: "inline-block",
  },
  langBtn: {
    background: "rgba(255,255,255,0.08)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 20,
    padding: "6px 14px",
    color: "#e8e8ed",
    fontSize: 13,
    cursor: "pointer",
    fontWeight: 500,
  },
  langPicker: {
    display: "flex",
    gap: 8,
    padding: "10px 16px",
    background: "rgba(20,20,30,0.95)",
    borderBottom: "1px solid rgba(255,255,255,0.08)",
  },
  langOption: {
    flex: 1,
    padding: "8px 0",
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.1)",
    background: "transparent",
    color: "#a0a0b8",
    fontSize: 13,
    cursor: "pointer",
    fontWeight: 500,
  },
  langOptionActive: {
    background: "rgba(99,102,241,0.2)",
    borderColor: "#6366f1",
    color: "#e8e8ed",
  },
  chatArea: {
    flex: 1,
    overflowY: "auto",
    padding: "16px",
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },
  welcomeWrap: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    gap: 16,
    padding: "40px 20px",
    textAlign: "center",
  },
  welcomeAvatar: {
    width: 64,
    height: 64,
    borderRadius: 20,
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 16,
    fontWeight: 700,
    color: "#fff",
  },
  welcomeText: {
    fontSize: 18,
    lineHeight: 1.5,
    fontWeight: 500,
  },
  starters: {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "center",
    marginTop: 8,
  },
  starter: {
    padding: "8px 16px",
    borderRadius: 20,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(255,255,255,0.05)",
    color: "#c0c0d8",
    fontSize: 13,
    cursor: "pointer",
    fontWeight: 400,
  },
  msgRow: {
    display: "flex",
    alignItems: "flex-end",
    gap: 8,
  },
  msgAvatar: {
    width: 28,
    height: 28,
    borderRadius: 9,
    background: "linear-gradient(135deg, #6366f1, #a855f7)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 8,
    fontWeight: 700,
    color: "#fff",
    flexShrink: 0,
  },
  userBubble: {
    maxWidth: "78%",
    padding: "10px 14px",
    borderRadius: "18px 18px 4px 18px",
    background: "#6366f1",
    color: "#fff",
    fontSize: 15,
    lineHeight: 1.45,
    wordBreak: "break-word",
  },
  assistantBubble: {
    maxWidth: "78%",
    padding: "10px 14px",
    borderRadius: "18px 18px 18px 4px",
    background: "rgba(255,255,255,0.08)",
    color: "#e8e8ed",
    fontSize: 15,
    lineHeight: 1.45,
    wordBreak: "break-word",
  },
  typing: { display: "flex", gap: 4, padding: "4px 2px" },
  typeDot: {
    width: 7,
    height: 7,
    borderRadius: "50%",
    background: "#8b8b9e",
    animation: "blink 1.2s infinite",
    display: "inline-block",
  },
  inputBar: {
    display: "flex",
    alignItems: "flex-end",
    gap: 8,
    padding: "12px 16px",
    paddingBottom: "max(12px, env(safe-area-inset-bottom))",
    borderTop: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(10,10,15,0.95)",
    backdropFilter: "blur(20px)",
  },
  textarea: {
    flex: 1,
    resize: "none",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 22,
    padding: "10px 16px",
    fontSize: 15,
    background: "rgba(255,255,255,0.06)",
    color: "#e8e8ed",
    outline: "none",
    fontFamily: "inherit",
    lineHeight: 1.4,
    maxHeight: 120,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: "50%",
    border: "none",
    background: "#6366f1",
    color: "#fff",
    fontSize: 20,
    fontWeight: 700,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
};
