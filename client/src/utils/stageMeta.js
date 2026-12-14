export const STAGE_META = {
  easy: {
    key: "easy",
    number: "Stage 1",
    puzzleHeading: "Puzzle 1",
    label: "Easy",
    subtitle: "Warm-up logic & foundational business signals",
    route: "/team/stage/easy",
    prerequisiteText: "Available upon login while the event is active."
  },
  medium: {
    key: "medium",
    number: "Stage 2",
    puzzleHeading: "Puzzle 2",
    label: "Medium",
    subtitle: "Multi-step reasoning & operational trade-offs",
    route: "/team/stage/medium",
    prerequisiteText: "Complete Stage 1 (Easy) first to unlock Medium."
  },
  hard: {
    key: "hard",
    number: "Stage 3",
    puzzleHeading: "Puzzle 3",
    label: "Hard",
    subtitle: "High-stakes strategic deduction",
    route: "/team/stage/hard",
    prerequisiteText: "Complete Stage 2 (Medium) first to unlock Hard."
  },
  bonus: {
    key: "bonus",
    number: "Bonus",
    puzzleHeading: "Bonus Puzzle",
    label: "Bonus Stage",
    subtitle: "Unlocked exclusively after conquering Stages 1–3",
    route: "/team/stage/bonus",
    prerequisiteText: "Complete all three main stages (Easy, Medium, and Hard) to unlock Bonus."
  }
};

export const STAGE_LIST = ["easy", "medium", "hard", "bonus"];
