import bcrypt from "bcrypt";
import { Admin } from "../models/Admin.js";
import { Room } from "../models/Room.js";
import { RoomAdmin } from "../models/RoomAdmin.js";
import { Team } from "../models/Team.js";
import { Question } from "../models/Question.js";
import { TeamProgress } from "../models/TeamProgress.js";
import { EventSettings } from "../models/EventSettings.js";
import { getAdminLeaderboard } from "../services/leaderboardService.js";
import { getSyncedEventSettings, serializeEventStatus } from "../utils/eventLifecycle.js";
import { computeRoomLeaderboardGate, computeTeamRoundProgress } from "../utils/roomProgress.js";
import { logEvent } from "../utils/logger.js";

const BCRYPT_ROUNDS = 12;

export async function buildRoomProgressBoard(roomId, { includeCoins = false } = {}) {
  const [room, teams, publishedQuestions, progresses] = await Promise.all([
    Room.findById(roomId).lean(),
    Team.find({ roomId }).select("-passwordHash").sort({ name: 1 }).lean(),
    Question.find({ status: "published" }).select("_id stage").lean(),
    TeamProgress.find().lean()
  ]);

  if (!room) return null;

  const progressMap = new Map(progresses.map((p) => [String(p.teamId), p]));
  const questionStageMap = new Map();
  const stageQuestionTotals = { easy: 0, medium: 0, hard: 0, bonus: 0 };

  for (const q of publishedQuestions) {
    questionStageMap.set(String(q._id), q.stage);
    if (stageQuestionTotals[q.stage] !== undefined) {
      stageQuestionTotals[q.stage] += 1;
    }
  }

  const totalPublished = publishedQuestions.length;

  const teamRows = teams.map((team) => {
    const progress = progressMap.get(String(team._id));
    const stageStatus = progress?.stageStatus || {
      easy: "available",
      medium: "locked",
      hard: "locked",
      bonus: "locked"
    };

    const stageSolved = { easy: 0, medium: 0, hard: 0, bonus: 0 };
    const completedIds = progress?.completedQuestionIds || [];
    for (const qId of completedIds) {
      const st = questionStageMap.get(String(qId));
      if (st && stageSolved[st] !== undefined) {
        stageSolved[st] += 1;
      }
    }

    const roundProgress = computeTeamRoundProgress({
      stageStatus,
      stageSolved,
      stageTotals: stageQuestionTotals,
      completedQuestionsCount: completedIds.length,
      totalPublishedQuestions: totalPublished
    });

    const row = {
      teamId: String(team._id),
      name: team.name,
      username: team.username,
      members: team.members || [],
      logoUrl: team.logoUrl || "",
      isActive: team.isActive,
      currentStage: roundProgress.currentStage,
      stageStatus,
      stageSolved,
      stageTotals: stageQuestionTotals,
      stagePct: roundProgress.stagePct,
      currentRoundSolved: roundProgress.currentRoundSolved,
      currentRoundTotal: roundProgress.currentRoundTotal,
      currentRoundPct: roundProgress.currentRoundPct,
      completedQuestionsCount: completedIds.length,
      totalPublishedQuestions: totalPublished,
      updatedAt: progress?.updatedAt || team.updatedAt
    };

    if (includeCoins) {
      row.totalScore = progress?.totalScore ?? 0;
    }

    return row;
  });

  return {
    room: {
      _id: String(room._id),
      name: room.name,
      code: room.code || "",
      capacity: room.capacity,
      isActive: room.isActive
    },
    stageQuestionTotals,
    totalPublishedQuestions: totalPublished,
    teamCount: teamRows.length,
    teams: teamRows
  };
}

