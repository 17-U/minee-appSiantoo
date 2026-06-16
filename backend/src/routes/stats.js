// src/routes/stats.js
import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// ─── GET /api/stats/dashboard ───────────────────────────────────────────
// Retourne les stats adaptées au rôle de l'utilisateur connecté
router.get('/dashboard', async (req, res, next) => {
  try {
    const { id, role } = req.user;

    if (role === 'ADMIN') {
      const [totalProjets, totalTaches, totalUsers, totalInspections,
             projetsEnCours, tachesEnRetard] = await Promise.all([
        prisma.projet.count(),
        prisma.tache.count(),
        prisma.utilisateur.count(),
        prisma.inspection.count(),
        prisma.projet.count({ where: { statut: 'EN_COURS' } }),
        prisma.tache.count({ where: { statut: 'EN_RETARD' } }),
      ]);
      return res.json({
        totalProjets, totalTaches, totalUsers, totalInspections,
        projetsEnCours, tachesEnRetard,
      });
    }

    if (role === 'CHEF_PROJET') {
      const [totalProjets, projetsEnCours, projetsTermines, totalTaches, tachesEnRetard] =
        await Promise.all([
          prisma.projet.count({ where: { chefProjetId: id } }),
          prisma.projet.count({ where: { chefProjetId: id, statut: 'EN_COURS' } }),
          prisma.projet.count({ where: { chefProjetId: id, statut: 'TERMINE' } }),
          prisma.tache.count({ where: { projet: { chefProjetId: id } } }),
          prisma.tache.count({ where: { projet: { chefProjetId: id }, statut: 'EN_RETARD' } }),
        ]);
      return res.json({
        totalProjets, projetsEnCours, projetsTermines, totalTaches, tachesEnRetard,
      });
    }

    if (role === 'CHEF_EQUIPE') {
      const [totalEquipes, totalTaches, tachesEnCours, tachesTerminees, totalRapports] =
        await Promise.all([
          prisma.equipe.count({ where: { chefEquipeId: id } }),
          prisma.tache.count({ where: { assigneAId: id } }),
          prisma.tache.count({ where: { assigneAId: id, statut: 'EN_COURS' } }),
          prisma.tache.count({ where: { assigneAId: id, statut: 'TERMINE' } }),
          prisma.rapport.count({ where: { chefEquipeId: id } }),
        ]);
      return res.json({
        totalEquipes, totalTaches, tachesEnCours, tachesTerminees, totalRapports,
      });
    }

    if (role === 'INSPECTEUR') {
      const [totalInspections, enCours, terminees, enAttente] = await Promise.all([
        prisma.inspection.count({ where: { inspecteurId: id } }),
        prisma.inspection.count({ where: { inspecteurId: id, statut: 'EN_COURS' } }),
        prisma.inspection.count({ where: { inspecteurId: id, statut: 'TERMINE' } }),
        prisma.inspection.count({ where: { inspecteurId: id, statut: 'EN_ATTENTE' } }),
      ]);
      return res.json({ totalInspections, enCours, terminees, enAttente });
    }

    res.json({});
  } catch (err) {
    next(err);
  }
});

export default router;
