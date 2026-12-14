import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { api } from "../../services/api.js";
import { STAGE_LIST } from "../../utils/stageMeta.js";
import { Loader } from "../../components/common/Loader.jsx";
import { Button } from "../../components/common/Button.jsx";
import { Ludo5Game } from "../../components/team/Ludo5Game.jsx";
import { resolveActiveStage } from "./TeamLogin.jsx";

export function VictoryLudoPage() {
  const [loading, setLoading] = useState(true);
  const [conquered, setConquered] = useState(false);
  const [fallbackStage, setFallbackStage] = useState("easy");
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const outletCtx = useOutletContext();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get("/team/progress");
        const status = data?.progress?.stageStatus || {};
        const doneAll = STAGE_LIST.every((s) => status[s] === "completed");
        if (!active) return;
        setConquered(doneAll);
        if (!doneAll) {
          setFallbackStage(resolveActiveStage(status));
        }
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || "Failed to verify completion progress.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <Loader label="Verifying Conquest Status..." />;

  if (error) {
    return (
      <div className="alert alert--error" style={{ maxWidth: 480, width: "100%" }}>
        {error}
      </div>
    );
  }

  if (!conquered) {
    return (
      <div className="card card--stage" style={{ maxWidth: 460, width: "100%", textAlign: "center" }}>
        <span className="badge badge--locked" style={{ marginBottom: "0.75rem" }}>
          Conquest Incomplete
        </span>
        <h1 style={{ fontSize: "1.4rem", marginBottom: "0.5rem" }}>
          Complete All Levels First
        </h1>
        <p style={{ color: "var(--text-secondary)", marginBottom: "1.35rem" }}>
          Solve every puzzle across Easy, Medium, Hard, and the Bonus Gold Treasure Boxes to enter
          the 5-Player Ludo Lounge.
        </p>
        <Button
          onClick={() => {
            const target = `/team/stage/${fallbackStage}`;
            if (outletCtx?.navigateWithPortal) {
              outletCtx.navigateWithPortal(target, fallbackStage);
            } else {
              navigate(target, { replace: true });
            }
          }}
        >
          Return to Active Puzzle
        </Button>
      </div>
    );
  }

  return (
    <div className="victory-page">
      <div className="victory-notice" role="status" aria-live="polite">
        <span className="victory-notice__icon" aria-hidden="true">
          🏆
        </span>
        <div className="victory-notice__copy">
          <strong>Conquest Complete!</strong>
          <p>
            You have conquered all the levels! You can wait for other teams to compete while playing
            this game.
          </p>
        </div>
      </div>

      <Ludo5Game />
    </div>
  );
}