export async function listRooms(_req, res) {
  const [rooms, teams, roomAdmins] = await Promise.all([
    Room.find().sort({ createdAt: 1 }).lean(),
    Team.find().select("_id name username members logoUrl roomId isActive").sort({ name: 1 }).lean(),
    RoomAdmin.find().select("-passwordHash").sort({ createdAt: 1 }).lean()
  ]);

  const teamsByRoom = new Map();
  for (const t of teams) {
    const key = t.roomId ? String(t.roomId) : "unassigned";
    if (!teamsByRoom.has(key)) teamsByRoom.set(key, []);
    teamsByRoom.get(key).push(t);
  }

  const adminsByRoom = new Map();
  for (const a of roomAdmins) {
    const key = String(a.roomId);
    if (!adminsByRoom.has(key)) adminsByRoom.set(key, []);
    adminsByRoom.get(key).push(a);
  }

  const enriched = rooms.map((r) => {
    const id = String(r._id);
    const assignedTeams = teamsByRoom.get(id) || [];
    return {
      ...r,
      teamCount: assignedTeams.length,
      teams: assignedTeams,
      roomAdmins: adminsByRoom.get(id) || []
    };
  });

  return res.json({
    rooms: enriched,
    unassignedTeams: teamsByRoom.get("unassigned") || []
  });
}

export async function createRoom(req, res) {
  const { name, code, capacity, isActive } = req.validatedBody;
  const room = await Room.create({
    name: name.trim(),
    code: (code || "").trim().toUpperCase(),
    capacity: capacity ?? 12,
    isActive: isActive ?? true
  });

  logEvent("admin_create_room", {
    adminId: req.user.id,
    roomId: String(room._id),
    name: room.name
  });

  return res.status(201).json({ room });
}

export async function updateRoom(req, res) {
  const { name, code, capacity, isActive } = req.validatedBody;
  const room = await Room.findById(req.params.id);
  if (!room) {
    return res.status(404).json({ message: "Room not found." });
  }

  if (capacity !== undefined) {
    const assignedCount = await Team.countDocuments({ roomId: room._id });
    if (capacity < assignedCount) {
      return res.status(400).json({
        message: `Cannot set capacity (${capacity}) below currently assigned teams (${assignedCount}).`
      });
    }
    room.capacity = capacity;
  }

  if (name !== undefined) room.name = name.trim();
  if (code !== undefined) room.code = code.trim().toUpperCase();
  if (isActive !== undefined) room.isActive = isActive;

  await room.save();

  logEvent("admin_update_room", {
    adminId: req.user.id,
    roomId: String(room._id)
  });

  return res.json({ room });
}

export async function deleteRoom(req, res) {
  const room = await Room.findById(req.params.id);
  if (!room) {
    return res.status(404).json({ message: "Room not found." });
  }

  await Promise.all([
    Team.updateMany({ roomId: room._id }, { $set: { roomId: null } }),
    RoomAdmin.deleteMany({ roomId: room._id }),
    Room.deleteOne({ _id: room._id })
  ]);

  logEvent("admin_delete_room", { adminId: req.user.id, roomId: String(room._id) });
  return res.json({ message: "Room deleted and teams unassigned." });
}

export async function assignTeamsToRoom(req, res) {
  const { teamIds } = req.validatedBody;
  const room = await Room.findById(req.params.id);
  if (!room) {
    return res.status(404).json({ message: "Room not found." });
  }

  const uniqueIds = [...new Set(teamIds.map(String))];
  if (uniqueIds.length > room.capacity) {
    return res.status(400).json({
      message: `Room capacity exceeded: max ${room.capacity} teams allowed per room (attempted ${uniqueIds.length}).`
    });
  }

  // Clear teams previously in this room that were deselected, and assign selected teams
  await Team.updateMany(
    { roomId: room._id, _id: { $nin: uniqueIds } },
    { $set: { roomId: null } }
  );
  if (uniqueIds.length > 0) {
    await Team.updateMany({ _id: { $in: uniqueIds } }, { $set: { roomId: room._id } });
  }

  logEvent("admin_assign_room_teams", {
    adminId: req.user.id,
    roomId: String(room._id),
    count: uniqueIds.length
  });

  const board = await buildRoomProgressBoard(room._id, { includeCoins: true });
  return res.json({ message: "Room teams updated.", board });
}

