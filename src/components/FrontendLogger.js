import React, { useState, useEffect } from "react";
import "./FrontendLogger.css"; // Import the CSS file for styling
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Line } from "react-chartjs-2"; // Import chart library
import CaloriesBurntPage from "./CaloriesBurntPage";
import BMIProgressPage from "./BMIProgressPage";
import { saveUserProfile, loadUserProfile } from "../utils/userProfileUtils"; // Ensure both functions are imported

// Register required components for Chart.js
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const FrontendLogger = ({ onComplete, onLogout, username = "User" }) => {
  // Add username prop
  const [logHistory, setLogHistory] = useState([]);
  // initialize logHistory from localStorage so data persists across navigation
  useEffect(() => {
    try {
      const raw = localStorage.getItem("ft_log_history");
      if (raw) setLogHistory(JSON.parse(raw));
    } catch (err) {}
  }, []);
  const [data, setData] = useState({
    exercise: "",
    exerciseDuration: "",
    caloriesBurnt: "",
    meal: "",
    calories: "",
  });
  const [userProfile, setUserProfile] = useState(loadUserProfile()); // Load user profile from localStorage
  const [currentPage, setCurrentPage] = useState("main");
  const [showSidebar, setShowSidebar] = useState(false);
  const [previousPage, setPreviousPage] = useState("main"); // Track the previous page
  const [isEditing, setIsEditing] = useState(false); // State to toggle edit mode
  const [editedData, setEditedData] = useState({ weight: "", height: "" }); // Temporary state for editing
  const [showPrompt, setShowPrompt] = useState(true); // State to show the "Set your information first" prompt
  const [showUserActivity, setShowUserActivity] = useState(false); // State to toggle user activity dropdown
  const [bmiModal, setBmiModal] = useState({
    show: false,
    oldBMI: null,
    newBMI: null,
    delta: null,
  });

  useEffect(() => {
    if (!userProfile.weight || !userProfile.height) {
      setShowPrompt(true); // Show prompt if weight and height are not set
      alert("Please set your weight and height in the profile section."); // Notify the user to set their profile
    } else {
      setShowPrompt(false); // Hide prompt if weight and height are already set
    }
  }, [userProfile]);

  // Listen for profile updates and external log additions (from Home quick inputs)
  useEffect(() => {
    const onProfileUpdated = (e) => {
      const updated = e.detail || loadUserProfile();
      setUserProfile(updated);
    };

    const onAddLog = (e) => {
      // ignore addLog events that this component itself dispatched
      if (e && e.detail && e.detail.__source === "frontend") return;
      if (e && e.detail) {
        setLogHistory((prev) => {
          const next = [...prev, e.detail];
          try {
            localStorage.setItem("ft_log_history", JSON.stringify(next));
          } catch (err) {}
          return next;
        });
      }
    };

    window.addEventListener("profileUpdated", onProfileUpdated);
    window.addEventListener("addLog", onAddLog);

    return () => {
      window.removeEventListener("profileUpdated", onProfileUpdated);
      window.removeEventListener("addLog", onAddLog);
    };
  }, []);

  // Persist logHistory to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem("ft_log_history", JSON.stringify(logHistory));
    } catch (err) {}
  }, [logHistory]);

  const updateBMI = (weight, height) => {
    return (weight / (height / 100) ** 2).toFixed(2);
  };

  const handleExerciseLog = () => {
    const caloriesBurnt = (parseFloat(data.exerciseDuration) * 8).toFixed(2); // Example: 8 calories per minute
    const weightLoss = (caloriesBurnt / 7700).toFixed(2); // 7700 calories = 1 kg
    const updatedWeight = (parseFloat(userProfile.weight) - weightLoss).toFixed(
      2
    );
    const updatedBMI = updateBMI(updatedWeight, userProfile.height);

    const updatedProfile = {
      ...userProfile,
      weight: updatedWeight,
      bmi: updatedBMI,
    };

    setUserProfile(updatedProfile);
    saveUserProfile(updatedProfile);

    // Notify other UI pieces (left panel) about the profile update
    try {
      window.dispatchEvent(
        new CustomEvent("profileUpdated", { detail: updatedProfile })
      );
    } catch (err) {
      /* ignore in non-browser environments */
    }

    // show BMI change modal (how much BMI changed)
    try {
      const oldBMI =
        userProfile && userProfile.bmi
          ? parseFloat(userProfile.bmi)
          : parseFloat(updateBMI(userProfile.weight, userProfile.height));
      const newBMI = parseFloat(updatedBMI);
      const delta = Number((newBMI - oldBMI).toFixed(2));
      setBmiModal({ show: true, oldBMI, newBMI, delta });
    } catch (err) {}

    const updatedLog = {
      type: "exercise", // Categorize as exercise log
      exercise: data.exercise,
      exerciseDuration: data.exerciseDuration,
      caloriesBurnt: caloriesBurnt,
      timestamp: new Date().toLocaleString(),
      __source: "frontend",
    };

    // Update state, persist immediately, and notify listeners
    setLogHistory((prevLogs) => {
      const next = [...prevLogs, updatedLog];
      try {
        localStorage.setItem("ft_log_history", JSON.stringify(next));
      } catch (err) {}
      try {
        window.dispatchEvent(new CustomEvent("addLog", { detail: updatedLog }));
      } catch (err) {}
      return next;
    });
    setData((prevData) => ({
      ...prevData,
      exercise: "",
      exerciseDuration: "",
    }));
  };

  const handleMealLog = () => {
    const caloriesIntake = parseFloat(data.calories) || 0;
    const weightGain = (caloriesIntake / 7700).toFixed(2); // 7700 calories = 1 kg
    const updatedWeight = (
      parseFloat(userProfile.weight) + parseFloat(weightGain)
    ).toFixed(2);
    const updatedBMI = updateBMI(updatedWeight, userProfile.height);

    const updatedProfile = {
      ...userProfile,
      weight: updatedWeight,
      bmi: updatedBMI,
    };

    setUserProfile(updatedProfile);
    saveUserProfile(updatedProfile);

    // Notify other UI pieces (left panel) about the profile update
    try {
      window.dispatchEvent(
        new CustomEvent("profileUpdated", { detail: updatedProfile })
      );
    } catch (err) {
      /* ignore in non-browser environments */
    }

    // show BMI change modal (how much BMI changed)
    try {
      const oldBMI =
        userProfile && userProfile.bmi
          ? parseFloat(userProfile.bmi)
          : parseFloat(updateBMI(userProfile.weight, userProfile.height));
      const newBMI = parseFloat(updatedBMI);
      const delta = Number((newBMI - oldBMI).toFixed(2));
      setBmiModal({ show: true, oldBMI, newBMI, delta });
    } catch (err) {}

    const updatedLog = {
      type: "meal", // Categorize as meal log
      meal: data.meal,
      mealTime: new Date().toLocaleTimeString(), // Add meal time
      caloriesIntake: caloriesIntake,
      timestamp: new Date().toLocaleString(),
      __source: "frontend",
    };

    // Update state, persist immediately, and notify listeners
    setLogHistory((prevLogs) => {
      const next = [...prevLogs, updatedLog];
      try {
        localStorage.setItem("ft_log_history", JSON.stringify(next));
      } catch (err) {}
      try {
        window.dispatchEvent(new CustomEvent("addLog", { detail: updatedLog }));
      } catch (err) {}
      return next;
    });
    setData((prevData) => ({ ...prevData, meal: "", calories: "" }));
  };

  const closeBmiModal = () => {
    setBmiModal({ show: false, oldBMI: null, newBMI: null, delta: null });
  };

  // Prepare data for the charts
  const chartData = {
    labels: logHistory.map((log) => log.timestamp || "Unknown"),
    datasets: [
      {
        label: "Calories Tracking",
        data: logHistory.map((log) => {
          if (log.type === "exercise") {
            return -parseFloat(log.caloriesBurnt) || 0; // Negative for calories burnt
          } else if (log.type === "meal") {
            return parseFloat(log.caloriesIntake) || 0; // Positive for calories intake
          }
          return 0;
        }),
        borderColor: "#3B82F6",
        backgroundColor: "rgba(59, 130, 246, 0.2)",
        fill: true,
      },
      {
        label: "BMI Progress",
        data: logHistory.map((_, index) => {
          const initialWeight = parseFloat(userProfile.weight);
          const cumulativeCalories = logHistory
            .slice(0, index + 1)
            .reduce((sum, log) => {
              if (log.type === "exercise") {
                return sum - (parseFloat(log.caloriesBurnt) || 0);
              } else if (log.type === "meal") {
                return sum + (parseFloat(log.caloriesIntake) || 0);
              }
              return sum;
            }, 0);
          const weight = initialWeight + cumulativeCalories / 7700; // Adjust weight based on cumulative calories
          return weight && userProfile.height
            ? (weight / (userProfile.height / 100) ** 2).toFixed(2)
            : null;
        }),
        borderColor: "#10B981",
        backgroundColor: "rgba(16, 185, 129, 0.2)",
        fill: true,
      },
    ],
  };

  const calculateRecommendations = () => {
    if (logHistory.length === 0)
      return "No data available for recommendations.";

    const totalCaloriesChange = logHistory.reduce((sum, log) => {
      if (log.type === "exercise") {
        return sum - (parseFloat(log.caloriesBurnt) || 0);
      } else if (log.type === "meal") {
        return sum + (parseFloat(log.caloriesIntake) || 0);
      }
      return sum;
    }, 0);

    const currentWeight =
      parseFloat(userProfile.weight) + totalCaloriesChange / 7700;
    const currentBMI =
      currentWeight && userProfile.height
        ? (currentWeight / (userProfile.height / 100) ** 2).toFixed(2)
        : null;

    let recommendation = "Keep up the good work!";
    if (currentBMI > 25) {
      recommendation =
        "Consider reducing calorie intake and increasing physical activity.";
    } else if (currentBMI < 18.5) {
      recommendation =
        "Consider increasing calorie intake with a balanced diet.";
    }

    return `Current BMI: ${
      currentBMI || "N/A"
    }\nRecommendation: ${recommendation}`;
  };

  const calculateCaloriesRecommendations = () => {
    if (logHistory.length === 0)
      return "No data available for recommendations.";

    const totalCaloriesBurnt = logHistory.reduce((sum, log) => {
      if (log.type === "exercise") {
        return sum + (parseFloat(log.caloriesBurnt) || 0);
      }
      return sum;
    }, 0);

    const totalCaloriesIntake = logHistory.reduce((sum, log) => {
      if (log.type === "meal") {
        return sum + (parseFloat(log.caloriesIntake) || 0);
      }
      return sum;
    }, 0);

    const calorieBalance = totalCaloriesIntake - totalCaloriesBurnt;

    let recommendation = "Your calorie balance is on track!";
    if (calorieBalance > 500) {
      recommendation =
        "Consider reducing your calorie intake or increasing physical activity.";
    } else if (calorieBalance < -500) {
      recommendation =
        "Consider increasing your calorie intake to maintain energy levels.";
    }

    return (
      `Total Calories Burnt: ${totalCaloriesBurnt.toFixed(2)} kcal\n` +
      `Total Calories Intake: ${totalCaloriesIntake.toFixed(2)} kcal\n` +
      `Calorie Balance: ${calorieBalance.toFixed(2)} kcal\n` +
      `Recommendation: ${recommendation}`
    );
  };

  const lastLog = logHistory[logHistory.length - 1] || data; // Use the last log or fallback to default data

  const handleMenuToggle = () => {
    setPreviousPage(currentPage); // Save the current page as the previous page
    setShowSidebar((prev) => !prev); // Toggle the sidebar
  };

  const handleGoBack = () => {
    if (showSidebar) {
      setShowSidebar(false); // Close the sidebar
    } else {
      setCurrentPage(previousPage); // Navigate back to the previous page
    }
  };

  const handlePromptClick = () => {
    setShowPrompt(false); // Hide the prompt when clicked
  };

  // profile edit/save UI removed (handled in left panel). Helper functions removed.

  if (currentPage === "caloriesBurnt") {
    return (
      <CaloriesBurntPage
        chartData={chartData}
        onGoBack={handleGoBack}
        recommendations={calculateCaloriesRecommendations()} // Pass calorie-specific recommendations
      />
    );
  }

  if (currentPage === "bmiProgress") {
    return (
      <BMIProgressPage
        chartData={chartData}
        onGoBack={handleGoBack}
        recommendations={calculateRecommendations()}
      />
    );
  }

  return (
    <div className="logger-container">
      {/* BMI change modal */}
      {bmiModal.show && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}
        >
          <div
            style={{
              background: "#fff",
              padding: 18,
              borderRadius: 8,
              width: 360,
              boxShadow: "0 6px 18px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ marginTop: 0 }}>BMI Update</h3>
            <p style={{ marginBottom: 6 }}>
              {bmiModal.delta > 0 ? (
                <>
                  Your BMI increased by{" "}
                  <strong>{String(bmiModal.delta)}</strong>.
                </>
              ) : bmiModal.delta < 0 ? (
                <>
                  Your BMI decreased by{" "}
                  <strong>{String(Math.abs(bmiModal.delta))}</strong>.
                </>
              ) : (
                <>Your BMI did not change.</>
              )}
            </p>
            <p style={{ color: "#555", marginTop: 6 }}>
              From <strong>{Number(bmiModal.oldBMI).toFixed(2)}</strong> to{" "}
              <strong>{Number(bmiModal.newBMI).toFixed(2)}</strong>
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginTop: 12,
              }}
            >
              <button
                onClick={closeBmiModal}
                style={{
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "none",
                  background: "#3B82F6",
                  color: "#fff",
                  cursor: "pointer",
                }}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Sidebar (toggled via other UI; floating menu removed) */}
      {showSidebar && (
        <div className="sidebar">
          <button className="sidebar-button" onClick={handleGoBack}>
            Go Back
          </button>
          <h2>Dashboard</h2>
          <div className="sidebar-section">
            <h3
              className="user-activity-header"
              onClick={() => setShowUserActivity((prev) => !prev)} // Toggle user activity dropdown
              style={{
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              User Activity
              <span>{showUserActivity ? "▲" : "▼"}</span>{" "}
              {/* Arrow indicator */}
            </h3>
            {showUserActivity && ( // Conditionally render the dropdown content
              <ul>
                {logHistory.map((log, index) => (
                  <li key={index}>
                    {log.timestamp}:{" "}
                    {log.type === "exercise" ? (
                      <>
                        {log.exercise} for {log.exerciseDuration} mins
                      </>
                    ) : (
                      <>
                        {log.meal} at {log.mealTime}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="sidebar-section">
            <button
              className="sidebar-chart-button"
              onClick={() => setCurrentPage("caloriesBurnt")}
            >
              View Calories Burnt Chart
            </button>
            <button
              className="sidebar-chart-button"
              onClick={() => setCurrentPage("bmiProgress")}
            >
              View BMI Progress Chart
            </button>
          </div>
        </div>
      )}

      {/* User profile floating button removed from Features view */}

      {/* Prompt to set user information */}
      {showPrompt && (
        <div className="set-info-prompt">
          <p>Please set your weight and height in the profile section.</p>
        </div>
      )}

      <div className="card">
        <h1>Fitness & Nutrition Tracker</h1>

        {/* Section 1: Exercise Logging */}
        <h2>Log Exercise</h2>
        <div className="input-grid">
          <input
            type="text"
            placeholder="Exercise"
            value={data.exercise}
            onChange={(e) =>
              setData((prev) => ({ ...prev, exercise: e.target.value }))
            }
          />
          <input
            type="number"
            placeholder="Exercise Duration (minutes)"
            value={data.exerciseDuration}
            onChange={(e) =>
              setData((prev) => ({ ...prev, exerciseDuration: e.target.value }))
            }
          />
        </div>
        <p>
          Calories Burnt: {(parseFloat(data.exerciseDuration) * 8).toFixed(2)}{" "}
          kcal
        </p>
        <button className="save-button" onClick={handleExerciseLog}>
          Save Exercise Log
        </button>

        {/* Section 2: Meal Logging */}
        <h2>Log Meal</h2>
        <div className="input-grid">
          <input
            type="text"
            placeholder="Meal"
            value={data.meal}
            onChange={(e) =>
              setData((prev) => ({ ...prev, meal: e.target.value }))
            }
          />
          <input
            type="number"
            placeholder="Calories"
            value={data.calories}
            onChange={(e) =>
              setData((prev) => ({ ...prev, calories: e.target.value }))
            }
          />
        </div>
        <p>Calories Intake: {parseFloat(data.calories) || 0} kcal</p>
        <button className="save-button" onClick={handleMealLog}>
          Save Meal Log
        </button>

        {/* Logged Data list removed from Features to keep feature tab focused */}
      </div>
    </div>
  );
};

export default FrontendLogger;
