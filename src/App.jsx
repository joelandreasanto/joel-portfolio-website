import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import FamilyTree from './FamilyTree';
import EXTERNAL_GALLERY_VIDEOS from './assets/gallery/videos.json';
import GALLERY_MANIFEST from './assets/gallery/manifest.json';

// Games: isolated in their own folders and loaded on demand.
const GamesHub = lazy(() => import('./games/GamesHub.jsx'));
const TouristTrap = lazy(() => import('./tourist-trap/TouristTrap.jsx'));
const FormulaFrenzy = lazy(() => import('./formula-frenzy/FormulaFrenzy.jsx'));
const Chess3D = lazy(() => import('./chess-3d/Chess3D.jsx'));
const Wordy = lazy(() => import('./wordy/Wordy.jsx'));
const MountainMadness = lazy(() => import('./mountain-madness/MountainMadness.jsx'));
const Cobblecrest = lazy(() => import('./cobblecrest/Cobblecrest.jsx'));
const VolleyballTrainer = lazy(() => import('./volleyball-trainer/VolleyballTrainer.jsx'));

/* ============================================================================
   1. SELF-CONTAINED SVG ICON SET (Zero external icon dependencies)
   ============================================================================ */

const IconBase = ({ className = 'w-5 h-5', children, viewBox = '0 0 24 24' }) => (
  <svg
    viewBox={viewBox}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {children}
  </svg>
);

