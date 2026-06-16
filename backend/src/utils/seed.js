// src/utils/seed.js
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import prisma from './prisma.js';

async function main() {
  console.log('🌱 Seed en cours...');

  const motDePasse = await bcrypt.hash('password123', 10);

  // Vide tout (ordre important pour les FK)
  await prisma.rapport.deleteMany();
  await prisma.inspection.deleteMany();
  await prisma.membreEquipe.deleteMany();
  await prisma.equipe.deleteMany();
  await prisma.tache.deleteMany();
  await prisma.projet.deleteMany();
  await prisma.utilisateur.deleteMany();

  // Utilisateurs
  const admin = await prisma.utilisateur.create({
    data: { nom: 'Admin MEE', email: 'admin@mee.cm', motDePasse, role: 'ADMIN', telephone: '+237 670 000 001' },
  });

  const chefProjet = await prisma.utilisateur.create({
    data: { nom: 'Jean Mbarga', email: 'chef.projet@mee.cm', motDePasse, role: 'CHEF_PROJET', telephone: '+237 670 000 002' },
  });

  const chefEquipe = await prisma.utilisateur.create({
    data: { nom: 'Audrey Kougoum', email: 'chef.equipe@mee.cm', motDePasse, role: 'CHEF_EQUIPE', telephone: '+237 670 000 003' },
  });

  const inspecteur = await prisma.utilisateur.create({
    data: { nom: 'Paul Nkomo', email: 'inspecteur@mee.cm', motDePasse, role: 'INSPECTEUR', telephone: '+237 670 000 004' },
  });

  const membre1 = await prisma.utilisateur.create({
    data: { nom: 'Marie Eyenga', email: 'marie@mee.cm', motDePasse, role: 'CHEF_EQUIPE', telephone: '+237 670 000 005' },
  });

  // Projets
  const projet1 = await prisma.projet.create({
    data: {
      nom: 'Construction barrage hydroélectrique de Nachtigal',
      description: 'Projet d\'extension de la centrale hydroélectrique de Nachtigal Amont sur le fleuve Sanaga.',
      dateDebut: new Date('2025-01-15'),
      dateFin: new Date('2026-12-31'),
      statut: 'EN_COURS',
      priorite: 'HAUTE',
      budget: 1500000000,
      chefProjetId: chefProjet.id,
    },
  });

  const projet2 = await prisma.projet.create({
    data: {
      nom: 'Réhabilitation réseau électrique Yaoundé Centre',
      description: 'Modernisation du réseau de distribution électrique du centre-ville de Yaoundé.',
      dateDebut: new Date('2025-03-01'),
      dateFin: new Date('2025-12-31'),
      statut: 'EN_COURS',
      priorite: 'NORMALE',
      budget: 450000000,
      chefProjetId: chefProjet.id,
    },
  });

  // Équipe
  const equipe1 = await prisma.equipe.create({
    data: {
      nom: 'Équipe Génie Civil Nachtigal',
      description: 'Équipe en charge des travaux de génie civil du barrage',
      chefEquipeId: chefEquipe.id,
      projetId: projet1.id,
    },
  });

  await prisma.membreEquipe.create({
    data: { equipeId: equipe1.id, utilisateurId: membre1.id },
  });

  // Tâches
  await prisma.tache.create({
    data: {
      titre: 'Étude géotechnique du site',
      description: 'Réaliser les sondages et analyses de sol',
      dateDebut: new Date('2025-01-20'),
      dateFinPrevue: new Date('2025-03-30'),
      statut: 'TERMINE',
      priorite: 'HAUTE',
      avancement: 100,
      projetId: projet1.id,
      assigneAId: chefEquipe.id,
    },
  });

  await prisma.tache.create({
    data: {
      titre: 'Coulage des fondations',
      description: 'Mise en œuvre du béton armé pour les fondations principales',
      dateDebut: new Date('2025-04-01'),
      dateFinPrevue: new Date('2025-08-30'),
      statut: 'EN_COURS',
      priorite: 'URGENTE',
      avancement: 65,
      projetId: projet1.id,
      assigneAId: chefEquipe.id,
    },
  });

  await prisma.tache.create({
    data: {
      titre: 'Audit du réseau existant',
      description: 'Diagnostic complet de l\'état du réseau actuel',
      dateDebut: new Date('2025-03-05'),
      dateFinPrevue: new Date('2025-04-15'),
      statut: 'EN_RETARD',
      priorite: 'HAUTE',
      avancement: 80,
      projetId: projet2.id,
      assigneAId: chefEquipe.id,
    },
  });

  // Inspection
  await prisma.inspection.create({
    data: {
      projetId: projet1.id,
      inspecteurId: inspecteur.id,
      dateInspection: new Date('2025-05-10'),
      observations: 'Site bien sécurisé, équipements conformes aux normes',
      recommandations: 'Renforcer le port des EPI pour tous les ouvriers',
      statut: 'TERMINE',
      conforme: true,
    },
  });

  console.log('✅ Seed terminé !');
  console.log('');
  console.log('Comptes de test (mot de passe : password123) :');
  console.log('  • admin@mee.cm          (ADMIN)');
  console.log('  • chef.projet@mee.cm    (CHEF_PROJET)');
  console.log('  • chef.equipe@mee.cm    (CHEF_EQUIPE)');
  console.log('  • inspecteur@mee.cm     (INSPECTEUR)');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
