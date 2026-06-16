// src/routes/inspections.js
import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// ─── GET /api/inspections ───────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { role, id } = req.user;
    let where = {};
    if (role === 'INSPECTEUR') where = { inspecteurId: id };
    else if (role === 'CHEF_PROJET') where = { projet: { chefProjetId: id } };

    const inspections = await prisma.inspection.findMany({
      where,
      include: {
        projet: { select: { id: true, nom: true } },
        inspecteur: { select: { id: true, nom: true } },
      },
      orderBy: { dateInspection: 'desc' },
    });
    res.json({ inspections });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/inspections/:id ───────────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const inspection = await prisma.inspection.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        projet: true,
        inspecteur: { select: { id: true, nom: true, email: true } },
      },
    });
    if (!inspection) return res.status(404).json({ error: 'Inspection non trouvée' });
    res.json({ inspection });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/inspections ──────────────────────────────────────────────
router.post('/', requireRole('ADMIN', 'INSPECTEUR'), async (req, res, next) => {
  try {
    const { projetId, dateInspection, observations, recommandations, statut, conforme } = req.body;
    if (!projetId || !dateInspection) {
      return res.status(400).json({ error: 'Projet et date requis' });
    }

    const inspection = await prisma.inspection.create({
      data: {
        projetId: parseInt(projetId),
        inspecteurId: req.user.id,
        dateInspection: new Date(dateInspection),
        observations, recommandations,
        statut: statut || 'EN_ATTENTE',
        conforme: conforme === undefined ? null : Boolean(conforme),
      },
    });
    res.status(201).json({ inspection });
  } catch (err) {
    next(err);
  }
});

// ─── PUT /api/inspections/:id ───────────────────────────────────────────
router.put('/:id', requireRole('ADMIN', 'INSPECTEUR'), async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const data = { ...req.body };
    if (data.dateInspection) data.dateInspection = new Date(data.dateInspection);
    if (data.projetId) data.projetId = parseInt(data.projetId);
    if (data.conforme !== undefined) data.conforme = Boolean(data.conforme);

    const inspection = await prisma.inspection.update({ where: { id }, data });
    res.json({ inspection });
  } catch (err) {
    next(err);
  }
});

// ─── DELETE /api/inspections/:id ────────────────────────────────────────
router.delete('/:id', requireRole('ADMIN'), async (req, res, next) => {
  try {
    await prisma.inspection.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
