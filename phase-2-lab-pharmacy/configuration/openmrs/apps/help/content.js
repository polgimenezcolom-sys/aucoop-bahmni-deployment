/* =====================================================================
   BAHMNI HELP CENTER — CONTENT
   ---------------------------------------------------------------------
   HOW TO ADD A GUIDE:
   1. Copy one article block below and paste it into the "articles" array.
   2. Give it a unique "id" (lowercase, dashes). This becomes its link.
   3. Set "category" to one of the category ids ("concepts" or "tasks").
   4. Write every text as { en: "...", fr: "..." } so it shows in both
      languages. Keep sentences short.
   5. For a video: set "video" to a filename inside the assets folder,
      e.g. "assets/register-patient.mp4". Record the clip later, drop it
      in that folder, then set "videoReady: true". Until then a
      "coming soon" slot is shown automatically.

   BODY BLOCK TYPES you can use inside "body":
     { type:"h",     en:"Heading",  fr:"Titre" }
     { type:"p",     en:"Paragraph", fr:"Paragraphe" }
     { type:"steps", items:[ {en:"Step 1", fr:"Étape 1"}, ... ] }
     { type:"note",  en:"...", fr:"..." }   -> green "Good to know" box
     { type:"tip",   en:"...", fr:"..." }   -> blue "Tip" box
     { type:"warn",  en:"...", fr:"..." }   -> amber "Careful" box
   ===================================================================== */

