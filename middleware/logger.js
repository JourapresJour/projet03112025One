// Middleware de logging
const logger = (req, res, next) => {
  const timestamp = new Date().toISOString();
  const method = req.method;
  const url = req.url;
  const ip = req.ip || req.connection.remoteAddress;
  
  console.log(`[${timestamp}] ${method} ${url} - IP: ${ip}`);
  
  // Sauvegarder les informations de log dans l'objet request pour un usage ultérieur
  req.requestTime = timestamp;
  req.clientIP = ip;
  
  next();
};

module.exports = logger;