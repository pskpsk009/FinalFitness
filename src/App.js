import React, { useState, useEffect } from "react";
import Advertisement from "./components/Advertisement";
import AdvertisementPopup from "./components/AdvertisementPopup";
import FrontendLogger from "./components/FrontendLogger";
import Logger from "./components/Logger";
import Home from "./components/Home";

const App = () => {
  const [currentStep, setCurrentStep] = useState("popup"); // Manage the current step in the flow

  useEffect(() => {
    console.log("Current step:", currentStep); // Debug log for state transitions
  }, [currentStep]);

  const handlePopupClose = () => {
    setCurrentStep("login"); // Transition to the login step
  };

  const handleLogin = () => {
    setCurrentStep("frontendLogger"); // Transition to the FrontendLogger step (we'll render Home which shows Features by default)
  };

  const handleFrontendLoggerComplete = () => {
    // Do not transition away from the Home/Features view when the logger signals completion.
    // Previously this navigated to the separate `Logger` page. Keep the user on the
    // current view so 'Log' actions update in-place instead of navigating.
    console.log("Frontend logger completed — staying on Features/home");
  };

  const handleLogout = () => {
    setCurrentStep("popup"); // Reset to the popup step
  };

  const handleGoBack = () => {
    setCurrentStep("login"); // Navigate back to the login step
  };

  return (
    <div>
      {currentStep === "popup" && (
        <AdvertisementPopup onClose={handlePopupClose} />
      )}
      {currentStep === "login" && <Advertisement onLogin={handleLogin} />}
      {currentStep === "frontendLogger" && (
        <Home
          onComplete={handleFrontendLoggerComplete}
          onLogout={handleLogout}
          onGoBack={handleGoBack}
        />
      )}
      {currentStep === "logger" && <Logger />}
    </div>
  );
};

export default App;
