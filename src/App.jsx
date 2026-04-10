import React, { useState, useEffect } from "react";
import {
  checkConnection,
  createGig,
  acceptGig,
  submitWork,
  approveWork,
  getGig,
  listGigs,
} from "../lib/stellar";

import "./App.css";

const nowTs = () => String(Math.floor(Date.now() / 1000));
const toOutput = (val) =>
  typeof val === "string" ? val : JSON.stringify(val, null, 2);
const truncateAddress = (val) =>
  !val || val.length < 10 ? val : `${val.slice(0, 5)}...${val.slice(-4)}`;
const DEMO_GIGS = [
  {
    id: "demo-gig-01",
    client: "GCLIENTDEMOADDRESSAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    freelancer: "",
    title: "Build a NextJS Landing Page",
    description:
      "Design and implement a responsive landing page with Stellar network integration.",
    budget: "500 USDC",
    status: "open",
  },
];
const DEFAULT_GIG = DEMO_GIGS[0];
const DEFAULT_CREATE_FORM = {
  id: DEFAULT_GIG.id,
  title: DEFAULT_GIG.title,
  description: DEFAULT_GIG.description,
  budget: DEFAULT_GIG.budget,
};
const DEFAULT_ACTION_FORM = {
  id: DEFAULT_GIG.id,
  freelancer: "",
};

