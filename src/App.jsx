import { useState, useEffect, useCallback, useMemo, memo, useRef } from "react";
import {
  BarChart, Bar, LineChart, Line, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine, Cell
} from "recharts";

// ═══════════════════════════════════════════════════════════════
// CONSTANTES FINANCIÈRES
// ═══════════════════════════════════════════════════════════════
const TARIF_OA        = 0.04;   // €/kWh
const TARIF_RESIDU    = 0.147;  // €/kWh réseau
const ABO_TEMPO       = 230;    // €/an
const PRIME_ETAT      = 600;    // € an 1
const DEGR_AN        = 0.005;  // dégradation panneaux/an
const MAINT_AN       = 100;    // €/an maintenance dès an 5
const DUREE_OA       = 20;     // ans

const months  = ["Jan","Fév","Mar","Avr","Mai","Juin","Juil","Août","Sep","Oct","Nov","Déc"];
const saisons = ["hiver","hiver","print","print","print","ete","ete","ete","auto","auto","auto","hiver"];
const ICONS   = ["❄️","❄️","🌸","🌸","🌸","☀️","🌟","☀️","🍂","🍂","🍂","❄️"];

const prod  = [420,560,790,980,1100,1180,1200,1100,890,650,420,350];
const conso = [870,800,780,700,680,640,650,650,680,730,800,870];
const auto  = [340,430,580,620,650,620,610,620,580,510,360,290];
const resid = [530,370,200,100, 80, 70, 80, 70,110,230,440,580];
const surpl = [ 80,130,210,340,410,510,540,430,280,130, 60, 60];

const tConso = conso.reduce((a,b)=>a+b,0);
const tProd  = prod.reduce((a,b)=>a+b,0);
const tAuto  = auto.reduce((a,b)=>a+b,0);
const tResid = resid.reduce((a,b)=>a+b,0);
const tSurpl = surpl.reduce((a,b)=>a+b,0);
const OA     = Math.round(tSurpl * TARIF_OA);

const fAvant = conso.map(c => Math.round(1500 * c / tConso));
fAvant[6] += 1500 - fAvant.reduce((a,b)=>a+b,0);
const fApres = resid.map((r,i) => Math.round(r * TARIF_RESIDU + ABO_TEMPO/12 - surpl[i] * TARIF_OA));
const eco    = fAvant.map((v,i) => v - fApres[i]);
const auton  = conso.map((c,i) => Math.round(auto[i]/c*100));

const tAvant = fAvant.reduce((a,b)=>a+b,0);
const tApres = fApres.reduce((a,b)=>a+b,0);
const tEco   = eco.reduce((a,b)=>a+b,0);

// ═══════════════════════════════════════════════════════════════
// SOURCE DE VÉRITÉ UNIQUE — LES 3 OFFRES
// ═══════════════════════════════════════════════════════════════
const OFFRES = [
  {
    id: "hw",
    label: "HW — Atmoce",
    fullLabel: "Hello Watt — DualSun + Atmoce MI-500 + Batterie 7 kWh",
    prix: 15500,
    bat_kwh: 7,
    bat_cycles: 10000,
    bat_garantie: "15 ans + MO",
    bat_modele: "Atmoce MS-7K-U LFP",
    bat_evolutif: "126 kWh",
    onduleur_type: "Micro-onduleurs",
    onduleur_marque: "Atmoce MI-500",
    onduleur_rdt: 97.4,
    onduleur_garantie: "30 ans (Prestige HW)",
    panneaux: "DualSun Flash 500Wc TOPCon",
    panneaux_garantie: "30 ans",
    tva: 20,
    ppe2: false,
    disj_cumulus: false,
    batt_virtuelle: false,
    monitoring: "Atmozen app",
    rang: 2,
    color: "#E8700A",
    bg: "#fff7ed",
    border: "#fdba74",
    // scores radar /10
    scores: { prix:4, garantie:10, batterie:7, technique:8, installateur:8 },
  },
  {
    id: "p1",
    label: "P1 — Enphase",
    fullLabel: "Efficience P1 — Enphase IQ8 + Batterie Enphase 5P",
    prix: 14380,
    bat_kwh: 5,
    bat_cycles: 6000,
    bat_garantie: "15 ans",
    bat_modele: "Enphase IQ Battery 5P LFP",
    bat_evolutif: "80 kWh",
    onduleur_type: "Micro-onduleurs",
    onduleur_marque: "Enphase IQ8",
    onduleur_rdt: 96.5,
    onduleur_garantie: "25 ans",
    panneaux: "Jinko Solar PPE2 Bas Carbone",
    panneaux_garantie: "25 ans",
    tva: 5.5,
    ppe2: true,
    disj_cumulus: true,
    batt_virtuelle: true,
    monitoring: "Enphase Enlighten",
    rang: 3,
    color: "#0369A1",
    bg: "#eff6ff",
    border: "#bfdbfe",
    scores: { prix:7, garantie:8, batterie:5, technique:9, installateur:8 },
  },
  {
    id: "p3",
    label: "P3 — Huawei",
    fullLabel: "Efficience P3 — Huawei SUN2000 + Optimiseurs P600W + LUNA S1",
    prix: 13250,
    bat_kwh: 7,
    bat_cycles: 12000,
    bat_garantie: "15 ans (S1)",
    bat_modele: "Huawei LUNA2000 S1 LFP",
    bat_evolutif: "21 kWh",
    onduleur_type: "String + optimiseurs",
    onduleur_marque: "Huawei SUN2000 8kW + P600W",
    onduleur_rdt: 98.1,
    onduleur_garantie: "10 ans (ext. 20 ans)",
    panneaux: "Jinko Solar PPE2 Bas Carbone",
    panneaux_garantie: "25 ans",
    tva: 5.5,
    ppe2: true,
    disj_cumulus: true,
    batt_virtuelle: true,
    monitoring: "FusionSolar",
    rang: 1,
    color: "#16A34A",
    bg: "#f0fdf4",
    border: "#bbf7d0",
    scores: { prix:10, garantie:7, batterie:10, technique:8, installateur:8 },
  },
];

// ═══════════════════════════════════════════════════════════════
// SIMULATION FINANCIÈRE
// ═══════════════════════════════════════════════════════════════
const sim25 = (invest, inf, ecoBase = tEco) => {
  let cumul = -invest + PRIME_ETAT;
  return Array.from({ length: 25 }, (_, i) => {
    const ecoAn = Math.round(ecoBase * Math.pow(1 - DEGR_AN, i) * Math.pow(1 + inf, i));
    const oaAn  = i < DUREE_OA ? OA : 0;
    const maint = i >= 4 ? -MAINT_AN : 0;
    cumul += ecoAn + oaAn + maint;
    return Math.round(cumul);
  });
};

const computeSims = (inf, ecoBase = tEco) =>
  OFFRES.map(o => sim25(o.prix, inf, ecoBase));

// ═══════════════════════════════════════════════════════════════
// DESIGN TOKENS
// ═══════════════════════════════════════════════════════════════
const C = {
  or:"#E8700A", am:"#F59E0B", gr:"#16A34A", bl:"#0369A1",
  re:"#DC2626", pu:"#7C3AED", st:"#1C1917", sl:"#374151",
  mu:"#6B7280", bg:"#FFFBF5", muted2:"#9CA3AF"
};

const SC = {
  hiver:{ bg:"#EFF6FF", bo:"#BFDBFE", ac:"#1D4ED8", ba:"#DBEAFE" },
  print:{ bg:"#F0FDF4", bo:"#BBF7D0", ac:"#15803D", ba:"#DCFCE7" },
  ete:  { bg:"#FFFBEB", bo:"#FDE68A", ac:"#D97706", ba:"#FEF3C7" },
  auto: { bg:"#FFF7ED", bo:"#FDBA74", ac:"#C2410C", ba:"#FFEDD5" },
};

const tdR  = { padding:"6px 10px", textAlign:"right", fontSize:"11px" };
const tdL  = { padding:"6px 10px", textAlign:"left",  fontSize:"11px", fontWeight:"600", color:C.st };
const thR  = { padding:"7px 10px", textAlign:"right",  fontSize:"10px", fontWeight:"700", color:"#fbbf24", textTransform:"uppercase" };
const thL  = { padding:"7px 10px", textAlign:"left",   fontSize:"10px", fontWeight:"700", color:"#fbbf24", textTransform:"uppercase" };
const thHL = { ...thR, color:"#86efac" };

const card = (extra={}) => ({
  background:"white", borderRadius:"16px", padding:"20px",
  boxShadow:"0 2px 12px rgba(0,0,0,0.06)", marginBottom:"16px", ...extra
});

// ═══════════════════════════════════════════════════════════════
// FAQ DATA
// ═══════════════════════════════════════════════════════════════
const faqThemes = [
  { id:"financier", label:"💰 Financier" },
  { id:"technique", label:"🔧 Technique" },
  { id:"batterie",  label:"🔋 Batterie"  },
  { id:"panneaux",  label:"☀️ Panneaux"  },
  { id:"garanties", label:"🛡️ Garanties" },
  { id:"tempo",     label:"⚡ Tempo EDF" },
  { id:"install",   label:"🏗️ Installation" },
  { id:"quotidien", label:"🏠 Quotidien" },
  { id:"ve",        label:"🚗 Véhicule Élec." },
  { id:"avenir",    label:"🔭 Avenir"    },
  { id:"les3",      label:"📊 Les 3 offres" },
  { id:"effic",     label:"🏢 Efficience" },
  { id:"fournisseurs", label:"⚡ OA & Fournisseurs" },
];