window.HELP_CONTENT = {

  /* SECTIONS = the top-level "where do you work?" areas shown on the landing
     page. Each article's "category" field holds the id of the section it
     belongs to. To add a section, add it here and tag articles with its id. */
  sections: [
    { id: "basics",       icon: "🚀", en: "Start here",            fr: "Pour démarrer",
      desc: { en: "New here? Logging in, moving around, and first aid when something looks wrong.",
              fr: "Nouveau ? Se connecter, se repérer, et les premiers réflexes en cas de problème." } },
    { id: "registration", icon: "🧾", en: "Registration",          fr: "Enregistrement",
      desc: { en: "Front desk — register patients and start visits.",
              fr: "Accueil — enregistrer les patients et démarrer les visites." } },
    { id: "clinical",     icon: "🩺", en: "Doctors & Nurses",       fr: "Médecins et infirmiers",
      desc: { en: "Consultations in Bahmni: forms, orders, finding patients.",
              fr: "Consultations dans Bahmni : formulaires, prescriptions, recherche de patients." },
      groups: [
        { id: "tasks",    en: "Everyday tasks", fr: "Tâches quotidiennes" },
        { id: "concepts", en: "Good to know",   fr: "Bon à savoir" }
      ] },
    { id: "lab",          icon: "🔬", en: "Laboratory (OpenELIS)",  fr: "Laboratoire (OpenELIS)",
      desc: { en: "Enter and validate lab results in OpenELIS.",
              fr: "Saisir et valider les résultats de laboratoire dans OpenELIS." },
      groups: [
        { id: "start",    en: "Getting started",        fr: "Pour commencer" },
        { id: "results",  en: "Working with results",   fr: "Gérer les résultats" },
        { id: "help",     en: "When something's wrong", fr: "En cas de problème" },
        { id: "overview", en: "Overview",               fr: "Vue d'ensemble" }
      ] },
    { id: "pharmacy",     icon: "💊", en: "Pharmacy (Odoo)",        fr: "Pharmacie (Odoo)",
      desc: { en: "The pharmacy system and how prescriptions arrive.",
              fr: "Le système de pharmacie et l'arrivée des prescriptions." } },
    { id: "tools",        icon: "🛠️", en: "Help & Tools",           fr: "Aide et outils",
      desc: { en: "Decode an error message and other helpers.",
              fr: "Décoder un message d'erreur et autres aides." } },
    { id: "admin",        icon: "🖥️", en: "IT / Admin",             fr: "IT / Admin",
      desc: { en: "Technical reference for the IT / admin person.",
              fr: "Référence technique pour la personne IT / admin." } }
  ],

  articles: [

    /* ============================================================
       START HERE — universal basics for every new user.
       ============================================================ */

    /* ---------------- BASICS: log in ---------------- */
    {
      id: "basics-login",
      category: "basics",
      icon: "🔑",
      minutes: 1,
      tags: ["login","log in","sign in","password","start","open","bahmni","location"],
      title: { en: "Log in to Bahmni", fr: "Se connecter à Bahmni" },
      summary: {
        en: "Open Bahmni and sign in with your user and login location.",
        fr: "Ouvrir Bahmni et se connecter avec votre utilisateur et votre lieu de connexion."
      },
      body: [
        { type:"steps", items:[
          { en:"Open the web browser and go to the hospital's Bahmni address.",
            fr:"Ouvrez le navigateur et allez à l'adresse Bahmni de l'hôpital." },
          { en:"Enter your <b>user name</b> and <b>password</b>.",
            fr:"Saisissez votre <b>nom d'utilisateur</b> et votre <b>mot de passe</b>." },
          { en:"Choose your <b>login location</b> (your unit), then click <b>Login</b>.",
            fr:"Choisissez votre <b>lieu de connexion</b> (votre unité), puis cliquez sur <b>Login</b>." }
        ]},
        { type:"tip",
          en:"Your login location decides which unit's patients and settings you see. Pick the place you're working today.",
          fr:"Votre lieu de connexion détermine les patients et réglages de l'unité que vous voyez. Choisissez l'endroit où vous travaillez aujourd'hui." }
      ]
    },

    /* ---------------- BASICS: move between systems ---------------- */
    {
      id: "basics-navigate",
      category: "basics",
      icon: "🧭",
      minutes: 1,
      tags: ["navigate","home","tiles","tabs","switch","openelis","odoo","move","between"],
      title: { en: "Move between Bahmni, Lab and Pharmacy", fr: "Passer entre Bahmni, le laboratoire et la pharmacie" },
      summary: {
        en: "How the parts of the system open and how to switch between them.",
        fr: "Comment les différentes parties du système s'ouvrent et comment basculer entre elles."
      },
      body: [
        { type:"p",
          en:"From the Bahmni <b>home page</b>, the tiles open each part of the system. Registration and Clinical stay in the same tab, while <b>Laboratory (OpenELIS)</b> and <b>Pharmacy</b> open in a <b>new browser tab</b>.",
          fr:"Depuis la <b>page d'accueil</b> de Bahmni, les tuiles ouvrent chaque partie du système. Registration et Clinical restent dans le même onglet, tandis que <b>Laboratory (OpenELIS)</b> et <b>Pharmacy</b> s'ouvrent dans un <b>nouvel onglet</b>." },
        { type:"tip",
          en:"To return to the home page, click the <b>home</b> icon at the top left. To switch systems, click between the browser tabs at the very top of the window.",
          fr:"Pour revenir à l'accueil, cliquez sur l'icône <b>maison</b> en haut à gauche. Pour changer de système, cliquez entre les onglets du navigateur tout en haut de la fenêtre." }
      ]
    },

    /* ---------------- BASICS: first aid ---------------- */
    {
      id: "basics-firstaid",
      category: "basics",
      icon: "🩹",
      minutes: 1,
      tags: ["problem","broken","error","refresh","slow","restart","help","first aid","stuck"],
      title: { en: "Something looks wrong? Try this first", fr: "Quelque chose ne va pas ? Essayez d'abord ceci" },
      summary: {
        en: "Three quick checks that fix most everyday glitches.",
        fr: "Trois vérifications rapides qui règlent la plupart des petits problèmes."
      },
      body: [
        { type:"steps", items:[
          { en:"<b>Refresh the page</b> with <b>Ctrl+F5</b>. Many “it's broken” problems are just an old page kept by the browser.",
            fr:"<b>Rafraîchissez la page</b> avec <b>Ctrl+F5</b>. Beaucoup de problèmes « ça ne marche pas » ne sont qu'une ancienne page gardée par le navigateur." },
          { en:"<b>Was the system just restarted?</b> Wait a few minutes — Bahmni needs time to start, and pages show errors until it is ready.",
            fr:"<b>Le système vient-il d'être redémarré ?</b> Patientez quelques minutes — Bahmni a besoin de temps pour démarrer, et les pages affichent des erreurs jusqu'à ce qu'il soit prêt." },
          { en:"<b>Saw a red message?</b> Look it up in the <b>Message Helper</b> (in Help &amp; Tools) for what it means and what to do.",
            fr:"<b>Un message rouge ?</b> Recherchez-le dans l'<b>Assistant de messages</b> (dans Aide et outils) pour savoir ce qu'il signifie et quoi faire." }
        ]},
        { type:"note",
          en:"If it still doesn't work after these, tell the person in charge or IT.",
          fr:"Si cela ne fonctionne toujours pas après cela, prévenez le responsable ou l'IT." }
      ]
    },

    /* ---------------- CONCEPT: visit auto-close ---------------- */
    {
      id: "visit-auto-close",
      category: "clinical",
      group: "concepts",
      icon: "🔄",
      minutes: 2,
      tags: ["visit","queue","active","patients","disappear","overnight"],
      title: {
        en: "Why patients disappear from the queue overnight",
        fr: "Pourquoi les patients disparaissent de la file d'attente pendant la nuit"
      },
      summary: {
        en: "Their visit was closed automatically — the patient and all their data are safe.",
        fr: "Leur visite a été fermée automatiquement — le patient et toutes ses données sont conservés."
      },
      body: [
        { type:"p",
          en:"The queue tabs in Clinical (Emergency, OPD, Maternity…) only show patients who have an <b>open visit</b>. When you arrive in the morning and yesterday's patients are gone, it is almost always because their visit was closed automatically overnight.",
          fr:"Les onglets de file d'attente dans Clinical (Urgences, OPD, Maternité…) n'affichent que les patients ayant une <b>visite ouverte</b>. Si le matin les patients de la veille ont disparu, c'est presque toujours parce que leur visite a été fermée automatiquement pendant la nuit." },
        { type:"h", en:"What actually happens", fr:"Ce qui se passe réellement" },
        { type:"steps", items:[
          { en:"A background task called <b>“Close Stale Visits Task”</b> runs once a day.",
            fr:"Une tâche en arrière-plan appelée <b>« Close Stale Visits Task »</b> s'exécute une fois par jour." },
          { en:"It closes visits that have stayed open longer than allowed (for example an OPD visit left open from the day before).",
            fr:"Elle ferme les visites restées ouvertes plus longtemps que prévu (par exemple une visite OPD laissée ouverte depuis la veille)." },
          { en:"Once a visit is closed, that patient no longer appears in the active queue tabs.",
            fr:"Une fois la visite fermée, ce patient n'apparaît plus dans les onglets de file d'attente active." }
        ]},
        { type:"note",
          en:"Nothing is deleted. The visit, the consultation notes, the orders and the lab results all stay in the system. The patient simply has no <i>open</i> visit right now.",
          fr:"Rien n'est supprimé. La visite, les notes de consultation, les prescriptions et les résultats de laboratoire restent tous dans le système. Le patient n'a simplement pas de visite <i>ouverte</i> en ce moment." },
        { type:"h", en:"How to find that patient again", fr:"Comment retrouver ce patient" },
        { type:"steps", items:[
          { en:"Open <b>Clinical</b> and go to the <b>All</b> tab (last tab on the right).",
            fr:"Ouvrez <b>Clinical</b> et allez dans l'onglet <b>All</b> (dernier onglet à droite)." },
          { en:"Type the patient's name or ID and press <b>Search</b>.",
            fr:"Saisissez le nom ou l'identifiant du patient et appuyez sur <b>Rechercher</b>." },
          { en:"Open the patient to see their full history, or start a new visit if they are back today.",
            fr:"Ouvrez le patient pour voir tout son historique, ou démarrez une nouvelle visite s'il revient aujourd'hui." }
        ]},
        { type:"tip",
          en:"This behaviour is a good thing: it keeps the daily queues clean so yesterday's patients don't pile up. If a patient returns, just register a new visit for them.",
          fr:"Ce comportement est utile : il garde les files d'attente quotidiennes propres pour éviter l'accumulation des patients de la veille. Si un patient revient, il suffit de lui enregistrer une nouvelle visite." }
      ]
    },

    /* ---------------- CONCEPT: active vs all ---------------- */
    {
      id: "active-vs-all",
      category: "clinical",
      group: "concepts",
      icon: "🗂️",
      minutes: 1,
      tags: ["all","tab","search","queue","find","past"],
      title: {
        en: "Queue tabs vs. the “All” tab",
        fr: "Onglets de file d'attente vs. l'onglet « All »"
      },
      summary: {
        en: "Queue tabs show today's open visits; the All tab searches every patient ever registered.",
        fr: "Les onglets de file affichent les visites ouvertes du jour ; l'onglet All recherche tous les patients enregistrés."
      },
      body: [
        { type:"p",
          en:"In Clinical there are two very different ways to reach a patient. Knowing which to use saves a lot of time.",
          fr:"Dans Clinical, il existe deux façons très différentes d'accéder à un patient. Savoir laquelle utiliser fait gagner beaucoup de temps." },
        { type:"h", en:"The unit / queue tabs", fr:"Les onglets d'unité / file d'attente" },
        { type:"p",
          en:"Emergency, OPD, Maternity, Paediatrics, etc. Each shows the patients with an <b>open visit</b> in that unit right now. This is your live working list for the day.",
          fr:"Urgences, OPD, Maternité, Pédiatrie, etc. Chacun affiche les patients ayant une <b>visite ouverte</b> dans cette unité en ce moment. C'est votre liste de travail en direct pour la journée." },
        { type:"h", en:"The “All” tab", fr:"L'onglet « All »" },
        { type:"p",
          en:"The last tab on the right. It has a search box and a Search button, exactly like Registration. Use it to find <b>any</b> patient — even from months ago — whether or not they have an open visit.",
          fr:"Le dernier onglet à droite. Il possède une boîte de recherche et un bouton Rechercher, exactement comme dans Registration. Utilisez-le pour trouver <b>n'importe quel</b> patient — même d'il y a plusieurs mois — qu'il ait ou non une visite ouverte." },
        { type:"note",
          en:"Rule of thumb: use a unit tab for patients being seen today; use the All tab to look someone up.",
          fr:"Règle simple : utilisez un onglet d'unité pour les patients vus aujourd'hui ; utilisez l'onglet All pour rechercher quelqu'un." }
      ]
    },

    /* ---------------- CONCEPT: whole consultation saves at once ---------------- */
    {
      id: "clinical-save-all",
      category: "clinical",
      group: "concepts",
      icon: "💾",
      minutes: 1,
      tags: ["save","consultation","fail","error","one","transaction","order","block","whole"],
      title: { en: "The whole consultation saves at once", fr: "Toute la consultation s'enregistre d'un coup" },
      summary: {
        en: "Why one bad item can block the whole save — and how to fix it.",
        fr: "Pourquoi un seul élément incorrect peut bloquer tout l'enregistrement — et comment y remédier."
      },
      body: [
        { type:"p",
          en:"When you click <b>Save</b>, Bahmni saves the <b>entire consultation together</b> — notes, observations and orders — in one go.",
          fr:"Quand vous cliquez sur <b>Save</b>, Bahmni enregistre <b>toute la consultation ensemble</b> — notes, observations et prescriptions — en une seule fois." },
        { type:"warn",
          en:"So if <b>one</b> item is invalid (for example an odd, non-test item added by mistake), the <b>whole save fails</b> — even the good parts. It can look like a valid drug failed; it didn't.",
          fr:"Donc si <b>un</b> élément est invalide (par exemple un élément inhabituel ajouté par erreur), <b>tout l'enregistrement échoue</b> — même les parties correctes. On peut croire qu'un médicament valide a échoué ; ce n'est pas le cas." },
        { type:"tip",
          en:"Fix: remove the odd/unexpected item the message points to, then Save again. Use the Message Helper if you're not sure which item.",
          fr:"Solution : retirez l'élément inhabituel signalé par le message, puis enregistrez à nouveau. Utilisez l'Assistant de messages si vous ne savez pas lequel." }
      ]
    },

    /* ---------------- TASK: search before registering ---------------- */
    {
      id: "reg-search-first",
      category: "registration",
      icon: "🔎",
      minutes: 1,
      tags: ["duplicate","search","existing","before","register","avoid","find","patient"],
      title: { en: "Search before you register (avoid duplicates)", fr: "Rechercher avant d'enregistrer (éviter les doublons)" },
      summary: {
        en: "Always look for the patient first, so you don't create a second record.",
        fr: "Cherchez toujours le patient d'abord, pour ne pas créer un deuxième dossier."
      },
      body: [
        { type:"steps", items:[
          { en:"In <b>Registration</b>, search by name or ID first — or use <b>Show All Patients</b>.",
            fr:"Dans <b>Registration</b>, recherchez d'abord par nom ou identifiant — ou utilisez <b>Show All Patients</b>." },
          { en:"If the patient already exists, open their record and start a new visit — don't create a new one.",
            fr:"Si le patient existe déjà, ouvrez son dossier et démarrez une nouvelle visite — n'en créez pas un nouveau." },
          { en:"Only click <b>Create New</b> if the patient truly isn't there.",
            fr:"Cliquez sur <b>Create New</b> uniquement si le patient n'existe vraiment pas." }
        ]},
        { type:"warn",
          en:"Two records for the same person split their history and cause confusion. When unsure, search again with just part of the name.",
          fr:"Deux dossiers pour la même personne divisent son historique et créent de la confusion. En cas de doute, recherchez à nouveau avec seulement une partie du nom." }
      ]
    },

    /* ---------------- TASK: register new patient ---------------- */
    {
      id: "register-new-patient",
      category: "registration",
      icon: "🧑‍⚕️",
      minutes: 3,
      video: "assets/register-new-patient.mp4",
      videoReady: false,
      tags: ["registration","new","patient","create","enroll"],
      title: { en: "Register a new patient", fr: "Enregistrer un nouveau patient" },
      summary: {
        en: "Create a patient record from the Registration module.",
        fr: "Créer un dossier patient depuis le module Registration."
      },
      body: [
        { type:"steps", items:[
          { en:"From the Bahmni home page, open <b>Registration</b>.",
            fr:"Depuis la page d'accueil Bahmni, ouvrez <b>Registration</b>." },
          { en:"Click <b>Create New</b> (top of the search page).",
            fr:"Cliquez sur <b>Create New</b> (en haut de la page de recherche)." },
          { en:"Fill in the required fields: name, gender, and age or date of birth.",
            fr:"Remplissez les champs obligatoires : nom, sexe, et âge ou date de naissance." },
          { en:"Add address and phone if available — they help find the patient later.",
            fr:"Ajoutez l'adresse et le téléphone si disponibles — cela aide à retrouver le patient plus tard." },
          { en:"Click <b>Save</b>. The patient now has a unique ID.",
            fr:"Cliquez sur <b>Save</b>. Le patient possède maintenant un identifiant unique." }
        ]},
        { type:"tip",
          en:"After saving you can go straight to starting a visit — see the guide “Start a visit”.",
          fr:"Après l'enregistrement, vous pouvez démarrer directement une visite — voir le guide « Démarrer une visite »." }
      ]
    },

    /* ---------------- TASK: start a visit ---------------- */
    {
      id: "start-visit",
      category: "registration",
      icon: "🚪",
      minutes: 2,
      video: "assets/start-visit.mp4",
      videoReady: false,
      tags: ["visit","open","start","check-in","admit"],
      title: { en: "Start (open) a visit", fr: "Démarrer (ouvrir) une visite" },
      summary: {
        en: "Open a visit so the patient appears in the unit queue and can be seen.",
        fr: "Ouvrir une visite pour que le patient apparaisse dans la file de l'unité et puisse être pris en charge."
      },
      body: [
        { type:"steps", items:[
          { en:"In <b>Registration</b>, search for the patient and open their record.",
            fr:"Dans <b>Registration</b>, recherchez le patient et ouvrez son dossier." },
          { en:"Click <b>Start OPD Visit</b> (or the correct visit type for the unit).",
            fr:"Cliquez sur <b>Start OPD Visit</b> (ou le type de visite correspondant à l'unité)." },
          { en:"The patient now appears in that unit's queue tab in Clinical.",
            fr:"Le patient apparaît maintenant dans l'onglet de file de cette unité dans Clinical." }
        ]},
        { type:"note",
          en:"A visit is what links today's notes, orders and results together. The visit closes automatically later — see “Why patients disappear from the queue overnight”.",
          fr:"Une visite relie entre eux les notes, prescriptions et résultats du jour. La visite se ferme automatiquement plus tard — voir « Pourquoi les patients disparaissent de la file pendant la nuit »." }
      ]
    },

    /* ---------------- TASK: fill an observation form ---------------- */
    {
      id: "fill-observation-form",
      category: "clinical",
      group: "tasks",
      icon: "📝",
      minutes: 4,
      video: "assets/fill-observation-form.mp4",
      videoReady: false,
      tags: ["observation","form","consultation","vitals","notes"],
      title: { en: "Fill an observation form", fr: "Remplir un formulaire d'observation" },
      summary: {
        en: "Record vitals or clinical findings during a consultation.",
        fr: "Consigner les constantes ou les observations cliniques pendant une consultation."
      },
      body: [
        { type:"steps", items:[
          { en:"Open <b>Clinical</b>, find the patient in their unit tab, and open them.",
            fr:"Ouvrez <b>Clinical</b>, trouvez le patient dans l'onglet de son unité et ouvrez-le." },
          { en:"Click <b>Consultation</b> (or the pencil / edit icon).",
            fr:"Cliquez sur <b>Consultation</b> (ou l'icône crayon / modifier)." },
          { en:"Go to the <b>Observations</b> tab and choose the form you need.",
            fr:"Allez dans l'onglet <b>Observations</b> et choisissez le formulaire souhaité." },
          { en:"Enter the values. Required fields are marked.",
            fr:"Saisissez les valeurs. Les champs obligatoires sont indiqués." },
          { en:"Click <b>Save</b> at the bottom to store the whole consultation.",
            fr:"Cliquez sur <b>Save</b> en bas pour enregistrer toute la consultation." }
        ]},
        { type:"warn",
          en:"Saving saves the entire consultation at once. If one order or field is invalid, the save can be blocked — fix the flagged item, then save again.",
          fr:"L'enregistrement sauvegarde toute la consultation d'un coup. Si une prescription ou un champ est invalide, l'enregistrement peut être bloqué — corrigez l'élément signalé, puis enregistrez à nouveau." }
      ]
    },

    /* ---------------- TASK: order a lab test ---------------- */
    {
      id: "order-lab-test",
      category: "clinical",
      group: "tasks",
      icon: "🧪",
      minutes: 3,
      video: "assets/order-lab-test.mp4",
      videoReady: false,
      tags: ["lab","test","order","openelis","investigation"],
      title: { en: "Order a lab test", fr: "Prescrire un examen de laboratoire" },
      summary: {
        en: "Request a laboratory investigation from within a consultation.",
        fr: "Demander un examen de laboratoire depuis une consultation."
      },
      body: [
        { type:"steps", items:[
          { en:"In the patient's <b>Consultation</b>, open the <b>Orders</b> tab.",
            fr:"Dans la <b>Consultation</b> du patient, ouvrez l'onglet <b>Orders</b>." },
          { en:"Search for the test by name and click it to add it.",
            fr:"Recherchez l'examen par son nom et cliquez dessus pour l'ajouter." },
          { en:"Click <b>Save</b>. The order is sent to the laboratory (OpenELIS).",
            fr:"Cliquez sur <b>Save</b>. La demande est envoyée au laboratoire (OpenELIS)." },
          { en:"Results come back into the patient's dashboard once the lab enters them.",
            fr:"Les résultats reviennent dans le tableau de bord du patient une fois saisis par le laboratoire." }
        ]},
        { type:"tip",
          en:"See the separate “Lab Test Journey” guide for what happens on the laboratory side.",
          fr:"Consultez le guide séparé « Parcours de l'examen de laboratoire » pour ce qui se passe côté laboratoire." }
      ]
    },

    /* ---------------- TASK: prescribe a medication ---------------- */
    {
      id: "prescribe-medication",
      category: "clinical",
      group: "tasks",
      icon: "💊",
      minutes: 2,
      tags: ["medication","drug","prescribe","medicine","treatment","order","pharmacy","dose"],
      title: { en: "Prescribe a medication", fr: "Prescrire un médicament" },
      summary: {
        en: "Add medicines to a consultation; they reach the pharmacy automatically.",
        fr: "Ajouter des médicaments à une consultation ; ils arrivent automatiquement à la pharmacie."
      },
      body: [
        { type:"steps", items:[
          { en:"In the patient's <b>Consultation</b>, open the <b>Medications</b> tab.",
            fr:"Dans la <b>Consultation</b> du patient, ouvrez l'onglet <b>Medications</b>." },
          { en:"Search for the medicine by name and select it.",
            fr:"Recherchez le médicament par son nom et sélectionnez-le." },
          { en:"Set the dose, frequency and duration.",
            fr:"Indiquez la dose, la fréquence et la durée." },
          { en:"Click <b>Save</b>. The prescription is sent to the pharmacy (Odoo) automatically.",
            fr:"Cliquez sur <b>Save</b>. La prescription est envoyée automatiquement à la pharmacie (Odoo)." }
        ]},
        { type:"tip",
          en:"See “How a prescription reaches the pharmacy” in the Pharmacy area for what happens next.",
          fr:"Voir « Comment une prescription arrive à la pharmacie » dans la rubrique Pharmacie pour la suite." }
      ]
    },

    /* ---------------- TASK: find a past patient ---------------- */
    {
      id: "find-past-patient",
      category: "clinical",
      group: "tasks",
      icon: "🔍",
      minutes: 1,
      tags: ["find","search","past","history","previous","all tab"],
      title: { en: "Find a patient from a previous day", fr: "Retrouver un patient d'un jour précédent" },
      summary: {
        en: "Look up any patient even when they are no longer in a queue.",
        fr: "Rechercher n'importe quel patient même s'il n'est plus dans une file."
      },
      body: [
        { type:"steps", items:[
          { en:"Open <b>Clinical</b> and click the <b>All</b> tab (far right).",
            fr:"Ouvrez <b>Clinical</b> et cliquez sur l'onglet <b>All</b> (tout à droite)." },
          { en:"Type the name or patient ID in the search box.",
            fr:"Saisissez le nom ou l'identifiant du patient dans la boîte de recherche." },
          { en:"Press <b>Search</b> (or Enter) and open the patient from the results.",
            fr:"Appuyez sur <b>Rechercher</b> (ou Entrée) et ouvrez le patient depuis les résultats." }
        ]},
        { type:"note",
          en:"You can also use the Registration module's search — it looks through the same patient records.",
          fr:"Vous pouvez aussi utiliser la recherche du module Registration — elle parcourt les mêmes dossiers patients." }
      ]
    },

    /* ============================================================
       LABORATORY (OpenELIS) — the lab technician's workflow.
       Grounded in the SJD lab flow (see the "Lab Test Journey" card).
       ============================================================ */

    /* ---------------- LAB: open & log in ---------------- */
    {
      id: "lab-open-login",
      category: "lab",
      group: "start",
      icon: "🔬",
      minutes: 1,
      tags: ["openelis","lab","login","open","laboratory","sign in","access"],
      title: { en: "Open and log in to OpenELIS", fr: "Ouvrir et se connecter à OpenELIS" },
      summary: {
        en: "How to open the laboratory system from Bahmni and sign in.",
        fr: "Comment ouvrir le système de laboratoire depuis Bahmni et se connecter."
      },
      body: [
        { type:"steps", items:[
          { en:"On the Bahmni home page, click the <b>Laboratory (OpenELIS)</b> tile.",
            fr:"Sur la page d'accueil de Bahmni, cliquez sur la tuile <b>Laboratory (OpenELIS)</b>." },
          { en:"OpenELIS opens in a <b>new browser tab</b>, so Bahmni stays open behind it.",
            fr:"OpenELIS s'ouvre dans un <b>nouvel onglet</b>, Bahmni reste ouvert derrière." },
          { en:"Enter your laboratory user name and password, then sign in.",
            fr:"Saisissez votre nom d'utilisateur et mot de passe de laboratoire, puis connectez-vous." }
        ]},
        { type:"tip",
          en:"You can switch between the Bahmni tab and the OpenELIS tab at any time — they run side by side.",
          fr:"Vous pouvez basculer entre l'onglet Bahmni et l'onglet OpenELIS à tout moment — ils fonctionnent côte à côte." }
      ]
    },

    /* ---------------- LAB: test statuses ---------------- */
    {
      id: "lab-status",
      category: "lab",
      group: "start",
      icon: "🚦",
      minutes: 1,
      tags: ["openelis","lab","status","waiting","validated","pending","state","meaning"],
      title: { en: "What each test status means", fr: "Ce que signifie chaque statut d'analyse" },
      summary: {
        en: "Waiting, result entered, validated — what the three states mean.",
        fr: "En attente, résultat saisi, validé — ce que signifient les trois états."
      },
      body: [
        { type:"steps", items:[
          { en:"<b>Waiting</b> — the order has arrived from Bahmni, but no result has been entered yet.",
            fr:"<b>En attente</b> — la demande est arrivée de Bahmni, mais aucun résultat n'a encore été saisi." },
          { en:"<b>Result entered</b> — you have typed a result, but it is <b>not yet validated</b>, so the doctor cannot see it.",
            fr:"<b>Résultat saisi</b> — vous avez saisi un résultat, mais il n'est <b>pas encore validé</b>, donc le médecin ne peut pas le voir." },
          { en:"<b>Validated</b> — the result has been released and is now visible to the doctor in Bahmni.",
            fr:"<b>Validé</b> — le résultat a été publié et est maintenant visible par le médecin dans Bahmni." }
        ]},
        { type:"tip",
          en:"A result is only finished when it is <b>validated</b>. Until then it stays in the lab.",
          fr:"Un résultat n'est terminé que lorsqu'il est <b>validé</b>. Jusque-là, il reste au laboratoire." }
      ]
    },

    /* ---------------- LAB: find waiting tests ---------------- */
    {
      id: "lab-find-tests",
      category: "lab",
      group: "results",
      icon: "🔍",
      minutes: 2,
      video: "assets/lab-find-tests.mp4",
      videoReady: false,
      tags: ["openelis","lab","results","by patient","waiting","find","worklist","order"],
      title: { en: "Find a patient's waiting tests", fr: "Trouver les analyses en attente d'un patient" },
      summary: {
        en: "Look up a patient in OpenELIS to see the tests waiting for a result.",
        fr: "Rechercher un patient dans OpenELIS pour voir les analyses en attente de résultat."
      },
      body: [
        { type:"note",
          en:"Orders arrive from Bahmni <b>automatically</b>, within seconds of the doctor saving them. You never import or send anything.",
          fr:"Les demandes arrivent de Bahmni <b>automatiquement</b>, quelques secondes après leur enregistrement par le médecin. Vous n'importez ni n'envoyez jamais rien." },
        { type:"steps", items:[
          { en:"In OpenELIS, click <b>Results</b>.",
            fr:"Dans OpenELIS, cliquez sur <b>Results</b>." },
          { en:"Choose <b>By Patient</b>.",
            fr:"Choisissez <b>By Patient</b>." },
          { en:"Type the patient's name (as written on the request) and search.",
            fr:"Saisissez le nom du patient (tel qu'écrit sur la demande) et recherchez." },
          { en:"The tests waiting for a result appear in a list.",
            fr:"Les analyses en attente de résultat apparaissent dans une liste." }
        ]}
      ]
    },

    /* ---------------- LAB: enter a result ---------------- */
    {
      id: "lab-enter-result",
      category: "lab",
      group: "results",
      icon: "📝",
      minutes: 2,
      video: "assets/lab-enter-result.mp4",
      videoReady: false,
      tags: ["openelis","lab","result","enter","type","value","positive","negative","save"],
      title: { en: "Enter a test result", fr: "Saisir un résultat d'analyse" },
      summary: {
        en: "Type the result value for each waiting test.",
        fr: "Saisir la valeur du résultat pour chaque analyse en attente."
      },
      body: [
        { type:"steps", items:[
          { en:"Open the patient's waiting tests (see “Find a patient's waiting tests”).",
            fr:"Ouvrez les analyses en attente du patient (voir « Trouver les analyses en attente »)." },
          { en:"Run the test on your equipment the way you always do.",
            fr:"Réalisez l'analyse sur votre équipement comme d'habitude." },
          { en:"Next to each test name, type the result into the box — a number, or a choice such as <b>Positive / Negative</b>.",
            fr:"À côté de chaque analyse, saisissez le résultat dans la case — un nombre, ou un choix comme <b>Positif / Négatif</b>." },
          { en:"Save.",
            fr:"Enregistrez." }
        ]},
        { type:"warn",
          en:"Typing the result is <b>not enough on its own</b>. The doctor will not see it until you <b>validate</b> it — see the next guide.",
          fr:"Saisir le résultat <b>ne suffit pas</b>. Le médecin ne le verra pas tant que vous ne l'avez pas <b>validé</b> — voir le guide suivant." }
      ]
    },

    /* ---------------- LAB: correct a result ---------------- */
    {
      id: "lab-correct-result",
      category: "lab",
      group: "results",
      icon: "✏️",
      minutes: 1,
      tags: ["openelis","lab","correct","edit","mistake","change","fix","result","wrong"],
      title: { en: "Fix a result before you validate", fr: "Corriger un résultat avant de valider" },
      summary: {
        en: "How to change a result you typed by mistake.",
        fr: "Comment modifier un résultat saisi par erreur."
      },
      body: [
        { type:"steps", items:[
          { en:"If you have <b>not validated</b> yet: go back to the result box, type the correct value over the old one, and save.",
            fr:"Si vous n'avez <b>pas encore validé</b> : retournez dans la case du résultat, saisissez la bonne valeur par-dessus l'ancienne, et enregistrez." }
        ]},
        { type:"warn",
          en:"If the result is <b>already validated</b>, the doctor may have seen it. Don't quietly change it — tell the person in charge / IT so it is corrected safely.",
          fr:"Si le résultat est <b>déjà validé</b>, le médecin a pu le voir. Ne le modifiez pas discrètement — prévenez le responsable / l'IT pour une correction sûre." }
      ]
    },

    /* ---------------- LAB: validate a result ---------------- */
    {
      id: "lab-validate",
      category: "lab",
      group: "results",
      icon: "✅",
      minutes: 1,
      video: "assets/lab-validate.mp4",
      videoReady: false,
      tags: ["openelis","lab","validate","validation","release","confirm","send","approve"],
      title: { en: "Validate (release) a result", fr: "Valider (publier) un résultat" },
      summary: {
        en: "Confirm a result so it is sent back to the doctor in Bahmni.",
        fr: "Confirmer un résultat pour qu'il soit renvoyé au médecin dans Bahmni."
      },
      body: [
        { type:"steps", items:[
          { en:"Go to <b>Validation</b>.",
            fr:"Allez dans <b>Validation</b>." },
          { en:"Check the result, then confirm (validate) it.",
            fr:"Vérifiez le résultat, puis confirmez-le (validez)." }
        ]},
        { type:"note",
          en:"Validating means “this result is correct and ready”. As soon as you validate, the result travels back to Bahmni automatically.",
          fr:"Valider signifie « ce résultat est correct et prêt ». Dès que vous validez, le résultat retourne automatiquement dans Bahmni." },
        { type:"warn",
          en:"The doctor sees nothing until you validate. If you only type the result but never validate, it stays hidden in the lab.",
          fr:"Le médecin ne voit rien tant que vous ne validez pas. Si vous saisissez le résultat sans jamais le valider, il reste caché dans le laboratoire." }
      ]
    },

    /* ---------------- LAB: where the doctor sees results ---------------- */
    {
      id: "lab-results-in-bahmni",
      category: "lab",
      group: "results",
      icon: "👁️",
      minutes: 1,
      tags: ["openelis","lab","result","bahmni","dashboard","doctor","back","return"],
      title: { en: "Where the doctor sees the result", fr: "Où le médecin voit le résultat" },
      summary: {
        en: "What happens after you validate — the result returns to Bahmni on its own.",
        fr: "Ce qui se passe après la validation — le résultat retourne seul dans Bahmni."
      },
      body: [
        { type:"p",
          en:"As soon as you <b>validate</b> a result in OpenELIS, it travels back to Bahmni automatically — you don't send anything.",
          fr:"Dès que vous <b>validez</b> un résultat dans OpenELIS, il retourne automatiquement dans Bahmni — vous n'envoyez rien." },
        { type:"p",
          en:"It appears in the <b>Lab Results</b> section of the patient's dashboard in Bahmni, where the doctor reads it. Your work is done.",
          fr:"Il apparaît dans la section <b>Lab Results</b> du tableau de bord du patient dans Bahmni, où le médecin le consulte. Votre travail est terminé." },
        { type:"tip",
          en:"Want the whole picture from order to result? Open the visual “The Lab Test Journey” guide in this Help Center.",
          fr:"Vous voulez la vue d'ensemble, de la demande au résultat ? Ouvrez le guide visuel « Le parcours d'un examen de laboratoire » dans ce Centre d'aide." }
      ]
    },

    /* ---------------- LAB: test not showing up ---------------- */
    {
      id: "lab-missing-order",
      category: "lab",
      group: "help",
      icon: "❓",
      minutes: 2,
      tags: ["openelis","lab","missing","not showing","order","problem","troubleshoot","sync","appear"],
      title: { en: "A test isn't showing up in OpenELIS", fr: "Une analyse n'apparaît pas dans OpenELIS" },
      summary: {
        en: "What to check when an ordered test doesn't appear.",
        fr: "Que vérifier quand une analyse prescrite n'apparaît pas."
      },
      body: [
        { type:"steps", items:[
          { en:"Wait a moment and refresh — orders usually arrive within seconds, but a slow connection can delay them.",
            fr:"Patientez un instant et rafraîchissez — les demandes arrivent généralement en quelques secondes, mais une connexion lente peut les retarder." },
          { en:"Check you searched the <b>right patient name</b>, exactly as written on the request.",
            fr:"Vérifiez que vous avez recherché le <b>bon nom de patient</b>, exactement comme écrit sur la demande." },
          { en:"Make sure the doctor actually <b>saved</b> the order in Bahmni (not just typed it).",
            fr:"Assurez-vous que le médecin a bien <b>enregistré</b> la demande dans Bahmni (et pas seulement saisie)." }
        ]},
        { type:"note",
          en:"If it still doesn't appear after a few minutes, it may be a sync problem — tell IT. Use the Message Helper to look up any exact message you saw.",
          fr:"Si elle n'apparaît toujours pas après quelques minutes, c'est peut-être un problème de synchronisation — prévenez l'IT. Utilisez l'Assistant de messages pour rechercher tout message exact vu à l'écran." }
      ]
    },

    /* ============================================================
       PHARMACY (Odoo)
       ============================================================ */

    /* ---------------- PHARMACY: open & log in ---------------- */
    {
      id: "pharmacy-open",
      category: "pharmacy",
      icon: "💊",
      minutes: 1,
      tags: ["pharmacy","odoo","open","login","dispense","medication","access","sign in"],
      title: { en: "Open the Pharmacy (Odoo) system", fr: "Ouvrir le système de pharmacie (Odoo)" },
      summary: {
        en: "How to open the pharmacy system from Bahmni and sign in.",
        fr: "Comment ouvrir le système de pharmacie depuis Bahmni et se connecter."
      },
      body: [
        { type:"steps", items:[
          { en:"On the Bahmni home page, click the <b>Pharmacy (Odoo)</b> tile.",
            fr:"Sur la page d'accueil de Bahmni, cliquez sur la tuile <b>Pharmacy (Odoo)</b>." },
          { en:"Odoo opens in a <b>new browser tab</b>, so Bahmni stays open behind it.",
            fr:"Odoo s'ouvre dans un <b>nouvel onglet</b>, Bahmni reste ouvert derrière." },
          { en:"Sign in with your pharmacy user name and password.",
            fr:"Connectez-vous avec votre nom d'utilisateur et mot de passe de pharmacie." }
        ]}
      ]
    },

    /* ---------------- PHARMACY: how a prescription arrives ---------------- */
    {
      id: "pharmacy-flow",
      category: "pharmacy",
      icon: "🔄",
      minutes: 1,
      tags: ["pharmacy","odoo","prescription","medication","bahmni","order","flow","sync","arrive"],
      title: { en: "How a prescription reaches the pharmacy", fr: "Comment une prescription arrive à la pharmacie" },
      summary: {
        en: "Medications ordered in Bahmni flow to Odoo automatically.",
        fr: "Les médicaments prescrits dans Bahmni arrivent automatiquement dans Odoo."
      },
      body: [
        { type:"p",
          en:"When a doctor adds medicines in Bahmni (the <b>Medications</b> part of the consultation) and saves, the prescription is sent to the pharmacy system (Odoo) <b>automatically</b>.",
          fr:"Quand un médecin ajoute des médicaments dans Bahmni (la partie <b>Medications</b> de la consultation) et enregistre, la prescription est envoyée au système de pharmacie (Odoo) <b>automatiquement</b>." },
        { type:"note",
          en:"If a prescription doesn't appear in Odoo, it is usually a sync problem for IT — not something to re-enter by hand.",
          fr:"Si une prescription n'apparaît pas dans Odoo, c'est généralement un problème de synchronisation pour l'IT — pas quelque chose à ressaisir à la main." }
      ]
    },

    /* ============================================================
       LINK CARDS — open a full standalone page in a new tab.
       These have a "link" (relative path under this help folder) and
       no "body". They show an "open in new tab" badge.
       ============================================================ */

    /* ---------------- TOOL: Message Helper ---------------- */
    {
      id: "message-helper",
      category: "tools",
      icon: "🛠️",
      link: "pages/bahmni-message-helper.html",
      badge: { en: "Tool ↗", fr: "Outil ↗" },
      tags: ["error","message","warning","troubleshoot","popup","red","help","meaning"],
      title: {
        en: "Message Helper",
        fr: "Assistant de messages"
      },
      summary: {
        en: "See a red error or on-screen message? Look it up here for a plain-language explanation and what to do next.",
        fr: "Un message rouge ou une erreur à l'écran ? Recherchez-le ici pour une explication claire et la marche à suivre."
      }
    },

    /* ---------------- LAB: Lab Test Journey (visual overview) ---------------- */
    {
      id: "lab-journey",
      category: "lab",
      group: "overview",
      icon: "🧪",
      link: "pages/lab-journey-guide.html",
      badge: { en: "Guide ↗", fr: "Guide ↗" },
      tags: ["lab","test","journey","order","result","openelis","flow","sample"],
      title: {
        en: "The Lab Test Journey",
        fr: "Le parcours d'un examen de laboratoire"
      },
      summary: {
        en: "A visual walkthrough of everything that happens from ordering a lab test to seeing the result.",
        fr: "Un parcours visuel de tout ce qui se passe, de la prescription d'un examen jusqu'au résultat."
      }
    },

    /* ---------------- DEEP DIVE: Error & Message Reference (IT/Admin) ---------------- */
    {
      id: "error-reference",
      category: "admin",
      icon: "📖",
      link: "pages/bahmni-error-reference.html",
      badge: { en: "IT / Admin ↗", fr: "IT / Admin ↗" },
      tags: ["error","reference","admin","it","technical","logs","troubleshoot","docker"],
      title: {
        en: "Error & Message Reference (IT / Admin)",
        fr: "Référence des erreurs et messages (IT / Admin)"
      },
      summary: {
        en: "The full technical catalogue of Bahmni errors seen at SJD — cause and fix — for the IT/admin person.",
        fr: "Le catalogue technique complet des erreurs Bahmni à SJD — cause et solution — pour la personne IT/admin."
      }
    }

  ]
};
