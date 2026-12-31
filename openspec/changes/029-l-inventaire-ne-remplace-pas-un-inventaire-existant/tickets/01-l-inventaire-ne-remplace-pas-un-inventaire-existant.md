# 01 — L'inventaire ne remplace jamais un inventaire existant

**Bloqué par :** —
**Vérif :** tdd
**Fichiers :** `scripts/livraison.mjs`, `src/platform/instance/inventaire.ts`, `scripts/batir-site-jetable.mjs`, `tests/unit/inventaire-refus-de-l-emplacement.test.ts`, `tests/unit/gestes-en-ligne-de-commande.test.ts`, `tests/static/controle-d-instance-au-poste.test.ts`, `docs/livraison.md`

## Ce que ça livre

L'outil de livraison est celui de l'intégrateur. Son geste `inventaire` écrit, à l'emplacement désigné
par `--sortie`, un fichier daté `inventaire-<date>.md` que la personne qui livre complète ensuite à la
main. Après ce ticket, le geste ne remplace plus jamais un inventaire : si le fichier du jour est déjà
là, il s'arrête en le nommant et dit de le renommer ou de le retirer avant de relancer (SC-013).

**État du code.** Constaté sur `main` le 2026-12-31 : relancer le geste le même jour vers le même
emplacement remplace le fichier sans prévenir, colonnes remplies à la main comprises. Avant ses
lectures de la plateforme, l'outil contrôle les droits du dossier, et ceux du fichier du jour s'il
existe — pour pouvoir le remplacer. Il écrit ensuite un fichier provisoire, créé avec des droits
réservés à son propriétaire, et le met en place par un renommage, qui remplace la cible sans rien
dire. Les refus de l'emplacement sont rendus par une fonction pure, dans une forme commune qui finit
par « l'inventaire n'a pas été écrit ».

**Décision arbitrée par l'humain (2026-12-31).** Le geste refuse de remplacer. Aucune option ne force
le remplacement : retirer ou renommer le fichier est le geste voulu.

**Ce que ce ticket livre :**

- Avant toute lecture de la plateforme, l'outil regarde si l'emplacement porte déjà une entrée au nom
  du fichier du jour, quelle qu'elle soit : fichier, dossier, lien, même mort. Si oui, il s'arrête,
  code 1. Le message nomme l'emplacement et le fichier, dit qu'il n'est pas remplacé, dit de le
  renommer ou de le retirer puis de relancer, et finit comme les autres refus du geste.
- Le contrôle des droits du dossier reste. Celui des droits du fichier existant disparaît : il n'a
  plus d'objet.
- La mise en place du fichier ne peut plus remplacer : au lieu d'un renommage, un lien dur du
  provisoire vers le nom final, puis le retrait du provisoire. Un nom pris entre le contrôle et
  l'écriture donne le même refus ; le provisoire est retiré, la cible intacte.
- Un autre refus du disque à la mise en place est rendu par le refus d'écriture existant, avec sa
  raison ; l'outil ne se rabat pas sur un renommage.
- Le banc des vrais dépôts gagne un essai sur le vrai disque : un inventaire écrit, puis le geste
  relancé vers le même emplacement — refus, fichier d'origine intact à l'octet près, aucune lecture
  de la plateforme, aucun provisoire resté.
- `docs/livraison.md` le dit à l'étape de l'inventaire et au point sur ses refus.

**Dérogation de test déclarée.** Des tests existants figent le remplacement d'un inventaire du jour,
ou les droits du fichier existant : c'est le comportement que ce ticket retire. Ils sont retouchés
pour attendre le refus, sans retirer d'autre assertion, et nommés dans la PR.

**Hors périmètre.** Une option qui force le remplacement. Fusionner deux inventaires. Changer le nom
du fichier. Les autres gestes.

## Critères

- [ ] Quand l'inventaire est lancé vers un emplacement qui porte déjà le fichier daté du jour, le geste est refusé en nommant l'emplacement et le fichier ; le message dit de renommer ou de retirer ce fichier, puis de relancer ; le fichier présent est inchangé et aucune lecture ne part vers la plateforme   (SC-01a)
- [ ] Quand le nom du fichier daté du jour est pris par un dossier ou par un lien, le geste est refusé en nommant l'emplacement et le fichier ; rien n'est écrit, ni à cet emplacement ni là où le lien mène   (SC-01b)
- [ ] Quand l'emplacement est libre au lancement et que le fichier daté du jour y apparaît avant que le geste n'écrive, le geste est refusé en nommant l'emplacement et le fichier ; le fichier apparu est inchangé et aucun fichier provisoire ne reste   (SC-01c)
- [ ] Quand l'inventaire est lancé vers un emplacement qui ne porte pas le fichier daté du jour, le fichier daté de l'inventaire y est écrit, lisible de son seul propriétaire   (SC-01d)
- [ ] Quand l'emplacement porte un inventaire daté d'un autre jour, le fichier daté du jour est écrit, et l'inventaire de l'autre jour est inchangé   (SC-01e)
