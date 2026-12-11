import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';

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
};

/* ============================================================================
   2. BILINGUAL CONTENT, EMPLOYER CV DATA & TRAVEL DESTINATIONS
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
      cards: [
        { id: 'employers', title: 'For Employers', sub: 'CV · Experience · Hackathons' },
        { id: 'photography', title: 'Photo & Video', sub: 'Drone · Alpine · Visuals' },
        { id: 'projects', title: 'Projects', sub: 'Software · 3D · Builds' },
        { id: 'travels', title: 'Travels', sub: 'Interactive 4K Globe' },
        { id: 'about', title: 'About Me', sub: 'Background · Interests' },
        { id: 'contact', title: 'Contact', sub: 'Inquiries · Links' },
      ],
    },
    employers: {
      tag: 'Career & Curriculum Vitae',
      roleMain: 'Computer Science Student — UZH | ETH Zürich',
      roleSub: 'Software Systems & Neuroinformatics',
      location: 'Zurich Area, Switzerland',
      availability: 'Open for Summer 2027 SWE Internship (12–14 weeks) & Working Student roles',
      viewCv: 'Preview / Print CV',
      contactBtn: 'Get in Touch',
      expTitle: 'Experience & Technical Projects',
      eduTitle: 'Education',
      hackTitle: '2027 Hackathon Roadmap',
      hackSub: 'Ordered chronologically (earliest first)',
      skillsTitle: 'Skills & Languages',
      cvModalTitle: 'Curriculum Vitae — Joel Santo',
      printBtn: 'Print / Save PDF',
      privacyNote: 'Public web edition · Full contact details & references available on request',
      militaryTitle: 'Military Service',
      militaryEntry: 'Basic Military Training (Infantry), Swiss Armed Forces · 07/2020 – 11/2020',
      referencesTitle: 'References & Certificates',
      referencesText:
        'Employment references (UBS Switzerland AG, ETH Zurich, SVA Zürich, Schmiedewerk Stooss AG) and academic/language certificates (UZH Transcript, Matura, BM2, EFZ, Cambridge CAE, DELF B1) available on request.',
    },
    photography: {
      tag: 'Visual Archive',
      title: 'Photo & Drone Cinematography',
      subtitle: 'Calm aerial perspectives, alpine light, and quiet architectural frames.',
      filters: { all: 'All', drone: 'Drone', landscape: 'Landscape', urban: 'Urban & Minimal' },
      bookCta: 'Inquire for Photo / Drone Shoot',
      mediaNote: 'Curated preview — drop real clips & stills into public/media/ anytime.',
    },
    projects: {
      tag: 'Engineering & Builds',
      title: 'Projects & Achievements',
      subtitle: 'Selected software engineering builds, 3D systems, and upcoming 2027 concepts.',
      viewGithub: 'GitHub Profile',
      statusLabels: { live: 'Live', academic: 'Academic', research: 'ETH Research', concept: 'In Planning' },
    },
    travels: {
      tag: 'Interactive 3D Earth',
      title: 'Travels & Horizons',
      subtitle: 'Click directly on any highlighted country to inspect notes · Drag to rotate · Scroll or pinch to zoom.',
      countriesLabel: 'Countries & Regions',
      continentsLabel: 'Continents',
      homeLabel: 'Home Base',
      moonScaleReal: 'Moon: True Scale',
      moonScaleClose: 'Moon: Scenic Orbit',
      autoRotateOn: 'Spin: On',
      autoRotateOff: 'Spin: Off',
      loadingMap: 'Loading 4K borders…',
      selectPrompt: 'Click any teal country on the globe or select from the list below.',
    },
    about: {
      tag: 'About Me',
      title: 'Joel Santo',
      subtitle: 'Computer Science Student · Visual Creator · Explorer',
      bioPlaceholder:
        '[Placeholder] Personal introduction coming soon — bridging software systems, neuroinformatics, aerial cinematography, and curiosity across 26+ countries.',
      currentlyTitle: 'Currently',
      currentlyItems: [
        'B.Sc. Informatics (Software Systems & Neuroinformatics) at UZH & ETH Zürich',
        'Preparing for 2027 Swiss & international hackathons (iQuHACK, Hack Winterthur, START Hack)',
        'Building interactive 3D web experiences & calm aerial cinematography',
      ],
      interestsTitle: 'Interests',
      interests: [
        'Chess',
        'Photography & Videography',
        'Tennis',
        'Badminton',
        'Volleyball',
        'Hiking',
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
      sentBody: 'Thanks for reaching out! Email forwarding is being finalized — feel free to also email hello@joelsanto.ch directly.',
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
        'This static portfolio does not use tracking cookies, third-party ad pixels, or invasive analytics. Vector map geometry is loaded from public CDN mirrors for the interactive 3D globe.',
      copyright: 'All original code, design, and photography © Joel Santo.',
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
      cards: [
        { id: 'employers', title: 'Für Arbeitgeber', sub: 'Lebenslauf · Erfahrung · Hackathons' },
        { id: 'photography', title: 'Foto & Video', sub: 'Drohne · Alpen · Visuelles' },
        { id: 'projects', title: 'Projekte', sub: 'Software · 3D · Builds' },
        { id: 'travels', title: 'Reisen', sub: 'Interaktiver 4K-Globus' },
        { id: 'about', title: 'Über mich', sub: 'Hintergrund · Interessen' },
        { id: 'contact', title: 'Kontakt', sub: 'Anfragen · Profile' },
      ],
    },
    employers: {
      tag: 'Karriere & Lebenslauf',
      roleMain: 'Informatikstudent — UZH | ETH Zürich',
      roleSub: 'Softwaresysteme & Neuroinformatik',
      location: 'Region Zürich, Schweiz',
      availability: 'Offen für Software-Engineering-Sommerpraktikum 2027 (12–14 Wochen) & Werkstudentenstellen',
      viewCv: 'Lebenslauf / PDF',
      contactBtn: 'Kontakt aufnehmen',
      expTitle: 'Berufserfahrung & IT-Projekte',
      eduTitle: 'Aus- & Weiterbildung',
      hackTitle: 'Hackathon-Planung 2027',
      hackSub: 'Chronologisch sortiert (frühester Termin zuerst)',
      skillsTitle: 'Kompetenzen & Sprachen',
      cvModalTitle: 'Lebenslauf — Joel Santo',
      printBtn: 'Drucken / Als PDF speichern',
      privacyNote: 'Öffentliche Web-Version · Vollständige Kontaktdaten & Arbeitszeugnisse auf Anfrage',
      militaryTitle: 'Militärdienst',
      militaryEntry: 'Rekrutenschule (Infanterist), Schweizer Armee · 07/2020 – 11/2020',
      referencesTitle: 'Beilagen & Zeugnisse',
      referencesText:
        'Arbeitszeugnisse (UBS Switzerland AG, ETH Zürich, SVA Zürich, Schmiedewerk Stooss AG) sowie Diplome & Nachweise (UZH Leistungsausweis, Matura, BM2, EFZ, Cambridge CAE, DELF B1) auf Anfrage.',
    },
    photography: {
      tag: 'Visuelles Archiv',
      title: 'Foto & Drohnen-Videografie',
      subtitle: 'Ruhige Luftaufnahmen, alpines Licht und minimalistische Architektur.',
      filters: { all: 'Alle', drone: 'Drohne', landscape: 'Landschaft', urban: 'Urban & Minimal' },
      bookCta: 'Foto- / Drohnen-Anfrage senden',
      mediaNote: 'Kuratiertes Vorschau-Raster — echte Fotos & Clips lassen sich jederzeit in public/media/ ablegen.',
    },
    projects: {
      tag: 'Software & Builds',
      title: 'Projekte & Erfolge',
      subtitle: 'Ausgewählte Softwareprojekte, 3D-Systeme und geplante Builds für 2027.',
      viewGithub: 'GitHub-Profil',
      statusLabels: { live: 'Live', academic: 'Studium', research: 'ETH-Forschung', concept: 'In Planung' },
    },
    travels: {
      tag: 'Interaktive 3D-Erde',
      title: 'Reisen & Horizonte',
      subtitle: 'Klicke direkt auf ein markiertes Land für Details · Ziehen zum Drehen · Scrollen oder Pinch zum Zoomen.',
      countriesLabel: 'Länder & Regionen',
      continentsLabel: 'Kontinente',
      homeLabel: 'Heimat',
      moonScaleReal: 'Mond: Echter Massstab',
      moonScaleClose: 'Mond: Nahansicht',
      autoRotateOn: 'Rotation: Ein',
      autoRotateOff: 'Rotation: Aus',
      loadingMap: 'Lade 4K-Ländergrenzen…',
      selectPrompt: 'Klicke auf ein türkis markiertes Land auf dem Globus oder wähle unten einen Eintrag.',
    },
    about: {
      tag: 'Über mich',
      title: 'Joel Santo',
      subtitle: 'Informatikstudent · Fotografie & Drohne · Weltenbummler',
      bioPlaceholder:
        '[Platzhalter] Persönlicher Vorstellungstext folgt bald — zwischen Softwaresystemen, Neuroinformatik, ruhiger Drohnen-Videografie und über 26 bereisten Ländern.',
      currentlyTitle: 'Aktuell',
      currentlyItems: [
        'BSc Informatik (Major Softwaresysteme, Minor Neuroinformatik) an der UZH & ETH Zürich',
        'Vorbereitung auf die Schweizer & internationalen Hackathons 2027 (iQuHACK, Hack Winterthur, START Hack)',
        'Aufbau interaktiver 3D-Webprojekte sowie Fotografie & ruhiger Drohnen-Aufnahmen',
      ],
      interestsTitle: 'Interessen',
      interests: [
        'Schach',
        'Foto- & Videografie',
        'Tennis',
        'Badminton',
        'Volleyball',
        'Wandern',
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
      sentBody: 'Vielen Dank für Ihre Nachricht! Die automatische Weiterleitung wird aktuell eingerichtet — schreiben Sie gerne auch direkt an hello@joelsanto.ch.',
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
      greeting: 'Hallo! Frag mich nach Joels Informatik-Hintergrund, Praktikum 2027, Projekten oder Reisen — oder spring direkt zu einer Seite.',
      placeholder: 'Frage zu CV, Skills, Reisen…',
      chips: ['CV & Erfahrung', 'Hackathons 2027', '3D Park öffnen', 'Kontakt'],
    },
    impressum: {
      title: 'Impressum & Datenschutz (Schweiz)',
      operator: 'Verantwortlich für den Inhalt: Joel Santo, Region Zürich, Schweiz (hello@joelsanto.ch).',
      privacy:
        'Diese statische Website setzt keine Tracking-Cookies, Werbe-Pixel oder invasiven Analytics ein. Für den 3D-Globus werden öffentliche Vektorkartendaten über CDN geladen.',
      copyright: 'Eigener Code, Design und Fotografien © Joel Santo.',
    },
  },
};

const EMPLOYER_DATA = {
  summary: {
    en: 'Second-year Computer Science student (UZH, with ETH Zurich guest coursework) combining a Swiss commercial apprenticeship (Kaufmann EFZ), economics BM2, and practical experience at UBS, ETH Zurich, and SVA Zürich. Strong in analytical problem-solving, structured processes, and modern software systems.',
    de: 'Informatikstudent im 2. Studienjahr (UZH, mit Gastmodulen an der ETH Zürich), kaufmännische Grundbildung (Kaufmann EFZ), Wirtschafts-BM2 sowie Praxiserfahrung bei der UBS, der ETH Zürich und der SVA Zürich. Verbindet strukturiertes Prozessverständnis mit analytischer Problemlösung und moderner Softwareentwicklung.',
  },
  education: [
    {
      institution: 'University of Zurich (UZH) & ETH Zürich (Guest)',
      period: '09/2025 – Present',
      degree: {
        en: 'B.Sc. Informatics — Major Software Systems, Minor Neuroinformatics (Exp. Summer 2028)',
        de: 'BSc Informatik — Major Softwaresysteme, Minor Neuroinformatik (vorauss. Sommer 2028)',
      },
      details: {
        en: 'Core coursework: Software Construction, Algorithms & Data Structures (C++), Computer Networks & Distributed Systems, Theoretical CS, Neuroinformatics, Neuromorphic Engineering (ETH). Spring 2027: Software Engineering (+ Lab), Database Systems, Introduction to AI.',
        de: 'Kernmodule: Software Construction, Algorithmen & Datenstrukturen (C++), Computernetzwerke & Verteilte Systeme, Theoretische Informatik, Neuroinformatik, Neuromorphic Engineering (ETH). FS 2027: Software Engineering (+ Lab), Datenbanksysteme, Introduction to AI.',
      },
    },
    {
      institution: 'Kantonale Maturitätsschule für Erwachsene (KME), Zürich',
      period: '08/2022 – 07/2024',
      degree: {
        en: 'Swiss Matura — Focus: Physics & Applied Mathematics',
        de: 'Gymnasiale Maturität — Schwerpunkt Physik & Anwendung der Mathematik',
      },
      details: { en: '', de: '' },
    },
    {
      institution: 'KV Zürich Business School',
      period: '08/2019 – 07/2020',
      degree: {
        en: 'Federal Vocational Baccalaureate (BM2), Economics',
        de: 'Berufsmaturität (BM2), Ausrichtung Wirtschaft',
      },
      details: { en: '', de: '' },
    },
  ],
  experience: [
    {
      org: 'University of Zurich (UZH)',
      period: '09/2026 – Present',
      role: {
        en: 'Software Construction — Team Engineering Projects (3-Person Team)',
        de: 'Software Construction — Team-Softwareprojekte (3er-Team)',
      },
      bullets: {
        en: [
          'Coordinated GitLab workflows (branching, merge requests, task distribution) across three semester assignments.',
          'Co-developed an object/testing framework and extended a language interpreter (type checking, structs, arrays, CLI debugger) in Python; debugged and conformance-tested a Python/Java stack VM.',
        ],
        de: [
          'Koordination von Aufgabenverteilung, GitLab-Repository und Merge-Workflows über drei Semester-Assignments.',
          'Mitentwicklung eines Objekt- und Testsystems sowie Erweiterung eines Sprach-Interpreters (Typprüfung, Structs, Arrays, CLI-Debugger) in Python; Debugging und Konformitätstests einer Stack-VM (Python/Java).',
        ],
      },
    },
    {
      org: 'UBS Switzerland AG, Zürich',
      period: '10/2024 – 08/2025',
      role: {
        en: 'Client Manager Private Clients (Credit Suisse Integration, 100%)',
        de: 'Client Manager Private Clients (Credit Suisse Integration, 100%)',
      },
      bullets: {
        en: [
          'Client advisory (phone & branches) and cross-team interface coordination during the Credit Suisse–UBS migration.',
          'Resolved complex operational cases under strict quality, risk, and compliance standards; supported onboarding of new team members.',
        ],
        de: [
          'Kundenbetreuung (Telefon & Filialen) und Schnittstellenarbeit während der Credit-Suisse-Migration.',
          'Lösung komplexer Prozessfälle unter hohen Qualitäts-, Risiko- und Compliance-Standards sowie Unterstützung beim Onboarding neuer Teammitglieder.',
        ],
      },
    },
    {
      org: 'ETH Zürich — Entomological Collection',
      period: '03–06/2021 & 02–05/2022',
      role: {
        en: 'Digitization & 3D Imaging Assistant (Civil Service)',
        de: 'Digitalisierungsprojekt & 3D-Imaging (Zivildienst)',
      },
      bullets: {
        en: [
          'Installed and operated the DISC3D optical 3D scanner to generate high-resolution 3D research models.',
          'Structured database transcription, data quality verification, and georeferencing of historical specimen archives.',
        ],
        de: [
          'Installation und Betrieb des optischen 3D-Insektenscanners DISC3D sowie Generierung hochauflösender 3D-Modelle.',
          'Strukturierte Datenbankerfassung, Qualitätsprüfung und Georeferenzierung historischer Sammlungsdaten.',
        ],
      },
    },
    {
      org: 'SVA Zürich (via Job Impuls AG)',
      period: '10/2021 – 02/2022',
      role: {
        en: 'Claims Processing Clerk (100%, temporary)',
        de: 'Sachbearbeiter Zusatzleistungen (100%, befristet)',
      },
      bullets: {
        en: [
          'Analyzed, verified, and processed statutory benefit claims with high precision under strict legal guidelines.',
        ],
        de: [
          'Prüfung, Analyse und präzise Abwicklung von Neuanträgen unter strengen gesetzlichen Vorgaben.',
        ],
      },
    },
    {
      org: 'Schmiedewerk Stooss AG, Hedingen',
      period: '08/2015 – 07/2019',
      role: {
        en: 'Commercial Apprentice (Kaufmann EFZ, E-Profil, MEM) & Pre-Apprenticeship',
        de: 'Lehre Kaufmann EFZ (E-Profil, MEM) & Vorpraktikum',
      },
      bullets: {
        en: [
          'Three-year commercial apprenticeship (after 1-year pre-apprenticeship) across Sales, Accounting, Logistics, Archive, and Reception in an international industrial company.',
          'Daily order management, master-data maintenance, and hands-on experience with SAP Business One.',
        ],
        de: [
          'Dreijährige Grundbildung (nach 1-jährigem Vorpraktikum) in Verkauf, Buchhaltung, Logistik, Archiv und Empfang in einem international tätigen Industriebetrieb.',
          'Tägliche Auftrags- und Stammdatenpflege sowie Praxiserfahrung mit SAP Business One.',
        ],
      },
    },
  ],
  hackathons: [
    {
      date: '29–31 Jan 2027',
      name: 'MIT iQuHACK (Remote) / Global Game Jam (ETH)',
      location: 'Online / ETH Zürich',
      focus: { en: 'Quantum Computing Simulators (Python) or 48h Game Dev', de: 'Quantencomputing-Simulatoren (Python) oder 48h Game Dev' },
    },
    {
      date: '12–14 Feb 2027',
      name: 'Hack Winterthur 2027',
      location: 'ZHAW Winterthur',
      focus: { en: '48h Interdisciplinary Swiss Corporate Challenges', de: '48h Interdisziplinäre Schweizer Firmen-Challenges' },
    },
    {
      date: '17–19 Mar 2027',
      name: 'START Hack 2027',
      location: 'St. Gallen',
      focus: { en: '36h Flagship European Student Hackathon', de: '36h Europäischer Flagship-Studentenhackathon' },
    },
  ],
  skills: [
    {
      group: { en: 'Programming', de: 'Programmierung' },
      items: ['Python (primary)', 'C++ (Algorithms)', 'Java (basics)', 'JavaScript / React', 'Three.js / WebGL'],
    },
    {
      group: { en: 'Tools & Systems', de: 'Tools & Systeme' },
      items: ['Git & GitLab', 'VS Code', 'SAP Business One', 'MS 365', 'Adobe Lightroom / Photoshop / Premiere Pro'],
    },
    {
      group: { en: 'Languages', de: 'Sprachen' },
      items: ['German (Native)', 'English (Fluent / C2)', 'French (B1–B2)', 'Italian (A2)'],
    },
  ],
};

const PROJECTS_DATA = [
  {
    id: 'portfolio-3d',
    status: 'live',
    title: 'joelsanto.ch — 3D Park & 4K Space Globe',
    stack: ['React', 'Tailwind CSS', 'Three.js', 'TopoJSON'],
    desc: {
      en: 'Bilingual personal portfolio pairing a calm 2D interface with an interactive 3D twilight park, click-to-walk navigation, and a progressive 4K Earth-Moon travel globe.',
      de: 'Zweisprachiges Portfolio, das eine ruhige 2D-Oberfläche mit einem interaktiven 3D-Park, Click-to-Walk-Steuerung und einem progressiven 4K-Erde-Mond-Globus verbindet.',
    },
    link: 'https://github.com/joelandreasanto/joel-portfolio-website',
  },
  {
    id: 'uzh-swc',
    status: 'academic',
    title: 'Language Interpreter & Stack-VM Tooling (UZH)',
    stack: ['Python', 'Java', 'GitLab CI', 'OOP'],
    desc: {
      en: 'Three-person Software Construction engineering sequence: custom OOP & unit-testing framework, interpreter extensions (type checking, structs, CLI debugger), and stack-VM conformance debugging.',
      de: 'Teamprojekt im Modul Software Construction (UZH): eigenes OOP- & Testsystem, Erweiterung eines Sprach-Interpreters (Typprüfung, Structs, CLI-Debugger) sowie Debugging einer Stack-VM.',
    },
    link: 'https://github.com/joelandreasanto',
  },
  {
    id: 'eth-disc3d',
    status: 'research',
    title: 'ETH Zürich — DISC3D Entomological Digitization',
    stack: ['DISC3D Optical Scanner', '3D Reconstruction', 'Georeferencing'],
    desc: {
      en: 'Installed and operated an optical 3D imaging pipeline for ETH Zurich’s Entomological Collection, generating high-resolution 3D specimen models and validating historical metadata.',
      de: 'Aufbau und Betrieb des optischen 3D-Scanners DISC3D an der Entomologischen Sammlung der ETH Zürich inklusive hochauflösender 3D-Modelle und Georeferenzierung.',
    },
    link: null,
  },
  {
    id: 'braingain',
    status: 'concept',
    title: 'Braingain — Daily Logic & Virtual Escape Rooms',
    stack: ['Mobile App Concept', 'Procedural Puzzles', 'Game Design'],
    desc: {
      en: 'Concept for a clean, healthy daily brain-training app combining algorithmic mini-puzzles (Wordle, Sudoku, Math, Reaction, Chess tactics) into asynchronous friend escape rooms.',
      de: 'Konzept für eine cleane Denkspiel-App, die algorithmische Mini-Puzzles (Wordle, Sudoku, Mathe, Reaktion, Schach-Taktik) in virtuelle Escape Rooms mit Freunden verbindet.',
    },
    link: null,
  },
];

const GALLERY_ITEMS = [
  {
    id: 'p1',
    cat: 'drone',
    title: { en: 'Alpine Ridge at First Light', de: 'Alpiner Grat im ersten Licht' },
    loc: 'Bernese Oberland, CH',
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
    title: { en: 'Nordic Fjord Silence', de: 'Stille im nordischen Fjord' },
    loc: 'Norway',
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

// Visited Countries & Regions (Full Indonesia + Malaysia included; England clipped inside UK)
const TRAVEL_DESTINATIONS = [
  { id: 'ch', iso: '756', name: { en: 'Switzerland', de: 'Schweiz' }, region: 'Europe', lat: 46.818, lng: 8.227, isHome: true, note: { en: 'Home base — Zurich, alpine trails, and lakes.', de: 'Heimat — Zürich, alpine Pässe und Seen.' } },
  { id: 'de', iso: '276', name: { en: 'Germany', de: 'Deutschland' }, region: 'Europe', lat: 51.165, lng: 10.451, note: { en: 'Cities, southern Alps, and road trips across the border.', de: 'Städte, Alpenraum und spontane Trips über die Grenze.' } },
  { id: 'fr', iso: '250', name: { en: 'France', de: 'Frankreich' }, region: 'Europe', lat: 46.227, lng: 2.213, note: { en: 'Coastlines, architecture, and French-speaking regions.', de: 'Küsten, Architektur und französische Regionen.' } },
  { id: 'it', iso: '380', name: { en: 'Italy', de: 'Italien' }, region: 'Europe', lat: 42.833, lng: 12.833, note: { en: 'Northern lakes, Mediterranean coast, and historic towns.', de: 'Oberitalienische Seen, Mittelmeer und historische Städte.' } },
  { id: 'at', iso: '040', name: { en: 'Austria', de: 'Österreich' }, region: 'Europe', lat: 47.516, lng: 14.55, note: { en: 'Alpine valleys and mountain landscapes.', de: 'Alpentäler und Berglandschaften.' } },
  { id: 'li', iso: '438', name: { en: 'Liechtenstein', de: 'Liechtenstein' }, region: 'Europe', lat: 47.166, lng: 9.555, isMicro: true, note: { en: 'Neighboring alpine principality along the Rhine.', de: 'Nachbar-Fürstentum direkt am Rhein.' } },
  { id: 'mc', iso: '492', name: { en: 'Monaco', de: 'Monaco' }, region: 'Europe', lat: 43.738, lng: 7.424, isMicro: true, note: { en: 'Mediterranean harbor and coastal cliffs.', de: 'Mittelmeerhafen und steile Küste.' } },
  { id: 'va', iso: '336', name: { en: 'Vatican City', de: 'Vatikanstadt' }, region: 'Europe', lat: 41.903, lng: 12.453, isMicro: true, note: { en: 'Historic architecture and art collections.', de: 'Historische Architektur und Kunstsammlungen.' } },
  { id: 'es', iso: '724', name: { en: 'Spain', de: 'Spanien' }, region: 'Europe', lat: 40.463, lng: -3.749, note: { en: 'Warm light, vibrant cities, and coastlines.', de: 'Warmes Licht, Städte und Küsten.' } },
  { id: 'pt', iso: '620', name: { en: 'Portugal (incl. Madeira & Azores)', de: 'Portugal (inkl. Madeira & Azoren)' }, region: 'Europe', lat: 39.399, lng: -8.224, note: { en: 'Atlantic cliffs, volcanic islands, and lush trails.', de: 'Atlantikklippen, Vulkaninseln und grüne Wanderwege.' } },
  { id: 'eng', iso: '826', name: { en: 'England', de: 'England' }, region: 'Europe', lat: 52.355, lng: -1.174, isRegional: true, note: { en: 'London & southern England.', de: 'London und Südengland.' } },
  { id: 'nl', iso: '528', name: { en: 'Netherlands', de: 'Niederlande' }, region: 'Europe', lat: 52.132, lng: 5.291, note: { en: 'Canals, cycling culture, and flat horizons.', de: 'Grachten, Velokultur und weite Horizonte.' } },
  { id: 'be', iso: '056', name: { en: 'Belgium', de: 'Belgien' }, region: 'Europe', lat: 50.503, lng: 4.469, note: { en: 'Historic town squares and architecture.', de: 'Historische Altstädte und Architektur.' } },
  { id: 'lu', iso: '442', name: { en: 'Luxembourg', de: 'Luxemburg' }, region: 'Europe', lat: 49.815, lng: 6.129, note: { en: 'Fortress valleys and green hills.', de: 'Festungstäler und grüne Hügel.' } },
  { id: 'cz', iso: '203', name: { en: 'Czechia', de: 'Tschechien' }, region: 'Europe', lat: 49.817, lng: 15.473, note: { en: 'Prague bridges and central European charm.', de: 'Prager Brücken und mitteleuropäisches Flair.' } },
  { id: 'hr', iso: '191', name: { en: 'Croatia', de: 'Kroatien' }, region: 'Europe', lat: 45.1, lng: 15.2, note: { en: 'Clear Adriatic waters and stone towns.', de: 'Klares Adriawasser und Steinstädte.' } },
  { id: 'si', iso: '705', name: { en: 'Slovenia', de: 'Slowenien' }, region: 'Europe', lat: 46.151, lng: 14.995, note: { en: 'Julian Alps and emerald rivers.', de: 'Julische Alpen und smaragdgrüne Flüsse.' } },
  { id: 'gr', iso: '300', name: { en: 'Greece', de: 'Griechenland' }, region: 'Europe', lat: 39.074, lng: 21.824, note: { en: 'Islands, Aegean light, and ancient ruins.', de: 'Inseln, ägäisches Licht und antike Stätten.' } },
  { id: 'se', iso: '752', name: { en: 'Sweden', de: 'Schweden' }, region: 'Europe', lat: 60.128, lng: 18.643, note: { en: 'Nordic archipelagos and calm summer evenings.', de: 'Nordische Schären und ruhige Sommerabende.' } },
  { id: 'no', iso: '578', name: { en: 'Norway', de: 'Norwegen' }, region: 'Europe', lat: 60.472, lng: 8.468, note: { en: 'Dramatic fjords and mountain plateaus.', de: 'Dramatische Fjorde und Hochebenen.' } },
  { id: 'us', iso: '840', name: { en: 'United States', de: 'USA' }, region: 'North America', lat: 39.828, lng: -98.579, note: { en: 'Wide landscapes and iconic cities.', de: 'Weite Landschaften und ikonische Städte.' } },
  { id: 'th', iso: '764', name: { en: 'Thailand', de: 'Thailand' }, region: 'Asia', lat: 15.87, lng: 100.992, note: { en: 'Tropical islands, street food, and temples.', de: 'Tropische Inseln, Streetfood und Tempel.' } },
  { id: 'my', iso: '458', name: { en: 'Malaysia', de: 'Malaysia' }, region: 'Asia', lat: 4.21, lng: 101.975, note: { en: 'Kuala Lumpur skylines, rainforests, and diverse cuisine.', de: 'Kuala Lumpur, Regenwald und vielfältige Küche.' } },
  { id: 'sg', iso: '702', name: { en: 'Singapore', de: 'Singapur' }, region: 'Asia', lat: 1.352, lng: 103.82, isMicro: true, note: { en: 'Futuristic architecture integrated with tropical greenery.', de: 'Futuristische Architektur mitten im tropischen Grün.' } },
  { id: 'id', iso: '360', name: { en: 'Indonesia', de: 'Indonesien' }, region: 'Asia', lat: -2.548, lng: 118.014, note: { en: 'Volcanic landscapes, islands, and dramatic aerial views.', de: 'Vulkanlandschaften, Inseln und beeindruckende Luftaufnahmen.' } },
  { id: 'eg', iso: '818', name: { en: 'Egypt', de: 'Ägypten' }, region: 'Africa', lat: 26.82, lng: 30.802, note: { en: 'Red Sea reefs, desert light, and ancient history.', de: 'Rotes Meer, Wüstenlicht und antike Geschichte.' } },
];

const VISITED_FULL_ISOS = new Set(
  TRAVEL_DESTINATIONS.filter((d) => !d.isRegional && !d.isMicro).map((d) => d.iso)
);

/* ============================================================================
   3. CUSTOM MODERN "JS" MONOGRAM SVG LOGO
   - Smooth modern sans-serif curves with crisp flat-cut tips (strokeLinecap="butt")
   - Barless 'J' fused seamlessly into 'S' at BOTH the top-right vertical tangent
     and the aligned lower bow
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
        strokeOpacity="0.82"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />

      {/* Barless 'J' fused seamlessly at the top-right end (x=43.8, y=18.4) and aligned along the lower bow */}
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
   4. DYNAMIC THREE.JS LOADER HOOK (Zero npm install required for Three.js)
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
   5. TOPOJSON DECODER, PROGRESSIVE 4K EARTH RENDERER & REALISTIC MOON TEXTURES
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
  ctx.strokeStyle = 'rgba(94, 234, 212, 0.06)';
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

  ctx.strokeStyle = 'rgba(94, 234, 212, 0.045)';
  ctx.lineWidth = W / 3400;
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

  ctx.lineJoin = 'round';
  for (const country of countries) {
    ctx.beginPath();
    for (const poly of country.polygons) {
      for (const ring of poly) traceRingClean(ring);
    }
    ctx.strokeStyle = '#151A21';
    ctx.lineWidth = W >= 4000 ? 1.4 : 0.9;
    ctx.stroke();
  }

  // Subtle surface glows for tiny microstates & island archipelagos
  const glowR = W >= 4000 ? 10 : 6;
  const microHighlights = [
    [-25.67, 37.74],
    [-16.96, 32.76],
    [7.424, 43.738],
    [9.555, 47.166],
    [12.453, 41.903],
    [103.82, 1.352],
  ];
  microHighlights.forEach(([lng, lat]) => {
    const [x, y] = toXY(lng, lat);
    const g = ctx.createRadialGradient(x, y, 1.2, x, y, glowR);
    g.addColorStop(0, 'rgba(126, 245, 227, 0.95)');
    g.addColorStop(0.5, 'rgba(94, 234, 212, 0.45)');
    g.addColorStop(1, 'rgba(94, 234, 212, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, glowR, 0, Math.PI * 2);
    ctx.fill();
  });

  return canvas;
}

