/**
 * Ticket 06 du change 020 — l'outil de livraison prépare le dépôt du client
 * depuis une version du produit. Le geste `depot` est joué pour de vrai, avec
 * git, par `scripts/batir-site-jetable.mjs` (pretest) ; il consigne dans
 * `.wrangler/depot-du-client/resultat.json` les fichiers de chaque dépôt,
 * l'état de la branche des images et l'issue d'une construction depuis chaque
 * dépôt préparé. Le test juge ce résultat.
 */
import { describe, it, expect } from 'vitest';
import { IDENTITE_DE_LIVRAISON, identiteDeLaFiche } from '../../src/platform/instance/depot-du-client.ts';

interface Construction {
  readonly code: number | null;
  readonly sortie: string;
  readonly pagesProduites: string[];
}
interface Etat {
  readonly fichiers: Record<string, string> | null;
  readonly images: Record<string, string> | null;
  readonly commitImages: string | null;
  readonly contenu: string | null;
  readonly entreesALaRacine: string[];
  readonly personnes: Personnes[] | null;
  readonly personnesImages: Personnes[] | null;
}
interface Personnes {
  readonly auteurNom: string;
  readonly auteurAdresse: string;
  readonly poseurNom: string;
  readonly poseurAdresse: string;
}
interface Geste {
  readonly code: number | null;
  readonly sortie: string;
}
interface Resultat {
  readonly poste: { nom: string; adresse: string };
  readonly depots: Record<string, Etat & { geste: Geste; construction: Construction }>;
  readonly rejeu: { avant: Etat; apres: Etat; geste: Geste; propre: boolean };
  readonly refus: { geste: Geste; aUnCommit: boolean; aUneBrancheMedia: boolean; entreesALaRacine: string[] };
}

