## ADDED Requirements

### Requirement: Un clone en avance sur le dépôt du client est accepté

La préparation rejouée SHALL accepter un clone local qui porte le dernier enregistrement que le dépôt
du client a reçu, suivi d'enregistrements qui n'ont pas encore été envoyés. Elle SHALL refuser, en
disant que le clone n'est pas à jour et sans modifier le dépôt, un clone auquel manque un
enregistrement que le dépôt du client a reçu, que ce clone porte ou non des enregistrements à lui.
Elle NE DOIT PAS tenir un clone pour en avance quand elle n'a pas pu s'en assurer (FR-105, FR-106).

#### Scenario: Un clone en avance est accepté
- **WHEN** la préparation est rejouée sur un clone local dont le dernier enregistrement suit celui que le dépôt du client a reçu, sans avoir été envoyé
- **THEN** la préparation ne dit pas que le clone n'est pas à jour
- **AND** elle se poursuit

#### Scenario: Le rejeu promis après un arrêt sur la branche des images aboutit sur un clone en avance
- **WHEN** un passage a posé un nouvel enregistrement principal non envoyé puis s'est arrêté sur la branche des images, et que la même commande est rejouée
- **THEN** la préparation amorce la branche des images
- **AND** l'enregistrement principal est inchangé

#### Scenario: Un clone qui a divergé est refusé
- **WHEN** la préparation est rejouée sur un clone local qui porte un enregistrement non envoyé, et auquel manque un enregistrement que le dépôt du client a reçu
- **THEN** la préparation s'arrête en disant que le clone n'est pas à jour
- **AND** le dépôt n'est pas modifié

#### Scenario: Un clone qui ne connaît pas l'enregistrement du dépôt du client est refusé
- **WHEN** la préparation est rejouée sur un clone local qui ne connaît pas le dernier enregistrement que le dépôt du client a reçu
- **THEN** la préparation s'arrête en disant que le clone n'est pas à jour
- **AND** le dépôt n'est pas modifié
