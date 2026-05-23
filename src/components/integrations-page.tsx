"use client";
import React, { useState } from "react";
import { ICON } from "./icons";
import { Pill, Card, Button, SegmentedControl } from "./primitives";
import { INTEGRATIONS as INITIAL_INTEGRATIONS, type Integration } from "@/lib/data";

export const IntegrationsPage = () => {
  const [integrations, setIntegrations] = useState<Integration[]>(INITIAL_INTEGRATIONS);
  const [configuring, setConfiguring] = useState<Integration | null>(null);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");

  const filtered = integrations.filter(i => {
    if (search && !i.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (tab === "connected" && !i.connected) return false;
    if (tab === "available" && i.connected) return false;
    return true;
  });

  const connectedCount = integrations.filter(i => i.connected).length;

  const grouped = filtered.reduce<Record<string, Integration[]>>((acc, i) => {
    (acc[i.category] = acc[i.category] || []).push(i);
    return acc;
  }, {});

  const confirmConnect = () => {
    if (configuring) {
      setIntegrations(prev => prev.map(i => i.id === configuring.id ? { ...i, connected: true, status: "Syncing", volume: "Just connected" } : i));
      setConfiguring(null);
    }
  };

  return (
    <div style={{ padding: "24px 32px 80px", maxWidth: 1480, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, margin: "0 0 4px", letterSpacing: -0.3 }}>Integrations</h1>
          <div style={{ fontSize: 13, color: "#78716c" }}>
            {connectedCount} of {integrations.length} sources connected · the more channels, the sharper the signal
          </div>
        </div>
        <Button variant="primary" icon={ICON.plus}>Request integration</Button>
      </div>

      <Card padding={20} style={{ marginBottom: 20 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 20 }}>
          <CoverageStat label="Sources connected" value={`${connectedCount}/${integrations.length}`} pct={(connectedCount / integrations.length) * 100} />
          <CoverageStat label="Signals in last 30d" value="18,924" hint="across all sources" />
          <CoverageStat label="Routes configured" value="6" hint="Jira, Slack, Linear" />
          <CoverageStat label="Last sync" value="38s ago" tone="ok" />
        </div>
      </Card>

      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <SegmentedControl value={tab} onChange={setTab} options={[
          { id: "all", label: `All (${integrations.length})` },
          { id: "connected", label: `Connected (${connectedCount})` },
          { id: "available", label: `Available (${integrations.length - connectedCount})` },
        ]} />
        <div style={{
          flex: 1, display: "flex", alignItems: "center", gap: 8,
          padding: "6px 10px", background: "white", border: "1px solid var(--border)", borderRadius: 7,
        }}>
          <span style={{ color: "#a8a29e" }}>{ICON.search}</span>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find an integration..."
            style={{ flex: 1, border: "none", outline: "none", fontFamily: "inherit", fontSize: 13, background: "transparent" }}
          />
        </div>
      </div>

      {Object.entries(grouped).map(([cat, items]) => (
        <div key={cat} style={{ marginBottom: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, paddingBottom: 6 }}>
            <h3 style={{ fontSize: 12, fontWeight: 600, color: "#78716c", margin: 0, textTransform: "uppercase", letterSpacing: 0.5 }}>{cat}</h3>
            <span style={{ height: 1, flex: 1, background: "var(--border)" }} />
            <span style={{ fontSize: 11, color: "#a8a29e", fontFamily: "var(--mono)" }}>{items.length}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 10 }}>
            {items.map(i => (
              <IntegrationCard key={i.id} integration={i} onConnect={() => setConfiguring(i)} />
            ))}
          </div>
        </div>
      ))}

      {configuring && <ConnectModal integration={configuring} onClose={() => setConfiguring(null)} onConfirm={confirmConnect} />}
    </div>
  );
};

const CoverageStat = ({ label, value, pct, hint, tone }: { label: string; value: string; pct?: number; hint?: string; tone?: string }) => (
  <div>
    <div style={{ fontSize: 11.5, color: "#78716c", marginBottom: 6 }}>{label}</div>
    <div style={{
      fontSize: 22, fontWeight: 600, color: tone === "ok" ? "#15803d" : "#0c0a09",
      letterSpacing: -0.3, fontFeatureSettings: '"tnum"', display: "flex", alignItems: "center", gap: 6,
    }}>
      {tone === "ok" && <span style={{ width: 7, height: 7, borderRadius: 99, background: "#16a34a", boxShadow: "0 0 0 3px #16a34a22" }} />}
      {value}
    </div>
    {pct != null && (
      <div style={{ height: 4, background: "#f5f5f4", borderRadius: 99, marginTop: 8, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: "#0c0a09", borderRadius: 99 }} />
      </div>
    )}
    {hint && <div style={{ fontSize: 11.5, color: "#a8a29e", marginTop: 6 }}>{hint}</div>}
  </div>
);

