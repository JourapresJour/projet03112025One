// Middleware d'authentification
const auth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Token d\'authentification manquant ou invalide',
      message: 'Utilisez le format: Bearer <token>'
    });
  }
  
  const token = authHeader.split(' ')[1];
  
  // Vérification basique du token (dans une vraie application, on vérifierait un JWT)
  if (!token || !token.startsWith('fake-jwt-token-')) {
    return res.status(401).json({
      error: 'Token invalide',
      message: 'Le token fourni n\'est pas valide'
    });
  }
  
  // Extraire l'ID utilisateur du token (simulation)
  try {
    const tokenParts = token.split('-');
    const userId = parseInt(tokenParts[3]);
    
    // Ajouter l'ID utilisateur à la requête pour les routes suivantes
    req.userId = userId;
    req.userToken = token;
    
    next();
  } catch (error) {
    return res.status(401).json({
      error: 'Token mal formé',
      message: 'Impossible de décoder le token'
    });
  }
};

module.exports = auth;