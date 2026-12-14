import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { api } from "../../services/api.js";
import { Loader } from "../../components/common/Loader.jsx";
import { resolveActiveStage } from "./TeamLogin.jsx";

/**
 * Redirects directly to the team's active unlocked stage so only the 9-piece
 * jigsaw puzzle is shown after login.
 */
export function TeamDashboard() {
  const [targetStage, setTargetStage] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get("/team/progress")
      .then(({ data }) => {
        if (active) {
          setTargetStage(resolveActiveStage(data.progress?.stageStatus));
        }
      })
      .catch(() => {
        if (active) setTargetStage("easy");
      });
    return () => {
      active = false;
    };
  }, []);

  if (!targetStage) {
    return <Loader label="Loading active puzzle stage..." />;
  }

  return <Navigate to={`/team/stage/${targetStage}`} replace />;
}
