# 02 — Le fichier d'instance du dépôt est gardé quand aucun n'est désigné

**Bloqué par :** 01
**Vérif :** tdd
**Fichiers :** `scripts/livraison.mjs`, `src/platform/instance/depot-du-client.ts`, `scripts/batir-site-jetable.mjs`, `tests/unit/depot-du-client.test.ts`, `tests/static/depot-du-client-statique.test.ts`

## Ce que ça livre

Pour faire passer une instance à une nouvelle version, l'intégrateur ne devrait rien avoir à
fournir qui soit propre au client : le fichier d'instance est déjà dans le dépôt (FR-105).
Aujourd'hui la préparation l'exige à chaque appel, et le fichier désigné écrase celui du dépôt.
L'intégrateur doit donc retrouver ou recopier un fichier qu'il n'a plus de raison de détenir.

Après ce ticket, sur un dépôt déjà préparé, la préparation garde le fichier d'instance du dépôt
quand aucun n'est désigné.

**Ce que ce ticket livre :**

- Sans fichier d'instance désigné, sur un dépôt qui porte déjà un enregistrement, la préparation
  lit le fichier d'instance tel que le dépôt l'enregistre, le relit comme le fait la construction,
  puis le repose tel quel, octet pour octet.
- Si ce fichier n'est plus admis, la préparation s'arrête en nommant le champ en cause, avant
  toute écriture : le dépôt n'est pas modifié.
- Sur un dépôt vide, l'absence de fichier d'instance reste un refus, qui le dit.
- Avec un fichier d'instance désigné, le comportement actuel est gardé : le fichier désigné
  remplace celui du dépôt. C'est la voie, rare, pour changer une valeur d'instance.
- Le message d'usage du geste dit que le fichier d'instance est facultatif sur un dépôt déjà
  préparé.

**État du code.** La lecture des options du geste refuse l'appel sans fichier d'instance. La
préparation lit le fichier désigné sur le disque, le valide par la lecture de la construction, et
l'écrit dans l'arbre composé. Le banc des vrais dépôts porte, depuis le ticket 01, un produit
d'essai à deux étiquettes et des dépôts déjà préparés.

**Décisions à respecter.** Le fichier d'instance n'est lu que par le module prévu pour cela (I19,
ADR-0034). Tout est composé et vérifié avant la première écriture dans le dépôt : un refus le
laisse intact. La clé d'accès de la personne qui livre n'est confiée à aucune commande que le geste
lance (change 022). Les tests unitaires jugent la logique décidable ; le banc joue le geste sur de
vrais dépôts et le test statique juge sa consigne (ADR-0014).

**Hors périmètre.** L'inscription de la version et le refus d'un retour en arrière (03), le clone
en retard (04). Un moyen de modifier une valeur d'instance sans fournir le fichier entier.

**Références.** `design.md` (D2) et `security-review.md` du change, ADR-0034, invariants I8 et I19.

## Critères

- [ ] Quand la préparation est rejouée avec une version plus récente, sans désigner de fichier d'instance, le fichier d'instance du dépôt est identique à ce qu'il était   (SC-02a)
- [ ] Quand la préparation est rejouée sans désigner de fichier d'instance, et que celui du dépôt serait refusé par la construction, la préparation s'arrête en nommant le champ en cause, et le dépôt n'est pas modifié   (SC-02b)
- [ ] Quand la préparation est lancée sur un dépôt vide sans désigner de fichier d'instance, la préparation s'arrête en le disant, et le dépôt n'est pas modifié   (SC-02c)
