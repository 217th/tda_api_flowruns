function shouldLog(level, severity) {
  const order = {
    DEBUG: 10,
    INFO: 20,
    WARNING: 30,
    ERROR: 40
  };
  return (order[severity] || 20) >= (order[level] || 20);
}

function createLogger({ serviceName, envName, level = "INFO" }) {
  const normalizedLevel = String(level || "INFO").toUpperCase();

  function log({ severity = "INFO", event, message, requestId, ...extra }) {
    const normalizedSeverity = String(severity).toUpperCase();
    if (!shouldLog(normalizedLevel, normalizedSeverity)) {
      return;
    }

    const payload = {
      service: serviceName,
      env: envName,
      event: event || "log",
      severity: normalizedSeverity,
      message: message || event || "log",
      time: new Date().toISOString(),
      requestId: requestId || "n/a",
      ...extra
    };

    console.log(JSON.stringify(payload));
  }

  return { log };
}

module.exports = {
  createLogger
};