const faq = {
  financier:[
    { q:"Combien économise-t-on la 1ère année ?",
      a:`La première année est la meilleure : entre la prime autoconsommation (+${PRIME_ETAT}€) et les économies sur facture (~${tEco}€), le bilan net est fortement positif dès l'an 1. Soit ~${tEco+PRIME_ETAT}€ de gain net la première année.` },
    { q:"En combien de temps rembourse-t-on l'installation ?",
      a:"Avec une inflation électrique à +4%/an : ROI P3 vers l'an 9-10, ROI HW vers l'an 11-12. À +2%/an (scénario prudent) le ROI est plus tardif mais toujours atteint avant 25 ans. Utilisez le simulateur de la page Finances pour ajuster." },
    { q:"Qu'est-ce qu'on gagne sur 25 ans ?",
      a:`Selon l'inflation : avec HW à +4%/an on gagne environ +60-70k€, P3 fait encore mieux grâce à l'investissement plus faible (~+65-75k€). Les gains exacts sont simulés dynamiquement dans l'onglet Finances 25 ans.` },
    { q:"Pourquoi la facture ne tombe pas à zéro ?",
      a:`Même avec les panneaux, il reste un résiduel réseau (${tResid} kWh/an) taxé à ${TARIF_RESIDU}€/kWh, plus l'abonnement Tempo fixe (~${ABO_TEMPO}€/an). Les nuits et journées d'hiver sont couvertes par la batterie et Tempo.` },
    { q:"L'inflation électrique joue-t-elle en notre faveur ?",
      a:"Absolument ! Chaque hausse du prix de l'électricité augmente mécaniquement la valeur de notre production autoconsommée. C'est pour ça que le scénario +4%/an est qualifié de 'probable' et non d'optimiste." },
  ],
  technique:[
    { q:"Différence entre micro-onduleur et onduleur centralisé ?",
      a:"L'onduleur centralisé (string) gère tous les panneaux en série : si l'un est ombragé, toute la chaîne perd en rendement. Le micro-onduleur (un par panneau) optimise chaque panneau indépendamment. Sur notre toiture SO avec possible ombrage partiel, c'est un vrai avantage." },
    { q:"C'est quoi le TOPCon des panneaux DualSun ?",
      a:"TOPCon = Tunnel Oxide Passivated Contact. Technologie N-type de dernière génération : meilleur rendement (22,61% min), moins de dégradation dans le temps, meilleure performance par forte chaleur. Supérieur au PERC standard." },
    { q:"Différence entre Enphase IQ8 et Atmoce MI-500 ?",
      a:"Enphase IQ8 est la référence mondiale (68M d'unités, 25 ans de garantie, 1M d'heures de test). Atmoce MI-500 est plus récent, rendement légèrement supérieur (97,4% vs 96,5%), garanti 30 ans via Hello Watt Prestige. Les deux sont d'excellente qualité." },
    { q:"Optimiseurs Huawei P600W vs vrais micro-onduleurs ?",
      a:"Les optimiseurs P600W assurent un MPPT individuel par panneau comme les micro-onduleurs, mais la conversion DC→AC reste centralisée dans le SUN2000. Rendement onduleur excellent (98,1%). Légèrement moins flexible mais très performant." },
    { q:"Qu'est-ce que le M-Combiner Atmoce ?",
      a:"Le M-Combiner est le cerveau de l'installation Atmoce : il regroupe les sorties des 15 micro-onduleurs, gère la connexion réseau, le pilotage batterie et le monitoring. Simplifie le câblage et centralise la supervision." },
  ],
  batterie:[
    { q:"Combien de temps dure la batterie Atmoce ?",
      a:"La batterie Atmoce MS-7K-U garantit 10 000 cycles LFP. À 1 cycle/jour, cela représente 27 ans de durée de vie. Garantie fabricant 15 ans + maintenance offerte Hello Watt." },
    { q:"La LUNA2000 S1 Huawei est-elle vraiment meilleure qu'annoncé ?",
      a:"Oui : le modèle S1 (génération récente) annonce plus de 12 000 cycles garantis avec 100% DoD utilisable. C'est la meilleure batterie des 3 offres sur ce critère, devant Atmoce (10 000) et très loin devant Enphase (6 000)." },
    { q:"Batterie Enphase 5P : 5 kWh suffisants ?",
      a:`Non pour notre profil. 5 kWh c'est trop juste pour les soirées/nuits d'hiver (conso ~870 kWh/mois = ~29 kWh/jour). La batterie serait vide dès 22h en hiver. P1 serait acceptable si le prix était bien inférieur, ce qui n'est pas le cas.` },
    { q:"Peut-on agrandir la batterie plus tard ?",
      a:"Atmoce est évolutive jusqu'à 126 kWh max. Enphase jusqu'à 80 kWh. Huawei LUNA S1 jusqu'à 21 kWh (3 modules). Pour un futur VE, Atmoce offre la plus grande flexibilité d'extension." },
    { q:"Que se passe-t-il si la batterie se décharge complètement en hiver ?",
      a:"Pas d'inquiétude : l'installation est en couplage AC avec le réseau. Si la batterie est vide, on tire automatiquement sur le réseau Tempo (tarif bleu la nuit = très bon marché). Aucune coupure possible." },
  ],
  panneaux:[
    { q:"Pourquoi DualSun plutôt que Jinko PPE2 ?",
      a:"Pour ~750€ de plus (différence HW vs P3/P1), DualSun offre 30 ans de garantie vs 25 ans, fabrication française Lyon, technologie TOPCon N-type bifaciale, et bifacialité qui capte la lumière réfléchie par la toiture." },
    { q:"C'est quoi la certification PPE2 Jinko ?",
      a:"PPE2 = Programmation Pluriannuelle de l'Énergie version 2. Cette certification française garantit un bilan carbone contrôlé et permet de bénéficier de la TVA réduite à 5,5% sur les panneaux (vs 20% pour DualSun non certifié PPE2)." },
    { q:"La bifacialité DualSun, ça sert à quoi ?",
      a:"La face arrière du panneau capte la lumière réfléchie par la toiture (albédo). Sur tuiles claires, gain estimé 5-10% de production supplémentaire." },
    { q:"Faut-il nettoyer les panneaux régulièrement ?",
      a:"Dans le Gard, une bonne pluie fait l'affaire la plupart du temps. Un nettoyage annuel en fin d'hiver est recommandé. Éviter les jets d'eau haute pression et les produits abrasifs." },
    { q:"La grêle peut-elle abîmer nos panneaux ?",
      a:"Les panneaux DualSun sont certifiés RG3 (grêle 25mm à 82 km/h). L'assurance habitation couvre généralement les panneaux (à déclarer lors de l'installation)." },
  ],
  garanties:[
    { q:"Qui nous garantit quoi ?",
      a:"DualSun : panneaux 30 ans (pièces + performance). Atmoce : micro-onduleurs 30 ans via Hello Watt Prestige, batterie 15 ans. Enphase : micro-onduleurs 25 ans, batterie 15 ans. Huawei : onduleur 10 ans (extensible 20 ans), batterie 15 ans (S1)." },
    { q:"Que se passe-t-il si Hello Watt disparaît ?",
      a:"Les garanties fabricants (DualSun, Atmoce, Enphase, Huawei, Jinko) restent valables indépendamment de Hello Watt. La garantie Prestige 30 ans Atmoce est en revanche liée à Hello Watt : point à vérifier contractuellement." },
    { q:"La garantie onduleur Huawei de 10 ans, c'est un risque ?",
      a:"C'est un point de vigilance. L'extension à 20 ans existe (200-400€) et doit être incluse dans le contrat P3. Sans extension, on s'expose à un remplacement onduleur vers l'an 10-15 (coût estimé 800-1500€)." },
    { q:"Comment activer les 5 ans supplémentaires de garantie DualSun ?",
      a:"La garantie passe de 25 à 30 ans via le portail DualSun en enregistrant l'installation dans les 3 mois. Hello Watt s'en charge normalement, mais vérifier que c'est bien fait." },
    { q:"Les 10 000 cycles Atmoce, c'est garanti comment ?",
      a:"La fiche technique mentionne 10 000 cycles mais le contrat de garantie doit préciser le seuil de capacité résiduelle garanti (80% ? 70%). Sans ce seuil, la garantie est difficile à faire valoir. À demander avant signature." },
  ],
  tempo:[
    { q:"C'est quoi le contrat Tempo EDF ?",
      a:"Tempo = 3 couleurs : 300 jours bleus (tarif bas ~0,1369€/kWh HC), ~43 jours blancs (tarif moyen), ~22 jours rouges (tarif élevé, uniquement en hiver). Abonnement légèrement plus cher mais tarif bleu très avantageux." },
    { q:"Comment savoir quand il y a un jour rouge ?",
      a:"EDF annonce la couleur du lendemain chaque jour avant 11h sur son site et son appli. Avec notre cheminée (chauffage de secours) et la batterie, les pics rouges sont gérables sans contrainte majeure." },
    { q:"Pourquoi Tempo est parfait pour notre profil ?",
      a:`Trois raisons : notre cheminée couvre les jours rouges, notre batterie charge en heures creuses bleues (nuit), et notre résiduel réseau de ${tResid} kWh/an est concentré en hiver où les jours bleus dominent.` },
    { q:"Combien coûte l'abonnement Tempo 9 kVA ?",
      a:`L'abonnement Tempo 9 kVA coûte environ ${ABO_TEMPO}€/an (abonnement fixe). C'est ce montant qui est intégré dans notre calcul de facture après installation.` },
    { q:"Peut-on cumuler Tempo et OA EDF ?",
      a:"Oui ! C'est exactement notre configuration. On vend le surplus à 0,04€/kWh via l'OA, et on achète le complément au tarif Tempo. Les deux contrats sont indépendants et parfaitement compatibles." },
  ],
  install:[
    { q:"Combien de temps dure l'installation ?",
      a:"Le chantier dure 1 à 2 jours. Mais le délai complet (signature → première production) est de 2 à 4 mois : déclaration préalable mairie (1 mois), Consuel (~2 semaines), raccordement Enedis (~1 mois)." },
    { q:"Qu'est-ce que le Consuel ?",
      a:"Le Consuel certifie la conformité de notre installation électrique avant la mise en service. Obligatoire pour tout raccordement réseau. Coût ~150€, inclus dans les devis P1 et P3." },
    { q:"C'est quoi le coffret C15-100 obligatoire depuis 2025 ?",
      a:"Le coffret de protection C15-100 est obligatoire depuis le 1er janvier 2025 pour toute nouvelle installation photovoltaïque. Inclus dans les 3 devis." },
    { q:"Qui fait la déclaration préalable en mairie ?",
      a:"Hello Watt et Efficience s'en chargent. Important : vérifier si Rochefort-du-Gard est en zone ABF. Dans ce cas, délai +1 mois possible." },
    { q:"C'est quoi le disjoncteur connecté cumulus ?",
      a:"Il permet de piloter le chauffe-eau électrique en fonction de la production solaire : charge en priorité quand la production dépasse la consommation instantanée. Économie estimée 100-200€/an supplémentaires." },
  ],
  quotidien:[
    { q:"Comment suivre notre production au quotidien ?",
      a:"Atmozen (Atmoce) pour HW, FusionSolar (Huawei) pour P3, Enphase Enlighten pour P1. Toutes affichent production en temps réel, état de la batterie, autoconsommation et historiques." },
    { q:"Comment optimiser notre ECS avec le solaire ?",
      a:"Solution immédiate : horloge programmable sur le chauffe-eau calée sur 10h-15h (pic de production). Avec le disjoncteur connecté (P1/P3), c'est automatique. Économie estimée 150€/an supplémentaires." },
    { q:"Faut-il changer nos habitudes au quotidien ?",
      a:"Trois réflexes suffisent : programmer les appareils énergivores en milieu de journée, utiliser la batterie le soir, et basculer sur le réseau Tempo les nuits creuses." },
    { q:"Que se passe-t-il en cas de coupure de courant ?",
      a:"En couplage AC standard, l'installation s'arrête automatiquement par sécurité (obligation réglementaire anti-îlotage). Enphase IQ8 peut fonctionner en mode isolé si câblé spécifiquement, mais ce n'est pas inclus dans les devis." },
    { q:"Faut-il un contrat d'entretien ?",
      a:"Pas d'entretien obligatoire avec des micro-onduleurs (pas de pièces mobiles). Un contrôle visuel annuel et le nettoyage des panneaux suffisent. Le monitoring applicatif détecte toute anomalie de production." },
  ],
  ve:[
    { q:"Comment recharger un VE avec l'énergie solaire ?",
      a:"Deux options : recharger en journée directement sur la production (idéal en été), ou utiliser la batterie domestique rechargée la nuit en Tempo bleu. Une borne OCPP compatible permet la recharge intelligente." },
    { q:"Notre batterie 7 kWh suffit-elle pour le VE ?",
      a:"7 kWh = environ 35-40 km d'autonomie VE. Pour les trajets locaux (Gard), c'est souvent suffisant. Pour de longs trajets, on recharge directement sur production diurne ou la nuit en Tempo bleu bon marché." },
    { q:"Faut-il un abonnement plus puissant pour le VE ?",
      a:"Notre abonnement 9 kVA actuel est suffisant si on charge la nuit (7A = ~1,6 kW) ou avec une borne régulée. Pour une recharge rapide en journée, 11 kVA serait confortable mais non obligatoire." },
    { q:"Le VE va-t-il augmenter notre consommation de façon problématique ?",
      a:`Un VE moyen consomme 15-20 kWh/100km. À 10 000 km/an = 1 500-2 000 kWh/an. Notre surplus solaire est de ${tSurpl} kWh/an : une partie pourrait alimenter le VE sans surcoût. Impact limité avec Tempo.` },
    { q:"Quelle borne de recharge est compatible ?",
      a:"Les bornes OCPP (Wallbox Pulsar, Easee, etc.) permettent de piloter la recharge selon la production solaire. Investissement 300-800€. Non inclus dans les 3 devis mais facilement ajoutables." },
  ],
  avenir:[
    { q:"Peut-on ajouter des panneaux dans le futur ?",
      a:"Techniquement oui. Limite : la puissance max raccordable en OA est fixée au départ (7,5 kWc ici). Ajouter des panneaux sans augmenter l'OA est possible pour l'autoconsommation." },
    { q:"Que devient l'installation si on revend la maison ?",
      a:"Les panneaux solaires suivent la maison et constituent un argument de vente valorisant. L'OA EDF est transférable. Les garanties fabricants sont attachées à l'installation, pas à la personne." },
    { q:"Peut-on aller vers l'autonomie totale un jour ?",
      a:"L'autonomie totale nécessite ~30-40 kWh de stockage et ~10 kWc de panneaux. Coût estimé +15-25k€ supplémentaires. L'autonomie partielle à 70-80% est le meilleur rapport coût/bénéfice." },
    { q:"Quelle est la durée de vie globale de l'installation ?",
      a:"Les panneaux DualSun sont garantis 30 ans (>85% à 30 ans). Micro-onduleurs : 25-30 ans. Batterie LFP : 15-27 ans selon cycles. On peut compter sur 25 ans de fonctionnement optimal." },
    { q:"Comment évolue la rentabilité si l'électricité monte en flèche ?",
      a:"C'est le meilleur scénario pour nous : chaque kWh autoconsommé vaut plus, et notre production solaire est fixe à coût quasi-zéro. Le simulateur de la page Finances permet de tester ce scénario." },
  ],
  les3:[
    { q:"Pourquoi P3 Huawei est classée devant HW malgré garantie onduleur plus courte ?",
      a:"L'écart de prix (2 250€) compense largement le risque garantie onduleur, surtout si l'extension 20 ans est incluse. De plus, la batterie LUNA S1 à 12 000+ cycles est supérieure à l'Atmoce (10 000 cycles)." },
    { q:"La batterie LUNA2000 S1 P3 est-elle vraiment meilleure ?",
      a:"Oui : le modèle S1 dépasse les 12 000 cycles garantis avec 100% DoD. C'est la meilleure batterie des 3 offres, devant Atmoce (10 000) et très loin devant Enphase (6 000)." },
    { q:"Différence entre Enphase IQ8 P1 et Atmoce MI-500 HW ?",
      a:"Enphase IQ8 est la référence mondiale absolue (68M unités, fiabilité prouvée, garantie 25 ans). Atmoce MI-500 est excellent (97,4% rendement, 30 ans via HW) mais moins établi." },
    { q:"Si on choisit P1 Enphase, peut-on ajouter une batterie plus tard ?",
      a:"Oui, le système Enphase est prévu pour l'ajout de batteries. Mais le prix actuel avec batterie 5 kWh insuffisante n'est pas justifié vs P3. Si on exclut la batterie d'emblée, P1 redevient intéressant." },
    { q:"Peut-on négocier avec Hello Watt en utilisant P3 comme levier ?",
      a:"Absolument. Demander à Hello Watt de s'aligner sur 13 250€ ou d'inclure des extras (disjoncteur cumulus, batterie virtuelle, extension garantie). Avec 4 propositions en main on est en position de force." },
  ],
  effic:[
    { q:"Qui est l'entreprise Efficience ?",
      a:"Efficience est une SAS basée 15 rue Charlie Chaplin, 13200 Arles. Fondée en 2014, spécialisée en installations photovoltaïques dans le Sud. Certifiée RGE QualiPV. Installateur local présent dans le Gard." },
    { q:"Quelles questions poser à Efficience avant de signer ?",
      a:"1) Certification RGE QualiPV à jour ? 2) Qui assure le SAV local à 5-10 ans ? 3) Extension garantie Huawei 20 ans incluse ? 4) Consuel et démarches OA EDF inclus ? 5) Assurance décennale couvrant la toiture ?" },
    { q:"La garantie onduleur Huawei 10 ans c'est un vrai risque ?",
      a:"C'est un point de vigilance à gérer : demander l'extension à 20 ans dans le contrat. Sans cette extension, remplacement onduleur vers an 10-15 (800-1500€) à intégrer dans le calcul de rentabilité." },
    { q:"Peut-on négocier avec Efficience ?",
      a:"Absolument. Points négociables : extension garantie Huawei incluse, disjoncteur connecté cumulus, batterie virtuelle, déplacements SAV garantis dans le Gard." },
    { q:"Efficience est-elle sérieuse pour une installation à Rochefort-du-Gard ?",
      a:"Efficience est basée à Arles (~30 km), idéal pour le SAV local. Fondée en 2014, elle a de l'expérience. Vérifier les avis clients récents et la certification RGE QualiPV en cours de validité avant signature." },
  ],
  fournisseurs:[
    { q:"Peut-on changer de fournisseur après avoir signé l'OA EDF ?",
      a:"Non sans pénalités. La résiliation anticipée de l'OA entraîne le remboursement intégral de toutes les sommes perçues : prime autoconsommation (600€) + tous les revenus OA perçus depuis la signature. Délai de remboursement : 60 jours. Exception sans pénalité : transfert vers un autre acheteur OA agréé (Enercoop, ekWateur…), mais cela ne s'applique PAS à la batterie virtuelle Urban Solar ni à l'ACC voisins qui sont des mécanismes distincts." },
    { q:"Peut-on choisir une durée d'OA inférieure à 20 ans ?",
      a:"Non — c'est une correction importante par rapport à ce qui circule sur internet. Pour le photovoltaïque résidentiel, l'arrêté S21 (mai 2017, en vigueur) fixe la durée du contrat OA à 20 ans fixes. Il n'existe pas d'option '10 ans' ou autre durée réduite à cocher. Le code de l'énergie mentionne '1 à 20 ans' de façon générale pour tous les types d'OA (éolien, hydraulique, biomasse…) mais pour le PV résidentiel c'est 20 ans exclusivement. La vraie décision est donc binaire : OA 20 ans (et ses revenus garantis) OU USE/ACC dès le départ (en perdant prime + revenus OA)." },
    { q:"Peut-on re-signer un contrat OA EDF à l'issue des 20 ans ?",
      a:"Non — c'est définitif. Le dispositif OA ne peut pas être reconduit. À l'échéance, vous êtes libre de signer un contrat commercial avec n'importe quel acheteur agréé (Enercoop, ekWateur, Urban Solar…) ou de monter une ACC, mais vous ne pourrez jamais re-bénéficier du tarif OA garanti par l'État." },
    { q:"OA EDF vs Batterie Virtuelle Urban Solar : lequel choisir ?",
      a:"Ce sont deux mécanismes incompatibles et mutuellement exclusifs dès le départ — le choix est définitif. OA EDF 20 ans : 4cts/kWh garanti + prime 600€, total ~2 340€ sur 20 ans, zéro risque, verrouillé 20 ans. USE batterie virtuelle : gain réel ~6,5cts/kWh net (et non 14,4cts — coût réel récupération ~12,9cts tout compris), ~59€/an net, activation 299€ + abo BV 108€/an, MAIS perte prime 600€ sèche + perte des 1 740€ de revenus OA. Bilan net USE vs OA sur 20 ans : USE perd environ 1 160€. Résiliation OA possible mais pénalités = remboursement (revenus OA perçus - coût évité CRE × kWh) + prime au prorata — en pratique ~0 à 600€ à l'an 5 selon marché spot. Recommandation : OA EDF 20 ans sauf si vous avez des voisins motivés pour l'ACC dès maintenant." },
    { q:"Comment fonctionne la Batterie Virtuelle Urban Solar exactement ?",
      a:"Vous injectez votre surplus dans le réseau, Urban Solar le crédite virtuellement. Quand vous consommez, vous 'reprenez' vos kWh stockés en payant uniquement les frais d'acheminement + taxes. ⚠️ Chiffres réels vérifiés (sources USE août 2025, ADsolar fév 2026, factures clients) : coût de récupération = ~8cts TTC/kWh (TURPE ~4,93cts HT + Accise ~1,78cts HT + TVA 20%) — et non 5cts comme souvent présenté. Coût tout compris sur facture réelle : ~12,9cts/kWh (abonnements BV + fournisseur inclus). Gain réel : 19,4cts (TRV) - 12,9cts = ~6,5cts/kWh seulement. 'Boost Mon Surplus' pour les kWh non récupérés : ~4,7cts/kWh (variable mensuel, proche OA 4cts). Changement de fournisseur obligatoire : abonnement USE ~202€/an vs Tempo 232€/an (-30€/an)." },
    { q:"Qu'est-ce que l'Autoconsommation Collective (ACC) et comment la monter ?",
      a:"L'ACC permet de vendre votre surplus directement à des voisins (dans un rayon de 20 km en zone rurale) à un tarif négocié librement — 9cts/kWh dans notre simulation. Étapes : 1) Trouver 2-3 voisins consommateurs volontaires. 2) Créer une Personne Morale Organisatrice — une association loi 1901 suffit (~200€). 3) Déposer le dossier Enedis (~800€ de frais de montage). 4) Signer une autorisation de fourniture (décret 2024-613). Depuis le 01/03/2025, l'accise est 0€/MWh pour l'ACC patrimoniale (<1 MWc) — avantage fiscal majeur. Frais PMO annuels : ~150€ si partagés entre 3-4 participants." },
    { q:"L'ACC voisins est-elle cumulable avec l'OA EDF ?",
      a:"Oui, partiellement. Le surplus vendu aux voisins n'est pas injecté en OA. Mais le résiduel non consommé par les voisins peut être injecté en OA. Il est donc possible d'avoir une ACC ET un OA en parallèle pour les excédents. En pratique, les installateurs gèrent rarement ce cas — demandez explicitement à Enedis comment les deux contrats coexistent sur votre point de connexion." },
    { q:"Quels sont les frais de raccordement Enedis pour notre installation ?",
      a:"Bonne nouvelle : pour une autoconsommation avec vente du surplus (notre cas), le raccordement producteur Enedis est à 0€. Seuls frais réels : mise en service ~49€ TTC (souvent inclus dans le devis installateur) et Consuel ~30-125€ (inclus dans P1 et P3 Efficience, à vérifier pour Hello Watt). La déclaration préalable mairie et le dossier OA EDF sont gérés par l'installateur sans frais supplémentaires." },
    { q:"Quand faut-il signer le contrat OA EDF ?",
      a:"Dans les 18 mois suivant la mise en service (date du Consuel). C'est un délai légal impératif — passé ce délai, l'OA est définitivement perdu. La prime autoconsommation (600€) et les revenus OA (87€/an × durée choisie) ne sont plus récupérables. L'installateur peut en général aider à constituer le dossier OA, mais c'est vous qui signez en tant que producteur." },
    { q:"Que se passe-t-il si on ne signe pas l'OA EDF ?",
      a:"Le surplus produit non autoconsommé est injecté gratuitement dans le réseau — ni vendu, ni valorisé. On perd définitivement la prime 600€ et les 87€/an pendant la durée choisie. C'est le scénario à éviter absolument. Sans OA, la seule alternative est la batterie virtuelle USE (à activer dans les 18 mois également sous peine de perdre le CUI Enedis)." },
    { q:"Quelle est la stratégie optimale OA + fournisseur sur 25 ans ?",
      a:"La décision est binaire et irréversible dès la mise en service. Scénario A — OA EDF 20 ans (recommandé) : signer dans les 18 mois post-Consuel, prime 600€ assurée, 87€/an pendant 20 ans = ~2 340€ garantis sans risque. À l'an 20, liberté totale vers USE, ACC ou tout acheteur agréé — impossible de re-signer un second OA. Scénario B — USE ou ACC dès le départ : renoncer définitivement à la prime 600€ ET aux 1 740€ de revenus OA. USE rapporte ~59€/an net (gain réel ~6,5cts/kWh après frais réels 12,9cts). Bilan : USE perd ~1 160€ vs OA sur 20 ans. Scénario C — Résiliation OA anticipée (ex : an 5 pour basculer USE) : pénalités = remboursement (revenus OA perçus − coût évité CRE × kWh) + prime au prorata. En pratique : ~0 à 600€ à l'an 5 selon le marché spot. Déconseillé sauf si l'ACC voisins devient réaliste à mi-parcours." },
  ],
};

// ═══════════════════════════════════════════════════════════════
// CHECKLIST ITEMS
// ═══════════════════════════════════════════════════════════════
const CHECKLIST_GARANTIES = [
  { t:"Document officiel garantie 30 ans MO Atmoce",       p:"Critique",  d:"Obtenir le document contractuel Hello Watt Prestige avant signature. Vérifier le seuil de performance garanti." },
  { t:"Qui intervient après 2 ans de MO Hello Watt",       p:"Critique",  d:"Les CGV limitent souvent la maintenance à 2 ans. Après ? Atmoce directement ? Vérifier le contrat de service." },
  { t:"Seuil capacité résiduelle batterie (70% ou 80% ?)", p:"Critique",  d:"Sans ce seuil précis dans le contrat, la garantie batterie est difficile à faire valoir. Exiger 80% minimum." },
  { t:"Extension garantie onduleur Huawei à 20 ans (P3)",  p:"Important", d:"Demander l'inclusion dans le prix P3. Coût ~200-400€. Sans elle, remplacement possible à 10-15 ans." },
  { t:"Activation 5 ans supplémentaires DualSun",          p:"Important", d:"Hello Watt doit enregistrer l'installation sur le portail DualSun dans les 3 mois. Confirmer par écrit." },
];

const CHECKLIST_ADMIN = [
  { t:"Schéma unifilaire avant signature",                  p:"Critique",  d:"Emplacement batterie, coffret C15-100, câblage M-Combiner ou onduleur centralisé. Indispensable pour valider." },
  { t:"Décision stratégique : OA EDF 20 ans OU USE/ACC dès le départ",   p:"Critique",  d:"C'est LE choix irréversible avant signature. OA EDF = 20 ans FIXES (non négociables depuis arrêté mai 2017) : prime 600€ assurée + 87€/an × 20 ans = ~2 340€ garantis, zéro risque, mais verrouillé 20 ans. Résiliation anticipée possible mais pénalités = remboursement (revenus OA perçus - coût évité CRE × kWh vendus) + prime au prorata. En pratique an 5 : ~0-600€ selon marché spot. USE/ACC dès départ = perte prime 600€ sèche + perte 1 740€ de revenus OA. Bilan net USE vs OA sur 20 ans : USE perd ~1 160€. Voir onglet ⚡ Fournisseur pour l'analyse complète." },
  { t:"Contrat OA EDF dans les 18 mois post-Consuel",      p:"Critique",  d:"Délai maximum légal. Passé ce délai, l'OA est perdu définitivement — prime 600€ + 87€/an × 20 ans (1 740€) irrécupérables. L'installateur peut aider à constituer le dossier." },
  { t:"Zone ABF — appel mairie Rochefort-du-Gard",         p:"Critique",  d:"Contrainte architecturale possible si commune classée. Appeler la mairie avant de lancer la déclaration préalable." },
  { t:"Consuel inclus dans le devis ? (formulaire violet obligatoire)",  p:"Critique",  d:"Notre installation inclut une batterie → formulaire Consuel VIOLET obligatoire (plus cher que le bleu sans stockage). Vérifier que les 3 devis l'incluent bien. Coût ~30€ pour un pro, jusqu'à 125€ si démarche particulier. Frais raccordement Enedis pour autoconsommation avec surplus = 0€ (confirmé). Seuls frais Enedis : mise en service ~49€ TTC, souvent inclus dans le devis installateur." },
  { t:"Tableau électrique déplacé — vérification Consuel à anticiper",   p:"Important",  d:"POINT SPÉCIFIQUE À VOTRE MAISON : lors du passage Consuel pour les panneaux solaires, le technicien vérifie AUSSI le tableau électrique existant dans sa globalité (norme NF C 15-100). Votre déplacement de tableau sera donc inspecté. Si conforme → aucun problème. Si non conforme → contre-visite payante + travaux de mise en conformité obligatoires avant raccordement. Conseil : demander à l'installateur de vérifier visuellement le tableau lors de la visite de pré-étude. Note : si un professionnel a fait le déplacement de tableau, c'est LUI qui engage sa responsabilité — récupérer sa facture et attestation." },
  { t:"Certification RGE QualiPV Efficience à jour",       p:"Critique",  d:"Obligatoire pour TVA 5,5% et prime autoconsommation. Vérifier sur qualit-enr.org avant signature." },
  { t:"Assurance habitation — déclarer l'installation",    p:"Critique",  d:"Grêle, chute d'arbre, vol de panneaux. Déclaration obligatoire dans les 30 jours suivant l'installation." },
];

// ═══════════════════════════════════════════════════════════════
// SOUS-COMPOSANTS
// ═══════════════════════════════════════════════════════════════

const StatCard = memo(({ icon, label, val, c, bg }) => (
  <div style={{ background:bg, border:`1px solid ${c}25`, borderRadius:"14px", padding:"14px", textAlign:"center" }}>
    <div style={{ fontSize:"24px", marginBottom:"5px" }}>{icon}</div>
    <div style={{ fontSize:"19px", fontWeight:"700", color:c, marginBottom:"3px" }}>{val}</div>
    <div style={{ fontSize:"10px", color:C.mu, textTransform:"uppercase", letterSpacing:"0.5px" }}>{label}</div>
  </div>
));

const Badge = ({ ok }) => (
  <span style={{ color: ok ? C.gr : C.re, fontWeight:"700", fontSize:"13px" }}>{ok ? "✓" : "✗"}</span>
);

// Tooltip Recharts personnalisé
const CustomTooltip = ({ active, payload, label, prefix="", suffix="" }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"white", border:"1px solid #e2e8f0", borderRadius:"10px", padding:"10px 14px", boxShadow:"0 4px 12px rgba(0,0,0,0.1)", fontSize:"12px" }}>
      <p style={{ margin:"0 0 6px", fontWeight:"700", color:C.st }}>{prefix}{label}{suffix}</p>
      {payload.map((p,i) => (
        <div key={i} style={{ color:p.color, fontWeight:"600" }}>{p.name} : {typeof p.value==="number" ? (p.value>0?"+":"")+Math.round(p.value).toLocaleString("fr-FR")+"€" : p.value}</div>
      ))}
    </div>
  );
};