export async function createRoomAdmin(req, res) {
  const room = await Room.findById(req.params.id);
  if (!room) {
    return res.status(404).json({ message: "Room not found." });
  }

  const { username, password, displayName, isActive } = req.validatedBody;
  const normalizedUsername = username.trim().toLowerCase();

  const [dupAdmin, dupRoomAdmin] = await Promise.all([
    Admin.exists({ username: normalizedUsername }),
    RoomAdmin.exists({ username: normalizedUsername })
  ]);
  if (dupAdmin || dupRoomAdmin) {
    return res.status(409).json({ message: "Username already in use by an admin or room admin." });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const roomAdmin = await RoomAdmin.create({
    username: normalizedUsername,
    displayName: (displayName || "").trim() || normalizedUsername,
    passwordHash,
    roomId: room._id,
    isActive: isActive ?? true
  });

  logEvent("admin_create_room_admin", {
    adminId: req.user.id,
    roomId: String(room._id),
    roomAdminId: String(roomAdmin._id),
    username: roomAdmin.username
  });

  return res.status(201).json({
    roomAdmin: {
      _id: roomAdmin._id,
      username: roomAdmin.username,
      displayName: roomAdmin.displayName,
      roomId: roomAdmin.roomId,
      role: roomAdmin.role,
      isActive: roomAdmin.isActive,
      createdAt: roomAdmin.createdAt
    }
  });
}

export async function updateRoomAdmin(req, res) {
  const { displayName, password, isActive, roomId } = req.validatedBody;
  const roomAdmin = await RoomAdmin.findById(req.params.id);
  if (!roomAdmin) {
    return res.status(404).json({ message: "Room Admin not found." });
  }

  if (roomId !== undefined) {
    const targetRoom = await Room.findById(roomId);
    if (!targetRoom) {
      return res.status(404).json({ message: "Target room not found." });
    }
    roomAdmin.roomId = targetRoom._id;
  }

  if (displayName !== undefined) roomAdmin.displayName = displayName.trim();
  if (isActive !== undefined) roomAdmin.isActive = isActive;
  if (password) {
    roomAdmin.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  }

  await roomAdmin.save();

  logEvent("admin_update_room_admin", {
    adminId: req.user.id,
    roomAdminId: String(roomAdmin._id)
  });

  const safe = roomAdmin.toObject();
  delete safe.passwordHash;
  return res.json({ roomAdmin: safe });
}

export async function deleteRoomAdmin(req, res) {
  const deleted = await RoomAdmin.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return res.status(404).json({ message: "Room Admin not found." });
  }

  logEvent("admin_delete_room_admin", {
    adminId: req.user.id,
    roomAdminId: String(deleted._id)
  });

  return res.json({ message: "Room Admin removed successfully." });
}

export async function getRoomProgressForAdmin(req, res) {
  const board = await buildRoomProgressBoard(req.params.id, { includeCoins: true });
  if (!board) {
    return res.status(404).json({ message: "Room not found." });
  }
  return res.json({ board });
}

/**
 * Dedicated read-only endpoint for a signed-in Room Admin:
 * - Always shows live Room Progress Board (per-round progress) for their assigned room.
 * - Unlocks the Room Leaderboard stage-by-stage as ALL active teams in the room cross
 *   each stage (`easy` -> `medium` -> `hard` -> `bonus`), showing scores strictly up to
 *   the highest stage completed by every team in the room.
 */
export async function getRoomAdminBoard(req, res) {
  const [settings, board] = await Promise.all([
    getSyncedEventSettings(),
    buildRoomProgressBoard(req.user.roomId, { includeCoins: false })
  ]);

  if (!board) {
    return res.status(404).json({ message: "Assigned room not found." });
  }

  const stageGate = computeRoomLeaderboardGate(board.teams);
  const roomLeaderboard = stageGate.leaderboardUnlocked
    ? await getAdminLeaderboard({
        roomId: req.user.roomId,
        stages: stageGate.includedStages
      })
    : [];

  return res.json({
    eventSettings: serializeEventStatus(settings),
    leaderboardUnlocked: stageGate.leaderboardUnlocked,
    stageGate,
    board,
    roomLeaderboard
  });
}
