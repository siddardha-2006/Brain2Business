/**
 * Validates req.body against a Zod schema.
 */
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const firstIssue = result.error.issues?.[0];
      return res.status(400).json({
        message: firstIssue?.message || "Invalid request payload.",
        issues: result.error.issues
      });
    }
    req.validatedBody = result.data;
    return next();
  };
}
