// src/routes/rapports.js
import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();
router.use(requireAuth);

// ─── GET /api/rapports ──────────────────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { role, id } = req.user;
    let where = {};

    if (role === 'CHEF_EQUIPE') where = { chefEquipeId: id };
    else if (role === 'CHEF_PROJET') where = { tache: { projet: { chefProjetId: id } } };

    const rapports = await prisma.rapport.findMany({
      where,
      include: {
        tache: { include: { projet: { select: { id: true, nom: true } } } },
        chefEquipe: { select: { id: true, nom: true } },
      },
      orderBy: { dateCreation: 'desc' },
    });
    res.json({ rapports });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/rapports/:id ──────────────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const rapport = await prisma.rapport.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        tache: { include: { projet: true } },
        chefEquipe: { select: { id: true, nom: true, email: true } },
      },
    });
    if (!rapport) return res.status(404).json({ error: 'Rapport non trouvé' });
    res.json({ rapport });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/rapports ─────────────────────────────────────────────────
// Upload de photos via FormData. Met aussi à jour la tâche.
router.post(
  '/',
  requireRole('CHEF_EQUIPE', 'CHEF_PROJET'),
  upload.array('photos', 5),
  async (req, res, next) => {
    try {
      const { tacheId, titre, description, statutTache, avancement, observations } = req.body;

      if (!tacheId || !titre || !description) {
        return res.status(400).json({ error: 'Tâche, titre et description requis' });
      }

      const photos = (req.files || []).map((f) => `/uploads/${f.filename}`);

      const rapport = await prisma.rapport.create({
        data: {
          tacheId: parseInt(tacheId),
          chefEquipeId: req.user.id,
          titre,
          description,
          statutTache: statutTache || 'EN_COURS',
          avancement: parseInt(avancement) || 0,
          observations,
          photos: photos.length ? JSON.stringify(photos) : null,
        },
      });

      // Met à jour la tâche correspondante
      await prisma.tache.update({
        where: { id: parseInt(tacheId) },
        data: {
          statut: statutTache || 'EN_COURS',
          avancement: parseInt(avancement) || 0,
        },
      });

      res.status(201).json({ rapport });
    } catch (err) {
      next(err);
    }
  }
);

// ─── DELETE /api/rapports/:id ───────────────────────────────────────────
router.delete('/:id', requireRole('ADMIN', 'CHEF_EQUIPE'), async (req, res, next) => {
  try {
    await prisma.rapport.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