export default function App() {
  const [walletKey, setWalletKey] = useState("");
  const [activeTab, setActiveTab] = useState("board");
  const [isBusy, setIsBusy] = useState(false);
  const [loadingAction, setLoadingAction] = useState("");
  const [showingDemoGigs, setShowingDemoGigs] = useState(true);
  const [output, setOutput] = useState(
    "Welcome to Talent Mesh Marketplace. Connect wallet to begin.",
  );
  const [gigs, setGigs] = useState(DEMO_GIGS);
  // Forms state
  const [createForm, setCreateForm] = useState(DEFAULT_CREATE_FORM);

  const [actionForm, setActionForm] = useState(DEFAULT_ACTION_FORM);

  const runAction = async (actionName, actionTask) => {
    setIsBusy(true);
    setLoadingAction(actionName);
    try {
      const result = await actionTask();
      setOutput(toOutput(result ?? "Operation completed."));
    } catch (err) {
      setOutput(`Error: ${err?.message || String(err)}`);
    } finally {
      setIsBusy(false);
      setLoadingAction("");
    }
  };

  const onConnect = () =>
    runAction("connect", async () => {
      const user = await checkConnection();
      if (!user) {
        setWalletKey("");
        return "Wallet: not connected / permission denied.";
      }
      setWalletKey(user.publicKey);
      setActionForm((prev) => ({
        ...prev,
        freelancer: prev.freelancer || user.publicKey,
      }));
      return `Connected to Wallet: ${user.publicKey}`;
    });

  const onCreateGig = () => {
    if (!walletKey)
      return setOutput("Error: Please connect Freighter wallet first.");
    if (!createForm.id.trim()) return setOutput("Error: Gig ID is required.");
    const gigId = createForm.id.trim();
    runAction("create", async () => {
      const result = await createGig(
        gigId,
        walletKey,
        createForm.title.trim(),
        createForm.description.trim(),
        createForm.budget.trim(),
        nowTs(),
      );
      setActionForm((prev) => ({
        ...prev,
        id: gigId,
      }));
      return result;
    });
  };

  const onAcceptGig = () =>
    runAction("accept", () =>
      acceptGig(actionForm.id.trim(), actionForm.freelancer.trim()),
    );

  const onSubmitWork = () =>
    runAction("submit", () =>
      submitWork(actionForm.id.trim(), actionForm.freelancer.trim()),
    );

  const onApproveWork = () => {
    if (!walletKey)
      return setOutput("Error: Please connect Freighter wallet first.");
    runAction("approve", () => approveWork(actionForm.id.trim(), walletKey));
  };

  const onGetGig = () => runAction("get", () => getGig(actionForm.id.trim()));

  const syncGigs = async () => {
    const data = await listGigs();
    if (Array.isArray(data) && data.length > 0) {
      setGigs(data);
      setShowingDemoGigs(false);
      return data;
    }

    setGigs(DEMO_GIGS);
    setShowingDemoGigs(true);
    return "No gigs found on-chain yet. Showing the sample gig so the board never looks empty.";
  };

  const onListGigs = () => runAction("list", syncGigs);

  const handleCreateChange = (e) =>
    setCreateForm({ ...createForm, [e.target.name]: e.target.value });
  const handleActionChange = (e) =>
    setActionForm({ ...actionForm, [e.target.name]: e.target.value });

  const btnClass = (actionName, baseClass = "btn-primary") =>
    `${baseClass} ${loadingAction === actionName ? "btn-loading" : ""}`;

  useEffect(() => {
    runAction("list", syncGigs);
  }, []);

  useEffect(() => {
    if (!gigs.length) return;
    setActionForm((prev) => {
      if (prev.id && prev.id !== DEFAULT_GIG.id) return prev;
      return {
        ...prev,
        id: gigs[0].id,
      };
    });
  }, [gigs]);

  return (
    <main className="app">
      <section className="hero">
        <span className="kicker">Soroban Project</span>
        <h1>Talent Mesh</h1>
        <p className="subtitle">
          The decentralized freelancer marketplace. Create gigs, manage talent,
          submit work, and release payments automatically on the Stellar
          network.
        </p>
        <div className="hero-stats">
          <div className="stat-chip">
            <svg
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M13 10V3L4 14h7v7l9-11h-7z"
              ></path>
            </svg>
            Lightning Fast
          </div>
          <div className="stat-chip">
            <svg
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              ></path>
            </svg>
            Secure Escrow
          </div>
        </div>
      </section>

      <div className="controls-group">
        <div className="tab-bar">
          <button
            className={`tab-btn ${activeTab === "create" ? "active" : ""}`}
            onClick={() => setActiveTab("create")}
          >
            Post Gig
          </button>
          <button
            className={`tab-btn ${activeTab === "manage" ? "active" : ""}`}
            onClick={() => setActiveTab("manage")}
          >
            Manage & Work
          </button>
          <button
            className={`tab-btn ${activeTab === "board" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("board");
              onListGigs();
            }}
          >
            Gig Board
          </button>
        </div>

        <div className="wallet-bar">
          <div className="wallet-info">
            <span
              className={`wallet-dot ${walletKey ? "connected" : ""}`}
            ></span>
            <span>
              {walletKey ? truncateAddress(walletKey) : "Not Connected"}
            </span>
          </div>
          <button
            className={btnClass(
              "connect",
              walletKey ? "btn-secondary" : "btn-primary",
            )}
            onClick={onConnect}
            disabled={isBusy}
          >
            {walletKey ? "Reconnect Wallet" : "Connect Freighter"}
          </button>
        </div>
      </div>

      {activeTab === "create" && (
        <section className="card">
          <div className="card-header">
            <h2>Create a New Gig</h2>
          </div>
          <div className="card-body">
            <div className="field-grid">
              <div className="field">
                <label>Gig ID</label>
                <input
                  name="id"
                  value={createForm.id}
                  onChange={handleCreateChange}
                  placeholder="e.g. UX-design-01"
                />
              </div>
              <div className="field">
                <label>Budget & Token</label>
                <input
                  name="budget"
                  value={createForm.budget}
                  onChange={handleCreateChange}
                  placeholder="e.g. 500 USDC"
                />
              </div>
              <div className="field full">
                <label>Project Title</label>
                <input
                  name="title"
                  value={createForm.title}
                  onChange={handleCreateChange}
                  placeholder="What needs to be done?"
                />
              </div>
              <div className="field full">
                <label>Detailed Description</label>
                <textarea
                  name="description"
                  rows="3"
                  value={createForm.description}
                  onChange={handleCreateChange}
                  placeholder="Provide details about the deliverables, timeline, and requirements..."
                />
              </div>
            </div>
            <div className="actions">
              <button
                className={btnClass("create")}
                onClick={onCreateGig}
                disabled={isBusy}
              >
                Deploy Gig On-Chain
              </button>
            </div>
          </div>
        </section>
      )}

      {activeTab === "manage" && (
        <section className="card">
          <div className="card-header">
            <h2>Manage Workflow</h2>
          </div>
          <div className="card-body">
            <div className="field-grid">
              <div className="field">
                <label>Target Gig ID</label>
                <input
                  name="id"
                  value={actionForm.id}
                  onChange={handleActionChange}
                />
              </div>
              <div className="field">
                <label>Freelancer Address (for working)</label>
                <input
                  name="freelancer"
                  value={actionForm.freelancer}
                  onChange={handleActionChange}
                  placeholder="G..."
                />
              </div>
            </div>
            <div className="actions">
              <button
                className={btnClass("get", "btn-secondary")}
                onClick={onGetGig}
                disabled={isBusy}
              >
                Check Status
              </button>
              <button
                className={btnClass("accept")}
                onClick={onAcceptGig}
                disabled={isBusy}
              >
                Accept Gig
              </button>
              <button
                className={btnClass("submit", "btn-warning")}
                onClick={onSubmitWork}
                disabled={isBusy}
              >
                Submit Work
              </button>
              <button
                className={btnClass("approve", "btn-success")}
                onClick={onApproveWork}
                disabled={isBusy}
              >
                Approve & Pay
              </button>
            </div>
          </div>
        </section>
      )}

      {activeTab === "board" && (
        <section className="card">
          <div
            className="card-header"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <h2>Available Gigs</h2>
            <button
              className={btnClass("list", "btn-secondary")}
              onClick={onListGigs}
              disabled={isBusy}
              style={{ padding: "0.5rem 1rem", fontSize: "0.85rem" }}
            >
              Refresh
            </button>
          </div>
          <div className="card-body">
            {showingDemoGigs && (
              <p className="board-note">
                Showing sample data until a real gig is created on-chain.
              </p>
            )}
            {gigs.length === 0 ? (
              <p style={{ color: "var(--text-muted)", textAlign: "center" }}>
                No gigs exist on-chain right now.
              </p>
            ) : (
              <div className="gigs-list">
                {gigs.map((g) => (
                  <div key={g.id} className="gig-item">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        marginBottom: "0.5rem",
                      }}
                    >
                      <h4>
                        {g.title}{" "}
                        <span
                          style={{
                            color: "var(--text-muted)",
                            fontSize: "0.8rem",
                            fontWeight: "normal",
                          }}
                        >
                          #{g.id}
                        </span>
                      </h4>
                      <span className={`status-badge status-${g.status}`}>
                        {g.status}
                      </span>
                    </div>
                    <p
                      style={{
                        margin: "0 0 1rem",
                        fontSize: "0.9rem",
                        color: "var(--text-muted)",
                      }}
                    >
                      {g.description}
                    </p>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.85rem",
                        color: "var(--text-main)",
                      }}
                    >
                      <span>
                        <strong>Budget:</strong> {g.budget}
                      </span>
                      <span>
                        <strong>Client:</strong> {truncateAddress(g.client)}
                      </span>
                      {g.freelancer && (
                        <span>
                          <strong>Freelancer:</strong>{" "}
                          {truncateAddress(g.freelancer)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <section className="card">
        <div className="card-header">
          <h2>Network Output</h2>
        </div>
        <div className="card-body">
          <pre className="output-box">{output}</pre>
        </div>
      </section>
    </main>
  );
}