const Icons = {
  Home: (p) => (
    <IconBase {...p}>
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
    </IconBase>
  ),
  Briefcase: (p) => (
    <IconBase {...p}>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M3 12h18" />
    </IconBase>
  ),
  Camera: (p) => (
    <IconBase {...p}>
      <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a1 1 0 0 1 1-1z" />
      <circle cx="12" cy="14" r="3.5" />
    </IconBase>
  ),
  Code2: (p) => (
    <IconBase {...p}>
      <path d="M8 9l-4 3 4 3" />
      <path d="M16 9l4 3-4 3" />
      <path d="M14 5l-4 14" />
    </IconBase>
  ),
  Globe: (p) => (
    <IconBase {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a14 14 0 0 1 0 18" />
      <path d="M12 3a14 14 0 0 0 0 18" />
    </IconBase>
  ),
  User: (p) => (
    <IconBase {...p}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6" />
    </IconBase>
  ),
  Mail: (p) => (
    <IconBase {...p}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </IconBase>
  ),
  Box: (p) => (
    <IconBase {...p}>
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
      <path d="M12 12l8-4.5" />
      <path d="M12 12v9" />
      <path d="M12 12L4 7.5" />
    </IconBase>
  ),
  Menu: (p) => (
    <IconBase {...p}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </IconBase>
  ),
  X: (p) => (
    <IconBase {...p}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </IconBase>
  ),
  ArrowRight: (p) => (
    <IconBase {...p}>
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </IconBase>
  ),
  ChevronLeft: (p) => (
    <IconBase {...p}>
      <path d="M15 6l-6 6 6 6" />
    </IconBase>
  ),
  ChevronRight: (p) => (
    <IconBase {...p}>
      <path d="M9 6l6 6-6 6" />
    </IconBase>
  ),
  Shuffle: (p) => (
    <IconBase {...p}>
      <path d="M16 3h5v5" />
      <path d="M4 20L21 3" />
      <path d="M21 16v5h-5" />
      <path d="M15 15l6 6" />
      <path d="M4 4l5 5" />
    </IconBase>
  ),
  ExternalLink: (p) => (
    <IconBase {...p}>
      <path d="M14 5h5v5" />
      <path d="M10 14L19 5" />
      <path d="M19 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
    </IconBase>
  ),
  Printer: (p) => (
    <IconBase {...p}>
      <path d="M6 9V4h12v5" />
      <rect x="4" y="9" width="16" height="8" rx="2" />
      <path d="M7 14h10v6H7z" />
    </IconBase>
  ),
  Sparkles: (p) => (
    <IconBase {...p}>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" />
      <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
    </IconBase>
  ),
  Search: (p) => (
    <IconBase {...p}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.8-3.8" />
    </IconBase>
  ),
  Pin: (p) => (
    <IconBase {...p}>
      <path d="M12 17v5" />
      <path d="M8 4h8l-1 6 3 3H6l3-3-1-6z" />
    </IconBase>
  ),
  Play: (p) => (
    <IconBase {...p}>
      <polygon points="6,4 20,12 6,20" fill="currentColor" stroke="none" />
    </IconBase>
  ),
  Send: (p) => (
    <IconBase {...p}>
      <path d="M22 2L11 13" />
      <path d="M22 2l-7 20-4-9-9-4 20-7z" />
    </IconBase>
  ),
  Check: (p) => (
    <IconBase {...p}>
      <path d="M5 13l4 4L19 7" />
    </IconBase>
  ),
  Compass: (p) => (
    <IconBase {...p}>
      <circle cx="12" cy="12" r="9" />
      <polygon points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5" />
    </IconBase>
  ),
  Trophy: (p) => (
    <IconBase {...p}>
      <path d="M8 21h8" />
      <path d="M12 17v4" />
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" />
      <path d="M7 6H4v2a3 3 0 0 0 3 3" />
      <path d="M17 6h3v2a3 3 0 0 1-3 3" />
    </IconBase>
  ),
  Moon: (p) => (
    <IconBase {...p}>
      <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
    </IconBase>
  ),
  MapPin: (p) => (
    <IconBase {...p}>
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </IconBase>
  ),
  Dice: (p) => (
    <IconBase {...p}>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <circle cx="9" cy="9" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="15" cy="9" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="9" cy="15" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="15" cy="15" r="1.4" fill="currentColor" stroke="none" />
    </IconBase>
  ),
};

/* ============================================================================
   2. BILINGUAL CONTENT, VERIFIED CV DATA & EXACT TRAVEL DESTINATIONS
   ============================================================================ */

const TRANSLATIONS = {
  en: {
    nav: {
      home: 'Home',
      employers: 'For Employers',
      photography: 'Photo & Video',
      projects: 'Projects',
      travels: 'Travels',
      about: 'About Me',
      contact: 'Contact',
      games: 'Games',
      mode3d: '3D Park',
      mode2d: '2D Mode',
      returnPark: 'Return to 3D Park',
      aiGuide: 'AI Guide',
      impressum: 'Legal / Privacy',
      pinSidebar: 'Pin sidebar',
      unpinSidebar: 'Unpin sidebar',
      searchHint: 'Jump…',
    },
    home: {
      explore3d: 'Explore in 3D Park',
      gamesCta: 'Play Games',
      cards: [
        { id: 'employers', title: 'For Employers', sub: 'CV · Experience · Availability' },
        { id: 'photography', title: 'Photo & Video', sub: 'Drone · Alpine · Visuals' },
        { id: 'projects', title: 'Projects', sub: 'Website · Game · Study Work' },
        { id: 'travels', title: 'Travels', sub: 'Interactive 4K Globe' },
        { id: 'about', title: 'About Me', sub: 'Background · Interests' },
        { id: 'contact', title: 'Contact', sub: 'Inquiries · Links' },
      ],
    },
    employers: {
      tag: 'Career & Curriculum Vitae',
      roleMain: 'Computer Science Student · UZH & ETH Zurich',
      roleSub: 'Software Systems & Neuroinformatics',
      location: 'Zurich Area, Switzerland',
      availability: 'Open for a Summer 2027 internship (12-14 weeks, 100 %) and side jobs from January 2027 (20-30 % preferred)',
      viewCv: 'Preview / Print CV',
      contactBtn: 'Get in Touch',
      expTitle: 'Experience',
      projectTitle: 'University Project',
      eduTitle: 'Education',
      hackTitle: '2027 Hackathons',
      hackSub: 'Events I plan to join or have applied to, earliest first',
      hackBadge: 'Planned / Applied',
      skillsTitle: 'Skills & Languages',
      cvModalTitle: 'Curriculum Vitae · Joel Santo',
      printBtn: 'Print / Save PDF',
      privacyNote: 'Public web edition · Full contact details & references available on request',
      militaryTitle: 'Military Service',
      militaryEntry: 'Basic Military Training (Infantry, incl. 4 weeks of driver training), Swiss Armed Forces · 07/2020 - 11/2020',
      referencesTitle: 'References & Certificates',
      referencesText:
        'Employment references (UBS Switzerland AG, ETH Zurich, SVA Zürich, Schmiedewerk Stooss AG) and academic/language certificates (UZH Transcript, Matura, BM2, EFZ, Cambridge CAE, DELF B1) available on request.',
    },
    photography: {
      tag: 'Visual Archive',
      title: 'Photo & Drone Cinematography',
      subtitle: 'Automotive, aerial perspectives, alpine light, astrophotography, wildlife and quiet architectural frames.',
      filters: {
        all: 'All',
        automotive: 'Automotive',
        drone: 'Drone',
        landscape: 'Landscape',
        urban: 'Urban & Minimal',
        astro: 'Astro',
        life: 'Life & Wildlife',
      },
      bookCta: 'Inquire for Photo / Drone Shoot',
      mediaNote: 'Curated preview, more photos and clips coming soon.',
    },
    projects: {
      tag: 'Builds & Study Work',
      title: 'Projects',
      subtitle: 'Personal builds, study work and ideas, each with a clear note on how it was made.',
      viewGithub: 'GitHub Profile',
      openLabel: 'Open',
      howLabel: 'How it was made',
      statusLabels: { live: 'Live', beta: 'Beta', academic: 'Study Project', concept: 'Idea' },
    },
    travels: {
      tag: 'Interactive 3D Earth',
      title: 'Travels & Horizons',
      subtitle: 'Click directly on any highlighted country to inspect notes · Drag to rotate · Scroll or pinch to zoom.',
      countriesLabel: 'Countries & Regions',
      continentsLabel: 'Continents',
      homeLabel: 'Home Base',
      moonScaleReal: 'Moon: True Scale (1:60)',
      moonScaleClose: 'Moon: Scenic Orbit',
      autoRotateOn: 'Spin: On',
      autoRotateOff: 'Spin: Off',
      loadingMap: 'Upgrading 4K borders…',
    },
    about: {
      tag: 'About Me',
      title: 'Joel Santo',
      subtitle: 'Computer Science Student · Photo & Drone · Travel',
      bio: [
        "I'm Joel, a second-year Computer Science student at the University of Zurich, also enrolled at ETH Zurich, with a major in Software Systems and a minor in Neuroinformatics.",
        'I came to computer science the long way: a commercial apprenticeship in an industrial company, the adult Matura, and jobs at SVA Zürich, at the ETH insect collection and at UBS during the Credit Suisse integration. That taught me how real business processes work and how to stay calm when a lot is at stake.',
        'Today I am most interested in full-stack and frontend work, cybersecurity and AI. This website is where I try out ideas: concepts, design and rules come from me, and I build them together with AI coding tools.',
        'Away from the screen I play badminton several times a week, plus volleyball and tennis. I play chess, hike in the Alps, shoot photos and drone footage, and listen to a lot of music, mostly progressive rock and metal.',
      ],
      currentlyTitle: 'Currently',
      currentlyItems: [
        'BSc Informatics (Software Systems & Neuroinformatics) at UZH, also enrolled at ETH Zurich since 09/2026',
        'Looking for a Summer 2027 internship and a side job from January 2027',
        'Planning to join hackathons in 2027 (iQuHACK, Hack Winterthur, START Hack)',
        'Building this website and the Tourist Trap game with AI coding tools',
      ],
      interestsTitle: 'Interests',
      interests: [
        'Badminton',
        'Volleyball',
        'Tennis',
        'Chess',
        'Photography & Videography',
        'Alpine Hiking',
        'Music',
        'Travel',
        'Houseplants',
      ],
      photoHint: 'Place profile.png in public/media/profile.png',
    },
    contact: {
      tag: 'Get in Touch',
      title: 'Contact',
      subtitle: 'Recruiting, software collaboration, or photo & drone inquiries.',
      topics: { general: 'General Inquiry', career: 'Career / Internship', photo: 'Photo & Drone' },
      nameLabel: 'Name',
      namePlaceholder: 'Your name',
      emailLabel: 'Email',
      emailPlaceholder: 'you@example.com',
      messageLabel: 'Message',
      messagePlaceholder: 'How can I help you?',
      sendBtn: 'Send Message',
      sentTitle: 'Message Prepared',
      sentBody: 'Thanks for reaching out! Email forwarding is being finalized, so feel free to also email hello@joelsanto.ch directly.',
      sendAnother: 'Write Another Message',
      directTitle: 'Direct Channels',
      directNote: 'Based in the Zurich area (Switzerland). Usually responds within 24–48 hours.',
    },
    park: {
      controlsHint: 'Click/Tap ground to walk · WASD / Arrows · Drag to orbit · Scroll/Pinch zoom',
      enterPrompt: 'Enter',
      pressE: 'Enter or Click',
      minimapTitle: 'Park Map',
      exit3d: 'Exit 3D',
      camFlat: 'Flat',
      camExplorer: 'Explorer',
      camBird: "Bird's Eye",
      camPitchLabel: 'Angle',
      buildings: {
        employers: 'University Hall · Employers',
        photography: 'Glass Photo Studio · Photo & Video',
        projects: 'Maker Tech Lab · Projects',
        travels: 'Airport Terminal · Travels',
        contact: 'Post Pavilion · Contact',
        about: 'JS Monument · About Me',
      },
      shortNames: {
        employers: 'Employers',
        photography: 'Photo & Video',
        projects: 'Projects',
        travels: 'Travels',
        contact: 'Contact',
        about: 'About Me',
      },
    },
    cmd: {
      placeholder: 'Search pages or actions…',
      pagesGroup: 'Pages',
      actionsGroup: 'Actions',
      toggle3d: 'Toggle 3D Park Mode',
      openCv: 'Open Printable CV',
      toggleLang: 'Switch Language (EN / DE)',
      openAi: 'Open AI Guide',
      empty: 'No matching commands.',
    },
    ai: {
      title: 'Portfolio Guide',
      subtitle: 'Quick assistant for joelsanto.ch',
      greeting: 'Hi! Ask me about Joel’s CS background, 2027 internship availability, projects, travels, or jump straight to a section.',
      placeholder: 'Ask about CV, skills, travels…',
      chips: ['CV & Experience', '2027 Hackathons', 'Open 3D Park', 'Contact Joel'],
    },
    impressum: {
      title: 'Legal & Privacy Notice (Switzerland)',
      operator: 'Responsible for content: Joel Santo, Zurich Area, Switzerland (hello@joelsanto.ch).',
      privacy:
        'No tracking cookies, ad pixels or analytics. The site is hosted on Vercel, which keeps standard server logs (for example IP address and time of access). The 3D library, map data and the moon texture load from public CDNs (cdnjs, jsDelivr, unpkg, GitHub), which also see your IP address. Tourist Trap stores settings and saved games only in your browser. Online rooms use Google Firebase (anonymous sign-in, database in the EU) to sync the room: nickname, game moves and chat messages of that room.',
      credits:
        'Credits: concept, design direction, content and photos by Joel Santo. The code of this website and of Tourist Trap was written with AI coding tools (mainly Claude by Anthropic, also Gemini by Google), with Joel directing, reviewing and testing. Open-source parts: React, Vite, Tailwind CSS, Three.js (MIT), world-atlas / Natural Earth map data (public domain), moon texture from the Three.js examples.',
      copyright: 'Texts and photos © Joel Santo.',
    },
  },
  de: {
    nav: {
      home: 'Start',
      employers: 'Für Arbeitgeber',
      photography: 'Foto & Video',
      projects: 'Projekte',
      travels: 'Reisen',
      about: 'Über mich',
      contact: 'Kontakt',
      games: 'Spiele',
      mode3d: '3D Park',
      mode2d: '2D Modus',
      returnPark: 'Zurück zum 3D Park',
      aiGuide: 'KI-Guide',
      impressum: 'Impressum & Datenschutz',
      pinSidebar: 'Leiste anheften',
      unpinSidebar: 'Leiste lösen',
      searchHint: 'Suche…',
    },
    home: {
      explore3d: 'Im 3D-Park erkunden',
      gamesCta: 'Spiele öffnen',
      cards: [
        { id: 'employers', title: 'Für Arbeitgeber', sub: 'Lebenslauf · Erfahrung · Verfügbarkeit' },
        { id: 'photography', title: 'Foto & Video', sub: 'Drohne · Alpen · Visuelles' },
        { id: 'projects', title: 'Projekte', sub: 'Website · Spiel · Studium' },
        { id: 'travels', title: 'Reisen', sub: 'Interaktiver 4K-Globus' },
        { id: 'about', title: 'Über mich', sub: 'Hintergrund · Interessen' },
        { id: 'contact', title: 'Kontakt', sub: 'Anfragen · Profile' },
      ],
    },
    employers: {
      tag: 'Karriere & Lebenslauf',
      roleMain: 'Informatikstudent · UZH & ETH Zürich',
      roleSub: 'Softwaresysteme & Neuroinformatik',
      location: 'Region Zürich, Schweiz',
      availability: 'Offen für ein Sommerpraktikum 2027 (12-14 Wochen, 100 %) und Nebenjobs ab Januar 2027 (am liebsten 20-30 %)',
      viewCv: 'Lebenslauf / PDF',
      contactBtn: 'Kontakt aufnehmen',
      expTitle: 'Berufserfahrung',
      projectTitle: 'Studienprojekt',
      eduTitle: 'Aus- & Weiterbildung',
      hackTitle: 'Hackathons 2027',
      hackSub: 'Events, an denen ich teilnehmen möchte oder für die ich mich beworben habe, frühester zuerst',
      hackBadge: 'Geplant / Beworben',
      skillsTitle: 'Kompetenzen & Sprachen',
      cvModalTitle: 'Lebenslauf · Joel Santo',
      printBtn: 'Drucken / Als PDF speichern',
      privacyNote: 'Öffentliche Web-Version · Vollständige Kontaktdaten & Arbeitszeugnisse auf Anfrage',
      militaryTitle: 'Militärdienst',
      militaryEntry: 'Rekrutenschule (Infanterist, inkl. 4 Wochen Fahrausbildung), Schweizer Armee · 07/2020 - 11/2020',
      referencesTitle: 'Beilagen & Zeugnisse',
      referencesText:
        'Arbeitszeugnisse (UBS Switzerland AG, ETH Zürich, SVA Zürich, Schmiedewerk Stooss AG) sowie Diplome & Nachweise (UZH Leistungsausweis, Matura, BM2, EFZ, Cambridge CAE, DELF B1) auf Anfrage.',
    },
    photography: {
      tag: 'Visuelles Archiv',
      title: 'Foto & Drohnen-Videografie',
      subtitle: 'Autos, Luftaufnahmen, alpines Licht, Astrofotografie, Tierwelt und minimalistische Architektur.',
      filters: {
        all: 'Alle',
        automotive: 'Autos',
        drone: 'Drohne',
        landscape: 'Landschaft',
        urban: 'Urban & Minimal',
        astro: 'Astro',
        life: 'Tiere & Leben',
      },
      bookCta: 'Foto- / Drohnen-Anfrage senden',
      mediaNote: 'Kuratierte Vorschau, weitere Fotos und Clips folgen.',
    },
    projects: {
      tag: 'Eigene Projekte & Studium',
      title: 'Projekte',
      subtitle: 'Eigene Projekte, Studienarbeiten und Ideen, jeweils mit klarer Angabe, wie sie entstanden sind.',
      viewGithub: 'GitHub-Profil',
      openLabel: 'Öffnen',
      howLabel: 'So entstanden',
      statusLabels: { live: 'Live', beta: 'Beta', academic: 'Studienprojekt', concept: 'Idee' },
    },
    travels: {
      tag: 'Interaktive 3D-Erde',
      title: 'Reisen & Horizonte',
      subtitle: 'Klicke direkt auf ein markiertes Land für Details · Ziehen zum Drehen · Scrollen oder Pinch zum Zoomen.',
      countriesLabel: 'Länder & Regionen',
      continentsLabel: 'Kontinente',
      homeLabel: 'Heimat',
      moonScaleReal: 'Mond: Echter Massstab (1:60)',
      moonScaleClose: 'Mond: Nahansicht',
      autoRotateOn: 'Rotation: Ein',
      autoRotateOff: 'Rotation: Aus',
      loadingMap: 'Lade 4K-Ländergrenzen…',
    },
    about: {
      tag: 'Über mich',
      title: 'Joel Santo',
      subtitle: 'Informatikstudent · Foto & Drohne · Reisen',
      bio: [
        'Ich bin Joel, Informatikstudent im 2. Studienjahr an der Universität Zürich und zusätzlich an der ETH Zürich eingeschrieben, mit Major Softwaresysteme und Minor Neuroinformatik.',
        'Zur Informatik bin ich auf Umwegen gekommen: über eine kaufmännische Lehre in einem Industriebetrieb, die Erwachsenenmatura und Stellen bei der SVA Zürich, in der Insektensammlung der ETH und bei der UBS während der Credit-Suisse-Integration. Dabei habe ich gelernt, wie echte Geschäftsprozesse funktionieren und wie man ruhig bleibt, wenn viel auf dem Spiel steht.',
        'Heute interessieren mich vor allem Full-Stack- und Frontend-Entwicklung, Cybersecurity und KI. Diese Website ist mein Experimentierfeld: Konzepte, Design und Spielregeln kommen von mir, gebaut wird alles zusammen mit KI-Coding-Tools.',
        'Neben dem Bildschirm spiele ich mehrmals pro Woche Badminton, dazu Volleyball und Tennis. Ich spiele Schach, bin gerne in den Bergen unterwegs, fotografiere und filme mit der Drohne und höre viel Musik, am liebsten Prog Rock und Prog Metal.',
      ],
      currentlyTitle: 'Aktuell',
      currentlyItems: [
        'BSc Informatik (Softwaresysteme & Neuroinformatik) an der UZH, seit 09/2026 zusätzlich an der ETH Zürich',
        'Auf der Suche nach einem Sommerpraktikum 2027 und einem Nebenjob ab Januar 2027',
        'Geplante Hackathons 2027 (iQuHACK, Hack Winterthur, START Hack)',
        'Arbeit an dieser Website und am Spiel Tourist Trap, gebaut mit KI-Coding-Tools',
      ],
      interestsTitle: 'Interessen',
      interests: [
        'Badminton',
        'Volleyball',
        'Tennis',
        'Schach',
        'Foto- & Videografie',
        'Bergwandern',
        'Musik',
        'Reisen',
        'Zimmerpflanzen',
      ],
      photoHint: 'Lege profile.png unter public/media/profile.png ab',
    },
    contact: {
      tag: 'Nachricht senden',
      title: 'Kontakt',
      subtitle: 'Für Recruiting, Software-Zusammenarbeit oder Foto- & Drohnenprojekte.',
      topics: { general: 'Allgemeine Anfrage', career: 'Karriere / Praktikum', photo: 'Foto & Drohne' },
      nameLabel: 'Name',
      namePlaceholder: 'Ihr Name',
      emailLabel: 'E-Mail',
      emailPlaceholder: 'name@beispiel.ch',
      messageLabel: 'Nachricht',
      messagePlaceholder: 'Wie kann ich Ihnen weiterhelfen?',
      sendBtn: 'Nachricht senden',
      sentTitle: 'Nachricht bereitgestellt',
      sentBody: 'Vielen Dank für Ihre Nachricht! Die automatische Weiterleitung wird aktuell eingerichtet, schreiben Sie gerne auch direkt an hello@joelsanto.ch.',
      sendAnother: 'Weitere Nachricht schreiben',
      directTitle: 'Direkte Kanäle',
      directNote: 'Standort Region Zürich (Schweiz). Antwort in der Regel innerhalb von 24–48 Stunden.',
    },
    park: {
      controlsHint: 'Boden klicken/tippen zum Laufen · WASD / Pfeile · Ziehen für Kamera · Scroll/Pinch Zoom',
      enterPrompt: 'Betreten',
      pressE: 'Enter oder Klicken',
      minimapTitle: 'Park-Karte',
      exit3d: '3D beenden',
      camFlat: 'Flach',
      camExplorer: 'Explorer',
      camBird: 'Vogelperspektive',
      camPitchLabel: 'Winkel',
      buildings: {
        employers: 'Uni-Halle · Arbeitgeber',
        photography: 'Glas-Fotostudio · Foto & Video',
        projects: 'Maker Tech Lab · Projekte',
        travels: 'Flughafen-Terminal · Reisen',
        contact: 'Post-Pavillon · Kontakt',
        about: 'JS-Monument · Über mich',
      },
      shortNames: {
        employers: 'Arbeitgeber',
        photography: 'Foto & Video',
        projects: 'Projekte',
        travels: 'Reisen',
        contact: 'Kontakt',
        about: 'Über mich',
      },
    },
    cmd: {
      placeholder: 'Seiten oder Aktionen suchen…',
      pagesGroup: 'Seiten',
      actionsGroup: 'Aktionen',
      toggle3d: '3D-Park umschalten',
      openCv: 'Druckbaren Lebenslauf öffnen',
      toggleLang: 'Sprache wechseln (EN / DE)',
      openAi: 'KI-Guide öffnen',
      empty: 'Keine passenden Befehle.',
    },
    ai: {
      title: 'Portfolio-Guide',
      subtitle: 'Schnell-Assistent für joelsanto.ch',
      greeting: 'Hallo! Frag mich nach Joels Informatik-Hintergrund, Praktikum 2027, Projekten oder Reisen, oder spring direkt zu einer Seite.',
      placeholder: 'Frage zu CV, Skills, Reisen…',
      chips: ['CV & Erfahrung', 'Hackathons 2027', '3D Park öffnen', 'Kontakt'],
    },
    impressum: {
      title: 'Impressum & Datenschutz (Schweiz)',
      operator: 'Verantwortlich für den Inhalt: Joel Santo, Region Zürich, Schweiz (hello@joelsanto.ch).',
      privacy:
        'Keine Tracking-Cookies, Werbe-Pixel oder Analytics. Die Website läuft auf Vercel, das übliche Server-Logs führt (zum Beispiel IP-Adresse und Zeitpunkt des Zugriffs). Die 3D-Bibliothek, Kartendaten und die Mondtextur werden von öffentlichen CDNs geladen (cdnjs, jsDelivr, unpkg, GitHub), die dabei ebenfalls die IP-Adresse sehen. Tourist Trap speichert Einstellungen und Spielstände nur im eigenen Browser. Online-Räume nutzen Google Firebase (anonyme Anmeldung, Datenbank in der EU), um den Raum zu synchronisieren: Spitzname, Spielzüge und Chatnachrichten dieses Raums.',
      credits:
        'Credits: Konzept, Designvorgaben, Inhalte und Fotos von Joel Santo. Der Code dieser Website und von Tourist Trap entstand mit KI-Coding-Tools (vor allem Claude von Anthropic, dazu Gemini von Google), unter Joels Anleitung, Prüfung und Tests. Open-Source-Bausteine: React, Vite, Tailwind CSS, Three.js (MIT), world-atlas / Natural-Earth-Kartendaten (gemeinfrei), Mondtextur aus den Three.js-Beispielen.',
      copyright: 'Texte und Fotos © Joel Santo.',
    },
  },
};

const EMPLOYER_DATA = {
  summary: {
    en: 'Second-year Computer Science student at UZH, also enrolled at ETH Zurich. Swiss commercial apprenticeship (Kaufmann EFZ), economics BM2 and practical experience at UBS, ETH Zurich and SVA Zürich. Ramps up quickly in unfamiliar problems and brings calm, structured work habits from regulated environments.',
    de: 'Informatikstudent im 2. Studienjahr an der UZH, zusätzlich eingeschrieben an der ETH Zürich. Kaufmännische Grundbildung (Kaufmann EFZ), Wirtschafts-BM2 sowie Praxiserfahrung bei der UBS, der ETH Zürich und der SVA Zürich. Arbeitet sich rasch in neue Problemstellungen ein und bringt eine ruhige, strukturierte Arbeitsweise aus regulierten Umfeldern mit.',
  },
  education: [
    {
      institution: 'University of Zurich (UZH) & ETH Zurich',
      period: '09/2025 - Present',
      degree: {
        en: 'BSc Informatics, Major Software Systems, Minor Neuroinformatics (exp. Summer 2028)',
        de: 'BSc Informatik, Major Softwaresysteme, Minor Neuroinformatik (vorauss. Sommer 2028)',
      },
      details: {
        en: 'Core coursework: Software Construction, Algorithms & Data Structures (C++), Computer Networks & Distributed Systems, Theoretical Computer Science. ETH Zurich (since 09/2026): Introduction to Neuroinformatics, Neuromorphic Engineering I. Spring 2027: Software Engineering (+ Lab), Database Systems, Introduction to AI.',
        de: 'Kernmodule: Software Construction, Algorithmen & Datenstrukturen (C++), Computernetzwerke & Verteilte Systeme, Theoretische Informatik. ETH Zürich (seit 09/2026): Introduction to Neuroinformatics, Neuromorphic Engineering I. FS 2027: Software Engineering (+ Lab), Datenbanksysteme, Introduction to AI.',
      },
    },
    {
      institution: 'Kantonale Maturitätsschule für Erwachsene (KME), Zürich',
      period: '08/2022 - 07/2024',
      degree: {
        en: 'Swiss Matura, focus Physics & Applied Mathematics',
        de: 'Gymnasiale Maturität, Schwerpunkt Physik & Anwendung der Mathematik',
      },
      details: { en: '', de: '' },
    },
    {
      institution: 'KV Zürich Business School',
      period: '08/2019 - 07/2020',
      degree: {
        en: 'Federal Vocational Baccalaureate (BM2), Economics',
        de: 'Berufsmaturität (BM2), Ausrichtung Wirtschaft',
      },
      details: { en: '', de: '' },
    },
  ],
  experience: [
    {
      org: 'UBS Switzerland AG, Zürich',
      period: '10/2024 - 08/2025',
      role: {
        en: 'Client Manager Private Clients (Credit Suisse Integration, 100 %)',
        de: 'Client Manager Private Clients (Credit Suisse Integration, 100 %)',
      },
      bullets: {
        en: [
          'Client advisory by phone and in branches, plus cross-team interface coordination during the Credit Suisse to UBS migration.',
          'Resolved complex operational cases under strict quality, risk and compliance standards and supported the onboarding of new team members.',
        ],
        de: [
          'Kundenbetreuung (Telefon & Filialen) und Schnittstellenarbeit während der Credit-Suisse-Migration.',
          'Lösung komplexer Prozessfälle unter hohen Qualitäts-, Risiko- und Compliance-Standards sowie Unterstützung beim Onboarding neuer Teammitglieder.',
        ],
      },
    },
    {
      org: 'ETH Zürich, Entomological Collection',
      period: '03-06/2021 & 02-05/2022',
      role: {
        en: 'Digitization & 3D Imaging Assistant (Civil Service)',
        de: 'Digitalisierung & 3D-Imaging (Zivildienst)',
      },
      bullets: {
        en: [
          '2021 & 2022: Operated imaging stations, transcribed, validated and georeferenced historical specimen data in a research database.',
          '2022: Set up and operated the DISC3D optical 3D scanner to generate 3D specimen models.',
        ],
        de: [
          '2021 & 2022: Fotodokumentation, strukturierte Datenbankerfassung, Qualitätsprüfung und Georeferenzierung historischer Sammlungsdaten.',
          '2022: Aufbau und Betrieb des optischen 3D-Scanners DISC3D sowie Erstellung von 3D-Modellen.',
        ],
      },
    },
    {
      org: 'SVA Zürich (via Job Impuls AG)',
      period: '10/2021 - 02/2022',
      role: {
        en: 'Claims Processing Clerk, Income Supplements (100 %, temporary)',
        de: 'Sachbearbeiter Zusatzleistungen (100 %, befristet)',
      },
      bullets: {
        en: ['Analyzed, verified and processed statutory benefit claims under strict legal guidelines.'],
        de: ['Prüfung, Analyse und präzise Abwicklung von Neuanträgen unter strengen gesetzlichen Vorgaben.'],
      },
    },
    {
      org: 'Schmiedewerk Stooss AG, Hedingen',
      period: '08/2015 - 07/2019',
      role: {
        en: 'Commercial Apprentice (Kaufmann EFZ, E-Profil, MEM) & Pre-Apprenticeship',
        de: 'Lehre Kaufmann EFZ (E-Profil, MEM) & Vorpraktikum',
      },
      bullets: {
        en: [
          'Three-year commercial apprenticeship (after a 1-year pre-apprenticeship) across Sales, Accounting, Logistics, Archive and Reception in an international industrial company.',
          'Daily order management, master-data maintenance and hands-on experience with SAP Business One.',
        ],
        de: [
          'Dreijährige Grundbildung (nach 1-jährigem Vorpraktikum) in Verkauf, Buchhaltung, Logistik, Archiv und Empfang in einem international tätigen Industriebetrieb.',
          'Tägliche Auftrags- und Stammdatenpflege sowie Praxiserfahrung mit SAP Business One.',
        ],
      },
    },
  ],
  project: {
    org: 'University of Zurich (UZH)',
    period: '09/2026 - 12/2026',
    role: {
      en: 'Software Construction: Team Project (3-Person Team)',
      de: 'Software Construction: Teamprojekt (3er-Team)',
    },
    bullets: {
      en: ['Coordinated a 3-person student team and managed GitLab repository setup, branching and merge workflows across semester assignments.'],
      de: ['Koordination eines 3er-Teams sowie Einrichtung und Verwaltung von GitLab-Repository, Branching und Merge-Workflows über die Semesteraufgaben hinweg.'],
    },
  },
  hackathons: [
    {
      date: 'Jan 2027',
      name: 'MIT iQuHACK / Global Game Jam',
      location: 'Online / ETH Zürich',
      focus: { en: 'Quantum computing challenges or a 48-hour game jam', de: 'Quantencomputing-Challenges oder ein 48-Stunden-Game-Jam' },
    },
    {
      date: '12-14 Feb 2027',
      name: 'Hack Winterthur',
      location: 'ZHAW Winterthur',
      focus: { en: '48-hour challenges from Swiss companies', de: '48-Stunden-Challenges von Schweizer Firmen' },
    },
    {
      date: '8-12 Mar 2027',
      name: 'Snakemake Workshop & Hackathon',
      location: 'PSI, Villigen',
      focus: { en: 'Scientific workflow tooling (Python)', de: 'Wissenschaftliche Workflow-Tools (Python)' },
    },
    {
      date: '17-19 Mar 2027',
      name: 'START Hack',
      location: 'St. Gallen',
      focus: { en: '36-hour student hackathon with company cases', de: '36-Stunden-Studentenhackathon mit Firmen-Cases' },
    },
  ],
  skills: [
    {
      group: { en: 'Programming', de: 'Programmierung' },
      items: { en: ['Python (primary)', 'C++ (basic coursework)'], de: ['Python (Schwerpunkt)', 'C++ (Grundlagen im Studium)'] },
    },
    {
      group: { en: 'CS Concepts', de: 'Informatik-Grundlagen' },
      items: {
        en: ['OOP', 'Algorithms & Data Structures', 'Networking (TCP/IP)', 'Testing & Debugging'],
        de: ['OOP', 'Algorithmen & Datenstrukturen', 'Netzwerke (TCP/IP)', 'Testing & Debugging'],
      },
    },
    {
      group: { en: 'Tools & Systems', de: 'Tools & Systeme' },
      items: {
        en: ['Git & GitLab', 'VS Code', 'SAP Business One', 'MS 365', 'Adobe Lightroom / Photoshop / Premiere Pro'],
        de: ['Git & GitLab', 'VS Code', 'SAP Business One', 'MS 365', 'Adobe Lightroom / Photoshop / Premiere Pro'],
      },
    },
    {
      group: { en: 'Languages', de: 'Sprachen' },
      items: {
        en: ['German (native)', 'English (fluent, C2)', 'French (B1-B2)', 'Italian (A2)'],
        de: ['Deutsch (Muttersprache)', 'Englisch (verhandlungssicher, C2)', 'Französisch (B1-B2)', 'Italienisch (A2)'],
      },
    },
  ],
};

const PROJECTS_DATA = [
  {
    id: 'portfolio-3d',
    status: 'live',
    title: 'joelsanto.ch: Portfolio, 3D Park & Globe',
    stack: ['React', 'Three.js', 'Tailwind CSS', 'Vercel'],
    desc: {
      en: 'This bilingual website, with a walkable 3D park, an interactive Earth globe of my travels and a printable CV.',
      de: 'Diese zweisprachige Website mit begehbarem 3D-Park, interaktivem Globus meiner Reisen und druckbarem Lebenslauf.',
    },
    how: {
      en: 'Concept, design direction and content by me. The code was written with AI coding tools (Claude, Gemini), which I directed, reviewed and tested.',
      de: 'Konzept, Designvorgaben und Inhalte von mir. Der Code entstand mit KI-Coding-Tools (Claude, Gemini), die ich angeleitet, geprüft und getestet habe.',
    },
    link: 'https://github.com/joelandreasanto/joel-portfolio-website',
    open: null,
  },
  {
    id: 'tourist-trap',
    status: 'beta',
    title: 'Tourist Trap: World-Travel Board Game',
    stack: ['JavaScript', 'Three.js', 'Firebase', 'Web Audio'],
    desc: {
      en: 'A trading board game set on a world map of landmarks. Play solo against bots, pass-and-play, or in private online rooms, on a 3D world table or a 2D board.',
      de: 'Ein Handels-Brettspiel auf einer Weltkarte voller Sehenswürdigkeiten. Solo gegen Bots, lokal zu mehreren oder in privaten Online-Räumen, auf einem 3D-Welttisch oder einem 2D-Brett.',
    },
    how: {
      en: 'Game design, rules, economy and art direction by me. The code was written with AI coding tools (mainly Claude), which I directed, reviewed and play-tested.',
      de: 'Spieldesign, Regeln, Ökonomie und Art Direction von mir. Der Code entstand mit KI-Coding-Tools (vor allem Claude), die ich angeleitet, geprüft und getestet habe.',
    },
    link: 'https://github.com/joelandreasanto/joel-portfolio-website',
    open: '#tourist-trap',
  },
  {
    id: 'uzh-swc',
    status: 'academic',
    title: 'Software Construction Team Project (UZH)',
    stack: ['Python', 'Git & GitLab'],
    desc: {
      en: 'Semester assignments of the Software Construction course, solved in a 3-person student team.',
      de: 'Semesteraufgaben im Modul Software Construction, gelöst in einem 3er-Studierendenteam.',
    },
    how: {
      en: 'My part: coordinating the team and setting up the GitLab repository, branching and merge-request workflow.',
      de: 'Mein Anteil: Koordination des Teams sowie Einrichtung von GitLab-Repository, Branching und Merge-Request-Workflow.',
    },
    link: null,
    open: null,
  },
  {
    id: 'braingain-concept',
    status: 'concept',
    title: 'Braingain: Daily Puzzle Collection',
    stack: ['Mobile', 'Puzzles'],
    desc: {
      en: 'Idea for a mobile collection of daily puzzles (word, Sudoku and logic riddles) with shared XP, weekly leagues, friend boards and streaks.',
      de: 'Idee für eine mobile Sammlung täglicher Rätsel (Wort, Sudoku und Logik) mit gemeinsamem XP, Wochenligen, Freundes-Ranglisten und Streaks.',
    },
    how: {
      en: 'Concept stage, nothing built yet.',
      de: 'Konzeptphase, noch nichts gebaut.',
    },
    link: null,
    open: null,
  },
];

const GALLERY_ITEMS = [
  {
    id: 'p1',
    cat: 'drone',
    title: { en: 'Alpine Ridge at First Light', de: 'Alpiner Grat im ersten Licht' },
    loc: 'Switzerland',
    specs: 'Aerial · 24mm · f/2.8',
    grad: 'from-[#1B3A4B] via-[#1E2E3A] to-[#131820]',
  },
  {
    id: 'p2',
    cat: 'landscape',
    title: { en: 'Atlantic Mist over Madeira', de: 'Atlantiknebel über Madeira' },
    loc: 'Madeira, PT',
    specs: 'Stills · 50mm · ISO 100',
    grad: 'from-[#163832] via-[#1C2A30] to-[#131820]',
  },
  {
    id: 'p3',
    cat: 'drone',
    title: { en: 'Volcanic Coastline Top-Down', de: 'Vulkanische Küste aus der Vogelperspektive' },
    loc: 'Indonesia',
    specs: 'Aerial · 4K 60fps · ND16',
    grad: 'from-[#12403F] via-[#1A2934] to-[#12161E]',
  },
  {
    id: 'p4',
    cat: 'urban',
    title: { en: 'Evening Symmetry in Zurich', de: 'Abendliche Symmetrie in Zürich' },
    loc: 'Zürich, CH',
    specs: 'Architecture · 35mm · f/4',
    grad: 'from-[#222B3A] via-[#1C222D] to-[#14171D]',
  },
  {
    id: 'p5',
    cat: 'landscape',
    title: { en: 'Crater Lake Horizon', de: 'Kratersee am Horizont' },
    loc: 'Azores, PT',
    specs: 'Landscape · 28mm · Blue Hour',
    grad: 'from-[#183344] via-[#1D2836] to-[#12161E]',
  },
  {
    id: 'p6',
    cat: 'urban',
    title: { en: 'Glass & Horizon', de: 'Glas & Horizont' },
    loc: 'Singapore',
    specs: 'Minimal · 70mm · Twilight',
    grad: 'from-[#1A383B] via-[#1F2533] to-[#14171E]',
  },
];

/* Exact User-Confirmed Visited List (27 entries across 5 continents — ZERO unvisited countries) */
const TRAVEL_DESTINATIONS = [
  { id: 'ch', iso: '756', name: { en: 'Switzerland', de: 'Schweiz' }, region: 'Europe', lat: 46.818, lng: 8.227, isHome: true, note: { en: 'Home base: Zurich.', de: 'Heimat: Zürich.' } },
  { id: 'de', iso: '276', name: { en: 'Germany', de: 'Deutschland' }, region: 'Europe', lat: 51.165, lng: 10.451, note: { en: 'Neighboring country across the northern border.', de: 'Nachbarland im Norden.' } },
  { id: 'at', iso: '040', name: { en: 'Austria', de: 'Österreich' }, region: 'Europe', lat: 47.516, lng: 14.55, note: { en: 'Alpine valleys and eastern neighbor.', de: 'Alpentäler und östlicher Nachbar.' } },
  { id: 'li', iso: '438', name: { en: 'Liechtenstein', de: 'Liechtenstein' }, region: 'Europe', lat: 47.166, lng: 9.555, isMicro: true, note: { en: 'Alpine principality along the Rhine.', de: 'Fürstentum direkt am Rhein.' } },
  { id: 'fr', iso: '250', name: { en: 'France', de: 'Frankreich' }, region: 'Europe', lat: 46.227, lng: 2.213, note: { en: 'Coastlines, cities, and French-speaking regions.', de: 'Küsten, Städte und französische Regionen.' } },
  { id: 'mc', iso: '492', name: { en: 'Monaco', de: 'Monaco' }, region: 'Europe', lat: 43.738, lng: 7.424, isMicro: true, note: { en: 'Mediterranean harbor and coastal cliffs.', de: 'Mittelmeerhafen und steile Küste.' } },
  { id: 'it', iso: '380', name: { en: 'Italy', de: 'Italien' }, region: 'Europe', lat: 42.833, lng: 12.833, note: { en: 'Mediterranean coast and historic towns.', de: 'Mittelmeer und historische Städte.' } },
  { id: 'va', iso: '336', name: { en: 'Vatican City', de: 'Vatikanstadt' }, region: 'Europe', lat: 41.903, lng: 12.453, isMicro: true, note: { en: 'Historic architecture and art collections.', de: 'Historische Architektur und Kunstsammlungen.' } },
  { id: 'es', iso: '724', name: { en: 'Spain', de: 'Spanien' }, region: 'Europe', lat: 40.463, lng: -3.749, note: { en: 'Warm light, cities, and coastlines.', de: 'Warmes Licht, Städte und Küsten.' } },
  { id: 'pt', iso: '620', name: { en: 'Portugal (incl. Madeira & Azores)', de: 'Portugal (inkl. Madeira & Azoren)' }, region: 'Europe', lat: 39.399, lng: -8.224, note: { en: 'Mainland Portugal, Madeira, and the Azores.', de: 'Festland-Portugal, Madeira und die Azoren.' } },
  { id: 'eng', iso: '826', name: { en: 'England', de: 'England' }, region: 'Europe', lat: 52.355, lng: -1.174, isRegional: true, note: { en: 'England (clipped regionally inside the UK).', de: 'England (regional hervorgehoben).' } },
  { id: 'pl', iso: '616', name: { en: 'Poland', de: 'Polen' }, region: 'Europe', lat: 51.919, lng: 19.145, note: { en: 'Historic cities and Central European landscapes.', de: 'Historische Städte und mitteleuropäische Landschaften.' } },
  { id: 'ro', iso: '642', name: { en: 'Romania', de: 'Rumänien' }, region: 'Europe', lat: 45.943, lng: 24.966, note: { en: 'Carpathian mountains and historic towns.', de: 'Karpaten und historische Städte.' } },
  { id: 'gr', iso: '300', name: { en: 'Greece', de: 'Griechenland' }, region: 'Europe', lat: 39.074, lng: 21.824, note: { en: 'Aegean islands, coastlines, and ancient ruins.', de: 'Ägäische Inseln, Küsten und antike Stätten.' } },
  { id: 'tr', iso: '792', name: { en: 'Turkey', de: 'Türkei' }, region: 'Asia', lat: 38.963, lng: 35.243, note: { en: 'Crossroads between Europe and Asia.', de: 'Brücke zwischen Europa und Asien.' } },
  { id: 'ca', iso: '124', name: { en: 'Canada', de: 'Kanada' }, region: 'North America', lat: 56.13, lng: -106.346, note: { en: 'Vast nature, lakes, and North American cities.', de: 'Weite Natur, Seen und nordamerikanische Städte.' } },
  { id: 'us', iso: '840', name: { en: 'United States', de: 'USA' }, region: 'North America', lat: 39.828, lng: -98.579, note: { en: 'Wide landscapes and iconic cities.', de: 'Weite Landschaften und ikonische Städte.' } },
  { id: 'pe', iso: '604', name: { en: 'Peru', de: 'Peru' }, region: 'South America', lat: -9.19, lng: -75.015, note: { en: 'Andean highlands, coastlines, and ancient heritage.', de: 'Andenhochland, Küsten und antikes Erbe.' } },
  { id: 'bo', iso: '068', name: { en: 'Bolivia', de: 'Bolivien' }, region: 'South America', lat: -16.29, lng: -63.588, note: { en: 'High-altitude Altiplano and dramatic Andean landscapes.', de: 'Altiplano-Hochland und eindrucksvolle Andenlandschaften.' } },
  { id: 'ma', iso: '504', name: { en: 'Morocco', de: 'Marokko' }, region: 'Africa', lat: 31.791, lng: -7.092, note: { en: 'Atlas foothills, vibrant medinas, and desert horizons.', de: 'Atlas-Ausläufer, lebendige Medinas und Wüstenhorizonte.' } },
  { id: 'eg', iso: '818', name: { en: 'Egypt', de: 'Ägypten' }, region: 'Africa', lat: 26.82, lng: 30.802, note: { en: 'Red Sea reefs, desert light, and ancient history.', de: 'Rotes Meer, Wüstenlicht und antike Geschichte.' } },
  { id: 'ae', iso: '784', name: { en: 'United Arab Emirates', de: 'Vereinigte Arabische Emirate' }, region: 'Asia', lat: 23.424, lng: 53.847, note: { en: 'Desert dunes and modern skyline architecture.', de: 'Wüstendünen und moderne Skyline-Architektur.' } },
  { id: 'th', iso: '764', name: { en: 'Thailand', de: 'Thailand' }, region: 'Asia', lat: 15.87, lng: 100.992, note: { en: 'Tropical islands, street food, and temples.', de: 'Tropische Inseln, Streetfood und Tempel.' } },
  { id: 'my', iso: '458', name: { en: 'Malaysia', de: 'Malaysia' }, region: 'Asia', lat: 4.21, lng: 101.975, note: { en: 'Kuala Lumpur skylines, rainforests, and diverse cuisine.', de: 'Kuala Lumpur, Regenwald und vielfältige Küche.' } },
  { id: 'sg', iso: '702', name: { en: 'Singapore', de: 'Singapur' }, region: 'Asia', lat: 1.352, lng: 103.82, isMicro: true, note: { en: 'Futuristic architecture integrated with tropical greenery.', de: 'Futuristische Architektur mitten im tropischen Grün.' } },
  { id: 'id', iso: '360', name: { en: 'Indonesia', de: 'Indonesien' }, region: 'Asia', lat: -2.548, lng: 118.014, note: { en: 'Volcanic islands, reefs, and dramatic aerial views.', de: 'Vulkaninseln, Riffe und beeindruckende Luftaufnahmen.' } },
  { id: 'ph', iso: '608', name: { en: 'Philippines', de: 'Philippinen' }, region: 'Asia', lat: 12.879, lng: 121.774, note: { en: 'Tropical archipelagos, lagoons, and turquoise coasts.', de: 'Tropische Inselwelten, Lagunen und türkisfarbene Küsten.' } },
];

const VISITED_FULL_ISOS = new Set(
  TRAVEL_DESTINATIONS.filter((d) => !d.isRegional && !d.isMicro).map((d) => d.iso)
);

/* ============================================================================
   3. CUSTOM MODERN "JS" MONOGRAM SVG LOGO
   - Smooth modern sans-serif curves with crisp flat-cut tips (strokeLinecap="butt")
   - Barless 'J' fused seamlessly into 'S' at BOTH top-right tangent & lower bow
   - Translucent dual-tone aquamarine with subtle screen blending
   ============================================================================ */

function JSLogo({ size = 38, className = '' }) {
  const uid = useMemo(() => `js_${Math.random().toString(36).slice(2, 8)}`, []);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Joel Santo Monogram"
    >
      <defs>
        <linearGradient id={`${uid}_s`} x1="20" y1="12" x2="44" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#32C9B7" />
          <stop offset="100%" stopColor="#1FA394" />
        </linearGradient>
        <linearGradient id={`${uid}_j`} x1="44" y1="18" x2="20" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8DF7E7" />
          <stop offset="100%" stopColor="#5EEAD4" />
        </linearGradient>
      </defs>

      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="14"
        fill="#1E222A"
        stroke="rgba(126, 245, 227, 0.22)"
        strokeWidth="1.2"
      />

      {/* 'S' whose upper-right arc arrives vertically tangent along x=43.8 */}
      <path
        d="M43.8 18.8 C43.8 14.3, 38.6 12.5, 32 12.5 C25.2 12.5, 21 15.8, 21 20.8 C21 26.2, 25.5 28.8, 32.5 31.2 C39.5 33.6, 43.8 36.2, 43.8 42.2 C43.8 48.2, 38.8 51.5, 32 51.5 C26.2 51.5, 21.8 49.2, 20.2 44.5"
        stroke={`url(#${uid}_s)`}
        strokeWidth="5.4"
        strokeOpacity="0.84"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />

      {/* Barless 'J' fused seamlessly at top-right (x=43.8, y=18.4) & aligned lower bow */}
      <path
        d="M43.8 18.4 L43.8 42.2 C43.8 48.2, 38.8 51.5, 32 51.5 C26.2 51.5, 21.8 49.2, 20.2 44.5"
        stroke={`url(#${uid}_j)`}
        strokeWidth="5.4"
        strokeOpacity="0.78"
        strokeLinecap="butt"
        strokeLinejoin="round"
        style={{ mixBlendMode: 'screen' }}
      />
    </svg>
  );
}

