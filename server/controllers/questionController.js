import { Question } from "../models/Question.js";
import { validateAndNormalizeImageUrl } from "../utils/urlValidator.js";
import { logEvent } from "../utils/logger.js";

export async function createQuestion(req, res) {
  const {
    title,
    questionText,
    stage,
    imageUrl,
    imageAlt,
    order,
    answerType,
    answerConfig,
    status
  } = req.validatedBody;

  const urlCheck = validateAndNormalizeImageUrl(imageUrl);
  if (!urlCheck.valid) {
    return res.status(400).json({ message: urlCheck.error });
  }

  const question = await Question.create({
    title: title?.trim() || "",
    questionText: questionText.trim(),
    stage,
    imageUrl: urlCheck.url,
    imageAlt: imageAlt?.trim() || "",
    order: order ?? 1,
    answerType: answerType || "pending",
    answerConfig: answerConfig ?? {},
    status: status || "draft"
  });

  logEvent("admin_create_question", {
    adminId: req.user.id,
    questionId: String(question._id),
    stage: question.stage,
    status: question.status
  });

  return res.status(201).json({ question });
}

export async function listQuestions(req, res) {
  const filter = {};
  if (req.query.stage) filter.stage = req.query.stage;
  if (req.query.status) filter.status = req.query.status;

  const questions = await Question.find(filter)
    .select("+answerConfig")
    .sort({ stage: 1, order: 1, createdAt: 1 })
    .lean();

  return res.json({ questions });
}

export async function getQuestionById(req, res) {
  const question = await Question.findById(req.params.id).select("+answerConfig").lean();
  if (!question) {
    return res.status(404).json({ message: "Question not found." });
  }
  return res.json({ question });
}

export async function updateQuestion(req, res) {
  const question = await Question.findById(req.params.id).select("+answerConfig");
  if (!question) {
    return res.status(404).json({ message: "Question not found." });
  }

  const data = req.validatedBody;

  if (data.imageUrl !== undefined) {
    const urlCheck = validateAndNormalizeImageUrl(data.imageUrl);
    if (!urlCheck.valid) {
      return res.status(400).json({ message: urlCheck.error });
    }
    question.imageUrl = urlCheck.url;
  }

  if (data.title !== undefined) question.title = data.title.trim();
  if (data.questionText !== undefined) question.questionText = data.questionText.trim();
  if (data.stage !== undefined) question.stage = data.stage;
  if (data.imageAlt !== undefined) question.imageAlt = data.imageAlt.trim();
  if (data.order !== undefined) question.order = data.order;
  if (data.answerType !== undefined) question.answerType = data.answerType;
  if (data.answerConfig !== undefined) question.answerConfig = data.answerConfig;
  if (data.status !== undefined) question.status = data.status;

  await question.save();

  logEvent("admin_update_question", {
    adminId: req.user.id,
    questionId: String(question._id),
    stage: question.stage,
    status: question.status
  });

  return res.json({ question });
}

export async function archiveOrDeleteQuestion(req, res) {
  const hardDelete = req.query.hard === "true";
  const question = await Question.findById(req.params.id);
  if (!question) {
    return res.status(404).json({ message: "Question not found." });
  }

  if (hardDelete) {
    await question.deleteOne();
    logEvent("admin_delete_question", { adminId: req.user.id, questionId: req.params.id });
    return res.json({ message: "Question deleted permanently." });
  }

  question.status = "archived";
  await question.save();
  logEvent("admin_archive_question", { adminId: req.user.id, questionId: String(question._id) });

  return res.json({ message: "Question archived successfully.", question });
}