async function loadProgressiveEarthTexture(THREE, maxAnisotropy, onUpdate) {
  if (cachedEarthCanvas && cachedCountries) {
    const cachedTex = new THREE.CanvasTexture(cachedEarthCanvas);
    cachedTex.anisotropy = Math.min(16, maxAnisotropy);
    cachedTex.needsUpdate = true;
    onUpdate(cachedTex, cachedCountries, true);
    return;
  }

  // Stage 1: Fast 110m vector pass (~100KB) so borders appear almost immediately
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

  // Stage 2: High-res 50m 4K upgrade in the background for razor-sharp close-up zoom
  const hdTopo =
    (await fetchWithTimeout('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json', 8500)) ||
    (await fetchWithTimeout('https://unpkg.com/world-atlas@2/countries-50m.json', 8500));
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

  actx.fillStyle = '#B8BEC7';
  actx.fillRect(0, 0, W, H);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, W, H);

  // Deterministic pseudo-random helper
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Dark Lunar Maria (basalt plains)
  const maria = [
    [290, 210, 120, 82, 0.34],
    [410, 185, 95, 68, 0.3],
    [520, 245, 110, 74, 0.32],
    [650, 205, 85, 62, 0.28],
    [210, 275, 78, 52, 0.26],
    [760, 270, 92, 58, 0.25],
    [455, 315, 70, 46, 0.22],
  ];
  maria.forEach(([x, y, rx, ry, op]) => {
    const g = actx.createRadialGradient(x, y, rx * 0.15, x, y, rx);
    g.addColorStop(0, `rgba(62, 68, 78, ${op})`);
    g.addColorStop(0.65, `rgba(74, 80, 92, ${op * 0.65})`);
    g.addColorStop(1, 'rgba(90, 96, 108, 0)');
    actx.save();
    actx.translate(x, y);
    actx.scale(1, ry / rx);
    actx.translate(-x, -y);
    actx.fillStyle = g;
    actx.beginPath();
    actx.arc(x, y, rx, 0, Math.PI * 2);
    actx.fill();
    actx.restore();

    const bg = bctx.createRadialGradient(x, y, 4, x, y, rx);
    bg.addColorStop(0, 'rgba(65,65,65,0.45)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bctx.fillStyle = bg;
    bctx.beginPath();
    bctx.arc(x, y, rx, 0, Math.PI * 2);
    bctx.fill();
  });

  // Fine regolith mottling
  for (let i = 0; i < 2400; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 1 + rand() * 5;
    const v = rand() > 0.5 ? 215 : 135;
    actx.fillStyle = `rgba(${v},${v},${v + 4},0.08)`;
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();
    const bv = rand() > 0.5 ? 165 : 95;
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.12)`;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  // Impact craters with bright rims, recessed bowls, and occasional ejecta rays
  for (let i = 0; i < 180; i++) {
    const x = rand() * W;
    const y = 26 + rand() * (H - 52);
    const r = 2.5 + Math.pow(rand(), 2.4) * 26;

    if (r > 12 && rand() > 0.45) {
      actx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
      actx.lineWidth = 1.2;
      for (let ray = 0; ray < 8; ray++) {
        const a = (ray / 8) * Math.PI * 2 + rand() * 0.4;
        actx.beginPath();
        actx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        actx.lineTo(x + Math.cos(a) * r * (2.2 + rand() * 1.4), y + Math.sin(a) * r * (2.2 + rand() * 1.4));
        actx.stroke();
      }
    }

    const cg = actx.createRadialGradient(x - r * 0.15, y - r * 0.15, r * 0.1, x, y, r);
    cg.addColorStop(0, 'rgba(92, 98, 108, 0.52)');
    cg.addColorStop(0.76, 'rgba(130, 136, 146, 0.35)');
    cg.addColorStop(0.92, 'rgba(226, 232, 240, 0.48)');
    cg.addColorStop(1, 'rgba(184, 190, 199, 0)');
    actx.fillStyle = cg;
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();

    const bcr = bctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    bcr.addColorStop(0, 'rgba(42, 42, 42, 0.85)');
    bcr.addColorStop(0.78, 'rgba(85, 85, 85, 0.55)');
    bcr.addColorStop(0.93, 'rgba(228, 228, 228, 0.85)');
    bcr.addColorStop(1, 'rgba(128, 128, 128, 0)');
    bctx.fillStyle = bcr;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  return {
    map: new THREE.CanvasTexture(albedo),
    bumpMap: new THREE.CanvasTexture(bump),
  };
}

/* ============================================================================
   6. REALISTIC 3D EARTH-MOON SPACE GLOBE (PROGRESSIVE 4K + POINT-IN-POLYGON)
   ============================================================================ */

function ThreeSpaceGlobe({ destinations, selectedDest, onSelectDest, moonTrueScale, autoRotate }) {
  const containerRef = useRef(null);
  const threeReady = useThreeJS();
  const [mapLoading, setMapLoading] = useState(!cachedEarthCanvas);
  const targetRotRef = useRef({ x: 0.42, y: -1.72 });
  const moonTrueRef = useRef(moonTrueScale);
  const autoRotRef = useRef(autoRotate);
  const countriesRef = useRef(cachedCountries);
  const onSelectRef = useRef(onSelectDest);

  useEffect(() => {
    moonTrueRef.current = moonTrueScale;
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
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 400);
    camera.position.set(0, 0.25, 4.9);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Subtle starfield
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(1200 * 3);
    for (let i = 0; i < 1200; i++) {
      const r = 45 + Math.random() * 80;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xcbd5e1, size: 0.18, transparent: true, opacity: 0.72 })
    );
    scene.add(stars);

    // Lighting (Sun + soft ambient fill)
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.62));
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.35);
    sun.position.set(9, 4, 8);
    scene.add(sun);
    const rimLight = new THREE.DirectionalLight(0x5eead4, 0.35);
    rimLight.position.set(-8, -3, -6);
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

    // Subtle atmospheric halo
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

    // Realistic Cratered Moon with bump relief
    const moonTextures = createProceduralMoonTextures(THREE);
    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 48, 48),
      new THREE.MeshStandardMaterial({
        map: moonTextures.map,
        bumpMap: moonTextures.bumpMap,
        bumpScale: 0.032,
        roughness: 0.92,
        metalness: 0.02,
      })
    );
    scene.add(moonMesh);

    const maxAniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 8;
    let disposed = false;
    const loadedTextures = [];
    setMapLoading(!cachedEarthCanvas);
    loadProgressiveEarthTexture(THREE, maxAniso, (tex, countries, isFinal) => {
      if (disposed) {
        if (tex) tex.dispose();
        return;
      }
      if (countries) countriesRef.current = countries;
      if (tex) {
        loadedTextures.push(tex);
        earthMat.map = tex;
        earthMat.needsUpdate = true;
      }
      if (isFinal) setMapLoading(false);
    });

    // Drag, Wheel Zoom, Touch Pinch-to-Zoom, and Direct Country Click (Point-in-Polygon)
    let isDragging = false;
    let dragged = false;
    let prevX = 0;
    let prevY = 0;
    let pinchDist = null;
    let camZ = 4.9;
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

          // 1. Microstates tight radius first
          let matched = null;
          let bestMicro = Infinity;
          for (const d of destinations) {
            if (!d.isMicro) continue;
            const dLat = d.lat - lat;
            let dLng = d.lng - lng;
            if (dLng > 180) dLng -= 360;
            if (dLng < -180) dLng += 360;
            const ang = Math.hypot(dLat, dLng * Math.cos((lat * Math.PI) / 180));
            if (ang < 2.3 && ang < bestMicro) {
              bestMicro = ang;
              matched = d;
            }
          }

          // 2. Exact point-in-polygon detection across loaded country borders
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

          // 3. Fallback proximity check only if borders haven't loaded yet
          if (!matched && !countriesRef.current) {
            let bestDist = Infinity;
            for (const d of destinations) {
              const dLat = d.lat - lat;
              let dLng = d.lng - lng;
              if (dLng > 180) dLng -= 360;
              if (dLng < -180) dLng += 360;
              const ang = Math.hypot(dLat, dLng * Math.cos((lat * Math.PI) / 180));
              if (ang < 9 && ang < bestDist) {
                bestDist = ang;
                matched = d;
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
      camZ = Math.max(2.35, Math.min(9.5, camZ + e.deltaY * 0.0028));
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
        camZ = Math.max(2.35, Math.min(9.5, camZ + (pinchDist - nextDist) * 0.012));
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
    let moonAngle = 0.65;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (autoRotRef.current && !isDragging) {
        targetRotRef.current.y += 0.0014;
      }
      globeGroup.rotation.x += (targetRotRef.current.x - globeGroup.rotation.x) * 0.09;
      globeGroup.rotation.y += (targetRotRef.current.y - globeGroup.rotation.y) * 0.09;
      camera.position.z += (camZ - camera.position.z) * 0.12;

      moonAngle += 0.0022;
      const moonOrbit = moonTrueRef.current ? 15.5 : 3.45;
      const moonScale = moonTrueRef.current ? 1.0 : 0.62;
      moonMesh.scale.setScalar(moonScale);
      moonMesh.position.set(
        Math.cos(moonAngle) * moonOrbit,
        Math.sin(moonAngle * 0.5) * 0.65,
        Math.sin(moonAngle) * moonOrbit
      );
      moonMesh.rotation.y = -moonAngle;

      stars.rotation.y += 0.00012;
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
      baseOceanTex.dispose();
      loadedTextures.forEach((tex) => tex.dispose());
      moonTextures.map.dispose();
      moonTextures.bumpMap.dispose();
      renderer.dispose();
    };
  }, [threeReady, destinations]);

  return (
    <div className="relative w-full h-[460px] sm:h-[540px] rounded-3xl overflow-hidden border border-[#2A303B] bg-[#0B1018] touch-none">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      {(!threeReady || mapLoading) && (
        <div className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-[#16191E]/85 border border-[#2A303B] text-[11px] font-mono text-[#5EEAD4]">
          {threeReady ? 'Upgrading 4K borders…' : 'Initializing 3D Globe…'}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   7. INTERACTIVE 3D TWILIGHT CITY PARK (Click-to-Walk + Landmarks + Fountain)
   ============================================================================ */

const PARK_BUILDINGS = [
  { id: 'employers', x: 0, z: -34, color: 0x38bdf8 },
  { id: 'photography', x: 32.3, z: -10.5, color: 0x5eead4 },
  { id: 'projects', x: 20, z: 27.5, color: 0xfbbf24 },
  { id: 'travels', x: -20, z: 27.5, color: 0x34d399 },
  { id: 'contact', x: -32.3, z: -10.5, color: 0x818cf8 },
];

const PARK_MONUMENT = { id: 'about', x: 0, z: 23.5, color: 0x5eead4 };

function createParkLabelSprite(THREE, text, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  const r = 28;
  ctx.fillStyle = 'rgba(22, 25, 30, 0.84)';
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
    scene.fog = new THREE.FogExp2(0x111722, 0.0115);

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.2, 220);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Twilight Lighting
    scene.add(new THREE.HemisphereLight(0x94a3b8, 0x162420, 0.72));
    const moonLight = new THREE.DirectionalLight(0xcbe8ff, 0.95);
    moonLight.position.set(28, 48, 22);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.width = 1024;
    moonLight.shadow.mapSize.height = 1024;
    scene.add(moonLight);

    const plazaWarm = new THREE.PointLight(0x5eead4, 0.8, 36);
    plazaWarm.position.set(0, 6.5, 0);
    scene.add(plazaWarm);

    // Materials
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x162621, roughness: 0.96 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x2c333f, roughness: 0.85 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72 });
    const fountainStone = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.62,
      roughness: 0.14,
      metalness: 0.25,
    });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x5eead4 });
    const darkWall = new THREE.MeshStandardMaterial({ color: 0x252c37, roughness: 0.75 });
    const lightWall = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.42,
      roughness: 0.1,
      metalness: 0.25,
    });
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });

    // Ground Lawn
    const ground = new THREE.Mesh(new THREE.CircleGeometry(72, 72), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Central Stone Plaza
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(10.4, 10.7, 0.16, 48), stoneMat);
    plaza.position.y = 0.08;
    plaza.receiveShadow = true;
    scene.add(plaza);

    // Classical 3-Tier Stone Fountain in Center
    const fGroup = new THREE.Group();
    const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.35, 0.72, 36), fountainStone);
    basinOuter.position.y = 0.42;
    basinOuter.castShadow = true;
    basinOuter.receiveShadow = true;
    fGroup.add(basinOuter);
    const basinRim = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.18, 12, 36), curbMat);
    basinRim.rotation.x = Math.PI / 2;
    basinRim.position.y = 0.78;
    fGroup.add(basinRim);
    const basinWater = new THREE.Mesh(new THREE.CircleGeometry(3.92, 32), waterMat);
    basinWater.rotation.x = -Math.PI / 2;
    basinWater.position.y = 0.66;
    fGroup.add(basinWater);
    const rippleRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.24, 32),
      new THREE.MeshBasicMaterial({ color: 0x99f6e4, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    rippleRing.rotation.x = -Math.PI / 2;
    rippleRing.position.y = 0.68;
    fGroup.add(rippleRing);

    // Pedestal & Three Scalloped Tiers
    const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.95, 1.35, 16), fountainStone);
    ped1.position.y = 1.25;
    fGroup.add(ped1);
    const bowl1 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 0.72, 0.55, 24), fountainStone);
    bowl1.position.y = 2.05;
    fGroup.add(bowl1);
    const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 0.95, 16), fountainStone);
    ped2.position.y = 2.68;
    fGroup.add(ped2);
    const bowl2 = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 0.48, 0.44, 20), fountainStone);
    bowl2.position.y = 3.25;
    fGroup.add(bowl2);
    const ped3 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.75, 14), fountainStone);
    ped3.position.y = 3.72;
    fGroup.add(ped3);
    const bowl3 = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.3, 0.32, 16), fountainStone);
    bowl3.position.y = 4.15;
    fGroup.add(bowl3);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), fountainStone);
    finial.position.y = 4.46;
    fGroup.add(finial);

    // Animated Flowing Water Droplets
    const waterDrops = [];
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xa7f3d0, transparent: true, opacity: 0.75 });
    const dropGeo = new THREE.SphereGeometry(0.065, 6, 6);
    const tiers = [
      { count: 10, r: 0.72, topY: 4.12, botY: 3.35 },
      { count: 14, r: 1.34, topY: 3.22, botY: 2.15 },
      { count: 18, r: 2.06, topY: 2.02, botY: 0.72 },
    ];
    tiers.forEach((tier) => {
      for (let i = 0; i < tier.count; i++) {
        const drop = new THREE.Mesh(dropGeo, dropMat);
        drop.userData = {
          angle: (i / tier.count) * Math.PI * 2,
          r: tier.r,
          topY: tier.topY,
          botY: tier.botY,
          phase: (i * 0.37) % 1,
        };
        fGroup.add(drop);
        waterDrops.push(drop);
      }
    });
    scene.add(fGroup);

    // Helper for Warm Amber Garden Lanterns
    const addLantern = (lx, lz) => {
      const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.85, 8), curbMat);
      lBase.position.set(lx, 0.44, lz);
      scene.add(lBase);
      const lGlow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.24), lanternMat);
      lGlow.position.set(lx, 1.0, lz);
      scene.add(lGlow);
      const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 4), darkWall);
      lCap.rotation.y = Math.PI / 4;
      lCap.position.set(lx, 1.24, lz);
      scene.add(lCap);
    };

    // Outer Circular Ring Road
    const ringRoad = new THREE.Mesh(new THREE.RingGeometry(31.8, 36.2, 80), stoneMat);
    ringRoad.rotation.x = -Math.PI / 2;
    ringRoad.position.y = 0.07;
    ringRoad.receiveShadow = true;
    scene.add(ringRoad);

    // 5 Connected Radial Stone Avenues + Bollards + Low Flanking Bushes
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x1b4338, roughness: 0.9 });
    const bushMat2 = new THREE.MeshStandardMaterial({ color: 0x225344, roughness: 0.88 });
    PARK_BUILDINGS.forEach((b) => {
      const dist = Math.hypot(b.x, b.z);
      const len = dist - 10;
      const angle = Math.atan2(b.x, b.z);

      const ave = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, len), stoneMat);
      ave.position.set((b.x / dist) * (10 + len / 2), 0.05, (b.z / dist) * (10 + len / 2));
      ave.rotation.y = angle;
      ave.receiveShadow = true;
      scene.add(ave);

      for (let d = 13; d < dist - 8; d += 7) {
        [-2.05, 2.05].forEach((side) => {
          const px = Math.sin(angle) * d + Math.cos(angle) * side;
          const pz = Math.cos(angle) * d - Math.sin(angle) * side;
          const bPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.9, 8), curbMat);
          bPole.position.set(px, 0.45, pz);
          scene.add(bPole);
          const bCap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glowMat);
          bCap.position.set(px, 0.95, pz);
          scene.add(bCap);
        });
        [-3.05, 3.05].forEach((bSide, sIdx) => {
          const bx = Math.sin(angle) * (d + 2.4) + Math.cos(angle) * bSide;
          const bz = Math.cos(angle) * (d + 2.4) - Math.sin(angle) * bSide;
          const bush = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.68 + (sIdx % 2) * 0.15, 1),
            sIdx === 0 ? bushMat : bushMat2
          );
          bush.scale.set(1.25, 0.72, 1.15);
          bush.position.set(bx, 0.42, bz);
          scene.add(bush);
        });
      }
    });

    // Dedicated Narrow Garden Path & Bushes leading South to the About Me Statue
    const statuePath = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 12.2), stoneMat);
    statuePath.position.set(0, 0.05, 16.4);
    statuePath.receiveShadow = true;
    scene.add(statuePath);
    [13.4, 17.6, 20.4].forEach((sz, idx) => {
      [-1.75, 1.75].forEach((sx) => {
        const bush = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.55 + (idx % 2) * 0.1, 1),
          idx % 2 === 0 ? bushMat : bushMat2
        );
        bush.scale.set(1.2, 0.72, 1.1);
        bush.position.set(sx, 0.36, sz);
        scene.add(bush);
      });
    });

    // Place Plaza-Rim Lanterns (avoiding all path openings) & Outer Ring-Road Lanterns
    const pathAngles = [...PARK_BUILDINGS.map((b) => Math.atan2(b.z, b.x)), Math.PI / 2];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.14;
      const blocksPath = pathAngles.some((pa) => {
        let diff = Math.abs(a - pa) % (Math.PI * 2);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        return diff < 0.24;
      });
      if (!blocksPath) addLantern(Math.cos(a) * 10.7, Math.sin(a) * 10.7);
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r = i % 2 === 0 ? 31.1 : 36.9;
      const lx = Math.cos(a) * r;
      const lz = Math.sin(a) * r;
      const nearB = PARK_BUILDINGS.some((b) => Math.hypot(lx - b.x, lz - b.z) < 9.5);
      if (!nearB) addLantern(lx, lz);
    }

    // Distinctive Architectural Landmarks + Repositioned JS Monument
    const clickableBuildings = [];
    const labelTextures = [];
    let trophyGroup = null;
    let planePivot = null;
    let envelopeGroup = null;
    let monumentCrystal = null;

    // About Me Statue Monument (Deep in South Lawn)
    {
      const mGroup = new THREE.Group();
      mGroup.position.set(PARK_MONUMENT.x, 0, PARK_MONUMENT.z);
      const mPad = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, 0.22, 24), stoneMat);
      mPad.position.y = 0.11;
      mPad.receiveShadow = true;
      mGroup.add(mPad);
      const mStep = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 0.35, 8), curbMat);
      mStep.position.y = 0.35;
      mGroup.add(mStep);
      const mPed = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 2.0, 8), lightWall);
      mPed.position.y = 1.48;
      mPed.castShadow = true;
      mGroup.add(mPed);
      monumentCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.85, 0),
        new THREE.MeshStandardMaterial({
          color: 0x5eead4,
          emissive: 0x2dd4bf,
          emissiveIntensity: 0.55,
          roughness: 0.2,
          metalness: 0.5,
        })
      );
      monumentCrystal.position.y = 3.55;
      mGroup.add(monumentCrystal);
      const mRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.05, 8, 28), glowMat);
      mRing.rotation.x = Math.PI / 2;
      mRing.position.y = 3.55;
      mGroup.add(mRing);
      const mHit = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5.6, 4.6), new THREE.MeshBasicMaterial({ visible: false }));
      mHit.position.y = 2.6;
      mHit.userData = { buildingId: 'about' };
      mGroup.add(mHit);
      clickableBuildings.push(mHit);

      const { sprite: mLabel, tex: mTex } = createParkLabelSprite(
        THREE,
        TRANSLATIONS[lang].park.shortNames.about,
        PARK_MONUMENT.color
      );
      mLabel.position.set(0, 5.5, 0);
      mGroup.add(mLabel);
      labelTextures.push(mTex);
      scene.add(mGroup);
    }

    // 5 Main Buildings Around the Outer Ring
    PARK_BUILDINGS.forEach((b) => {
      const g = new THREE.Group();
      g.position.set(b.x, 0, b.z);
      g.rotation.y = Math.atan2(-b.x, -b.z);

      const accentMat = new THREE.MeshBasicMaterial({ color: b.color });
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 0.24, 32), stoneMat);
      pad.position.y = 0.12;
      pad.receiveShadow = true;
      g.add(pad);

      if (b.id === 'employers') {
        // Neoclassical University Hall
        const body = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.4, 6.8), lightWall);
        body.position.y = 2.9;
        body.castShadow = true;
        g.add(body);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(7.0, 2.2, 4), darkWall);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 6.7;
        g.add(roof);
        [-3.4, -1.2, 1.2, 3.4].forEach((cx) => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.8, 12), curbMat);
          col.position.set(cx, 2.6, 3.65);
          g.add(col);
        });
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.55, 1.2), curbMat);
        lintel.position.set(0, 5.15, 3.65);
        g.add(lintel);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.14, 0.16), accentMat);
        strip.position.set(0, 5.48, 4.22);
        g.add(strip);
      } else if (b.id === 'photography') {
        // Glass Photo Studio + Camera Aperture Ring
        const base = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.8, 7.0), darkWall);
        base.position.y = 2.6;
        base.castShadow = true;
        g.add(base);
        const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.4, 0.3), glassMat);
        frontGlass.position.set(0, 2.6, 3.55);
        g.add(frontGlass);
        const sky = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.35, 4.4), glassMat);
        sky.position.y = 5.15;
        g.add(sky);
        const lensOuter = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.22, 14, 32), curbMat);
        lensOuter.position.set(0, 6.7, 1.4);
        g.add(lensOuter);
        const lensGlow = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.08, 10, 28), accentMat);
        lensGlow.position.set(0, 6.7, 1.4);
        g.add(lensGlow);
      } else if (b.id === 'projects') {
        // Maker Tech Lab + Rotating Golden 3D Trophy
        const main = new THREE.Mesh(new THREE.BoxGeometry(8.8, 5.0, 7.4), darkWall);
        main.position.y = 2.7;
        main.castShadow = true;
        g.add(main);
        const glassBand = new THREE.Mesh(new THREE.BoxGeometry(9.0, 1.6, 5.6), glassMat);
        glassBand.position.y = 3.0;
        g.add(glassBand);
        const hPad = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.45, 28), accentMat);
        hPad.rotation.x = -Math.PI / 2;
        hPad.position.y = 5.28;
        g.add(hPad);

        trophyGroup = new THREE.Group();
        trophyGroup.position.y = 6.9;
        const goldMat = new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0x92400e,
          emissiveIntensity: 0.25,
          metalness: 0.78,
          roughness: 0.22,
        });
        const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.34, 16), darkWall);
        tBase.position.y = -0.95;
        trophyGroup.add(tBase);
        const tStem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 0.75, 14), goldMat);
        tStem.position.y = -0.45;
        trophyGroup.add(tStem);
        const tCup = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.46, 1.4, 20), goldMat);
        tCup.position.y = 0.55;
        trophyGroup.add(tCup);
        const tRim = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 10, 26), goldMat);
        tRim.rotation.x = Math.PI / 2;
        tRim.position.y = 1.24;
        trophyGroup.add(tRim);
        [-1.08, 1.08].forEach((side) => {
          const handle = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.075, 8, 18), goldMat);
          handle.position.set(side, 0.65, 0);
          trophyGroup.add(handle);
        });
        const tStar = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.32, 0),
          new THREE.MeshBasicMaterial({ color: 0x5eead4 })
        );
        tStar.position.y = 1.82;
        trophyGroup.add(tStar);
        g.add(trophyGroup);
      } else if (b.id === 'travels') {
        // Airport Terminal + Control Tower + Orbiting Model Airplane
        const term = new THREE.Mesh(new THREE.BoxGeometry(9.4, 3.6, 5.8), lightWall);
        term.position.set(-0.6, 2.0, 0);
        term.castShadow = true;
        g.add(term);
        const termGlass = new THREE.Mesh(new THREE.BoxGeometry(8.6, 2.0, 0.25), glassMat);
        termGlass.position.set(-0.6, 2.1, 2.95);
        g.add(termGlass);
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.05, 7.2, 12), darkWall);
        tower.position.set(3.5, 3.8, -1.2);
        g.add(tower);
        const cab = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.1, 1.25, 12), glassMat);
        cab.position.set(3.5, 7.6, -1.2);
        g.add(cab);
        const cabRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 0.22, 12), accentMat);
        cabRoof.position.set(3.5, 8.32, -1.2);
        g.add(cabRoof);

        // Sleek Silver Model Plane orbiting above terminal
        planePivot = new THREE.Group();
        planePivot.position.set(0, 7.8, 0);
        const planeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.25 });
        const plane = new THREE.Group();
        plane.position.set(4.4, 0, 0);
        plane.rotation.z = -0.22;
        const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 2.4, 10), planeMat);
        fuse.rotation.x = Math.PI / 2;
        plane.add(fuse);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.55), planeMat);
        plane.add(wing);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.32), planeMat);
        tail.position.z = -1.0;
        plane.add(tail);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.35), accentMat);
        fin.position.set(0, 0.28, -1.0);
        plane.add(fin);
        planePivot.add(plane);
        g.add(planePivot);
      } else if (b.id === 'contact') {
        // Post / Signal Pavilion + Floating 3D Aquamarine Envelope
        const pav = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 4.4, 8), darkWall);
        pav.position.y = 2.4;
        pav.castShadow = true;
        g.add(pav);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.14, 10, 24), accentMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 4.6;
        g.add(ring);

        envelopeGroup = new THREE.Group();
        envelopeGroup.position.y = 6.8;
        const envMat = new THREE.MeshStandardMaterial({
          color: 0x5eead4,
          emissive: 0x14b8a6,
          emissiveIntensity: 0.35,
          roughness: 0.25,
          metalness: 0.3,
        });
        const envBody = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.9, 0.26), envMat);
        envelopeGroup.add(envBody);
        const flapL = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 0.32), darkWall);
        flapL.position.set(-0.68, 0.36, 0.04);
        flapL.rotation.z = -0.52;
        envelopeGroup.add(flapL);
        const flapR = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 0.32), darkWall);
        flapR.position.set(0.68, 0.36, 0.04);
        flapR.rotation.z = 0.52;
        envelopeGroup.add(flapR);
        g.add(envelopeGroup);
      }

      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(12, 10, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 5.0;
      hitbox.userData = { buildingId: b.id };
      g.add(hitbox);
      clickableBuildings.push(hitbox);

      // Floating Landmark Signpost
      const { sprite: bLabel, tex: bTex } = createParkLabelSprite(
        THREE,
        TRANSLATIONS[lang].park.shortNames[b.id],
        b.color
      );
      bLabel.position.set(0, 10.6, 0);
      g.add(bLabel);
      labelTextures.push(bTex);

      scene.add(g);
    });

    // Exact Point-to-Segment Distance so NO trees ever spawn on any path
    const distToSegment = (px, pz, ax, az, bx, bz) => {
      const vx = bx - ax;
      const vz = bz - az;
      const len2 = vx * vx + vz * vz || 1;
      const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / len2));
      return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
    };

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2f2f, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x163832, roughness: 0.85 });
    const leafMatAlt = new THREE.MeshStandardMaterial({ color: 0x1c453c, roughness: 0.86 });
    for (let i = 0; i < 110; i++) {
      const a = (i / 110) * Math.PI * 2 + (i % 5) * 0.07;
      const r = 14.5 + ((i * 17) % 44);
      const tx = Math.cos(a) * r;
      const tz = Math.sin(a) * r;
      const onRingRoad = r > 28.8 && r < 39.2;
      const nearMonument = Math.hypot(tx - PARK_MONUMENT.x, tz - PARK_MONUMENT.z) < 6.2;
      const onStatuePath = distToSegment(tx, tz, 0, 0, PARK_MONUMENT.x, PARK_MONUMENT.z) < 3.6;
      const nearBuilding = PARK_BUILDINGS.some((b) => Math.hypot(tx - b.x, tz - b.z) < 12.2);
      const onRadialPath = PARK_BUILDINGS.some((b) => distToSegment(tx, tz, 0, 0, b.x, b.z) < 4.8);
      if (onRingRoad || nearMonument || onStatuePath || nearBuilding || onRadialPath) continue;

      const tree = new THREE.Group();
      const s = 0.85 + (i % 4) * 0.16;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.28 * s, 2.2 * s, 7), trunkMat);
      trunk.position.y = 1.1 * s;
      tree.add(trunk);
      const crown1 = new THREE.Mesh(new THREE.ConeGeometry(1.65 * s, 3.4 * s, 7), i % 2 === 0 ? leafMat : leafMatAlt);
      crown1.position.y = 3.2 * s;
      crown1.castShadow = true;
      tree.add(crown1);
      const crown2 = new THREE.Mesh(new THREE.ConeGeometry(1.15 * s, 2.5 * s, 7), leafMatAlt);
      crown2.position.y = 4.7 * s;
      tree.add(crown2);
      tree.position.set(tx, 0, tz);
      scene.add(tree);
    }

    // Subtle Floating Twilight Fireflies
    const ffGeo = new THREE.BufferGeometry();
    const ffPos = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 6 + Math.random() * 44;
      ffPos[i * 3] = Math.cos(a) * r;
      ffPos[i * 3 + 1] = 1.2 + Math.random() * 4.5;
      ffPos[i * 3 + 2] = Math.sin(a) * r;
    }
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    const fireflies = new THREE.Points(
      ffGeo,
      new THREE.PointsMaterial({ color: 0x99f6e4, size: 0.22, transparent: true, opacity: 0.72 })
    );
    scene.add(fireflies);

    // Explorer Avatar
    const avatar = new THREE.Group();
    avatar.position.set(0, 0, 8);
    const avBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.42, 1.25, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
    );
    avBody.position.y = 0.78;
    avBody.castShadow = true;
    avatar.add(avBody);
    const avHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })
    );
    avHead.position.y = 1.66;
    avatar.add(avHead);
    const beacon = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.66, 24), glowMat);
    beacon.rotation.x = -Math.PI / 2;
    beacon.position.y = 0.14;
    avatar.add(beacon);
    scene.add(avatar);

    // Click-to-Walk Destination Ripple Marker
    const targetMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.68, 28),
      new THREE.MeshBasicMaterial({ color: 0x5eead4, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    targetMarker.rotation.x = -Math.PI / 2;
    targetMarker.position.y = 0.16;
    targetMarker.visible = false;
    scene.add(targetMarker);

    let walkTarget = null;

    // Input Handling (WASD + Click/Tap-to-Walk + Drag-to-Orbit + Touch Pinch-to-Zoom)
    const keys = {};
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      keys[k] = true;
      if (k === 'enter' || k === 'e') {
        const hit =
          PARK_BUILDINGS.find((b) => Math.hypot(avatar.position.x - b.x, avatar.position.z - b.z) < 10.5) ||
          (Math.hypot(avatar.position.x - PARK_MONUMENT.x, avatar.position.z - PARK_MONUMENT.z) < 5.0
            ? PARK_MONUMENT
            : null);
        if (hit) onEnterRef.current(hit.id);
      }
    };
    const onKeyUp = (e) => {
      keys[e.key.toLowerCase()] = false;
    };

    let dragging = false;
    let moved = false;
    let prevX = 0;
    let prevY = 0;
    let pinchDist = null;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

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
            if (r > 4.9 && r < 52) {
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
      camStateRef.current.dist = Math.max(8, Math.min(34, camStateRef.current.dist + e.deltaY * 0.015));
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
        camStateRef.current.dist = Math.max(8, Math.min(34, camStateRef.current.dist + (pinchDist - nextDist) * 0.04));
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
    let lastNearby = null;
    const speed = 0.24;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      frame++;

      const fwd = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
      const strafe = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
      if (fwd !== 0 || strafe !== 0) {
        walkTarget = null;
        targetMarker.visible = false;
        const yaw = camStateRef.current.yaw;
        const moveX = -Math.sin(yaw) * fwd + Math.cos(yaw) * strafe;
        const moveZ = -Math.cos(yaw) * fwd - Math.sin(yaw) * strafe;
        const len = Math.hypot(moveX, moveZ) || 1;
        const nx = avatar.position.x + (moveX / len) * speed;
        const nz = avatar.position.z + (moveZ / len) * speed;
        const r = Math.hypot(nx, nz);
        if (r > 5.0 && r < 52) {
          avatar.position.x = nx;
          avatar.position.z = nz;
          avatar.rotation.y = Math.atan2(moveX, moveZ);
        }
      } else if (walkTarget) {
        const dx = walkTarget.x - avatar.position.x;
        const dz = walkTarget.z - avatar.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.35) {
          walkTarget = null;
          targetMarker.visible = false;
        } else {
          const step = Math.min(0.24, dist);
          const nx = avatar.position.x + (dx / dist) * step;
          const nz = avatar.position.z + (dz / dist) * step;
          const r = Math.hypot(nx, nz);
          if (r > 4.9 && r < 52) {
            avatar.position.x = nx;
            avatar.position.z = nz;
            avatar.rotation.y = Math.atan2(dx, dz);
          } else {
            walkTarget = null;
            targetMarker.visible = false;
          }
          const pulse = 1 + Math.sin(frame * 0.14) * 0.18;
          targetMarker.scale.setScalar(pulse);
        }
      }

      // Animate fountain water, ripples, landmarks, and fireflies
      const tSec = frame * 0.016;
      waterDrops.forEach((d) => {
        const u = d.userData;
        const prog = (u.phase + tSec * 0.85) % 1;
        const out = u.r + prog * 0.36;
        d.position.set(
          Math.cos(u.angle) * out,
          u.topY - prog * prog * (u.topY - u.botY),
          Math.sin(u.angle) * out
        );
      });
      const rip = 1 + ((tSec * 0.45) % 1) * 0.72;
      rippleRing.scale.setScalar(rip);
      rippleRing.material.opacity = 0.35 * (1 - ((tSec * 0.45) % 1));
      if (trophyGroup) {
        trophyGroup.rotation.y += 0.015;
        trophyGroup.position.y = 6.9 + Math.sin(tSec * 1.6) * 0.22;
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

      // Update camera smoothly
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

        <button
          onClick={onEnable3D}
          className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-[#1E2229] border border-[#2A303B] hover:border-[#5EEAD4]/60 text-xs font-medium text-[#CBD5E1] hover:text-[#5EEAD4] transition shadow-md"
        >
          <Icons.Compass className="w-4 h-4 text-[#5EEAD4]" />
          <span>{t.home.explore3d}</span>
        </button>
      </div>
    </div>
  );
}

function EmployersPage({ lang, onOpenCV, onNavigateContact }) {
  const t = TRANSLATIONS[lang].employers;
  return (
    <div className="max-w-5xl mx-auto px-6 pt-28 pb-28 space-y-12">
      {/* Header Card */}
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

      {/* Summary */}
      <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed max-w-3xl">
        {EMPLOYER_DATA.summary[lang]}
      </p>

      {/* Experience & IT Projects */}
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

      {/* Education */}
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

      {/* Chronological 2027 Hackathons */}
      <section className="space-y-4">
        <div>
          <h3 className="text-sm font-mono uppercase tracking-widest text-[#5EEAD4]">{t.hackTitle}</h3>
          <p className="text-xs text-[#94A3B8] mt-0.5">{t.hackSub}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {EMPLOYER_DATA.hackathons.map((h, idx) => (
            <div key={idx} className="p-5 rounded-2xl bg-[#1E2229] border border-[#2A303B] space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#5EEAD4]">
                <span>{h.date}</span>
                <Icons.Trophy className="w-3.5 h-3.5" />
              </div>
              <div className="text-sm font-semibold text-[#F1F5F9]">{h.name}</div>
              <div className="text-xs text-[#94A3B8]">{h.location}</div>
              <div className="text-xs text-[#CBD5E1] pt-1">{h.focus[lang]}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Skills & Languages */}
      <section className="space-y-4">
        <h3 className="text-sm font-mono uppercase tracking-widest text-[#5EEAD4]">{t.skillsTitle}</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {EMPLOYER_DATA.skills.map((grp, idx) => (
            <div key={idx} className="p-5 rounded-2xl bg-[#1E2229] border border-[#2A303B] space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#F1F5F9]">{grp.group[lang]}</div>
              <div className="flex flex-wrap gap-1.5">
                {grp.items.map((item) => (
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

function PhotographyPage({ lang, onNavigateContact }) {
  const t = TRANSLATIONS[lang].photography;
  const [filter, setFilter] = useState('all');
  const [activeItem, setActiveItem] = useState(null);

  const visible = filter === 'all' ? GALLERY_ITEMS : GALLERY_ITEMS.filter((i) => i.cat === filter);

  return (
    <div className="max-w-5xl mx-auto px-6 pt-28 pb-28 space-y-10">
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

      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {Object.entries(t.filters).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-3.5 py-1.5 rounded-full text-xs border transition ${
              filter === key
                ? 'bg-[#5EEAD4] text-[#16191E] border-[#5EEAD4] font-semibold'
                : 'bg-[#1E2229] text-[#CBD5E1] border-[#2A303B] hover:border-[#5EEAD4]/40'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Gallery Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {visible.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveItem(item)}
            className={`group relative h-60 rounded-2xl overflow-hidden border border-[#2A303B] hover:border-[#5EEAD4]/55 bg-gradient-to-br ${item.grad} p-5 flex flex-col justify-between text-left transition-all hover:-translate-y-1`}
          >
            <div className="flex items-center justify-between w-full">
              <span className="px-2.5 py-1 rounded-full bg-[#16191E]/75 text-[10px] font-mono text-[#5EEAD4] uppercase">
                {t.filters[item.cat]}
              </span>
              {item.cat === 'drone' && <Icons.Play className="w-4 h-4 text-[#CBD5E1] group-hover:text-[#5EEAD4]" />}
            </div>
            <div className="space-y-1">
              <div className="text-sm font-medium text-[#F1F5F9]">{item.title[lang]}</div>
              <div className="text-[11px] text-[#94A3B8]">
                {item.loc} · {item.specs}
              </div>
            </div>
          </button>
        ))}
      </div>

      <p className="text-xs font-mono text-[#64748B]">{t.mediaNote}</p>

      {/* Lightbox Modal */}
      {activeItem && (
        <div
          onClick={() => setActiveItem(null)}
          className="fixed inset-0 z-50 bg-[#0B0D11]/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl bg-[#1E2229] border border-[#2A303B] overflow-hidden shadow-2xl"
          >
            <div className={`h-72 sm:h-96 bg-gradient-to-br ${activeItem.grad} flex items-center justify-center p-6`}>
              <div className="text-center space-y-2">
                <Icons.Camera className="w-8 h-8 text-[#5EEAD4] mx-auto opacity-80" />
                <div className="text-xs font-mono text-[#CBD5E1]">{activeItem.specs}</div>
              </div>
            </div>
            <div className="p-5 flex items-center justify-between">
              <div>
                <div className="text-base font-medium text-[#F1F5F9]">{activeItem.title[lang]}</div>
                <div className="text-xs text-[#94A3B8]">{activeItem.loc}</div>
              </div>
              <button
                onClick={() => setActiveItem(null)}
                className="p-2 rounded-lg text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                <Icons.X className="w-4 h-4" />
              </button>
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
              <h3 className="text-lg font-semibold text-[#F1F5F9]">{proj.title}</h3>
              <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">{proj.desc[lang]}</p>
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1E2229] border border-[#2A303B] hover:border-[#5EEAD4]/50 text-xs text-[#CBD5E1]"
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
          <p className="text-sm text-[#CBD5E1] leading-relaxed pt-2 italic">{t.about.bioPlaceholder}</p>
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
        </div>
      </aside>
    </>
  );
}