/* ============================================================================
   4. DYNAMIC THREE.JS LOADER HOOK
   ============================================================================ */

let threeLoadPromise = null;

function useThreeJS() {
  const [ready, setReady] = useState(() => typeof window !== 'undefined' && Boolean(window.THREE));

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.THREE) {
      setReady(true);
      return;
    }
    if (!threeLoadPromise) {
      threeLoadPromise = new Promise((resolve, reject) => {
        const urls = [
          'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
          'https://unpkg.com/three@0.128.0/build/three.min.js',
        ];
        const tryLoad = (idx) => {
          if (idx >= urls.length) {
            reject(new Error('Failed to load Three.js'));
            return;
          }
          const script = document.createElement('script');
          script.src = urls[idx];
          script.async = true;
          script.onload = () => (window.THREE ? resolve(window.THREE) : tryLoad(idx + 1));
          script.onerror = () => tryLoad(idx + 1);
          document.head.appendChild(script);
        };
        tryLoad(0);
      });
    }
    let mounted = true;
    threeLoadPromise
      .then(() => {
        if (mounted) setReady(true);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  return ready;
}

/* ============================================================================
   5. TOPOJSON DECODER, 4K EARTH + VECTOR BORDERS & PHOTOREALISTIC MOON
   ============================================================================ */

async function fetchWithTimeout(url, ms) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(id);
  }
}

function decodeTopoJSONCountries(topology) {
  const { transform, arcs, objects } = topology;
  const scale = transform?.scale || [1, 1];
  const translate = transform?.translate || [0, 0];

  const decodedArcs = arcs.map((arc) => {
    let x = 0;
    let y = 0;
    return arc.map(([dx, dy]) => {
      x += dx;
      y += dy;
      return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
    });
  });

  const buildRing = (arcIndices) => {
    const coords = [];
    for (const idx of arcIndices) {
      const arc = idx < 0 ? [...decodedArcs[~idx]].reverse() : decodedArcs[idx];
      for (let i = 0; i < arc.length; i++) {
        if (coords.length > 0 && i === 0) continue;
        coords.push(arc[i]);
      }
    }
    return coords;
  };

  const geoms = objects?.countries?.geometries || [];
  return geoms.map((g) => {
    const id = String(g.id ?? '').padStart(3, '0');
    const polygons = [];
    if (g.type === 'Polygon') {
      polygons.push(g.arcs.map(buildRing));
    } else if (g.type === 'MultiPolygon') {
      for (const poly of g.arcs) polygons.push(poly.map(buildRing));
    }
    return { id, polygons };
  });
}

let cachedEarthCanvas = null;
let cachedCountries = null;

function pointInRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    if (Math.abs(xi - xj) > 180) continue;
    const intersect = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInCountry(lng, lat, country) {
  for (const poly of country.polygons) {
    if (!poly.length) continue;
    if (pointInRing(lng, lat, poly[0])) {
      let inHole = false;
      for (let h = 1; h < poly.length; h++) {
        if (pointInRing(lng, lat, poly[h])) {
          inHole = true;
          break;
        }
      }
      if (!inHole) return true;
    }
  }
  return false;
}

const ENGLAND_CLIP_POLY = [
  [-6.4, 49.8], [2.1, 49.8], [2.1, 55.85], [-2.05, 55.82],
  [-3.1, 55.02], [-3.2, 53.35], [-2.75, 52.85], [-3.05, 52.0],
  [-2.68, 51.6], [-4.8, 51.1], [-6.4, 50.1],
];

function createBaseOceanCanvas(W = 1024, H = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const ocean = ctx.createLinearGradient(0, 0, 0, H);
  ocean.addColorStop(0, '#0A131D');
  ocean.addColorStop(0.5, '#101E2B');
  ocean.addColorStop(1, '#0A131D');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(94, 234, 212, 0.05)';
  ctx.lineWidth = 0.8;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, (H / 6) * i);
    ctx.lineTo(W, (H / 6) * i);
    ctx.stroke();
  }
  for (let i = 1; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo((W / 12) * i, 0);
    ctx.lineTo((W / 12) * i, H);
    ctx.stroke();
  }
  return canvas;
}

