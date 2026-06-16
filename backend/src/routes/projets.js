// src/routes/projets.js
import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// ─── GET /api/projets ───────────────────────────────────────────────────
// Admin & inspecteur voient tout. Chef de projet voit les siens.
// Chef d'équipe voit ceux où il est assigné via ses équipes/tâches.
router.get('/', async (req, res, next) => {
  try {
    const { role, id } = req.user;
    let where = {};

    if (role === 'CHEF_PROJET') {
      where = { chefProjetId: id };
    } else if (role === 'CHEF_EQUIPE') {
      where = {
        OR: [
          { equipes: { some: { chefEquipeId: id } } },
          { taches: { some: { assigneAId: id } } },
        ],
      };
    }

    const projets = await prisma.projet.findMany({
      where,
      include: {
        chefProjet: { select: { id: true, nom: true, email: true } },
        _count: { select: { taches: true, equipes: true, inspections: true } },
      },
      orderBy: { dateCreation: 'desc' },
    });

    res.json({ projets });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/projets/:id ───────────────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const projet = await prisma.projet.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        chefProjet: { select: { id: true, nom: true, email: true } },
        taches: {
          include: { assigneA: { select: { id: true, nom: true } } },
          orderBy: { dateCreation: 'desc' },
        },
        equipes: {
          include: {
            chefEquipe: { select: { id: true, nom: true } },
            membres: { include: { utilisateur: { select: { id: true, nom: true } } } },
          },
        },
        inspections: {
          include: { inspecteur: { select: { id: true, nom: true } } },
          orderBy: { dateInspection: 'desc' },
        },
      },
    });

    if (!projet) return res.status(404).json({ error: 'Projet non trouvé' });
    res.json({ projet });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/projets ──────────────────────────────────────────────────
router.post('/', requireRole('ADMIN', 'CHEF_PROJET'), async (req, res, next) => {
  try {
    const { nom, description, dateDebut, dateFin, statut, priorite, budget, chefProjetId } = req.body;

    if (!nom || !dateDebut || !dateFin) {
      return res.status(400).json({ error: 'Nom, date début et date fin requis' });
    }

    const projet = await prisma.projet.create({
      data: {
        nom,
        description,
        dateDebut: new Date(dateDebut),
        dateFin: new Date(dateFin),
        statut: statut || 'EN_ATTENTE',
        priorite: priorite || 'NORMALE',
        budget: budget ? parseFloat(budget) : null,
        chefProjetId: chefProjetId || req.user.id,
      },
    });

    res.status(201).json({ projet });
  } catch (err) {
    next(err);
  }
});

// ─── PUT /api/projets/:id ───────────────────────────────────────────────
router.put('/:id', requireRole('ADMIN', 'CHEF_PROJET'), async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const data = { ...req.body };
    if (data.dateDebut) data.dateDebut = new Date(data.dateDebut);
    if (data.dateFin) data.dateFin = new Date(data.dateFin);
    if (data.budget !== undefined) data.budget = data.budget ? parseFloat(data.budget) : null;

    const projet = await prisma.projet.update({ where: { id }, data });
    res.json({ projet });
  } catch (err) {
    next(err);
  }
});

// ─── DELETE /api/projets/:id ────────────────────────────────────────────
router.delete('/:id', requireRole('ADMIN'), async (req, res, next) => {
  try {
    await prisma.projet.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
