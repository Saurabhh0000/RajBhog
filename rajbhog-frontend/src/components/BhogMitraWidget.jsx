import { Fragment, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { sendChatMessage } from "../api/public/chatbotApi";
import { ADMIN_BASE } from "../routes/adminPath";
import "../styles/BhogMitra.css";

const QUICK_PROMPTS = [
  "Store timings?",
  "Recent payments",
  "Refund process",
  "Active offers & coupons",
  "Track my order",
  "Delivery area",
  "Ghee price",
];

const INITIAL_MESSAGE = {
  id: "welcome",
  sender: "bot",
  text: "Namaste! I'm **BhogMitra**, your RAJBHOG assistant.\nAsk me about **product prices**, **store timings**, **active coupons**, **delivery**, **returns**, or **your orders**!",
  actions: [],
  products: [],
};

function renderFormattedText(text) {
  const lines = String(text || "").split("\n");
  return lines.map((line, lIdx) => {
    const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
    return (
      <Fragment key={lIdx}>
        {tokens.map((tok, tIdx) => {
          if (tok.startsWith("**") && tok.endsWith("**")) {
            return <strong key={tIdx}>{tok.slice(2, -2)}</strong>;
          }
          if (tok.startsWith("`") && tok.endsWith("`")) {
            return <code key={tIdx} className="rbm-code">{tok.slice(1, -1)}</code>;
          }
          if (tok.startsWith("*") && tok.endsWith("*") && tok.length > 2) {
            return <em key={tIdx}>{tok.slice(1, -1)}</em>;
          }
          return <Fragment key={tIdx}>{tok}</Fragment>;
        })}
        {lIdx < lines.length - 1 && <br />}
      </Fragment>
    );
  });
}

export default function BhogMitraWidget() {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const endRef = useRef(null);

  const isStaffRoute =
    location.pathname.startsWith(ADMIN_BASE) ||
    location.pathname.startsWith("/delivery");

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open, sending]);

  if (isStaffRoute) return null;

  const isCustomerPortal = location.pathname.startsWith("/user");

  const handleSend = async (rawText) => {
    const text = (rawText ?? input).trim();
    if (!text || sending) return;

    const userMsg = {
      id: `u_${Date.now()}`,
      sender: "user",
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    if (rawText === undefined) setInput("");
    setSending(true);

    try {
      const data = await sendChatMessage(text);
      setMessages((prev) => [
        ...prev,
        {
          id: `b_${Date.now()}`,
          sender: "bot",
          text: data?.reply || "I'm here to help! Please try asking again.",
          actions: Array.isArray(data?.actions) ? data.actions : [],
          products: Array.isArray(data?.products) ? data.products : [],
        },
      ]);
    } catch (err) {
      const errMsg =
        err?.response?.status === 429
          ? "You're sending messages a bit fast — please wait a few seconds and try again."
          : "I'm having trouble connecting right now. Please try again or visit Contact Us.";
      setMessages((prev) => [
        ...prev,
        {
          id: `b_err_${Date.now()}`,
          sender: "bot",
          text: errMsg,
          actions: [{ label: "Contact Support", path: isCustomerPortal ? "/user/support" : "/contact" }],
          products: [],
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleActionClick = (path) => {
    if (!path) return;
    setOpen(false);
    if (path.startsWith("/#")) {
      navigate("/");
      setTimeout(() => {
        const el = document.getElementById(path.slice(2));
        el?.scrollIntoView({ behavior: "smooth" });
      }, 150);
      return;
    }
    navigate(path);
  };

  const handleReset = () => {
    setMessages([INITIAL_MESSAGE]);
  };

  return (
    <div className="rbm-root">
      {open && (
        <section
          className="rbm-window"
          role="dialog"
          aria-label="BhogMitra RAJBHOG Assistant"
        >
          {/* HEADER */}
          <header className="rbm-header">
            <div className="rbm-header-left">
              <span className="rbm-avatar" aria-hidden="true">
                <Bot size={20} />
              </span>
              <div>
                <div className="rbm-title-row">
                  <strong>BhogMitra</strong>
                  <span className="rbm-status-dot" aria-hidden="true" />
                </div>
                <span className="rbm-subtitle">RAJBHOG Smart Assistant</span>
              </div>
            </div>

            <div className="rbm-header-actions">
              <button
                type="button"
                className="rbm-icon-btn"
                onClick={handleReset}
                title="Clear chat"
                aria-label="Reset conversation"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                className="rbm-icon-btn"
                onClick={() => setOpen(false)}
                title="Close"
                aria-label="Close BhogMitra"
              >
                <X size={17} />
              </button>
            </div>
          </header>

          {/* MESSAGES */}
          <div className="rbm-messages">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rbm-msg-row ${m.sender === "user" ? "is-user" : "is-bot"}`}
              >
                <div className="rbm-bubble">
                  <div className="rbm-bubble-text">{renderFormattedText(m.text)}</div>

                  {Array.isArray(m.products) && m.products.length > 0 && (
                    <div className="rbm-products">
                      {m.products.map((p) => (
                        <button
                          key={p.slug}
                          type="button"
                          className="rbm-product-chip"
                          onClick={() =>
                            handleActionClick(
                              isCustomerPortal
                                ? `/user/product/${p.slug}`
                                : `/product/${p.slug}`
                            )
                          }
                        >
                          <div className="rbm-product-info">
                            <strong>{p.name}</strong>
                            <span>
                              {p.unit}
                              {p.price != null ? ` · ₹${p.price}` : ""}
                              {p.inStock ? "" : " · Out of stock"}
                            </span>
                          </div>
                          <ArrowRight size={14} />
                        </button>
                      ))}
                    </div>
                  )}

                  {Array.isArray(m.actions) && m.actions.length > 0 && (
                    <div className="rbm-actions">
                      {m.actions.map((a) => (
                        <button
                          key={a.label + a.path}
                          type="button"
                          className="rbm-action-btn"
                          onClick={() => handleActionClick(a.path)}
                        >
                          <span>{a.label}</span>
                          <ArrowRight size={12} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="rbm-msg-row is-bot">
                <div className="rbm-bubble rbm-typing" aria-label="BhogMitra is typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* QUICK PROMPTS */}
          <div className="rbm-chips" aria-label="Suggested questions">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                className="rbm-chip"
                onClick={() => handleSend(q)}
                disabled={sending}
              >
                <Sparkles size={11} aria-hidden="true" />
                <span>{q}</span>
              </button>
            ))}
          </div>

          {/* INPUT */}
          <form
            className="rbm-input-bar"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
          >
            <input
              type="text"
              placeholder="Ask BhogMitra anything…"
              maxLength={500}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              aria-label="Ask BhogMitra"
            />
            <button
              type="submit"
              className="rbm-send-btn"
              disabled={!input.trim() || sending}
              aria-label="Send message"
            >
              <Send size={16} />
            </button>
          </form>
        </section>
      )}

      {/* FLOATING LAUNCHER */}
      <button
        type="button"
        className={`rbm-launcher ${open ? "is-open" : ""}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Close BhogMitra chat" : "Chat with BhogMitra"}
      >
        {open ? (
          <X size={20} />
        ) : (
          <>
            <MessageCircle size={19} />
            <span className="rbm-launcher-label">Ask BhogMitra</span>
          </>
        )}
      </button>
    </div>
  );
}