const RESULTAT = import.meta.glob<string>('/.wrangler/depot-du-client/resultat.json', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const INSTANCE_A = import.meta.glob<string>('/.wrangler/depot-du-client/instances/a.json', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const INSTANCE_POSEE_A = import.meta.glob<string>('/.wrangler/depot-du-client/a/arbre/instance.json', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const FICHES = import.meta.glob<string>('/.wrangler/depot-du-client/a/arbre/content/medias/*.json', {
  query: '?raw',
  import: 'default',
  eager: true,
});
// Le produit jetable porte bien ce que le dépôt du client ne doit pas porter.
const AUTOMATISATION_DU_PRODUIT = import.meta.glob<string>('/.wrangler/depot-du-client/produit/.github/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const TRAVAIL_DU_PRODUIT = import.meta.glob<string>(
  [
    '/.wrangler/depot-du-client/produit/CLAUDE.md',
    '/.wrangler/depot-du-client/produit/docs/*.md',
    '/.wrangler/depot-du-client/produit/openspec/**/*',
    '/.wrangler/depot-du-client/produit/.claude/**/*',
  ],
  { query: '?raw', import: 'default', eager: true },
);

function lire(): Resultat {
  const valeurs = Object.values(RESULTAT);
  expect(valeurs.length, 'dépôts absents : lancer `node scripts/batir-site-jetable.mjs`').toBe(1);
  return JSON.parse(valeurs[0]) as Resultat;
}

function fichiersDe(depot: Etat): string[] {
  expect(depot.fichiers, 'le dépôt doit porter un commit').not.toBeNull();
  return Object.keys(depot.fichiers ?? {});
}

describe('préparation du dépôt du client', () => {
  it('SC-06a — sur un dépôt vide, le dépôt reçoit les fichiers de la version, le fichier d\'instance fourni et un contenu de départ', () => {
    const { depots } = lire();
    const a = depots.a;
    const fichiers = fichiersDe(a);

    expect(a.geste.code).toBe(0);
    for (const attendu of ['package.json', 'astro.config.ts', 'wrangler.jsonc', 'src/core/reglages/coordonnees.ts', 'scripts/livraison.mjs']) {
      expect(fichiers, attendu).toContain(attendu);
    }
    expect(fichiers.some((chemin) => chemin.startsWith('content/pages/') && chemin.endsWith('page.json'))).toBe(true);

    const fourni = Object.values(INSTANCE_A)[0];
    const pose = Object.values(INSTANCE_POSEE_A)[0];
    expect(fourni).toBeDefined();
    expect(pose).toBe(fourni);
    expect(JSON.parse(pose) as { domain: string }).toMatchObject({ domain: 'client-a.colibri.test' });
  });

  it('SC-06b — sur un dépôt vide, la branche des images porte chaque image que le contenu de départ désigne, et la construction aboutit', () => {
    const a = lire().depots.a;
    const fiches = Object.values(FICHES);
    expect(fiches.length, 'le contenu de départ doit désigner des images').toBeGreaterThan(0);
    const images = Object.keys(a.images ?? {});

    expect(a.commitImages).not.toBeNull();
    for (const fiche of fiches) {
      const id = identiteDeLaFiche(fiche) ?? '';
      expect(id).not.toBe('');
      expect(
        images.some((chemin) => new RegExp(`^medias/${id}\\.(png|jpe?g|webp)$`).test(chemin)),
        `image « ${id} » absente de la branche des images`,
      ).toBe(true);
    }
    expect(images).toHaveLength(fiches.length);

    expect(a.construction.code).toBe(0);
    expect(a.construction.pagesProduites.length).toBeGreaterThan(0);
  });

  it('SC-06c — le dépôt préparé ne porte aucun fichier d\'automatisation de la forge', () => {
    const { depots } = lire();
    expect(Object.keys(AUTOMATISATION_DU_PRODUIT).length, 'le produit jetable doit porter .github').toBeGreaterThan(0);

    for (const depot of Object.values(depots)) {
      expect(fichiersDe(depot).filter((chemin) => chemin.startsWith('.github/') || chemin === '.github')).toEqual([]);
      expect(depot.entreesALaRacine).not.toContain('.github');
    }
  });

  it('SC-06d — le dépôt préparé ne porte ni l\'outillage de recette ni les documents de travail de l\'intégrateur', () => {
    const { depots } = lire();
    expect(Object.keys(TRAVAIL_DU_PRODUIT).length, 'le produit jetable doit porter ces documents').toBeGreaterThan(0);

    for (const depot of Object.values(depots)) {
      const fichiers = fichiersDe(depot);
      for (const exclu of ['.claude', 'openspec', 'docs', 'recette']) {
        expect(fichiers.filter((chemin) => chemin.startsWith(`${exclu}/`)), exclu).toEqual([]);
        expect(depot.entreesALaRacine).not.toContain(exclu);
      }
      expect(fichiers).not.toContain('CLAUDE.md');
      expect(depot.entreesALaRacine).not.toContain('CLAUDE.md');
    }
  });

  it('SC-06e — rejouée avec la même version sur un dépôt dont le contenu a changé, la préparation laisse le contenu du site et la branche des images inchangés', () => {
    const { depots, rejeu } = lire();

    expect(rejeu.avant.contenu, 'le contenu doit avoir changé avant le rejeu').not.toBe(depots.a.contenu);
    expect(rejeu.avant.commitImages, 'la branche des images doit avoir changé avant le rejeu').not.toBe(depots.a.commitImages);
    expect(rejeu.geste.code).toBe(0);
    expect(rejeu.apres.contenu).toBe(rejeu.avant.contenu);
    expect(rejeu.apres.commitImages).toBe(rejeu.avant.commitImages);
    expect(rejeu.apres.images).toEqual(rejeu.avant.images);
    expect(rejeu.propre, 'le rejeu ne laisse aucune modification en attente').toBe(true);
  });

  it('SC-06f — avec un fichier d\'instance que la construction refuserait, la préparation s\'arrête en nommant le champ et le dépôt n\'est pas modifié', () => {
    const { refus } = lire();

    expect(refus.geste.code).not.toBe(0);
    expect(refus.geste.sortie).toContain('champInconnu');
    expect(refus.geste.sortie).toContain("Le dépôt n'a pas été modifié");
    expect(refus.aUnCommit).toBe(false);
    expect(refus.aUneBrancheMedia).toBe(false);
    expect(refus.entreesALaRacine).toEqual([]);
  });

  it('SC-06g — deux dépôts préparés de la même version avec deux fichiers d\'instance ne diffèrent que par le fichier d\'instance et le contenu du site', () => {
    const { depots } = lire();
    const { a, b } = depots;
    const fa = a.fichiers ?? {};
    const fb = b.fichiers ?? {};
    expect(Object.keys(fa).length).toBeGreaterThan(0);

    const chemins = new Set([...Object.keys(fa), ...Object.keys(fb)]);
    const differents = [...chemins].filter((chemin) => fa[chemin] !== fb[chemin] && !chemin.startsWith('content/'));

    expect(differents).toEqual(['instance.json']);
    expect(a.entreesALaRacine).toEqual(b.entreesALaRacine);
    expect(a.images).toEqual(b.images);
  });

  const neutre = {
    auteurNom: IDENTITE_DE_LIVRAISON.nom,
    auteurAdresse: IDENTITE_DE_LIVRAISON.adresse,
    poseurNom: IDENTITE_DE_LIVRAISON.nom,
    poseurAdresse: IDENTITE_DE_LIVRAISON.adresse,
  };

  it('SC-05a — chaque enregistrement de la branche principale porte l\'identité neutre, malgré une identité réglée sur le poste, le clone et l\'environnement', () => {
    const { depots, poste } = lire();
    for (const depot of [depots.a, depots.b]) {
      expect(depot.personnes?.length, 'au moins un enregistrement').toBeGreaterThan(0);
      for (const personne of depot.personnes ?? []) expect(personne).toEqual(neutre);
      const consigne = JSON.stringify(depot.personnes);
      expect(consigne).not.toContain(poste.nom);
      expect(consigne).not.toContain(poste.adresse);
    }
  });

  it('SC-05b — l\'enregistrement posé sur la branche des images porte l\'identité neutre', () => {
    const { depots, poste } = lire();
    for (const depot of [depots.a, depots.b]) {
      expect(depot.personnesImages?.length, 'la branche des images doit être amorcée').toBeGreaterThan(0);
      for (const personne of depot.personnesImages ?? []) expect(personne).toEqual(neutre);
      const consigne = JSON.stringify(depot.personnesImages);
      expect(consigne).not.toContain(poste.nom);
      expect(consigne).not.toContain(poste.adresse);
    }
  });
});

describe("contrôle de l'historique du dépôt du client", () => {
  interface Controle {
    readonly code: number | null;
    readonly sortie: string;
    readonly inchange: boolean;
  }
  interface Historique {
    readonly neutre: Controle;
    readonly imagesSeules: Controle & { readonly afficheParGit: string };
  }
  const historique = (): Historique => {
    const consigne = lire() as Resultat & { historique?: Historique };
    expect(consigne.historique, "scénario d'historique absent de resultat.json").toBeDefined();
    if (consigne.historique === undefined) throw new Error("scénario d'historique absent de resultat.json");
    return consigne.historique;
  };
  const poste = () => lire().poste;

  it("SC-06c — un enregistrement posé sous l'identité du poste sur la seule branche des images fait échouer le contrôle, même si .mailmap le renomme", () => {
    const { imagesSeules } = historique();
    expect(imagesSeules.afficheParGit, ".mailmap doit masquer l'auteur à git log").not.toContain(poste().nom);
    expect(imagesSeules.code).toBe(1);
    expect(imagesSeules.sortie).toContain("historique, enregistrement");
    expect(imagesSeules.sortie).toContain(poste().nom);
  });

  it("SC-06e — sur un dépôt dont chaque enregistrement porte l'identité neutre, aucun refus au titre de l'historique", () => {
    const { neutre } = historique();
    expect(neutre.sortie).not.toContain("historique, enregistrement");
  });

  it("SC-06g — que le contrôle refuse ou non, les références et l'arbre du dépôt restent identiques", () => {
    const { neutre, imagesSeules } = historique();
    expect(neutre.inchange).toBe(true);
    expect(imagesSeules.inchange).toBe(true);
  });
});

describe("contrôle des anciennes versions du dépôt du client", () => {
  interface Scenario {
    readonly code: number | null;
    readonly sortie: string;
    readonly chemin: string;
    readonly proscrit?: string;
    readonly valeur?: string;
  }
  interface Anciennes {
    readonly identifiant: Scenario;
    readonly supprime: Scenario;
    readonly images: Scenario;
    readonly cle: Scenario;
    readonly sansProscrits: Scenario;
    readonly propre: { readonly code: number | null; readonly sortie: string };
  }
  const anciennes = (): Anciennes => {
    const consigne = lire() as Resultat & { anciennes?: Anciennes };
    expect(consigne.anciennes, "scénario d'anciennes versions absent de resultat.json").toBeDefined();
    if (consigne.anciennes === undefined) throw new Error("scénario d'anciennes versions absent de resultat.json");
    return consigne.anciennes;
  };
  const sansValeur = (s: Scenario) => {
    expect(s.valeur, 'la valeur factice doit être consignée').toBeDefined();
    const valeur = s.valeur ?? '';
    expect(s.sortie).not.toContain(valeur);
    for (let i = 0; i + 6 <= valeur.length; i++) expect(s.sortie).not.toContain(valeur.slice(i, i + 6));
  };

  it("SC-07a — un fichier qui a porté l'identifiant proscrit puis l'a perdu fait échouer le contrôle, fichier nommé, « ancienne version » dite", () => {
    const { identifiant } = anciennes();
    expect(identifiant.code).toBe(1);
    expect(identifiant.sortie).toContain(identifiant.chemin);
    expect(identifiant.sortie).toContain('ancienne version');
  });

  it("SC-07b — un fichier supprimé du dépôt par un enregistrement suivant et qui portait l'identifiant fait échouer le contrôle", () => {
    const { supprime } = anciennes();
    expect(supprime.code).toBe(1);
    expect(supprime.sortie).toContain(supprime.chemin);
    expect(supprime.sortie).toContain('ancienne version');
  });

  it("SC-07c — une ancienne version d'un fichier de la seule branche des images porte l'identifiant : le contrôle échoue en nommant le fichier", () => {
    const { images } = anciennes();
    expect(images.code).toBe(1);
    expect(images.sortie).toContain(images.chemin);
  });

  it("SC-07d — une clé factice enregistrée puis retirée : le contrôle échoue, nomme le fichier, dit « ancienne version », sans la valeur ni un fragment", () => {
    const { cle } = anciennes();
    expect(cle.code).toBe(1);
    expect(cle.sortie).toContain(cle.chemin);
    expect(cle.sortie).toContain('ancienne version');
    sansValeur(cle);
  });

  it("SC-07e — sans identifiant désigné, une clé factice dans une ancienne version fait échouer le contrôle en nommant le fichier", () => {
    const { sansProscrits } = anciennes();
    expect(sansProscrits.code).toBe(1);
    expect(sansProscrits.sortie).toContain(sansProscrits.chemin);
    sansValeur(sansProscrits);
  });

  it("SC-07f — sur un dépôt dont aucune version ne porte de clé ni d'identifiant, aucun refus au titre des anciennes versions", () => {
    const { propre } = anciennes();
    expect(propre.sortie).not.toContain('ancienne version');
    expect(propre.sortie).not.toMatch(/anciennes? versions?/i);
  });
});

describe("une ancienne version binaire ne décale pas la lecture des suivantes, jouée au banc (change 022, ticket 03)", () => {
  interface Scenario {
    readonly code: number | null;
    readonly sortie: string;
    readonly chemin: string;
  }

  it("SC-03d — une ancienne version binaire puis une ancienne version qui porte l'identifiant : le contrôle échoue en nommant ce second fichier, « ancienne version » dite", () => {
    const consigne = lire() as Resultat & { anciennes?: { binaire?: Scenario } };
    const binaire = consigne.anciennes?.binaire;
    expect(binaire, 'scénario binaire absent de resultat.json').toBeDefined();
    if (binaire === undefined) throw new Error('scénario binaire absent de resultat.json');
    expect(binaire.code).toBe(1);
    expect(binaire.sortie).toContain(binaire.chemin);
    expect(binaire.sortie).toContain('ancienne version');
  });
});

describe("la clé d'accès de la personne qui livre, jouée au banc (change 022, ticket 01)", () => {
  interface Sortie {
    readonly code: number | null;
    readonly sortie: string;
  }
  interface CleDuControle {
    readonly cle: string;
    readonly sansFaux: Sortie;
    readonly avecFaux: Sortie;
    readonly releves: string[];
  }
  type AvecAutomatisation = Etat & { readonly automatisation?: string[] };

  it("SC-01a — la préparation aboutit sur un poste où la clé est fournie, et l'automatisation locale enregistrée n'a pas reçu la clé", () => {
    const { depots } = lire();
    for (const [nom, depot] of Object.entries(depots)) {
      const releve = (depot as AvecAutomatisation).automatisation ?? [];
      expect(depot.geste.code, `dépôt ${nom} : la préparation doit aboutir`).toBe(0);
      // Témoin : sans lui, l'absence de clé ne prouverait rien.
      expect(releve.length, `dépôt ${nom} : l'automatisation locale doit avoir tourné`).toBeGreaterThan(0);
      expect(releve.filter((ligne) => ligne !== 'cle=non'), `dépôt ${nom} : la clé est parvenue à l'automatisation`).toEqual([]);
    }
  });

  const controle = (): CleDuControle => {
    const consigne = lire() as Resultat & { cleDuControle?: CleDuControle };
    expect(consigne.cleDuControle, 'relevé du faux git absent de resultat.json').toBeDefined();
    if (consigne.cleDuControle === undefined) throw new Error('relevé du faux git absent de resultat.json');
    return consigne.cleDuControle;
  };

  it("SC-01b — le contrôle d'instance, la clé fournie, ne la confie à aucune commande git lancée pour lire le dépôt, l'historique ou les anciennes versions", () => {
    const { releves, cle } = controle();
    // Témoins : ls-files pour le dépôt, log --all pour l'historique, cat-file --batch pour les anciennes versions.
    expect(releves.some((ligne) => ligne.includes('cat-file --batch')), 'lecture des anciennes versions non relevée').toBe(true);
    expect(releves.some((ligne) => ligne.includes('ls-files')), 'lecture des fichiers versionnés non relevée').toBe(true);
    expect(releves.some((ligne) => ligne.includes(' log --all')), "lecture de l'historique non relevée").toBe(true);
    expect(releves.filter((ligne) => !ligne.startsWith('cle=non ')), 'une commande a reçu la clé').toEqual([]);
    expect(releves.join('\n')).not.toContain(cle);
  });

  it('SC-01b — le verdict du contrôle est le même avec et sans le faux git', () => {
    const { sansFaux, avecFaux } = controle();
    expect(avecFaux.code).toBe(sansFaux.code);
    expect(avecFaux.sortie).toBe(sansFaux.sortie);
  });

  it("SC-01b — la clé factice n'apparaît dans la sortie d'aucun contrôle", () => {
    const { sansFaux, avecFaux, cle } = controle();
    expect(sansFaux.sortie).not.toContain(cle);
    expect(avecFaux.sortie).not.toContain(cle);
  });
});

describe("un dépôt préparé par l'outil passe le contrôle d'instance (change 022, ticket 04)", () => {
  interface Sortie {
    readonly code: number | null;
    readonly sortie: string;
  }
  interface Scenario extends Sortie {
    readonly chemin: string;
  }
  interface Anciennes {
    readonly images: Scenario;
    readonly propre: Sortie;
  }
  const anciennes = (): Anciennes => {
    const consigne = lire() as Resultat & { anciennes?: Anciennes };
    if (consigne.anciennes === undefined) throw new Error("scénario d'anciennes versions absent de resultat.json");
    return consigne.anciennes;
  };

  it("SC-04a — un dépôt préparé avec un fichier d'instance prêt, contrôlé avec des identifiants absents, est « prêt » (code 0)", () => {
    const { propre } = anciennes();
    expect(propre.code).toBe(0);
    expect(propre.sortie).toContain('prêt');
  });

  it('SC-04b — la préparation aboutit pour chacun des deux dépôts, préparés de la même version avec deux fichiers d\'instance', () => {
    const { depots } = lire();
    expect(Object.keys(depots).sort((x, y) => x.localeCompare(y))).toEqual(['a', 'b']);
    for (const [nom, depot] of Object.entries(depots)) {
      expect(depot.geste.code, `dépôt ${nom} : la préparation doit aboutir`).toBe(0);
    }
  });

  it("SC-04c — une ancienne version d'un fichier de la branche des images porte l'identifiant : échec, fichier nommé, « ancienne version » dite", () => {
    const { images } = anciennes();
    expect(images.code).toBe(1);
    expect(images.sortie).toContain(images.chemin);
    expect(images.sortie).toContain('ancienne version');
  });
});

describe('une instance en service reçoit une version plus récente par la préparation rejouée (change 023, ticket 01)', () => {
  interface EtatMontee extends Etat {
    readonly contenuOctets: Record<string, string>;
  }
  interface DepotMonte {
    readonly avant: EtatMontee;
    readonly geste: Geste;
    readonly apres: EtatMontee;
    readonly personnes: Personnes | null;
    readonly message: string;
    readonly propre: boolean;
    readonly controle: Geste;
  }
  interface Montee {
    readonly etiquetteSuivante: string;
    readonly fichierRetire: string;
    readonly fichierAjoute: string;
    readonly depots: Record<string, DepotMonte>;
  }
  const montee = (): Montee => {
    const consigne = lire() as Resultat & { montee?: Montee };
    if (consigne.montee === undefined) throw new Error('scénario de montée de version absent de resultat.json');
    return consigne.montee;
  };

  it("SC-01a — le dépôt porte les fichiers de la version plus récente, et un fichier que cette version n'a plus n'y figure plus", () => {
    const { depots, fichierRetire, fichierAjoute } = montee();
    for (const [nom, depot] of Object.entries(depots)) {
      expect(depot.geste.code, `dépôt ${nom} : le rejeu doit aboutir`).toBe(0);
      // Témoins : le fichier retiré était bien là avant, le fichier ajouté ne l'était pas.
      expect(Object.keys(depot.avant.fichiers ?? {}), `dépôt ${nom} : le fichier retiré doit être présent avant`).toContain(fichierRetire);
      expect(Object.keys(depot.avant.fichiers ?? {})).not.toContain(fichierAjoute);
      const apres = Object.keys(depot.apres.fichiers ?? {});
      expect(apres, `dépôt ${nom} : fichier ajouté par la version`).toContain(fichierAjoute);
      expect(apres, `dépôt ${nom} : fichier retiré par la version`).not.toContain(fichierRetire);
      expect(depot.propre, `dépôt ${nom} : aucune modification en attente`).toBe(true);
    }
  });

  it("SC-01b — sur un dépôt dont l'éditrice a publié, chaque fichier du contenu du site est identique octet pour octet et le contenu de départ de la version n'est pas posé", () => {
    const { a } = montee().depots;
    const avant = Object.entries(a.avant.contenuOctets);
    expect(avant.length, 'le contenu doit porter des fichiers').toBeGreaterThan(0);
    expect(a.avant.contenuOctets['content/publication.json'], 'la publication doit précéder le rejeu').toBe('{"marque":"publie"}\n');
    expect(Object.keys(a.apres.contenuOctets).sort((x, y) => x.localeCompare(y))).toEqual(Object.keys(a.avant.contenuOctets).sort((x, y) => x.localeCompare(y)));
    for (const [chemin, octets] of avant) expect(a.apres.contenuOctets[chemin], chemin).toBe(octets);
    expect(a.apres.contenu).toBe(a.avant.contenu);
    expect(JSON.stringify(a.apres.contenuOctets)).not.toContain('Accueil de la version suivante');
  });

  it('SC-01c — la branche des images porte les mêmes enregistrements qu\'avant', () => {
    const { a } = montee().depots;
    expect(a.avant.commitImages, 'la branche des images doit exister avant').not.toBeNull();
    expect(Object.keys(a.avant.images ?? {})).toContain('medias/publiee.png');
    expect(a.apres.commitImages).toBe(a.avant.commitImages);
    expect(a.apres.images).toEqual(a.avant.images);
  });

  it("SC-01d — deux dépôts portés à la même version ne diffèrent, hors fichier d'instance et contenu du site, par aucun fichier", () => {
    const { a, b } = montee().depots;
    const fa = a.apres.fichiers ?? {};
    const fb = b.apres.fichiers ?? {};
    expect(Object.keys(fa).length).toBeGreaterThan(0);
    // Témoin : les deux fichiers d'instance existent et diffèrent, l'exclusion ci-dessous est donc exercée.
    expect(fa['instance.json']).toBeDefined();
    expect(fb['instance.json']).toBeDefined();
    expect(fa['instance.json']).not.toEqual(fb['instance.json']);
    const chemins = new Set([...Object.keys(fa), ...Object.keys(fb)]);
    const differents = [...chemins].filter((chemin) => fa[chemin] !== fb[chemin] && chemin !== 'instance.json' && !chemin.startsWith('content/'));
    expect(differents).toEqual([]);
    expect(a.apres.entreesALaRacine).toEqual(b.apres.entreesALaRacine);
  });

  it("SC-01e — l'enregistrement posé porte l'identité neutre malgré l'identité du poste, et son message nomme la version posée", () => {
    const { depots, etiquetteSuivante } = montee();
    const { poste } = lire();
    for (const [nom, depot] of Object.entries(depots)) {
      expect(depot.personnes, `dépôt ${nom}`).toEqual({
        auteurNom: IDENTITE_DE_LIVRAISON.nom,
        auteurAdresse: IDENTITE_DE_LIVRAISON.adresse,
        poseurNom: IDENTITE_DE_LIVRAISON.nom,
        poseurAdresse: IDENTITE_DE_LIVRAISON.adresse,
      });
      expect(JSON.stringify(depot.personnes)).not.toContain(poste.nom);
      expect(JSON.stringify(depot.personnes)).not.toContain(poste.adresse);
      expect(depot.message, `dépôt ${nom}`).toContain(etiquetteSuivante);
    }
  });

  it("SC-01f — le contrôle d'instance, lancé en désignant des identifiants absents du dépôt, rend « prêt »", () => {
    for (const [nom, depot] of Object.entries(montee().depots)) {
      expect(depot.controle.code, `dépôt ${nom}`).toBe(0);
      expect(depot.controle.sortie).toContain('prêt');
    }
  });
});

describe("le fichier d'instance du dépôt est gardé quand aucun n'est désigné (change 023, ticket 02)", () => {
  interface Garde {
    readonly etiquetteSuivante: string;
    readonly gardee: { geste: Geste; avant: string; apres: string; fichiers: Record<string, string> | null; message: string; propre: boolean };
    readonly refusee: { geste: Geste; avant: DepotFige; apres: DepotFige; propre: boolean };
    readonly vide: { geste: Geste; aUnCommit: boolean; aUneBrancheMedia: boolean; entreesALaRacine: string[] };
  }
  interface DepotFige {
    readonly references: string;
    readonly statut: string;
    readonly nombre: string;
    readonly fichiers: Record<string, string> | null;
    readonly entreesALaRacine: string[];
  }
  const garde = (): Garde => {
    const consigne = lire() as Resultat & { garde?: Garde };
    if (consigne.garde === undefined) throw new Error('scénario du fichier d\'instance gardé absent de resultat.json');
    return consigne.garde;
  };

  it("SC-02a — rejouée avec une version plus récente sans désigner de fichier d'instance, le fichier d'instance du dépôt est identique à ce qu'il était", () => {
    const { gardee, etiquetteSuivante } = garde();
    expect(gardee.geste.code, gardee.geste.sortie).toBe(0);
    // Témoins : le dépôt portait bien un fichier d'instance, et la version suivante a bien été posée.
    expect(gardee.avant.length).toBeGreaterThan(0);
    expect(gardee.message).toContain(etiquetteSuivante);
    expect(gardee.apres).toBe(gardee.avant);
    expect(gardee.propre).toBe(true);
  });

  it("SC-02b — sans fichier désigné, celui du dépôt que la construction refuserait arrête la préparation en nommant le champ, et le dépôt n'est pas modifié", () => {
    const { refusee } = garde();
    expect(refusee.geste.code).not.toBe(0);
    expect(refusee.geste.sortie).toContain('champInconnu');
    expect(refusee.geste.sortie).toContain("Le dépôt n'a pas été modifié");
    expect(refusee.avant.nombre, 'témoin : le dépôt portait des enregistrements').not.toBe('0');
    expect(refusee.apres).toEqual(refusee.avant);
    expect(refusee.propre).toBe(true);
  });

  it("SC-02c — lancée sur un dépôt vide sans désigner de fichier d'instance, la préparation s'arrête en le disant, et le dépôt n'est pas modifié", () => {
    const { vide } = garde();
    expect(vide.geste.code).not.toBe(0);
    expect(vide.geste.sortie).toMatch(/fichier d['’]instance/);
    expect(vide.aUnCommit).toBe(false);
    expect(vide.aUneBrancheMedia).toBe(false);
    expect(vide.entreesALaRacine).toEqual([]);
  });
});

describe('la préparation refuse une version qui n\'est pas une suite de celle que le dépôt porte (change 023, ticket 03)', () => {
  interface Fige {
    readonly references: string;
    readonly statut: string;
    readonly nombre: string;
    readonly fichiers: Record<string, string> | null;
    readonly entreesALaRacine: string[];
  }
  interface Refus {
    readonly geste: Geste;
    readonly avant: Fige;
    readonly apres: Fige;
    readonly propre: boolean;
  }
  interface Versions {
    readonly etiquette: string;
    readonly etiquetteSuivante: string;
    readonly posee: {
      readonly premier: Geste;
      readonly apresPremier: string | null;
      readonly memeVersion: Geste;
      readonly apresMeme: string | null;
      readonly suivant: Geste;
      readonly apresSuivant: string;
      readonly propre: boolean;
    };
    readonly anterieure: Refus;
    readonly inconnue: Refus;
    readonly sansNom: { readonly geste: Geste; readonly apresVersion: string | null; readonly message: string; readonly propre: boolean };
  }
  const versions = (): Versions => {
    const consigne = lire() as Resultat & { version?: Versions };
    if (consigne.version === undefined) throw new Error('scénario du nom de version absent de resultat.json');
    return consigne.version;
  };

  it('SC-03a — sur un dépôt vide, puis déjà préparé, le dépôt porte le nom de la version posée', () => {
    const { posee, etiquette } = versions();
    expect(posee.premier.code, posee.premier.sortie).toBe(0);
    expect(posee.apresPremier?.trim()).toBe(etiquette);
    // Dépôt déjà préparé, même version : le nom reste celui de la version posée.
    expect(posee.memeVersion.code, posee.memeVersion.sortie).toBe(0);
    expect(posee.apresMeme?.trim()).toBe(etiquette);
  });

  it("SC-03b — rejouée avec une version plus récente, le dépôt porte le nom de la nouvelle version, et plus celui de l'ancienne", () => {
    const { posee, etiquette, etiquetteSuivante } = versions();
    expect(posee.suivant.code, posee.suivant.sortie).toBe(0);
    expect(posee.apresSuivant.trim()).toBe(etiquetteSuivante);
    expect(posee.apresSuivant).not.toContain(etiquette + '\n');
    expect(posee.propre).toBe(true);
  });

  it('SC-03c — rejouée avec une version antérieure, elle s\'arrête en nommant les deux versions, et le dépôt n\'est pas modifié', () => {
    const { anterieure, etiquette, etiquetteSuivante } = versions();
    expect(anterieure.geste.code).not.toBe(0);
    expect(anterieure.geste.sortie).toContain(etiquette);
    // L'ancienne étiquette est un préfixe de la suivante : on exige qu'elle figure seule au moins une fois.
    expect(anterieure.geste.sortie).toMatch(new RegExp(`${etiquette}(?!-)`));
    expect(anterieure.geste.sortie).toContain(etiquetteSuivante);
    expect(anterieure.avant.nombre, 'témoin : le dépôt portait des enregistrements').not.toBe('0');
    expect(anterieure.apres).toEqual(anterieure.avant);
    expect(anterieure.propre).toBe(true);
  });

  it('SC-03d — le dépôt porte le nom d\'une version que le clone ne connaît pas : arrêt en nommant cette version, dépôt non modifié', () => {
    const { inconnue } = versions();
    expect(inconnue.geste.code).not.toBe(0);
    expect(inconnue.geste.sortie).toContain('v-jamais-vue');
    expect(inconnue.avant.nombre, 'témoin : le dépôt portait des enregistrements').not.toBe('0');
    expect(inconnue.apres).toEqual(inconnue.avant);
    expect(inconnue.propre).toBe(true);
  });

  it("SC-03e — sur un dépôt préparé sans nom de version, la préparation aboutit et dit que la version en place n'était pas connue", () => {
    const { sansNom, etiquetteSuivante } = versions();
    expect(sansNom.geste.code, sansNom.geste.sortie).toBe(0);
    expect(sansNom.geste.sortie).toMatch(/version en place n['’]était pas connue/);
    expect(sansNom.apresVersion?.trim()).toBe(etiquetteSuivante);
    expect(sansNom.message).toContain(etiquetteSuivante);
    expect(sansNom.propre).toBe(true);
  });
});

describe('la préparation refuse un clone en retard sur le dépôt du client (change 023, ticket 04)', () => {
  interface Fige {
    readonly references: string;
    readonly statut: string;
    readonly nombre: string;
    readonly fichiers: Record<string, string> | null;
    readonly entreesALaRacine: string[];
  }
  interface Refus {
    readonly geste: Geste;
    readonly avant: Fige;
    readonly apres: Fige;
    readonly propre: boolean;
  }
  interface Retard {
    readonly enRetard: Refus & { readonly enregistrementManquant: string };
    readonly injoignable: Refus;
    readonly filet: {
      readonly preparation: Geste;
      readonly publication: string;
      readonly envoi: Geste;
      readonly teteDuDepotDuClient: string;
      readonly publicationPresente: boolean;
    };
  }
  const retard = (): Retard => {
    const consigne = lire() as Resultat & { retard?: Retard };
    if (consigne.retard === undefined) throw new Error('scénario du clone en retard absent de resultat.json');
    return consigne.retard;
  };

  it("SC-04a — un clone auquel manque un enregistrement du dépôt du client : arrêt en disant qu'il n'est pas à jour, dépôt non modifié", () => {
    const { enRetard } = retard();
    expect(enRetard.geste.code).not.toBe(0);
    expect(enRetard.geste.sortie).toMatch(/pas à jour/);
    expect(enRetard.avant.nombre, 'témoin : le clone portait des enregistrements').not.toBe('0');
    expect(enRetard.enregistrementManquant, "témoin : l'enregistrement reçu par le dépôt du client").toMatch(/^[0-9a-f]{40}$/);
    expect(enRetard.apres).toEqual(enRetard.avant);
    expect(enRetard.propre).toBe(true);
  });

  it("SC-04b — dépôt déjà préparé dont l'origine ne peut pas être interrogée : arrêt en le disant, sans tenir le clone pour à jour", () => {
    const { injoignable } = retard();
    expect(injoignable.geste.code).not.toBe(0);
    expect(injoignable.geste.sortie).toMatch(/interrog|joindre|joignable|répond/i);
    expect(injoignable.geste.sortie).not.toMatch(/^.*clone est à jour/m);
    expect(injoignable.avant.nombre, 'témoin : le dépôt portait des enregistrements').not.toBe('0');
    expect(injoignable.apres).toEqual(injoignable.avant);
    expect(injoignable.propre).toBe(true);
  });

  it("SC-04c — une publication reçue après la préparation rejouée : l'envoi ordinaire est refusé et la publication y figure toujours", () => {
    const { filet } = retard();
    expect(filet.preparation.code, filet.preparation.sortie).toBe(0);
    expect(filet.envoi.code, filet.envoi.sortie).not.toBe(0);
    expect(filet.envoi.sortie).toMatch(/rejected|non-fast-forward|fetch first|refus/i);
    expect(filet.publication).toMatch(/^[0-9a-f]{40}$/);
    expect(filet.teteDuDepotDuClient).toBe(filet.publication);
    expect(filet.publicationPresente).toBe(true);
  });
});

describe("l'interrogation du dépôt du client ne reçoit pas la clé d'accès (change 023, ticket 04)", () => {
  interface SansCle {
    readonly cle: string;
    readonly geste: Geste;
    readonly releveDeLOrigine: string[];
  }
  const sansCle = (): SansCle => {
    const consigne = lire() as Resultat & { retard?: { sansCle?: SansCle } };
    const scenario = consigne.retard?.sansCle;
    if (scenario === undefined) throw new Error("relevé de l'interrogation de l'origine absent de resultat.json");
    return scenario;
  };

  it("SC-04a — la préparation rejouée, la clé fournie, interroge le dépôt du client sans lui confier la clé", () => {
    const { geste, releveDeLOrigine, cle } = sansCle();
    expect(geste.code, geste.sortie).toBe(0);
    // Témoin : l'interrogation de l'origine a bien été relevée par le faux git.
    const interrogations = releveDeLOrigine.filter((ligne) => ligne.includes('ls-remote') && ligne.includes('origin'));
    expect(interrogations.length, "interrogation de l'origine non relevée").toBeGreaterThan(0);
    expect(releveDeLOrigine.filter((ligne) => !ligne.startsWith('cle=non ')), 'une commande a reçu la clé').toEqual([]);
    expect(releveDeLOrigine.join('\n')).not.toContain(cle);
    expect(geste.sortie).not.toContain(cle);
  });
});

describe('la préparation dépose la procédure de reconstruction à la racine du dépôt (change 024, ticket 03)', () => {
  interface DansLeProduit {
    readonly texte: string | null;
    readonly blob: string | null;
  }
  interface DansLeDepot {
    readonly texte: string | null;
    readonly blob: string | null;
    readonly entreesALaRacine: string[];
    readonly propre: boolean;
  }
  interface Depose {
    readonly geste: Geste;
    readonly depot: DansLeDepot;
    readonly controle: Geste;
  }
  interface Procedure {
    readonly etiquette: string;
    readonly etiquetteSuivante: string;
    readonly produit: { readonly v1: DansLeProduit; readonly v2: DansLeProduit };
    readonly a: Depose;
    readonly b: Depose;
    readonly rejeu: { readonly geste: Geste; readonly depot: DansLeDepot };
    readonly reconstruire?: { readonly code: number | null; readonly sortie: string; readonly fichiers: readonly string[] | null };
  }
  const procedure = (): Procedure => {
    const consigne = lire() as Resultat & { procedure?: Procedure };
    if (consigne.procedure === undefined) throw new Error('scénario de la procédure de reconstruction absent de resultat.json');
    return consigne.procedure;
  };

  it('SC-03a — sur un dépôt vide, la racine du dépôt porte le fichier de procédure, tel que la version désignée le porte', () => {
    const { a, produit } = procedure();
    expect(a.geste.code, a.geste.sortie).toBe(0);
    expect(produit.v1.texte, 'témoin : la version désignée porte la procédure').not.toBeNull();
    expect(a.depot.entreesALaRacine).toContain('RECONSTRUIRE.md');
    expect(a.depot.texte).toBe(produit.v1.texte);
    expect(a.depot.propre).toBe(true);
  });

  it('SC-03b — rejouée avec une version plus récente sur un dépôt déjà préparé, le fichier de procédure est celui de la nouvelle version', () => {
    const { a, rejeu, produit } = procedure();
    expect(produit.v2.texte, 'témoin : la version plus récente porte la procédure').not.toBeNull();
    expect(produit.v2.texte, 'témoin : les deux versions ne portent pas le même texte').not.toBe(produit.v1.texte);
    expect(a.depot.texte, 'témoin : le dépôt portait la procédure de la première version').toBe(produit.v1.texte);
    expect(rejeu.geste.code, rejeu.geste.sortie).toBe(0);
    expect(rejeu.depot.texte).toBe(produit.v2.texte);
    expect(rejeu.depot.blob).toBe(produit.v2.blob);
    expect(rejeu.depot.propre).toBe(true);
  });

  it('SC-03c — deux dépôts préparés de la même version avec deux fichiers d\'instance portent des fichiers de procédure identiques', () => {
    const { a, b, produit } = procedure();
    expect(a.geste.code, a.geste.sortie).toBe(0);
    expect(b.geste.code, b.geste.sortie).toBe(0);
    expect(a.depot.blob, 'témoin : le dépôt a porte la procédure').not.toBeNull();
    expect(b.depot.blob).toBe(a.depot.blob);
    expect(b.depot.texte).toBe(a.depot.texte);
    expect(b.depot.blob).toBe(produit.v1.blob);
  });

  it('SC-03d — le contrôle d\'instance, lancé en désignant des identifiants absents du dépôt préparé, rend « prêt »', () => {
    for (const [nom, depose] of Object.entries({ a: procedure().a, b: procedure().b })) {
      expect(depose.depot.entreesALaRacine, `témoin : le dépôt ${nom} porte la procédure`).toContain('RECONSTRUIRE.md');
      expect(depose.controle.code, `dépôt ${nom} : ${depose.controle.sortie}`).toBe(0);
      expect(depose.controle.sortie).toContain('prêt');
    }
  });

  it('depuis un dépôt préparé, npm run reconstruire aboutit', () => {
    const { a, reconstruire } = procedure();
    expect(a.depot.entreesALaRacine, 'témoin : le dépôt préparé porte la procédure').toContain('RECONSTRUIRE.md');
    expect(reconstruire, 'reconstruction depuis le dépôt préparé absente de resultat.json').toBeDefined();
    expect(reconstruire?.code, reconstruire?.sortie).toBe(0);
    expect(reconstruire?.fichiers, 'aucun dossier `site-reconstruit/` produit').toContain('index.html');
  });
});

describe('chaque image publiée garde sa fiche complète et ses octets (change 024, ticket 04)', () => {
  interface FicheReleve {
    readonly chemin: string;
    readonly fiche: Record<string, unknown>;
  }
  interface ReleveImages {
    readonly depart: { fiches: FicheReleve[]; octets: string[] };
    readonly ajoutee: { identite: string; fiches: FicheReleve[]; octets: string[] };
  }
  function images(): ReleveImages {
    const valeurs = Object.values(RESULTAT);
    expect(valeurs.length, 'dépôts absents : lancer `node scripts/batir-site-jetable.mjs`').toBe(1);
    const { images: releve } = JSON.parse(valeurs[0]) as { images?: ReleveImages };
    if (releve === undefined) throw new Error('relevé des images absent de resultat.json');
    return releve;
  }

  it("le banc range sur un vrai dépôt git la fiche et les octets d'une image ajoutée sous la même identité", () => {
    const { ajoutee } = images();
    const fiche = ajoutee.fiches.find((f) => f.fiche.id === ajoutee.identite)?.fiche;

    expect(fiche, 'fiche de l\'image ajoutée absente du dépôt').toBeDefined();
    expect(typeof fiche?.nomOrigine).toBe('string');
    expect(fiche?.nomOrigine).not.toBe('');
    expect(Number(fiche?.largeur)).toBeGreaterThan(0);
    expect(Number(fiche?.hauteur)).toBeGreaterThan(0);
    expect(typeof fiche?.description).toBe('string');
    expect(fiche?.description).not.toBe('');
    expect(
      ajoutee.octets.some((chemin) => chemin.startsWith(`medias/${ajoutee.identite}.`)),
      `octets de ${ajoutee.identite} absents de la branche des images`,
    ).toBe(true);
  });

  it("SC-04b — toute fiche du dépôt a ses octets sur la branche des images sous la même identité", () => {
    const { ajoutee, depart } = images();
    expect(depart.fiches.length, 'aucune fiche relevée dans le dépôt de départ').toBeGreaterThan(0);
    expect(depart.octets.length, 'aucun octet relevé sur la branche des images du dépôt de départ').toBeGreaterThan(0);
    for (const { fiches, octets } of [depart, ajoutee]) {
      for (const { fiche } of fiches) {
        expect(
          octets.some((chemin) => chemin.startsWith(`medias/${String(fiche.id)}.`)),
          `octets de ${String(fiche.id)} absents`,
        ).toBe(true);
      }
    }
  });
});

describe("un arrêt pendant l'écriture remet le vrai dépôt dans son état d'avant (change 026, ticket 03)", () => {
  interface EtatReleve {
    readonly fichiers: Record<string, string> | null;
    readonly dernierEnregistrement: string;
    readonly index: string;
    readonly statut: string;
    readonly entreesALaRacine: string[];
  }
  interface Arret {
    readonly geste: Geste;
    readonly avant: EtatReleve;
    readonly apres: EtatReleve;
    readonly ajoutsRefuses: number;
    /** Les commandes que le faux git a refusées, avec le nombre de fichiers en attente dans l'index à ce moment. */
    readonly designees: readonly { readonly commande: string; readonly enAttente: number }[];
  }
  interface RemiseEchouee extends Arret {
    readonly secours: string | null;
    readonly issueDuSecours: Geste | null;
    readonly apresLeSecours: EtatReleve;
  }
  interface Arrets {
    readonly prepare: Arret;
    readonly vide: Arret;
    readonly enregistrementPrepare: Arret;
    readonly enregistrementVide: Arret;
    readonly remise: Record<'reprise' | 'nettoyage' | 'vidage', RemiseEchouee>;
    readonly verrou?: {
      readonly geste: Geste;
      readonly designees: Arret['designees'];
      readonly remiseRejouee: { readonly code: number | null; readonly raison: string };
    };
  }
  const VIDE: EtatReleve = { fichiers: null, dernierEnregistrement: '', index: '', statut: '', entreesALaRacine: [] };
  const arrets = (): Arrets => {
    const consigne = lire() as Resultat & { arret?: Arrets };
    if (consigne.arret === undefined) throw new Error("scénario de l'arrêt pendant l'écriture absent de resultat.json");
    return consigne.arret;
  };

  it("SC-03a — dépôt déjà préparé, l'ajout des fichiers échoue : mêmes fichiers suivis, même dernier enregistrement, rien en attente", () => {
    const { geste, avant, apres, ajoutsRefuses } = arrets().prepare;
    expect(ajoutsRefuses, 'témoin : le faux git a refusé un ajout').toBe(1);
    expect(avant.dernierEnregistrement, 'témoin : le dépôt portait un enregistrement').toMatch(/^[0-9a-f]{40}$/);
    expect(geste.code).not.toBe(0);
    expect(geste.sortie).toContain('git add a échoué');
    expect(apres).toEqual(avant);
    expect(apres.statut).toBe('');
    expect(geste.sortie).toMatch(/remis dans son état d['’]avant/i);
  });

  it("SC-03b — dépôt vide, l'ajout des fichiers échoue : ni fichier, ni enregistrement, et le message le dit remis", () => {
    const { geste, apres, ajoutsRefuses } = arrets().vide;
    expect(ajoutsRefuses, 'témoin : le faux git a refusé un ajout').toBe(1);
    expect(geste.code).not.toBe(0);
    expect(geste.sortie).toContain('git add a échoué');
    expect(apres).toEqual({ fichiers: null, dernierEnregistrement: '', index: '', statut: '', entreesALaRacine: [] });
    expect(geste.sortie).toMatch(/remis dans son état d['’]avant/i);
  });

  it("SC-03a — dépôt déjà préparé, l'enregistrement échoue une fois l'index rempli : mêmes fichiers suivis, même dernier enregistrement, rien en attente", () => {
    const { geste, avant, apres, designees } = arrets().enregistrementPrepare;
    expect(designees.map((d) => d.commande), 'témoin : le faux git a refusé le seul enregistrement').toEqual(['commit']);
    expect(designees[0]?.enAttente, "témoin : l'index portait les fichiers ajoutés").toBeGreaterThan(0);
    expect(avant.dernierEnregistrement, 'témoin : le dépôt portait un enregistrement').toMatch(/^[0-9a-f]{40}$/);
    expect(geste.code).not.toBe(0);
    expect(geste.sortie).toContain('git commit a échoué');
    expect(apres).toEqual(avant);
    expect(apres.statut).toBe('');
    expect(geste.sortie).toMatch(/remis dans son état d['’]avant/i);
  });

  it("SC-03b — dépôt vide, l'enregistrement échoue une fois l'index rempli : ni fichier, ni index, ni enregistrement, et le message le dit remis", () => {
    const { geste, apres, designees } = arrets().enregistrementVide;
    expect(designees.map((d) => d.commande), 'témoin : le faux git a refusé le seul enregistrement').toEqual(['commit']);
    expect(designees[0]?.enAttente, "témoin : l'index portait les fichiers ajoutés").toBeGreaterThan(0);
    expect(geste.code).not.toBe(0);
    expect(geste.sortie).toContain('git commit a échoué');
    expect(apres).toEqual(VIDE);
    expect(geste.sortie).toMatch(/remis dans son état d['’]avant/i);
  });

  it.each([
    { cas: 'reprise', etat: 'déjà préparé', refusees: ['commit', 'reset'], cause: 'git commit a échoué' },
    { cas: 'nettoyage', etat: 'déjà préparé', refusees: ['add', 'clean'], cause: 'git add a échoué' },
    { cas: 'vidage', etat: 'vide', refusees: ['commit', 'read-tree'], cause: 'git commit a échoué' },
  ] as const)(
    "SC-03d — dépôt $etat, chemin à espaces et apostrophe, la remise en état échoue ($cas) : dit resté modifié, et la commande donnée, lancée telle quelle, le remet",
    ({ cas, etat, refusees, cause }) => {
      const { geste, avant, apres, designees, secours, issueDuSecours, apresLeSecours } = arrets().remise[cas];
      expect(designees.map((d) => d.commande), 'témoin : le faux git a refusé ces deux commandes').toEqual(refusees);
      expect(avant.dernierEnregistrement !== '', "témoin : l'état de départ").toBe(etat === 'déjà préparé');
      expect(apres, 'témoin : le dépôt est bien resté modifié').not.toEqual(avant);
      expect(apres.statut).not.toBe('');

      expect(geste.code).not.toBe(0);
      expect(geste.sortie).toContain(cause);
      expect(geste.sortie).toMatch(/resté modifié/i);
      expect(geste.sortie).not.toMatch(/n['’]a pas été modifié/i);
      expect(geste.sortie).not.toMatch(/a été remis dans son état d['’]avant/i);

      expect(secours, 'le message donne la commande de remise en état').not.toBeNull();
      expect(issueDuSecours?.code, issueDuSecours?.sortie).toBe(0);
      expect(apresLeSecours).toEqual(avant);
    },
  );

  it("SC-02a — vrai dépôt, la remise en état bute sur un index verrouillé : le message porte la raison de git en entier", () => {
    const { verrou } = arrets();
    if (verrou === undefined) throw new Error("essai de l'index verrouillé absent de resultat.json");
    const { geste, designees, remiseRejouee } = verrou;
    expect(designees.map((d) => d.commande), 'témoin : le faux git a refusé le seul enregistrement').toEqual(['commit']);
    expect(remiseRejouee.code, 'témoin : le verrou arrête la remise en état').not.toBe(0);
    expect(remiseRejouee.raison).toContain('index.lock');
    expect(remiseRejouee.raison.length, 'témoin : la raison dépasse la borne des autres refus').toBeGreaterThan(64);

    expect(geste.code).not.toBe(0);
    expect(geste.sortie).toContain('git commit a échoué');
    expect(geste.sortie).toContain('commande refusée par le banc');
    expect(geste.sortie).toMatch(/resté modifié/i);
    expect(geste.sortie).toContain(remiseRejouee.raison);
  });
});

describe("un arrêt sur la branche des images dit que l'enregistrement principal est fait, sur un vrai dépôt (change 026, ticket 04)", () => {
  interface AmorceRelevee {
    readonly dernierEnregistrement: string;
    readonly statut: string;
    readonly images: Record<string, string> | null;
    readonly arbresDeTravail: number;
  }
  interface Amorce {
    readonly geste: Geste;
    readonly refus: number;
    readonly apresLArret: AmorceRelevee;
    readonly rejeu: Geste;
    readonly apresLeRejeu: AmorceRelevee;
  }
  const amorce = (nom: string): Amorce => {
    const consigne = lire() as Resultat & { amorce?: Record<string, Amorce> };
    const releve = consigne.amorce?.[nom];
    if (releve === undefined) throw new Error(`scénario d'amorce « ${nom} » absent de resultat.json`);
    return releve;
  };

  it.each(['creation', 'copie', 'ajout', 'enregistrement'])(
    "SC-04a — dépôt vide, l'amorce échoue (%s) : le message dit l'enregistrement principal fait, et le rejeu amorce la branche des images",
    (nom) => {
      const { geste, refus, apresLArret, rejeu, apresLeRejeu } = amorce(nom);
      expect(refus, "témoin : le faux git est intervenu une fois dans l'amorce").toBe(1);
      expect(apresLArret.dernierEnregistrement, "témoin : l'enregistrement principal est posé").toMatch(/^[0-9a-f]{40}$/);
      expect(geste.code).not.toBe(0);
      expect(geste.sortie).toMatch(
        /(le commit|l['’]enregistrement) principal est fait ; rejouer la même commande amorcera la branche des images\./i,
      );
      expect(apresLArret.images, 'aucune branche des images à moitié créée').toBeNull();
      expect(apresLArret.arbresDeTravail, "l'arbre de travail temporaire est retiré").toBe(1);

      expect(rejeu.code, rejeu.sortie).toBe(0);
      expect(Object.keys(apresLeRejeu.images ?? {}).length).toBeGreaterThan(0);
      expect(apresLeRejeu.dernierEnregistrement).toBe(apresLArret.dernierEnregistrement);
      expect(apresLeRejeu.statut).toBe('');
      expect(apresLeRejeu.arbresDeTravail).toBe(1);
    },
  );

  it("SC-04a — l'échec de la copie des images sur le disque est un arrêt nommé, pas une erreur inexpliquée", () => {
    const { geste } = amorce('copie');
    expect(geste.sortie).toMatch(/la copie des images de départ dans la branche des images a échoué : \S/i);
    expect(geste.sortie, "aucune trace d'exécution dans la sortie").not.toContain('\n    at ');
  });
});

describe("la commande du message finit le ménage de la branche des images, sur un vrai dépôt (change 027, ticket 04)", () => {
  interface AmorceRelevee {
    readonly dernierEnregistrement: string;
    readonly statut: string;
    readonly images: Record<string, string> | null;
    readonly arbresDeTravail: number;
  }
  interface AmorceRestee {
    readonly geste: Geste;
    readonly refusees: readonly string[];
    readonly apresLArret: AmorceRelevee;
    readonly commande: string | null;
    readonly issueDeLaCommande: Geste | null;
    readonly apresLaCommande: AmorceRelevee;
    readonly rejeu: Geste;
    readonly apresLeRejeu: AmorceRelevee;
    readonly identites: readonly string[];
  }
  const restee = (nom: string): AmorceRestee => {
    const consigne = lire() as Resultat & { amorceRestee?: Record<string, AmorceRestee> };
    const releve = consigne.amorceRestee?.[nom];
    if (releve === undefined) throw new Error(`scénario « ${nom} » du ménage en échec absent de resultat.json`);
    return releve;
  };

  it.each([
    { nom: 'branche', reste: 'la branche', refusees: ['commit', 'branch'], enregistree: true, arbres: 1 },
    { nom: 'arbre', reste: "l'arbre de travail", refusees: ['commit', 'worktree'], enregistree: false, arbres: 2 },
    { nom: 'les-deux', reste: "la branche et l'arbre de travail", refusees: ['commit', 'worktree'], enregistree: true, arbres: 2 },
  ])(
    "SC-04f — après un arrêt qui laisse $reste, la commande du message lancée telle quelle puis la préparation rejouée amorcent la branche des images",
    ({ nom, refusees, enregistree, arbres }) => {
      const releve = restee(nom);
      const { geste, apresLArret, commande, issueDeLaCommande, apresLaCommande, rejeu, apresLeRejeu, identites } = releve;
      expect(releve.refusees, 'témoin : le faux git est intervenu sur ces commandes').toEqual(refusees);
      expect(geste.code).not.toBe(0);
      expect(apresLArret.dernierEnregistrement, "témoin : l'enregistrement principal est posé").toMatch(/^[0-9a-f]{40}$/);
      expect(apresLArret.images !== null, 'témoin : la branche des images porte un enregistrement').toBe(enregistree);
      expect(apresLArret.arbresDeTravail, 'témoin : les arbres que le dépôt connaît').toBe(arbres);

      expect(commande, geste.sortie).not.toBeNull();
      expect(issueDeLaCommande?.code, issueDeLaCommande?.sortie).toBe(0);
      expect(apresLaCommande.images).toBeNull();
      expect(apresLaCommande.arbresDeTravail).toBe(1);

      expect(rejeu.code, rejeu.sortie).toBe(0);
      expect(rejeu.sortie).toContain('git push origin media');
      expect(identites.length, 'témoin : le contenu de départ désigne des images').toBeGreaterThan(0);
      const images = Object.keys(apresLeRejeu.images ?? {});
      for (const id of identites) {
        expect(
          images.some((chemin) => chemin.startsWith(`medias/${id}.`)),
          `image « ${id} » absente de la branche des images`,
        ).toBe(true);
      }
      expect(apresLeRejeu.dernierEnregistrement).toBe(apresLArret.dernierEnregistrement);
      expect(apresLeRejeu.statut).toBe('');
      expect(apresLeRejeu.arbresDeTravail).toBe(1);
    },
  );
});

describe("la commande d'extraction absente du poste est nommée, sur un vrai dépôt (change 027, ticket 03)", () => {
  interface SansTar {
    readonly tarTrouve: boolean;
    readonly geste: Geste;
    readonly aUnCommit: boolean;
    readonly aUneBrancheMedia: boolean;
    readonly entreesALaRacine: string[];
  }
  const sansTar = (): SansTar => {
    const consigne = lire() as Resultat & { sansTar?: SansTar };
    if (consigne.sansTar === undefined) throw new Error('scénario sans tar absent de resultat.json');
    return consigne.sansTar;
  };

  it("SC-03a — avec un PATH réduit à git et sh, la préparation d'un dépôt vide nomme tar, invite à l'installer et ne modifie rien", () => {
    const { tarTrouve, geste, aUnCommit, aUneBrancheMedia, entreesALaRacine } = sansTar();

    expect(tarTrouve, 'témoin : le poste simulé ne trouve pas tar').toBe(false);
    expect(geste.code).not.toBe(0);
    expect(geste.sortie).toContain("La commande « tar » est introuvable sur ce poste ; l'installer, puis relancer.");
    expect(geste.sortie).toContain("Le dépôt n'a pas été modifié.");
    expect(geste.sortie).not.toMatch(/a échoué/);
    expect(aUnCommit).toBe(false);
    expect(aUneBrancheMedia).toBe(false);
    expect(entreesALaRacine).toEqual([]);
  });
});

describe('un clone en avance sur le dépôt du client est accepté, sur de vrais dépôts (change 028, ticket 01)', () => {
  interface EnAvance {
    readonly geste: Geste;
    readonly nonEnvoyeGarde: boolean;
    readonly nouvelleTete: boolean;
    readonly depotDuClientInchange: boolean;
    readonly propre: boolean;
  }
  interface Diverge {
    readonly geste: Geste;
    readonly avant: unknown;
    readonly apres: unknown;
    readonly propre: boolean;
  }
  interface AmorceEnAvance {
    readonly recu: string;
    readonly geste: Geste;
    readonly refus: number;
    readonly apresLArret: { readonly dernierEnregistrement: string; readonly images: Record<string, string> | null };
    readonly rejeu: Geste;
    readonly apresLeRejeu: { readonly dernierEnregistrement: string; readonly images: Record<string, string> | null };
  }
  const consigne = () =>
    lire() as Resultat & { retard?: { enAvance?: EnAvance; diverge?: Diverge }; amorceEnAvance?: AmorceEnAvance };

  it('SC-01a — un enregistrement non envoyé : la préparation rejouée aboutit sans dire le clone en retard', () => {
    const scenario = consigne().retard?.enAvance;
    if (scenario === undefined) throw new Error('scénario du clone en avance absent de resultat.json');
    expect(scenario.geste.sortie).not.toMatch(/pas à jour/);
    expect(scenario.geste.code, scenario.geste.sortie).toBe(0);
    expect(scenario.nonEnvoyeGarde).toBe(true);
    expect(scenario.nouvelleTete, 'témoin : la préparation a enregistré la version suivante').toBe(true);
    expect(scenario.depotDuClientInchange).toBe(true);
    expect(scenario.propre).toBe(true);
  });

  it("SC-01b — arrêt sur la branche des images après un nouvel enregistrement principal : le rejeu l'amorce sans toucher au principal", () => {
    const scenario = consigne().amorceEnAvance;
    if (scenario === undefined) throw new Error("scénario de l'amorce en avance absent de resultat.json");
    const { recu, geste, refus, apresLArret, rejeu, apresLeRejeu } = scenario;
    expect(refus, "témoin : le faux git est intervenu une fois dans l'amorce").toBe(1);
    expect(geste.code).not.toBe(0);
    expect(apresLArret.dernierEnregistrement, 'témoin : un nouvel enregistrement principal, non envoyé').not.toBe(recu);
    expect(apresLArret.images).toBeNull();
    expect(rejeu.code, rejeu.sortie).toBe(0);
    expect(Object.keys(apresLeRejeu.images ?? {}).length).toBeGreaterThan(0);
    expect(apresLeRejeu.dernierEnregistrement).toBe(apresLArret.dernierEnregistrement);
  });

  it('SC-01c — historiques divergés : arrêt en disant que le clone n\'est pas à jour, dépôt non modifié', () => {
    const scenario = consigne().retard?.diverge;
    if (scenario === undefined) throw new Error('scénario du clone divergé absent de resultat.json');
    expect(scenario.geste.code).not.toBe(0);
    expect(scenario.geste.sortie).toMatch(/pas à jour/);
    expect(scenario.apres).toEqual(scenario.avant);
    expect(scenario.propre).toBe(true);
  });
});
