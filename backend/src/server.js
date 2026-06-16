// src/server.js
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './routes/auth.js';
import projetRoutes from './routes/projets.js';
import tacheRoutes from './routes/taches.js';
import rapportRoutes from './routes/rapports.js';
import equipeRoutes from './routes/equipes.js';
import inspectionRoutes from './routes/inspections.js';
import utilisateurRoutes from './routes/utilisateurs.js';
import statsRoutes from './routes/stats.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ─── Middlewares globaux ────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('dev'));

// Fichiers uploadés accessibles publiquement
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// ─── Health check ───────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'MEE Cameroun API', time: new Date() });
});

// ─── Routes ─────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/projets', projetRoutes);
app.use('/api/taches', tacheRoutes);
app.use('/api/rapports', rapportRoutes);
app.use('/api/equipes', equipeRoutes);
app.use('/api/inspections', inspectionRoutes);
app.use('/api/utilisateurs', utilisateurRoutes);
app.use('/api/stats', statsRoutes);

// ─── Gestion d'erreurs ──────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('❌ Erreur:', err);
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Erreur serveur',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Route non trouvée' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`✅ Serveur démarré sur http://localhost:${PORT}`);
});