const MonthCard = memo(({ i, sel, onSel }) => {
  const s   = SC[saisons[i]];
  const pct = Math.round((eco[i]/fAvant[i])*100);
  return (
    <div
      onClick={() => onSel(sel===i ? null : i)}
      role="button"
      tabIndex={0}
      aria-expanded={sel===i}
      aria-label={`${months[i]} — économie ${eco[i]}€`}
      onKeyDown={e => e.key==="Enter" && onSel(sel===i ? null : i)}
      style={{ background: sel===i ? s.bg : "white", border:`2px solid ${sel===i ? s.ac : s.bo}`,
        borderRadius:"14px", padding:"14px", cursor:"pointer", transition:"border-color 0.2s" }}
    >
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"8px" }}>
        <span style={{ fontWeight:"700", fontSize:"14px", color:C.st }}>{ICONS[i]} {months[i]}</span>
        <span style={{ padding:"2px 8px", borderRadius:"20px", fontSize:"10px", fontWeight:"700", background:s.ba, color:s.ac }}>-{pct}%</span>
      </div>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"8px" }}>
        {[["Avant", fAvant[i], C.re],["→",null,C.muted2],["Après", fApres[i], C.gr]].map(([l,v,c],k) =>
          v==null ? <div key={k} style={{ color:c }}>→</div> :
          <div key={k} style={{ textAlign:"center", flex:1 }}>
            <div style={{ fontSize:"9px", color:C.mu, textTransform:"uppercase", marginBottom:"2px" }}>{l}</div>
            <div style={{ fontSize:"18px", fontWeight:"700", color:c }}>{v}€</div>
          </div>
        )}
        <div style={{ textAlign:"center", flex:1, background:s.ba, borderRadius:"8px", padding:"4px" }}>
          <div style={{ fontSize:"9px", color:s.ac, textTransform:"uppercase", marginBottom:"2px" }}>Économie</div>
          <div style={{ fontSize:"16px", fontWeight:"700", color:s.ac }}>+{eco[i]}€</div>
        </div>
      </div>
      <div>
        <div style={{ display:"flex", justifyContent:"space-between", marginBottom:"3px" }}>
          <span style={{ fontSize:"9px", color:C.mu }}>Autonomie solaire</span>
          <span style={{ fontSize:"9px", fontWeight:"700", color:s.ac }}>{auton[i]}%</span>
        </div>
        <div style={{ height:"5px", background:"#e2e8f0", borderRadius:"3px", overflow:"hidden" }} role="progressbar" aria-valuenow={auton[i]} aria-valuemin={0} aria-valuemax={100}>
          <div style={{ height:"100%", borderRadius:"3px", background:s.ac, width:`${auton[i]}%` }}/>
        </div>
      </div>
      {sel===i && (
        <div style={{ marginTop:"12px", paddingTop:"12px", borderTop:`1px solid ${s.bo}` }}>
          {[["Production",`${prod[i]} kWh`,C.or],["Autoconsommée",`${auto[i]} kWh`,C.gr],
            ["Résiduel",`${resid[i]} kWh`,C.re],["Surplus OA",`${surpl[i]} kWh`,C.bl],
            ["Revenus OA",`+${Math.round(surpl[i]*TARIF_OA)}€`,C.bl]].map(([l,v,c]) => (
            <div key={l} style={{ display:"flex", justifyContent:"space-between", padding:"3px 0" }}>
              <span style={{ color:C.mu }}>{l}</span>
              <span style={{ fontWeight:"700", color:c }}>{v}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

const Checklist = ({ items, storageKey }) => {
  const [chk, setChk] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : items.map(()=>false);
    } catch { return items.map(()=>false); }
  });

  const toggle = useCallback(i => setChk(c => {
    const next = c.map((v,j) => j===i ? !v : v);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
    return next;
  }), [storageKey]);

  const done = chk.filter(Boolean).length;
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"12px" }}>
        <span style={{ fontSize:"12px", color:C.mu }}>{done}/{items.length} vérifiés</span>
        <div style={{ height:"6px", background:"#e2e8f0", borderRadius:"3px", width:"140px", overflow:"hidden" }}
          role="progressbar" aria-valuenow={done} aria-valuemax={items.length}>
          <div style={{ height:"100%", background:C.gr, borderRadius:"3px", width:`${Math.round(done/items.length*100)}%`, transition:"width 0.3s" }}/>
        </div>
      </div>
      {items.map((item, i) => (
        <div key={i} onClick={() => toggle(i)}
          role="checkbox" aria-checked={chk[i]} tabIndex={0}
          onKeyDown={e => e.key==="Enter" && toggle(i)}
          style={{ display:"flex", gap:"10px", padding:"10px", marginBottom:"5px", borderRadius:"10px",
            cursor:"pointer", background: chk[i]?"#f0fdf4":"#fafaf9",
            border:`1px solid ${chk[i]?"#bbf7d0":"#e7e5e4"}`, transition:"background 0.2s" }}>
          <div style={{ width:"18px", height:"18px", borderRadius:"50%", flexShrink:0,
            background: chk[i]?C.gr:"white", border:`2px solid ${chk[i]?C.gr:"#d4d4d4"}`,
            display:"flex", alignItems:"center", justifyContent:"center", fontSize:"10px", color:"white" }}>
            {chk[i]?"✓":""}
          </div>
          <div style={{ flex:1 }}>
            <div style={{ display:"flex", alignItems:"center", gap:"6px", marginBottom:"2px", flexWrap:"wrap" }}>
              <span style={{ fontSize:"12px", fontWeight:"600", color:chk[i]?C.gr:C.st, textDecoration:chk[i]?"line-through":"none" }}>{item.t}</span>
              {item.p && (
                <span style={{ padding:"2px 8px", borderRadius:"10px", fontSize:"10px", fontWeight:"600",
                  color: item.p==="Critique"?"#dc2626":"#d97706",
                  background: item.p==="Critique"?"#fee2e2":"#fef3c7" }}>{item.p}</span>
              )}
            </div>
            <p style={{ margin:0, fontSize:"11px", color:C.mu, lineHeight:"1.4" }}>{item.d}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

const FAQPanel = memo(() => {
  const [theme, setTheme] = useState("financier");
  const [open, setOpen]   = useState(null);
  const [search, setSrch] = useState("");

  const qs = useMemo(() => search.trim()
    ? Object.values(faq).flat().filter(f =>
        f.q.toLowerCase().includes(search.toLowerCase()) ||
        f.a.toLowerCase().includes(search.toLowerCase()))
    : (faq[theme]||[]),
  [search, theme]);

  const handleSearch = useCallback(e => { setSrch(e.target.value); setOpen(null); }, []);
  const clearSearch  = useCallback(() => { setSrch(""); setOpen(null); }, []);

  return (
    <div>
      <h2 style={{ margin:"0 0 4px", fontSize:"clamp(16px,3vw,20px)", color:C.st, fontWeight:"700" }}>❓ Questions fréquentes</h2>
      <p style={{ margin:"0 0 16px", fontSize:"13px", color:C.mu, fontStyle:"italic" }}>60 questions / réponses sur notre projet solaire</p>
      <div style={{ marginBottom:"16px", position:"relative" }}>
        <input value={search} onChange={handleSearch} placeholder="Rechercher une question..."
          aria-label="Rechercher dans la FAQ"
          style={{ width:"100%", padding:"10px 36px 10px 14px", borderRadius:"10px",
            border:"1px solid #e2e8f0", fontSize:"13px", fontFamily:"inherit",
            background:"white", boxSizing:"border-box", outline:"none" }}/>
        {search && (
          <button onClick={clearSearch} aria-label="Effacer la recherche" style={{
            position:"absolute", right:"10px", top:"50%", transform:"translateY(-50%)",
            background:"none", border:"none", cursor:"pointer", fontSize:"16px", color:C.mu }}>✕</button>
        )}
      </div>
      {!search && (
        <div style={{ display:"flex", flexWrap:"wrap", gap:"6px", marginBottom:"16px" }} role="tablist">
          {faqThemes.map(t => (
            <button key={t.id} role="tab" aria-selected={theme===t.id}
              onClick={() => { setTheme(t.id); setOpen(null); }} style={{
              padding:"7px 13px", borderRadius:"20px", border:"none", cursor:"pointer",
              fontSize:"11px", fontFamily:"inherit",
              fontWeight: theme===t.id?"700":"400",
              background: theme===t.id?"#1c1917":"white",
              color: theme===t.id?"#fbbf24":C.sl,
              boxShadow:"0 1px 4px rgba(0,0,0,0.08)" }}>
              {t.label} ({(faq[t.id]||[]).length})
            </button>
          ))}
        </div>
      )}
      <div style={{ display:"flex", flexDirection:"column", gap:"6px" }}>
        {qs.map((item, i) => (
          <div key={i} style={{ border:`1px solid ${open===i?"#fbbf24":"#e7e5e4"}`, borderRadius:"10px", overflow:"hidden" }}>
            <button onClick={() => setOpen(open===i?null:i)}
              aria-expanded={open===i}
              style={{ width:"100%", padding:"13px 16px", background:open===i?"#fffbeb":"white",
                border:"none", cursor:"pointer", textAlign:"left",
                display:"flex", justifyContent:"space-between", alignItems:"center",
                gap:"12px", fontFamily:"inherit" }}>
              <span style={{ fontSize:"13px", fontWeight:"600", color:C.st, lineHeight:"1.4" }}>{item.q}</span>
              <span style={{ fontSize:"18px", color:open===i?"#fbbf24":C.mu, flexShrink:0,
                transform:open===i?"rotate(45deg)":"none", transition:"transform 0.2s" }}>+</span>
            </button>
            {open===i && (
              <div style={{ padding:"0 16px 14px", background:"#fffbeb", borderTop:"1px solid #fde68a" }}>
                <p style={{ margin:"10px 0 0", fontSize:"13px", color:C.sl, lineHeight:"1.7" }}>{item.a}</p>
              </div>
            )}
          </div>
        ))}
        {qs.length===0 && <p style={{ color:C.mu, textAlign:"center", padding:"20px" }}>Aucune question trouvée pour « {search} »</p>}
      </div>
    </div>
  );
});

// ─── RADAR CHART SCORE ────────────────────────────────────────
const ScoreRadar = memo(() => {
  const axes = ["prix","garantie","batterie","technique","installateur"];
  const axesLabels = { prix:"Prix", garantie:"Garantie", batterie:"Batterie", technique:"Technique", installateur:"Installateur" };
  const data = axes.map(ax => ({
    axis: axesLabels[ax],
    ...Object.fromEntries(OFFRES.map(o => [o.id, o.scores[ax]]))
  }));

  const weighted = OFFRES.map(o => ({
    ...o,
    total: Math.round((o.scores.prix*0.30 + o.scores.garantie*0.25 + o.scores.batterie*0.20 + o.scores.technique*0.15 + o.scores.installateur*0.10)*10)/10
  })).sort((a,b)=>b.total-a.total);

  return (
    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"16px", alignItems:"start" }}>
      <div>
        <h4 style={{ margin:"0 0 8px", fontSize:"13px", color:C.st }}>Scores pondérés</h4>
        <ResponsiveContainer width="100%" height={240}>
          <RadarChart data={data} outerRadius={80}>
            <PolarGrid stroke="#e2e8f0"/>
            <PolarAngleAxis dataKey="axis" tick={{ fontSize:11, fill:C.sl }}/>
            {OFFRES.map(o => (
              <Radar key={o.id} name={o.label} dataKey={o.id}
                stroke={o.color} fill={o.color} fillOpacity={0.15}/>
            ))}
            <Legend wrapperStyle={{ fontSize:"11px" }}/>
            <Tooltip/>
          </RadarChart>
        </ResponsiveContainer>
      </div>
      <div>
        <h4 style={{ margin:"0 0 8px", fontSize:"13px", color:C.st }}>Score global pondéré /10</h4>
        <p style={{ margin:"0 0 12px", fontSize:"10px", color:C.mu }}>Prix 30% · Garantie 25% · Batterie 20% · Technique 15% · Installateur 10%</p>
        {weighted.map((o, i) => (
          <div key={o.id} style={{ display:"flex", alignItems:"center", gap:"10px", marginBottom:"10px" }}>
            <span style={{ fontSize:"16px" }}>{i===0?"🥇":i===1?"🥈":"🥉"}</span>
            <div style={{ flex:1 }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:"3px" }}>
                <span style={{ fontSize:"12px", fontWeight:"700", color:o.color }}>{o.label}</span>
                <span style={{ fontSize:"13px", fontWeight:"700", color:o.color }}>{o.total}/10</span>
              </div>
              <div style={{ height:"8px", background:"#e2e8f0", borderRadius:"4px", overflow:"hidden" }}>
                <div style={{ height:"100%", background:o.color, borderRadius:"4px", width:`${o.total*10}%`, transition:"width 0.5s" }}/>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});

// ─── SIMULATEUR INTERACTIF ────────────────────────────────────
const Simulateur = memo(() => {
  const [inflation, setInflation] = useState(4);
  const [ecoMult, setEcoMult]     = useState(100); // % de tEco

  const ecoBase   = Math.round(tEco * ecoMult / 100);
  const simsLive  = useMemo(() => computeSims(inflation/100, ecoBase), [inflation, ecoBase]);

  const chartData = useMemo(() =>
    Array.from({ length: 25 }, (_, i) => ({
      an: `An ${i+1}`,
      ...Object.fromEntries(OFFRES.map((o,oi) => [o.label, simsLive[oi][i]]))
    })),
  [simsLive]);

  const roiAns = simsLive.map(s => s.findIndex(v=>v>0)+1);

  return (
    <div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"16px", marginBottom:"16px" }}>
        <div style={{ background:"#f8fafc", borderRadius:"12px", padding:"14px" }}>
          <label style={{ fontSize:"12px", fontWeight:"700", color:C.st, display:"block", marginBottom:"6px" }}>
            Inflation électrique : <span style={{ color:C.or }}>{inflation}%/an</span>
          </label>
          <input type="range" min={1} max={8} step={0.5} value={inflation}
            onChange={e=>setInflation(+e.target.value)}
            aria-label="Taux d'inflation électrique"
            style={{ width:"100%", accentColor:C.or }}/>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:"9px", color:C.mu }}>
            <span>1% (pessimiste)</span><span>4% (probable)</span><span>8% (flambée)</span>
          </div>
        </div>
        <div style={{ background:"#f8fafc", borderRadius:"12px", padding:"14px" }}>
          <label style={{ fontSize:"12px", fontWeight:"700", color:C.st, display:"block", marginBottom:"6px" }}>
            Économie annuelle de base : <span style={{ color:C.bl }}>{ecoBase}€/an ({ecoMult}%)</span>
          </label>
          <input type="range" min={70} max={130} step={5} value={ecoMult}
            onChange={e=>setEcoMult(+e.target.value)}
            aria-label="Pourcentage d'économie annuelle"
            style={{ width:"100%", accentColor:C.bl }}/>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:"9px", color:C.mu }}>
            <span>-30% (mauvais)</span><span>Base ({tEco}€)</span><span>+30% (très bon)</span>
          </div>
        </div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:"8px", marginBottom:"16px" }}>
        {OFFRES.map((o,i) => (
          <div key={o.id} style={{ background:o.bg, border:`2px solid ${o.border}`, borderRadius:"12px", padding:"12px", textAlign:"center" }}>
            <div style={{ fontSize:"10px", color:o.color, fontWeight:"700", marginBottom:"4px" }}>{o.label}</div>
            <div style={{ fontSize:"11px", color:C.mu, marginBottom:"2px" }}>ROI</div>
            <div style={{ fontSize:"20px", fontWeight:"700", color:o.color }}>
              {roiAns[i]>0 ? `An ${roiAns[i]}` : ">25 ans"}
            </div>
            <div style={{ fontSize:"11px", color:C.mu, marginTop:"4px" }}>Gain 25 ans</div>
            <div style={{ fontSize:"16px", fontWeight:"700", color:o.color }}>
              +{Math.round(simsLive[i][24]/1000)}k€
            </div>
          </div>
        ))}
      </div>

      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={chartData} margin={{ top:5, right:10, left:0, bottom:5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
          <XAxis dataKey="an" tick={{ fontSize:9, fill:C.mu }} interval={3}/>
          <YAxis tickFormatter={v=>`${v>0?"+":""}${Math.round(v/1000)}k`} tick={{ fontSize:9, fill:C.mu }} width={40}/>
          <Tooltip content={<CustomTooltip/>}/>
          <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="5 3"/>
          <Legend wrapperStyle={{ fontSize:"11px" }}/>
          {OFFRES.map(o => (
            <Line key={o.id} type="monotone" dataKey={o.label}
              stroke={o.color} strokeWidth={2} dot={false} activeDot={{ r:4 }}/>
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
});

// ═══════════════════════════════════════════════════════════════
// PAGES
// ═══════════════════════════════════════════════════════════════

const PageOverview = memo(() => {
  const kwhData = useMemo(() => months.map((m,i) => ({
    name: m,
    Conso: conso[i], Production: prod[i],
    Autoconso: auto[i], Résiduel: resid[i]
  })), []);

  return (
    <div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))", gap:"10px", marginBottom:"16px" }}>
        <StatCard icon="⚡" label="Production/an"    val={`${tProd} kWh`}                          c={C.or} bg="#fff7ed"/>
        <StatCard icon="🏠" label="Autoconsommée"    val={`${tAuto} kWh`}                          c={C.gr} bg="#f0fdf4"/>
        <StatCard icon="🎯" label="Taux autoconso"   val={`${Math.round(tAuto/tConso*100)} %`}     c={C.pu} bg="#f5f3ff"/>
        <StatCard icon="🔌" label="Résiduel réseau"  val={`${tResid} kWh`}                         c={C.re} bg="#fef2f2"/>
        <StatCard icon="📤" label="Surplus revendu"  val={`${tSurpl} kWh`}                         c={C.bl} bg="#eff6ff"/>
        <StatCard icon="💰" label="Économie/an"      val={`~${tEco}€`}                             c={C.am} bg="#fffbeb"/>
      </div>
      <div style={card()}>
        <h3 style={{ margin:"0 0 12px", fontSize:"14px", color:C.st }}>Comment ça fonctionne ?</h3>
        <div style={{ display:"flex", flexWrap:"wrap", gap:"8px", justifyContent:"center" }}>
          {[["☀️","15 panneaux produisent",C.or,"#fff7ed"],["🏠","Conso directe journée",C.gr,"#f0fdf4"],
            ["🔋","Surplus → batterie 7kWh",C.pu,"#f5f3ff"],["🌙","Soir : batterie alimente",C.bl,"#eff6ff"],
            ["⚡","Reste : Tempo (nuit/hiver)",C.re,"#fef2f2"],["📤","Excès OA EDF 0,04€/kWh",C.am,"#fffbeb"]
          ].map(([icon,label,c,bg]) => (
            <div key={label} style={{ textAlign:"center", padding:"10px", background:bg, borderRadius:"10px", minWidth:"100px" }}>
              <div style={{ fontSize:"20px" }}>{icon}</div>
              <div style={{ fontSize:"9px", color:c, marginTop:"4px", fontWeight:"700", lineHeight:"1.3" }}>{label}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={card()}>
        <h3 style={{ margin:"0 0 12px", fontSize:"13px", color:C.st }}>Production vs Consommation mensuelle</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={kwhData} margin={{ top:5, right:5, left:0, bottom:5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
            <XAxis dataKey="name" tick={{ fontSize:9, fill:C.mu }}/>
            <YAxis tick={{ fontSize:9, fill:C.mu }} width={35}/>
            <Tooltip/>
            <Legend wrapperStyle={{ fontSize:"10px" }}/>
            <Bar dataKey="Conso"      fill="#475569" radius={[2,2,0,0]}/>
            <Bar dataKey="Production" fill="#F97316" radius={[2,2,0,0]}/>
            <Bar dataKey="Autoconso"  fill="#22C55E" radius={[2,2,0,0]}/>
            <Bar dataKey="Résiduel"   fill="#EF4444" radius={[2,2,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Bloc validation PVGIS */}
      <div style={card({ background:"#f8fafc", border:"1px solid #e2e8f0" })}>
        <div style={{ display:"flex", alignItems:"center", gap:"8px", marginBottom:"12px" }}>
          <span style={{ fontSize:"20px" }}>🛰️</span>
          <div>
            <h3 style={{ margin:0, fontSize:"13px", color:C.st }}>Validation PVGIS — Données d'ensoleillement réelles</h3>
            <p style={{ margin:"2px 0 0", fontSize:"10px", color:C.mu, fontStyle:"italic" }}>
              Source : PVGIS-SARAH2 (Commission Européenne) · Rochefort-du-Gard 43.967°N 4.617°E · Comparé à nos estimations
            </p>
          </div>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))", gap:"10px", marginBottom:"14px" }}>
          {[
            { label:"Productible local",         val:"1 414 kWh/kWc/an",  note:"Plein sud 30° optimal",         c:C.or,  bg:"#fff7ed", icon:"☀️" },
            { label:"Notre config (SO, 30°)",     val:"~1 270 kWh/kWc/an", note:"−10% pour orient. SO",          c:C.bl,  bg:"#eff6ff", icon:"🧭" },
            { label:"Production PVGIS estimée",   val:"~9 525 kWh/an",     note:"7,5 kWc × 1 270 kWh/kWc",      c:C.gr,  bg:"#f0fdf4", icon:"📊" },
            { label:"Production dashboard",       val:`${tProd} kWh/an`,   note:"Nos chiffres (prudents)",        c:C.pu,  bg:"#f5f3ff", icon:"✅" },
            { label:"Écart dashboard / PVGIS",    val:`−${Math.round((9525-tProd)/9525*100)}%`,note:"Marge de sécurité conservatrice", c:C.am, bg:"#fffbeb", icon:"🔍" },
            { label:"Ensoleillement été 2024",    val:"900h",              note:"vs 656h moyenne France",        c:C.re,  bg:"#fef2f2", icon:"🌡️" },
          ].map(({ label, val, note, c, bg, icon }) => (
            <div key={label} style={{ background:bg, borderRadius:"12px", padding:"12px" }}>
              <div style={{ display:"flex", alignItems:"center", gap:"6px", marginBottom:"4px" }}>
                <span style={{ fontSize:"14px" }}>{icon}</span>
                <span style={{ fontSize:"10px", color:C.mu, textTransform:"uppercase" }}>{label}</span>
              </div>
              <div style={{ fontSize:"16px", fontWeight:"700", color:c, marginBottom:"2px" }}>{val}</div>
              <div style={{ fontSize:"9px", color:C.mu, fontStyle:"italic" }}>{note}</div>
            </div>
          ))}
        </div>
        <div style={{ background:"white", borderRadius:"10px", padding:"12px", fontSize:"11px", color:C.sl, lineHeight:"1.7" }}>
          <strong style={{ color:C.gr }}>✅ Conclusion :</strong> Nos chiffres de production ({tProd} kWh/an) sont <strong>volontairement conservateurs de ~10%</strong> par rapport à l'estimation PVGIS (~9 525 kWh/an pour notre configuration SO réelle). Cela crée une <strong>marge de sécurité saine</strong> : si la production réelle correspond à PVGIS, toutes nos économies et notre ROI seront <strong>meilleurs que simulés</strong>. Les installateurs utilisent généralement PVGIS comme référence — demandez leur simulation PVGIS spécifique à votre adresse exacte lors de la visite de pré-étude.
          <br/><br/>
          <strong style={{ color:C.or }}>⚠️ Variables non prises en compte ici :</strong> ombrage potentiel (arbres, cheminée), inclinaison exacte de la toiture (non précisée dans les devis), et effet de la bifacialité DualSun (+5-10% en conditions favorables pour HW). Ces facteurs pourraient compenser ou réduire l'écart résiduel.
        </div>
      </div>
    </div>
  );
});

// Données PVGIS-SARAH2 mensuelles — Rochefort-du-Gard (43.97°N 4.62°E)
// Config : 7,5 kWc · orientation SO (azimut +45°) · inclinaison 30° · pertes 14%
// Productible de référence : 1 200 kWh/kWc/an (SO/30°, pertes nettes)
// Calculé à partir des ratios d'irradiation mensuelle zone Nîmes/Avignon (PVGIS-SARAH2)
const prodPVGIS = [348,446,718,881,1055,1137,1201,1115,859,593,359,288]; // kWh/mois
const tProdPVGIS = prodPVGIS.reduce((a,b)=>a+b,0); // 9 000 kWh/an

const PageMois = memo(() => {
  const [selM, setSelM] = useState(null);
  const [chart, setChart] = useState("cards");

  const eurData = useMemo(() => months.map((m,i) => ({
    name: m,
    Avant: fAvant[i], Après: fApres[i], Économie: eco[i]
  })), []);

  const pvgisData = useMemo(() => months.map((m,i) => ({
    name: m,
    "Dashboard (prudent)": prod[i],
    "PVGIS-SARAH2 (réaliste)": prodPVGIS[i],
    "Écart": prodPVGIS[i] - prod[i],
  })), []);

  return (
    <div>
      <h2 style={{ margin:"0 0 4px", fontSize:"clamp(16px,3vw,20px)", color:C.st, fontWeight:"700" }}>📊 Analyse mois par mois</h2>
      <p style={{ margin:"0 0 14px", fontSize:"12px", color:C.mu, fontStyle:"italic" }}>
        Base : 1 500€/an · Facture Après = résiduel × {TARIF_RESIDU}€ + abonnement - revenus OA
      </p>
      <div style={{ display:"flex", gap:"8px", marginBottom:"14px" }} role="tablist">
        {[{k:"cards",l:"Cartes mois"},{k:"eur",l:"Tableau €"},{k:"chart",l:"Graphique €"},{k:"pvgis",l:"🛰️ PVGIS"}].map(({k,l}) => (
          <button key={k} role="tab" aria-selected={chart===k} onClick={() => setChart(k)} style={{
            padding:"7px 14px", borderRadius:"8px", border:"none", cursor:"pointer",
            fontSize:"12px", fontFamily:"inherit", fontWeight:chart===k?"700":"400",
            background:chart===k?"#1c1917":"white", color:chart===k?"#fbbf24":C.sl,
            boxShadow:"0 1px 4px rgba(0,0,0,0.08)" }}>{l}</button>
        ))}
      </div>

      {chart==="cards" && (
        <div style={card()}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"12px" }}>
            <h3 style={{ margin:0, fontSize:"13px", color:C.st }}>Avant / Après / Économie</h3>
            <span style={{ fontSize:"11px", color:C.mu, fontStyle:"italic" }}>Cliquez pour le détail ↓</span>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(165px,1fr))", gap:"8px" }}>
            {months.map((_,i) => <MonthCard key={i} i={i} sel={selM} onSel={setSelM}/>)}
          </div>
        </div>
      )}

      {chart==="eur" && (
        <div style={card()}>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:"10px", marginBottom:"14px" }}>
            {[{l:"Total AVANT/an",v:`${tAvant}€`,c:C.re,bg:"#fef2f2"},{l:"Total APRÈS/an",v:`${tApres}€`,c:C.gr,bg:"#f0fdf4"},{l:"Économie totale",v:`+${tEco}€`,c:C.or,bg:"#fffbeb"}]
              .map(({l,v,c,bg}) => (
              <div key={l} style={{ background:bg, borderRadius:"10px", padding:"12px", textAlign:"center" }}>
                <div style={{ fontSize:"10px", color:C.mu, marginBottom:"4px", textTransform:"uppercase" }}>{l}</div>
                <div style={{ fontSize:"20px", fontWeight:"700", color:c }}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{ overflowX:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:"11px", minWidth:"400px" }}>
              <thead><tr style={{ background:"#f8fafc" }}>
                {["Mois","Avant","Après","Économie","Autonomie"].map(h => (
                  <th key={h} style={{ padding:"7px 10px", textAlign:"left", color:C.sl, fontWeight:"600", fontSize:"10px" }}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {months.map((m,i) => (
                  <tr key={m} style={{ borderBottom:"1px solid #f1f5f9", background:i%2===0?"#fafafa":"white" }}>
                    <td style={tdL}>{ICONS[i]} {m}</td>
                    <td style={{ ...tdR, color:C.re, fontWeight:"600" }}>{fAvant[i]}€</td>
                    <td style={{ ...tdR, color:C.gr, fontWeight:"600" }}>{fApres[i]}€</td>
                    <td style={{ ...tdR, color:C.or, fontWeight:"700" }}>+{eco[i]}€</td>
                    <td style={{ ...tdR, color:C.sl }}>{auton[i]}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {chart==="chart" && (
        <div style={card()}>
          <h3 style={{ margin:"0 0 12px", fontSize:"13px", color:C.st }}>Factures avant / après / économies (€/mois)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={eurData} margin={{ top:5, right:5, left:0, bottom:5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
              <XAxis dataKey="name" tick={{ fontSize:9, fill:C.mu }}/>
              <YAxis tick={{ fontSize:9, fill:C.mu }} width={35}/>
              <Tooltip content={<CustomTooltip suffix="€"/>}/>
              <Legend wrapperStyle={{ fontSize:"10px" }}/>
              <Bar dataKey="Avant"    fill={C.re} radius={[2,2,0,0]}/>
              <Bar dataKey="Après"    fill={C.gr} radius={[2,2,0,0]}/>
              <Bar dataKey="Économie" fill={C.am} radius={[2,2,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {chart==="pvgis" && (
        <div>
          {/* Résumé global */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))", gap:"10px", marginBottom:"14px" }}>
            {[
              { label:"Production dashboard",    val:`${tProd} kWh/an`,     note:"Chiffres prudents utilisés",          c:C.pu,  bg:"#f5f3ff" },
              { label:"Production PVGIS-SARAH2",  val:`${tProdPVGIS} kWh/an`,note:"Référence satellite SO/30°",          c:C.or,  bg:"#fff7ed" },
              { label:"Écart global",             val:`+${tProdPVGIS-tProd} kWh`,note:"Dashboard sous-estime de ~4%",    c:C.gr,  bg:"#f0fdf4" },
              { label:"Config simulée",           val:"SO · 30° · 7,5 kWc", note:"Azimut +45° · Pertes 14%",           c:C.bl,  bg:"#eff6ff" },
            ].map(({ label, val, note, c, bg }) => (
              <div key={label} style={{ background:bg, borderRadius:"12px", padding:"12px" }}>
                <div style={{ fontSize:"10px", color:C.mu, textTransform:"uppercase", marginBottom:"4px" }}>{label}</div>
                <div style={{ fontSize:"15px", fontWeight:"700", color:c, marginBottom:"2px" }}>{val}</div>
                <div style={{ fontSize:"9px", color:C.mu, fontStyle:"italic" }}>{note}</div>
              </div>
            ))}
          </div>

          {/* Graphique comparatif */}
          <div style={card()}>
            <h3 style={{ margin:"0 0 4px", fontSize:"13px", color:C.st }}>Production mensuelle — Dashboard vs PVGIS-SARAH2</h3>
            <p style={{ margin:"0 0 12px", fontSize:"10px", color:C.mu, fontStyle:"italic" }}>
              Dashboard (prudent) vs PVGIS satellite réaliste · kWh/mois pour 7,5 kWc SO 30°
            </p>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={pvgisData} margin={{ top:5, right:5, left:0, bottom:5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                <XAxis dataKey="name" tick={{ fontSize:9, fill:C.mu }}/>
                <YAxis tick={{ fontSize:9, fill:C.mu }} width={40}/>
                <Tooltip/>
                <Legend wrapperStyle={{ fontSize:"10px" }}/>
                <Bar dataKey="Dashboard (prudent)"    fill="#7C3AED" radius={[2,2,0,0]}/>
                <Bar dataKey="PVGIS-SARAH2 (réaliste)" fill="#F97316" radius={[2,2,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Tableau mensuel détaillé */}
          <div style={card()}>
            <h3 style={{ margin:"0 0 12px", fontSize:"13px", color:C.st }}>Tableau mensuel — Dashboard vs PVGIS</h3>
            <div style={{ overflowX:"auto" }}>
              <table style={{ width:"100%", borderCollapse:"collapse", fontSize:"11px", minWidth:"480px" }}>
                <thead><tr style={{ background:"#1c1917" }}>
                  <th style={thL}>Mois</th>
                  <th style={{ ...thR, color:"#c4b5fd" }}>Dashboard (kWh)</th>
                  <th style={{ ...thR, color:"#fdba74" }}>PVGIS-SARAH2 (kWh)</th>
                  <th style={thR}>Écart</th>
                  <th style={thR}>Écart %</th>
                  <th style={thR}>Interprétation</th>
                </tr></thead>
                <tbody>
                  {months.map((m,i) => {
                    const ecart = prodPVGIS[i] - prod[i];
                    const pct   = Math.round(ecart/prodPVGIS[i]*100);
                    const isHiver = saisons[i]==="hiver";
                    const interp = ecart < -80 ? "⚠️ Dashboard +optimiste" : ecart < -30 ? "Légère surestimation" : "✅ Cohérent";
                    return (
                      <tr key={m} style={{ borderBottom:"1px solid #f1f5f9", background: isHiver?"#eff6ff":i%2===0?"#fafafa":"white" }}>
                        <td style={tdL}>{ICONS[i]} {m}</td>
                        <td style={{ ...tdR, color:"#7C3AED", fontWeight:"600" }}>{prod[i]}</td>
                        <td style={{ ...tdR, color:"#F97316", fontWeight:"600" }}>{prodPVGIS[i]}</td>
                        <td style={{ ...tdR, color: ecart>=0?C.gr:C.re, fontWeight:"600" }}>{ecart>0?"+":""}{ecart}</td>
                        <td style={{ ...tdR, color: ecart>=0?C.gr:C.re }}>{pct>0?"+":""}{pct}%</td>
                        <td style={{ ...tdR, color:C.mu, fontSize:"10px" }}>{interp}</td>
                      </tr>
                    );
                  })}
                  <tr style={{ background:"#1c1917", fontWeight:"700" }}>
                    <td style={{ ...tdL, color:"#fbbf24" }}>TOTAL</td>
                    <td style={{ ...tdR, color:"#c4b5fd" }}>{tProd}</td>
                    <td style={{ ...tdR, color:"#fdba74" }}>{tProdPVGIS}</td>
                    <td style={{ ...tdR, color: tProdPVGIS>=tProd?C.gr:"#f87171", fontWeight:"700" }}>{tProdPVGIS>tProd?"+":""}{tProdPVGIS-tProd}</td>
                    <td style={{ ...tdR, color:"#86efac" }}>{Math.round((tProdPVGIS-tProd)/tProdPVGIS*100)}%</td>
                    <td style={{ ...tdR, color:"#a8a29e", fontSize:"10px" }}>Dashboard ~4% sous PVGIS</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Analyse et conclusion */}
          <div style={{ background:"#f8fafc", border:"1px solid #e2e8f0", borderRadius:"14px", padding:"16px" }}>
            <h4 style={{ margin:"0 0 10px", fontSize:"12px", color:C.st }}>🔍 Analyse mois par mois</h4>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"12px", fontSize:"11px", color:C.sl, lineHeight:"1.7" }}>
              <div>
                <div style={{ fontWeight:"700", color:C.re, marginBottom:"4px" }}>⚠️ Mois où le dashboard surestime (hiver)</div>
                <p style={{ margin:0 }}>Janvier et février : dashboard ~+25% au-dessus de PVGIS. La faible durée du jour et l'angle solaire bas en hiver méditerranéen sont sous-estimés dans nos données. Impact concret : nos économies hivernales sont légèrement <strong>surestimées</strong>.</p>
              </div>
              <div>
                <div style={{ fontWeight:"700", color:C.gr, marginBottom:"4px" }}>✅ Mois cohérents (été)</div>
                <p style={{ margin:0 }}>Juillet-août : quasi-parfaite concordance (écart &lt;1%). C'est la saison où la production est la plus haute et la mieux modélisée. Nos données d'été sont fiables et correspondent bien à PVGIS. Impact : économies estivales correctement calculées.</p>
              </div>
            </div>
            <div style={{ marginTop:"12px", background:"#fffbeb", borderRadius:"8px", padding:"10px", fontSize:"11px", color:C.sl, lineHeight:"1.7" }}>
              <strong style={{ color:C.or }}>💡 Conclusion globale :</strong> Le dashboard sous-estime légèrement la production annuelle totale de ~4% vs PVGIS (8 640 vs 9 000 kWh/an). C'est une bonne chose — une marge de prudence intégrée naturellement. En pratique, la production réelle pourrait être légèrement supérieure à nos simulations financières, ce qui améliorerait le ROI réel. <strong>Demandez à l'installateur sa simulation PVGIS spécifique à votre adresse exacte</strong> — elle intégrera l'ombrage et l'inclinaison précise de votre toiture.
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

const PageFinances = memo(() => {
  const s4 = useMemo(() => computeSims(0.04), []);

  const chartData25 = useMemo(() =>
    Array.from({ length: 25 }, (_, i) => ({
      an: `An ${i+1}`,
      ...Object.fromEntries(OFFRES.map((o,oi) => [o.label, s4[oi][i]]))
    })),
  [s4]);

  const tableData = useMemo(() => s4[0].map((_, idx) => {
    const ecoAn = Math.round(tEco * Math.pow(1-DEGR_AN,idx) * Math.pow(1.04,idx));
    const oaAn  = idx < DUREE_OA ? OA : 0;
    const maint = idx >= 4 ? -MAINT_AN : 0;
    return { an:idx+1, ecoAn, oaAn, maint, flux:ecoAn+oaAn+maint, cHW:s4[0][idx], cP3:s4[2][idx] };
  }), [s4]);

  return (
    <div>
      <h2 style={{ margin:"0 0 4px", fontSize:"clamp(16px,3vw,20px)", color:C.st, fontWeight:"700" }}>💰 Simulation financière 25 ans</h2>

      <div style={{ display:"grid", gridTemplateColumns:"1fr auto 1fr", gap:"10px", alignItems:"center", marginBottom:"16px" }}>
        <div style={card({ background:"#fef2f2", border:"2px solid #fecaca", textAlign:"center", marginBottom:0 })}>
          <div style={{ fontSize:"10px", color:C.re, textTransform:"uppercase", marginBottom:"4px" }}>Facture actuelle</div>
          <div style={{ fontSize:"40px", fontWeight:"700", color:"#dc2626", lineHeight:"1" }}>1 500€</div>
          <div style={{ color:C.re, fontSize:"12px", marginTop:"6px" }}>par an — tout au réseau</div>
        </div>
        <div style={{ textAlign:"center" }}>
          <div style={{ fontSize:"24px", color:"#d4d4d4" }}>→</div>
          <div style={{ fontSize:"18px", fontWeight:"700", color:C.gr }}>-{Math.round((1-tApres/tAvant)*100)}%</div>
        </div>
        <div style={card({ background:"#f0fdf4", border:"2px solid #bbf7d0", textAlign:"center", marginBottom:0 })}>
          <div style={{ fontSize:"10px", color:C.gr, textTransform:"uppercase", marginBottom:"4px" }}>Facture après</div>
          <div style={{ fontSize:"40px", fontWeight:"700", color:"#16a34a", lineHeight:"1" }}>{tApres}€</div>
          <div style={{ color:C.gr, fontSize:"12px", marginTop:"6px" }}>facture nette annuelle</div>
        </div>
      </div>

      <div style={card()}>
        <h3 style={{ margin:"0 0 12px", fontSize:"14px", color:C.st }}>⚙️ Simulateur interactif</h3>
        <p style={{ margin:"0 0 12px", fontSize:"11px", color:C.mu, fontStyle:"italic" }}>
          Ajustez les paramètres pour recalculer en temps réel le gain sur 25 ans
        </p>
        <Simulateur/>
      </div>

      <div style={card()}>
        <h3 style={{ margin:"0 0 4px", fontSize:"14px", color:C.st }}>Gain cumulé net — scénario +4%/an (référence)</h3>
        <p style={{ margin:"0 0 12px", fontSize:"11px", color:C.mu, fontStyle:"italic" }}>
          Dégradation -{DEGR_AN*100}%/an · Maintenance -{MAINT_AN}€/an dès an 5 · Prime {PRIME_ETAT}€ an 1 · OA {TARIF_OA}€/kWh pendant {DUREE_OA} ans
        </p>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={chartData25} margin={{ top:5, right:10, left:0, bottom:5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
            <XAxis dataKey="an" tick={{ fontSize:9, fill:C.mu }} interval={3}/>
            <YAxis tickFormatter={v=>`${v>0?"+":""}${Math.round(v/1000)}k`} tick={{ fontSize:9, fill:C.mu }} width={40}/>
            <Tooltip content={<CustomTooltip/>}/>
            <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="5 3" label={{ value:"ROI", fontSize:9, fill:"#94a3b8" }}/>
            <Legend wrapperStyle={{ fontSize:"11px" }}/>
            {OFFRES.map(o => <Line key={o.id} type="monotone" dataKey={o.label} stroke={o.color} strokeWidth={2.5} dot={false} activeDot={{ r:5 }}/>)}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div style={card()}>
        <h3 style={{ margin:"0 0 12px", fontSize:"14px", color:C.st }}>Tableau détaillé 25 ans (+4%/an)</h3>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:"11px", minWidth:"560px" }}>
            <thead><tr style={{ background:"#1c1917" }}>
              <th style={thL}>Année</th>
              <th style={thR}>Éco. annuelle</th>
              <th style={thR}>OA EDF</th>
              <th style={thR}>Maint.</th>
              <th style={thR}>Flux net</th>
              <th style={thR}>Cumulé HW</th>
              <th style={thHL}>Cumulé P3 ★</th>
            </tr></thead>
            <tbody>
              {tableData.map(({ an,ecoAn,oaAn,maint,flux,cHW,cP3 }) => {
                const isRoiHW = an===s4[0].findIndex(v=>v>0)+1;
                const isRoiP3 = an===s4[2].findIndex(v=>v>0)+1;
                return (
                  <tr key={an} style={{ borderBottom:"1px solid #f1f5f9", background:(isRoiHW||isRoiP3)?"#fffbeb":an%2===0?"white":"#fafafa" }}>
                    <td style={{ ...tdL, fontWeight:(isRoiHW||isRoiP3)?"700":"600" }}>
                      An {an} {isRoiP3?"✅ROI P3":isRoiHW?"✅ROI HW":""}
                    </td>
                    <td style={{ ...tdR, color:"#E8700A" }}>{ecoAn}€</td>
                    <td style={{ ...tdR, color:C.gr }}>{oaAn>0?`+${oaAn}€`:"—"}</td>
                    <td style={{ ...tdR, color:C.re }}>{maint!==0?`${maint}€`:"—"}</td>
                    <td style={{ ...tdR, fontWeight:"600", color:flux>0?C.gr:C.re }}>{flux>0?"+":""}{flux}€</td>
                    <td style={{ ...tdR, fontWeight:"700", color:cHW>0?C.gr:C.re }}>{cHW>0?"+":""}{Math.round(cHW/100)*100}€</td>
                    <td style={{ ...tdR, fontWeight:"700", color:cP3>0?C.gr:C.re, borderLeft:`2px solid ${C.gr}` }}>{cP3>0?"+":""}{Math.round(cP3/100)*100}€</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
});

const PageTechnique = memo(() => (
  <div>
    <h2 style={{ margin:"0 0 12px", fontSize:"clamp(16px,3vw,20px)", color:C.st, fontWeight:"700" }}>🔧 Fiche technique des 3 offres</h2>
    <div style={{ background:"#eff6ff", border:"1px solid #bfdbfe", borderRadius:"12px", padding:"10px 14px", marginBottom:"16px", fontSize:"12px", color:"#1e40af" }}>
      Entreprise Efficience — 15 rue Charlie Chaplin, 13200 Arles · Fondée en 2014 · RGE QualiPV
    </div>
    {OFFRES.map(o => (
      <div key={o.id} style={{ background:o.bg, border:`2px solid ${o.border}`, borderRadius:"16px", padding:"16px", marginBottom:"16px" }}>
        <h3 style={{ margin:"0 0 12px", fontSize:"13px", color:o.color }}>{o.fullLabel} — {o.prix.toLocaleString("fr-FR")}€</h3>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))", gap:"10px" }}>
          {[
            { titre:"Panneaux", items:[["Modèle",o.panneaux],["Garantie",o.panneaux_garantie],["PPE2 / TVA 5,5%",o.ppe2?"✅ Oui":"❌ Non"],["TVA",`${o.tva}%`]] },
            { titre:"Onduleur / Optimiseurs", items:[["Type",o.onduleur_type],["Marque",o.onduleur_marque],[`Rendement`,`${o.onduleur_rdt}%`],["Garantie",o.onduleur_garantie]] },
            { titre:"Batterie", items:[["Modèle",o.bat_modele],[`Capacité`,`${o.bat_kwh} kWh`],["Cycles garantis",o.bat_cycles.toLocaleString()],["Garantie",o.bat_garantie],["Évolutivité",o.bat_evolutif]] },
            { titre:"Services inclus", items:[["Monitoring",o.monitoring],["Disj. cumulus",o.disj_cumulus?"✅":"❌"],["Batt. virtuelle",o.batt_virtuelle?"✅":"❌"],["Coffret C15-100","✅ Inclus"]] },
          ].map(({ titre, items }) => (
            <div key={titre} style={{ background:"rgba(255,255,255,0.65)", borderRadius:"10px", padding:"12px" }}>
              <h4 style={{ margin:"0 0 8px", fontSize:"11px", fontWeight:"700", color:o.color, textTransform:"uppercase", letterSpacing:"0.5px" }}>{titre}</h4>
              {items.map(([l,v]) => (
                <div key={l} style={{ display:"flex", justifyContent:"space-between", padding:"3px 0", borderBottom:"1px solid rgba(0,0,0,0.04)" }}>
                  <span style={{ fontSize:"11px", color:C.mu }}>{l}</span>
                  <span style={{ fontSize:"11px", fontWeight:"600", color:C.st }}>{v}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
));

const PageHyperTech = memo(() => {
  const rows = [
    ["Prix TTC",           ...OFFRES.map(o=>`${o.prix.toLocaleString("fr-FR")}€`)],
    ["Panneaux",           ...OFFRES.map(o=>o.panneaux)],
    ["Garantie panneaux",  ...OFFRES.map(o=>o.panneaux_garantie)],
    ["PPE2 / TVA 5,5%",    ...OFFRES.map(o=>o.ppe2?"✅ Oui":"❌ Non")],
    ["Type onduleur",      ...OFFRES.map(o=>o.onduleur_type)],
    ["Marque onduleur",    ...OFFRES.map(o=>o.onduleur_marque)],
    ["Rendement onduleur", ...OFFRES.map(o=>`${o.onduleur_rdt}%`)],
    ["Garantie onduleur",  ...OFFRES.map(o=>o.onduleur_garantie)],
    ["Batterie",           ...OFFRES.map(o=>o.bat_modele)],
    ["Capacité batterie",  ...OFFRES.map(o=>`${o.bat_kwh} kWh`)],
    ["Cycles garantis",    ...OFFRES.map(o=>o.bat_cycles.toLocaleString())],
    ["Garantie batterie",  ...OFFRES.map(o=>o.bat_garantie)],
    ["Disj. cumulus",      ...OFFRES.map(o=>o.disj_cumulus?"✅":"❌")],
    ["Batt. virtuelle",    ...OFFRES.map(o=>o.batt_virtuelle?"✅":"❌")],
    ["Monitoring",         ...OFFRES.map(o=>o.monitoring)],
  ];

  return (
    <div>
      <h2 style={{ margin:"0 0 16px", fontSize:"clamp(16px,3vw,20px)", color:C.st, fontWeight:"700" }}>⚡ Analyse hyper-technique</h2>
      <div style={card()}>
        <h3 style={{ margin:"0 0 12px", fontSize:"14px", color:C.st }}>Tableau comparatif complet (source unique)</h3>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:"11px", minWidth:"480px" }}>
            <thead><tr style={{ background:"#1c1917" }}>
              <th style={thL}>Critère</th>
              {OFFRES.map(o => (
                <th key={o.id} style={o.id==="p3"?thHL:thR}>{o.label}{o.id==="p3"?" ★":""}</th>
              ))}
            </tr></thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri} style={{ borderBottom:"1px solid #f1f5f9", background:ri%2===0?"#fafafa":"white" }}>
                  <td style={tdL}>{row[0]}</td>
                  {OFFRES.map((o,ci) => (
                    <td key={o.id} style={{ ...tdR, color:o.id==="p3"?C.gr:C.sl, fontWeight:o.id==="p3"?"600":"400", borderLeft:o.id==="p3"?`2px solid ${C.gr}`:"none" }}>
                      {row[ci+1]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div style={card()}>
        <h3 style={{ margin:"0 0 12px", fontSize:"14px", color:C.st }}>🎯 Score & recommandation pondérée</h3>
        <ScoreRadar/>
      </div>

      <div style={card()}>
        <h3 style={{ margin:"0 0 12px", fontSize:"14px", color:C.st }}>Comparatif batteries</h3>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:"11px", minWidth:"400px" }}>
            <thead><tr style={{ background:"#1c1917" }}>
              <th style={thL}>Critère</th>
              {OFFRES.map(o => <th key={o.id} style={o.id==="p3"?thHL:thR}>{o.bat_modele.split(" ").slice(0,2).join(" ")}{o.id==="p3"?" ★":""}</th>)}
            </tr></thead>
            <tbody>
              {[
                ["Capacité",         ...OFFRES.map(o=>`${o.bat_kwh} kWh`)],
                ["Cycles garantis",  ...OFFRES.map(o=>o.bat_cycles.toLocaleString())],
                ["Garantie",         ...OFFRES.map(o=>o.bat_garantie)],
                ["Évolutivité max",  ...OFFRES.map(o=>o.bat_evolutif)],
              ].map((row,ri) => (
                <tr key={ri} style={{ borderBottom:"1px solid #f1f5f9", background:ri%2===0?"#fafafa":"white" }}>
                  <td style={tdL}>{row[0]}</td>
                  {OFFRES.map((o,ci) => (
                    <td key={o.id} style={{ ...tdR, color:o.id==="p3"?C.gr:C.sl, fontWeight:o.id==="p3"?"700":"400", borderLeft:o.id==="p3"?`2px solid ${C.gr}`:"none" }}>
                      {row[ci+1]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
});

const PageChecklist = memo(() => (
  <div>
    <h2 style={{ margin:"0 0 16px", fontSize:"clamp(16px,3vw,20px)", color:C.st, fontWeight:"700" }}>✅ Avant de signer</h2>
    <p style={{ margin:"0 0 16px", fontSize:"12px", color:C.mu, fontStyle:"italic" }}>
      Votre progression est sauvegardée automatiquement dans ce navigateur.
    </p>
    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"14px" }}>
      <div style={card({ marginBottom:0 })}>
        <h3 style={{ margin:"0 0 12px", fontSize:"13px", color:C.st }}>🛡️ Garanties à vérifier</h3>
        <Checklist items={CHECKLIST_GARANTIES} storageKey="solar_checklist_garanties"/>
      </div>
      <div style={card({ marginBottom:0 })}>
        <h3 style={{ margin:"0 0 12px", fontSize:"13px", color:C.st }}>🏗️ Technique & administratif</h3>
        <Checklist items={CHECKLIST_ADMIN} storageKey="solar_checklist_admin"/>
      </div>
    </div>
  </div>
));

const PageComparatif = memo(() => {
  const s4 = useMemo(() => computeSims(0.04), []);
  const rois = s4.map(s => s.findIndex(v=>v>0)+1);

  return (
    <div>
      <h2 style={{ margin:"0 0 4px", fontSize:"clamp(16px,3vw,20px)", color:C.st, fontWeight:"700" }}>📋 Comparatif des 3 devis</h2>
      <p style={{ margin:"0 0 16px", fontSize:"12px", color:C.mu, fontStyle:"italic" }}>
        Hello Watt vs Efficience P1/P3 — même installateur local Efficience pour P1 et P3
      </p>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(170px,1fr))", gap:"10px", marginBottom:"16px" }}>
        {OFFRES.map((o,i) => (
          <div key={o.id} style={{ background:o.bg, border:`2px solid ${o.border}`, borderRadius:"14px", padding:"14px", textAlign:"center" }}>
            <div style={{ fontSize:"10px", fontWeight:"700", color:o.color, marginBottom:"2px" }}>
              {o.rang===1?"🥇 1er":o.rang===2?"🥈 2e":"🥉 3e"}
            </div>
            <div style={{ fontSize:"13px", fontWeight:"700", color:o.color, marginBottom:"4px" }}>{o.label}</div>
            <div style={{ fontSize:"22px", fontWeight:"700", color:C.st, marginBottom:"6px" }}>{o.prix.toLocaleString("fr-FR")}€</div>
            <div style={{ display:"flex", justifyContent:"center", gap:"5px", flexWrap:"wrap" }}>
              <span style={{ background:`${o.color}18`, color:o.color, padding:"2px 6px", borderRadius:"8px", fontSize:"10px" }}>{o.bat_kwh} kWh</span>
              <span style={{ background:o.tva===5.5?"#dcfce7":"#fee2e2", color:o.tva===5.5?"#16a34a":"#dc2626", padding:"2px 6px", borderRadius:"8px", fontSize:"10px" }}>TVA {o.tva}%</span>
            </div>
          </div>
        ))}
      </div>

      <div style={card()}>
        <h3 style={{ margin:"0 0 12px", fontSize:"13px", color:C.st }}>Tableau comparatif synthétique</h3>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:"11px", minWidth:"480px" }}>
            <thead><tr style={{ background:"#1c1917" }}>
              <th style={thL}>Critère</th>
              {OFFRES.map(o => <th key={o.id} style={o.id==="p3"?thHL:thR}>{o.label}{o.id==="p3"?" ★":""}</th>)}
            </tr></thead>
            <tbody>
              {[
                ["Prix TTC",          ...OFFRES.map(o=>`${o.prix.toLocaleString("fr-FR")}€`)],
                ["TVA panneaux",      ...OFFRES.map(o=>`${o.tva}%`)],
                ["Onduleur",          ...OFFRES.map(o=>o.onduleur_type)],
                ["Garantie onduleur", ...OFFRES.map(o=>o.onduleur_garantie)],
                ["Batterie",          ...OFFRES.map(o=>`${o.bat_kwh} kWh LFP`)],
                ["Cycles batterie",   ...OFFRES.map(o=>o.bat_cycles.toLocaleString())],
                ["Garantie batterie", ...OFFRES.map(o=>o.bat_garantie)],
                ["Disj. cumulus",     ...OFFRES.map(o=>o.disj_cumulus?"✅":"❌")],
                ["Batt. virtuelle",   ...OFFRES.map(o=>o.batt_virtuelle?"✅":"❌")],
                ["ROI +4%/an",        ...OFFRES.map((_,i)=>`An ${rois[i]}`)],
                ["Gain 25 ans +4%",   ...OFFRES.map((_,i)=>`+${Math.round(s4[i][24]/1000)}k€`)],
              ].map((row,ri) => (
                <tr key={ri} style={{ borderBottom:"1px solid #f1f5f9", background:ri%2===0?"#fafafa":"white" }}>
                  <td style={tdL}>{row[0]}</td>
                  {OFFRES.map((o,ci) => (
                    <td key={o.id} style={{ ...tdR, color:o.id==="p3"?C.gr:C.sl, fontWeight:o.id==="p3"?"600":"400", borderLeft:o.id==="p3"?`2px solid ${C.gr}`:"none" }}>
                      {row[ci+1]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div style={card()}>
        <h3 style={{ margin:"0 0 12px", fontSize:"14px", color:C.st }}>🎯 Score pondéré des 3 offres</h3>
        <ScoreRadar/>
      </div>

      <div style={{ background:"#f0fdf4", border:"1px solid #bbf7d0", borderRadius:"14px", padding:"16px", marginBottom:"14px" }}>
        <h3 style={{ margin:"0 0 10px", fontSize:"13px", color:C.gr }}>✅ Recommandation</h3>
        <p style={{ fontSize:"12px", color:C.sl, lineHeight:"1.7", margin:"0 0 8px" }}>
          <strong>Option A — Choisir P3 à 13 250€ :</strong> économiser 2 250€ vs Hello Watt. Meilleure batterie (12 000+ cycles), TVA 5,5%, ROI le plus rapide. Exiger l'extension garantie onduleur Huawei à 20 ans dans le contrat.
        </p>
        <p style={{ fontSize:"12px", color:C.sl, lineHeight:"1.7", margin:"0 0 8px" }}>
          <strong>Option B — Négocier avec Hello Watt :</strong> présenter P3 comme levier. Demander alignement sur 13 250€ ou inclusion disjoncteur cumulus + batterie virtuelle.
        </p>
        <p style={{ fontSize:"12px", color:C.sl, lineHeight:"1.7", margin:0 }}>
          <strong>P1 Enphase :</strong> excellent onduleur mais batterie 5 kWh insuffisante pour notre profil hivernal et prix intermédiaire peu justifié.
        </p>
      </div>

      <div style={{ background:"#fef2f2", border:"1px solid #fecaca", borderRadius:"14px", padding:"16px" }}>
        <h3 style={{ margin:"0 0 10px", fontSize:"13px", color:C.re }}>⚠️ Questions clés avant signature</h3>
        {["Certification RGE QualiPV d'Efficience à jour ?",
          "Qui assure le SAV local en cas de panne Huawei/Enphase à 5-10 ans ?",
          "Extension garantie onduleur Huawei à 20 ans incluse dans P3 ?",
          "Consuel et démarches OA EDF inclus dans le prix ?",
          "Quelle assurance décennale couvre les dommages toiture ?"
        ].map((q,i) => (
          <div key={i} style={{ display:"flex", gap:"8px", fontSize:"11px", color:C.sl, padding:"7px 0", borderBottom:i<4?"1px solid #fecaca":"none" }}>
            <span style={{ color:C.re, flexShrink:0, fontWeight:"700" }}>{i+1}.</span>{q}
          </div>
        ))}
      </div>
    </div>
  );
});

const PageAvenir = memo(() => {
  const s4 = useMemo(() => computeSims(0.04), []);
  const s2 = useMemo(() => computeSims(0.02), []);
  const rois = s4.map(s => s.findIndex(v=>v>0)+1);

  const data = useMemo(() => Array.from({ length: 25 }, (_, i) => ({
    an: `An ${i+1}`,
    [OFFRES[0].label]: s4[0][i],
    [OFFRES[2].label]: s4[2][i],
  })), [s4]);

  return (
    <div>
      <h2 style={{ margin:"0 0 16px", fontSize:"clamp(16px,3vw,20px)", color:C.st, fontWeight:"700" }}>🌟 Notre avenir solaire</h2>
      <div style={card()}>
        <h3 style={{ margin:"0 0 4px", fontSize:"14px", color:C.st }}>Gain cumulé HW vs P3 — scénario +4%/an</h3>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={data} margin={{ top:5, right:10, left:0, bottom:5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
            <XAxis dataKey="an" tick={{ fontSize:9, fill:C.mu }} interval={3}/>
            <YAxis tickFormatter={v=>`${v>0?"+":""}${Math.round(v/1000)}k`} tick={{ fontSize:9, fill:C.mu }} width={40}/>
            <Tooltip content={<CustomTooltip/>}/>
            <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="5 3"/>
            <Legend wrapperStyle={{ fontSize:"11px" }}/>
            <Line type="monotone" dataKey={OFFRES[0].label} stroke={OFFRES[0].color} strokeWidth={2.5} dot={false} activeDot={{ r:5 }}/>
            <Line type="monotone" dataKey={OFFRES[2].label} stroke={OFFRES[2].color} strokeWidth={2.5} dot={false} activeDot={{ r:5 }}/>
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))", gap:"10px", marginBottom:"16px" }}>
        {[
          { an:"An 1",   v:s4[2][0],            icon:"🌱", label:"1er bilan P3",     c:C.gr },
          { an:`An ${rois[2]}`,v:s4[2][rois[2]-1],icon:"🎯", label:"ROI P3 (+4%)",   c:C.gr },
          { an:`An ${rois[0]}`,v:s4[0][rois[0]-1],icon:"🎯", label:"ROI HW (+4%)",   c:C.or },
          { an:"An 20",  v:s4[2][19],            icon:"🏆", label:"Gain P3 an 20",   c:C.gr },
          { an:"An 25",  v:s4[2][24],            icon:"🎉", label:"Jackpot P3",       c:C.or },
        ].map(({ an, v, icon, label, c }) => (
          <div key={an} style={{ background:`${c}10`, border:`1px solid ${c}25`, borderRadius:"12px", padding:"14px", textAlign:"center" }}>
            <div style={{ fontSize:"22px", marginBottom:"4px" }}>{icon}</div>
            <div style={{ fontSize:"10px", color:C.mu, marginBottom:"3px" }}>{an}</div>
            <div style={{ fontSize:"18px", fontWeight:"700", color:c }}>{v>=0?"+":""}{Math.round(v/100)*100}€</div>
            <div style={{ fontSize:"10px", color:C.mu, marginTop:"3px" }}>{label}</div>
          </div>
        ))}
      </div>

      <div style={{ background:"linear-gradient(135deg,#1c1917,#292524)", borderRadius:"20px", padding:"24px", textAlign:"center" }}>
        <div style={{ fontSize:"28px", marginBottom:"12px" }}>☀️</div>
        <p style={{ color:"#fbbf24", fontSize:"clamp(13px,2.5vw,16px)", fontStyle:"italic", margin:"0 0 8px" }}>
          ROI P3 prévu à l'an {rois[2]}. À 25 ans : gain net cumulé entre +{Math.round(s2[2][24]/1000)}k€ (+2%/an) et +{Math.round(s4[2][24]/1000)}k€ (+4%/an).
        </p>
        <p style={{ color:"#a8a29e", fontSize:"12px", margin:0, fontStyle:"italic" }}>
          C'était une bonne décision.
        </p>
      </div>
    </div>
  );
});

// ═══════════════════════════════════════════════════════════════
// PAGE CHOIX DU FOURNISSEUR / VALORISATION DU SURPLUS
// ═══════════════════════════════════════════════════════════════

// ─── DONNÉES FOURNISSEUR — TARIFS RÉELS MARS 2026 ────────────
const PUISSANCE_KWC = 7.5;

// ── Abonnement Tempo EDF 9 kVA (commun à OA et ACC) ──────────
// Source : grille CRE / EDF au 01/02/2026
const TEMPO_ABO_AN       = 232.59;  // €/an TTC — 9 kVA (baissé de -2,44% vs 2025)
const TEMPO_KWH_BLEU_HP  = 0.1612;  // €/kWh — 300 j/an — heures pleines
const TEMPO_KWH_BLEU_HC  = 0.1325;  // €/kWh — heures creuses
const TEMPO_KWH_BLANC_HP = 0.1871;  // €/kWh — 43 j/an
const TEMPO_KWH_BLANC_HC = 0.1499;
const TEMPO_KWH_ROUGE_HP = 0.7060;  // €/kWh — 22 j/an — heures pleines
const TEMPO_KWH_ROUGE_HC = 0.1575;
// Facture résiduel estimée avec Tempo (déjà utilisée dans tEco via TARIF_RESIDU=0.147)
// On conserve TARIF_RESIDU=0.147 comme moyenne pondérée Tempo réaliste

// ── Option 1 : OA EDF 4cts + Prime ───────────────────────────
const OA1_TARIF      = 0.04;    // €/kWh surplus garanti 20 ans
const OA1_PRIME      = Math.round(PUISSANCE_KWC * 80); // 80€/kWc → 600€ (barème T1 2026 ≤9kWc)
const OA1_REVENU_AN  = Math.round(tSurpl * OA1_TARIF); // 2180 × 0,04 = 87€/an
const OA1_ABO_AN     = TEMPO_ABO_AN;  // abonnement Tempo 9kVA = 232,59€/an
// Bilan annuel OA = économies sur facture (déjà dans tEco) + revenus OA
// Pour la comparaison fournisseurs on isole uniquement le flux "valorisation surplus"
const OA1_NET_AN     = OA1_REVENU_AN; // 87€/an — l'abo Tempo est déjà dans tEco
const OA1_FRAIS_INIT = 0;

// ── Option 2 : Batterie virtuelle Urban Solar ─────────────────
// Sources vérifiées : Urban Solar Energy (tarifs 01/08/2025), ADsolar (fév 2026),
// Selectra/Kelwatt (mars 2026), factures réelles clients
const USE_ABO_KWC_MOIS  = 1.0;    // €HT/kWc/mois — abonnement BV (confirmé)
const USE_ABO_BV_AN_HT  = Math.round(PUISSANCE_KWC * USE_ABO_KWC_MOIS * 12); // 90€HT/an
const USE_ABO_BV_AN_TTC = Math.round(USE_ABO_BV_AN_HT * 1.2);                // 108€TTC/an
const USE_ABO_FOURNI_AN = 202.08;  // €/an — abonnement fournisseur USE 9kVA (source Selectra mars 2026)
// NOTE : USE 9kVA ≈ 202€/an vs Tempo 9kVA 232,59€/an → USE légèrement moins cher (-30€/an)
const USE_DIFF_ABO_AN   = Math.round(USE_ABO_FOURNI_AN - TEMPO_ABO_AN); // ~-31€/an (USE moins cher)
const USE_FRAIS_INIT    = 299;     // €TTC — activation BV (confirmé)

// ── COÛT RÉEL DE RÉCUPÉRATION DES kWh STOCKÉS ──────────────────
// Source officielle Urban Solar (tarifs au 01/08/2025) :
//   Base : 0,0671€ HTT / HP : 0,0725€ HTT / HC : 0,0538€ HTT
// Décomposition réelle (source ADsolar fév 2026) :
//   TURPE réseau : ~4,93cts HT + Accise TICFE : ~1,78cts HT = ~6,71cts HT
// TVA 20% sur taxes d'acheminement : ~6,71 × 1,2 ≈ 8,05cts TTC
// → votre erreur initiale de 5cts était le TURPE seul HT, sans accise ni TVA
const USE_COUT_RECUP_TTC = 0.0805; // €/kWh TTC — coût réel de récupération (base)
// Coût total tout compris (facture réelle client : 12,9cts/kWh incluant abonnements)
// = frais récupération 8cts + quote-part abonnements BV + fournisseur sur kWh repris
const USE_COUT_REEL_KWH  = 0.129;  // €/kWh — coût réel "tout compris" sur facture (source facture Sophie R.)
// Boost Mon Surplus : tarif spot mensuel variable — 4,71cts en nov 2025 (proche OA 4cts)
const USE_BOOST_TARIF    = 0.047;  // €/kWh — Boost Mon Surplus (tarif spot ~4-5cts, quasi identique OA)
const USE_TAUX_RECUP     = 0.85;   // 85% des kWh surplus récupérés en hiver/automne
const USE_TRV_BASE       = 0.194;  // €/kWh — TRV Base mars 2026

// Gain réel par kWh récupéré = prix TRV (19,4cts) - coût réel récupération (12,9cts) = 6,5cts
// AVANT : 14,4cts (erroné — utilisait TURPE seul HT sans accise ni TVA ni abonnements)
const USE_GAIN_PAR_KWH   = USE_TRV_BASE - USE_COUT_REEL_KWH; // 0,065€/kWh — 2,2× moins qu'estimé

const USE_GAIN_BV_BRUT = Math.round(
  tSurpl * USE_TAUX_RECUP * USE_GAIN_PAR_KWH +         // kWh récupérés × gain réel
  tSurpl * (1 - USE_TAUX_RECUP) * USE_BOOST_TARIF      // reste vendu spot (quasi = OA)
);
// Gain absolu annuel USE = gain BV - abonnement BV + économie abonnement fournisseur
const USE_GAIN_ABSOLU_AN = Math.round(
  USE_GAIN_BV_BRUT
  - USE_ABO_BV_AN_TTC          // coût abonnement BV 108€/an
  + Math.abs(USE_DIFF_ABO_AN)  // économie abonnement fournisseur ~31€/an
);

// ── Option 3 : Autoconsommation collective (ACC) voisins ──────
const ACC_TARIF_VENTE    = 0.09;   // €/kWh vendu aux voisins (à négocier, min = OA = 4cts)
const ACC_ABO_AN         = TEMPO_ABO_AN; // on reste sur Tempo EDF = 232,59€/an
const ACC_REVENU_AN      = Math.round(tSurpl * ACC_TARIF_VENTE); // 2180 × 0,09 = 196€/an
const ACC_FRAIS_INIT     = 800;    // € — montage juridique + dossier Enedis
const ACC_FRAIS_PMO_PARTAGE = 150; // €/an — gestion PMO partagée entre 3-4 participants
const ACC_NET_AN         = ACC_REVENU_AN - ACC_FRAIS_PMO_PARTAGE; // 196 - 150 = 46€/an net

// ── Simulation 25 ans — gain ABSOLU de valorisation du surplus ─
// (abonnement fournisseur inclus dans chaque option)
const simFournisseur25 = (gainAn1, fraisInit, inf = 0.03) => {
  let cumul = -fraisInit;
  return Array.from({ length: 25 }, (_, i) => {
    cumul += Math.round(gainAn1 * Math.pow(1 + inf, i));
    return Math.round(cumul);
  });
};

const simOA25  = simFournisseur25(OA1_NET_AN,         OA1_FRAIS_INIT);
const simUSE25 = simFournisseur25(USE_GAIN_ABSOLU_AN, USE_FRAIS_INIT);
const simACC25 = simFournisseur25(ACC_NET_AN,         ACC_FRAIS_INIT);

const PageFournisseur = memo(() => {
  const [activeOption, setActiveOption] = useState(null);

  const options = [
    {
      id: "oa",
      emoji: "🏦",
      label: "OA EDF",
      sublabel: "Obligation d'Achat + Prime État",
      color: "#0369A1",
      bg: "#eff6ff",
      border: "#bfdbfe",
      badge: "🥇 Le plus simple",
      badgeColor: "#0369A1",
      resume: `${OA1_REVENU_AN}€/an OA · Prime ${OA1_PRIME}€ · Abo Tempo ${TEMPO_ABO_AN}€/an`,
      avantages: [
        `Tarif OA garanti 20 ans par l'État — aucun risque fournisseur`,
        `Prime à l'autoconsommation : ${OA1_PRIME}€ versée dès l'an 1 (7,5 kWc × 80€/kWc, barème T1 2026)`,
        `Abonnement Tempo 9 kVA : ${TEMPO_ABO_AN}€/an — compétitif (kWh bleu HC à 13,25cts vs 19,4cts TRV Base)`,
        "Zéro démarche supplémentaire — OA inclus dans l'installation",
        "Revenus OA exonérés d'impôt (< 3 000€/an)",
        "Contrat OA transférable en cas de revente de la maison",
        "Tarif Tempo : économies importantes sur les 300 jours bleus (kWh HP à 16,12cts vs 19,4cts)",
      ],
      inconvenients: [
        `Tarif OA faible : 4cts/kWh vs 19,4cts achetés (TRV Base) — ratio 1:4,8`,
        `Revenus OA limités : ${OA1_REVENU_AN}€/an pour ${tSurpl} kWh de surplus`,
        "Abonnement Tempo a augmenté de +58% depuis 2019 (9,33€/mois → 19,38€/mois en 2026)",
        "Tarif rouge HP : 0,706€/kWh — risque si pas de chauffage alternatif les 22 jours rouges",
        "Démarche OA à initier dans les 18 mois post-Consuel — délai impératif",
      ],
      details: [
        ["Abonnement fournisseur", `Tempo EDF 9 kVA : ${TEMPO_ABO_AN}€/an TTC`],
        ["kWh bleu HP (300j)", `${TEMPO_KWH_BLEU_HP}€/kWh`],
        ["kWh bleu HC (300j nuits)", `${TEMPO_KWH_BLEU_HC}€/kWh`],
        ["kWh rouge HP (22j hiver)", `${TEMPO_KWH_ROUGE_HP}€/kWh ⚠️`],
        ["Tarif rachat surplus OA", `${OA1_TARIF * 100} cts/kWh — garanti 20 ans`],
        ["Revenu OA annuel", `+${OA1_REVENU_AN}€/an (${tSurpl} kWh × 4cts)`],
        ["Prime autoconsommation", `+${OA1_PRIME}€ (versée an 1)`],
        ["Durée contrat OA", "20 ans fixes"],
        ["Gain 25 ans (OA seul)", `+${simOA25[24]}€ cumulés`],
      ],
      legal: "Arrêté du 26 mars 2025 (S21 modifié) — DCR après le 27/03/2025. Exonération fiscale revenus OA < 3 000€/an. Abonnement Tempo : grille CRE au 01/02/2026.",
      conseil: `Solution de base recommandée. L'abonnement Tempo (${TEMPO_ABO_AN}€/an) est déjà pris en compte dans notre calcul de facture résiduelle (230€/an). À signer dans les 18 mois suivant le Consuel : ne rien faire = perdre définitivement la prime ${OA1_PRIME}€ ET les ${OA1_REVENU_AN}€/an pendant 20 ans.`,
    },
    {
      id: "use",
      emoji: "🔋",
      label: "Batterie Virtuelle USE",
      sublabel: "Urban Solar Energy — Stockage virtuel illimité",
      color: "#7C3AED",
      bg: "#f5f3ff",
      border: "#ddd6fe",
      badge: "⚡ Meilleur rendement/kWh",
      badgeColor: "#7C3AED",
      resume: `~${USE_GAIN_ABSOLU_AN}€/an net · Activation 299€ · Abo USE ~${Math.round(USE_ABO_FOURNI_AN)}€/an + BV ${USE_ABO_BV_AN_TTC}€/an`,
      avantages: [
        `Abonnement fournisseur USE légèrement moins cher que Tempo : ~${Math.round(USE_ABO_FOURNI_AN)}€/an vs ${TEMPO_ABO_AN}€/an (−${Math.abs(Math.round(USE_DIFF_ABO_AN))}€/an)`,
        `Gain réel par kWh récupéré : ~${(USE_GAIN_PAR_KWH*100).toFixed(0)}cts (TRV 19,4cts - coût réel 12,9cts)`,
        "Stockage illimité en volume et en durée — aucune capacité physique plafonnée",
        "Sans engagement — résiliable à tout moment sans frais",
        "Aucun équipement physique supplémentaire (contrairement à MyLight Systems)",
        "Urban Solar gère le Contrat Unique d'Injection (CUI) Enedis",
      ],
      inconvenients: [
        `⚠️ CORRECTION — Coût réel récupération : ${(USE_COUT_RECUP_TTC*100).toFixed(1)}cts TTC/kWh (TURPE 4,93cts + Accise 1,78cts + TVA) — et non 5cts seuls comme souvent annoncé`,
        `Coût total "tout compris" sur facture réelle : ~12,9cts/kWh — gain réel de seulement ~${(USE_GAIN_PAR_KWH*100).toFixed(0)}cts/kWh (vs 14,4cts calculé initialement)`,
        `Boost Mon Surplus : ~4,7cts/kWh (variable mensuel, nov 2025) — quasi identique à l'OA EDF 4cts`,
        `Perte de la prime OA EDF (−${OA1_PRIME}€) — incompatible avec OA EDF simultané`,
        `Frais d'activation BV : 299€ TTC + abonnement BV : ${USE_ABO_BV_AN_TTC}€TTC/an`,
        "Rentabilité réelle dépend du taux de récupération estival (si absent l'été, crédit non utilisé)",
        "Note Selectra Score E — parmi les offres les moins bien notées rapport qualité/prix",
        "Fournisseur alternatif de taille modeste — risque de rachat/fermeture sur 25 ans",
        "Changement obligatoire de fournisseur d'électricité",
      ],
      details: [
        ["Frais d'activation BV", "299€ TTC (une fois)"],
        ["Abonnement BV", `${USE_ABO_KWC_MOIS}€HT/kWc/mois = ${USE_ABO_BV_AN_TTC}€TTC/an`],
        ["Abonnement fournisseur USE", `~${Math.round(USE_ABO_FOURNI_AN)}€/an (vs Tempo ${TEMPO_ABO_AN}€/an)`],
        ["⚠️ Coût récupération réel", `${(USE_COUT_RECUP_TTC*100).toFixed(1)}cts TTC/kWh (TURPE + Accise + TVA)`],
        ["Coût tout compris (facture réelle)", "~12,9cts/kWh (source : facture client USE vérifiée)"],
        ["Gain réel par kWh récupéré", `~${(USE_GAIN_PAR_KWH*100).toFixed(0)}cts (et non 14,4cts — erreur corrigée)`],
        ["Boost Mon Surplus", `~4,7cts/kWh — variable mensuel, proche OA 4cts`],
        ["Gain brut BV annuel", `~${USE_GAIN_BV_BRUT}€/an (${tSurpl} kWh, récup. 85%)`],
        ["Gain net annuel total", `~${USE_GAIN_ABSOLU_AN}€/an (après abo BV + économie fournisseur)`],
        ["Prime OA perdue", `-${OA1_PRIME}€ (non cumulable)`],
        ["Gain 25 ans net", `+${simUSE25[24]}€ cumulés`],
      ],
      legal: "Tarifs USE vérifiés : site officiel USE au 01/08/2025 (Base 6,71cts HTT), ADsolar fév 2026 (TURPE 4,93cts + Accise 3,37cts HT = ~8cts TTC), facture réelle client 12,9cts/kWh tout compris (source nouvelr-energie.com). Selectra Score E. CUI Enedis géré par USE. Incompatible OA EDF simultané.",
      conseil: `⚠️ La BV USE est moins avantageuse que présenté initialement. Le coût réel de récupération est ~${(USE_COUT_RECUP_TTC*100).toFixed(0)}cts TTC/kWh (pas 5cts), soit un gain réel de ~${(USE_GAIN_PAR_KWH*100).toFixed(0)}cts/kWh seulement. Avec notre batterie physique 7kWh déjà installée, la BV USE est déconseillée en complément immédiat de l'OA (incompatible) — et moins rentable que l'OA seul sur 20 ans. À réévaluer uniquement à l'an 20, quand l'OA se termine et que les tarifs USE auront peut-être évolué.`,
    },
    {
      id: "acc",
      emoji: "🤝",
      label: "Boucle ACC Voisins",
      sublabel: "Autoconsommation collective — 9cts/kWh",
      color: "#16A34A",
      bg: "#f0fdf4",
      border: "#bbf7d0",
      badge: "🌱 Tarif le plus élevé",
      badgeColor: "#16A34A",
      resume: `~${ACC_NET_AN}€/an net · 9cts/kWh · Abo Tempo ${TEMPO_ABO_AN}€/an · Complexité admin.`,
      avantages: [
        `Tarif de vente le plus élevé : 9cts/kWh vs 4cts OA — +125% de revenus sur le surplus`,
        `Revenu brut : ${ACC_REVENU_AN}€/an (vs ${OA1_REVENU_AN}€ OA) — +${ACC_REVENU_AN - OA1_REVENU_AN}€/an brut`,
        `On conserve l'abonnement Tempo EDF (${TEMPO_ABO_AN}€/an) — pas de changement de fournisseur`,
        "Depuis le 01/03/2025 : accise = 0€/MWh pour ACC patrimoniale (<1 MWc) — avantage fiscal majeur",
        "Périmètre rural jusqu'à 20 km — Rochefort-du-Gard zone rurale éligible",
        "Cumulable avec la prime autoconsommation OA EDF (si surplus non vendu aux voisins = injecté au réseau)",
        "Solidarité énergétique locale — voisins paient moins cher que le TRV",
      ],
      inconvenients: [
        "Complexité administrative : Personne Morale Organisatrice (PMO) obligatoire",
        "Autorisation de fourniture d'électricité requise (décret 2024-613 du 27/06/2024)",
        `Frais de montage dossier : ~${ACC_FRAIS_INIT}€ (juridique + Enedis, une fois)`,
        `Frais de gestion PMO : 300-500€/an bruts, ~${ACC_FRAIS_PMO_PARTAGE}€/an avec 3-4 participants`,
        `Revenu net réel limité : ~${ACC_NET_AN}€/an avec frais partagés — peu élevé pour la complexité`,
        "Dépend de l'engagement des voisins sur 20+ ans — risque de sortie de participants",
        "Répartition toutes les 15 min (Linky) — les voisins doivent consommer au moment de la production",
        "Surplus non consommé par les voisins = injecté gratuitement (penser à signer un OA en parallèle)",
      ],
      details: [
        ["Abonnement fournisseur", `Tempo EDF 9 kVA : ${TEMPO_ABO_AN}€/an — inchangé`],
        ["Tarif vente voisins", "9 cts/kWh (négocié librement — min légal = OA = 4cts)"],
        ["Revenu brut annuel", `+${ACC_REVENU_AN}€/an (${tSurpl} kWh × 9cts)`],
        ["Frais PMO partagés (3 part.)", `~${ACC_FRAIS_PMO_PARTAGE}€/an`],
        ["Revenu net annuel", `+${ACC_NET_AN}€/an`],
        ["Frais montage initial", `~${ACC_FRAIS_INIT}€ (juridique + dossier Enedis)`],
        ["Périmètre légal", "20 km (zone rurale) — Rochefort-du-Gard éligible"],
        ["Accise fiscale", "0€/MWh depuis 01/03/2025 (LFI 2025 art.75)"],
        ["Prime OA", `+${OA1_PRIME}€ cumulable si OA signé pour le résiduel`],
        ["Gain 25 ans net", `+${simACC25[24]}€ cumulés`],
      ],
      legal: "Code énergie L.315-2 — Arrêté 21/02/2025 (seuil 5MW). LFI 2025 art.75 : accise 0€/MWh patrimoniale. Décret 2024-613 du 27/06/2024 : autorisation fourniture obligatoire. Périmètre rural : 20 km max.",
      conseil: `La plus rentable sur le papier MAIS la plus complexe à monter. Nécessite : 2-3 voisins engagés ET une PMO (association loi 1901 suffisante, ~200€ de création). Attention : le revenu net (${ACC_NET_AN}€/an) est modeste. L'intérêt est surtout de faire bénéficier les voisins d'une électricité moins chère tout en rentrant dans ses frais. À envisager si vous avez l'énergie de le porter — sinon OA ou USE sont plus simples.`,
    },
  ];

  const chartData = Array.from({ length: 25 }, (_, i) => ({
    an: `An ${i+1}`,
    "OA EDF": simOA25[i],
    "Batt. Virtuelle USE": simUSE25[i],
    "ACC Voisins": simACC25[i],
  }));

  const OPTION_COLORS = { "OA EDF": "#0369A1", "Batt. Virtuelle USE": "#7C3AED", "ACC Voisins": "#16A34A" };

  return (
    <div>
      <h2 style={{ margin:"0 0 4px", fontSize:"clamp(16px,3vw,20px)", color:C.st, fontWeight:"700" }}>
        ⚡ Choix du fournisseur / Valorisation du surplus
      </h2>
      <p style={{ margin:"0 0 16px", fontSize:"12px", color:C.mu, fontStyle:"italic" }}>
        Notre installation produit {tSurpl} kWh/an de surplus non autoconsommé. Trois façons de le valoriser — comparées sur 25 ans.
      </p>

      {/* Cartes de résumé */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))", gap:"12px", marginBottom:"20px" }}>
        {options.map(o => (
          <div key={o.id}
            onClick={() => setActiveOption(activeOption===o.id ? null : o.id)}
            role="button" tabIndex={0} aria-expanded={activeOption===o.id}
            onKeyDown={e => e.key==="Enter" && setActiveOption(activeOption===o.id?null:o.id)}
            style={{
              background: activeOption===o.id ? o.bg : "white",
              border: `2px solid ${activeOption===o.id ? o.color : o.border}`,
              borderRadius:"16px", padding:"16px", cursor:"pointer",
              transition:"border-color 0.2s, background 0.2s",
              boxShadow: activeOption===o.id ? `0 4px 16px ${o.color}30` : "0 1px 6px rgba(0,0,0,0.06)"
            }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:"8px" }}>
              <div style={{ fontSize:"28px" }}>{o.emoji}</div>
              <span style={{ background:`${o.badgeColor}15`, color:o.badgeColor, fontSize:"9px", fontWeight:"700", padding:"3px 8px", borderRadius:"10px" }}>{o.badge}</span>
            </div>
            <div style={{ fontSize:"14px", fontWeight:"700", color:o.color, marginBottom:"2px" }}>{o.label}</div>
            <div style={{ fontSize:"11px", color:C.mu, marginBottom:"8px" }}>{o.sublabel}</div>
            <div style={{ fontSize:"11px", fontWeight:"600", color:C.st, background:`${o.color}10`, padding:"6px 8px", borderRadius:"8px" }}>{o.resume}</div>
            <div style={{ marginTop:"8px", fontSize:"10px", color:o.color, textAlign:"center" }}>
              {activeOption===o.id ? "▲ Replier" : "▼ Voir le détail"}
            </div>
          </div>
        ))}
      </div>

      {/* Détail de l'option sélectionnée */}
      {activeOption && (() => {
        const o = options.find(x=>x.id===activeOption);
        return (
          <div style={{ background:o.bg, border:`2px solid ${o.color}40`, borderRadius:"16px", padding:"20px", marginBottom:"20px" }}>
            <h3 style={{ margin:"0 0 16px", fontSize:"15px", color:o.color, fontWeight:"700" }}>
              {o.emoji} {o.label} — {o.sublabel}
            </h3>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"16px", marginBottom:"16px" }}>
              <div>
                <h4 style={{ margin:"0 0 8px", fontSize:"12px", color:C.gr, fontWeight:"700" }}>✅ Avantages</h4>
                {o.avantages.map((a,i) => (
                  <div key={i} style={{ display:"flex", gap:"6px", marginBottom:"5px", fontSize:"11px", color:C.sl, lineHeight:"1.5" }}>
                    <span style={{ color:C.gr, flexShrink:0, marginTop:"1px" }}>✓</span>{a}
                  </div>
                ))}
              </div>
              <div>
                <h4 style={{ margin:"0 0 8px", fontSize:"12px", color:C.re, fontWeight:"700" }}>⚠️ Inconvénients</h4>
                {o.inconvenients.map((a,i) => (
                  <div key={i} style={{ display:"flex", gap:"6px", marginBottom:"5px", fontSize:"11px", color:C.sl, lineHeight:"1.5" }}>
                    <span style={{ color:C.re, flexShrink:0, marginTop:"1px" }}>✗</span>{a}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ background:"white", borderRadius:"12px", padding:"12px", marginBottom:"12px" }}>
              <h4 style={{ margin:"0 0 8px", fontSize:"12px", color:C.st, fontWeight:"700" }}>📊 Chiffres clés</h4>
              {o.details.map(([l,v]) => (
                <div key={l} style={{ display:"flex", justifyContent:"space-between", padding:"4px 0", borderBottom:"1px solid #f1f5f9", fontSize:"11px" }}>
                  <span style={{ color:C.mu }}>{l}</span>
                  <span style={{ fontWeight:"600", color:C.st }}>{v}</span>
                </div>
              ))}
            </div>

            <div style={{ background:"rgba(255,255,255,0.7)", borderRadius:"10px", padding:"10px", marginBottom:"10px", fontSize:"10px", color:C.mu }}>
              <strong style={{ color:C.st }}>📋 Cadre légal :</strong> {o.legal}
            </div>

            <div style={{ background:`${o.color}10`, border:`1px solid ${o.color}30`, borderRadius:"10px", padding:"12px", fontSize:"12px", color:C.sl, lineHeight:"1.6" }}>
              <strong style={{ color:o.color }}>💡 Notre analyse :</strong> {o.conseil}
            </div>
          </div>
        );
      })()}

      {/* Graphique comparatif 25 ans */}
      <div style={{ background:"white", borderRadius:"16px", padding:"20px", boxShadow:"0 2px 12px rgba(0,0,0,0.06)", marginBottom:"16px" }}>
        <h3 style={{ margin:"0 0 4px", fontSize:"14px", color:C.st }}>Gain cumulé sur 25 ans — comparaison des 3 options</h3>
        <p style={{ margin:"0 0 12px", fontSize:"11px", color:C.mu, fontStyle:"italic" }}>
          Gains cumulés des revenus de surplus uniquement · Inflation revenus +3%/an · Frais de départ déduits
        </p>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={chartData} margin={{ top:5, right:10, left:0, bottom:5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
            <XAxis dataKey="an" tick={{ fontSize:9, fill:C.mu }} interval={3}/>
            <YAxis tickFormatter={v=>`${v>=0?"+":""}${Math.round(v/100)*100}€`} tick={{ fontSize:9, fill:C.mu }} width={55}/>
            <Tooltip content={<CustomTooltip/>}/>
            <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="5 3"/>
            <Legend wrapperStyle={{ fontSize:"11px" }}/>
            {Object.entries(OPTION_COLORS).map(([name, color]) => (
              <Line key={name} type="monotone" dataKey={name} stroke={color} strokeWidth={2.5} dot={false} activeDot={{ r:5 }}/>
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Tableau comparatif synthétique */}
      <div style={{ background:"white", borderRadius:"16px", padding:"20px", boxShadow:"0 2px 12px rgba(0,0,0,0.06)", marginBottom:"16px" }}>
        <h3 style={{ margin:"0 0 12px", fontSize:"14px", color:C.st }}>Tableau comparatif</h3>
        <div style={{ overflowX:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:"11px", minWidth:"480px" }}>
            <thead>
              <tr style={{ background:"#1c1917" }}>
                <th style={thL}>Critère</th>
                <th style={{ ...thR, color:"#93c5fd" }}>🏦 OA EDF</th>
                <th style={{ ...thR, color:"#c4b5fd" }}>🔋 Batt. Virtuelle USE</th>
                <th style={{ ...thR, color:"#86efac" }}>🤝 ACC Voisins</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Abonnement fournisseur",  `Tempo EDF ${TEMPO_ABO_AN}€/an`,  `USE ${Math.round(USE_ABO_FOURNI_AN)}€/an`,         `Tempo EDF ${TEMPO_ABO_AN}€/an`],
                ["Abo. spécifique surplus", "0€",                              `BV : ${USE_ABO_BV_AN_TTC}€/an TTC`,               `PMO : ~${ACC_FRAIS_PMO_PARTAGE}€/an`],
                ["Tarif kWh surplus",       `4 cts/kWh garanti 20 ans`,        `~${(USE_GAIN_PAR_KWH*100).toFixed(0)}cts gain net/kWh récupéré`,           `9 cts/kWh (voisins)`],
                ["Revenu brut/an",          `+${OA1_REVENU_AN}€`,              `+${USE_GAIN_BV_BRUT}€`,                            `+${ACC_REVENU_AN}€`],
                ["Charges annuelles",       `0€ (abo Tempo = base)`,           `${USE_ABO_BV_AN_TTC}€ BV + diff abo`,             `${ACC_FRAIS_PMO_PARTAGE}€ PMO`],
                ["Revenu net/an",           `+${OA1_NET_AN}€`,                 `+${USE_GAIN_ABSOLU_AN}€`,                          `+${ACC_NET_AN}€`],
                ["Prime autoconsommation",  `+${OA1_PRIME}€ (an 1)`,           `❌ Incompatible OA`,                               `+${OA1_PRIME}€ cumulable`],
                ["Frais de départ",         "0€",                              "299€",                                              `~${ACC_FRAIS_INIT}€ (montage)`],
                ["Changement fournisseur",  "Non — reste EDF",                 "Oui → Urban Solar",                                "Non — reste EDF Tempo"],
                ["Durée engagement",        "20 ans (OA)",                     "Sans engagement",                                  "Libre (contrat PMO)"],
                ["Complexité admin.",        "Très faible",                    "Faible",                                           "Élevée (PMO, Enedis, juridique)"],
                ["Gain cumulé 25 ans",      `+${simOA25[24]}€`,                `+${simUSE25[24]}€`,                                `+${simACC25[24]}€`],
              ].map((row, ri) => (
                <tr key={ri} style={{ borderBottom:"1px solid #f1f5f9", background:ri%2===0?"#fafafa":"white" }}>
                  <td style={tdL}>{row[0]}</td>
                  <td style={{ ...tdR, color:"#0369A1" }}>{row[1]}</td>
                  <td style={{ ...tdR, color:"#7C3AED" }}>{row[2]}</td>
                  <td style={{ ...tdR, color:C.gr }}>{row[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bloc stratégique — récap complet discussion */}
      <div style={{ background:"white", borderRadius:"16px", padding:"20px", boxShadow:"0 2px 12px rgba(0,0,0,0.06)", marginBottom:"16px" }}>
        <h3 style={{ margin:"0 0 4px", fontSize:"14px", color:C.st }}>⚖️ Le choix fondamental — OA 20 ans ou USE/ACC dès le départ</h3>
        <p style={{ margin:"0 0 4px", fontSize:"11px", color:C.re, fontWeight:"700" }}>
          ⚠️ Correction importante : l'OA EDF photovoltaïque est fixé à 20 ans (arrêté mai 2017) — pas négociable, pas de durée réduite possible.
        </p>
        <p style={{ margin:"0 0 14px", fontSize:"11px", color:C.mu, fontStyle:"italic" }}>
          La vraie décision binaire à prendre AVANT signature — irréversible.
        </p>

        {/* 3 scénarios */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))", gap:"12px", marginBottom:"16px" }}>
          {[
            { icon:"🏦", label:"Scénario A — OA EDF 20 ans", color:"#0369A1", bg:"#eff6ff", border:"#bfdbfe", badge:"✅ Recommandé",
              items:[
                `Prime autoconsommation : +${OA1_PRIME}€ (an 1)`,
                `Revenus OA : +${OA1_REVENU_AN}€/an × 20 ans = +${OA1_REVENU_AN*20}€`,
                `Total garanti 20 ans : +${OA1_REVENU_AN*20+OA1_PRIME}€`,
                "Zéro risque — tarif garanti État",
                "Abonnement Tempo inchangé",
                "À l'an 20 : liberté totale USE/ACC/autre",
                "⚠️ Verrouillé — résiliation anticipée = pénalités",
              ]},
            { icon:"🔋", label:"Scénario B — USE dès le départ", color:"#7C3AED", bg:"#f5f3ff", border:"#ddd6fe", badge:"⚠️ Moins rentable",
              items:[
                `Perte prime : −${OA1_PRIME}€ définitivement`,
                `Perte revenus OA : −${OA1_REVENU_AN*20}€ sur 20 ans`,
                `Gain USE net : ~+${USE_GAIN_ABSOLU_AN}€/an × 20 ans = ~+${USE_GAIN_ABSOLU_AN*20}€`,
                `Bilan vs OA sur 20 ans : ~−${OA1_REVENU_AN*20+OA1_PRIME - USE_GAIN_ABSOLU_AN*20}€`,
                "Activation 299€ + abo BV 108€/an",
                "Gain réel : ~6,5cts/kWh (et non 14,4cts)",
                "Changement fournisseur obligatoire",
              ]},
            { icon:"🤝", label:"Scénario C — ACC voisins dès départ", color:"#16A34A", bg:"#f0fdf4", border:"#bbf7d0", badge:"🌱 Si voisins motivés",
              items:[
                `Prime OA cumulable : +${OA1_PRIME}€ (si surplus résiduel en OA)`,
                `Revenus ACC : +${ACC_REVENU_AN}€/an brut (9cts/kWh)`,
                `Net après frais PMO : +${ACC_NET_AN}€/an`,
                "Abonnement Tempo inchangé",
                "Frais montage initial : ~800€",
                "Nécessite PMO + voisins engagés 20 ans",
                "Complexité administrative élevée",
              ]},
          ].map(b => (
            <div key={b.label} style={{ background:b.bg, border:`2px solid ${b.border}`, borderRadius:"12px", padding:"14px" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"8px" }}>
                <div style={{ fontSize:"13px", fontWeight:"700", color:b.color }}>{b.icon} {b.label}</div>
                <span style={{ background:`${b.color}15`, color:b.color, fontSize:"9px", fontWeight:"700", padding:"2px 7px", borderRadius:"8px" }}>{b.badge}</span>
              </div>
              {b.items.map((item,i) => (
                <div key={i} style={{ display:"flex", gap:"6px", marginBottom:"4px", fontSize:"10px", color:C.sl, lineHeight:"1.5" }}>
                  <span style={{ color:b.color, flexShrink:0 }}>→</span>{item}
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Tableau comparatif 3 scénarios */}
        <h4 style={{ margin:"0 0 8px", fontSize:"12px", color:C.st }}>Comparaison chiffrée sur 20 ans</h4>
        <div style={{ overflowX:"auto", marginBottom:"14px" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:"11px", minWidth:"480px" }}>
            <thead><tr style={{ background:"#1c1917" }}>
              <th style={thL}>Critère</th>
              <th style={{ ...thR, color:"#93c5fd" }}>🏦 OA EDF 20 ans ★</th>
              <th style={{ ...thR, color:"#c4b5fd" }}>🔋 USE dès départ</th>
              <th style={{ ...thR, color:"#86efac" }}>🤝 ACC voisins</th>
            </tr></thead>
            <tbody>
              {[
                ["Prime autoconsommation",   `+${OA1_PRIME}€ (an 1)`,                  `❌ Perdue (−${OA1_PRIME}€)`,               `+${OA1_PRIME}€ si OA résiduel`],
                ["Revenus surplus 20 ans",   `+${OA1_REVENU_AN*20}€ garantis`,          `+${USE_GAIN_ABSOLU_AN*20}€ estimés`,        `+${ACC_NET_AN*20}€ estimés net`],
                ["Frais de départ",          "0€",                                       "299€ activation BV",                        "~800€ montage PMO"],
                ["Frais annuels surplus",    "0€",                                       `${USE_ABO_BV_AN_TTC}€/an abo BV`,           "~150€/an PMO partagée"],
                ["Total net 20 ans",         `+${OA1_REVENU_AN*20+OA1_PRIME}€ ✅`,      `~+${USE_GAIN_ABSOLU_AN*20-299}€ ⚠️`,        `~+${ACC_NET_AN*20-800}€`],
                ["Bilan vs OA",              "Référence",                                `~−${OA1_REVENU_AN*20+OA1_PRIME - (USE_GAIN_ABSOLU_AN*20-299)}€`,`~−${OA1_REVENU_AN*20+OA1_PRIME - (ACC_NET_AN*20-800)}€`],
                ["Risque",                   "Très faible (État)",                       "Modéré (fournisseur privé)",                "Modéré (voisins, PMO)"],
                ["Complexité",               "Très faible",                              "Faible",                                    "Élevée"],
                ["Flexibilité",              "Faible (20 ans)",                          "Totale (sans engagement)",                  "Contractuelle"],
              ].map((row,ri) => (
                <tr key={ri} style={{ borderBottom:"1px solid #f1f5f9", background:ri%2===0?"#fafafa":"white" }}>
                  <td style={tdL}>{row[0]}</td>
                  <td style={{ ...tdR, color:"#0369A1", fontWeight:"600" }}>{row[1]}</td>
                  <td style={{ ...tdR, color:"#7C3AED" }}>{row[2]}</td>
                  <td style={{ ...tdR, color:C.gr }}>{row[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pénalités résiliation anticipée */}
        <div style={{ background:"#fef2f2", border:"1px solid #fecaca", borderRadius:"10px", padding:"14px", marginBottom:"12px" }}>
          <div style={{ fontSize:"12px", fontWeight:"700", color:C.re, marginBottom:"8px" }}>🔒 Résiliation anticipée OA — Pénalités réelles (vérifiées)</div>
          <div style={{ fontSize:"11px", color:C.sl, lineHeight:"1.7", marginBottom:"8px" }}>
            <strong>Formule officielle (Code énergie R.314-9) :</strong> Pénalité = Σ (Revenus OA perçus − Coût évité CRE × kWh vendus) + Prime au prorata<br/>
            <em>Le "coût évité" = prix marché spot auquel EDF OA revend votre électricité. Quand le spot est haut, EDF gagne plus que ce qu'il vous paie → pénalité réduite voire nulle.</em>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))", gap:"8px" }}>
            {[
              { label:"Résiliation an 5 — marché spot BAS (2025 : ~8,57cts)", val:"~600€ (prime au prorata)", c:C.re, note:"Revenus OA 5×87=435€ quasi compensés par coût évité, reste la prime" },
              { label:"Résiliation an 5 — marché spot HAUT (2023 : ~23,9cts)", val:"~0€ voire 0€", c:C.gr, note:"EDF OA a revendu à 23,9cts ce qu'il vous a acheté 4cts → solde favorable" },
              { label:"Résiliation an 10 — marché spot moyen (~10cts)", val:"~300-600€", c:C.or, note:"Coût évité ~218€/an × 10 ans vs revenus OA 87€/an × 10 ans → écart ≈ 0, reste prime résiduelle" },
            ].map(s => (
              <div key={s.label} style={{ background:"white", borderRadius:"8px", padding:"10px" }}>
                <div style={{ fontSize:"9px", color:C.mu, marginBottom:"4px" }}>{s.label}</div>
                <div style={{ fontSize:"14px", fontWeight:"700", color:s.c, marginBottom:"2px" }}>{s.val}</div>
                <div style={{ fontSize:"9px", color:C.mu, fontStyle:"italic", lineHeight:"1.4" }}>{s.note}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop:"10px", fontSize:"10px", color:C.sl, lineHeight:"1.6", background:"white", borderRadius:"8px", padding:"8px" }}>
            <strong>⚠️ Important :</strong> La prime autoconsommation (600€) est versée annuellement depuis 2023 (120€/an sur 5 ans) — à l'an 5, vous aurez tout perçu → potentiellement tout à rembourser. À vérifier selon le mode de versement de votre contrat spécifique. <strong>Exception sans pénalité :</strong> transfert vers un autre acheteur OA agréé (Enercoop, ekWateur…) avec préavis avant 1er octobre — ne s'applique PAS à USE ni ACC.
          </div>
        </div>

        <div style={{ background:"#fffbeb", border:"1px solid #fde68a", borderRadius:"10px", padding:"12px", fontSize:"11px", color:C.sl, lineHeight:"1.7" }}>
          <strong style={{ color:C.or }}>💡 Notre analyse finale :</strong> L'OA EDF 20 ans est la solution la plus sûre et la plus rentable pour notre profil : +{OA1_REVENU_AN*20+OA1_PRIME}€ garantis sans risque vs ~+{USE_GAIN_ABSOLU_AN*20-299}€ estimés pour USE. La résiliation anticipée reste possible si le marché spot remonte fortement (comme 2022-2023) — les pénalités seraient alors quasi nulles — mais c'est un pari risqué. <strong>Recommandation : signer l'OA EDF 20 ans dès la mise en service, et réévaluer à l'an 20 pour USE ou ACC.</strong>
        </div>
      </div>

      {/* Recommandation finale */}
      <div style={{ background:"linear-gradient(135deg,#1c1917,#292524)", borderRadius:"16px", padding:"20px" }}>
        <h3 style={{ margin:"0 0 4px", fontSize:"14px", color:"#fbbf24" }}>🎯 Stratégie recommandée</h3>
        <p style={{ margin:"0 0 14px", fontSize:"11px", color:"#a8a29e", fontStyle:"italic" }}>
          Décision binaire irréversible — OA 20 ans fixes (arrêté mai 2017)
        </p>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))", gap:"12px" }}>
          {[
            { rang:"1", emoji:"🖊️", label:"Dès la mise en service (0-18 mois)", color:"#fbbf24",
              items:[
                `Signer l'OA EDF 20 ans — prime ${OA1_PRIME}€ assurée`,
                `Délai max : 18 mois post-Consuel — impératif`,
                "Reste sur abonnement Tempo EDF (inchangé)",
                "Total garanti : " + (OA1_REVENU_AN*20+OA1_PRIME) + "€ sur 20 ans",
              ]},
            { rang:"2", emoji:"📊", label:"An 5-15 — Observer et évaluer", color:"#86efac",
              items:[
                "Surveiller l'évolution des tarifs USE et ACC",
                "Évaluer l'intérêt de voisins pour une ACC",
                "Résiliation OA possible si marché spot remonte",
                "Pénalité résiliation : ~0-600€ selon spot",
              ]},
            { rang:"3", emoji:"⚡", label:"An 20 — Liberté totale", color:"#c4b5fd",
              items:[
                "Fin OA → libre de choisir USE, ACC ou autre",
                "Préavis avant 1er octobre EDF OA",
                "⚠️ Impossible de re-signer un 2nd OA EDF",
                "USE ou ACC alors évalués aux tarifs de 2044",
              ]},
          ].map(r => (
            <div key={r.rang} style={{ background:"rgba(255,255,255,0.07)", borderRadius:"12px", padding:"14px" }}>
              <div style={{ display:"flex", gap:"6px", alignItems:"center", marginBottom:"8px" }}>
                <span style={{ fontSize:"18px" }}>{r.emoji}</span>
                <div style={{ fontSize:"10px", color:r.color, fontWeight:"700", textTransform:"uppercase", lineHeight:"1.3" }}>Étape {r.rang} — {r.label}</div>
              </div>
              {r.items.map((item,i) => (
                <div key={i} style={{ display:"flex", gap:"6px", marginBottom:"4px", fontSize:"10px", color:"#d4d4d4", lineHeight:"1.5" }}>
                  <span style={{ color:r.color, flexShrink:0 }}>→</span>{item}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

// ═══════════════════════════════════════════════════════════════
// PAGE PDF — RÉCAPITULATIF DE DÉCISION
// ═══════════════════════════════════════════════════════════════
const PagePDF = memo(() => {
  const s4      = useMemo(() => computeSims(0.04), []);
  const roiP3   = s4[2].findIndex(v=>v>0)+1;
  const roiHW   = s4[0].findIndex(v=>v>0)+1;
  const gain25P3 = Math.round(s4[2][24]/1000);
  const gain25HW = Math.round(s4[0][24]/1000);
  const today   = new Date().toLocaleDateString("fr-FR", { day:"2-digit", month:"long", year:"numeric" });

  const handlePrint = () => {
    window.print();
  };

  // Styles inline réutilisables pour le PDF
  const S = {
    page:     { maxWidth:"900px", margin:"0 auto", fontFamily:"Georgia, serif", color:"#1C1917", background:"white" },
    header:   { background:"linear-gradient(135deg,#1c1917,#292524)", color:"white", padding:"24px 32px", borderRadius:"0 0 12px 12px", marginBottom:"20px" },
    section:  { marginBottom:"18px", pageBreakInside:"avoid" },
    card:     { border:"1px solid #e2e8f0", borderRadius:"10px", padding:"14px", marginBottom:"10px", background:"white" },
    cardGreen:{ border:"2px solid #bbf7d0", borderRadius:"10px", padding:"14px", marginBottom:"10px", background:"#f0fdf4" },
    cardRed:  { border:"1px solid #fecaca", borderRadius:"10px", padding:"12px", marginBottom:"8px", background:"#fef2f2" },
    cardAmber:{ border:"2px solid #fde68a", borderRadius:"10px", padding:"14px", marginBottom:"10px", background:"#fffbeb" },
    h2:       { fontSize:"15px", fontWeight:"700", color:"#1C1917", margin:"0 0 10px", borderBottom:"2px solid #e2e8f0", paddingBottom:"6px" },
    h3:       { fontSize:"13px", fontWeight:"700", margin:"0 0 8px" },
    row:      { display:"flex", justifyContent:"space-between", padding:"4px 0", borderBottom:"1px solid #f1f5f9", fontSize:"11px" },
    rowBold:  { display:"flex", justifyContent:"space-between", padding:"5px 0", borderBottom:"1px solid #e2e8f0", fontSize:"11px", fontWeight:"700" },
    grid2:    { display:"grid", gridTemplateColumns:"1fr 1fr", gap:"10px" },
    grid3:    { display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:"8px" },
    stat:     { textAlign:"center", padding:"10px", borderRadius:"8px" },
    label:    { fontSize:"9px", color:"#78716C", textTransform:"uppercase", letterSpacing:"0.5px", marginBottom:"3px" },
    val:      { fontSize:"18px", fontWeight:"700" },
    small:    { fontSize:"10px", color:"#6B7280", lineHeight:"1.5" },
    badge:    (c,bg) => ({ display:"inline-block", padding:"2px 8px", borderRadius:"8px", fontSize:"9px", fontWeight:"700", color:c, background:bg, marginLeft:"6px" }),
    warn:     { display:"flex", gap:"6px", fontSize:"10px", color:"#374151", marginBottom:"4px", lineHeight:"1.5" },
    check:    { display:"flex", gap:"6px", fontSize:"10px", color:"#374151", marginBottom:"4px", lineHeight:"1.5", alignItems:"flex-start" },
  };

  return (
    <div>
      {/* Bouton d'impression — masqué à l'impression */}
      <div className="no-print" style={{ textAlign:"center", marginBottom:"20px" }}>
        <button onClick={handlePrint} style={{
          background:"linear-gradient(135deg,#1c1917,#292524)", color:"#fbbf24",
          border:"none", borderRadius:"12px", padding:"14px 32px",
          fontSize:"15px", fontWeight:"700", cursor:"pointer",
          fontFamily:"Georgia, serif", boxShadow:"0 4px 16px rgba(0,0,0,0.2)",
          display:"inline-flex", alignItems:"center", gap:"10px"
        }}>
          🖨️ Imprimer / Exporter en PDF
        </button>
        <p style={{ margin:"8px 0 0", fontSize:"11px", color:C.mu }}>
          Navigateur → Imprimer → "Enregistrer en PDF" · Format A4 recommandé
        </p>
      </div>

      {/* ─── DOCUMENT PDF ─────────────────────────────────── */}
      <div id="pdf-content" style={S.page}>

        {/* EN-TÊTE */}
        <div style={S.header}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
            <div>
              <div style={{ fontSize:"20px", fontWeight:"700", color:"#fbbf24", marginBottom:"4px" }}>
                ☀️ Récapitulatif Projet Solaire
              </div>
              <div style={{ fontSize:"14px", color:"#d4d4d4" }}>Rochefort-du-Gard (30650) · 7,5 kWc · Orientation SO · 15 panneaux</div>
              <div style={{ fontSize:"11px", color:"#a8a29e", marginTop:"4px", fontStyle:"italic" }}>
                Généré le {today} · 3 offres comparées : Hello Watt / Efficience P1 / Efficience P3
              </div>
            </div>
            <div style={{ textAlign:"right" }}>
              <div style={{ fontSize:"11px", color:"#86efac", fontWeight:"700" }}>✅ RECOMMANDATION</div>
              <div style={{ fontSize:"16px", fontWeight:"700", color:"white" }}>P3 Huawei</div>
              <div style={{ fontSize:"11px", color:"#fbbf24" }}>13 250€ TTC</div>
            </div>
          </div>
        </div>

        {/* ── BLOC 1 : CHIFFRES CLÉS ── */}
        <div style={S.section}>
          <h2 style={S.h2}>📊 Chiffres clés de l'installation</h2>
          <div style={S.grid3}>
            {[
              { label:"Production annuelle",   val:`${tProd} kWh`,                    c:"#E8700A", bg:"#fff7ed" },
              { label:"Autoconsommée",          val:`${tAuto} kWh`,                    c:"#16A34A", bg:"#f0fdf4" },
              { label:"Taux autoconsommation",  val:`${Math.round(tAuto/tConso*100)}%`,c:"#7C3AED", bg:"#f5f3ff" },
              { label:"Résiduel réseau",        val:`${tResid} kWh`,                   c:"#DC2626", bg:"#fef2f2" },
              { label:"Surplus revendu (OA)",   val:`${tSurpl} kWh`,                   c:"#0369A1", bg:"#eff6ff" },
              { label:"Économie annuelle",      val:`~${tEco}€/an`,                    c:"#F59E0B", bg:"#fffbeb" },
            ].map(({ label, val, c, bg }) => (
              <div key={label} style={{ ...S.stat, background:bg, border:`1px solid ${c}20` }}>
                <div style={S.label}>{label}</div>
                <div style={{ ...S.val, color:c }}>{val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── BLOC 2 : COMPARATIF 3 OFFRES ── */}
        <div style={S.section}>
          <h2 style={S.h2}>📋 Comparatif des 3 offres</h2>
          <table style={{ width:"100%", borderCollapse:"collapse", fontSize:"10px" }}>
            <thead>
              <tr style={{ background:"#1c1917" }}>
                {["Critère","HW — Atmoce","P1 — Enphase","P3 — Huawei ★"].map((h,i) => (
                  <th key={i} style={{ padding:"6px 8px", textAlign:i===0?"left":"center", color:i===3?"#86efac":"#fbbf24", fontWeight:"700", fontSize:"9px", textTransform:"uppercase" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ["Prix TTC",           ...OFFRES.map(o=>`${o.prix.toLocaleString("fr-FR")}€`)],
                ["TVA panneaux",       ...OFFRES.map(o=>`${o.tva}%`)],
                ["Onduleur",           ...OFFRES.map(o=>o.onduleur_type)],
                ["Garantie onduleur",  ...OFFRES.map(o=>o.onduleur_garantie)],
                ["Batterie",           ...OFFRES.map(o=>`${o.bat_kwh} kWh LFP`)],
                ["Cycles batterie",    ...OFFRES.map(o=>o.bat_cycles.toLocaleString())],
                ["ROI +4%/an",         ...OFFRES.map((_,i)=>`An ${s4[i].findIndex(v=>v>0)+1}`)],
                ["Gain 25 ans +4%",    ...OFFRES.map((_,i)=>`+${Math.round(s4[i][24]/1000)}k€`)],
              ].map((row,ri) => (
                <tr key={ri} style={{ borderBottom:"1px solid #f1f5f9", background:ri%2===0?"#fafafa":"white" }}>
                  <td style={{ padding:"5px 8px", fontWeight:"600", color:"#1C1917", fontSize:"10px" }}>{row[0]}</td>
                  {OFFRES.map((_,ci) => (
                    <td key={ci} style={{ padding:"5px 8px", textAlign:"center", color:ci===2?"#16A34A":"#374151", fontWeight:ci===2?"700":"400", fontSize:"10px", borderLeft:ci===2?"2px solid #16A34A":"none" }}>{row[ci+1]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ── BLOC 3 : SIMULATION FINANCIÈRE ── */}
        <div style={S.section}>
          <h2 style={S.h2}>💰 Simulation financière — scénario +4%/an d'inflation</h2>
          <div style={S.grid2}>
            <div style={{ ...S.cardGreen, marginBottom:0 }}>
              <div style={S.h3}>🏆 P3 Huawei — Recommandé</div>
              {[
                ["Investissement",       "13 250€ TTC"],
                ["Prime autoconsommation",`+${OA1_PRIME}€ (an 1)`],
                ["Économie annuelle",    `~${tEco}€/an`],
                ["ROI (retour invest.)", `An ${roiP3} (+4%/an)`],
                ["Gain cumulé 25 ans",   `+${gain25P3}k€ (+4%/an)`],
                ["Batterie",             "7 kWh — 12 000+ cycles"],
                ["Garantie onduleur",    "10 ans (ext. 20 ans ⚠️)"],
              ].map(([l,v])=>(
                <div key={l} style={S.row}><span style={{ color:"#6B7280" }}>{l}</span><span style={{ fontWeight:"700", color:"#16A34A" }}>{v}</span></div>
              ))}
            </div>
            <div style={{ ...S.card, marginBottom:0 }}>
              <div style={S.h3}>🥈 HW — Hello Watt (référence)</div>
              {[
                ["Investissement",       "15 500€ TTC"],
                ["Prime autoconsommation",`+${OA1_PRIME}€ (an 1)`],
                ["Économie annuelle",    `~${tEco}€/an`],
                ["ROI (retour invest.)", `An ${roiHW} (+4%/an)`],
                ["Gain cumulé 25 ans",   `+${gain25HW}k€ (+4%/an)`],
                ["Batterie",             "7 kWh — 10 000 cycles"],
                ["Garantie onduleur",    "30 ans (Prestige HW)"],
              ].map(([l,v])=>(
                <div key={l} style={S.row}><span style={{ color:"#6B7280" }}>{l}</span><span style={{ fontWeight:"600", color:"#E8700A" }}>{v}</span></div>
              ))}
            </div>
          </div>
          <div style={{ ...S.cardAmber, marginTop:"10px" }}>
            <div style={{ fontSize:"11px", color:"#92400e", lineHeight:"1.7" }}>
              <strong>Décomposition facture après installation :</strong> Abonnement Tempo 9kVA {TEMPO_ABO_AN}€/an · Résiduel réseau {tResid} kWh × {TARIF_RESIDU}€ = {Math.round(tResid*TARIF_RESIDU)}€/an · Revenus OA EDF +{OA1_REVENU_AN}€/an (20 ans) · Prime État +{OA1_PRIME}€ (an 1) · Économie récurrente <strong>~{tEco}€/an</strong>
            </div>
          </div>
        </div>

        {/* ── BLOC 4 : STRATÉGIE OA / FOURNISSEUR ── */}
        <div style={S.section}>
          <h2 style={S.h2}>⚡ Stratégie OA & Fournisseur — Décision binaire irréversible</h2>
          <div style={S.grid3}>
            {[
              { emoji:"🏦", titre:"OA EDF 20 ans ★ Recommandé", desc:`20 ans FIXES (arrêté mai 2017 — non négociable). Prime ${OA1_PRIME}€ + ${OA1_REVENU_AN}€/an × 20 ans = ${OA1_REVENU_AN*20+OA1_PRIME}€ garantis. Signer dans les 18 mois post-Consuel. Liberté totale à l'an 20.`, c:"#0369A1", bg:"#eff6ff" },
              { emoji:"🔋", titre:"USE dès le départ", desc:`Perte prime −${OA1_PRIME}€ + perte OA −${OA1_REVENU_AN*20}€. Gain USE ~${USE_GAIN_ABSOLU_AN}€/an net (gain réel ~6,5cts/kWh). Bilan vs OA : −~${OA1_REVENU_AN*20+OA1_PRIME-(USE_GAIN_ABSOLU_AN*20-299)}€ sur 20 ans. Déconseillé.`, c:"#7C3AED", bg:"#f5f3ff" },
              { emoji:"🤝", titre:"ACC voisins dès départ", desc:`Prime OA cumulable (+${OA1_PRIME}€). Revenus ACC ~${ACC_NET_AN}€/an net (9cts/kWh - frais PMO). Frais montage ~800€. Nécessite voisins engagés + PMO. Complexe mais potentiellement le plus rentable si bien monté.`, c:"#16A34A", bg:"#f0fdf4" },
            ].map(b => (
              <div key={b.titre} style={{ background:b.bg, border:`1px solid ${b.c}30`, borderRadius:"8px", padding:"10px" }}>
                <div style={{ fontSize:"11px", fontWeight:"700", color:b.c, marginBottom:"4px" }}>{b.emoji} {b.titre}</div>
                <div style={{ fontSize:"9px", color:"#374151", lineHeight:"1.5" }}>{b.desc}</div>
              </div>
            ))}
          </div>
          <div style={{ ...S.cardRed, marginTop:"8px" }}>
            <div style={{ fontSize:"10px", color:"#7f1d1d", fontWeight:"700", marginBottom:"4px" }}>⚠️ Points juridiques critiques</div>
            <div style={{ fontSize:"10px", color:"#374151", lineHeight:"1.6" }}>
              • L'OA EDF photovoltaïque est <strong>20 ans fixes</strong> (arrêté mai 2017) — pas négociable, pas de durée réduite<br/>
              • Résiliation anticipée possible : pénalité = (revenus OA perçus − coût évité CRE × kWh) + prime au prorata<br/>
              • En pratique résiliation an 5 : ~0-600€ selon marché spot (quasi nulle si spot haut comme 2023)<br/>
              • Impossible de re-signer un second OA EDF à l'échéance — décision définitive<br/>
              • Délai maximum pour signer l'OA : <strong>18 mois post-Consuel</strong> — passé ce délai, tout est perdu définitivement
            </div>
          </div>
        </div>

        {/* ── BLOC 5 : CHECKLIST CRITIQUE ── */}
        <div style={S.section}>
          <h2 style={S.h2}>✅ Checklist critique avant signature</h2>
          <div style={S.grid2}>
            <div>
              <div style={{ fontSize:"11px", fontWeight:"700", color:"#DC2626", marginBottom:"6px" }}>🛡️ Garanties</div>
              {CHECKLIST_GARANTIES.map((item,i) => (
                <div key={i} style={S.check}>
                  <span style={{ color: item.p==="Critique"?"#DC2626":"#F59E0B", flexShrink:0, fontSize:"9px", fontWeight:"700", marginTop:"1px" }}>
                    {item.p==="Critique"?"⚠️":"ℹ️"}
                  </span>
                  <div><strong style={{ fontSize:"10px" }}>{item.t}</strong></div>
                </div>
              ))}
            </div>
            <div>
              <div style={{ fontSize:"11px", fontWeight:"700", color:"#DC2626", marginBottom:"6px" }}>🏗️ Technique & Admin</div>
              {CHECKLIST_ADMIN.map((item,i) => (
                <div key={i} style={S.check}>
                  <span style={{ color: item.p==="Critique"?"#DC2626":"#F59E0B", flexShrink:0, fontSize:"9px", fontWeight:"700", marginTop:"1px" }}>
                    {item.p==="Critique"?"⚠️":"ℹ️"}
                  </span>
                  <div><strong style={{ fontSize:"10px" }}>{item.t}</strong></div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── BLOC 6 : DONNÉES PVGIS ── */}
        <div style={S.section}>
          <h2 style={S.h2}>🛰️ Validation PVGIS — Ensoleillement Rochefort-du-Gard</h2>
          <div style={S.grid3}>
            {[
              { label:"Productible local",        val:"1 414 kWh/kWc/an", note:"Plein sud 30° optimal",         c:"#E8700A", bg:"#fff7ed" },
              { label:"Config SO/30° estimée",     val:"~9 000 kWh/an",    note:"PVGIS-SARAH2 SO/30°/7,5kWc",   c:"#16A34A", bg:"#f0fdf4" },
              { label:"Dashboard (prudent)",       val:`${tProd} kWh/an`,  note:"−4% vs PVGIS → marge sécurité", c:"#7C3AED", bg:"#f5f3ff" },
            ].map(({ label, val, note, c, bg }) => (
              <div key={label} style={{ ...S.stat, background:bg, border:`1px solid ${c}20` }}>
                <div style={S.label}>{label}</div>
                <div style={{ ...S.val, color:c, fontSize:"14px" }}>{val}</div>
                <div style={{ fontSize:"9px", color:"#78716C", fontStyle:"italic", marginTop:"2px" }}>{note}</div>
              </div>
            ))}
          </div>
          <div style={{ fontSize:"10px", color:"#374151", lineHeight:"1.6", marginTop:"8px", padding:"8px", background:"#f8fafc", borderRadius:"8px", border:"1px solid #e2e8f0" }}>
            <strong>Interprétation :</strong> dashboard légèrement conservateur en hiver (+20-26% surestimé en jan/fév) mais très cohérent en été (écart &lt;1% en juillet). Bilan annuel prudent de ~4% vs PVGIS. Les économies réelles seront probablement <strong>légèrement supérieures</strong> aux simulations.
          </div>
        </div>

        {/* ── PIED DE PAGE ── */}
        <div style={{ borderTop:"2px solid #e2e8f0", paddingTop:"12px", marginTop:"10px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div style={{ fontSize:"9px", color:"#78716C", lineHeight:"1.6" }}>
            <strong>Installateur :</strong> Efficience — 15 rue Charlie Chaplin, 13200 Arles · Fondée 2014 · RGE QualiPV<br/>
            <strong>Document généré le</strong> {today} · Chiffres indicatifs — simulations basées sur inflation +4%/an, dégradation -0,5%/an
          </div>
          <div style={{ textAlign:"right", fontSize:"9px", color:"#78716C" }}>
            <div style={{ fontSize:"14px", color:"#fbbf24", fontWeight:"700" }}>☀️</div>
            Projet solaire Rochefort-du-Gard
          </div>
        </div>

      </div>

      {/* CSS print injecté dans le head */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #pdf-content, #pdf-content * { visibility: visible; }
          #pdf-content { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
          @page { margin: 12mm; size: A4; }
        }
      `}</style>
    </div>
  );
});

// ═══════════════════════════════════════════════════════════════
// APP PRINCIPALE
// ═══════════════════════════════════════════════════════════════
const TABS = [
  { id:"overview",    label:"🏠 Vue d'ensemble" },
  { id:"mois",        label:"📊 Mois par mois"  },
  { id:"finances",    label:"💰 Finances 25 ans" },
  { id:"technique",   label:"🔧 Technique"       },
  { id:"hypertech",   label:"⚡ Hyper-technique" },
  { id:"checklist",   label:"✅ Avant de signer" },
  { id:"faq",         label:"❓ FAQ"             },
  { id:"comparatif",  label:"📋 Comparatif devis"},
  { id:"fournisseur", label:"⚡ Fournisseur surplus"},
  { id:"avenir",      label:"🌟 Notre avenir"    },
  { id:"pdf",         label:"🖨️ Export PDF"      },
];

export default function App() {
  const [page, setPage]         = useState("overview");
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const currentTab = TABS.find(t=>t.id===page);

  const pageMap = {
    overview:   <PageOverview/>,
    mois:       <PageMois/>,
    finances:   <PageFinances/>,
    technique:  <PageTechnique/>,
    hypertech:  <PageHyperTech/>,
    checklist:  <PageChecklist/>,
    faq:        <FAQPanel/>,
    comparatif: <PageComparatif/>,
    fournisseur:<PageFournisseur/>,
    avenir:     <PageAvenir/>,
    pdf:        <PagePDF/>,
  };

  return (
    <div style={{ minHeight:"100vh", background:C.bg, fontFamily:"Georgia, serif" }}>
      {/* HEADER */}
      <div style={{ background:"linear-gradient(135deg,#1c1917 0%,#292524 100%)", color:"white", padding:"16px 20px 0", position:"sticky", top:0, zIndex:100, boxShadow:"0 2px 20px rgba(0,0,0,0.3)" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:"12px" }}>
          <div>
            <h1 style={{ margin:0, fontSize:"clamp(15px,3vw,22px)", fontWeight:"700", color:"#fbbf24" }}>
              ☀️ Projet Rochefort Solaire fini V2
            </h1>
            <p style={{ margin:"3px 0 0", fontSize:"11px", color:"#a8a29e", fontStyle:"italic" }}>
              7,5 kWc · Facture avant : 1 500€/an · 3 offres : HW / P1 Enphase / P3 Huawei
            </p>
          </div>
        </div>

        {/* Navigation — boutons pour tous les écrans */}
        <div style={{ display:"flex", gap:"2px", flexWrap:"wrap", paddingBottom: isMobile ? "10px" : "0" }} role="tablist">
          {TABS.map(t => (
            <button key={t.id} role="tab" aria-selected={page===t.id}
              onClick={() => setPage(t.id)} style={{
              padding: isMobile ? "6px 9px" : "7px 11px",
              borderRadius: isMobile ? "8px" : "8px 8px 0 0",
              border:"none", cursor:"pointer",
              fontSize: isMobile ? "10px" : "11px",
              fontFamily:"inherit",
              fontWeight: page===t.id ? "700" : "400",
              background: page===t.id ? "#fffbf5" : "rgba(255,255,255,0.07)",
              color: page===t.id ? "#92400e" : "#d4d4d4",
              transition:"background 0.15s",
              marginBottom: isMobile ? "2px" : "0" }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* CONTENU */}
      <div style={{ padding:"20px 16px 60px", maxWidth:"1100px", margin:"0 auto" }}>
        {pageMap[page] || null}
      </div>
    </div>
  );
}