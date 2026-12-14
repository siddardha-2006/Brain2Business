/**
 * Minimal structured audit logger.
 * Never log passwords, passwordHash, JWTs, or answerConfig secrets.
 */
export function logEvent(action, details = {}) {
  const safeDetails = { ...details };
  delete safeDetails.password;
  delete safeDetails.passwordHash;
  delete safeDetails.token;
  delete safeDetails.answerConfig;

  console.log(
    JSON.stringify({
      ts: new Date().toISOString(),
      action,
      ...safeDetails
    })
  );
}
