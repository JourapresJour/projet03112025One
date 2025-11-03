const express = require('express');
const bcrypt = require('bcryptjs');
const Joi = require('joi');
const logger = require('./middleware/logger');
const auth = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware global
app.use(express.json());
app.use(logger);

// Données simulées (en mémoire)
let users = [
  {
    id: 1,
    name: 'John Doe',
    email: 'john@example.com',
    password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
    age: 30
  }
];

// Schéma de validation avec Joi
const userSchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  age: Joi.number().integer().min(0).max(120).optional()
});

const updateUserSchema = Joi.object({
  name: Joi.string().min(2).max(50),
  email: Joi.string().email(),
  password: Joi.string().min(6),
  age: Joi.number().integer().min(0).max(120)
}).min(1);

// Middleware de validation
const validateUser = (req, res, next) => {
  const { error } = userSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      error: 'Données utilisateur invalides',
      details: error.details[0].message
    });
  }
  next();
};

const validateUpdateUser = (req, res, next) => {
  const { error } = updateUserSchema.validate(req.body);
  if (error) {
    return res.status(400).json({
      error: 'Données de mise à jour invalides',
      details: error.details[0].message
    });
  }
  next();
};

// Routes CRUD

// GET /users - Récupérer tous les utilisateurs
app.get('/users', auth, (req, res) => {
  try {
    // Retourner les utilisateurs sans les mots de passe
    const usersWithoutPasswords = users.map(user => {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
    
    res.json({
      message: 'Utilisateurs récupérés avec succès',
      data: usersWithoutPasswords,
      count: usersWithoutPasswords.length
    });
  } catch (error) {
    res.status(500).json({
      error: 'Erreur serveur lors de la récupération des utilisateurs'
    });
  }
});

// GET /users/:id - Récupérer un utilisateur par ID
app.get('/users/:id', auth, (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const user = users.find(u => u.id === userId);
    
    if (!user) {
      return res.status(404).json({
        error: 'Utilisateur non trouvé'
      });
    }
    
    // Retourner l'utilisateur sans le mot de passe
    const { password, ...userWithoutPassword } = user;
    res.json({
      message: 'Utilisateur récupéré avec succès',
      data: userWithoutPassword
    });
  } catch (error) {
    res.status(500).json({
      error: 'Erreur serveur lors de la récupération de l\'utilisateur'
    });
  }
});

// POST /users - Créer un nouvel utilisateur
app.post('/users', validateUser, async (req, res) => {
  try {
    const { name, email, password, age } = req.body;
    
    // Vérifier si l'email existe déjà
    const existingUser = users.find(u => u.email === email);
    if (existingUser) {
      return res.status(409).json({
        error: 'Un utilisateur avec cet email existe déjà'
      });
    }
    
    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Créer le nouvel utilisateur
    const newUser = {
      id: users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1,
      name,
      email,
      password: hashedPassword,
      age: age || null
    };
    
    users.push(newUser);
    
    // Retourner la réponse sans le mot de passe
    const { password: _, ...userResponse } = newUser;
    
    res.status(201).json({
      message: 'Utilisateur créé avec succès',
      data: userResponse
    });
  } catch (error) {
    res.status(500).json({
      error: 'Erreur serveur lors de la création de l\'utilisateur'
    });
  }
});

// PUT /users/:id - Mettre à jour un utilisateur
app.put('/users/:id', auth, validateUpdateUser, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const userIndex = users.findIndex(u => u.id === userId);
    
    if (userIndex === -1) {
      return res.status(404).json({
        error: 'Utilisateur non trouvé'
      });
    }
    
    const { name, email, password, age } = req.body;
    
    // Vérifier si l'email existe déjà pour un autre utilisateur
    if (email && email !== users[userIndex].email) {
      const existingUser = users.find(u => u.email === email && u.id !== userId);
      if (existingUser) {
        return res.status(409).json({
          error: 'Un utilisateur avec cet email existe déjà'
        });
      }
    }
    
    // Mettre à jour les champs
    if (name) users[userIndex].name = name;
    if (email) users[userIndex].email = email;
    if (age !== undefined) users[userIndex].age = age;
    
    // Hasher le nouveau mot de passe s'il est fourni
    if (password) {
      users[userIndex].password = await bcrypt.hash(password, 10);
    }
    
    // Retourner l'utilisateur mis à jour sans le mot de passe
    const { password: _, ...updatedUser } = users[userIndex];
    
    res.json({
      message: 'Utilisateur mis à jour avec succès',
      data: updatedUser
    });
  } catch (error) {
    res.status(500).json({
      error: 'Erreur serveur lors de la mise à jour de l\'utilisateur'
    });
  }
});

// DELETE /users/:id - Supprimer un utilisateur
app.delete('/users/:id', auth, (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const userIndex = users.findIndex(u => u.id === userId);
    
    if (userIndex === -1) {
      return res.status(404).json({
        error: 'Utilisateur non trouvé'
      });
    }
    
    const deletedUser = users.splice(userIndex, 1)[0];
    const { password, ...userWithoutPassword } = deletedUser;
    
    res.json({
      message: 'Utilisateur supprimé avec succès',
      data: userWithoutPassword
    });
  } catch (error) {
    res.status(500).json({
      error: 'Erreur serveur lors de la suppression de l\'utilisateur'
    });
  }
});

// Route de login pour obtenir un token
app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Validation basique
    if (!email || !password) {
      return res.status(400).json({
        error: 'Email et mot de passe requis'
      });
    }
    
    // Trouver l'utilisateur
    const user = users.find(u => u.email === email);
    if (!user) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }
    
    // Vérifier le mot de passe
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Email ou mot de passe incorrect'
      });
    }
    
    // Générer un token JWT simple (simulé)
    const token = `fake-jwt-token-${user.id}-${Date.now()}`;
    
    res.json({
      message: 'Connexion réussie',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        age: user.age
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Erreur serveur lors de la connexion'
    });
  }
});

// Route 404
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route non trouvée'
  });
});

// Middleware de gestion d'erreurs
app.use((error, req, res, next) => {
  console.error('Erreur:', error);
  res.status(500).json({
    error: 'Erreur interne du serveur'
  });
});

// Démarrer le serveur
app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur le port ${PORT}`);
  console.log(`📚 API User Management disponible sur http://localhost:${PORT}`);
});

module.exports = app;