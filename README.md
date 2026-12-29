# Planificateur de projets

## Mettre en ligne (GitHub Pages)
1. Sur github.com : New repository, nom `planificateur`, Public.
2. Add file > Upload files : déposez tous les fichiers de ce dossier (pas le ZIP), puis Commit.
3. Settings > Pages > Deploy from a branch > `main` / `(root)` > Save.
4. Après quelques minutes : https://VOTRE-NOM.github.io/planificateur/

## Installer
- Android (Chrome) : bouton « Installer », ou menu ⋮ > Installer l’application.
- iPhone (Safari) : Partager > Sur l’écran d’accueil.

## Reprendre vos anciennes données
Dans l’ancien fichier : Sauvegarde > Afficher et copier. Dans la nouvelle application : collez, puis « Restaurer la sauvegarde » deux fois.

## Sécurité
- Données chiffrées (AES-256-GCM, clé dérivée du mot de passe) et chiffrées avant tout envoi en ligne.
- Verrouillage après 3 min sans activité, ou au retour après plus d’1 min ailleurs.
- Le code est public, pas vos données. Ne publiez jamais une sauvegarde.
- Tous les sites de VOTRE-NOM.github.io partagent le même stockage : n’y hébergez que du code de confiance.
- Cela ne protège pas d’un appareil infecté ni d’un mot de passe faible.

## Mise à jour
Après toute modification, changez le numéro de `planif-v2` (v3, v4…) dans sw.js.

## Firebase
1. Authentication : activer E-mail/Mot de passe.
2. Firestore : créer la base (mode production), puis publier le contenu de firestore.rules.
3. Créer votre compte dans l’application, puis désactiver les nouvelles inscriptions.
4. Mot de passe du compte différent du mot de passe de chiffrement.