const IntegrationCard = ({ integration, onConnect }: { integration: Integration; onConnect: () => void }) => (
  <div style={{
    background: "white", border: "1px solid var(--border)", borderRadius: 10, padding: 14, transition: "border-color .12s, transform .12s",
  }} className="vx-card-h">
    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: integration.connected ? 12 : 14 }}>
      <span style={{
        width: 36, height: 36, borderRadius: 8, background: integration.connected ? "#f5f5f4" : "#fafaf9",
        border: "1px solid var(--border)", color: "#0c0a09", display: "inline-flex", alignItems: "center", justifyContent: "center",
        fontWeight: 600, fontSize: 13.5, fontFamily: integration.logo.length === 1 ? "var(--mono)" : "inherit",
      }}>{integration.logo}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: "#0c0a09" }}>{integration.name}</div>
        <div style={{ fontSize: 11.5, color: "#78716c" }}>{integration.category}</div>
      </div>
      {integration.connected && (
        <Pill tone="success" style={{ flexShrink: 0 }}>
          <span style={{ width: 5, height: 5, borderRadius: 99, background: "#16a34a", marginRight: 2 }} />Connected
        </Pill>
      )}
    </div>
    {integration.connected ? (
      <>
        <div style={{
          padding: "8px 10px", background: "#fafaf9", border: "1px solid var(--border)", borderRadius: 7,
          fontSize: 11.5, color: "#57534e", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8,
        }}>
          <span style={{ fontFamily: "var(--mono)" }}>{integration.volume}</span>
          <span style={{ fontSize: 11, color: "#16a34a", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <span style={{ width: 5, height: 5, borderRadius: 99, background: "#16a34a", animation: "vx-pulse 2s infinite" }} />
            {integration.status}
          </span>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <Button size="sm" variant="ghost" style={{ flex: 1 }}>Configure</Button>
          <Button size="sm" variant="ghost">Disconnect</Button>
        </div>
      </>
    ) : (
      <div>
        <div style={{ fontSize: 12, color: "#78716c", lineHeight: 1.5, marginBottom: 12, minHeight: 36 }}>
          Pull customer signals from {integration.name} into VoxAlert. Auto-tag, theme, and route.
        </div>
        <Button variant="secondary" size="sm" onClick={onConnect} style={{ width: "100%" }}>Connect</Button>
      </div>
    )}
  </div>
);

const ConnectModal = ({ integration, onClose, onConfirm }: { integration: Integration; onClose: () => void; onConfirm: () => void }) => {
  const [step, setStep] = useState(1);
  const [auth, setAuth] = useState(false);

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 100, background: "rgba(28,25,23,0.4)",
      display: "flex", alignItems: "center", justifyContent: "center", animation: "vx-fade .15s ease-out",
    }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{
        width: 480, background: "white", borderRadius: 12, overflow: "hidden",
        boxShadow: "0 20px 50px rgba(0,0,0,.12)", animation: "vx-zoom-in .18s cubic-bezier(.2,.8,.2,1)",
      }}>
        <div style={{ padding: "18px 22px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{
            width: 36, height: 36, borderRadius: 8, background: "#fafaf9", border: "1px solid var(--border)",
            display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 600,
            fontFamily: integration.logo.length === 1 ? "var(--mono)" : "inherit",
          }}>{integration.logo}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14.5, fontWeight: 600 }}>Connect {integration.name}</div>
            <div style={{ fontSize: 12, color: "#78716c" }}>Step {step} of 2 · {step === 1 ? "Authorize" : "Configure"}</div>
          </div>
          <button onClick={onClose} style={{
            width: 28, height: 28, background: "transparent", border: "none", borderRadius: 7,
            cursor: "pointer", color: "#78716c", display: "inline-flex", alignItems: "center", justifyContent: "center",
          }}>{ICON.close}</button>
        </div>
        <div style={{ padding: "22px 22px 6px" }}>
          {step === 1 && (
            <>
              <div style={{ fontSize: 13, color: "#44403c", lineHeight: 1.55, marginBottom: 16 }}>VoxAlert needs read access to:</div>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, fontSize: 13 }}>
                {["Customer support conversations", "Customer ratings & reviews", "Author metadata (name, email)"].map(s => (
                  <li key={s} style={{
                    padding: "10px 12px", marginBottom: 6, background: "#fafaf9", border: "1px solid var(--border)",
                    borderRadius: 7, color: "#1c1917", display: "flex", alignItems: "center", gap: 8,
                  }}>
                    <span style={{ color: "#16a34a" }}>{ICON.check}</span>{s}
                  </li>
                ))}
              </ul>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#57534e", marginTop: 16, cursor: "pointer" }}>
                <input type="checkbox" checked={auth} onChange={(e) => setAuth(e.target.checked)} style={{ width: 16, height: 16, accentColor: "var(--brand)" }} />
                I authorize VoxAlert to read data from {integration.name}.
              </label>
            </>
          )}
          {step === 2 && (
            <>
              <div style={{ fontSize: 13, color: "#44403c", lineHeight: 1.55, marginBottom: 16 }}>How should signals from {integration.name} be processed?</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {[
                  { name: "Auto-theme", desc: "Group similar complaints into themes." },
                  { name: "Sentiment tagging", desc: "Flag angry, churn-risk, and regulatory signals." },
                  { name: "Real-time alerts", desc: "Trigger alerts when volume spikes." },
                ].map(s => (
                  <label key={s.name} style={{
                    padding: "10px 12px", background: "#fafaf9", border: "1px solid var(--border)", borderRadius: 7,
                    display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer",
                  }}>
                    <input type="checkbox" defaultChecked style={{ marginTop: 3, width: 14, height: 14, accentColor: "var(--brand)" }} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500, color: "#0c0a09" }}>{s.name}</div>
                      <div style={{ fontSize: 11.5, color: "#78716c" }}>{s.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </>
          )}
        </div>
        <div style={{ padding: "16px 22px", display: "flex", justifyContent: "flex-end", gap: 8, borderTop: "1px solid var(--border)", marginTop: 16 }}>
          {step === 2 && <Button variant="ghost" onClick={() => setStep(1)}>Back</Button>}
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          {step === 1 ? (
            <Button variant="primary" disabled={!auth} onClick={() => setStep(2)}>Authorize</Button>
          ) : (
            <Button variant="primary" onClick={onConfirm} icon={ICON.check}>Connect</Button>
          )}
        </div>
      </div>
    </div>
  );
};
