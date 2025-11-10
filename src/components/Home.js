import React, { useState, useEffect } from "react";
import FrontendLogger from "./FrontendLogger";
import History from "./History";
import Charts from "./Charts";
import { saveUserProfile, loadUserProfile } from "../utils/userProfileUtils";

const headerStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-start",
  padding: "8px 12px",
  borderBottom: "1px solid var(--border)",
  background: "var(--card-bg)",
  position: "sticky",
  top: 0,
  left: 0,
  zIndex: 60,
};

const brandStyle = {
  fontWeight: 700,
  fontSize: 20,
  color: "var(--text)",
};

const navStyle = {
  display: "flex",
  gap: 10,
  marginLeft: 12,
};

const buttonStyle = (active) => ({
  padding: "8px 14px",
  borderRadius: 6,
  border: active ? "2px solid #2563eb" : "1px solid #d1d5db",
  background: active ? "#eff6ff" : "#ffffff",
  cursor: "pointer",
});

const mainStyle = {
  display: "flex",
  gap: 16,
  padding: 0,
  alignItems: "flex-start",
};

export default function Home({ onComplete, onLogout, onGoBack }) {
  const [active, setActive] = useState("features");
  const [userProfile, setUserProfile] = useState(loadUserProfile());
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editedWeight, setEditedWeight] = useState("");
  const [editedHeight, setEditedHeight] = useState("");

  useEffect(() => {
    const onProfileUpdated = (e) =>
      setUserProfile(e.detail || loadUserProfile());
    window.addEventListener("profileUpdated", onProfileUpdated);
    return () => window.removeEventListener("profileUpdated", onProfileUpdated);
  }, []);

  const saveProfileFromEdit = () => {
    const w = parseFloat(editedWeight);
    const h = parseFloat(editedHeight);
    if (!w || !h) {
      alert("Enter valid numbers");
      return;
    }
    const bmi = Number((w / (h / 100) ** 2).toFixed(2));
    const updated = { ...loadUserProfile(), weight: w, height: h, bmi };
    saveUserProfile(updated);
    setUserProfile(updated);
    window.dispatchEvent(
      new CustomEvent("profileUpdated", { detail: updated })
    );
    window.dispatchEvent(
      new CustomEvent("addLog", {
        detail: {
          type: "bmi",
          value: `BMI: ${bmi}`,
          timestamp: new Date().toLocaleString(),
          __source: "frontend",
        },
      })
    );
    setIsEditingProfile(false);
  };

  return (
    <div
      style={{
        fontFamily: "Arial, sans-serif",
        width: "100%",
        margin: 0,
        padding: "0 12px 12px 12px",
      }}
    >
      <header style={headerStyle}>
        <div style={brandStyle}>Fit-Track</div>
        <nav style={navStyle} aria-label="Main navigation">
          <button
            style={buttonStyle(active === "features")}
            onClick={() => setActive("features")}
          >
            Features
          </button>
          <button
            style={buttonStyle(active === "history")}
            onClick={() => setActive("history")}
          >
            History
          </button>
          <button
            style={buttonStyle(active === "charts")}
            onClick={() => setActive("charts")}
          >
            Charts
          </button>
          <button
            style={buttonStyle(active === "profile")}
            onClick={() => setActive("profile")}
          >
            Profile
          </button>
        </nav>
      </header>

      <main style={mainStyle}>
        {active === "features" && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "280px 1fr 300px",
              gap: 12,
              width: "100%",
              alignItems: "start",
            }}
          >
            {/* Left: Profile */}
            <aside
              style={{ padding: "8px 16px", alignSelf: "start", marginTop: 30 }}
            >
              <div
                style={{
                  background: "var(--card-bg)",
                  padding: 20,
                  borderRadius: 10,
                  boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                  minHeight: 220,
                }}
              >
                {!isEditingProfile ? (
                  <div>
                    <p
                      style={{
                        margin: "6px 0",
                        paddingLeft: 30,
                        lineHeight: 1.8,
                      }}
                    >
                      <strong>Username:</strong>{" "}
                      {userProfile.username || "User"}
                    </p>
                    <p
                      style={{
                        margin: "6px 0",
                        paddingLeft: 30,
                        lineHeight: 1.8,
                      }}
                    >
                      <strong>Weight:</strong>{" "}
                      {userProfile.weight ? `${userProfile.weight} kg` : "N/A"}
                    </p>
                    <p
                      style={{
                        margin: "6px 0",
                        paddingLeft: 30,
                        lineHeight: 1.8,
                      }}
                    >
                      <strong>Height:</strong>{" "}
                      {userProfile.height ? `${userProfile.height} cm` : "N/A"}
                    </p>
                    <p
                      style={{
                        margin: "6px 0",
                        paddingLeft: 30,
                        lineHeight: 1.8,
                      }}
                    >
                      <strong>BMI:</strong> {userProfile.bmi ?? "N/A"}
                    </p>
                    <div
                      style={{
                        display: "flex",
                        paddingLeft: 30,
                        gap: 8,
                        marginTop: 20,
                        marginBottom: 0,
                      }}
                    >
                      <button
                        onClick={() => {
                          setIsEditingProfile(true);
                          setEditedWeight(userProfile.weight || "");
                          setEditedHeight(userProfile.height || "");
                        }}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          if (typeof onLogout === "function") onLogout();
                        }}
                        aria-label="Logout"
                        style={{
                          background: "var(--danger, #ef4444)",
                          color: "#fff",
                          border: "none",
                          padding: "6px 10px",
                          borderRadius: 6,
                          cursor: "pointer",
                          boxShadow: "0 2px 6px rgba(0,0,0,0.12)",
                          zIndex: 20,
                          fontWeight: 600,
                          display: "inline-block",
                          marginLeft: 5,
                        }}
                      >
                        Logout
                      </button>
                    </div>
                    {/* helpful note shown under the profile card */}
                  </div>
                ) : (
                  <div>
                    <p style={{ margin: "6px 0" }}>
                      <strong>Edit Profile</strong>
                    </p>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                      }}
                    >
                      <input
                        value={editedWeight}
                        onChange={(e) => setEditedWeight(e.target.value)}
                        placeholder="Weight (kg)"
                        style={{ padding: 8 }}
                      />
                      <input
                        value={editedHeight}
                        onChange={(e) => setEditedHeight(e.target.value)}
                        placeholder="Height (cm)"
                        style={{ padding: 8 }}
                      />
                    </div>
                    <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                      <button onClick={saveProfileFromEdit}>Save</button>
                      <button onClick={() => setIsEditingProfile(false)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </aside>

            {/* Center: Logger */}
            <section
              style={{
                padding: 0,
                alignSelf: "start",
                display: "flex",
                justifyContent: "center",
              }}
            >
              <div style={{ width: "100%", maxWidth: 760, marginTop: 36 }}>
                <FrontendLogger
                  onComplete={onComplete}
                  onLogout={onLogout}
                  onGoBack={onGoBack}
                />
              </div>
            </section>

            {/* Right: Activity */}
            <aside
              style={{ padding: "8px 16px", alignSelf: "start", marginTop: 30 }}
            >
              <div
                style={{
                  background: "var(--card-bg)",
                  padding: 20,
                  borderRadius: 12,
                  boxShadow: "0 6px 18px rgba(16,24,40,0.06)",
                  minHeight: 240,
                }}
              >
                <h3 style={{ color: "var(--heading)", marginTop: 0 }}>
                  User Activity
                </h3>
                <div
                  style={{ maxHeight: 520, overflowY: "auto", paddingRight: 6 }}
                >
                  {(() => {
                    try {
                      const raw = localStorage.getItem("ft_log_history");
                      const arr = raw ? JSON.parse(raw) : [];
                      if (!arr || arr.length === 0)
                        return (
                          <p
                            style={{
                              color: "var(--muted-text)",
                              lineHeight: 1.8,
                            }}
                          >
                            No activity yet.
                          </p>
                        );
                      return (
                        <ul
                          style={{ listStyle: "none", padding: 0, margin: 0 }}
                        >
                          {arr
                            .slice()
                            .reverse()
                            .map((log, index) => (
                              <li
                                key={index}
                                style={{
                                  padding: "14px 10px",
                                  borderBottom: "1px solid var(--border)",
                                  lineHeight: 1.6,
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: 12,
                                    color: "var(--muted-text)",
                                    marginBottom: 6,
                                  }}
                                >
                                  {log.timestamp}
                                </div>
                                <div
                                  style={{ fontSize: 13, color: "var(--text)" }}
                                >
                                  {log.type === "exercise"
                                    ? `${log.exercise} for ${log.exerciseDuration} mins`
                                    : log.type === "meal"
                                    ? `${log.meal} at ${log.mealTime}`
                                    : log.value}
                                </div>
                              </li>
                            ))}
                        </ul>
                      );
                    } catch (err) {
                      return (
                        <p
                          style={{
                            color: "var(--muted-text)",
                            lineHeight: 1.8,
                          }}
                        >
                          No activity yet.
                        </p>
                      );
                    }
                  })()}
                </div>
              </div>
            </aside>
          </div>
        )}

        {active === "history" && <History />}
        {active === "charts" && <Charts />}
        {active === "profile" && (
          <div style={{ padding: 18 }}>
            <h2 style={{ color: "var(--heading)", marginLeft: 300 }}>
              Profile
            </h2>
            <div
              style={{
                display: "flex",
                gap: 16,
                alignItems: "flex-start",
                marginTop: 40,
                marginLeft: 230,
              }}
            >
              <div
                style={{
                  background: "var(--card-bg)",
                  padding: 14,
                  borderRadius: 10,
                  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.06)",
                  minWidth: 240,
                }}
              >
                <p style={{ margin: "6px 0" }}>
                  <strong>Username:</strong> {userProfile.username || "User"}
                </p>
                <p style={{ margin: "6px 0" }}>
                  <strong>Latest BMI:</strong>{" "}
                  {(() => {
                    try {
                      if (userProfile && userProfile.bmi)
                        return userProfile.bmi;
                      const raw = localStorage.getItem("ft_log_history");
                      const arr = raw ? JSON.parse(raw) : [];
                      for (let i = arr.length - 1; i >= 0; i--)
                        if (arr[i].type === "bmi")
                          return String(arr[i].value).replace("BMI: ", "");
                    } catch (e) {}
                    return "N/A";
                  })()}
                </p>
                <p style={{ margin: "6px 0" }}>
                  <strong>Number of records:</strong>{" "}
                  {(() => {
                    try {
                      const raw = localStorage.getItem("ft_log_history");
                      const arr = raw ? JSON.parse(raw) : [];
                      return arr.length;
                    } catch (e) {
                      return 0;
                    }
                  })()}
                </p>
                <div style={{ marginTop: 12 }}>
                  <button
                    onClick={() => {
                      if (typeof onLogout === "function") onLogout();
                    }}
                    aria-label="Log Out"
                    style={{
                      background: "var(--danger, #ef4444)",
                      color: "#fff",
                      border: "none",
                      padding: "8px 12px",
                      borderRadius: 6,
                      cursor: "pointer",
                      boxShadow: "0 2px 6px rgba(0,0,0,0.12)",
                      zIndex: 20,
                      fontWeight: 600,
                      display: "inline-block",
                    }}
                  >
                    Log Out
                  </button>
                </div>
              </div>

              <div style={{ flex: 1 }}>
                <p style={{ color: "var(--muted-text)" }}>
                  Use the Features → Profile area to edit your profile
                  (weight/height) and record BMI entries.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
