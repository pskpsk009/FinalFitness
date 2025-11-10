import React, { useEffect, useState } from "react";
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
import { Line } from "react-chartjs-2";
import { loadUserProfile } from "../utils/userProfileUtils";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const HISTORY_KEY = "ft_log_history";

const loadHistory = () => {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

const Charts = () => {
  const [logs, setLogs] = useState(loadHistory());
  const [userProfile, setUserProfile] = useState(loadUserProfile());

  useEffect(() => {
    const onAddLog = (e) => {
      try {
        setLogs(loadHistory());
      } catch (err) {}
    };
    const onLogsDeleted = () => setLogs(loadHistory());
    const onProfileUpdated = () => setUserProfile(loadUserProfile());

    window.addEventListener("addLog", onAddLog);
    window.addEventListener("logsDeleted", onLogsDeleted);
    window.addEventListener("profileUpdated", onProfileUpdated);

    return () => {
      window.removeEventListener("addLog", onAddLog);
      window.removeEventListener("logsDeleted", onLogsDeleted);
      window.removeEventListener("profileUpdated", onProfileUpdated);
    };
  }, []);

  // build chartData similar to the logger
  const chartData = React.useMemo(() => {
    const labels = logs.map(
      (log) => log.timestamp || new Date().toLocaleString()
    );
    const caloriesDataset = logs.map((log) => {
      if (log.type === "exercise") return -(parseFloat(log.caloriesBurnt) || 0);
      if (log.type === "meal") return parseFloat(log.caloriesIntake) || 0;
      return 0;
    });

    const bmiDataset = logs.map((_, index) => {
      const initialWeight = parseFloat(userProfile.weight) || 0;
      const cumulativeCalories = logs.slice(0, index + 1).reduce((sum, log) => {
        if (log.type === "exercise")
          return sum - (parseFloat(log.caloriesBurnt) || 0);
        if (log.type === "meal")
          return sum + (parseFloat(log.caloriesIntake) || 0);
        return sum;
      }, 0);
      const weight = initialWeight + cumulativeCalories / 7700;
      return weight && userProfile.height
        ? Number((weight / (userProfile.height / 100) ** 2).toFixed(2))
        : null;
    });

    return {
      labels,
      datasets: [
        {
          label: "     Calories Tracking",
          data: caloriesDataset,
          borderColor: "#3B82F6",
          backgroundColor: "rgba(59, 130, 246, 0.2)",
          fill: true,
        },
        {
          label: " Chart",
          data: bmiDataset,
          borderColor: "#ffffffff",
          backgroundColor: "rgba(255, 255, 255, 0.2)",
          fill: true,
        },
      ],
    };
  }, [logs, userProfile]);

  const calculateCaloriesRecommendations = () => {
    if (logs.length === 0) return <p>No data available for recommendations.</p>;
    const totalCaloriesBurnt = logs.reduce(
      (sum, log) =>
        log.type === "exercise"
          ? sum + (parseFloat(log.caloriesBurnt) || 0)
          : sum,
      0
    );
    const totalCaloriesIntake = logs.reduce(
      (sum, log) =>
        log.type === "meal" ? sum + (parseFloat(log.caloriesIntake) || 0) : sum,
      0
    );
    const calorieBalance = totalCaloriesIntake - totalCaloriesBurnt;
    let recommendation = "Your calorie balance is on track!";
    if (calorieBalance > 500)
      recommendation =
        "Consider reducing your calorie intake or increasing physical activity.";
    else if (calorieBalance < -500)
      recommendation =
        "Consider increasing your calorie intake to maintain energy levels.";

    return (
      <div>
        <p>
          <strong>Total Calories Burnt:</strong> {totalCaloriesBurnt.toFixed(2)}{" "}
          kcal
        </p>
        <p>
          <strong>Total Calories Intake:</strong>{" "}
          {totalCaloriesIntake.toFixed(2)} kcal
        </p>
        <p>
          <strong>Calorie Balance:</strong> {calorieBalance.toFixed(2)} kcal
        </p>
        <p>
          <strong>Recommendation:</strong> {recommendation}
        </p>
      </div>
    );
  };

  return (
    <div style={{ padding: 18 }}>
      <h1 style={{ textAlign: "center", color: "#1e40af" }}>Charts</h1>
      <div
        style={{
          height: 420,
          background: "#fff",
          padding: 12,
          borderRadius: 8,
        }}
      >
        <Line
          data={chartData}
          options={{ responsive: true, maintainAspectRatio: false }}
        />
      </div>
      <div style={{ marginTop: 18 }}>
        <h2>Calories Recommendations</h2>
        <div>{calculateCaloriesRecommendations()}</div>
      </div>
    </div>
  );
};

export default Charts;
