"use client";
import { useState, useRef } from "react";

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Sans:wght@300;400;500&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0a0a0f; }

  .btn-primary {
    background: #f5c842; color: #0a0a0f; border: none;
    padding: 12px 28px; font-family: 'DM Sans', sans-serif;
    font-size: 14px; font-weight: 500; cursor: pointer;
    border-radius: 4px; transition: all 0.2s; letter-spacing: 0.02em;
  }
  .btn-primary:hover { background: #ffd84a; transform: translateY(-1px); }
  .btn-primary:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }

  .btn-ghost {
    background: transparent; color: #f0ede8;
    border: 1px solid rgba(240,237,232,0.2);
    padding: 10px 22px; font-family: 'DM Sans', sans-serif;
    font-size: 13px; cursor: pointer; border-radius: 4px; transition: all 0.2s;
  }
  .btn-ghost:hover { border-color: rgba(240,237,232,0.5); background: rgba(240,237,232,0.05); }

  .input-url {
    width: 100%; background: rgba(240,237,232,0.06);
    border: 1px solid rgba(240,237,232,0.15); border-radius: 6px;
    padding: 14px 18px; color: #f0ede8;
    font-family: 'DM Sans', sans-serif; font-size: 15px;
    outline: none; transition: border-color 0.2s;
  }
  .input-url:focus { border-color: #f5c842; }
  .input-url::placeholder { color: rgba(240,237,232,0.3); }

  textarea.input-url { resize: vertical; min-height: 120px; }

  .annotation-dot {
    position: absolute; width: 28px; height: 28px; border-radius: 50%;
    background: #f5c842; border: 2px solid #0a0a0f;
    cursor: pointer; display: flex; align-items: center; justify-content: center;
    font-family: 'DM Sans', sans-serif; font-size: 11px; font-weight: 600;
    color: #0a0a0f; transition: all 0.2s; z-index: 100;
    transform: translate(-50%, -50%);
    animation: pulse 2s ease-in-out infinite;
  }
  .annotation-dot:hover, .annotation-dot.active {
    transform: translate(-50%, -50%) scale(1.2);
    box-shadow: 0 0 0 6px rgba(245,200,66,0.3);
  }
  @keyframes pulse {
    0%, 100% { box-shadow: 0 0 0 4px rgba(245,200,66,0.2); }
    50% { box-shadow: 0 0 0 8px rgba(245,200,66,0.1); }
  }

  .tooltip {
    position: fixed; background: #1a1a24;
    border: 1px solid rgba(245,200,66,0.3); border-radius: 8px;
    padding: 14px 18px; max-width: 260px; z-index: 200;
    pointer-events: none; box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    animation: fadeIn 0.15s ease;
  }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; } }

  .tour-panel {
    position: fixed; bottom: 32px; left: 50%; transform: translateX(-50%);
    background: #1a1a24; border: 1px solid rgba(245,200,66,0.3);
    border-radius: 12px; padding: 20px 28px; min-width: 380px; max-width: 480px;
    z-index: 300; box-shadow: 0 16px 48px rgba(0,0,0,0.5);
    animation: slideUp 0.2s ease;
  }
  @keyframes slideUp { from { opacity: 0; transform: translateX(-50%) translateY(12px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }

  .star { cursor: pointer; font-size: 28px; transition: all 0.15s; filter: grayscale(1) opacity(0.4); }
  .star.active { filter: none; transform: scale(1.15); }

  .sidebar-item {
    padding: 10px 12px; border-radius: 6px; cursor: pointer;
    border: 1px solid transparent; transition: all 0.15s;
  }
  .sidebar-item:hover, .sidebar-item.active {
    background: rgba(245,200,66,0.1);
    border-color: rgba(245,200,66,0.25);
  }

  @keyframes spin { to { transform: rotate(360deg); } }
`;

export default function FeedbackPortal() {
  const [url, setUrl] = useState("");
  const [pastedContent, setPastedContent] = useState("");
  const [showPaste, setShowPaste] = useState(false);
  const [step, setStep] = useState("input");
  const [annotations, setAnnotations] = useState([]);
  const [pageTitle, setPageTitle] = useState("");
  const [tourStep, setTourStep] = useState(-1);
  const [hoveredId, setHoveredId] = useState(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [iframeSrc, setIframeSrc] = useState("");

  const analyze = async () => {
    if (!url.trim() && !pastedContent.trim()) return;
    setStep("loading");
    setError("");

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), pastedContent: pastedContent.trim() })
      });

      const data = await res.json();

      if (data.error === "proxy_failed") {
        setStep("input");
        setShowPaste(true);
        setError("Couldn't fetch that URL directly. Paste a short description of your project below instead.");
        return;
      }

      if (!data.annotations?.length) {
        setStep("input");
        setError("Couldn't analyse that. Try a different URL or paste a description.");
        return;
      }

      setAnnotations(data.annotations);
      setPageTitle(data.pageTitle || url);
      if (url) setIframeSrc(url);
      setStep("review");
    } catch (e) {
      setStep("input");
      setError("Something went wrong. Please try again.");
    }
  };

  const activeAnnotation = tourStep >= 0
    ? annotations[tourStep]
    : annotations.find(a => a.id === hoveredId);

  return (
    <>
      <style>{styles}</style>
      <div style={{ fontFamily: "'Instrument Serif', Georgia, serif", minHeight: "100vh", background: "#0a0a0f", color: "#f0ede8" }}>

        {/* INPUT */}
        {step === "input" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: "40px 20px" }}>
            <div style={{ maxWidth: 520, width: "100%", textAlign: "center" }}>
              <div style={{ fontSize: 11, letterSpacing: "0.15em", color: "#f5c842", fontFamily: "'DM Sans'", marginBottom: 20 }}>FOR YOUR EYES ONLY</div>
              <h1 style={{ fontSize: "clamp(36px,6vw,52px)", lineHeight: 1.1, marginBottom: 16, fontWeight: 400 }}>
                Share your work,<br /><em>effortlessly.</em>
              </h1>
              <p style={{ fontFamily: "'DM Sans'", fontSize: 15, color: "rgba(240,237,232,0.55)", lineHeight: 1.7, marginBottom: 40 }}>
                Paste a link to anything you've built. We'll explain every part so he just needs to hover around and react.
              </p>

              <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
                <input
                  className="input-url"
                  placeholder="https://your-project.vercel.app"
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && analyze()}
                />
                <button className="btn-primary" onClick={analyze} style={{ whiteSpace: "nowrap" }}>
                  Analyse →
                </button>
              </div>

              {!showPaste && (
                <button
                  onClick={() => setShowPaste(true)}
                  style={{ background: "none", border: "none", color: "rgba(240,237,232,0.35)", fontFamily: "'DM Sans'", fontSize: 13, cursor: "pointer", textDecoration: "underline" }}
                >
                  URL not working? Paste a description instead
                </button>
              )}

              {showPaste && (
                <div style={{ marginTop: 16, textAlign: "left" }}>
                  <p style={{ fontFamily: "'DM Sans'", fontSize: 12, color: "rgba(240,237,232,0.4)", marginBottom: 8, letterSpacing: "0.08em" }}>
                    OR DESCRIBE YOUR PROJECT
                  </p>
                  <textarea
                    className="input-url"
                    placeholder="e.g. A DeFi dashboard showing whale movements on Hyperliquid. It has a header with live stats, a chart section showing top trades, a table of recent whale wallets, and a filter panel on the left..."
                    value={pastedContent}
                    onChange={e => setPastedContent(e.target.value)}
                  />
                  <button className="btn-primary" onClick={analyze} style={{ marginTop: 10, width: "100%" }}>
                    Analyse Description →
                  </button>
                </div>
              )}

              {error && <p style={{ fontFamily: "'DM Sans'", fontSize: 13, color: "#ff7b7b", marginTop: 14 }}>{error}</p>}

              <p style={{ fontFamily: "'DM Sans'", fontSize: 12, color: "rgba(240,237,232,0.2)", marginTop: 24 }}>
                Works with portfolios, apps, articles, dashboards
              </p>
            </div>
          </div>
        )}

        {/* LOADING */}
        {step === "loading" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", gap: 24 }}>
            <div style={{ width: 48, height: 48, border: "2px solid rgba(245,200,66,0.2)", borderTop: "2px solid #f5c842", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
            <div style={{ textAlign: "center" }}>
              <p style={{ fontFamily: "'DM Sans'", fontSize: 15, color: "rgba(240,237,232,0.6)" }}>Reading the page...</p>
              <p style={{ fontFamily: "'DM Sans'", fontSize: 13, color: "rgba(240,237,232,0.3)", marginTop: 6 }}>AI is figuring out what everything does</p>
            </div>
          </div>
        )}

        {/* REVIEW */}
        {step === "review" && (
          <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
            {/* Sidebar */}
            <div style={{ width: 280, minWidth: 280, background: "#0f0f18", borderRight: "1px solid rgba(240,237,232,0.08)", display: "flex", flexDirection: "column", padding: "24px 20px", gap: 20, overflowY: "auto" }}>
              <div>
                <div style={{ fontSize: 10, letterSpacing: "0.12em", color: "#f5c842", fontFamily: "'DM Sans'", marginBottom: 10 }}>REVIEWING</div>
                <p style={{ fontSize: 16, lineHeight: 1.4 }}>{pageTitle}</p>
              </div>

              <div style={{ height: 1, background: "rgba(240,237,232,0.08)" }} />

              <div>
                <p style={{ fontFamily: "'DM Sans'", fontSize: 11, color: "rgba(240,237,232,0.4)", marginBottom: 14, letterSpacing: "0.08em" }}>SECTIONS</p>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {annotations.map((a, i) => (
                    <div
                      key={a.id}
                      className={`sidebar-item ${hoveredId === a.id || tourStep === i ? "active" : ""}`}
                      onMouseEnter={() => setHoveredId(a.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() => setTourStep(i)}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ width: 20, height: 20, borderRadius: "50%", background: "#f5c842", color: "#0a0a0f", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, fontFamily: "'DM Sans'", flexShrink: 0 }}>{i + 1}</span>
                        <span style={{ fontFamily: "'DM Sans'", fontSize: 13, fontWeight: 500 }}>{a.label}</span>
                      </div>
                      {(hoveredId === a.id || tourStep === i) && (
                        <p style={{ fontFamily: "'DM Sans'", fontSize: 12, color: "rgba(240,237,232,0.55)", marginTop: 6, lineHeight: 1.5 }}>{a.explanation}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
                <button className="btn-primary" onClick={() => setTourStep(0)} style={{ width: "100%" }}>▶ Take a Tour</button>
                <button className="btn-ghost" onClick={() => setStep("feedback")} style={{ width: "100%" }}>Leave Feedback</button>
              </div>
            </div>

            {/* Main area */}
            <div style={{ flex: 1, position: "relative", overflow: "hidden", background: "#111118" }}>
              {iframeSrc ? (
                <iframe
                  src={iframeSrc}
                  style={{ width: "100%", height: "100%", border: "none" }}
                  title="Preview"
                  sandbox="allow-scripts allow-same-origin"
                  onError={() => setIframeSrc("")}
                />
              ) : (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", padding: 40, textAlign: "center" }}>
                  <div>
                    <div style={{ fontSize: 48, marginBottom: 16 }}>📋</div>
                    <p style={{ fontFamily: "'DM Sans'", fontSize: 16, color: "rgba(240,237,232,0.5)", lineHeight: 1.7 }}>
                      Hover over the dots in the sidebar<br />or take a guided tour to explore the sections.
                    </p>
                  </div>
                </div>
              )}

              {/* Dots over iframe */}
              {iframeSrc && annotations.map((a, i) => (
                <div
                  key={a.id}
                  className={`annotation-dot ${hoveredId === a.id || tourStep === i ? "active" : ""}`}
                  style={{ top: a.position?.top || `${15 + i * 12}%`, left: a.position?.left || "50%" }}
                  onMouseEnter={() => setHoveredId(a.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => setTourStep(i)}
                >
                  {i + 1}
                </div>
              ))}

              {/* Hover tooltip */}
              {hoveredId && tourStep === -1 && (() => {
                const a = annotations.find(x => x.id === hoveredId);
                if (!a) return null;
                return (
                  <div className="tooltip" style={{ bottom: 80, right: 24 }}>
                    <p style={{ fontFamily: "'DM Sans'", fontSize: 12, fontWeight: 600, color: "#f5c842", marginBottom: 6 }}>{a.label}</p>
                    <p style={{ fontFamily: "'DM Sans'", fontSize: 13, color: "rgba(240,237,232,0.75)", lineHeight: 1.5 }}>{a.explanation}</p>
                  </div>
                );
              })()}

              {/* Tour panel */}
              {tourStep >= 0 && annotations[tourStep] && (
                <div className="tour-panel">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <span style={{ fontFamily: "'DM Sans'", fontSize: 11, color: "rgba(240,237,232,0.4)", letterSpacing: "0.08em" }}>{tourStep + 1} of {annotations.length}</span>
                    <button onClick={() => setTourStep(-1)} style={{ background: "none", border: "none", color: "rgba(240,237,232,0.4)", cursor: "pointer", fontSize: 18 }}>×</button>
                  </div>
                  <p style={{ fontSize: 18, marginBottom: 8 }}>{annotations[tourStep].label}</p>
                  <p style={{ fontFamily: "'DM Sans'", fontSize: 14, color: "rgba(240,237,232,0.65)", lineHeight: 1.6, marginBottom: 16 }}>{annotations[tourStep].explanation}</p>
                  <div style={{ display: "flex", gap: 10 }}>
                    {tourStep > 0 && <button className="btn-ghost" onClick={() => setTourStep(tourStep - 1)} style={{ flex: 1 }}>← Back</button>}
                    <button className="btn-primary" onClick={() => tourStep === annotations.length - 1 ? setTourStep(-1) : setTourStep(tourStep + 1)} style={{ flex: 1 }}>
                      {tourStep === annotations.length - 1 ? "Done ✓" : "Next →"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* FEEDBACK */}
        {step === "feedback" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: "40px 20px" }}>
            <div style={{ maxWidth: 480, width: "100%" }}>
              <button onClick={() => setStep("review")} style={{ background: "none", border: "none", color: "rgba(240,237,232,0.4)", cursor: "pointer", fontFamily: "'DM Sans'", fontSize: 13, marginBottom: 32, padding: 0 }}>← back to review</button>
              <h2 style={{ fontSize: 36, fontWeight: 400, marginBottom: 8 }}>Your thoughts?</h2>
              <p style={{ fontFamily: "'DM Sans'", fontSize: 14, color: "rgba(240,237,232,0.45)", marginBottom: 40, lineHeight: 1.6 }}>On <em>{pageTitle}</em></p>

              <div style={{ marginBottom: 32 }}>
                <p style={{ fontFamily: "'DM Sans'", fontSize: 12, letterSpacing: "0.08em", color: "rgba(240,237,232,0.4)", marginBottom: 16 }}>OVERALL RATING</p>
                <div style={{ display: "flex", gap: 8 }}>
                  {["😐","🙂","😊","🤩","🔥"].map((emoji, i) => (
                    <span key={i} className={`star ${rating >= i + 1 ? "active" : ""}`} onClick={() => setRating(i + 1)}>{emoji}</span>
                  ))}
                </div>
                {rating > 0 && <p style={{ fontFamily: "'DM Sans'", fontSize: 13, color: "#f5c842", marginTop: 10 }}>{["Not feeling it","Getting there","Looking good!","Love this!","This is 🔥"][rating - 1]}</p>}
              </div>

              <div style={{ marginBottom: 32 }}>
                <p style={{ fontFamily: "'DM Sans'", fontSize: 12, letterSpacing: "0.08em", color: "rgba(240,237,232,0.4)", marginBottom: 12 }}>COMMENTS</p>
                <textarea className="input-url" placeholder="What do you think? Any suggestions? Be honest 😊" value={comment} onChange={e => setComment(e.target.value)} />
              </div>

              <button className="btn-primary" onClick={() => setStep("done")} disabled={rating === 0} style={{ width: "100%", padding: 14 }}>
                Send Feedback →
              </button>
            </div>
          </div>
        )}

        {/* DONE */}
        {step === "done" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", textAlign: "center", padding: 40 }}>
            <div style={{ fontSize: 64, marginBottom: 24 }}>{["😐","🙂","😊","🤩","🔥"][rating - 1]}</div>
            <h2 style={{ fontSize: 40, fontWeight: 400, marginBottom: 12 }}>Feedback sent!</h2>
            <p style={{ fontFamily: "'DM Sans'", fontSize: 15, color: "rgba(240,237,232,0.5)", maxWidth: 360, lineHeight: 1.7, marginBottom: 40 }}>
              {comment ? `"${comment}"` : "Thanks for taking a look 💛"}
            </p>
            <button className="btn-ghost" onClick={() => { setStep("input"); setUrl(""); setAnnotations([]); setRating(0); setComment(""); setPastedContent(""); setIframeSrc(""); }}>
              Review another project
            </button>
          </div>
        )}
      </div>
    </>
  );
}