function AIConcierge({ lang, onNavigate, onEnable3D, open, setOpen }) {
  const t = TRANSLATIONS[lang].ai;
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);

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
          ? 'Launching the interactive 3D Twilight Park — click the ground to walk around the 3-tier fountain and visit each landmark!'
          : 'Starte den interaktiven 3D-Park — klicke einfach auf den Boden zum Laufen und erkunde alle Gebäude rund um den Brunnen!';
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
          ? 'Joel has explored 26+ countries & regions across 4 continents — check out the interactive 4K Earth-Moon globe!'
          : 'Joel hat über 26 Länder & Regionen auf 4 Kontinenten bereist — schau dir den interaktiven 4K-Globus an!';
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

const VALID_PAGES = new Set(['home', 'employers', 'photography', 'projects', 'travels', 'about', 'contact']);

function readInitialRoute() {
  if (typeof window === 'undefined') return { page: 'home', is3D: false };
  const h = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (h === '3d') return { page: 'home', is3D: true };
  if (VALID_PAGES.has(h)) return { page: h, is3D: false };
  return { page: 'home', is3D: false };
}

function PortfolioApp() {
  const initialRoute = useMemo(() => readInitialRoute(), []);
  const [lang, setLang] = useState('en');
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

  // Sync URL Hash for Browser Back/Forward & Shareable Direct Links (#employers, #3d, etc.)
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
      {/* Top Navigation Bar */}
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

      {/* Bottom-Left Return to 3D Park Pill (when entered via a 3D landmark) */}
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

      {/* Impressum & Privacy Modal */}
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
              <p className="text-[#94A3B8]">{t.impressum.copyright}</p>
            </div>
          </div>
        </div>
      )}

      {/* Privacy-Safe Bilingual Printable CV Modal */}
      {showCV && (
        <div
          onClick={() => setShowCV(false)}
          className="fixed inset-0 z-50 bg-[#0B0D11]/85 backdrop-blur-sm flex items-start justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <style>{`
            @media print {
              body { background: #ffffff !important; }
              body * { visibility: hidden; }
              #printable-cv, #printable-cv * { visibility: visible; }
              #printable-cv {
                position: absolute;
                left: 0;
                top: 0;
                width: 100%;
                margin: 0 !important;
                padding: 18px 24px !important;
                background: #ffffff !important;
                color: #1f2937 !important;
                border: none !important;
                box-shadow: none !important;
              }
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
                  <div key={i} className="space-y-0.5">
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
                {EMPLOYER_DATA.experience.map((exp, i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-[#F1F5F9] cv-heading">
                        {exp.role[lang]} — {exp.org}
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
                    <span>{g.items.join(', ')}</span>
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
        </div>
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
  return (
    <ErrorBoundary>
      <PortfolioApp />
    </ErrorBoundary>
  );
}