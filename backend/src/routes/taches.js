// src/routes/taches.js
import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// ─── GET /api/taches ────────────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { role, id } = req.user;
    const { projetId, statut } = req.query;

    let where = {};
    if (projetId) where.projetId = parseInt(projetId);
    if (statut) where.statut = statut;

    if (role === 'CHEF_EQUIPE') {
      where = {
        ...where,
        OR: [
          { assigneAId: id },
          { projet: { equipes: { some: { chefEquipeId: id } } } },
        ],
      };
    } else if (role === 'CHEF_PROJET') {
      where = { ...where, projet: { chefProjetId: id } };
    }

    const taches = await prisma.tache.findMany({
      where,
      include: {
        projet: { select: { id: true, nom: true } },
        assigneA: { select: { id: true, nom: true } },
      },
      orderBy: { dateFinPrevue: 'asc' },
    });

    res.json({ taches });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/taches/:id ────────────────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const tache = await prisma.tache.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        projet: true,
        assigneA: { select: { id: true, nom: true } },
        rapports: {
          include: { chefEquipe: { select: { id: true, nom: true } } },
          orderBy: { dateCreation: 'desc' },
        },
      },
    });
    if (!tache) return res.status(404).json({ error: 'Tâche non trouvée' });
    res.json({ tache });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/taches ───────────────────────────────────────────────────
router.post('/', requireRole('ADMIN', 'CHEF_PROJET', 'CHEF_EQUIPE'), async (req, res, next) => {
  try {
    const { titre, description, dateDebut, dateFinPrevue, statut, priorite, projetId, assigneAId } = req.body;
    if (!titre || !dateDebut || !dateFinPrevue || !projetId) {
      return res.status(400).json({ error: 'Titre, dates et projet requis' });
    }

    const tache = await prisma.tache.create({
      data: {
        titre, description,
        dateDebut: new Date(dateDebut),
        dateFinPrevue: new Date(dateFinPrevue),
        statut: statut || 'A_FAIRE',
        priorite: priorite || 'NORMALE',
        projetId: parseInt(projetId),
        assigneAId: assigneAId ? parseInt(assigneAId) : null,
      },
    });
    res.status(201).json({ tache });
  } catch (err) {
    next(err);
  }
});

// ─── PUT /api/taches/:id ────────────────────────────────────────────────
router.put('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const data = { ...req.body };
    if (data.dateDebut) data.dateDebut = new Date(data.dateDebut);
    if (data.dateFinPrevue) data.dateFinPrevue = new Date(data.dateFinPrevue);
    if (data.avancement !== undefined) data.avancement = parseInt(data.avancement);
    if (data.projetId) data.projetId = parseInt(data.projetId);
    if (data.assigneAId) data.assigneAId = parseInt(data.assigneAId);

    const tache = await prisma.tache.update({ where: { id }, data });
    res.json({ tache });
  } catch (err) {
    next(err);
  }
});

// ─── DELETE /api/taches/:id ─────────────────────────────────────────────
router.delete('/:id', requireRole('ADMIN', 'CHEF_PROJET'), async (req, res, next) => {
  try {
    await prisma.tache.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