function renderEarthCanvasFromCountries(countries, W, H) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const toXY = (lng, lat) => [((lng + 180) / 360) * W, ((90 - lat) / 180) * H];

  const ocean = ctx.createLinearGradient(0, 0, 0, H);
  ocean.addColorStop(0, '#0A131D');
  ocean.addColorStop(0.5, '#101E2B');
  ocean.addColorStop(1, '#0A131D');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(94, 234, 212, 0.04)';
  ctx.lineWidth = W / 3600;
  for (let lat = -60; lat <= 60; lat += 30) {
    const [, y] = toXY(0, lat);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  for (let lng = -150; lng <= 180; lng += 30) {
    const [x] = toXY(lng, 0);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  const traceRingClean = (ring) => {
    if (!ring || ring.length < 2) return;
    let [prevLng, prevLat] = ring[0];
    let [px, py] = toXY(prevLng, prevLat);
    ctx.moveTo(px, py);
    for (let i = 1; i < ring.length; i++) {
      const [lng, lat] = ring[i];
      const [x, y] = toXY(lng, lat);
      if (Math.abs(lng - prevLng) > 180) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      prevLng = lng;
      prevLat = lat;
    }
  };

  const visitedPalette = ['#2DD4BF', '#26BBA9', '#38DEC8', '#1FA89A', '#4AE6D0'];
  const getVisitedShade = (iso) => visitedPalette[(parseInt(iso, 10) || 0) % visitedPalette.length];

  for (const country of countries) {
    const isHome = country.id === '756';
    const isVisited = VISITED_FULL_ISOS.has(country.id);
    ctx.beginPath();
    for (const poly of country.polygons) {
      for (const ring of poly) traceRingClean(ring);
    }
    ctx.fillStyle = isHome ? '#A7F3D0' : isVisited ? getVisitedShade(country.id) : '#3A414B';
    ctx.fill('evenodd');

    // Regional clipping: England only inside UK (826)
    if (country.id === '826') {
      ctx.save();
      ctx.beginPath();
      ENGLAND_CLIP_POLY.forEach(([lng, lat], idx) => {
        const [x, y] = toXY(lng, lat);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.clip();
      ctx.beginPath();
      for (const poly of country.polygons) {
        for (const ring of poly) traceRingClean(ring);
      }
      ctx.fillStyle = '#34D5C0';
      ctx.fill('evenodd');
      ctx.restore();
    }
  }

  // Zero blurry dots for microstates; clean hairline borders on canvas backed by crisp 3D vector lines
  ctx.lineJoin = 'round';
  for (const country of countries) {
    ctx.beginPath();
    for (const poly of country.polygons) {
      for (const ring of poly) traceRingClean(ring);
    }
    ctx.strokeStyle = 'rgba(11, 16, 24, 0.55)';
    ctx.lineWidth = W >= 4000 ? 0.7 : 0.45;
    ctx.stroke();
  }

  return canvas;
}

// True 3D Vector Borders directly on the sphere surface (razor sharp at any zoom level)
function buildVectorBorderLines(THREE, countries, radius = 1.5535) {
  const positions = [];
  const toVec3 = (lng, lat) => {
    const phi = ((lng + 180) * Math.PI) / 180;
    const theta = ((90 - lat) * Math.PI) / 180;
    return [
      -radius * Math.cos(phi) * Math.sin(theta),
      radius * Math.cos(theta),
      radius * Math.sin(phi) * Math.sin(theta),
    ];
  };

  for (const country of countries) {
    for (const poly of country.polygons) {
      for (const ring of poly) {
        if (!ring || ring.length < 2) continue;
        for (let i = 1; i < ring.length; i++) {
          const [lng1, lat1] = ring[i - 1];
          const [lng2, lat2] = ring[i];
          if (Math.abs(lng2 - lng1) > 180) continue;
          const a = toVec3(lng1, lat1);
          const b = toVec3(lng2, lat2);
          positions.push(a[0], a[1], a[2], b[0], b[1], b[2]);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0x0b1118,
    transparent: true,
    opacity: 0.78,
  });
  return new THREE.LineSegments(geo, mat);
}

async function loadProgressiveEarthTexture(THREE, maxAnisotropy, onUpdate) {
  if (cachedEarthCanvas && cachedCountries) {
    const cachedTex = new THREE.CanvasTexture(cachedEarthCanvas);
    cachedTex.anisotropy = Math.min(16, maxAnisotropy);
    cachedTex.needsUpdate = true;
    onUpdate(cachedTex, cachedCountries, true);
    return;
  }

  // Stage 1: Fast 110m pass so borders appear immediately
  const fastTopo =
    (await fetchWithTimeout('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json', 3500)) ||
    (await fetchWithTimeout('https://unpkg.com/world-atlas@2/countries-110m.json', 3500));
  if (fastTopo) {
    const fastCountries = decodeTopoJSONCountries(fastTopo);
    cachedCountries = fastCountries;
    const fastCanvas = renderEarthCanvasFromCountries(fastCountries, 2048, 1024);
    const fastTex = new THREE.CanvasTexture(fastCanvas);
    fastTex.anisotropy = Math.min(16, maxAnisotropy);
    fastTex.needsUpdate = true;
    onUpdate(fastTex, fastCountries, false);
  }

  // Stage 2: High-res 50m 4K upgrade in the background
  const hdTopo =
    (await fetchWithTimeout('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json', 9000)) ||
    (await fetchWithTimeout('https://unpkg.com/world-atlas@2/countries-50m.json', 9000));
  if (hdTopo) {
    const hdCountries = decodeTopoJSONCountries(hdTopo);
    const hdCanvas = renderEarthCanvasFromCountries(hdCountries, 4096, 2048);
    cachedEarthCanvas = hdCanvas;
    cachedCountries = hdCountries;
    const hdTex = new THREE.CanvasTexture(hdCanvas);
    hdTex.anisotropy = Math.min(16, maxAnisotropy);
    hdTex.needsUpdate = true;
    onUpdate(hdTex, hdCountries, true);
  } else {
    onUpdate(null, cachedCountries, true);
  }
}

function createProceduralMoonTextures(THREE) {
  const W = 1024;
  const H = 512;
  const albedo = document.createElement('canvas');
  albedo.width = W;
  albedo.height = H;
  const actx = albedo.getContext('2d');

  const bump = document.createElement('canvas');
  bump.width = W;
  bump.height = H;
  const bctx = bump.getContext('2d');

  // Cool monochrome lunar regolith grey (zero yellow tint)
  actx.fillStyle = '#9EA4AE';
  actx.fillRect(0, 0, W, H);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, W, H);

  let seed = 88421;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Large lunar maria (dark basalt plains)
  const maria = [
    [260, 200, 125, 0.42],
    [355, 175, 92, 0.36],
    [435, 225, 108, 0.38],
    [545, 255, 118, 0.4],
    [665, 210, 96, 0.34],
    [185, 270, 82, 0.32],
    [775, 265, 94, 0.3],
    [470, 325, 76, 0.28],
  ];
  maria.forEach(([x, y, rx, op]) => {
    for (let lobe = 0; lobe < 3; lobe++) {
      const lx = x + (rand() - 0.5) * rx * 0.65;
      const ly = y + (rand() - 0.5) * rx * 0.55;
      const lr = rx * (0.55 + rand() * 0.5);
      const g = actx.createRadialGradient(lx, ly, lr * 0.1, lx, ly, lr);
      g.addColorStop(0, `rgba(54, 58, 66, ${op})`);
      g.addColorStop(0.65, `rgba(68, 73, 82, ${op * 0.55})`);
      g.addColorStop(1, 'rgba(95, 100, 110, 0)');
      actx.fillStyle = g;
      actx.beginPath();
      actx.arc(lx, ly, lr, 0, Math.PI * 2);
      actx.fill();
    }
  });

  // Fine mineral grain
  for (let i = 0; i < 6000; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 0.6 + rand() * 2.6;
    const shade = Math.floor(110 + rand() * 95);
    actx.fillStyle = `rgba(${shade},${shade},${shade + 2},0.09)`;
    actx.fillRect(x, y, r, r);
    const bShade = Math.floor(85 + rand() * 85);
    bctx.fillStyle = `rgba(${bShade},${bShade},${bShade},0.14)`;
    bctx.fillRect(x, y, r, r);
  }

  // Subtle realistic impact craters
  for (let i = 0; i < 260; i++) {
    const x = rand() * W;
    const y = 20 + rand() * (H - 40);
    const r = 1.6 + Math.pow(rand(), 3.0) * 19;

    const cg = actx.createRadialGradient(x, y, r * 0.1, x, y, r);
    cg.addColorStop(0, 'rgba(78, 82, 90, 0.38)');
    cg.addColorStop(0.78, 'rgba(118, 123, 132, 0.22)');
    cg.addColorStop(0.94, 'rgba(202, 208, 218, 0.34)');
    cg.addColorStop(1, 'rgba(158, 164, 174, 0)');
    actx.fillStyle = cg;
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();

    const bg = bctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    bg.addColorStop(0, 'rgba(56, 56, 56, 0.72)');
    bg.addColorStop(0.8, 'rgba(108, 108, 108, 0.4)');
    bg.addColorStop(0.94, 'rgba(195, 195, 195, 0.72)');
    bg.addColorStop(1, 'rgba(128, 128, 128, 0)');
    bctx.fillStyle = bg;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  return {
    map: new THREE.CanvasTexture(albedo),
    bumpMap: new THREE.CanvasTexture(bump),
  };
}

function loadRealMoonTexture(THREE, onLoaded) {
  const urls = [
    'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r128/examples/textures/planets/moon_1024.jpg',
    'https://raw.githubusercontent.com/mrdoob/three.js/r128/examples/textures/planets/moon_1024.jpg',
  ];
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  const tryIdx = (idx) => {
    if (idx >= urls.length) return;
    loader.load(urls[idx], (tex) => onLoaded(tex), undefined, () => tryIdx(idx + 1));
  };
  tryIdx(0);
}

/* ============================================================================
   6. REALISTIC 3D EARTH-MOON SPACE GLOBE
   - Progressive 4K + 3D Vector Borders (never blurs on zoom)
   - Real NASA Lunar Texture + True 1:60 Astronomical Distance with Auto-Zoom-Out
   - Point-in-Polygon Country Clicking & Touch Pinch-to-Zoom
   ============================================================================ */

function ThreeSpaceGlobe({ destinations, selectedDest, onSelectDest, moonTrueScale, autoRotate, loadingText }) {
  const containerRef = useRef(null);
  const threeReady = useThreeJS();
  const [mapLoading, setMapLoading] = useState(!cachedEarthCanvas);
  const targetRotRef = useRef({ x: 0.42, y: -1.72 });
  const moonTrueRef = useRef(moonTrueScale);
  const camTargetZRef = useRef(moonTrueScale ? 118 : 4.9);
  const autoRotRef = useRef(autoRotate);
  const countriesRef = useRef(cachedCountries);
  const onSelectRef = useRef(onSelectDest);

  useEffect(() => {
    moonTrueRef.current = moonTrueScale;
    // Automatically pull camera far back in True Scale mode so Earth & Moon appear at real 1:60 distance
    camTargetZRef.current = moonTrueScale ? 118 : 4.9;
  }, [moonTrueScale]);

  useEffect(() => {
    autoRotRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    onSelectRef.current = onSelectDest;
  }, [onSelectDest]);

  useEffect(() => {
    if (!selectedDest) return;
    const latRad = (selectedDest.lat * Math.PI) / 180;
    const lngRad = (selectedDest.lng * Math.PI) / 180;
    targetRotRef.current = {
      x: Math.max(-1.1, Math.min(1.1, latRad * 0.85)),
      y: -(lngRad + Math.PI / 2),
    };
  }, [selectedDest]);

  useEffect(() => {
    if (!threeReady || !containerRef.current) return;
    const THREE = window.THREE;
    const container = containerRef.current;
    const width = container.clientWidth || 720;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 900);
    camera.position.set(0, 0.25, camTargetZRef.current);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Subtle deep-space starfield
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(1400 * 3);
    for (let i = 0; i < 1400; i++) {
      const r = 220 + Math.random() * 240;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xcbd5e1, size: 0.55, transparent: true, opacity: 0.72 })
    );
    scene.add(stars);

    // Pure neutral white sunlight (keeps Moon crisp lunar grey, zero cheese tint)
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.54));
    const sun = new THREE.DirectionalLight(0xffffff, 1.38);
    sun.position.set(18, 6, 14);
    scene.add(sun);
    const rimLight = new THREE.DirectionalLight(0x5eead4, 0.28);
    rimLight.position.set(-12, -4, -10);
    scene.add(rimLight);

    const globeGroup = new THREE.Group();
    globeGroup.rotation.x = targetRotRef.current.x;
    globeGroup.rotation.y = targetRotRef.current.y;
    scene.add(globeGroup);

    const baseOceanTex = new THREE.CanvasTexture(createBaseOceanCanvas());
    const earthMat = new THREE.MeshStandardMaterial({
      map: baseOceanTex,
      roughness: 0.72,
      metalness: 0.08,
    });
    const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(1.55, 72, 72), earthMat);
    globeGroup.add(earthMesh);

    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(1.61, 48, 48),
      new THREE.MeshBasicMaterial({
        color: 0x5eead4,
        transparent: true,
        opacity: 0.075,
        side: THREE.BackSide,
      })
    );
    globeGroup.add(atmo);

    // Subtle orbital path visible when viewing true 1:60.27 Earth-Moon distance
    const REAL_MOON_DIST = 1.55 * 60.27;
    const orbitPts = [];
    for (let i = 0; i < 180; i++) {
      const a = (i / 180) * Math.PI * 2;
      orbitPts.push(Math.cos(a) * REAL_MOON_DIST, Math.sin(a * 0.5) * 2.4, Math.sin(a) * REAL_MOON_DIST);
    }
    const orbitGeo = new THREE.BufferGeometry();
    orbitGeo.setAttribute('position', new THREE.Float32BufferAttribute(orbitPts, 3));
    const orbitLine = new THREE.LineLoop(
      orbitGeo,
      new THREE.LineBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.18 })
    );
    orbitLine.visible = moonTrueRef.current;
    scene.add(orbitLine);

    // Realistic Moon: monochrome lunar fallback upgrades automatically to NASA LRO texture
    const moonTextures = createProceduralMoonTextures(THREE);
    const moonMat = new THREE.MeshStandardMaterial({
      map: moonTextures.map,
      bumpMap: moonTextures.bumpMap,
      bumpScale: 0.015,
      roughness: 0.96,
      metalness: 0.0,
    });
    const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(1.55 * 0.2725, 48, 48), moonMat);
    scene.add(moonMesh);

    let realMoonTex = null;
    let disposed = false;
    loadRealMoonTexture(THREE, (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      realMoonTex = tex;
      moonMat.map = tex;
      moonMat.bumpMap = tex;
      moonMat.bumpScale = 0.018;
      moonMat.needsUpdate = true;
    });

    const maxAniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 8;
    const loadedTextures = [];
    let borderLinesObj = null;
    setMapLoading(!cachedEarthCanvas);
    loadProgressiveEarthTexture(THREE, maxAniso, (tex, countries, isFinal) => {
      if (disposed) {
        if (tex) tex.dispose();
        return;
      }
      if (countries) {
        countriesRef.current = countries;
        if (borderLinesObj) {
          globeGroup.remove(borderLinesObj);
          borderLinesObj.geometry.dispose();
          borderLinesObj.material.dispose();
        }
        borderLinesObj = buildVectorBorderLines(THREE, countries, 1.5535);
        globeGroup.add(borderLinesObj);
      }
      if (tex) {
        loadedTextures.push(tex);
        earthMat.map = tex;
        earthMat.needsUpdate = true;
      }
      if (isFinal) setMapLoading(false);
    });

    // Pointer Drag, Wheel Zoom, Touch Pinch-to-Zoom & Exact Point-in-Polygon Country Clicks
    let isDragging = false;
    let dragged = false;
    let prevX = 0;
    let prevY = 0;
    let pinchDist = null;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onPointerDown = (e) => {
      if (e.pointerType === 'touch' && pinchDist !== null) return;
      isDragging = true;
      dragged = false;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e) => {
      if (!isDragging || pinchDist !== null) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragged = true;
      targetRotRef.current.y += dx * 0.0055;
      targetRotRef.current.x = Math.max(-1.25, Math.min(1.25, targetRotRef.current.x + dy * 0.0055));
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerUp = (e) => {
      if (isDragging && !dragged && pinchDist === null) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObject(earthMesh);
        if (hits.length > 0) {
          const localPt = globeGroup.worldToLocal(hits[0].point.clone()).normalize();
          const lat = 90 - Math.acos(Math.max(-1, Math.min(1, localPt.y))) * (180 / Math.PI);
          let lng = Math.atan2(localPt.z, -localPt.x) * (180 / Math.PI) - 180;
          if (lng < -180) lng += 360;

          // 1. Tight radius check for microstates (Liechtenstein, Monaco, Vatican, Singapore)
          let matched = null;
          let bestMicro = Infinity;
          for (const d of destinations) {
            if (!d.isMicro) continue;
            const dLat = d.lat - lat;
            let dLng = d.lng - lng;
            if (dLng > 180) dLng -= 360;
            if (dLng < -180) dLng += 360;
            const ang = Math.hypot(dLat, dLng * Math.cos((lat * Math.PI) / 180));
            if (ang < 2.2 && ang < bestMicro) {
              bestMicro = ang;
              matched = d;
            }
          }

          // 2. Exact point-in-polygon detection across loaded vector borders
          if (!matched && countriesRef.current) {
            for (const c of countriesRef.current) {
              if (pointInCountry(lng, lat, c)) {
                if (c.id === '826') {
                  if (pointInRing(lng, lat, ENGLAND_CLIP_POLY)) {
                    matched = destinations.find((d) => d.id === 'eng') || null;
                  }
                } else {
                  matched = destinations.find((d) => d.iso === c.id && !d.isMicro) || null;
                }
                break;
              }
            }
          }

          if (matched) onSelectRef.current(matched);
        }
      }
      isDragging = false;
    };
    const onWheel = (e) => {
      e.preventDefault();
      const maxZ = moonTrueRef.current ? 195 : 14;
      const step = camTargetZRef.current > 25 ? 0.05 : 0.003;
      camTargetZRef.current = Math.max(2.25, Math.min(maxZ, camTargetZRef.current + e.deltaY * step));
    };
    const onTouchStart = (e) => {
      if (e.touches.length === 2) {
        isDragging = false;
        dragged = true;
        pinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    };
    const onTouchMove = (e) => {
      if (e.touches.length === 2 && pinchDist !== null) {
        e.preventDefault();
        const nextDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const maxZ = moonTrueRef.current ? 195 : 14;
        const factor = camTargetZRef.current > 25 ? 0.25 : 0.014;
        camTargetZRef.current = Math.max(2.25, Math.min(maxZ, camTargetZRef.current + (pinchDist - nextDist) * factor));
        pinchDist = nextDist;
      }
    };
    const onTouchEnd = (e) => {
      if (e.touches.length < 2) pinchDist = null;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: false });
    dom.addEventListener('touchend', onTouchEnd);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let animId = 0;
    let moonAngle = 0.26;
    let currentOrbit = moonTrueRef.current ? REAL_MOON_DIST : 4.0;
    let currentCamX = moonTrueRef.current ? 35 : 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (autoRotRef.current && !isDragging) {
        targetRotRef.current.y += 0.00065;
      }
      globeGroup.rotation.x += (targetRotRef.current.x - globeGroup.rotation.x) * 0.09;
      globeGroup.rotation.y += (targetRotRef.current.y - globeGroup.rotation.y) * 0.09;
      camera.position.z += (camTargetZRef.current - camera.position.z) * 0.075;

      const isTrueScale = moonTrueRef.current;
      orbitLine.visible = isTrueScale;
      const targetOrbit = isTrueScale ? REAL_MOON_DIST : 4.0;
      currentOrbit += (targetOrbit - currentOrbit) * 0.075;
      moonAngle += isTrueScale ? 0.0005 : 0.0014;

      const moonX = Math.cos(moonAngle) * currentOrbit;
      const moonY = Math.sin(moonAngle * 0.5) * (isTrueScale ? 2.4 : 0.55);
      const moonZ = Math.sin(moonAngle) * currentOrbit;
      moonMesh.position.set(moonX, moonY, moonZ);
      moonMesh.scale.setScalar(isTrueScale ? 1.0 : 0.72);
      moonMesh.rotation.y = -moonAngle + Math.PI / 2;

      const targetCamX = isTrueScale ? moonX * 0.44 : 0;
      currentCamX += (targetCamX - currentCamX) * 0.06;
      camera.position.x = currentCamX;
      camera.lookAt(currentCamX, 0, 0);

      stars.rotation.y += 0.00008;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('resize', onResize);
      if (borderLinesObj) {
        borderLinesObj.geometry.dispose();
        borderLinesObj.material.dispose();
      }
      orbitGeo.dispose();
      orbitLine.material.dispose();
      baseOceanTex.dispose();
      loadedTextures.forEach((tex) => tex.dispose());
      moonTextures.map.dispose();
      moonTextures.bumpMap.dispose();
      if (realMoonTex) realMoonTex.dispose();
      renderer.dispose();
    };
  }, [threeReady, destinations]);

  return (
    <div className="relative w-full h-[460px] sm:h-[540px] rounded-3xl overflow-hidden border border-[#2A303B] bg-[#0B1018] touch-none">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      {(!threeReady || mapLoading) && (
        <div className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-[#16191E]/85 border border-[#2A303B] text-[11px] font-mono text-[#5EEAD4]">
          {threeReady ? loadingText : 'Initializing 3D Globe…'}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   7. INTERACTIVE 3D TWILIGHT CITY PARK
   - Google-Maps-style Click/Tap-to-Walk + WASD/Arrows + Touch Drag & Pinch Zoom
   - Classical 3-Tier Stone Fountain with animated cascading water
   - Outer-Ring Lanterns ONLY (open central plaza) + Twilight Horizon Hills
   - Zero trees on any path; distinctive landmarks (University Hall, Glass Studio,
     Tech Lab + Trophy, Airport + Model Plane, Post Pavilion + Envelope, About Monument)
   ============================================================================ */

const PARK_BUILDINGS = [
  { id: 'employers', x: 0, z: -34, color: 0x38bdf8 },
  { id: 'photography', x: 32.3, z: -10.5, color: 0x5eead4 },
  { id: 'projects', x: 20, z: 27.5, color: 0xfbbf24 },
  { id: 'travels', x: -20, z: 27.5, color: 0x34d399 },
  { id: 'contact', x: -32.3, z: -10.5, color: 0x818cf8 },
];

const PARK_MONUMENT = { id: 'about', x: 0, z: 23.5, color: 0x5eead4 };

function distPointToSegment2D(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

function createParkLabelSprite(THREE, text, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  const r = 28;
  ctx.fillStyle = 'rgba(22, 25, 30, 0.86)';
  ctx.beginPath();
  ctx.moveTo(r + 8, 12);
  ctx.lineTo(504 - r, 12);
  ctx.quadraticCurveTo(504, 12, 504, 12 + r);
  ctx.lineTo(504, 100 - r);
  ctx.quadraticCurveTo(504, 100, 504 - r, 100);
  ctx.lineTo(r + 8, 100);
  ctx.quadraticCurveTo(8, 100, 8, 100 - r);
  ctx.lineTo(8, 12 + r);
  ctx.quadraticCurveTo(8, 12, r + 8, 12);
  ctx.closePath();
  ctx.fill();

  const hex = `#${accentHex.toString(16).padStart(6, '0')}`;
  ctx.strokeStyle = hex;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = hex;
  ctx.beginPath();
  ctx.arc(46, 56, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F1F5F9';
  ctx.font = '600 34px system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 72, 57);

  const tex = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })
  );
  sprite.scale.set(6.4, 1.4, 1);
  return { sprite, tex };
}

function ThreeCityPark({ lang, onEnterPage, onExit3D }) {
  const containerRef = useRef(null);
  const threeReady = useThreeJS();
  const [nearbyBuilding, setNearbyBuilding] = useState(null);
  const [avatarCoord, setAvatarCoord] = useState({ x: 0, z: 8 });
  const [camPitchDeg, setCamPitchDeg] = useState(28);
  const camStateRef = useRef({ yaw: 0, pitch: 0.49, dist: 16 });
  const onEnterRef = useRef(onEnterPage);

  useEffect(() => {
    onEnterRef.current = onEnterPage;
  }, [onEnterPage]);

  const setCameraPreset = (pitchRad, distVal) => {
    camStateRef.current.pitch = pitchRad;
    camStateRef.current.dist = distVal;
    setCamPitchDeg(Math.round((pitchRad * 180) / Math.PI));
  };

  useEffect(() => {
    if (!threeReady || !containerRef.current) return;
    const THREE = window.THREE;
    const container = containerRef.current;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight - 64;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111722);
    scene.fog = new THREE.FogExp2(0x111722, 0.0082);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 260);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Twilight Lighting
    scene.add(new THREE.HemisphereLight(0x88b4d8, 0x16241f, 0.72));
    const moonLight = new THREE.DirectionalLight(0xcce4ff, 0.92);
    moonLight.position.set(28, 42, 22);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.width = 1024;
    moonLight.shadow.mapSize.height = 1024;
    moonLight.shadow.camera.left = -55;
    moonLight.shadow.camera.right = 55;
    moonLight.shadow.camera.top = 55;
    moonLight.shadow.camera.bottom = -55;
    scene.add(moonLight);

    const fountainGlow = new THREE.PointLight(0x5eead4, 1.0, 22);
    fountainGlow.position.set(0, 3.2, 0);
    scene.add(fountainGlow);

    // Park Lawn Ground
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(115, 72),
      new THREE.MeshStandardMaterial({ color: 0x182b24, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475262, roughness: 0.84 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1f2530, roughness: 0.45, metalness: 0.65 });
    const warmBulbMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });

    // Central Circular Plaza
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 10.6, 0.14, 48), stoneMat);
    plaza.position.y = 0.07;
    plaza.receiveShadow = true;
    scene.add(plaza);

    // Outer Circular Ring Road linking all 5 buildings
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(31.8, 36.2, 80), stoneMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.05;
    outerRing.receiveShadow = true;
    scene.add(outerRing);

    // 5 Radial Stone Avenues + Curbs
    PARK_BUILDINGS.forEach((b) => {
      const len = Math.hypot(b.x, b.z) - 8;
      const angle = Math.atan2(b.x, b.z);
      const road = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.1, len), stoneMat);
      road.position.set((b.x / 34) * (len / 2 + 4), 0.05, (b.z / 34) * (len / 2 + 4));
      road.rotation.y = angle;
      road.receiveShadow = true;
      scene.add(road);

      [-2.1, 2.1].forEach((offset) => {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, len), curbMat);
        const perpX = Math.cos(angle) * offset;
        const perpZ = -Math.sin(angle) * offset;
        curb.position.set((b.x / 34) * (len / 2 + 4) + perpX, 0.08, (b.z / 34) * (len / 2 + 4) + perpZ);
        curb.rotation.y = angle;
        scene.add(curb);
      });
    });

    // Dedicated narrow stone garden path going south to the About Me Monument
    const monPathLen = PARK_MONUMENT.z - 10;
    const monPath = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.09, monPathLen), stoneMat);
    monPath.position.set(0, 0.045, 10 + monPathLen / 2);
    monPath.receiveShadow = true;
    scene.add(monPath);

    // Classical 3-Tier Stone Fountain in Center
    const fountainGroup = new THREE.Group();
    const fStone = new THREE.MeshStandardMaterial({ color: 0x8b95a5, roughness: 0.78 });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0f766e,
      emissiveIntensity: 0.35,
      roughness: 0.18,
      metalness: 0.35,
      transparent: true,
      opacity: 0.86,
    });

    const outerBasin = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.85, 36), fStone);
    outerBasin.position.y = 0.45;
    outerBasin.castShadow = true;
    outerBasin.receiveShadow = true;
    fountainGroup.add(outerBasin);

    const basinWater = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 3.85, 0.2, 32), waterMat);
    basinWater.position.y = 0.8;
    fountainGroup.add(basinWater);

    const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 1.5, 20), fStone);
    ped1.position.y = 1.45;
    fountainGroup.add(ped1);

    const bowl1 = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 1.15, 0.52, 24), fStone);
    bowl1.position.y = 2.25;
    bowl1.castShadow = true;
    fountainGroup.add(bowl1);

    const bowl1Water = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.08, 24), waterMat);
    bowl1Water.position.y = 2.52;
    fountainGroup.add(bowl1Water);

    const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 1.15, 18), fStone);
    ped2.position.y = 3.0;
    fountainGroup.add(ped2);

    const bowl2 = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.72, 0.42, 20), fStone);
    bowl2.position.y = 3.62;
    fountainGroup.add(bowl2);

    const ped3 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.85, 16), fStone);
    ped3.position.y = 4.18;
    fountainGroup.add(ped3);

    const bowl3 = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.42, 0.3, 18), fStone);
    bowl3.position.y = 4.65;
    fountainGroup.add(bowl3);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), fStone);
    finial.position.y = 5.05;
    fountainGroup.add(finial);

    // Animated cascading water droplets
    const dropCount = 150;
    const dropPos = new Float32Array(dropCount * 3);
    const dropData = [];
    for (let i = 0; i < dropCount; i++) {
      const tier = i % 3;
      const angle = Math.random() * Math.PI * 2;
      const startR = tier === 0 ? 0.78 : tier === 1 ? 1.45 : 2.25;
      const startY = tier === 0 ? 4.68 : tier === 1 ? 3.68 : 2.35;
      const endY = tier === 0 ? 3.7 : tier === 1 ? 2.48 : 0.86;
      const phase = Math.random();
      dropData.push({ angle, startR, startY, endY, phase, speed: 0.016 + Math.random() * 0.01 });
      dropPos[i * 3] = Math.cos(angle) * startR;
      dropPos[i * 3 + 1] = startY;
      dropPos[i * 3 + 2] = Math.sin(angle) * startR;
    }
    const dropGeo = new THREE.BufferGeometry();
    dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
    const waterDrops = new THREE.Points(
      dropGeo,
      new THREE.PointsMaterial({ color: 0xa7f3d0, size: 0.14, transparent: true, opacity: 0.82 })
    );
    fountainGroup.add(waterDrops);
    scene.add(fountainGroup);

    // Lantern helper (placed ONLY around the Outer Ring Road — central plaza stays clean)
    const addLantern = (x, z) => {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.6, 8), darkMetal);
      pole.position.y = 1.8;
      g.add(pole);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.25, 6), darkMetal);
      cap.position.y = 3.92;
      g.add(cap);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), warmBulbMat);
      bulb.position.y = 3.68;
      g.add(bulb);
      g.position.set(x, 0, z);
      scene.add(g);
    };

    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r = i % 2 === 0 ? 31.0 : 37.0;
      const lx = Math.cos(a) * r;
      const lz = Math.sin(a) * r;
      const nearB = PARK_BUILDINGS.some((b) => Math.hypot(lx - b.x, lz - b.z) < 9.5);
      if (!nearB) addLantern(lx, lz);
    }

    // Layered Twilight Hills circling the horizon for depth
    const hillMats = [
      new THREE.MeshStandardMaterial({ color: 0x132220, roughness: 0.96 }),
      new THREE.MeshStandardMaterial({ color: 0x162927, roughness: 0.95 }),
      new THREE.MeshStandardMaterial({ color: 0x1a2e30, roughness: 0.94 }),
    ];
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + (i % 3) * 0.08;
      const layer = i % 3;
      const dist = 68 + layer * 14 + (i % 4) * 3;
      const hRad = 18 + (i % 5) * 4.5 + layer * 5;
      const hHeight = 11 + (i % 4) * 4.2 + layer * 4.5;
      const hill = new THREE.Mesh(new THREE.ConeGeometry(hRad, hHeight, 9), hillMats[layer]);
      hill.scale.set(1.35, 1, 0.92);
      hill.rotation.y = a;
      hill.position.set(Math.cos(a) * dist, hHeight * 0.42 - 0.8, Math.sin(a) * dist);
      scene.add(hill);
    }

    // Helper: strict collision test so ZERO trees ever spawn on paths or plazas
    const isClearForTree = (x, z) => {
      const r = Math.hypot(x, z);
      if (r < 12.6 || r > 58) return false;
      if (Math.abs(r - 34) < 4.8) return false;
      if (Math.abs(x) < 3.4 && z > 0 && z < 27.2) return false;
      for (const b of PARK_BUILDINGS) {
        if (Math.hypot(x - b.x, z - b.z) < 9.2) return false;
        if (distPointToSegment2D(x, z, 0, 0, b.x, b.z) < 4.5) return false;
      }
      if (Math.hypot(x - PARK_MONUMENT.x, z - PARK_MONUMENT.z) < 5.0) return false;
      return true;
    };

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.9 });
    const leafMats = [
      new THREE.MeshStandardMaterial({ color: 0x1f4b3c, roughness: 0.88 }),
      new THREE.MeshStandardMaterial({ color: 0x245947, roughness: 0.88 }),
      new THREE.MeshStandardMaterial({ color: 0x1a3f34, roughness: 0.9 }),
    ];

    let treeSeed = 1337;
    const trand = () => {
      treeSeed = (treeSeed * 16807) % 2147483647;
      return (treeSeed - 1) / 2147483646;
    };

    let placedTrees = 0;
    for (let attempt = 0; attempt < 520 && placedTrees < 72; attempt++) {
      const angle = trand() * Math.PI * 2;
      const rad = 13.5 + trand() * 43;
      const tx = Math.cos(angle) * rad;
      const tz = Math.sin(angle) * rad;
      if (!isClearForTree(tx, tz)) continue;
      placedTrees++;

      const tree = new THREE.Group();
      const s = 0.8 + trand() * 0.65;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.34 * s, 2.2 * s, 7), trunkMat);
      trunk.position.y = 1.1 * s;
      trunk.castShadow = true;
      tree.add(trunk);

      const lm = leafMats[placedTrees % leafMats.length];
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.65 * s, 3.4 * s, 8), lm);
      c1.position.y = 3.1 * s;
      c1.castShadow = true;
      tree.add(c1);

      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.22 * s, 2.7 * s, 8), lm);
      c2.position.y = 4.6 * s;
      c2.castShadow = true;
      tree.add(c2);

      tree.position.set(tx, 0, tz);
      scene.add(tree);
    }

    // Decorative Low Bushes along plaza rim & monument garden path
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x265c49, roughness: 0.92 });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const bx = Math.cos(a) * 11.4;
      const bz = Math.sin(a) * 11.4;
      const nearPath =
        PARK_BUILDINGS.some((b) => distPointToSegment2D(bx, bz, 0, 0, b.x, b.z) < 3.0) ||
        (Math.abs(bx) < 2.3 && bz > 0);
      if (nearPath) continue;
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), bushMat);
      bush.scale.set(1.2, 0.72, 1.2);
      bush.position.set(bx, 0.42, bz);
      scene.add(bush);
    }
    [-1.85, 1.85].forEach((sideX) => {
      [14, 18.5, 22.5].forEach((bz) => {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), bushMat);
        bush.scale.set(1.15, 0.7, 1.15);
        bush.position.set(sideX, 0.34, bz);
        scene.add(bush);
      });
    });

    // Distinctive Landmark Buildings + Floating Signpost Labels
    const clickableBuildings = [];
    const labelTextures = [];
    const shortLabels = TRANSLATIONS[lang].park.shortNames;
    let trophyGroup = null;
    let planePivot = null;
    let envelopeGroup = null;
    let monumentCrystal = null;

    const markClickable = (obj, id) => {
      obj.traverse((child) => {
        if (child.isMesh) {
          child.userData = { buildingId: id };
          clickableBuildings.push(child);
        }
      });
    };

    const addLabelAbove = (x, y, z, id, color) => {
      const { sprite, tex } = createParkLabelSprite(THREE, shortLabels[id], color);
      sprite.position.set(x, y, z);
      scene.add(sprite);
      labelTextures.push(tex);
    };

    PARK_BUILDINGS.forEach((b) => {
      const g = new THREE.Group();
      g.position.set(b.x, 0, b.z);
      g.lookAt(0, 0, 0);

      const accentMat = new THREE.MeshStandardMaterial({
        color: b.color,
        emissive: b.color,
        emissiveIntensity: 0.35,
        roughness: 0.3,
      });

      if (b.id === 'employers') {
        // Neoclassical University Hall
        const wallMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.75 });
        const base = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.7, 7.6), stoneMat);
        base.position.y = 0.35;
        g.add(base);
        const body = new THREE.Mesh(new THREE.BoxGeometry(9.4, 5.2, 6.2), wallMat);
        body.position.y = 3.3;
        body.castShadow = true;
        g.add(body);
        for (let cx = -3.4; cx <= 3.4; cx += 1.7) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 5.0, 12), wallMat);
          col.position.set(cx, 3.2, 3.35);
          g.add(col);
        }
        const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.2, 4), darkMetal);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 7.0;
        g.add(roof);
        const glowWin = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.5, 0.15), accentMat);
        glowWin.position.set(0, 3.4, 3.12);
        g.add(glowWin);
        addLabelAbove(b.x, 9.6, b.z, b.id, b.color);
      } else if (b.id === 'photography') {
        // Modern Glass Photo Studio + Stylized Camera Aperture Ring
        const glassMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.38,
          roughness: 0.12,
          metalness: 0.4,
        });
        const frame = new THREE.Mesh(new THREE.BoxGeometry(9.0, 4.8, 6.5), darkMetal);
        frame.position.y = 2.4;
        frame.castShadow = true;
        g.add(frame);
        const glassFront = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.7, 6.7), glassMat);
        glassFront.position.y = 2.45;
        g.add(glassFront);
        const aperture = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.16, 12, 32), accentMat);
        aperture.position.set(0, 6.2, 1.2);
        g.add(aperture);
        addLabelAbove(b.x, 8.8, b.z, b.id, b.color);
      } else if (b.id === 'projects') {
        // Maker Tech Lab + Rotating Golden 3D Trophy
        const labMat = new THREE.MeshStandardMaterial({ color: 0x262f3d, roughness: 0.65 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.6, 6.4), labMat);
        body.position.y = 2.3;
        body.castShadow = true;
        g.add(body);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.24, 6.6), accentMat);
        strip.position.y = 4.55;
        g.add(strip);

        const goldMat = new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xd97706,
          emissiveIntensity: 0.32,
          roughness: 0.22,
          metalness: 0.85,
        });
        trophyGroup = new THREE.Group();
        trophyGroup.position.set(0, 6.2, 0);
        const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.35, 16), darkMetal);
        trophyGroup.add(tBase);
        const tStem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 0.85, 12), goldMat);
        tStem.position.y = 0.58;
        trophyGroup.add(tStem);
        const tCup = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.32, 1.25, 18), goldMat);
        tCup.position.y = 1.5;
        trophyGroup.add(tCup);
        [-0.85, 0.85].forEach((hx) => {
          const handle = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 16), goldMat);
          handle.position.set(hx, 1.55, 0);
          trophyGroup.add(handle);
        });
        g.add(trophyGroup);
        addLabelAbove(b.x, 9.8, b.z, b.id, b.color);
      } else if (b.id === 'travels') {
        // Modern Airport Terminal + Control Tower + Orbiting Silver Model Plane
        const termMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
        const terminal = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.6, 5.8), termMat);
        terminal.position.y = 1.8;
        terminal.castShadow = true;
        g.add(terminal);
        const roofWing = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.3, 6.8), accentMat);
        roofWing.position.y = 3.75;
        g.add(roofWing);

        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 6.2, 12), termMat);
        tower.position.set(3.4, 3.1, -1.6);
        g.add(tower);
        const cab = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.95, 1.15, 12), accentMat);
        cab.position.set(3.4, 6.5, -1.6);
        g.add(cab);

        planePivot = new THREE.Group();
        planePivot.position.set(0, 7.6, 0);
        const planeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.72, roughness: 0.24 });
        const plane = new THREE.Group();
        const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 2.2, 12), planeMat);
        fuselage.rotation.x = Math.PI / 2;
        plane.add(fuselage);
        const wings = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.5), planeMat);
        plane.add(wings);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.35), accentMat);
        tail.position.set(0, 0.25, -0.88);
        plane.add(tail);
        plane.position.set(3.6, 0, 0);
        plane.rotation.z = 0.22;
        planePivot.add(plane);
        g.add(planePivot);
        addLabelAbove(b.x, 10.2, b.z, b.id, b.color);
      } else if (b.id === 'contact') {
        // Post / Signal Pavilion + Bobbing 3D Aquamarine Envelope
        const pavMat = new THREE.MeshStandardMaterial({ color: 0x2c3345, roughness: 0.7 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(7.8, 4.4, 6.0), pavMat);
        body.position.y = 2.2;
        body.castShadow = true;
        g.add(body);
        const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 5.8, 1.5, 4), darkMetal);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 5.15;
        g.add(roof);

        envelopeGroup = new THREE.Group();
        envelopeGroup.position.set(0, 6.8, 0);
        const envBody = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 0.24), accentMat);
        envelopeGroup.add(envBody);
        const flap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.72, 3), darkMetal);
        flap.rotation.z = Math.PI;
        flap.position.set(0, 0.25, 0.14);
        envelopeGroup.add(flap);
        g.add(envelopeGroup);
        addLabelAbove(b.x, 9.4, b.z, b.id, b.color);
      }

      markClickable(g, b.id);
      scene.add(g);
    });

    // About Me Monument set back in the South Grass Lawn
    const monGroup = new THREE.Group();
    monGroup.position.set(PARK_MONUMENT.x, 0, PARK_MONUMENT.z);
    const plinth1 = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.2, 0.5, 8), stoneMat);
    plinth1.position.y = 0.25;
    monGroup.add(plinth1);
    const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.0, 1.4), darkMetal);
    plinth2.position.y = 1.5;
    plinth2.castShadow = true;
    monGroup.add(plinth2);
    monumentCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.88, 0),
      new THREE.MeshStandardMaterial({
        color: 0x5eead4,
        emissive: 0x2dd4bf,
        emissiveIntensity: 0.45,
        roughness: 0.18,
        metalness: 0.4,
      })
    );
    monumentCrystal.position.y = 3.55;
    monGroup.add(monumentCrystal);
    markClickable(monGroup, PARK_MONUMENT.id);
    scene.add(monGroup);
    addLabelAbove(PARK_MONUMENT.x, 5.8, PARK_MONUMENT.z, PARK_MONUMENT.id, PARK_MONUMENT.color);

    // Subtle twilight fireflies
    const ffCount = 90;
    const ffPos = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 6 + Math.random() * 44;
      ffPos[i * 3] = Math.cos(a) * r;
      ffPos[i * 3 + 1] = 0.8 + Math.random() * 4.5;
      ffPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    const fireflies = new THREE.Points(
      ffGeo,
      new THREE.PointsMaterial({ color: 0x99f6e4, size: 0.16, transparent: true, opacity: 0.65 })
    );
    scene.add(fireflies);

    // Minimal Stylized Visitor Avatar
    const avatar = new THREE.Group();
    const avatarBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.44, 1.25, 14),
      new THREE.MeshStandardMaterial({ color: 0x5eead4, roughness: 0.35 })
    );
    avatarBody.position.y = 0.72;
    avatarBody.castShadow = true;
    avatar.add(avatarBody);
    const avatarHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4 })
    );
    avatarHead.position.y = 1.68;
    avatarHead.castShadow = true;
    avatar.add(avatarHead);
    avatar.position.set(0, 0, 8);
    scene.add(avatar);

    // Click-to-Walk Glowing Ground Target Marker
    const targetMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.72, 24),
      new THREE.MeshBasicMaterial({ color: 0x5eead4, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    targetMarker.rotation.x = -Math.PI / 2;
    targetMarker.position.y = 0.16;
    targetMarker.visible = false;
    scene.add(targetMarker);

    // Input State: Click/Tap-to-Walk + WASD/Arrows + Orbit Drag + Pinch/Wheel Zoom
    const keys = new Set();
    let walkTarget = null;
    let dragging = false;
    let moved = false;
    let prevX = 0;
    let prevY = 0;
    let pinchDist = null;
    let lastNearby = null;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        keys.add(k);
        walkTarget = null;
        targetMarker.visible = false;
      } else if (k === 'enter' && lastNearby) {
        onEnterRef.current(lastNearby);
      }
    };
    const onKeyUp = (e) => keys.delete(e.key.toLowerCase());

    const onPointerDown = (e) => {
      if (e.pointerType === 'touch' && pinchDist !== null) return;
      dragging = true;
      moved = false;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e) => {
      if (!dragging || pinchDist !== null) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
      camStateRef.current.yaw -= dx * 0.006;
      const nextPitch = Math.max(0.14, Math.min(1.28, camStateRef.current.pitch + dy * 0.005));
      camStateRef.current.pitch = nextPitch;
      setCamPitchDeg(Math.round((nextPitch * 180) / Math.PI));
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerUp = (e) => {
      if (!moved && pinchDist === null) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        const hits = raycaster.intersectObjects(clickableBuildings);
        if (hits.length > 0 && hits[0].object.userData?.buildingId) {
          onEnterRef.current(hits[0].object.userData.buildingId);
        } else {
          const groundHits = raycaster.intersectObject(ground);
          if (groundHits.length > 0) {
            const pt = groundHits[0].point;
            const r = Math.hypot(pt.x, pt.z);
            if (r > 4.9 && r < 54) {
              walkTarget = { x: pt.x, z: pt.z };
              targetMarker.position.set(pt.x, 0.16, pt.z);
              targetMarker.visible = true;
            }
          }
        }
      }
      dragging = false;
    };
    const onWheel = (e) => {
      e.preventDefault();
      camStateRef.current.dist = Math.max(7, Math.min(40, camStateRef.current.dist + e.deltaY * 0.015));
    };
    const onTouchStart = (e) => {
      if (e.touches.length === 2) {
        dragging = false;
        moved = true;
        pinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    };
    const onTouchMove = (e) => {
      if (e.touches.length === 2 && pinchDist !== null) {
        e.preventDefault();
        const nextDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        camStateRef.current.dist = Math.max(7, Math.min(40, camStateRef.current.dist + (pinchDist - nextDist) * 0.06));
        pinchDist = nextDist;
      }
    };
    const onTouchEnd = (e) => {
      if (e.touches.length < 2) pinchDist = null;
    };

    const dom = renderer.domElement;
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: false });
    dom.addEventListener('touchend', onTouchEnd);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight - 64;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let animId = 0;
    let frame = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      frame++;
      const tSec = frame * 0.016;

      // Keyboard movement relative to camera yaw
      let moveForward = 0;
      let moveRight = 0;
      if (keys.has('w') || keys.has('arrowup')) moveForward += 1;
      if (keys.has('s') || keys.has('arrowdown')) moveForward -= 1;
      if (keys.has('d') || keys.has('arrowright')) moveRight += 1;
      if (keys.has('a') || keys.has('arrowleft')) moveRight -= 1;

      const speed = 0.24;
      let vx = 0;
      let vz = 0;
      if (moveForward !== 0 || moveRight !== 0) {
        const yaw = camStateRef.current.yaw;
        const fx = -Math.sin(yaw);
        const fz = -Math.cos(yaw);
        const rx = Math.cos(yaw);
        const rz = -Math.sin(yaw);
        vx = fx * moveForward + rx * moveRight;
        vz = fz * moveForward + rz * moveRight;
        const len = Math.hypot(vx, vz) || 1;
        vx = (vx / len) * speed;
        vz = (vz / len) * speed;
      } else if (walkTarget) {
        const dx = walkTarget.x - avatar.position.x;
        const dz = walkTarget.z - avatar.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.45) {
          walkTarget = null;
          targetMarker.visible = false;
        } else {
          vx = (dx / dist) * speed;
          vz = (dz / dist) * speed;
          targetMarker.scale.setScalar(0.92 + Math.sin(tSec * 5) * 0.14);
        }
      }

      if (vx !== 0 || vz !== 0) {
        const nx = avatar.position.x + vx;
        const nz = avatar.position.z + vz;
        const distCenter = Math.hypot(nx, nz);
        if (distCenter > 4.7 && distCenter < 54) {
          avatar.position.x = nx;
          avatar.position.z = nz;
          avatar.rotation.y = Math.atan2(vx, vz);
        }
      }

      // Animate cascading fountain droplets
      const posArr = dropGeo.attributes.position.array;
      for (let i = 0; i < dropCount; i++) {
        const d = dropData[i];
        d.phase += d.speed;
        if (d.phase > 1) d.phase -= 1;
        const rad = d.startR + d.phase * 0.48;
        const y = d.startY - d.phase * d.phase * (d.startY - d.endY);
        posArr[i * 3] = Math.cos(d.angle) * rad;
        posArr[i * 3 + 1] = y;
        posArr[i * 3 + 2] = Math.sin(d.angle) * rad;
      }
      dropGeo.attributes.position.needsUpdate = true;

      if (trophyGroup) {
        trophyGroup.rotation.y += 0.015;
        trophyGroup.position.y = 6.2 + Math.sin(tSec * 2.1) * 0.2;
      }
      if (planePivot) planePivot.rotation.y += 0.014;
      if (envelopeGroup) {
        envelopeGroup.rotation.y += 0.01;
        envelopeGroup.position.y = 6.8 + Math.sin(tSec * 1.8) * 0.24;
      }
      if (monumentCrystal) {
        monumentCrystal.rotation.y += 0.018;
        monumentCrystal.position.y = 3.55 + Math.sin(tSec * 2.0) * 0.16;
      }
      fireflies.rotation.y += 0.0005;
      fireflies.position.y = Math.sin(tSec * 0.9) * 0.25;

      // Smooth Orbit Camera
      const { yaw, pitch, dist } = camStateRef.current;
      const horiz = Math.cos(pitch) * dist;
      const camX = avatar.position.x + Math.sin(yaw) * horiz;
      const camY = 1.6 + Math.sin(pitch) * dist;
      const camZ = avatar.position.z + Math.cos(yaw) * horiz;
      camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.14);
      camera.lookAt(avatar.position.x, 1.5, avatar.position.z);

      const near =
        PARK_BUILDINGS.find((b) => Math.hypot(avatar.position.x - b.x, avatar.position.z - b.z) < 10.5) ||
        (Math.hypot(avatar.position.x - PARK_MONUMENT.x, avatar.position.z - PARK_MONUMENT.z) < 5.0
          ? PARK_MONUMENT
          : null);
      const nearId = near ? near.id : null;
      if (nearId !== lastNearby) {
        lastNearby = nearId;
        setNearbyBuilding(nearId);
      }
      if (frame % 6 === 0) {
        setAvatarCoord({ x: avatar.position.x, z: avatar.position.z });
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('resize', onResize);
      labelTextures.forEach((tex) => tex.dispose());
      renderer.dispose();
    };
  }, [threeReady, lang]);

  const t = TRANSLATIONS[lang].park;

  return (
    <div className="relative w-full h-[calc(100vh-4rem)] mt-16 overflow-hidden select-none touch-none">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {!threeReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#111722] text-xs font-mono text-[#5EEAD4]">
          Loading 3D Park…
        </div>
      )}

      {/* Top-Left Controls & Camera Presets */}
      <div className="absolute top-4 left-4 flex flex-col gap-2 max-w-[calc(100%-9rem)]">
        <div className="px-3.5 py-2 rounded-2xl bg-[#16191E]/85 backdrop-blur-md border border-[#2A303B] text-[11px] text-[#CBD5E1]">
          {t.controlsHint}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: t.camFlat, p: 0.22, d: 13 },
            { label: t.camExplorer, p: 0.49, d: 16 },
            { label: t.camBird, p: 1.15, d: 28 },
          ].map((preset) => (
            <button
              key={preset.label}
              onClick={() => setCameraPreset(preset.p, preset.d)}
              className="px-2.5 py-1 rounded-full bg-[#16191E]/85 border border-[#2A303B] hover:border-[#5EEAD4]/55 text-[11px] text-[#CBD5E1] hover:text-[#5EEAD4] transition"
            >
              {preset.label}
            </button>
          ))}
          <span className="px-2.5 py-1 rounded-full bg-[#16191E]/75 border border-[#2A303B] text-[10px] font-mono text-[#94A3B8]">
            {t.camPitchLabel}: {camPitchDeg}°
          </span>
        </div>
      </div>

      {/* Top-Right Minimap */}
      <div className="hidden sm:flex flex-col items-center p-2.5 rounded-2xl bg-[#16191E]/85 backdrop-blur-md border border-[#2A303B] absolute top-4 right-4">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8] mb-1.5">{t.minimapTitle}</span>
        <div className="relative w-28 h-28 rounded-full bg-[#111722] border border-[#2A303B]">
          <div className="absolute inset-5 rounded-full border border-[#2A303B]/70" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#2DD4BF]/50" />
          {[...PARK_BUILDINGS, PARK_MONUMENT].map((b) => (
            <button
              key={b.id}
              onClick={() => onEnterPage(b.id)}
              title={t.buildings[b.id]}
              style={{
                left: `${50 + (b.x / 46) * 44}%`,
                top: `${50 + (b.z / 46) * 44}%`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#5EEAD4] hover:scale-150 transition"
            />
          ))}
          <div
            style={{
              left: `${50 + (avatarCoord.x / 46) * 44}%`,
              top: `${50 + (avatarCoord.z / 46) * 44}%`,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#F8FAFC] ring-2 ring-[#5EEAD4]/60"
          />
        </div>
      </div>

      {/* Bottom Center Proximity Prompt */}
      {nearbyBuilding && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20">
          <button
            onClick={() => onEnterPage(nearbyBuilding)}
            className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#16191E]/92 backdrop-blur-md border border-[#5EEAD4]/65 text-sm font-medium text-[#F1F5F9] shadow-2xl hover:bg-[#5EEAD4] hover:text-[#16191E] transition"
          >
            <span>
              {t.enterPrompt}: {t.buildings[nearbyBuilding]}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#5EEAD4]/20 text-[10px] font-mono">{t.pressE}</span>
          </button>
        </div>
      )}

      {/* Bottom-Left Exit 3D Button */}
      <button
        onClick={onExit3D}
        className="absolute bottom-5 left-5 px-4 py-2 rounded-full bg-[#16191E]/85 border border-[#2A303B] hover:border-[#5EEAD4]/55 text-xs text-[#CBD5E1] hover:text-[#5EEAD4] transition"
      >
        {t.exit3d}
      </button>
    </div>
  );
}

/* ============================================================================
   8. PAGES (Home, Employers, Photo & Video, Projects, Travels, About, Contact)
   ============================================================================ */

function HomePage({ lang, onNavigate, onEnable3D }) {
  const t = TRANSLATIONS[lang];
  const cardMeta = {
    employers: { Icon: Icons.Briefcase, gradient: 'from-[#1C2733] to-[#191E26]' },
    photography: { Icon: Icons.Camera, gradient: 'from-[#192A2D] to-[#191E26]' },
    projects: { Icon: Icons.Code2, gradient: 'from-[#232536] to-[#191E26]' },
    travels: { Icon: Icons.Globe, gradient: 'from-[#172C28] to-[#191E26]' },
    about: { Icon: Icons.User, gradient: 'from-[#1C2830] to-[#191E26]' },
    contact: { Icon: Icons.Mail, gradient: 'from-[#222230] to-[#191E26]' },
  };

  return (
    <div className="min-h-[calc(100vh-4.5rem)] flex flex-col items-center justify-center px-6 pt-24 pb-28">
      <div className="max-w-4xl w-full flex flex-col items-center space-y-12">
        <div className="flex flex-col items-center space-y-4">
          <JSLogo size={76} className="drop-shadow-[0_0_24px_rgba(94,234,212,0.22)]" />
          <h1 className="text-2xl sm:text-3xl font-light tracking-[0.26em] uppercase text-[#F1F5F9]">
            Joel Santo
          </h1>
        </div>

        {/* Balanced 3x2 Architectural Grid */}
        <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-4">
          {t.home.cards.map((card) => {
            const { Icon, gradient } = cardMeta[card.id];
            return (
              <button
                key={card.id}
                onClick={() => onNavigate(card.id)}
                className={`group relative h-40 sm:h-48 rounded-2xl bg-gradient-to-b ${gradient} border border-[#2A303B] hover:border-[#5EEAD4]/55 p-5 flex flex-col items-center justify-between transition-all duration-300 hover:-translate-y-1 shadow-lg`}
              >
                <div className="w-full flex justify-end">
                  <Icons.ArrowRight className="w-4 h-4 text-[#64748B] group-hover:text-[#5EEAD4] group-hover:translate-x-0.5 transition" />
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#16191E]/75 border border-[#2A303B] group-hover:border-[#5EEAD4]/40 flex items-center justify-center text-[#CBD5E1] group-hover:text-[#5EEAD4] transition">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="text-center space-y-0.5">
                  <div className="text-sm font-medium text-[#F1F5F9]">{card.title}</div>
                  <div className="text-[11px] text-[#94A3B8] hidden sm:block">{card.sub}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={onEnable3D}
            className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-[#1E2229] border border-[#2A303B] hover:border-[#5EEAD4]/60 text-xs font-medium text-[#CBD5E1] hover:text-[#5EEAD4] transition shadow-md"
          >
            <Icons.Compass className="w-4 h-4 text-[#5EEAD4]" />
            <span>{t.home.explore3d}</span>
          </button>
          <button
            onClick={() => onNavigate('games')}
            className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-[#1E2229] border border-[#2A303B] hover:border-[#5EEAD4]/60 text-xs font-medium text-[#CBD5E1] hover:text-[#5EEAD4] transition shadow-md"
          >
            <Icons.Dice className="w-4 h-4 text-[#5EEAD4]" />
            <span>{t.home.gamesCta}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function EmployersPage({ lang, onOpenCV, onNavigateContact }) {
  const t = TRANSLATIONS[lang].employers;
  return (
    <div className="max-w-5xl mx-auto px-6 pt-28 pb-28 space-y-12">
      <div className="p-7 sm:p-10 rounded-3xl bg-[#1E2229] border border-[#2A303B] flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="space-y-2.5">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#5EEAD4]">{t.tag}</div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#F1F5F9]">{t.roleMain}</h2>
          <p className="text-sm sm:text-base text-[#94A3B8] font-medium">{t.roleSub}</p>
          <p className="text-xs text-[#94A3B8] pt-1">
            {t.location} · <span className="text-[#CBD5E1]">{t.availability}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            onClick={onOpenCV}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5EEAD4] text-[#16191E] text-xs font-semibold hover:bg-[#2DD4BF] transition"
          >
            <Icons.Printer className="w-4 h-4" />
            <span>{t.viewCv}</span>
          </button>
          <button
            onClick={() => onNavigateContact('career')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#16191E] border border-[#2A303B] hover:border-[#5EEAD4]/50 text-xs font-medium text-[#E2E8F0] transition"
          >
            <Icons.Mail className="w-4 h-4 text-[#5EEAD4]" />
            <span>{t.contactBtn}</span>
          </button>
        </div>
      </div>

      <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed max-w-3xl">
        {EMPLOYER_DATA.summary[lang]}
      </p>

      <section className="space-y-4">
        <h3 className="text-sm font-mono uppercase tracking-widest text-[#5EEAD4]">{t.expTitle}</h3>
        <div className="space-y-4">
          {EMPLOYER_DATA.experience.map((exp, idx) => (
            <div key={idx} className="p-6 rounded-2xl bg-[#1E2229] border border-[#2A303B] space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <div>
                  <div className="text-base font-medium text-[#F1F5F9]">{exp.role[lang]}</div>
                  <div className="text-xs text-[#5EEAD4]/90">{exp.org}</div>
                </div>
                <span className="text-xs font-mono text-[#94A3B8]">{exp.period}</span>
              </div>
              <ul className="list-disc list-inside space-y-1 text-xs sm:text-sm text-[#CBD5E1]">
                {exp.bullets[lang].map((b, bi) => (
                  <li key={bi}>{b}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-mono uppercase tracking-widest text-[#5EEAD4]">{t.projectTitle}</h3>
        <div className="p-6 rounded-2xl bg-[#1E2229] border border-[#2A303B] space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <div>
              <div className="text-base font-medium text-[#F1F5F9]">{EMPLOYER_DATA.project.role[lang]}</div>
              <div className="text-xs text-[#5EEAD4]/90">{EMPLOYER_DATA.project.org}</div>
            </div>
            <span className="text-xs font-mono text-[#94A3B8]">{EMPLOYER_DATA.project.period}</span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-xs sm:text-sm text-[#CBD5E1]">
            {EMPLOYER_DATA.project.bullets[lang].map((b, bi) => (
              <li key={bi}>{b}</li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-[#94A3B8]">
          {t.militaryTitle}: <span className="text-[#CBD5E1]">{t.militaryEntry}</span>
        </p>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-mono uppercase tracking-widest text-[#5EEAD4]">{t.eduTitle}</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {EMPLOYER_DATA.education.map((edu, idx) => (
            <div key={idx} className="p-5 rounded-2xl bg-[#1E2229] border border-[#2A303B] space-y-2">
              <div className="text-[11px] font-mono text-[#5EEAD4]">{edu.period}</div>
              <div className="text-sm font-semibold text-[#F1F5F9]">{edu.institution}</div>
              <div className="text-xs text-[#CBD5E1]">{edu.degree[lang]}</div>
              {edu.details[lang] && <p className="text-[11px] text-[#94A3B8] leading-relaxed pt-1">{edu.details[lang]}</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h3 className="text-sm font-mono uppercase tracking-widest text-[#5EEAD4]">{t.hackTitle}</h3>
          <p className="text-xs text-[#94A3B8] mt-0.5">{t.hackSub}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {EMPLOYER_DATA.hackathons.map((h, idx) => (
            <div key={idx} className="p-5 rounded-2xl bg-[#1E2229] border border-[#2A303B] space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#5EEAD4]">
                <span>{h.date}</span>
                <span className="px-2 py-0.5 rounded-full border border-[#5EEAD4]/40 text-[10px] uppercase tracking-wider text-[#5EEAD4]/90">
                  {t.hackBadge}
                </span>
              </div>
              <div className="text-sm font-semibold text-[#F1F5F9]">{h.name}</div>
              <div className="text-xs text-[#94A3B8]">{h.location}</div>
              <div className="text-xs text-[#CBD5E1] pt-1">{h.focus[lang]}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-mono uppercase tracking-widest text-[#5EEAD4]">{t.skillsTitle}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {EMPLOYER_DATA.skills.map((grp, idx) => (
            <div key={idx} className="p-5 rounded-2xl bg-[#1E2229] border border-[#2A303B] space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#F1F5F9]">{grp.group[lang]}</div>
              <div className="flex flex-wrap gap-1.5">
                {grp.items[lang].map((item) => (
                  <span
                    key={item}
                    className="px-2.5 py-1 rounded-lg bg-[#16191E] border border-[#2A303B] text-[11px] text-[#CBD5E1]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

const GALLERY_CATEGORY_ORDER = ['automotive', 'drone', 'landscape', 'urban', 'astro', 'life'];

function formatCategoryLabel(slug, lang) {
  const known = TRANSLATIONS[lang]?.photography?.filters?.[slug];
  if (known) return known;
  return slug
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function parseExternalVideoUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return { embedUrl: null, autoThumb: null };
  const ytMatch = rawUrl.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  if (ytMatch) {
    const id = ytMatch[1];
    return {
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
      autoThumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    };
  }
  const vimeoMatch = rawUrl.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch) {
    return {
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`,
      autoThumb: null,
    };
  }
  return { embedUrl: null, autoThumb: null };
}

const LOCAL_GALLERY_FILES = import.meta.glob(
  './assets/gallery/**/*.{jpg,jpeg,JPG,JPEG,png,PNG,webp,WEBP,mp4,MP4,webm,WEBM}',
  { eager: true, import: 'default' }
);

const AUTO_GALLERY_ITEMS = (() => {
  const thumbMap = new Map();
  const mainEntries = [];

  for (const [path, url] of Object.entries(LOCAL_GALLERY_FILES)) {
    if (/\.thumb\.webp$/i.test(path)) {
      thumbMap.set(path.replace(/\.thumb\.webp$/i, '').toLowerCase(), url);
    } else {
      mainEntries.push([path, url]);
    }
  }

  mainEntries.sort(([a], [b]) => a.localeCompare(b));

  const localItems = mainEntries.map(([path, url], idx) => {
    const parts = path.split('/');
    const fileName = parts[parts.length - 1] || `media-${idx + 1}`;
    const folder = (parts[parts.length - 2] || 'landscape').toLowerCase();
    const cat = folder === 'gallery' ? 'landscape' : folder;
    const isVideo = /\.(mp4|webm)$/i.test(fileName);
    const stemKey = path.replace(/\.[^.]+$/, '').toLowerCase();
    const thumb = thumbMap.get(stemKey) || null;
    const stemName = fileName.replace(/\.[^.]+$/, '');
    const splitMatch = stemName.match(/^(.*?)(?:__|,\s*_?)(.+)$/);
    const rawTitlePart = splitMatch ? splitMatch[1] : stemName;
    const rawLocPart = splitMatch ? splitMatch[2] : null;
    const formatSegment = (seg) =>
      (seg || '')
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    const cleanTitle = formatSegment(rawTitlePart);
    const cleanLoc = rawLocPart ? formatSegment(rawLocPart) : null;
    const manifestEntry = GALLERY_MANIFEST?.[`${cat}/${fileName}`.toLowerCase()];
    const aspect =
      manifestEntry && manifestEntry.w && manifestEntry.h
        ? manifestEntry.w / manifestEntry.h
        : isVideo
          ? 16 / 9
          : 1.5;
    return {
      id: `local_${idx}`,
      cat,
      isVideo,
      src: url,
      thumb: isVideo ? null : thumb || url,
      embedUrl: null,
      aspect,
      title: { en: cleanTitle || `Media ${idx + 1}`, de: cleanTitle || `Medium ${idx + 1}` },
      loc: cleanLoc,
      specs: isVideo ? 'Video' : 'Photo',
      grad: 'from-[#16202C] via-[#1B2532] to-[#12161E]',
    };
  });

  const externalItems = (Array.isArray(EXTERNAL_GALLERY_VIDEOS) ? EXTERNAL_GALLERY_VIDEOS : [])
    .filter((entry) => entry && typeof entry.url === 'string' && entry.url.trim().length > 0)
    .map((entry, idx) => {
      const cat = String(entry.category || 'drone').trim().toLowerCase();
      const { embedUrl, autoThumb } = parseExternalVideoUrl(entry.url.trim());
      const titleObj =
        typeof entry.title === 'object' && entry.title !== null
          ? { en: entry.title.en || entry.title.de || `Video ${idx + 1}`, de: entry.title.de || entry.title.en || `Video ${idx + 1}` }
          : { en: String(entry.title || `Video ${idx + 1}`), de: String(entry.title || `Video ${idx + 1}`) };
      return {
        id: `ext_vid_${idx}`,
        cat,
        isVideo: true,
        src: embedUrl ? null : entry.url.trim(),
        thumb: entry.thumbnail || autoThumb || null,
        embedUrl,
        aspect: 16 / 9,
        title: titleObj,
        loc: entry.location || null,
        specs: entry.specs || '4K Video',
        grad: 'from-[#14232E] via-[#1A2936] to-[#10161E]',
      };
    });

  return [...localItems, ...externalItems];
})();

function shuffleGalleryItems(list) {
  if (!Array.isArray(list) || list.length <= 1) return [...(list || [])];
  const byCat = new Map();
  for (const item of list) {
    const key = item.cat || 'other';
    if (!byCat.has(key)) byCat.set(key, []);
    byCat.get(key).push(item);
  }

  // Fisher-Yates inside each category, then scatter categories evenly across [0, 1]
  // so no single category clumps together while still feeling genuinely randomized.
  const weighted = [];
  for (const group of byCat.values()) {
    for (let i = group.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [group[i], group[j]] = [group[j], group[i]];
    }
    const phase = Math.random();
    const n = group.length;
    for (let i = 0; i < n; i += 1) {
      const jitter = (Math.random() - 0.5) * (0.65 / n);
      const pos = ((i + 0.5) / n + phase + jitter + 1) % 1;
      weighted.push({ item: group[i], pos });
    }
  }

  weighted.sort((a, b) => a.pos - b.pos);
  return weighted.map((w) => w.item);
}

// Build zero-crop editorial spreads: alternates asymmetric "1 Big Hero + 2 Stacked"
// spreads with justified 2-photo and 3-photo rows so every image renders at its exact
// natural aspect ratio with flush edges and varied visual scale.
function buildEditorialSpreads(list, aspectMap, spreadOffset = 0) {
  const getAr = (item) => aspectMap[item.id] || item.aspect || 1.5;
  const spreads = [];
  if (list.length === 0) return spreads;
  if (list.length === 1) {
    spreads.push({ type: 'single', items: [list[0]] });
    return spreads;
  }

  // Rhythm of spread styles; avoids leaving a lonely 1-item orphan at the bottom.
  const rhythm = ['hero-left', 'row-2', 'row-3', 'hero-right', 'row-2'];
  let i = 0;
  let step = spreadOffset;

  while (i < list.length) {
    const rem = list.length - i;
    if (rem === 1) {
      spreads.push({ type: 'single', items: [list[i]] });
      break;
    }
    if (rem === 2) {
      spreads.push({ type: 'row', items: list.slice(i, i + 2) });
      break;
    }
    if (rem === 4) {
      spreads.push({ type: 'row', items: list.slice(i, i + 2) });
      spreads.push({ type: 'row', items: list.slice(i + 2, i + 4) });
      break;
    }

    let kind = rhythm[step % rhythm.length];
    if (rem === 3 && kind === 'row-2') kind = 'hero-left';
    if (rem === 5 && kind === 'row-3') kind = 'hero-left';
    step += 1;

    if ((kind === 'hero-left' || kind === 'hero-right') && rem >= 3) {
      const slice = list.slice(i, i + 3);
      // Prefer a landscape photo in the big hero slot so the 1+2 spread stays balanced.
      const heroIdx = slice.findIndex((it) => getAr(it) >= 1.1);
      if (heroIdx >= 0) {
        const hero = slice[heroIdx];
        const stack = slice.filter((_, idx) => idx !== heroIdx);
        const a = getAr(hero);
        const b = getAr(stack[0]);
        const c = getAr(stack[1]);
        // Exact gap-compensated flex split on ~1104px desktop width (16px gap)
        const W = 1104;
        const g = 16;
        const S = 1 / b + 1 / c;
        const wHero = ((W - g) * S + g) / (1 / a + S);
        const wStack = Math.max(120, W - g - wHero);
        spreads.push({
          type: kind,
          hero,
          stack,
          heroFlex: wHero,
          stackFlex: wStack,
        });
        i += 3;
        continue;
      }
      // If all 3 are vertical portraits, a clean 3-photo row looks far better
      spreads.push({ type: 'row', items: slice });
      i += 3;
    } else if (kind === 'row-3' && rem >= 3) {
      spreads.push({ type: 'row', items: list.slice(i, i + 3) });
      i += 3;
    } else {
      spreads.push({ type: 'row', items: list.slice(i, i + 2) });
      i += 2;
    }
  }

  return spreads;
}

const INITIAL_SHUFFLED_GALLERY = shuffleGalleryItems(
  AUTO_GALLERY_ITEMS.length > 0 ? AUTO_GALLERY_ITEMS : GALLERY_ITEMS
);

function GalleryPhotoCard({ item, lang, featured = false, onOpen, onMeasure }) {
  const catLabel = formatCategoryLabel(item.cat, lang);
  const subtitleLine = [item.loc || catLabel, item.specs].filter(Boolean).join(' · ');
  const hasVisual = Boolean(item.thumb || item.src);
  const primarySrc = featured ? item.src || item.thumb : item.thumb || item.src;
  const imgSrcSet =
    item.thumb && item.src && item.thumb !== item.src
      ? `${item.thumb} 1600w, ${item.src} 2400w`
      : undefined;

  return (
    <button
      onClick={() => onOpen(item)}
      className={`group relative block w-full rounded-2xl overflow-hidden border border-[#2A303B]/90 hover:border-[#5EEAD4]/60 hover:shadow-[0_14px_38px_-14px_rgba(94,234,212,0.22)] bg-gradient-to-br ${item.grad} text-left transition-all duration-300 hover:-translate-y-0.5`}
    >
      {primarySrc && !item.isVideo ? (
        <img
          src={primarySrc}
          srcSet={imgSrcSet}
          sizes={featured ? '(max-width: 768px) 100vw, 68vw' : '(max-width: 768px) 100vw, 45vw'}
          alt={item.title[lang]}
          loading="lazy"
          decoding="async"
          onLoad={(e) => {
            const { naturalWidth, naturalHeight } = e.currentTarget;
            if (naturalWidth && naturalHeight && onMeasure) {
              onMeasure(item.id, naturalWidth / naturalHeight);
            }
          }}
          className="w-full h-auto block transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
      ) : item.thumb && item.isVideo ? (
        <img
          src={item.thumb}
          alt={item.title[lang]}
          loading="lazy"
          decoding="async"
          className="w-full aspect-video object-cover block transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
      ) : item.src && item.isVideo ? (
        <video
          src={item.src}
          muted
          playsInline
          preload="metadata"
          className="w-full aspect-video object-cover block transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full aspect-[3/2]" />
      )}

      {hasVisual && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#0B0D11]/88 via-[#0B0D11]/35 to-transparent" />
      )}

      <div className="pointer-events-none absolute inset-0 p-4 sm:p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between w-full">
          <span className="px-2.5 py-1 rounded-full bg-[#0B0D11]/55 backdrop-blur-md border border-white/10 text-[10px] font-mono text-[#5EEAD4] uppercase tracking-wider">
            {catLabel}
          </span>
          {(item.isVideo || item.cat === 'drone') && (
            <span className="w-8 h-8 rounded-full bg-[#0B0D11]/65 backdrop-blur-md border border-white/15 flex items-center justify-center group-hover:border-[#5EEAD4]/60 transition">
              <Icons.Play className="w-3.5 h-3.5 text-[#F1F5F9] group-hover:text-[#5EEAD4]" />
            </span>
          )}
        </div>
        <div className="space-y-0.5">
          <div
            className={`${
              featured ? 'text-base sm:text-lg' : 'text-sm'
            } font-medium text-[#F1F5F9] leading-snug drop-shadow`}
          >
            {item.title[lang]}
          </div>
          <div className="text-[11px] text-[#CBD5E1]/90 drop-shadow">{subtitleLine}</div>
        </div>
      </div>
    </button>
  );
}

function PhotographyPage({ lang, onNavigateContact }) {
  const t = TRANSLATIONS[lang].photography;
  const [filter, setFilter] = useState('all');
  const [activeItem, setActiveItem] = useState(null);
  const [orderedItems, setOrderedItems] = useState(INITIAL_SHUFFLED_GALLERY);
  const [spreadOffset, setSpreadOffset] = useState(0);
  const [aspectMap, setAspectMap] = useState({});

  const hasRealMedia = AUTO_GALLERY_ITEMS.length > 0;
  const items = orderedItems;

  const handleMeasure = useCallback((id, ar) => {
    setAspectMap((prev) => {
      if (prev[id] && Math.abs(prev[id] - ar) < 0.01) return prev;
      return { ...prev, [id]: ar };
    });
  }, []);

  const handleShuffle = useCallback(() => {
    setOrderedItems((prev) => shuffleGalleryItems(prev));
    setSpreadOffset((prev) => (prev + 1) % 5);
  }, []);

  const filterKeys = useMemo(() => {
    const present = new Set(items.map((i) => i.cat));
    const orderedKnown = GALLERY_CATEGORY_ORDER.filter((k) => present.has(k));
    const customExtras = [...present]
      .filter((k) => !GALLERY_CATEGORY_ORDER.includes(k))
      .sort((a, b) => a.localeCompare(b));
    return ['all', ...orderedKnown, ...customExtras];
  }, [items]);

  const categoryCounts = useMemo(() => {
    const counts = { all: items.length };
    for (const item of items) {
      counts[item.cat] = (counts[item.cat] || 0) + 1;
    }
    return counts;
  }, [items]);

  const activeFilter = filterKeys.includes(filter) ? filter : 'all';
  const visible = useMemo(
    () => (activeFilter === 'all' ? items : items.filter((i) => i.cat === activeFilter)),
    [items, activeFilter]
  );

  const spreads = useMemo(
    () => buildEditorialSpreads(visible, aspectMap, spreadOffset),
    [visible, aspectMap, spreadOffset]
  );

  const activeIndex = useMemo(
    () => (activeItem ? visible.findIndex((i) => i.id === activeItem.id) : -1),
    [visible, activeItem]
  );

  const stepLightbox = useCallback(
    (delta) => {
      if (visible.length <= 1 || activeIndex < 0) return;
      const nextIdx = (activeIndex + delta + visible.length) % visible.length;
      setActiveItem(visible[nextIdx]);
    },
    [visible, activeIndex]
  );

  useEffect(() => {
    if (!activeItem) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveItem(null);
      else if (e.key === 'ArrowRight') stepLightbox(1);
      else if (e.key === 'ArrowLeft') stepLightbox(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeItem, stepLightbox]);

  return (
    <div className="max-w-6xl mx-auto px-6 pt-28 pb-28 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#5EEAD4]">{t.tag}</div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#F1F5F9]">{t.title}</h2>
          <p className="text-sm text-[#94A3B8] max-w-xl">{t.subtitle}</p>
        </div>
        <button
          onClick={() => onNavigateContact('photo')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E2229] border border-[#2A303B] hover:border-[#5EEAD4]/55 text-xs font-medium text-[#5EEAD4] transition self-start"
        >
          <Icons.Camera className="w-4 h-4" />
          <span>{t.bookCta}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {filterKeys.map((key) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-3.5 py-1.5 rounded-full text-xs border transition inline-flex items-center gap-1.5 ${
                activeFilter === key
                  ? 'bg-[#5EEAD4] text-[#16191E] border-[#5EEAD4] font-semibold'
                  : 'bg-[#1E2229] text-[#CBD5E1] border-[#2A303B] hover:border-[#5EEAD4]/40'
              }`}
            >
              <span>{formatCategoryLabel(key, lang)}</span>
              {hasRealMedia && (
                <span
                  className={`text-[10px] font-mono ${
                    activeFilter === key ? 'text-[#16191E]/75' : 'text-[#64748B]'
                  }`}
                >
                  {categoryCounts[key] || 0}
                </span>
              )}
            </button>
          ))}
        </div>
        {visible.length > 1 && (
          <button
            onClick={handleShuffle}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs bg-[#1E2229] text-[#94A3B8] border border-[#2A303B] hover:border-[#5EEAD4]/45 hover:text-[#5EEAD4] transition"
            title={lang === 'de' ? 'Reihenfolge neu mischen' : 'Shuffle gallery layout'}
          >
            <Icons.Shuffle className="w-3.5 h-3.5" />
            <span>{lang === 'de' ? 'Mischen' : 'Shuffle'}</span>
          </button>
        )}
      </div>

      <div className="space-y-4">
        {spreads.map((spread, sIdx) => {
          if (spread.type === 'single') {
            return (
              <div key={`spread_${sIdx}`} className="max-w-3xl mx-auto">
                <GalleryPhotoCard
                  item={spread.items[0]}
                  lang={lang}
                  featured
                  onOpen={setActiveItem}
                  onMeasure={handleMeasure}
                />
              </div>
            );
          }

          if (spread.type === 'hero-left' || spread.type === 'hero-right') {
            const heroCol = (
              <div
                style={{ '--g-flex': spread.heroFlex }}
                className="w-full min-w-0 md:w-auto md:[flex:var(--g-flex)_1_0%]"
              >
                <GalleryPhotoCard
                  item={spread.hero}
                  lang={lang}
                  featured
                  onOpen={setActiveItem}
                  onMeasure={handleMeasure}
                />
              </div>
            );
            const stackCol = (
              <div
                style={{ '--g-flex': spread.stackFlex }}
                className="w-full min-w-0 md:w-auto md:[flex:var(--g-flex)_1_0%] flex flex-col gap-4"
              >
                {spread.stack.map((it) => (
                  <GalleryPhotoCard
                    key={it.id}
                    item={it}
                    lang={lang}
                    onOpen={setActiveItem}
                    onMeasure={handleMeasure}
                  />
                ))}
              </div>
            );
            return (
              <div key={`spread_${sIdx}`} className="flex flex-col md:flex-row gap-4 items-start">
                {spread.type === 'hero-left' ? (
                  <>
                    {heroCol}
                    {stackCol}
                  </>
                ) : (
                  <>
                    {stackCol}
                    {heroCol}
                  </>
                )}
              </div>
            );
          }

          return (
            <div key={`spread_${sIdx}`} className="flex flex-col md:flex-row gap-4 items-start">
              {spread.items.map((item) => {
                const ar = aspectMap[item.id] || item.aspect || 1.5;
                return (
                  <div
                    key={item.id}
                    style={{ '--g-flex': ar }}
                    className="w-full min-w-0 md:w-auto md:[flex:var(--g-flex)_1_0%]"
                  >
                    <GalleryPhotoCard
                      item={item}
                      lang={lang}
                      featured={spread.items.length === 2}
                      onOpen={setActiveItem}
                      onMeasure={handleMeasure}
                    />
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {!hasRealMedia && <p className="text-xs font-mono text-[#64748B]">{t.mediaNote}</p>}

      {activeItem && (
        <div
          onClick={() => setActiveItem(null)}
          className="fixed inset-0 z-50 bg-[#0B0D11]/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl rounded-3xl bg-[#1E2229] border border-[#2A303B] overflow-hidden shadow-2xl"
          >
            {visible.length > 1 && (
              <>
                <button
                  onClick={() => stepLightbox(-1)}
                  aria-label="Previous"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-[#0B0D11]/75 border border-[#2A303B] text-[#CBD5E1] hover:text-[#5EEAD4] hover:border-[#5EEAD4]/50 transition"
                >
                  <Icons.ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => stepLightbox(1)}
                  aria-label="Next"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-[#0B0D11]/75 border border-[#2A303B] text-[#CBD5E1] hover:text-[#5EEAD4] hover:border-[#5EEAD4]/50 transition"
                >
                  <Icons.ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
            {activeItem.embedUrl ? (
              <div className="bg-[#0B0D11] aspect-video w-full">
                <iframe
                  src={activeItem.embedUrl}
                  title={activeItem.title[lang]}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : activeItem.src && !activeItem.isVideo ? (
              <div className="bg-[#0B0D11] flex items-center justify-center max-h-[78vh] overflow-hidden">
                <img
                  src={activeItem.src}
                  alt={activeItem.title[lang]}
                  className="max-h-[78vh] w-full object-contain"
                />
              </div>
            ) : activeItem.src && activeItem.isVideo ? (
              <div className="bg-[#0B0D11] flex items-center justify-center max-h-[78vh] overflow-hidden">
                <video src={activeItem.src} controls autoPlay playsInline className="max-h-[78vh] w-full" />
              </div>
            ) : (
              <div className={`h-72 sm:h-96 bg-gradient-to-br ${activeItem.grad} flex items-center justify-center p-6`}>
                <div className="text-center space-y-2">
                  <Icons.Camera className="w-8 h-8 text-[#5EEAD4] mx-auto opacity-80" />
                  <div className="text-xs font-mono text-[#CBD5E1]">{activeItem.specs}</div>
                </div>
              </div>
            )}
            <div className="p-5 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-base font-medium text-[#F1F5F9] truncate">{activeItem.title[lang]}</div>
                <div className="text-xs text-[#94A3B8]">
                  {[activeItem.loc || formatCategoryLabel(activeItem.cat, lang), activeItem.specs]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {visible.length > 1 && activeIndex >= 0 && (
                  <span className="text-xs font-mono text-[#64748B]">
                    {activeIndex + 1} / {visible.length}
                  </span>
                )}
                <button
                  onClick={() => setActiveItem(null)}
                  aria-label="Close"
                  className="p-2 rounded-lg text-[#94A3B8] hover:text-[#F1F5F9]"
                >
                  <Icons.X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ProjectsPage({ lang }) {
  const t = TRANSLATIONS[lang].projects;
  return (
    <div className="max-w-5xl mx-auto px-6 pt-28 pb-28 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#5EEAD4]">{t.tag}</div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#F1F5F9]">{t.title}</h2>
          <p className="text-sm text-[#94A3B8] max-w-xl">{t.subtitle}</p>
        </div>
        <a
          href="https://github.com/joelandreasanto"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E2229] border border-[#2A303B] hover:border-[#5EEAD4]/55 text-xs font-medium text-[#CBD5E1] hover:text-[#5EEAD4] transition self-start"
        >
          <Icons.Code2 className="w-4 h-4 text-[#5EEAD4]" />
          <span>{t.viewGithub}</span>
          <Icons.ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {PROJECTS_DATA.map((proj) => (
          <div
            key={proj.id}
            className="p-6 rounded-2xl bg-[#1E2229] border border-[#2A303B] hover:border-[#5EEAD4]/40 transition flex flex-col justify-between space-y-5"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#5EEAD4]/15 text-[#5EEAD4] text-[10px] font-mono uppercase">
                  {t.statusLabels[proj.status]}
                </span>
                <div className="flex items-center gap-3">
                  {proj.open && (
                    <a href={proj.open} className="text-xs text-[#5EEAD4] hover:text-[#8DF7E7] inline-flex items-center gap-1">
                      <span>{t.openLabel}</span>
                    </a>
                  )}
                  {proj.link && (
                    <a
                      href={proj.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#94A3B8] hover:text-[#5EEAD4] inline-flex items-center gap-1"
                    >
                      <span>GitHub</span>
                      <Icons.ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
              <h3 className="text-lg font-semibold text-[#F1F5F9]">{proj.title}</h3>
              <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">{proj.desc[lang]}</p>
              <p className="text-[11px] sm:text-xs text-[#94A3B8] leading-relaxed">
                <span className="font-mono uppercase tracking-wider text-[#5EEAD4]/80">{t.howLabel}: </span>
                {proj.how[lang]}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {proj.stack.map((tech) => (
                <span
                  key={tech}
                  className="px-2.5 py-1 rounded-lg bg-[#16191E] border border-[#2A303B] text-[11px] font-mono text-[#94A3B8]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TravelsPage({ lang }) {
  const t = TRANSLATIONS[lang].travels;
  const [selectedDest, setSelectedDest] = useState(TRAVEL_DESTINATIONS[0]);
  const [moonTrueScale, setMoonTrueScale] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);

  const continents = useMemo(() => new Set(TRAVEL_DESTINATIONS.map((d) => d.region)).size, []);

  return (
    <div className="max-w-5xl mx-auto px-6 pt-28 pb-28 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#5EEAD4]">{t.tag}</div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#F1F5F9]">{t.title}</h2>
          <p className="text-sm text-[#94A3B8] max-w-2xl">{t.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setMoonTrueScale((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs transition ${
              moonTrueScale
                ? 'bg-[#5EEAD4]/15 border-[#5EEAD4]/60 text-[#5EEAD4]'
                : 'bg-[#1E2229] border-[#2A303B] hover:border-[#5EEAD4]/50 text-[#CBD5E1]'
            }`}
          >
            <Icons.Moon className="w-3.5 h-3.5 text-[#5EEAD4]" />
            <span>{moonTrueScale ? t.moonScaleReal : t.moonScaleClose}</span>
          </button>
          <button
            onClick={() => setAutoRotate((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1E2229] border border-[#2A303B] hover:border-[#5EEAD4]/50 text-xs text-[#CBD5E1]"
          >
            <Icons.Globe className="w-3.5 h-3.5 text-[#5EEAD4]" />
            <span>{autoRotate ? t.autoRotateOn : t.autoRotateOff}</span>
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-[#1E2229] border border-[#2A303B]">
          <div className="text-xl sm:text-2xl font-semibold text-[#5EEAD4]">{TRAVEL_DESTINATIONS.length}</div>
          <div className="text-[11px] text-[#94A3B8]">{t.countriesLabel}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#1E2229] border border-[#2A303B]">
          <div className="text-xl sm:text-2xl font-semibold text-[#F1F5F9]">{continents}</div>
          <div className="text-[11px] text-[#94A3B8]">{t.continentsLabel}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#1E2229] border border-[#2A303B]">
          <div className="text-xl sm:text-2xl font-semibold text-[#A7F3D0]">CH</div>
          <div className="text-[11px] text-[#94A3B8]">{t.homeLabel}</div>
        </div>
      </div>

      {/* 3D Progressive 4K Globe */}
      <ThreeSpaceGlobe
        destinations={TRAVEL_DESTINATIONS}
        selectedDest={selectedDest}
        onSelectDest={setSelectedDest}
        moonTrueScale={moonTrueScale}
        autoRotate={autoRotate}
        loadingText={t.loadingMap}
      />

      {/* Selected Destination Detail */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#1E2229] border border-[#5EEAD4]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Icons.MapPin className="w-4 h-4 text-[#5EEAD4]" />
            <span className="text-base font-semibold text-[#F1F5F9]">{selectedDest.name[lang]}</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#16191E] text-[#94A3B8]">
              {selectedDest.region}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#CBD5E1]">{selectedDest.note[lang]}</p>
        </div>
        <span className="text-[11px] font-mono text-[#64748B] shrink-0">
          {selectedDest.lat.toFixed(2)}°, {selectedDest.lng.toFixed(2)}°
        </span>
      </div>

      {/* Interactive Country Index Pills */}
      <div className="flex flex-wrap gap-2">
        {TRAVEL_DESTINATIONS.map((d) => {
          const active = selectedDest?.id === d.id;
          return (
            <button
              key={d.id}
              onClick={() => setSelectedDest(d)}
              className={`px-3 py-1.5 rounded-full text-xs border transition ${
                active
                  ? 'bg-[#5EEAD4] text-[#16191E] border-[#5EEAD4] font-semibold'
                  : 'bg-[#1E2229] text-[#CBD5E1] border-[#2A303B] hover:border-[#5EEAD4]/50'
              }`}
            >
              {d.name[lang]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function AboutPage({ lang }) {
  const t = TRANSLATIONS[lang];
  const [imgSrc, setImgSrc] = useState('/media/profile.png');
  const [imgError, setImgError] = useState(false);

  return (
    <div className="max-w-4xl mx-auto px-6 pt-28 pb-28 space-y-10">
      <div className="p-7 sm:p-10 rounded-3xl bg-[#1E2229] border border-[#2A303B] grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-4 flex flex-col items-center space-y-2">
          <div className="w-44 h-44 sm:w-48 sm:h-48 rounded-3xl overflow-hidden border border-[#5EEAD4]/35 bg-[#16191E] flex items-center justify-center shadow-xl">
            {!imgError ? (
              <img
                src={imgSrc}
                alt="Joel Santo"
                onError={() => {
                  if (imgSrc === '/media/profile.png') setImgSrc('/media/profile.jpg');
                  else setImgError(true);
                }}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 p-4 text-center">
                <JSLogo size={54} />
                <span className="text-[10px] font-mono text-[#64748B]">{t.about.photoHint}</span>
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-8 space-y-3">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#5EEAD4]">{t.about.tag}</div>
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#F1F5F9]">{t.about.title}</h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] font-medium">{t.about.subtitle}</p>
          <div className="space-y-2.5 pt-2">
            {t.about.bio.map((para, idx) => (
              <p key={idx} className="text-sm text-[#CBD5E1] leading-relaxed">
                {para}
              </p>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-[#1E2229] border border-[#2A303B] space-y-4">
          <h3 className="text-xs font-mono uppercase tracking-widest text-[#5EEAD4]">{t.about.currentlyTitle}</h3>
          <ul className="space-y-2.5 text-xs sm:text-sm text-[#CBD5E1]">
            {t.about.currentlyItems.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#5EEAD4] mt-2 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-6 rounded-2xl bg-[#1E2229] border border-[#2A303B] space-y-4">
          <h3 className="text-xs font-mono uppercase tracking-widest text-[#5EEAD4]">{t.about.interestsTitle}</h3>
          <div className="flex flex-wrap gap-2">
            {t.about.interests.map((interest) => (
              <span
                key={interest}
                className="px-3 py-1.5 rounded-xl bg-[#16191E] border border-[#2A303B] text-xs text-[#CBD5E1]"
              >
                {interest}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ContactPage({ lang, preset }) {
  const t = TRANSLATIONS[lang].contact;
  const [topic, setTopic] = useState(preset || 'general');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (preset) setTopic(preset);
  }, [preset]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSent(true);
  };

  return (
    <div className="max-w-5xl mx-auto px-6 pt-28 pb-28 space-y-8">
      <div className="space-y-2">
        <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#5EEAD4]">{t.tag}</div>
        <h2 className="text-2xl sm:text-3xl font-semibold text-[#F1F5F9]">{t.title}</h2>
        <p className="text-sm text-[#94A3B8]">{t.subtitle}</p>
      </div>

      {/* Side-by-Side Layout from md: upward */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-7 p-6 sm:p-8 rounded-3xl bg-[#1E2229] border border-[#2A303B]">
          {sent ? (
            <div className="py-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#5EEAD4]/15 text-[#5EEAD4] flex items-center justify-center mx-auto">
                <Icons.Check className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-[#F1F5F9]">{t.sentTitle}</h3>
              <p className="text-xs sm:text-sm text-[#94A3B8] max-w-md mx-auto">{t.sentBody}</p>
              <button
                onClick={() => {
                  setSent(false);
                  setMessage('');
                }}
                className="px-4 py-2 rounded-xl bg-[#16191E] border border-[#2A303B] text-xs text-[#5EEAD4] hover:border-[#5EEAD4]/50"
              >
                {t.sendAnother}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {Object.entries(t.topics).map(([k, label]) => (
                  <button
                    type="button"
                    key={k}
                    onClick={() => setTopic(k)}
                    className={`px-3 py-1.5 rounded-full text-xs border transition ${
                      topic === k
                        ? 'bg-[#5EEAD4] text-[#16191E] border-[#5EEAD4] font-semibold'
                        : 'bg-[#16191E] text-[#CBD5E1] border-[#2A303B] hover:border-[#5EEAD4]/40'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-[#94A3B8]">{t.nameLabel}</label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.namePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#16191E] border border-[#2A303B] focus:border-[#5EEAD4]/60 focus:outline-none text-sm text-[#F1F5F9] placeholder-[#64748B]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-[#94A3B8]">{t.emailLabel}</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.emailPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#16191E] border border-[#2A303B] focus:border-[#5EEAD4]/60 focus:outline-none text-sm text-[#F1F5F9] placeholder-[#64748B]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[#94A3B8]">{t.messageLabel}</label>
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t.messagePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#16191E] border border-[#2A303B] focus:border-[#5EEAD4]/60 focus:outline-none text-sm text-[#F1F5F9] placeholder-[#64748B] resize-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5EEAD4] text-[#16191E] text-xs font-semibold hover:bg-[#2DD4BF] transition"
              >
                <Icons.Send className="w-3.5 h-3.5" />
                <span>{t.sendBtn}</span>
              </button>
            </form>
          )}
        </div>

        <div className="md:col-span-5 p-6 sm:p-8 rounded-3xl bg-[#1E2229] border border-[#2A303B] flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <h3 className="text-sm font-mono uppercase tracking-widest text-[#5EEAD4]">{t.directTitle}</h3>
            <div className="space-y-3">
              <a
                href="mailto:hello@joelsanto.ch"
                className="flex items-center justify-between p-3.5 rounded-xl bg-[#16191E] border border-[#2A303B] hover:border-[#5EEAD4]/55 text-xs sm:text-sm text-[#F1F5F9] transition"
              >
                <span className="flex items-center gap-3">
                  <Icons.Mail className="w-4 h-4 text-[#5EEAD4]" />
                  <span>hello@joelsanto.ch</span>
                </span>
                <Icons.ExternalLink className="w-3.5 h-3.5 text-[#64748B]" />
              </a>

              <a
                href="https://www.linkedin.com/in/joel-andrea-santo"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3.5 rounded-xl bg-[#16191E] border border-[#2A303B] hover:border-[#5EEAD4]/55 text-xs sm:text-sm text-[#F1F5F9] transition"
              >
                <span className="flex items-center gap-3">
                  <Icons.Briefcase className="w-4 h-4 text-[#5EEAD4]" />
                  <span>LinkedIn</span>
                </span>
                <Icons.ExternalLink className="w-3.5 h-3.5 text-[#64748B]" />
              </a>

              <a
                href="https://github.com/joelandreasanto"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3.5 rounded-xl bg-[#16191E] border border-[#2A303B] hover:border-[#5EEAD4]/55 text-xs sm:text-sm text-[#F1F5F9] transition"
              >
                <span className="flex items-center gap-3">
                  <Icons.Code2 className="w-4 h-4 text-[#5EEAD4]" />
                  <span>GitHub</span>
                </span>
                <Icons.ExternalLink className="w-3.5 h-3.5 text-[#64748B]" />
              </a>
            </div>
          </div>

          <p className="text-xs text-[#94A3B8] leading-relaxed border-t border-[#2A303B] pt-4">{t.directNote}</p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   9. SIDEBAR, AI CONCIERGE & KEYBOARD COMMAND PALETTE (Ctrl+K / Cmd+K)
   ============================================================================ */

function Sidebar({ open, pinned, onClose, onTogglePin, lang, setLang, page, is3DMode, onNavigate, onToggle3D, onOpenAI }) {
  const t = TRANSLATIONS[lang].nav;
  const items = [
    { id: 'home', label: t.home, Icon: Icons.Home },
    { id: 'employers', label: t.employers, Icon: Icons.Briefcase },
    { id: 'photography', label: t.photography, Icon: Icons.Camera },
    { id: 'projects', label: t.projects, Icon: Icons.Code2 },
    { id: 'travels', label: t.travels, Icon: Icons.Globe },
    { id: 'about', label: t.about, Icon: Icons.User },
    { id: 'contact', label: t.contact, Icon: Icons.Mail },
  ];

  if (!open) return null;

  return (
    <>
      {!pinned && (
        <div onClick={onClose} className="fixed inset-0 z-40 bg-[#0B0D11]/60 backdrop-blur-[2px] lg:bg-transparent" />
      )}
      <aside className="fixed top-16 left-0 bottom-0 w-64 z-40 bg-[#181C22]/96 backdrop-blur-xl border-r border-[#2A303B] p-4 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#94A3B8]">Navigation</span>
            <div className="flex items-center gap-1">
              <button
                onClick={onTogglePin}
                title={pinned ? t.unpinSidebar : t.pinSidebar}
                className={`hidden lg:inline-flex p-1.5 rounded-lg transition ${
                  pinned ? 'text-[#5EEAD4] bg-[#5EEAD4]/15' : 'text-[#64748B] hover:text-[#CBD5E1]'
                }`}
              >
                <Icons.Pin className="w-3.5 h-3.5" />
              </button>
              <button onClick={onClose} className="p-1.5 rounded-lg text-[#64748B] hover:text-[#F1F5F9]">
                <Icons.X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <nav className="space-y-1">
            {items.map((item) => {
              const active = !is3DMode && page === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id);
                    if (!pinned) onClose();
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm transition ${
                    active
                      ? 'bg-[#5EEAD4]/15 text-[#5EEAD4] font-medium'
                      : 'text-[#CBD5E1] hover:bg-[#1E2229] hover:text-[#F1F5F9]'
                  }`}
                >
                  <item.Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              onClick={() => {
                onNavigate('games');
                if (!pinned) onClose();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm transition ${
                !is3DMode && page === 'games'
                  ? 'bg-[#5EEAD4]/15 text-[#5EEAD4] font-medium'
                  : 'text-[#CBD5E1] hover:bg-[#1E2229] hover:text-[#F1F5F9]'
              }`}
            >
              <Icons.Dice className="w-4 h-4" />
              <span>{t.games}</span>
              <span className="ml-auto rounded-full border border-[#5EEAD4]/40 px-1.5 py-px font-mono text-[9px] uppercase tracking-wider text-[#5EEAD4]">
                Hub
              </span>
            </button>
            <a
              href="#volleyball"
              onClick={() => {
                if (!pinned) onClose();
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs sm:text-sm text-[#94A3B8] hover:bg-[#1E2229] hover:text-[#F1F5F9] transition"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 3a12 12 0 0 0 5.5 16.5" />
                <path d="M4.2 16.5A12 12 0 0 1 19.5 7.2" />
                <path d="M3.5 9.2A12 12 0 0 1 12 12" />
              </svg>
              <span>Volley Trainer</span>
              <span className="ml-auto rounded-full border border-[#2A303B] px-1.5 py-px font-mono text-[9px] uppercase tracking-wider text-[#64748B]">
                2D/3D
              </span>
            </a>
          </nav>
        </div>

        <div className="space-y-2 border-t border-[#2A303B] pt-4">
          <button
            onClick={() => {
              onToggle3D();
              if (!pinned) onClose();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#1E2229] border border-[#2A303B] hover:border-[#5EEAD4]/50 text-xs text-[#CBD5E1]"
          >
            <Icons.Box className="w-4 h-4 text-[#5EEAD4]" />
            <span>{is3DMode ? t.mode2d : t.mode3d}</span>
          </button>
          <button
            onClick={() => {
              onOpenAI();
              if (!pinned) onClose();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#1E2229] border border-[#2A303B] hover:border-[#5EEAD4]/50 text-xs text-[#CBD5E1]"
          >
            <Icons.Sparkles className="w-4 h-4 text-[#5EEAD4]" />
            <span>{t.aiGuide}</span>
          </button>
          <div className="flex items-center justify-between px-2 pt-1 text-[11px] font-mono text-[#94A3B8]">
            <span>Language</span>
            <button
              onClick={() => setLang((l) => (l === 'en' ? 'de' : 'en'))}
              className="text-[#5EEAD4] hover:underline"
            >
              {lang.toUpperCase()}
            </button>
          </div>
          <div className="flex items-center justify-between px-2 pt-1.5 border-t border-[#2A303B]/60 text-[11px] font-mono text-[#64748B]">
            <a
              href="#private"
              onClick={() => {
                if (!pinned) onClose();
              }}
              className="inline-flex items-center gap-1.5 hover:text-[#5EEAD4] transition-colors"
              title="Private Section"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3 h-3"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>Private</span>
            </a>
          </div>
        </div>
      </aside>
    </>
  );
}

function AIConcierge({ lang, onNavigate, onEnable3D, open, setOpen }) {
  const t = TRANSLATIONS[lang].ai;
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const continentCount = useMemo(() => new Set(TRAVEL_DESTINATIONS.map((d) => d.region)).size, []);

  useEffect(() => {
    setMessages([{ role: 'bot', text: TRANSLATIONS[lang].ai.greeting }]);
  }, [lang]);

  const replyTo = (raw) => {
    const q = raw.toLowerCase();
    let text =
      lang === 'en'
        ? 'Joel is a 2nd-year CS student at UZH & ETH Zürich (Software Systems & Neuroinformatics) with industry experience at UBS and ETH 3D-Imaging. Use the buttons or Ctrl+K to jump anywhere!'
        : 'Joel studiert Informatik im 2. Jahr an der UZH & ETH Zürich (Softwaresysteme & Neuroinformatik) mit Erfahrung bei UBS und ETH 3D-Imaging. Nutze Ctrl+K für den Direktsprung!';
    let action = null;

    if (q.includes('cv') || q.includes('employ') || q.includes('erfahr') || q.includes('job') || q.includes('intern')) {
      text =
        lang === 'en'
          ? 'Joel combines a Swiss commercial EFZ, UBS Private Clients experience, and ETH 3D-Imaging with B.Sc. Informatics studies. Opening the Employers & CV section gives you the full timeline.'
          : 'Joel verbindet Kaufmann EFZ, UBS-Erfahrung und ETH 3D-Imaging mit dem Informatikstudium. Auf der Arbeitgeber-Seite findest du den kompletten Lebenslauf.';
      action = { label: TRANSLATIONS[lang].nav.employers, run: () => onNavigate('employers') };
    } else if (q.includes('hack')) {
      text =
        lang === 'en'
          ? '2027 Hackathon roadmap (earliest first): MIT iQuHACK / Global Game Jam (Jan 29–31), Hack Winterthur (Feb 12–14), and START Hack St. Gallen (Mar 17–19).'
          : 'Hackathon-Planung 2027 (frühester Termin zuerst): MIT iQuHACK / Global Game Jam (29.–31. Jan), Hack Winterthur (12.–14. Feb) und START Hack St. Gallen (17.–19. Mär).';
      action = { label: TRANSLATIONS[lang].nav.employers, run: () => onNavigate('employers') };
    } else if (q.includes('3d') || q.includes('park')) {
      text =
        lang === 'en'
          ? 'Launching the interactive 3D Twilight Park: click the ground to walk around the 3-tier fountain and visit each landmark!'
          : 'Starte den interaktiven 3D-Park: Klicke einfach auf den Boden zum Laufen und erkunde alle Gebäude rund um den Brunnen!';
      action = { label: TRANSLATIONS[lang].nav.mode3d, run: onEnable3D };
    } else if (q.includes('contact') || q.includes('kontakt') || q.includes('mail')) {
      text =
        lang === 'en'
          ? 'You can reach Joel at hello@joelsanto.ch, on LinkedIn, or via the Contact page.'
          : 'Du erreichst Joel über hello@joelsanto.ch, auf LinkedIn oder direkt über die Kontakt-Seite.';
      action = { label: TRANSLATIONS[lang].nav.contact, run: () => onNavigate('contact') };
    } else if (q.includes('travel') || q.includes('reise') || q.includes('globe')) {
      text =
        lang === 'en'
          ? `Joel has visited ${TRAVEL_DESTINATIONS.length} countries & regions across ${continentCount} continents. Explore the interactive 4K Earth-Moon globe!`
          : `Joel hat ${TRAVEL_DESTINATIONS.length} Länder & Regionen auf ${continentCount} Kontinenten bereist. Entdecke den interaktiven 4K-Globus!`;
      action = { label: TRANSLATIONS[lang].nav.travels, run: () => onNavigate('travels') };
    }

    setMessages((prev) => [...prev, { role: 'user', text: raw }, { role: 'bot', text, action }]);
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    replyTo(input.trim());
    setInput('');
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="w-80 sm:w-96 rounded-2xl bg-[#1A1E26] border border-[#2A303B] shadow-2xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#2A303B] flex items-center justify-between bg-[#16191E]">
            <div className="flex items-center gap-2">
              <Icons.Sparkles className="w-4 h-4 text-[#5EEAD4]" />
              <div>
                <div className="text-xs font-semibold text-[#F1F5F9]">{t.title}</div>
                <div className="text-[10px] text-[#94A3B8]">{t.subtitle}</div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="p-1 text-[#94A3B8] hover:text-[#F1F5F9]">
              <Icons.X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5 space-y-3 max-h-64 overflow-y-auto text-xs">
            {messages.map((m, idx) => (
              <div key={idx} className={m.role === 'user' ? 'text-right' : 'text-left'}>
                <div
                  className={`inline-block px-3 py-2 rounded-xl leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#5EEAD4] text-[#16191E] font-medium'
                      : 'bg-[#222731] text-[#E2E8F0]'
                  }`}
                >
                  {m.text}
                </div>
                {m.action && (
                  <div className="mt-1.5">
                    <button
                      onClick={() => {
                        m.action.run();
                        setOpen(false);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#5EEAD4]/15 border border-[#5EEAD4]/40 text-[11px] text-[#5EEAD4] hover:bg-[#5EEAD4]/25"
                    >
                      {m.action.label} →
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="px-3 pb-2 flex flex-wrap gap-1.5">
            {t.chips.map((chip) => (
              <button
                key={chip}
                onClick={() => replyTo(chip)}
                className="px-2.5 py-1 rounded-full bg-[#16191E] border border-[#2A303B] hover:border-[#5EEAD4]/45 text-[10px] text-[#CBD5E1]"
              >
                {chip}
              </button>
            ))}
          </div>

          <form onSubmit={handleSend} className="p-2.5 border-t border-[#2A303B] flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.placeholder}
              className="flex-1 px-3 py-1.5 rounded-lg bg-[#16191E] border border-[#2A303B] text-xs text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-[#5EEAD4]/50"
            />
            <button type="submit" className="p-2 rounded-lg bg-[#5EEAD4] text-[#16191E] hover:bg-[#2DD4BF]">
              <Icons.Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1E2229]/92 backdrop-blur-md border border-[#5EEAD4]/45 text-xs font-medium text-[#F1F5F9] hover:border-[#5EEAD4] shadow-xl transition"
        >
          <Icons.Sparkles className="w-3.5 h-3.5 text-[#5EEAD4]" />
          <span>{TRANSLATIONS[lang].nav.aiGuide}</span>
        </button>
      )}
    </div>
  );
}

function CommandPalette({ open, onClose, lang, onNavigate, onToggle3D, onToggleLang, onOpenCV, onOpenAI }) {
  const t = TRANSLATIONS[lang];
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const commands = [
    { group: t.cmd.pagesGroup, label: t.nav.home, Icon: Icons.Home, run: () => onNavigate('home') },
    { group: t.cmd.pagesGroup, label: t.nav.employers, Icon: Icons.Briefcase, run: () => onNavigate('employers') },
    { group: t.cmd.pagesGroup, label: t.nav.photography, Icon: Icons.Camera, run: () => onNavigate('photography') },
    { group: t.cmd.pagesGroup, label: t.nav.projects, Icon: Icons.Code2, run: () => onNavigate('projects') },
    { group: t.cmd.pagesGroup, label: t.nav.travels, Icon: Icons.Globe, run: () => onNavigate('travels') },
    { group: t.cmd.pagesGroup, label: t.nav.about, Icon: Icons.User, run: () => onNavigate('about') },
    { group: t.cmd.pagesGroup, label: t.nav.contact, Icon: Icons.Mail, run: () => onNavigate('contact') },
    { group: t.cmd.pagesGroup, label: t.nav.games, Icon: Icons.Dice, run: () => onNavigate('games') },
    { group: t.cmd.actionsGroup, label: t.cmd.toggle3d, Icon: Icons.Box, run: onToggle3D },
    { group: t.cmd.actionsGroup, label: t.cmd.openCv, Icon: Icons.Printer, run: onOpenCV },
    { group: t.cmd.actionsGroup, label: t.cmd.toggleLang, Icon: Icons.Globe, run: onToggleLang },
    { group: t.cmd.actionsGroup, label: t.cmd.openAi, Icon: Icons.Sparkles, run: onOpenAI },
  ];

  const q = query.trim().toLowerCase();
  const filtered = q ? commands.filter((c) => c.label.toLowerCase().includes(q)) : commands;

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e) => {
    if (!filtered.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = filtered[activeIdx] || filtered[0];
      if (chosen) {
        chosen.run();
        onClose();
      }
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#0B0D11]/80 backdrop-blur-sm flex items-start justify-center pt-24 px-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-[#1E2229] border border-[#2A303B] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#2A303B]">
          <Icons.Search className="w-4 h-4 text-[#5EEAD4]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t.cmd.placeholder}
            className="flex-1 bg-transparent text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
          />
          <kbd className="px-2 py-0.5 rounded bg-[#16191E] border border-[#2A303B] text-[10px] font-mono text-[#94A3B8]">
            ESC
          </kbd>
        </div>
        <div className="max-h-72 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-[#64748B]">{t.cmd.empty}</div>
          ) : (
            filtered.map((cmd, idx) => (
              <button
                key={idx}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => {
                  cmd.run();
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs sm:text-sm transition ${
                  idx === activeIdx
                    ? 'bg-[#5EEAD4]/15 text-[#5EEAD4]'
                    : 'text-[#E2E8F0] hover:bg-[#5EEAD4]/12 hover:text-[#5EEAD4]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <cmd.Icon className="w-4 h-4 text-[#5EEAD4]" />
                  <span>{cmd.label}</span>
                </span>
                <span className="text-[10px] font-mono text-[#64748B]">{cmd.group}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   10. MAIN APPLICATION SHELL, HASH ROUTING, PRINT CV MODAL & ERROR BOUNDARY
   ============================================================================ */

const VALID_PAGES = new Set(['home', 'employers', 'photography', 'projects', 'travels', 'about', 'contact', 'games']);

function readInitialRoute() {
  if (typeof window === 'undefined') return { page: 'home', is3D: false };
  const h = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (h === '3d') return { page: 'home', is3D: true };
  if (VALID_PAGES.has(h)) return { page: h, is3D: false };
  return { page: 'home', is3D: false };
}

function PortfolioApp({ lang, setLang }) {
  const initialRoute = useMemo(() => readInitialRoute(), []);
  const [page, setPage] = useState(initialRoute.page);
  const [contactPreset, setContactPreset] = useState('general');
  const [is3DMode, setIs3DMode] = useState(initialRoute.is3D);
  const [cameFrom3D, setCameFrom3D] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarPinned, setSidebarPinned] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [showImpressum, setShowImpressum] = useState(false);
  const [showCV, setShowCV] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    const onHashChange = () => {
      const next = readInitialRoute();
      setIs3DMode(next.is3D);
      if (!next.is3D) setPage(next.page);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const syncHash = useCallback((target) => {
    if (typeof window === 'undefined') return;
    const nextHash = target === 'home' ? '' : `#${target}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash || window.location.pathname + window.location.search);
    }
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navigateTo = useCallback(
    (nextPage, preset) => {
      if (preset) setContactPreset(preset);
      setPage(nextPage);
      setIs3DMode(false);
      syncHash(nextPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [syncHash]
  );

  const toggle3DMode = useCallback(() => {
    setIs3DMode((prev) => {
      const next = !prev;
      setCameFrom3D(false);
      syncHash(next ? '3d' : page);
      return next;
    });
  }, [page, syncHash]);

  const enterFrom3D = useCallback(
    (targetPage) => {
      setCameFrom3D(true);
      setPage(targetPage);
      setIs3DMode(false);
      syncHash(targetPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [syncHash]
  );

  return (
    <div className="min-h-screen bg-[#16191E] text-[#F1F5F9] font-sans selection:bg-[#5EEAD4]/25 selection:text-[#5EEAD4]">
      <header className="fixed top-0 left-0 right-0 h-16 z-40 bg-[#16191E]/88 backdrop-blur-md border-b border-[#2A303B]/75 px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigateTo('home')}
            className="flex items-center gap-2.5 hover:opacity-90 transition"
            aria-label="Go to Home"
          >
            <JSLogo size={34} />
          </button>
          <button
            onClick={() => setSidebarOpen((o) => !o)}
            className="p-2 rounded-xl bg-[#1E2229] border border-[#2A303B] hover:border-[#5EEAD4]/50 text-[#CBD5E1] hover:text-[#5EEAD4] transition"
            aria-label="Toggle Menu"
          >
            <Icons.Menu className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setCmdOpen(true)}
            className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1E2229] border border-[#2A303B] hover:border-[#5EEAD4]/50 text-xs text-[#94A3B8] hover:text-[#F1F5F9] transition"
          >
            <Icons.Search className="w-3.5 h-3.5 text-[#5EEAD4]" />
            <span>{t.nav.searchHint}</span>
            <kbd className="px-1.5 py-0.5 rounded bg-[#16191E] text-[10px] font-mono text-[#64748B]">Ctrl K</kbd>
          </button>

          <button
            onClick={toggle3DMode}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition ${
              is3DMode
                ? 'bg-[#5EEAD4] text-[#16191E] border-[#5EEAD4]'
                : 'bg-[#1E2229] text-[#CBD5E1] border-[#2A303B] hover:border-[#5EEAD4]/50 hover:text-[#5EEAD4]'
            }`}
          >
            <Icons.Box className="w-3.5 h-3.5" />
            <span>{is3DMode ? t.nav.mode2d : t.nav.mode3d}</span>
          </button>

          <div className="inline-flex rounded-full bg-[#1E2229] border border-[#2A303B] p-0.5 text-[11px] font-mono">
            {['en', 'de'].map((code) => (
              <button
                key={code}
                onClick={() => setLang(code)}
                className={`px-2.5 py-1 rounded-full transition ${
                  lang === code ? 'bg-[#5EEAD4] text-[#16191E] font-semibold' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>

      <Sidebar
        open={sidebarOpen}
        pinned={sidebarPinned}
        onClose={() => setSidebarOpen(false)}
        onTogglePin={() => setSidebarPinned((p) => !p)}
        lang={lang}
        setLang={setLang}
        page={page}
        is3DMode={is3DMode}
        onNavigate={navigateTo}
        onToggle3D={toggle3DMode}
        onOpenAI={() => setAiOpen(true)}
      />

      <main className={`transition-all duration-300 ${sidebarOpen && sidebarPinned ? 'lg:pl-64' : ''}`}>
        {is3DMode ? (
          <ThreeCityPark
            lang={lang}
            onEnterPage={enterFrom3D}
            onExit3D={() => {
              setIs3DMode(false);
              setCameFrom3D(false);
              syncHash(page);
            }}
          />
        ) : (
          <>
            {page === 'home' && (
              <HomePage
                lang={lang}
                onNavigate={navigateTo}
                onEnable3D={() => {
                  setIs3DMode(true);
                  setCameFrom3D(false);
                  syncHash('3d');
                }}
              />
            )}
            {page === 'employers' && (
              <EmployersPage
                lang={lang}
                onOpenCV={() => setShowCV(true)}
                onNavigateContact={(preset) => navigateTo('contact', preset)}
              />
            )}
            {page === 'photography' && (
              <PhotographyPage lang={lang} onNavigateContact={(preset) => navigateTo('contact', preset)} />
            )}
            {page === 'projects' && <ProjectsPage lang={lang} />}
            {page === 'travels' && <TravelsPage lang={lang} />}
            {page === 'about' && <AboutPage lang={lang} />}
            {page === 'contact' && <ContactPage lang={lang} preset={contactPreset} />}
            {page === 'games' && (
              <Suspense fallback={<div className="min-h-[calc(100vh-4.5rem)] bg-[#0B0D11]" />}>
                <GamesHub lang={lang} />
              </Suspense>
            )}

            {/* Footer with generous corner clearance so floating pills NEVER cover links */}
            <footer className="border-t border-[#2A303B]/70 pt-6 pb-20 sm:pb-16 px-6 sm:px-36">
              <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
                <div>Joel Santo · Zurich, Switzerland</div>
                <div className="flex flex-wrap items-center justify-center gap-5">
                  <a
                    href="https://github.com/joelandreasanto"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#5EEAD4] transition"
                  >
                    GitHub
                  </a>
                  <a
                    href="https://www.linkedin.com/in/joel-andrea-santo"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#5EEAD4] transition"
                  >
                    LinkedIn
                  </a>
                  <a href="mailto:hello@joelsanto.ch" className="hover:text-[#5EEAD4] transition">
                    Email
                  </a>
                  <button onClick={() => setShowImpressum(true)} className="hover:text-[#5EEAD4] transition">
                    {t.nav.impressum}
                  </button>
                </div>
              </div>
            </footer>
          </>
        )}
      </main>

      {!is3DMode && cameFrom3D && (
        <button
          onClick={() => {
            setIs3DMode(true);
            syncHash('3d');
          }}
          className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1E2229]/92 backdrop-blur-md border border-[#5EEAD4]/50 text-xs font-medium text-[#5EEAD4] shadow-xl hover:bg-[#5EEAD4]/15 transition"
        >
          <Icons.Box className="w-3.5 h-3.5" />
          <span>{t.nav.returnPark}</span>
        </button>
      )}

      <AIConcierge
        lang={lang}
        onNavigate={navigateTo}
        onEnable3D={() => {
          setIs3DMode(true);
          setCameFrom3D(false);
          syncHash('3d');
        }}
        open={aiOpen}
        setOpen={setAiOpen}
      />

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        lang={lang}
        onNavigate={navigateTo}
        onToggle3D={toggle3DMode}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'de' : 'en'))}
        onOpenCV={() => setShowCV(true)}
        onOpenAI={() => setAiOpen(true)}
      />

      {showImpressum && (
        <div
          onClick={() => setShowImpressum(false)}
          className="fixed inset-0 z-50 bg-[#0B0D11]/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#1E2229] border border-[#2A303B] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F1F5F9]">{t.impressum.title}</h3>
              <button onClick={() => setShowImpressum(false)} className="text-[#94A3B8] hover:text-[#F1F5F9]">
                <Icons.X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-[#CBD5E1] leading-relaxed">
              <p>{t.impressum.operator}</p>
              <p>{t.impressum.privacy}</p>
              <p>{t.impressum.credits}</p>
              <p className="text-[#94A3B8]">{t.impressum.copyright}</p>
            </div>
          </div>
        </div>
      )}

      {showCV && createPortal(
        <div
          onClick={() => setShowCV(false)}
          className="cv-print-root fixed inset-0 z-50 bg-[#0B0D11]/85 backdrop-blur-sm flex items-start justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <style>{`
            @media print {
              @page { size: A4 portrait; margin: 12mm; }
              html, body {
                background: #ffffff !important;
                width: 100% !important;
                min-width: 0 !important;
                height: auto !important;
                margin: 0 !important;
                padding: 0 !important;
                overflow: visible !important;
                font-size: 13px !important;
                zoom: 1 !important;
                transform: none !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              body > *:not(.cv-print-root) { display: none !important; }
              .cv-print-root {
                position: static !important;
                inset: auto !important;
                display: block !important;
                width: 100% !important;
                max-width: none !important;
                height: auto !important;
                overflow: visible !important;
                margin: 0 !important;
                padding: 0 !important;
                background: #ffffff !important;
                backdrop-filter: none !important;
                transform: none !important;
              }
              #printable-cv {
                position: static !important;
                width: 100% !important;
                max-width: 186mm !important;
                height: auto !important;
                overflow: visible !important;
                margin: 0 auto !important;
                padding: 0 !important;
                background: #ffffff !important;
                color: #1f2937 !important;
                border: none !important;
                border-radius: 0 !important;
                box-shadow: none !important;
                font-size: 9.5pt !important;
                line-height: 1.35 !important;
                transform: none !important;
              }
              #printable-cv .cv-entry { break-inside: avoid; page-break-inside: avoid; }
              #printable-cv .cv-heading { color: #111827 !important; }
              #printable-cv .cv-accent { color: #0f766e !important; border-color: #cbd5e1 !important; }
              #printable-cv .cv-muted { color: #475569 !important; }
              #printable-cv .cv-body { color: #1f2937 !important; }
              .no-print { display: none !important; }
            }
          `}</style>
          <div
            id="printable-cv"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl my-6 rounded-2xl bg-[#1E2229] border border-[#2A303B] p-6 sm:p-9 space-y-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#2A303B] pb-4 no-print">
              <div>
                <h3 className="text-lg font-semibold text-[#F1F5F9]">{t.employers.cvModalTitle}</h3>
                <p className="text-[11px] font-mono text-[#94A3B8]">{t.employers.privacyNote}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#5EEAD4] text-[#16191E] text-xs font-semibold hover:bg-[#2DD4BF]"
                >
                  <Icons.Printer className="w-3.5 h-3.5" />
                  <span>{t.employers.printBtn}</span>
                </button>
                <button onClick={() => setShowCV(false)} className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F1F5F9]">
                  <Icons.X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-5 text-xs text-[#CBD5E1] cv-body">
              <div className="space-y-1.5">
                <div className="text-xl font-semibold text-[#F1F5F9] cv-heading">Joel Santo</div>
                <div className="text-sm text-[#5EEAD4] font-medium cv-accent">
                  {t.employers.roleMain} · {t.employers.roleSub}
                </div>
                <div className="text-[11px] text-[#94A3B8] cv-muted">
                  {t.employers.location} · hello@joelsanto.ch · linkedin.com/in/joel-andrea-santo · github.com/joelandreasanto
                </div>
                <p className="pt-2 leading-relaxed cv-body">{EMPLOYER_DATA.summary[lang]}</p>
              </div>

              <div className="space-y-2.5">
                <div className="font-mono uppercase text-[#5EEAD4] text-[11px] border-b border-[#2A303B] pb-1 cv-accent">
                  {t.employers.eduTitle}
                </div>
                {EMPLOYER_DATA.education.map((e, i) => (
                  <div key={i} className="space-y-0.5 cv-entry">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-[#F1F5F9] cv-heading">{e.institution}</span>
                      <span className="font-mono text-[10px] text-[#94A3B8] cv-muted">{e.period}</span>
                    </div>
                    <div className="cv-body">{e.degree[lang]}</div>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <div className="font-mono uppercase text-[#5EEAD4] text-[11px] border-b border-[#2A303B] pb-1 cv-accent">
                  {t.employers.expTitle}
                </div>
                {[...EMPLOYER_DATA.experience, EMPLOYER_DATA.project].map((exp, i) => (
                  <div key={i} className="space-y-1 cv-entry">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-[#F1F5F9] cv-heading">
                        {exp.role[lang]} · {exp.org}
                      </span>
                      <span className="font-mono text-[10px] text-[#94A3B8] shrink-0 cv-muted">{exp.period}</span>
                    </div>
                    <ul className="list-disc list-inside space-y-0.5 text-[11px] text-[#CBD5E1] cv-body">
                      {exp.bullets[lang].map((b, bi) => (
                        <li key={bi}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <div className="font-mono uppercase text-[#5EEAD4] text-[11px] border-b border-[#2A303B] pb-1 cv-accent">
                  {t.employers.skillsTitle}
                </div>
                {EMPLOYER_DATA.skills.map((g, i) => (
                  <div key={i} className="cv-body">
                    <span className="font-semibold text-[#F1F5F9] cv-heading">{g.group[lang]}: </span>
                    <span>{g.items[lang].join(', ')}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1">
                <div className="font-mono uppercase text-[#5EEAD4] text-[11px] border-b border-[#2A303B] pb-1 cv-accent">
                  {t.employers.militaryTitle}
                </div>
                <div className="text-[11px] cv-body">{t.employers.militaryEntry}</div>
              </div>

              <div className="space-y-1">
                <div className="font-mono uppercase text-[#5EEAD4] text-[11px] border-b border-[#2A303B] pb-1 cv-accent">
                  {t.employers.referencesTitle}
                </div>
                <div className="text-[11px] text-[#94A3B8] cv-muted leading-relaxed">
                  {t.employers.referencesText}
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#16191E] text-[#F1F5F9] flex items-center justify-center p-6 text-center">
          <div className="space-y-3 max-w-sm">
            <JSLogo size={54} className="mx-auto" />
            <div className="text-sm font-medium">Something went wrong loading the view.</div>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-[#5EEAD4] text-[#16191E] text-xs font-semibold"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const isPrivateHash = () => {
    const h = window.location.hash.replace('#', '').toLowerCase();
    if (h === 'private' || h === 'family') return true;
    const sp = new URLSearchParams(window.location.search);
    return sp.get('state') === 'spotify-lab' && sp.has('code');
  };
  const getGameRoute = () => {
    const h = window.location.hash.replace(/^#\/?/, '').toLowerCase();
    if (h === 'volleyball') return 'volleyball';
    if (h === 'cobblecrest') return 'cobblecrest';
    if (h === 'mountain-madness') return 'mountain-madness';
    if (h === 'wordy') return 'wordy';
    if (h === 'chess-3d') return 'chess-3d';
    if (h === 'formula-frenzy') return 'formula-frenzy';
    if (h === 'tourist-trap') return 'tourist-trap';
    if (new URLSearchParams(window.location.search).has('room')) return 'tourist-trap';
    return null;
  };

  const [lang, setLang] = useState('en');
  const [isPrivateRoute, setIsPrivateRoute] = useState(isPrivateHash);
  const [gameRoute, setGameRoute] = useState(getGameRoute);

  useEffect(() => {
    const onHashChange = () => {
      setIsPrivateRoute(isPrivateHash());
      setGameRoute(getGameRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  if (isPrivateRoute) {
    return <FamilyTree />;
  }

  if (gameRoute === 'tourist-trap') {
    return (
      <ErrorBoundary>
        <Suspense fallback={<div className="min-h-screen bg-[#0B0D11]" />}>
          <TouristTrap />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (gameRoute === 'formula-frenzy') {
    return (
      <ErrorBoundary>
        <Suspense fallback={<div className="min-h-screen bg-[#0B0D11]" />}>
          <FormulaFrenzy />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (gameRoute === 'chess-3d') {
    return (
      <ErrorBoundary>
        <Suspense fallback={<div className="min-h-screen bg-[#0A0D14]" />}>
          <Chess3D />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (gameRoute === 'wordy') {
    return (
      <ErrorBoundary>
        <Suspense fallback={<div className="min-h-screen bg-[#0B100D]" />}>
          <Wordy />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (gameRoute === 'mountain-madness') {
    return (
      <ErrorBoundary>
        <Suspense fallback={<div className="min-h-screen bg-[#0D1321]" />}>
          <MountainMadness />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (gameRoute === 'cobblecrest') {
    return (
      <ErrorBoundary>
        <Suspense fallback={<div className="min-h-screen bg-[#0C101B]" />}>
          <Cobblecrest />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (gameRoute === 'volleyball') {
    return (
      <ErrorBoundary>
        <Suspense fallback={<div className="min-h-screen bg-[#0B0D11]" />}>
          <VolleyballTrainer lang={lang} setLang={setLang} onBack={() => (window.location.hash = '')} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <PortfolioApp lang={lang} setLang={setLang} />
    </ErrorBoundary>
  );
}