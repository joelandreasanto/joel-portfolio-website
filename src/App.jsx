import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';

/* ============================================================================
   0. NATIVE INLINE SVG ICONS (React 18/19 Safe — Zero External Icon Conflicts)
   ============================================================================ */

function IconBase({ className = 'w-4 h-4', children, viewBox = '0 0 24 24', fill = 'none' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      fill={fill}
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const Icons = {
  Box: ({ className }) => (
    <IconBase className={className}>
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </IconBase>
  ),
  Camera: ({ className }) => (
    <IconBase className={className}>
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </IconBase>
  ),
  Briefcase: ({ className }) => (
    <IconBase className={className}>
      <rect width="20" height="14" x="2" y="7" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </IconBase>
  ),
  Code2: ({ className }) => (
    <IconBase className={className}>
      <path d="m18 16 4-4-4-4" />
      <path d="m6 8-4 4 4 4" />
      <path d="m14.5 4-5 16" />
    </IconBase>
  ),
  Globe: ({ className }) => (
    <IconBase className={className}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </IconBase>
  ),
  Mail: ({ className }) => (
    <IconBase className={className}>
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </IconBase>
  ),
  Sparkles: ({ className }) => (
    <IconBase className={className}>
      <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z" />
      <path d="M5 3v4" />
      <path d="M3 5h4" />
    </IconBase>
  ),
  Volume2: ({ className }) => (
    <IconBase className={className}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </IconBase>
  ),
  VolumeX: ({ className }) => (
    <IconBase className={className}>
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <line x1="22" x2="16" y1="9" y2="15" />
      <line x1="16" x2="22" y1="9" y2="15" />
    </IconBase>
  ),
  Github: ({ className }) => (
    <IconBase className={className}>
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </IconBase>
  ),
  Linkedin: ({ className }) => (
    <IconBase className={className}>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </IconBase>
  ),
  X: ({ className }) => (
    <IconBase className={className}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </IconBase>
  ),
  ArrowRight: ({ className }) => (
    <IconBase className={className}>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </IconBase>
  ),
  ArrowLeft: ({ className }) => (
    <IconBase className={className}>
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </IconBase>
  ),
  MapPin: ({ className }) => (
    <IconBase className={className}>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </IconBase>
  ),
  ChevronRight: ({ className }) => (
    <IconBase className={className}>
      <path d="m9 18 6-6-6-6" />
    </IconBase>
  ),
  Send: ({ className }) => (
    <IconBase className={className}>
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </IconBase>
  ),
  CheckCircle2: ({ className }) => (
    <IconBase className={className}>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </IconBase>
  ),
  Play: ({ className }) => (
    <IconBase className={className}>
      <polygon points="6 3 20 12 6 21 6 3" />
    </IconBase>
  ),
  Pause: ({ className }) => (
    <IconBase className={className}>
      <rect width="4" height="16" x="6" y="4" />
      <rect width="4" height="16" x="14" y="4" />
    </IconBase>
  ),
  Award: ({ className }) => (
    <IconBase className={className}>
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </IconBase>
  ),
  Printer: ({ className }) => (
    <IconBase className={className}>
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect width="12" height="8" x="6" y="14" />
    </IconBase>
  ),
  Compass: ({ className }) => (
    <IconBase className={className}>
      <circle cx="12" cy="12" r="10" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </IconBase>
  ),
  Home: ({ className }) => (
    <IconBase className={className}>
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </IconBase>
  ),
  PanelLeft: ({ className }) => (
    <IconBase className={className}>
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M9 3v18" />
    </IconBase>
  ),
  Pin: ({ className }) => (
    <IconBase className={className}>
      <line x1="12" x2="12" y1="17" y2="22" />
      <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z" />
    </IconBase>
  ),
  PinOff: ({ className }) => (
    <IconBase className={className}>
      <line x1="2" x2="22" y1="2" y2="22" />
      <line x1="12" x2="12" y1="17" y2="22" />
      <path d="M9 9v1.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V17h12" />
      <path d="M15 9.34V6h1a2 2 0 0 0 0-4H7.89" />
    </IconBase>
  ),
  Eye: ({ className }) => (
    <IconBase className={className}>
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </IconBase>
  ),
  Orbit: ({ className }) => (
    <IconBase className={className}>
      <circle cx="12" cy="12" r="3" />
      <circle cx="19" cy="5" r="2" />
      <circle cx="5" cy="19" r="2" />
      <path d="M10.4 21.9a10 10 0 0 0 9.941-15.416" />
      <path d="M13.5 2.1a10 10 0 0 0-9.841 15.416" />
    </IconBase>
  ),
  Search: ({ className }) => (
    <IconBase className={className}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </IconBase>
  ),
  GraduationCap: ({ className }) => (
    <IconBase className={className}>
      <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
      <path d="M22 10v6" />
      <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
    </IconBase>
  ),
};

/* ============================================================================
   1. PORTFOLIO DATA & BILINGUAL TRANSLATIONS (EN / DE)
   ============================================================================ */

const TRANSLATIONS = {
  en: {
    nav: {
      home: 'Home',
      employers: 'For Employers',
      photography: 'Photo & Video',
      projects: 'Projects',
      travels: 'Travels',
      contact: 'Contact',
      mode3d: '3D Park',
      mode2d: '2D View',
      backHome: 'Home',
      returnPark: 'Return to 3D Park',
      explore3d: 'Explore in 3D Park',
      sidebarNav: 'Navigation',
      sidebarInteractive: 'Interactive Modes',
      sidebarLang: 'Language',
      parkToggleLabel: '3D Park Mode',
      aiGuideLabel: 'Open AI Guide',
      pinSidebar: 'Pin sidebar',
      unpinSidebar: 'Unpin sidebar',
      openMenu: 'Open navigation sidebar',
    },
    home: {
      cards: [
        { id: 'employers', title: 'For Employers' },
        { id: 'photography', title: 'Photo & Video' },
        { id: 'projects', title: 'Projects' },
        { id: 'travels', title: 'Travels' },
        { id: 'contact', title: 'Contact' },
      ],
    },
    employers: {
      badge: 'Available for Internships & Working Student Roles',
      role: 'Computer Science Student — UZH & ETH Zurich (Guest)',
      location: 'Zurich Area, Switzerland',
      downloadCv: 'Preview / Print CV',
      getInTouch: 'Get in Touch',
      eduTitle: 'Education',
      skillsTitle: 'Core Skills & Stack',
      hackathonsTitle: 'Hackathons & Initiatives',
      courseworkLabel: 'Selected Coursework',
      cvModalTitle: 'Curriculum Vitae — Joel Santo',
      printBtn: 'Print / Save PDF',
    },
    photography: {
      heroTag: 'Aerial & Still Imagery',
      heroTitle: 'Light, Horizon & Perspective',
      heroSubtitle: 'Selected photography and calm drone cinematography.',
      soundOn: 'Ambient Audio: On',
      soundOff: 'Ambient Audio: Off',
      filterAll: 'All',
      filterPhoto: 'Photography',
      filterDrone: 'Drone Video',
      ctaTitle: 'Interested in a shoot or aerial footage?',
      ctaSubtitle: 'Available for portraits, landscapes, and calm drone videography around Zurich and beyond.',
      ctaButton: 'Book a Shoot',
      videoNote: 'Atmospheric preview · Drop your MP4 into the <video> slot in code',
    },
    projects: {
      title: 'Projects & Achievements',
      subtitle: 'Selected software builds, app concepts, and upcoming engineering sprints.',
      filterAll: 'All',
      filterApps: 'Apps & Games',
      filterSystems: 'CS & Systems',
      filterHackathons: 'Hackathons',
      detailsOpen: 'Close Details',
      detailsClosed: 'View Details',
      statusLabels: {
        'Live v2': 'Live v2',
        'In Concept / Prototype': 'In Concept / Prototype',
        'In Concept': 'In Concept',
        Upcoming: 'Upcoming',
      },
    },
    travels: {
      title: 'Travels',
      subtitle: 'Orbit the Earth in space to explore visited countries, or select a destination below.',
      dragHint: 'Drag to orbit · Scroll to zoom · Click any glowing pin',
      closePanel: 'Close',
      sampleNote: '25 visited destinations + Switzerland (Home Base) · Real Natural Earth borders',
      mediaLabel: 'Captured Moments',
      moonCinematic: 'Moon: Cinematic (10× R)',
      moonTrue: 'Moon: True Scale (60.3× R)',
      autoRotateOn: 'Pause Spin',
      autoRotateOff: 'Resume Spin',
      searchPlaceholder: 'Filter destinations...',
      allRegions: 'All',
    },
    contact: {
      title: 'Get in Touch',
      subtitle: 'Whether it is a recruiting inquiry, a photo/drone shoot, or a project idea — feel free to reach out.',
      categoryLabel: 'Inquiry Category',
      categories: {
        general: 'General',
        employer: 'Recruiting / Employment',
        photo: 'Photography / Videography Booking',
        project: 'Project Collaboration',
      },
      nameLabel: 'Name',
      namePlaceholder: 'Your name',
      emailLabel: 'Email',
      emailPlaceholder: 'you@example.com',
      messageLabel: 'Message',
      messagePlaceholder: 'Tell me a bit about what you have in mind...',
      sendBtn: 'Send Message',
      sentTitle: 'Message Received',
      sentText: 'Thank you for reaching out! I will get back to you as soon as possible.',
      sendAnother: 'Send Another Message',
      directTitle: 'Direct Channels',
      basedIn: 'Based in Zurich, Switzerland',
    },
    park: {
      controlsHint: 'WASD / Arrows · Shift sprint · Drag to orbit & tilt · R/F pitch · Q/E yaw',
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
        projects: 'Innovation Tech Lab · Projects',
        travels: 'Observatory Dome · Travels',
        contact: 'Signal Pavilion · Contact',
      },
      shortNames: {
        employers: 'Hall',
        photography: 'Studio',
        projects: 'Lab',
        travels: 'Observatory',
        contact: 'Pavilion',
      },
    },
    ai: {
      button: 'AI Guide',
      title: 'Navigation Concierge',
      subtitle: 'Powered by Gemini',
      placeholder: 'Ask where to go or about Joel...',
      welcome: 'Hi! I am Joel’s navigation guide. Tell me what you are looking for and I will take you right there.',
      goThere: 'Go there',
      starters: [
        { label: "I'm a recruiter", prompt: "I'm a recruiter looking for Joel's CV and CS background." },
        { label: 'Drone & photo', prompt: 'Show me drone videos and photography.' },
        { label: 'Where has Joel traveled?', prompt: 'Where has Joel traveled? Show me the 3D globe.' },
        { label: 'Take me to 3D Park', prompt: 'Take me to the 3D City Park mode!' },
      ],
    },
    footer: {
      impressum: 'Impressum',
      rights: 'Joel Santo · Zurich, Switzerland',
      impressumTitle: 'Impressum & Legal Notice',
      impressumBody:
        'Responsible for the content of this personal portfolio website:\n\nJoel Santo\nZurich Area, Switzerland\nEmail: hello@joelsanto.ch (placeholder)\n\nDisclaimer: All content, photography, and project descriptions are provided for personal portfolio and informational purposes.',
    },
  },
  de: {
    nav: {
      home: 'Start',
      employers: 'Für Arbeitgeber',
      photography: 'Foto & Video',
      projects: 'Projekte',
      travels: 'Reisen',
      contact: 'Kontakt',
      mode3d: '3D-Park',
      mode2d: '2D-Ansicht',
      backHome: 'Start',
      returnPark: 'Zurück zum 3D-Park',
      explore3d: 'Im 3D-Park erkunden',
      sidebarNav: 'Navigation',
      sidebarInteractive: 'Interaktive Modi',
      sidebarLang: 'Sprache',
      parkToggleLabel: '3D-Park Modus',
      aiGuideLabel: 'KI-Guide öffnen',
      pinSidebar: 'Leiste anheften',
      unpinSidebar: 'Leiste lösen',
      openMenu: 'Navigationsleiste öffnen',
    },
    home: {
      cards: [
        { id: 'employers', title: 'Für Arbeitgeber' },
        { id: 'photography', title: 'Foto & Video' },
        { id: 'projects', title: 'Projekte' },
        { id: 'travels', title: 'Reisen' },
        { id: 'contact', title: 'Kontakt' },
      ],
    },
    employers: {
      badge: 'Offen für Praktika & Werkstudentenstellen',
      role: 'Informatikstudent — UZH & ETH Zürich (Gaststudent)',
      location: 'Raum Zürich, Schweiz',
      downloadCv: 'CV ansehen / drucken',
      getInTouch: 'Kontakt aufnehmen',
      eduTitle: 'Ausbildung',
      skillsTitle: 'Kernkompetenzen & Stack',
      hackathonsTitle: 'Hackathons & Initiativen',
      courseworkLabel: 'Ausgewählte Module',
      cvModalTitle: 'Lebenslauf — Joel Santo',
      printBtn: 'Drucken / Als PDF speichern',
    },
    photography: {
      heroTag: 'Fotografie & Luftaufnahmen',
      heroTitle: 'Licht, Horizont & Perspektive',
      heroSubtitle: 'Ausgewählte Fotografie und ruhige Drohnen-Videografie.',
      soundOn: 'Ambient-Audio: Ein',
      soundOff: 'Ambient-Audio: Aus',
      filterAll: 'Alle',
      filterPhoto: 'Fotografie',
      filterDrone: 'Drohnen-Video',
      ctaTitle: 'Interesse an einem Shooting oder Luftaufnahmen?',
      ctaSubtitle: 'Verfügbar für Portraits, Landschaften und ruhige Drohnen-Videos im Raum Zürich und darüber hinaus.',
      ctaButton: 'Shooting anfragen',
      videoNote: 'Atmosphärische Vorschau · Eigenes MP4 einfach im <video>-Slot einfügen',
    },
    projects: {
      title: 'Projekte & Meilensteine',
      subtitle: 'Ausgewählte Software-Projekte, App-Konzepte und kommende Hackathons.',
      filterAll: 'Alle',
      filterApps: 'Apps & Games',
      filterSystems: 'CS & Systeme',
      filterHackathons: 'Hackathons',
      detailsOpen: 'Details schliessen',
      detailsClosed: 'Details anzeigen',
      statusLabels: {
        'Live v2': 'Live v2',
        'In Concept / Prototype': 'Konzept / Prototyp',
        'In Concept': 'Konzept',
        Upcoming: 'Geplant',
      },
    },
    travels: {
      title: 'Reisen',
      subtitle: 'Drehe die Erde im Weltraum, um besuchte Länder zu entdecken, oder wähle unten ein Ziel.',
      dragHint: 'Ziehen zum Drehen · Scrollen zum Zoomen · Pin anklicken',
      closePanel: 'Schliessen',
      sampleNote: '25 besuchte Ziele + Schweiz (Zuhause) · Echte Natural-Earth-Grenzen',
      mediaLabel: 'Eindrücke',
      moonCinematic: 'Mond: Kinomatisch (10× R)',
      moonTrue: 'Mond: Echtmassstab (60.3× R)',
      autoRotateOn: 'Rotation pausieren',
      autoRotateOff: 'Rotation starten',
      searchPlaceholder: 'Reiseziele filtern...',
      allRegions: 'Alle',
    },
    contact: {
      title: 'Kontakt',
      subtitle: 'Ob Praktikum, Foto-/Drohnen-Anfrage oder Projektidee — ich freue mich über deine Nachricht.',
      categoryLabel: 'Anfrage-Kategorie',
      categories: {
        general: 'Allgemein',
        employer: 'Recruiting / Anstellung',
        photo: 'Fotografie / Videografie Buchung',
        project: 'Projekt-Zusammenarbeit',
      },
      nameLabel: 'Name',
      namePlaceholder: 'Dein Name',
      emailLabel: 'E-Mail',
      emailPlaceholder: 'du@beispiel.ch',
      messageLabel: 'Nachricht',
      messagePlaceholder: 'Erzähl mir kurz, worum es geht...',
      sendBtn: 'Nachricht senden',
      sentTitle: 'Nachricht erhalten',
      sentText: 'Vielen Dank für deine Nachricht! Ich melde mich so bald wie möglich zurück.',
      sendAnother: 'Weitere Nachricht senden',
      directTitle: 'Direkte Kanäle',
      basedIn: 'Zuhause im Raum Zürich, Schweiz',
    },
    park: {
      controlsHint: 'WASD / Pfeile · Shift Sprint · Ziehen für Kamera & Winkel · R/F Neigung · Q/E Drehen',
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
        projects: 'Innovation Tech Lab · Projekte',
        travels: 'Observatorium · Reisen',
        contact: 'Signal-Pavillon · Kontakt',
      },
      shortNames: {
        employers: 'Halle',
        photography: 'Studio',
        projects: 'Lab',
        travels: 'Observatorium',
        contact: 'Pavillon',
      },
    },
    ai: {
      button: 'KI-Guide',
      title: 'Navigations-Concierge',
      subtitle: 'Powered by Gemini',
      placeholder: 'Frag mich wohin oder über Joel...',
      welcome: 'Hi! Ich bin Joels Navigations-Guide. Sag mir kurz, was du suchst, und ich bringe dich direkt hin.',
      goThere: 'Dorthin gehen',
      starters: [
        { label: 'Ich bin Recruiter', prompt: 'Ich bin Recruiter und suche Joels CV und Informatik-Profil.' },
        { label: 'Drohne & Fotos', prompt: 'Zeig mir Drohnen-Videos und Fotografie.' },
        { label: 'Wo war Joel?', prompt: 'Wo ist Joel gereist? Zeig mir den 3D-Globus.' },
        { label: 'Zum 3D-Park', prompt: 'Bring mich in den 3D-Stadtpark Modus!' },
      ],
    },
    footer: {
      impressum: 'Impressum',
      rights: 'Joel Santo · Zürich, Schweiz',
      impressumTitle: 'Impressum & Rechtliches',
      impressumBody:
        'Verantwortlich für den Inhalt dieser persönlichen Portfolio-Website:\n\nJoel Santo\nRaum Zürich, Schweiz\nE-Mail: hello@joelsanto.ch (Platzhalter)\n\nHaftungsausschluss: Alle Inhalte, Fotografien und Projektbeschreibungen dienen rein persönlichen Portfolio- und Informationszwecken.',
    },
  },
};

const EMPLOYER_DATA = {
  education: [
    {
      institution: 'University of Zurich (UZH)',
      degree: { en: 'B.Sc. in Computer Science / Informatics', de: 'B.Sc. in Informatik' },
      period: '2024 – Present',
      coursework: [
        'Mathematics I+II (Linear Algebra, Calculus)',
        'Statistics & Probability',
        'Foundations of Computing I+II (Discrete Math, Logic, Algorithms)',
        'Informatics I (Python) & II (Algorithms & Data Structures, C++)',
        'Software Construction',
        'Computer Networks & Distributed Systems',
      ],
    },
    {
      institution: 'ETH Zurich',
      degree: { en: 'Guest Student — Neuroinformatics & Hardware', de: 'Gaststudent — Neuroinformatik & Hardware' },
      period: '2025 – Present',
      coursework: ['Neuromorphic Engineering', 'Neuroinformatics'],
    },
  ],
  skills: [
    {
      group: { en: 'Languages & Core CS', de: 'Sprachen & Kerninformatik' },
      items: ['Python', 'C++', 'JavaScript / TypeScript', 'Algorithms & Data Structures', 'Computer Networks'],
    },
    {
      group: { en: 'Systems & Math', de: 'Systeme & Mathematik' },
      items: ['Distributed Systems', 'Linear Algebra', 'Statistics & Probability', 'Neuromorphic Systems'],
    },
    {
      group: { en: 'Web, 3D & Tooling', de: 'Web, 3D & Tooling' },
      items: ['React & Tailwind CSS', 'Three.js / WebGL', 'Git & Open Source', 'Gemini AI API'],
    },
  ],
  hackathons: [
    {
      name: 'Hack Winterthur 2027',
      date: 'Feb 2027 · ZHAW Winterthur',
      desc: {
        en: '48-hour multidisciplinary student hackathon tackling real-world Swiss corporate challenges.',
        de: '48-Stunden interdisziplinärer Studenten-Hackathon zu realen Schweizer Unternehmens-Challenges.',
      },
    },
    {
      name: 'START Hack 2027',
      date: 'Mar 2027 · St. Gallen',
      desc: {
        en: 'Flagship 36-hour European student hackathon focused on rapid end-to-end prototyping.',
        de: 'Europas führender 36-Stunden Studenten-Hackathon mit Fokus auf schnelles End-to-End-Prototyping.',
      },
    },
    {
      name: 'MIT iQuHACK / Global Game Jam',
      date: 'Jan 2027 · Remote / ETH Zurich',
      desc: {
        en: 'Quantum computing simulator sprint (Python/Qiskit) & 48-hour rapid game prototyping.',
        de: 'Quantum-Computing-Simulator-Sprint (Python/Qiskit) & 48-Stunden Game-Prototyping.',
      },
    },
  ],
};

const MEDIA_ITEMS = [
  {
    id: 'm1',
    type: 'drone',
    title: { en: 'Atlantic Twilight Drift', de: 'Atlantik-Dämmerung' },
    location: 'Algarve, Portugal',
    meta: '4K 60fps · Aerial Drone',
    aspect: 'aspect-[16/10]',
    gradient: 'from-[#0f2933] via-[#1c4b57] to-[#13202a]',
  },
  {
    id: 'm2',
    type: 'photo',
    title: { en: 'Alpine Mist at Dawn', de: 'Alpennebel im Morgengrauen' },
    location: 'Engadin, Switzerland',
    meta: '35mm · f/2.8 · ISO 100',
    aspect: 'aspect-[4/5]',
    gradient: 'from-[#1a2230] via-[#2b3c4d] to-[#141a22]',
  },
  {
    id: 'm3',
    type: 'photo',
    title: { en: 'Quiet Harbor Reflections', de: 'Stille Hafenreflexionen' },
    location: 'Lake Zurich, Switzerland',
    meta: '50mm · f/2.0 · Golden Hour',
    aspect: 'aspect-[4/3]',
    gradient: 'from-[#1b2832] via-[#264653] to-[#16191e]',
  },
  {
    id: 'm4',
    type: 'drone',
    title: { en: 'Lagoon Top-Down', de: 'Lagune von oben' },
    location: 'Palawan, Philippines',
    meta: '4K 30fps · Top-Down Aerial',
    aspect: 'aspect-[16/10]',
    gradient: 'from-[#12262e] via-[#1e3d48] to-[#16191e]',
  },
  {
    id: 'm5',
    type: 'photo',
    title: { en: 'Volcanic Basalt & Mist', de: 'Basaltküste & Nebel' },
    location: 'Azores, Portugal',
    meta: '28mm · f/4.0 · Overcast',
    aspect: 'aspect-[4/5]',
    gradient: 'from-[#1d232b] via-[#2d3845] to-[#16191e]',
  },
  {
    id: 'm6',
    type: 'drone',
    title: { en: 'Dunes at Last Light', de: 'Dünen im letzten Licht' },
    location: 'Merzouga, Morocco',
    meta: '4K 60fps · Slow Motion',
    aspect: 'aspect-[4/3]',
    gradient: 'from-[#28211b] via-[#3d3126] to-[#16191e]',
  },
];

const PROJECTS_DATA = [
  {
    id: 'p1',
    category: 'systems',
    status: 'Live v2',
    title: { en: 'Personal 3D Portfolio', de: 'Persönliches 3D-Portfolio' },
    short: {
      en: 'Dual 2D/3D personal storefront with a 110×110 Three.js twilight park, realistic 3D Earth in space, EN/DE i18n, and Gemini AI concierge.',
      de: 'Duales 2D/3D-Portfolio mit 110×110 Three.js-Abendpark, realistischer 3D-Erde im Weltraum, EN/DE-Sprachwechsel und Gemini KI-Concierge.',
    },
    details: {
      en: 'Built with React, Tailwind CSS, and Three.js featuring Natural Earth world border rendering, multi-part 3D architecture with connected stone avenues and camera-angle controls, synthesized Web Audio soundscapes, and clean WebGL disposal.',
      de: 'Entwickelt mit React, Tailwind CSS und Three.js inklusive Natural-Earth-Weltkarte, mehrteiliger 3D-Architektur mit verbundenen Steinwegen und Kamera-Winkel-Steuerung, Web-Audio-Soundscape und sauberem WebGL-Cleanup.',
    },
    tags: ['React', 'Three.js', 'WebGL', 'Tailwind CSS', 'Gemini API'],
  },
  {
    id: 'p2',
    category: 'apps',
    status: 'In Concept / Prototype',
    title: { en: 'Braingain', de: 'Braingain' },
    short: {
      en: 'Healthy daily brain-training app combining Wordle-style puzzles, Sudoku, chess riddles, reflex bursts, and virtual escape rooms.',
      de: 'Gesunde tägliche Brain-Training-App mit Wort-Rätseln, Sudoku, Schach-Puzzles, Reaktions-Spielen und virtuellen Escape Rooms.',
    },
    details: {
      en: 'Designed around a guilt-free daily habit loop with unified XP progression across fast reflex games and deep logic puzzles, culminating in chained multi-stage virtual escape rooms.',
      de: 'Aufgebaut rund um eine positive tägliche Routine mit vereintem XP-System über schnelle Reaktions- und Logikspiele hinweg bis hin zu mehrstufigen virtuellen Escape Rooms.',
    },
    tags: ['Mobile App', 'Game Design', 'Algorithms', 'UX'],
  },
  {
    id: 'p3',
    category: 'apps',
    status: 'In Concept',
    title: { en: 'Friends with Challenges', de: 'Friends with Challenges' },
    short: {
      en: 'Casual friend-group accountability leagues, honor-system bets, shared leaderboards, and year-end wrapped recaps.',
      de: 'Lockere Freundesgruppen-Challenges, gemeinsame Ranglisten, Ehren-Wetten und ein witziger Jahresrückblick.',
    },
    details: {
      en: 'Bridges the gap between strict fitness trackers and messy WhatsApp groups. Built for organic network effects with zero-friction invites and optional ADHD-friendly body-doubling sprints.',
      de: 'Schliesst die Lücke zwischen strikten Fitness-Trackern und chaotischen WhatsApp-Gruppen. Konzipiert für einfache Einladungen und optionale Fokus-Sprints.',
    },
    tags: ['Social Product', 'Accountability', 'Product Strategy'],
  },
  {
    id: 'p4',
    category: 'hackathons',
    status: 'Upcoming',
    title: { en: '2027 Swiss Hackathon Roadmap', de: '2027 Schweizer Hackathon-Roadmap' },
    short: {
      en: 'Scheduled engineering sprints: MIT iQuHACK / Global Game Jam (Jan), Hack Winterthur (Feb), and START Hack St. Gallen (Mar).',
      de: 'Geplante Engineering-Sprints: MIT iQuHACK / Global Game Jam (Jan), Hack Winterthur (Feb) und START Hack St. Gallen (Mär).',
    },
    details: {
      en: 'Focusing on end-to-end prototyping, rapid team execution, and shipping tangible technical demos across AI, game dev, and quantum computing.',
      de: 'Fokus auf End-to-End-Prototyping, schnelle Teamarbeit und greifbare technische Demos in den Bereichen AI, Game Dev und Quantum Computing.',
    },
    tags: ['Python', 'Prototyping', 'Team Sprints', 'Switzerland'],
  },
];

/* Joel's 25 visited countries/regions + Switzerland (Home Base) */
const TRAVEL_DESTINATIONS = [
  { id: 'ch', iso: '756', isHome: true, continent: 'Europe', name: { en: 'Switzerland', de: 'Schweiz' }, region: { en: 'Zurich & Alps · Home Base', de: 'Zürich & Alpen · Zuhause' }, lat: 46.82, lng: 8.23, date: 'Home Base', note: { en: 'Crisp alpine mornings, Lake Zurich reflections, and the starting point for every journey.', de: 'Klare Alpenmorgen, Reflexionen am Zürichsee und der Ausgangspunkt jeder Reise.' }, photos: ['Engadin Dawn', 'Lake Zurich Mist', 'Alpine Pass Aerial'] },
  { id: 'us', iso: '840', continent: 'Americas', name: { en: 'United States', de: 'USA' }, region: { en: 'North America', de: 'Nordamerika' }, lat: 39.8, lng: -98.6, date: 'Visited', note: { en: 'Vast highways, dramatic national parks, and vibrant coastal skylines.', de: 'Weite Highways, eindrückliche Nationalparks und lebendige Küstenstädte.' }, photos: ['Canyon Light', 'Pacific Horizon', 'City Dusk'] },
  { id: 'ca', iso: '124', continent: 'Americas', name: { en: 'Canada', de: 'Kanada' }, region: { en: 'North America', de: 'Nordamerika' }, lat: 56.1, lng: -106.3, date: 'Visited', note: { en: 'Endless pine forests, glacial lakes, and crisp northern air.', de: 'Endlose Kiefernwälder, Gletscherseen und klare nordische Luft.' }, photos: ['Mountain Lake', 'Northern Pines', 'Autumn Trail'] },
  { id: 'pe', iso: '604', continent: 'Americas', name: { en: 'Peru', de: 'Peru' }, region: { en: 'Andes & Coast', de: 'Anden & Küste' }, lat: -9.19, lng: -75.01, date: 'Visited', note: { en: 'High-altitude Andean passes, ancient stonework, and sweeping cloud forests.', de: 'Hochalpine Andenpässe, alte Inka-Baukunst und weite Nebelwälder.' }, photos: ['Andean Ridge', 'Sacred Valley', 'Highland Clouds'] },
  { id: 'bo', iso: '068', continent: 'Americas', name: { en: 'Bolivia', de: 'Bolivien' }, region: { en: 'Altiplano & Salt Flats', de: 'Altiplano & Salzsee' }, lat: -16.29, lng: -63.59, date: 'Visited', note: { en: 'Surreal mirror horizons across the Altiplano and thin, crystal-clear mountain skies.', de: 'Surreale Spiegelhorizonte im Altiplano und glasklarer Gebirgshimmel.' }, photos: ['Salt Flat Mirror', 'Altiplano Dusk', 'Volcano Horizon'] },
  { id: 'az', iso: '620', isRegion: true, continent: 'Europe', name: { en: 'Azores', de: 'Azoren' }, region: { en: 'Portugal · Mid-Atlantic', de: 'Portugal · Mittelatlantik' }, lat: 37.74, lng: -25.67, date: 'Visited', note: { en: 'Emerald volcanic crater lakes, dramatic basalt cliffs, and shifting Atlantic mist.', de: 'Smaragdgrüne Kraterseen, dramatische Basaltklippen und Atlantiknebel.' }, photos: ['Crater Lake', 'Basalt Coast', 'Green Caldera'] },
  { id: 'md', iso: '620', isRegion: true, continent: 'Europe', name: { en: 'Madeira', de: 'Madeira' }, region: { en: 'Portugal · Atlantic', de: 'Portugal · Atlantik' }, lat: 32.76, lng: -16.96, date: 'Visited', note: { en: 'Above-the-clouds mountain ridges, levada trails, and steep ocean cliffs.', de: 'Berggrate über den Wolken, Levada-Pfade und steile Meeresklippen.' }, photos: ['Pico Ridge', 'Cloud Inversion', 'Ocean Cliff'] },
  { id: 'pt', iso: '620', continent: 'Europe', name: { en: 'Portugal', de: 'Portugal' }, region: { en: 'Iberian Peninsula', de: 'Iberische Halbinsel' }, lat: 39.4, lng: -8.22, date: 'Visited', note: { en: 'Golden coastal cliffs, slow Atlantic swells, and warm evening light.', de: 'Goldene Küstenklippen, ruhige Atlantikwellen und warmes Abendlicht.' }, photos: ['Algarve Drift', 'Atlantic Swell', 'Lisbon Tram'] },
  { id: 'es', iso: '724', continent: 'Europe', name: { en: 'Spain', de: 'Spanien' }, region: { en: 'Iberian Peninsula', de: 'Iberische Halbinsel' }, lat: 40.46, lng: -3.75, date: 'Visited', note: { en: 'Sun-drenched plazas, rugged coastlines, and rich architectural contrasts.', de: 'Sonnige Plätze, raue Küsten und architektonische Kontraste.' }, photos: ['Coastal Sunset', 'Warm Stone', 'Evening Promenade'] },
  { id: 'mc', iso: '492', isMicro: true, continent: 'Europe', name: { en: 'Monaco', de: 'Monaco' }, region: { en: 'French Riviera', de: 'Côte d’Azur' }, lat: 43.738, lng: 7.424, date: 'Visited', note: { en: 'Steep Mediterranean cliffs overlooking turquoise harbor waters.', de: 'Steile Mittelmeerklippen über türkisfarbenem Hafenwasser.' }, photos: ['Harbor Dusk', 'Riviera View', 'Cliffside'] },
  { id: 'fr', iso: '250', continent: 'Europe', name: { en: 'France', de: 'Frankreich' }, region: { en: 'Western Europe', de: 'Westeuropa' }, lat: 46.23, lng: 2.21, date: 'Visited', note: { en: 'From alpine borders to Mediterranean coasts and timeless boulevards.', de: 'Von den Alpen über weite Landschaften bis an die Mittelmeerküste.' }, photos: ['Riviera Light', 'Alpine Border', 'Evening Bridge'] },
  { id: 'gb-eng', iso: '826', isRegion: true, continent: 'Europe', name: { en: 'England', de: 'England' }, region: { en: 'United Kingdom (England only)', de: 'Vereinigtes Königreich (nur England)' }, lat: 52.35, lng: -1.17, date: 'Visited', note: { en: 'Historic brick skylines, moody coastal light, and vibrant city streets.', de: 'Historische Skylines, stimmungsvolles Küstenlicht und lebendige Strassen.' }, photos: ['Thames Dusk', 'Chalk Cliffs', 'Rain Reflections'] },
  { id: 'de', iso: '276', continent: 'Europe', name: { en: 'Germany', de: 'Deutschland' }, region: { en: 'Central Europe', de: 'Mitteleuropa' }, lat: 51.17, lng: 10.45, date: 'Visited', note: { en: 'Neighbouring cities, deep forests, and clean modern architecture.', de: 'Nachbarstädte, tiefe Wälder und klare moderne Architektur.' }, photos: ['Urban Geometry', 'Forest Mist', 'Lake Horizon'] },
  { id: 'li', iso: '438', isMicro: true, continent: 'Europe', name: { en: 'Liechtenstein', de: 'Liechtenstein' }, region: { en: 'Alpine Rhine Valley', de: 'Alpenrheintal' }, lat: 47.166, lng: 9.555, date: 'Visited', note: { en: 'Quiet alpine ridges and castle views right across the Rhine.', de: 'Ruhige Alpengrate und Schlossblick direkt über den Rhein.' }, photos: ['Rhine Valley', 'Alpine Castle', 'Mountain Pass'] },
  { id: 'it', iso: '380', continent: 'Europe', name: { en: 'Italy', de: 'Italien' }, region: { en: 'Southern Europe', de: 'Südeuropa' }, lat: 41.87, lng: 12.57, date: 'Visited', note: { en: 'Dolomite peaks, terracotta coastlines, and golden Mediterranean evenings.', de: 'Dolomiten-Gipfel, Terrakotta-Küsten und goldene Mittelmeerabende.' }, photos: ['Dolomite Dawn', 'Coastal Cove', 'Warm Archways'] },
  { id: 'va', iso: '336', isMicro: true, continent: 'Europe', name: { en: 'Vatican City', de: 'Vatikanstadt' }, region: { en: 'Rome, Italy', de: 'Rom, Italien' }, lat: 41.9029, lng: 12.4534, date: 'Visited', note: { en: 'Monumental Renaissance symmetry, travertine colonnades, and quiet courtyards.', de: 'Monumentale Renaissance-Symmetrie, Kolonnaden und stille Innenhöfe.' }, photos: ['St. Peter Dome', 'Colonnade Light', 'Spiral Stair'] },
  { id: 'at', iso: '040', continent: 'Europe', name: { en: 'Austria', de: 'Österreich' }, region: { en: 'Central Europe', de: 'Mitteleuropa' }, lat: 47.52, lng: 14.55, date: 'Visited', note: { en: 'Crisp Tyrolean valleys, mountain lakes, and classic imperial architecture.', de: 'Klare Tiroler Täler, Bergseen und klassische Architektur.' }, photos: ['Alpine Mirror', 'Tyrol Ridge', 'Winter Dusk'] },
  { id: 'pl', iso: '616', continent: 'Europe', name: { en: 'Poland', de: 'Polen' }, region: { en: 'Central Europe', de: 'Mitteleuropa' }, lat: 51.92, lng: 19.15, date: 'Visited', note: { en: 'Colorful historic old towns, Baltic horizons, and rich cultural heritage.', de: 'Farbenfrohe Altstädte, Ostseehorizonte und reiche Geschichte.' }, photos: ['Old Town Dusk', 'Baltic Shore', 'Courtyard Light'] },
  { id: 'ro', iso: '642', continent: 'Europe', name: { en: 'Romania', de: 'Rumänien' }, region: { en: 'Carpathians & Eastern Europe', de: 'Karpaten & Osteuropa' }, lat: 45.94, lng: 24.97, date: 'Visited', note: { en: 'Winding Carpathian mountain roads, misty forests, and timeless villages.', de: 'Kurvige Karpatenpässe, neblige Wälder und zeitlose Dörfer.' }, photos: ['Carpathian Pass', 'Misty Pines', 'Citadel View'] },
  { id: 'ma', iso: '504', continent: 'Africa', name: { en: 'Morocco', de: 'Marokko' }, region: { en: 'North Africa · Atlas & Sahara', de: 'Nordafrika · Atlas & Sahara' }, lat: 31.79, lng: -7.09, date: 'Visited', note: { en: 'Warm terracotta geometry, sweeping desert ridgelines, and star-filled nights.', de: 'Warme Terrakotta-Geometrie, weite Dünenkämme und sternenklare Nächte.' }, photos: ['Dune Shadows', 'Atlas Pass', 'Desert Twilight'] },
  { id: 'eg', iso: '818', continent: 'Africa', name: { en: 'Egypt', de: 'Ägypten' }, region: { en: 'North Africa · Nile & Red Sea', de: 'Nordafrika · Nil & Rotes Meer' }, lat: 26.82, lng: 30.8, date: 'Visited', note: { en: 'Ancient sandstone monuments, desert light, and deep turquoise Red Sea reefs.', de: 'Antike Sandsteinmonumente, Wüstenlicht und türkisfarbenes Rotes Meer.' }, photos: ['Desert Gold', 'Red Sea Reef', 'Nile Dusk'] },
  { id: 'ae', iso: '784', continent: 'Asia', name: { en: 'United Arab Emirates', de: 'Vereinigte Arabische Emirate' }, region: { en: 'Middle East', de: 'Naher Osten' }, lat: 23.42, lng: 53.85, date: 'Visited', note: { en: 'Futuristic glass skylines rising straight out of golden desert dunes.', de: 'Futuristische Glasskylines direkt aus goldenen Wüstendünen.' }, photos: ['Skyline Haze', 'Desert Curve', 'Night Reflections'] },
  { id: 'th', iso: '764', continent: 'Asia', name: { en: 'Thailand', de: 'Thailand' }, region: { en: 'Southeast Asia', de: 'Südostasien' }, lat: 15.87, lng: 100.99, date: 'Visited', note: { en: 'Limestone karsts, calm emerald bays, and vibrant tropical night markets.', de: 'Kalksteinfelsen, ruhige smaragdgrüne Buchten und tropische Nachtmärkte.' }, photos: ['Limestone Bay', 'Longtail Drift', 'Tropical Dusk'] },
  { id: 'sg', iso: '702', isMicro: true, continent: 'Asia', name: { en: 'Singapore', de: 'Singapur' }, region: { en: 'Southeast Asia', de: 'Südostasien' }, lat: 1.352, lng: 103.82, date: 'Visited', note: { en: 'Lush biophilic skyscrapers, futuristic gardens, and warm equatorial rain.', de: 'Grüne Wolkenkratzer, futuristische Gärten und warmer Tropenregen.' }, photos: ['Supertree Glow', 'Marina Dusk', 'Rainforest Canopy'] },
  { id: 'ph', iso: '608', continent: 'Asia', name: { en: 'Philippines', de: 'Philippinen' }, region: { en: 'Southeast Asia', de: 'Südostasien' }, lat: 12.88, lng: 121.77, date: 'Visited', note: { en: 'Crystal-clear lagoons, island-hopping horizons, and effortless drone top-downs.', de: 'Kristallklare Lagunen, Inselhorizonte und ruhige Drohnen-Top-Downs.' }, photos: ['Lagoon Top-Down', 'Coral Shallows', 'Island Sunset'] },
  { id: 'id-nb', iso: '360', isRegion: true, continent: 'Asia', name: { en: 'Lombok, Indonesia', de: 'Lombok, Indonesien' }, region: { en: 'Indonesia (Lombok only)', de: 'Indonesien (nur Lombok)' }, lat: -8.65, lng: 116.32, date: 'Visited', note: { en: 'Quiet volcanic peaks, untouched southern coves, and calm Indian Ocean swells.', de: 'Ruhige Vulkangipfel, unberührte Südbuchten und Wellen des Indischen Ozeans.' }, photos: ['Rinjani Mist', 'South Cove Aerial', 'Palm Horizon'] },
];

const VISITED_FULL_ISOS = new Set([
  '840', '124', '604', '068', '620', '724', '250', '276', '380',
  '504', '818', '616', '040', '642', '608', '764', '784',
  '492', '438', '336', '702',
]);

/* ============================================================================
   2. DYNAMIC THREE.JS LOADER HOOK
   ============================================================================ */

function useThreeJS() {
  const [ready, setReady] = useState(Boolean(typeof window !== 'undefined' && window.THREE));

  useEffect(() => {
    if (window.THREE) {
      setReady(true);
      return;
    }
    const existing = document.querySelector('script[data-threejs="r128"]');
    if (existing) {
      const onLoad = () => setReady(true);
      existing.addEventListener('load', onLoad);
      return () => existing.removeEventListener('load', onLoad);
    }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    script.async = true;
    script.dataset.threejs = 'r128';
    script.onload = () => setReady(true);
    document.head.appendChild(script);
  }, []);

  return ready;
}

/* ============================================================================
   3. CUSTOM MODERN "JS" MONOGRAM SVG LOGO
   - Smooth modern sans-serif curves with crisp flat-cut tips (strokeLinecap="butt")
   - Simple 'J' with NO top bar
   - ~50% overlap: the vertical stem of 'J' breaks through the center of 'S'
   - Semi-transparent dual-tone aquamarine with subtle screen blending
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
        <linearGradient id={`${uid}_s`} x1="24" y1="12" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#32C9B7" />
          <stop offset="100%" stopColor="#1FA394" />
        </linearGradient>
        <linearGradient id={`${uid}_j`} x1="36" y1="11" x2="16" y2="52" gradientUnits="userSpaceOnUse">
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

      <path
        d="M46.5 20 C45.2 14.8, 40.8 12.5, 35.5 12.5 C29.2 12.5, 25 15.8, 25 20.8 C25 26.2, 29.5 28.8, 36.5 31.2 C43.5 33.6, 47.8 36.2, 47.8 42.2 C47.8 48.2, 42.8 51.5, 36 51.5 C30.2 51.5, 25.8 49.2, 24.2 44.5"
        stroke={`url(#${uid}_s)`}
        strokeWidth="5.4"
        strokeOpacity="0.82"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />

      <path
        d="M35.5 11.5 L35.5 39.5 C35.5 47.2, 31.2 51.5, 25.2 51.5 C20.6 51.5, 17.4 49.2, 16.2 45"
        stroke={`url(#${uid}_j)`}
        strokeWidth="5.4"
        strokeOpacity="0.8"
        strokeLinecap="butt"
        strokeLinejoin="round"
        style={{ mixBlendMode: 'screen' }}
      />
    </svg>
  );
}

/* ============================================================================
   4. CALM FULL-BLEED AMBIENT BACKDROP (HOME PAGE)
   ============================================================================ */

function AmbientBackdrop() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let time = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      time += 0.0035;
      const w = canvas.width;
      const h = canvas.height;

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#12151A');
      bg.addColorStop(0.55, '#16191E');
      bg.addColorStop(1, '#10181C');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const glowX = w * (0.5 + Math.sin(time * 0.45) * 0.09);
      const glowY = h * 0.35;
      const rad = ctx.createRadialGradient(glowX, glowY, 10, glowX, glowY, Math.max(w, h) * 0.55);
      rad.addColorStop(0, 'rgba(94, 234, 212, 0.085)');
      rad.addColorStop(0.45, 'rgba(45, 212, 191, 0.032)');
      rad.addColorStop(1, 'rgba(22, 25, 30, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);

      for (let layer = 0; layer < 3; layer++) {
        ctx.beginPath();
        const baseY = h * (0.65 + layer * 0.09);
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 24) {
          const wave =
            Math.sin(x * 0.0024 + time * (0.75 + layer * 0.25) + layer * 1.7) * (20 - layer * 4) +
            Math.cos(x * 0.0048 - time * 0.45 + layer) * 9;
          ctx.lineTo(x, baseY + wave);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle =
          layer === 0
            ? 'rgba(94, 234, 212, 0.026)'
            : layer === 1
            ? 'rgba(30, 34, 41, 0.58)'
            : 'rgba(22, 25, 30, 0.88)';
        ctx.fill();
      }

      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      {/*
        CUSTOM MEDIA DROP-IN SLOT FOR HOME:
        Replace <canvas> with your own full-bleed drone reel or photo when ready:
        <video autoPlay loop muted playsInline className="w-full h-full object-cover opacity-40">
          <source src="/media/home-drone-loop.mp4" type="video/mp4" />
        </video>
      */}
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}

/* ============================================================================
   5. SYNTHESIZED AMBIENT SOUNDSCAPE HOOK (PHOTOGRAPHY / DRONE HERO)
   ============================================================================ */

function useAmbientAudio() {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);

  const stopAudio = useCallback(() => {
    if (!audioRef.current) return;
    const { ctx, masterGain } = audioRef.current;
    try {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
      setTimeout(() => {
        try {
          ctx.close();
        } catch (_) {}
      }, 500);
    } catch (_) {}
    audioRef.current = null;
    setIsPlaying(false);
  }, []);

  const toggleAudio = useCallback(() => {
    if (isPlaying) {
      stopAudio();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 1.2);
      masterGain.connect(ctx.destination);

      const bufferSize = ctx.sampleRate * 4;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 2.4;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, ctx.currentTime);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(0.11, ctx.currentTime);
      lfoGain.gain.setValueAtTime(160, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      const surfGain = ctx.createGain();
      surfGain.gain.setValueAtTime(0.45, ctx.currentTime);
      noise.connect(filter);
      filter.connect(surfGain);
      surfGain.connect(masterGain);
      noise.start();

      [130.81, 196.0, 246.94, 293.66].forEach((freq) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        g.gain.setValueAtTime(0.035, ctx.currentTime);
        osc.connect(g);
        g.connect(masterGain);
        osc.start();
      });

      audioRef.current = { ctx, masterGain };
      setIsPlaying(true);
    } catch (_) {
      setIsPlaying(false);
    }
  }, [isPlaying, stopAudio]);

  useEffect(() => () => stopAudio(), [stopAudio]);

  return { isPlaying, toggleAudio };
}

/* ============================================================================
   6. PURE-JS TOPOJSON DECODER + FAST 2048x1024 NATURAL EARTH RENDERER
   ============================================================================ */

function decodeTopoJSONCountries(topology) {
  const { scale = [1, 1], translate = [0, 0] } = topology.transform || {};
  const arcs = topology.arcs.map((arc) => {
    let x = 0;
    let y = 0;
    return arc.map(([dx, dy]) => {
      x += dx;
      y += dy;
      return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
    });
  });

  const decodeRing = (arcIndices) => {
    const pts = [];
    for (const idx of arcIndices) {
      const arc = idx >= 0 ? arcs[idx] : arcs[~idx].slice().reverse();
      for (let i = 0; i < arc.length; i++) {
        if (i === 0 && pts.length > 0) continue;
        pts.push(arc[i]);
      }
    }
    return pts;
  };

  const geometries = topology.objects?.countries?.geometries || [];
  return geometries.map((g) => {
    const id = String(g.id ?? '').padStart(3, '0');
    const polygons = [];
    if (g.type === 'Polygon') {
      polygons.push(g.arcs.map(decodeRing));
    } else if (g.type === 'MultiPolygon') {
      for (const poly of g.arcs) polygons.push(poly.map(decodeRing));
    }
    return { id, polygons };
  });
}

function createProceduralMoonTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9ea6b2';
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 18; i++) {
    const x = Math.random() * 512;
    const y = 30 + Math.random() * 196;
    const r = 16 + Math.random() * 44;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(71, 80, 92, 0.45)');
    g.addColorStop(1, 'rgba(71, 80, 92, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 85; i++) {
    const x = Math.random() * 512;
    const y = 12 + Math.random() * 232;
    const r = 1.5 + Math.random() * 7;
    ctx.fillStyle = 'rgba(65, 73, 84, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  return new THREE.CanvasTexture(c);
}

let cachedEarthCanvas = null;

function createBaseOceanTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const ocean = ctx.createLinearGradient(0, 0, 0, 256);
  ocean.addColorStop(0, '#0A131D');
  ocean.addColorStop(0.5, '#101E2B');
  ocean.addColorStop(1, '#0A131D');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = 'rgba(94, 234, 212, 0.08)';
  ctx.lineWidth = 0.8;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, (i / 6) * 256);
    ctx.lineTo(512, (i / 6) * 256);
    ctx.stroke();
  }
  for (let i = 1; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo((i / 12) * 512, 0);
    ctx.lineTo((i / 12) * 512, 256);
    ctx.stroke();
  }
  return new THREE.CanvasTexture(c);
}

async function fetchWithTimeout(url, timeoutMs = 3500) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  } finally {
    clearTimeout(id);
  }
}

async function buildRealEarthTexture(THREE) {
  if (cachedEarthCanvas) {
    const cachedTex = new THREE.CanvasTexture(cachedEarthCanvas);
    cachedTex.anisotropy = 4;
    return { tex: cachedTex, isFallback: false };
  }

  const W = 2048;
  const H = 1024;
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

  ctx.strokeStyle = 'rgba(94, 234, 212, 0.05)';
  ctx.lineWidth = 0.8;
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

  let topology = null;
  const urls = [
    'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json',
    'https://unpkg.com/world-atlas@2/countries-110m.json',
  ];
  for (const url of urls) {
    topology = await fetchWithTimeout(url, 3500);
    if (topology) break;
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

  if (topology) {
    const countries = decodeTopoJSONCountries(topology);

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
        const engClip = [
          [-6.4, 49.8], [2.1, 49.8], [2.1, 55.85], [-2.05, 55.82],
          [-3.1, 55.02], [-3.2, 53.35], [-2.75, 52.85], [-3.05, 52.0],
          [-2.68, 51.6], [-4.8, 51.1], [-6.4, 50.1],
        ];
        ctx.beginPath();
        engClip.forEach(([lng, lat], idx) => {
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

      // Regional clipping: Lombok only inside Indonesia (360)
      if (country.id === '360') {
        ctx.save();
        const [x1, y1] = toXY(115.75, -8.15);
        const [x2, y2] = toXY(116.85, -9.05);
        ctx.beginPath();
        ctx.rect(x1, y1, x2 - x1, y2 - y1);
        ctx.clip();
        ctx.beginPath();
        for (const poly of country.polygons) {
          for (const ring of poly) traceRingClean(ring);
        }
        ctx.fillStyle = '#38DEC8';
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
      ctx.strokeStyle = '#1A1F26';
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }

    cachedEarthCanvas = canvas;
  }

  const microHighlights = [
    [-25.67, 37.74],
    [-16.96, 32.76],
    [7.424, 43.738],
    [9.555, 47.166],
    [12.453, 41.903],
    [103.82, 1.352],
    [116.32, -8.65],
  ];
  microHighlights.forEach(([lng, lat]) => {
    const [x, y] = toXY(lng, lat);
    const g = ctx.createRadialGradient(x, y, 0.8, x, y, 6.5);
    g.addColorStop(0, 'rgba(126, 245, 227, 0.95)');
    g.addColorStop(0.5, 'rgba(94, 234, 212, 0.45)');
    g.addColorStop(1, 'rgba(94, 234, 212, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 6.5, 0, Math.PI * 2);
    ctx.fill();
  });

  const earthTex = new THREE.CanvasTexture(canvas);
  earthTex.anisotropy = 4;
  return { tex: earthTex, isFallback: !topology };
}

/* ============================================================================
   7. REALISTIC 3D EARTH GLOBE IN SPACE SIMULATION (THREE.JS)
   ============================================================================ */

function ThreeSpaceGlobe({ destinations, selectedDest, onSelectDest, moonTrueScale, autoRotate }) {
  const containerRef = useRef(null);
  const threeReady = useThreeJS();
  const [mapLoading, setMapLoading] = useState(!cachedEarthCanvas);
  const targetRotRef = useRef({ x: 0.42, y: -1.72 });
  const moonTrueRef = useRef(moonTrueScale);
  const autoRotRef = useRef(autoRotate);
  const selectedRef = useRef(selectedDest);

  useEffect(() => {
    moonTrueRef.current = moonTrueScale;
  }, [moonTrueScale]);

  useEffect(() => {
    autoRotRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    selectedRef.current = selectedDest;
    if (selectedDest) {
      const targetY = -((selectedDest.lng + 90) * (Math.PI / 180));
      const targetX = Math.max(-1.1, Math.min(1.1, selectedDest.lat * (Math.PI / 180) * 0.78));
      targetRotRef.current = { x: targetX, y: targetY };
    }
  }, [selectedDest]);

  const latLngToVec3 = (lat, lng, radius, THREE) => {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lng + 180) * (Math.PI / 180);
    return new THREE.Vector3(
      -radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );
  };

  useEffect(() => {
    if (!threeReady || !containerRef.current) return;
    const THREE = window.THREE;
    const container = containerRef.current;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05070b);

    const camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.1, 600);
    camera.position.z = 6.2;
    let targetCamZ = 6.2;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0x64748b, 0.78));
    const sunLight = new THREE.DirectionalLight(0xfff6e5, 1.35);
    sunLight.position.set(22, 8, 18);
    scene.add(sunLight);
    const rimLight = new THREE.DirectionalLight(0x5eead4, 0.45);
    rimLight.position.set(-14, -5, -10);
    scene.add(rimLight);

    const starCount = 1500;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    const palette = [
      new THREE.Color(0xe2e8f0),
      new THREE.Color(0x93c5fd),
      new THREE.Color(0xfef3c7),
      new THREE.Color(0x99f6e4),
    ];
    for (let i = 0; i < starCount; i++) {
      const r = 160 + Math.random() * 220;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPos[i * 3 + 2] = r * Math.cos(phi);
      const c = palette[Math.floor(Math.random() * palette.length)];
      starCol[i * 3] = c.r;
      starCol[i * 3 + 1] = c.g;
      starCol[i * 3 + 2] = c.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ size: 0.75, vertexColors: true, transparent: true, opacity: 0.9 })
    );
    scene.add(stars);

    const mwCount = 600;
    const mwPos = new Float32Array(mwCount * 3);
    for (let i = 0; i < mwCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 190 + (Math.random() - 0.5) * 35;
      mwPos[i * 3] = Math.cos(angle) * dist;
      mwPos[i * 3 + 1] = (Math.random() - 0.5) * 26;
      mwPos[i * 3 + 2] = Math.sin(angle) * dist;
    }
    const mwGeo = new THREE.BufferGeometry();
    mwGeo.setAttribute('position', new THREE.BufferAttribute(mwPos, 3));
    const milkyWay = new THREE.Points(
      mwGeo,
      new THREE.PointsMaterial({ color: 0x5eead4, size: 1.1, transparent: true, opacity: 0.14 })
    );
    milkyWay.rotation.z = 0.46;
    milkyWay.rotation.x = 0.22;
    scene.add(milkyWay);

    const EARTH_R = 2.0;
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const baseOceanTex = createBaseOceanTexture(THREE);
    const earthMat = new THREE.MeshPhongMaterial({
      map: baseOceanTex,
      specular: new THREE.Color(0x1f3a47),
      shininess: 12,
    });
    const earth = new THREE.Mesh(new THREE.SphereGeometry(EARTH_R, 56, 56), earthMat);
    globeGroup.add(earth);

    let disposed = false;
    let loadedEarthTex = null;
    setMapLoading(!cachedEarthCanvas);
    buildRealEarthTexture(THREE).then(({ tex }) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      loadedEarthTex = tex;
      earthMat.map = tex;
      earthMat.needsUpdate = true;
      setMapLoading(false);
    });

    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(EARTH_R * 1.075, 48, 48),
      new THREE.MeshBasicMaterial({
        color: 0x5eead4,
        transparent: true,
        opacity: 0.09,
        side: THREE.BackSide,
      })
    );
    scene.add(atmo);

    const moonPivot = new THREE.Group();
    moonPivot.rotation.z = 5.1 * (Math.PI / 180);
    scene.add(moonPivot);
    const moonTex = createProceduralMoonTexture(THREE);
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(EARTH_R * 0.273, 32, 32),
      new THREE.MeshStandardMaterial({ map: moonTex, roughness: 0.92 })
    );
    let currentMoonDist = moonTrueRef.current ? EARTH_R * 60.3 : EARTH_R * 10;
    moon.position.set(currentMoonDist, 0, 0);
    moonPivot.add(moon);

    const orbitRing = new THREE.Mesh(
      new THREE.RingGeometry(0.996, 1.004, 96),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8, side: THREE.DoubleSide, transparent: true, opacity: 0.16 })
    );
    orbitRing.rotation.x = Math.PI / 2;
    orbitRing.scale.setScalar(currentMoonDist);
    moonPivot.add(orbitRing);

    const pinMeshes = [];
    const pinGeo = new THREE.SphereGeometry(0.036, 12, 12);
    const homePinGeo = new THREE.SphereGeometry(0.048, 14, 14);
    destinations.forEach((dest) => {
      const pos = latLngToVec3(dest.lat, dest.lng, EARTH_R + 0.032, THREE);
      const pin = new THREE.Mesh(
        dest.isHome ? homePinGeo : pinGeo,
        new THREE.MeshBasicMaterial({ color: dest.isHome ? 0xffffff : 0x7ef5e3 })
      );
      pin.position.copy(pos);
      pin.userData = { dest };
      globeGroup.add(pin);
      pinMeshes.push(pin);
    });

    let isDragging = false;
    let moved = false;
    let prevX = 0;
    let prevY = 0;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onPointerDown = (e) => {
      isDragging = true;
      moved = false;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
      targetRotRef.current.y += dx * 0.0055;
      targetRotRef.current.x = Math.max(-1.15, Math.min(1.15, targetRotRef.current.x + dy * 0.0055));
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerUp = (e) => {
      if (!moved) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(pinMeshes);
        if (hits.length > 0 && hits[0].object.userData.dest) {
          onSelectDest(hits[0].object.userData.dest);
        }
      }
      isDragging = false;
    };
    const onWheel = (e) => {
      e.preventDefault();
      const maxZ = moonTrueRef.current ? 190 : 32;
      targetCamZ = Math.max(3.4, Math.min(maxZ, targetCamZ + e.deltaY * (moonTrueRef.current ? 0.04 : 0.005)));
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let lastScaleMode = moonTrueRef.current;
    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (moonTrueRef.current !== lastScaleMode) {
        lastScaleMode = moonTrueRef.current;
        targetCamZ = moonTrueRef.current ? 145 : 6.2;
      }
      const desiredMoonDist = moonTrueRef.current ? EARTH_R * 60.3 : EARTH_R * 10;
      currentMoonDist += (desiredMoonDist - currentMoonDist) * 0.06;
      moon.position.x = currentMoonDist;
      orbitRing.scale.setScalar(currentMoonDist);
      camera.position.z += (targetCamZ - camera.position.z) * 0.06;

      if (!isDragging && autoRotRef.current && !selectedRef.current) {
        targetRotRef.current.y += 0.00035;
      }
      globeGroup.rotation.y += (targetRotRef.current.y - globeGroup.rotation.y) * 0.07;
      globeGroup.rotation.x += (targetRotRef.current.x - globeGroup.rotation.x) * 0.07;
      moonPivot.rotation.y += 0.0009;
      stars.rotation.y += 0.00006;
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
      window.removeEventListener('resize', onResize);
      baseOceanTex.dispose();
      if (loadedEarthTex) loadedEarthTex.dispose();
      moonTex.dispose();
      renderer.dispose();
    };
  }, [threeReady, destinations, onSelectDest]);

  return (
    <div className="relative w-full h-[460px] sm:h-[540px] select-none touch-none">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      {mapLoading && (
        <div className="absolute top-4 left-4 z-10 px-3 py-1.5 rounded-full bg-[#16191E]/85 backdrop-blur-md border border-[#5EEAD4]/35 text-[11px] font-mono text-[#5EEAD4] flex items-center gap-2 pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-[#5EEAD4] animate-ping" />
          <span>Loading world borders...</span>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   8. 3D TWILIGHT CITY PARK EXPLORER (110×110 CONNECTED AVENUES + CAMERA HUD)
   ============================================================================ */

const PARK_BUILDINGS = [
  { id: 'employers', x: 0, z: -34, color: 0x5eead4 },
  { id: 'photography', x: 32, z: -11, color: 0x38bdf8 },
  { id: 'projects', x: 20, z: 28, color: 0xa78bfa },
  { id: 'travels', x: -20, z: 28, color: 0x34d399 },
  { id: 'contact', x: -32, z: -11, color: 0xfbbf24 },
];

function ThreeParkExplorer({ lang, onEnterPage, onExit3D }) {
  const containerRef = useRef(null);
  const threeReady = useThreeJS();
  const t = TRANSLATIONS[lang];

  const [nearbyBuilding, setNearbyBuilding] = useState(null);
  const [avatarPos, setAvatarPos] = useState({ x: 0, z: 4, rot: 0 });
  const [pitchDeg, setPitchDeg] = useState(26);

  const pitchRef = useRef(26 * (Math.PI / 180));
  const yawRef = useRef(0);
  const onEnterRef = useRef(onEnterPage);
  useEffect(() => {
    onEnterRef.current = onEnterPage;
  }, [onEnterPage]);

  const setCameraPreset = useCallback((deg) => {
    const clamped = Math.max(8, Math.min(62, deg));
    setPitchDeg(clamped);
    pitchRef.current = clamped * (Math.PI / 180);
  }, []);

  useEffect(() => {
    if (!threeReady || !containerRef.current) return;
    const THREE = window.THREE;
    const container = containerRef.current;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f141c);
    scene.fog = new THREE.FogExp2(0x0f141c, 0.0082);

    const camera = new THREE.PerspectiveCamera(56, container.clientWidth / container.clientHeight, 0.2, 260);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Twilight Lighting
    scene.add(new THREE.HemisphereLight(0x88b4c8, 0x161f24, 0.85));
    const moonLight = new THREE.DirectionalLight(0xcce7ff, 0.95);
    moonLight.position.set(35, 60, 28);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.left = -60;
    moonLight.shadow.camera.right = 60;
    moonLight.shadow.camera.top = 60;
    moonLight.shadow.camera.bottom = -60;
    scene.add(moonLight);

    // Ground Meadow
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(115, 72),
      new THREE.MeshStandardMaterial({ color: 0x182529, roughness: 0.94 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Bright Stone Central Plaza + Pond Ring
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x5eead4 });

    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.8, 0.12, 48), stoneMat);
    plaza.position.y = 0.06;
    plaza.receiveShadow = true;
    scene.add(plaza);

    const pond = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.4, 0.16, 36),
      new THREE.MeshStandardMaterial({ color: 0x1b4d5c, roughness: 0.15, metalness: 0.35 })
    );
    pond.position.y = 0.08;
    scene.add(pond);

    const pondRim = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.22, 10, 42), curbMat);
    pondRim.rotation.x = Math.PI / 2;
    pondRim.position.y = 0.18;
    scene.add(pondRim);

    // Central Signpost
    const postGroup = new THREE.Group();
    postGroup.position.set(0, 0, -5.8);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.6, 10), curbMat);
    pole.position.y = 1.8;
    postGroup.add(pole);
    PARK_BUILDINGS.forEach((b, idx) => {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.24, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: b.color, emissiveIntensity: 0.35 })
      );
      const angle = Math.atan2(b.x, b.z);
      blade.position.y = 2.4 + idx * 0.24;
      blade.rotation.y = angle + Math.PI / 2;
      blade.position.x = Math.sin(angle) * 0.55;
      blade.position.z = Math.cos(angle) * 0.55;
      postGroup.add(blade);
    });
    scene.add(postGroup);

    // Outer Circular Ring Road Connecting All 5 Buildings (Radius 34)
    const ringRoad = new THREE.Mesh(new THREE.RingGeometry(31.8, 36.2, 80), stoneMat);
    ringRoad.rotation.x = -Math.PI / 2;
    ringRoad.position.y = 0.07;
    ringRoad.receiveShadow = true;
    scene.add(ringRoad);

    // 5 Connected Radial Stone Avenues + Glowing Path Bollards
    PARK_BUILDINGS.forEach((b) => {
      const dist = Math.hypot(b.x, b.z);
      const len = dist - 10;
      const angle = Math.atan2(b.x, b.z);

      const ave = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, len), stoneMat);
      ave.position.set((b.x / dist) * (10 + len / 2), 0.05, (b.z / dist) * (10 + len / 2));
      ave.rotation.y = angle;
      ave.receiveShadow = true;
      scene.add(ave);

      // Glowing Path Bollards along edges
      for (let d = 13; d < dist - 7; d += 7) {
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
      }
    });

    // Helper: Build Realistic Multi-Part Architectural Pavilions
    const clickableBuildings = [];
    const darkWall = new THREE.MeshStandardMaterial({ color: 0x252c37, roughness: 0.75 });
    const lightWall = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.42,
      roughness: 0.1,
      metalness: 0.25,
    });

    PARK_BUILDINGS.forEach((b) => {
      const g = new THREE.Group();
      g.position.set(b.x, 0, b.z);
      g.rotation.y = Math.atan2(-b.x, -b.z);

      // Stone foundation pad
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.6, 0.24, 32), stoneMat);
      pad.position.y = 0.12;
      pad.receiveShadow = true;
      g.add(pad);

      const accentMat = new THREE.MeshBasicMaterial({ color: b.color });

      if (b.id === 'employers') {
        // Neoclassical University Hall with columns & pediment
        const body = new THREE.Mesh(new THREE.BoxGeometry(10, 5.2, 7.2), lightWall);
        body.position.y = 2.8;
        body.castShadow = true;
        g.add(body);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(7.6, 2.4, 4), darkWall);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 6.6;
        g.add(roof);
        for (let i = -3.6; i <= 3.6; i += 1.8) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 4.8, 12), curbMat);
          col.position.set(i, 2.6, 4.1);
          g.add(col);
        }
        const frieze = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.28, 0.35), accentMat);
        frieze.position.set(0, 5.15, 4.15);
        g.add(frieze);
      } else if (b.id === 'photography') {
        // Modern Glass Photo Studio with skylight & studio backdrop
        const frame = new THREE.Mesh(new THREE.BoxGeometry(9.4, 4.6, 6.8), glassMat);
        frame.position.y = 2.5;
        g.add(frame);
        const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.45, 7.6), darkWall);
        roofSlab.position.y = 5.0;
        g.add(roofSlab);
        const neon = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.16, 7.7), accentMat);
        neon.position.y = 5.25;
        g.add(neon);
        // Inner cyclorama & softbox light
        const cyc = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.2, 0.3), curbMat);
        cyc.position.set(0, 1.8, -1.8);
        g.add(cyc);
        const softbox = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.25), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
        softbox.position.set(-2.4, 2.8, 0.4);
        softbox.rotation.y = 0.5;
        g.add(softbox);
      } else if (b.id === 'projects') {
        // Innovation Tech Lab + Rooftop Drone Landing Pad
        const main = new THREE.Mesh(new THREE.BoxGeometry(8.8, 5.4, 7.4), darkWall);
        main.position.y = 2.9;
        main.castShadow = true;
        g.add(main);
        const glassBand = new THREE.Mesh(new THREE.BoxGeometry(9.0, 1.5, 5.4), glassMat);
        glassBand.position.y = 3.2;
        g.add(glassBand);
        const hPad = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.2, 28), accentMat);
        hPad.rotation.x = -Math.PI / 2;
        hPad.position.y = 5.65;
        g.add(hPad);
      } else if (b.id === 'travels') {
        // Observatory Dome for Space & Travels
        const base = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.9, 3.8, 28), lightWall);
        base.position.y = 2.1;
        base.castShadow = true;
        g.add(base);
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(4.35, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2),
          darkWall
        );
        dome.position.y = 4.0;
        g.add(dome);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(4.42, 0.14, 10, 36), accentMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 4.0;
        g.add(ring);
        const telescope = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 4.2, 14), curbMat);
        telescope.position.set(0, 6.2, 1.8);
        telescope.rotation.x = 0.8;
        g.add(telescope);
      } else {
        // Signal Pavilion (Contact)
        const deck = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.6, 0.6, 6), darkWall);
        deck.position.y = 0.5;
        g.add(deck);
        const canopy = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.0, 0.45, 6), lightWall);
        canopy.position.y = 4.6;
        g.add(canopy);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 4.0, 10), curbMat);
          pillar.position.set(Math.cos(a) * 4.4, 2.6, Math.sin(a) * 4.4);
          g.add(pillar);
        }
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 3.2, 10), accentMat);
        spire.position.y = 6.3;
        g.add(spire);
      }

      // Glowing Entry Portal Threshold
      const portal = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 10, 28), accentMat);
      portal.position.set(0, 1.75, 4.7);
      g.add(portal);

      // Invisible click hitbox
      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(12, 9, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 4.5;
      hitbox.userData = { buildingId: b.id };
      g.add(hitbox);
      clickableBuildings.push(hitbox);

      scene.add(g);
    });

    // Stylized Pine Trees (Safe from plazas & avenues)
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2f2f, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x163832, roughness: 0.85 });
    for (let i = 0; i < 65; i++) {
      const a = (i / 65) * Math.PI * 2 + (i % 3) * 0.13;
      const r = 16 + ((i * 19) % 36);
      const tx = Math.cos(a) * r;
      const tz = Math.sin(a) * r;
      const nearRoad = PARK_BUILDINGS.some((b) => Math.hypot(tx - b.x, tz - b.z) < 12) || (r > 29 && r < 39);
      if (nearRoad) continue;
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.6, 8), trunkMat);
      trunk.position.y = 0.8;
      tree.add(trunk);
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.2, 8), leafMat);
      c1.position.y = 2.8;
      c1.castShadow = true;
      tree.add(c1);
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.5, 8), leafMat);
      c2.position.y = 4.6;
      tree.add(c2);
      scene.add(tree);
    }

    // Perimeter Topography Hills Pushed Far Back (Radius 72–96 -> Zero Building Clipping!)
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x141f24, roughness: 0.96 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const dist = 76 + (i % 3) * 8;
      const rad = 16 + (i % 4) * 4;
      const hill = new THREE.Mesh(new THREE.SphereGeometry(rad, 20, 14), hillMat);
      hill.scale.set(1.4, 0.52, 1.2);
      hill.position.set(Math.cos(a) * dist, -rad * 0.18, Math.sin(a) * dist);
      scene.add(hill);
    }

    // Avatar Mesh
    const avatar = new THREE.Group();
    avatar.position.set(0, 0, 7.5);
    const avBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.45, 1.25, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
    );
    avBody.position.y = 0.72;
    avBody.castShadow = true;
    avatar.add(avBody);
    const avHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0x5eead4, emissive: 0x2dd4bf, emissiveIntensity: 0.45 })
    );
    avHead.position.y = 1.65;
    avatar.add(avHead);
    const avRing = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.76, 28), glowMat);
    avRing.rotation.x = -Math.PI / 2;
    avRing.position.y = 0.14;
    avatar.add(avRing);
    scene.add(avatar);

    // Controls: WASD/Arrows, Shift sprint, R/F pitch, Q/E yaw, Drag orbit/tilt, Click ground to walk
    const keys = {};
    let walkTarget = null;
    let isDragging = false;
    let dragged = false;
    let prevX = 0;
    let prevY = 0;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      keys[k] = true;
      if (k === 'enter' || k === 'e') {
        const hit = PARK_BUILDINGS.find((b) => Math.hypot(avatar.position.x - b.x, avatar.position.z - b.z) < 10.5);
        if (hit) onEnterRef.current(hit.id);
      }
    };
    const onKeyUp = (e) => {
      keys[e.key.toLowerCase()] = false;
    };

    const onPointerDown = (e) => {
      isDragging = true;
      dragged = false;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragged = true;
      yawRef.current -= dx * 0.0055;
      const nextPitch = Math.max(8 * (Math.PI / 180), Math.min(62 * (Math.PI / 180), pitchRef.current + dy * 0.0045));
      pitchRef.current = nextPitch;
      setPitchDeg(Math.round((nextPitch * 180) / Math.PI));
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerUp = (e) => {
      if (!dragged) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        const bHits = raycaster.intersectObjects(clickableBuildings);
        if (bHits.length > 0 && bHits[0].object.userData.buildingId) {
          onEnterRef.current(bHits[0].object.userData.buildingId);
        } else {
          const gHits = raycaster.intersectObject(ground);
          if (gHits.length > 0) {
            const pt = gHits[0].point;
            if (Math.hypot(pt.x, pt.z) < 55) walkTarget = { x: pt.x, z: pt.z };
          }
        }
      }
      isDragging = false;
    };

    const dom = renderer.domElement;
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let frame = 0;
    let lastNearby = null;
    let animId;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      frame++;

      if (keys['q']) yawRef.current += 0.03;
      if (keys['e'] && !lastNearby) yawRef.current -= 0.03;
      if (keys['r']) {
        pitchRef.current = Math.max(8 * (Math.PI / 180), pitchRef.current - 0.015);
        if (frame % 4 === 0) setPitchDeg(Math.round((pitchRef.current * 180) / Math.PI));
      }
      if (keys['f']) {
        pitchRef.current = Math.min(62 * (Math.PI / 180), pitchRef.current + 0.015);
        if (frame % 4 === 0) setPitchDeg(Math.round((pitchRef.current * 180) / Math.PI));
      }

      const speed = keys['shift'] ? 0.42 : 0.24;
      let moveX = 0;
      let moveZ = 0;
      if (keys['w'] || keys['arrowup']) moveZ -= 1;
      if (keys['s'] || keys['arrowdown']) moveZ += 1;
      if (keys['a'] || keys['arrowleft']) moveX -= 1;
      if (keys['d'] || keys['arrowright']) moveX += 1;

      if (moveX !== 0 || moveZ !== 0) {
        walkTarget = null;
        const len = Math.hypot(moveX, moveZ);
        const sinY = Math.sin(yawRef.current);
        const cosY = Math.cos(yawRef.current);
        const dx = ((moveX / len) * cosY + (moveZ / len) * sinY) * speed;
        const dz = (-(moveX / len) * sinY + (moveZ / len) * cosY) * speed;
        const nx = avatar.position.x + dx;
        const nz = avatar.position.z + dz;
        if (Math.hypot(nx, nz) < 56 && Math.hypot(nx, nz) > 5.0) {
          avatar.position.x = nx;
          avatar.position.z = nz;
          avatar.rotation.y = Math.atan2(dx, dz);
        }
      } else if (walkTarget) {
        const dx = walkTarget.x - avatar.position.x;
        const dz = walkTarget.z - avatar.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.6) {
          walkTarget = null;
        } else {
          const step = Math.min(speed, d);
          const nx = avatar.position.x + (dx / d) * step;
          const nz = avatar.position.z + (dz / d) * step;
          if (Math.hypot(nx, nz) > 5.0) {
            avatar.position.x = nx;
            avatar.position.z = nz;
            avatar.rotation.y = Math.atan2(dx, dz);
          } else {
            walkTarget = null;
          }
        }
      }

      // Smooth Camera Orbit with Adjustable Pitch Angle
      const camDist = 15.5;
      const pitch = pitchRef.current;
      const yaw = yawRef.current;
      const horizDist = Math.cos(pitch) * camDist;
      const camHeight = Math.max(2.2, Math.sin(pitch) * camDist + 1.8);
      const targetCamX = avatar.position.x + Math.sin(yaw) * horizDist;
      const targetCamZ = avatar.position.z + Math.cos(yaw) * horizDist;

      camera.position.x += (targetCamX - camera.position.x) * 0.1;
      camera.position.y += (camHeight - camera.position.y) * 0.1;
      camera.position.z += (targetCamZ - camera.position.z) * 0.1;
      camera.lookAt(avatar.position.x, 1.8, avatar.position.z);

      // Proximity check for buildings
      const near = PARK_BUILDINGS.find((b) => Math.hypot(avatar.position.x - b.x, avatar.position.z - b.z) < 10.5);
      const nearId = near ? near.id : null;
      if (nearId !== lastNearby) {
        lastNearby = nearId;
        setNearbyBuilding(nearId);
      }

      if (frame % 6 === 0) {
        setAvatarPos({ x: avatar.position.x, z: avatar.position.z, rot: avatar.rotation.y });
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
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [threeReady]);

  return (
    <div className="relative w-full h-screen pt-16 bg-[#0f141c] overflow-hidden select-none touch-none">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top Controls Hint Pill */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-[#16191E]/85 backdrop-blur-md border border-[#2A303B] text-[11px] font-mono text-[#CBD5E1] text-center max-w-[92vw] truncate">
        {t.park.controlsHint}
      </div>

      {/* Camera Angle HUD (Bottom-Left) */}
      <div className="absolute bottom-5 left-5 z-20 p-3 rounded-2xl bg-[#16191E]/85 backdrop-blur-md border border-[#2A303B] space-y-2.5 w-60 shadow-xl">
        <div className="flex items-center justify-between text-[11px] font-mono text-[#94A3B8]">
          <span className="flex items-center gap-1.5 text-[#5EEAD4]">
            <Icons.Eye className="w-3.5 h-3.5" />
            <span>{t.park.camPitchLabel}</span>
          </span>
          <span>{pitchDeg}°</span>
        </div>
        <input
          type="range"
          min="8"
          max="62"
          value={pitchDeg}
          onChange={(e) => setCameraPreset(Number(e.target.value))}
          className="w-full accent-[#5EEAD4] cursor-pointer"
        />
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { label: t.park.camFlat, deg: 10 },
            { label: t.park.camExplorer, deg: 26 },
            { label: t.park.camBird, deg: 54 },
          ].map((preset) => (
            <button
              key={preset.deg}
              onClick={() => setCameraPreset(preset.deg)}
              className={`px-2 py-1 rounded-lg text-[10px] font-mono border transition ${
                Math.abs(pitchDeg - preset.deg) < 5
                  ? 'bg-[#5EEAD4]/20 border-[#5EEAD4]/60 text-[#5EEAD4]'
                  : 'bg-[#1E2229] border-[#2A303B] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Mini-Map HUD (Top-Right) */}
      <div className="hidden sm:block absolute top-20 right-5 z-20 p-3 rounded-2xl bg-[#16191E]/85 backdrop-blur-md border border-[#2A303B] shadow-xl">
        <div className="text-[10px] font-mono text-[#94A3B8] uppercase tracking-wider mb-2 text-center">
          {t.park.minimapTitle}
        </div>
        <div className="relative w-32 h-32 rounded-full bg-[#10181D] border border-[#2A303B] overflow-hidden">
          <div className="absolute inset-4 rounded-full border border-[#5EEAD4]/20" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#1b4d5c] border border-[#5EEAD4]/40" />
          {PARK_BUILDINGS.map((b) => {
            const left = 50 + (b.x / 52) * 44;
            const top = 50 + (b.z / 52) * 44;
            return (
              <button
                key={b.id}
                onClick={() => onEnterPage(b.id)}
                title={t.park.buildings[b.id]}
                style={{ left: `${left}%`, top: `${top}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#5EEAD4]/85 hover:scale-125 transition ring-2 ring-[#16191E]"
              />
            );
          })}
          <div
            style={{
              left: `${50 + (avatarPos.x / 52) * 44}%`,
              top: `${50 + (avatarPos.z / 52) * 44}%`,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_8px_#fff]"
          />
        </div>
      </div>

      {/* Building Entry Prompt Banner */}
      {nearbyBuilding && (
        <div className="absolute bottom-24 sm:bottom-8 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#16191E]/95 backdrop-blur-xl border border-[#5EEAD4]/60 shadow-2xl">
          <div className="text-xs sm:text-sm font-medium text-[#F1F5F9]">{t.park.buildings[nearbyBuilding]}</div>
          <button
            onClick={() => onEnterPage(nearbyBuilding)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#5EEAD4] text-[#16191E] text-xs font-semibold hover:bg-[#2DD4BF] transition"
          >
            <span>{t.park.enterPrompt}</span>
            <Icons.ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quick Exit 3D Button (Mobile friendly) */}
      <button
        onClick={onExit3D}
        className="sm:hidden absolute top-20 right-4 z-20 px-3 py-1.5 rounded-full bg-[#16191E]/85 border border-[#2A303B] text-xs text-[#F1F5F9]"
      >
        {t.park.exit3d}
      </button>
    </div>
  );
}

/* ============================================================================
   9. COLLAPSIBLE LEFT SIDEBAR ('LEISTE')
   ============================================================================ */

function LeftSidebar({
  open,
  pinned,
  setPinned,
  onClose,
  lang,
  setLang,
  page,
  is3DMode,
  onNavigate,
  onToggle3D,
  onOpenAI,
  onOpenImpressum,
}) {
  const t = TRANSLATIONS[lang];
  const navItems = [
    { id: 'home', label: t.nav.home, Icon: Icons.Home },
    { id: 'employers', label: t.nav.employers, Icon: Icons.Briefcase },
    { id: 'photography', label: t.nav.photography, Icon: Icons.Camera },
    { id: 'projects', label: t.nav.projects, Icon: Icons.Code2 },
    { id: 'travels', label: t.nav.travels, Icon: Icons.Globe },
    { id: 'contact', label: t.nav.contact, Icon: Icons.Mail },
  ];

  const handleSelect = (id) => {
    onNavigate(id);
    if (!pinned) onClose();
  };

  return (
    <>
      {/* Backdrop on mobile or unpinned */}
      {open && !pinned && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-[#0B0D11]/60 backdrop-blur-xs transition-opacity"
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 w-72 bg-[#16191E]/95 backdrop-blur-2xl border-r border-[#2A303B] flex flex-col justify-between p-5 transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="space-y-6">
          {/* Header Row */}
          <div className="flex items-center justify-between">
            <button onClick={() => handleSelect('home')} className="flex items-center gap-3 group">
              <JSLogo size={36} />
              <div className="text-left">
                <div className="text-sm font-semibold text-[#F1F5F9] tracking-tight">Joel Santo</div>
                <div className="text-[11px] font-mono text-[#5EEAD4]">Zurich · Portfolio</div>
              </div>
            </button>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPinned((p) => !p)}
                title={pinned ? t.nav.unpinSidebar : t.nav.pinSidebar}
                className={`hidden lg:inline-flex p-2 rounded-xl border transition ${
                  pinned
                    ? 'bg-[#5EEAD4]/15 border-[#5EEAD4]/40 text-[#5EEAD4]'
                    : 'bg-[#1E2229] border-[#2A303B] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {pinned ? <Icons.PinOff className="w-3.5 h-3.5" /> : <Icons.Pin className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-[#1E2229] border border-[#2A303B] text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                <Icons.X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Primary Navigation */}
          <div className="space-y-1.5">
            <div className="px-3 text-[10px] font-mono uppercase tracking-widest text-[#64748B]">
              {t.nav.sidebarNav}
            </div>
            {navItems.map(({ id, label, Icon }) => {
              const active = !is3DMode && page === id;
              return (
                <button
                  key={id}
                  onClick={() => handleSelect(id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition border ${
                    active
                      ? 'bg-[#5EEAD4]/12 border-[#5EEAD4]/35 text-[#5EEAD4]'
                      : 'border-transparent text-[#CBD5E1] hover:bg-[#1E2229] hover:text-[#F1F5F9]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Interactive Modes */}
          <div className="space-y-2 pt-2 border-t border-[#2A303B]">
            <div className="px-3 text-[10px] font-mono uppercase tracking-widest text-[#64748B]">
              {t.nav.sidebarInteractive}
            </div>
            <button
              onClick={() => {
                onToggle3D();
                if (!pinned) onClose();
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium border transition ${
                is3DMode
                  ? 'bg-[#5EEAD4] text-[#16191E] border-[#5EEAD4]'
                  : 'bg-[#1E2229] text-[#CBD5E1] border-[#2A303B] hover:border-[#5EEAD4]/40'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icons.Box className="w-4 h-4" />
                <span>{t.nav.parkToggleLabel}</span>
              </span>
              <span className="text-[10px] font-mono uppercase opacity-80">{is3DMode ? 'ON' : 'OFF'}</span>
            </button>

            <button
              onClick={() => {
                onOpenAI();
                if (!pinned) onClose();
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium bg-[#1E2229] text-[#CBD5E1] border border-[#2A303B] hover:border-[#5EEAD4]/40 hover:text-[#5EEAD4] transition"
            >
              <Icons.Sparkles className="w-4 h-4 text-[#5EEAD4]" />
              <span>{t.nav.aiGuideLabel}</span>
            </button>
          </div>
        </div>

        {/* Bottom Language & Links */}
        <div className="space-y-4 pt-4 border-t border-[#2A303B]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono text-[#64748B]">{t.nav.sidebarLang}</span>
            <div className="flex items-center rounded-full bg-[#1E2229] border border-[#2A303B] p-0.5 text-[11px] font-mono">
              {['en', 'de'].map((l) => (
                <button
                  key={l}
                  onClick={() => setLang(l)}
                  className={`px-2.5 py-1 rounded-full uppercase transition ${
                    lang === l ? 'bg-[#5EEAD4]/20 text-[#5EEAD4]' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <div className="flex items-center gap-3">
              <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-[#5EEAD4]">
                <Icons.Github className="w-4 h-4" />
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="hover:text-[#5EEAD4]">
                <Icons.Linkedin className="w-4 h-4" />
              </a>
            </div>
            <button onClick={onOpenImpressum} className="hover:text-[#5EEAD4] transition">
              {t.footer.impressum}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

/* ============================================================================
   10. GEMINI AI NAVIGATION CONCIERGE
   ============================================================================ */

function AIConcierge({ lang, onNavigate, open, setOpen }) {
  const t = TRANSLATIONS[lang];
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([{ role: 'ai', text: t.ai.welcome, route: null }]);

  useEffect(() => {
    setMessages([{ role: 'ai', text: TRANSLATIONS[lang].ai.welcome, route: null }]);
  }, [lang]);

  const replyToPrompt = useCallback(
    (raw) => {
      const q = raw.toLowerCase();
      let text = '';
      let route = null;

      if (q.includes('3d') || q.includes('park') || q.includes('game') || q.includes('walk')) {
        text =
          lang === 'de'
            ? 'Ich bringe dich gerne in den interaktiven 3D-Stadtpark — dort kannst du frei herumspazieren und jedes Gebäude betreten!'
            : 'I can launch the interactive 3D Twilight City Park for you — walk around freely and enter any building!';
        route = { id: '3dpark', label: t.nav.mode3d };
      } else if (
        q.includes('recruit') ||
        q.includes('cv') ||
        q.includes('employ') ||
        q.includes('arbeit') ||
        q.includes('uzh') ||
        q.includes('eth') ||
        q.includes('job')
      ) {
        text =
          lang === 'de'
            ? 'Für Arbeitgeber gibt es eine eigene Seite mit Joels UZH/ETH Informatik-Profil, Skills, Hackathons und druckbarem CV.'
            : 'The For Employers section has Joel’s UZH & ETH Zurich CS background, tech stack, hackathons, and printable CV.';
        route = { id: 'employers', label: t.nav.employers };
      } else if (
        q.includes('photo') ||
        q.includes('foto') ||
        q.includes('drone') ||
        q.includes('drohne') ||
        q.includes('video') ||
        q.includes('shoot')
      ) {
        text =
          lang === 'de'
            ? 'Im Bereich Foto & Video findest du Joels Fotografie, ruhige Drohnen-Aufnahmen mit optionalem Ambient-Audio und die Shooting-Anfrage.'
            : 'Head into Photo & Video to explore Joel’s photography, calm drone cinematography with optional ambient audio, and booking options.';
        route = { id: 'photography', label: t.nav.photography };
      } else if (
        q.includes('travel') ||
        q.includes('reis') ||
        q.includes('globe') ||
        q.includes('globus') ||
        q.includes('map') ||
        q.includes('world')
      ) {
        text =
          lang === 'de'
            ? 'Auf der Reisen-Seite kannst du einen 3D-Globus im Weltraum mit allen 25 besuchten Ländern und Regionen drehen!'
            : 'Check out the Travels page to spin the interactive 3D Earth in space featuring all 25 visited countries and regions!';
        route = { id: 'travels', label: t.nav.travels };
      } else if (q.includes('project') || q.includes('projekt') || q.includes('app') || q.includes('braingain')) {
        text =
          lang === 'de'
            ? 'Unter Projekte findest du Software-Builds, App-Konzepte wie Braingain und kommende 2027 Hackathons.'
            : 'In Projects you will find software builds, app concepts like Braingain, and Joel’s 2027 hackathon roadmap.';
        route = { id: 'projects', label: t.nav.projects };
      } else if (q.includes('contact') || q.includes('kontakt') || q.includes('mail') || q.includes('book')) {
        text =
          lang === 'de'
            ? 'Auf der Kontakt-Seite kannst du Joel direkt für Recruiting, Shootings oder Projektideen schreiben.'
            : 'You can reach Joel directly via the Contact page for recruiting, photo/drone bookings, or collaborations.';
        route = { id: 'contact', label: t.nav.contact };
      } else {
        text =
          lang === 'de'
            ? 'Sag mir gerne, ob du nach Joels CV, Fotografie/Drohne, Projekten, Reisen oder dem 3D-Park suchst!'
            : 'Let me know if you are looking for Joel’s CV, photography/drone work, projects, travels, or the 3D Park!';
        route = { id: 'home', label: t.nav.home };
      }

      setMessages((prev) => [...prev, { role: 'user', text: raw }, { role: 'ai', text, route }]);
    },
    [lang, t.nav]
  );

  const handleSend = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput('');
    replyToPrompt(trimmed);
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="w-[330px] sm:w-[360px] rounded-3xl bg-[#16191E]/95 backdrop-blur-xl border border-[#2A303B] shadow-2xl overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 bg-[#1E2229] border-b border-[#2A303B] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#5EEAD4]/15 border border-[#5EEAD4]/40 flex items-center justify-center text-[#5EEAD4]">
                <Icons.Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#F1F5F9]">{t.ai.title}</div>
                <div className="text-[10px] font-mono text-[#5EEAD4]">{t.ai.subtitle}</div>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F1F5F9]"
            >
              <Icons.X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-3 max-h-72 overflow-y-auto text-xs">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'} space-y-1.5`}>
                <div
                  className={`px-3.5 py-2.5 rounded-2xl max-w-[85%] leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#5EEAD4] text-[#16191E] font-medium'
                      : 'bg-[#1E2229] border border-[#2A303B] text-[#CBD5E1]'
                  }`}
                >
                  {m.text}
                </div>
                {m.route && (
                  <button
                    onClick={() => {
                      onNavigate(m.route.id);
                      setOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#5EEAD4]/15 border border-[#5EEAD4]/45 text-[#5EEAD4] hover:bg-[#5EEAD4]/25 text-[11px] font-medium transition"
                  >
                    <span>
                      {t.ai.goThere}: {m.route.label}
                    </span>
                    <Icons.ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="px-4 pb-2 flex flex-wrap gap-1.5">
            {t.ai.starters.map((s, idx) => (
              <button
                key={idx}
                onClick={() => replyToPrompt(s.prompt)}
                className="px-2.5 py-1 rounded-full bg-[#1E2229] border border-[#2A303B] hover:border-[#5EEAD4]/40 text-[10px] text-[#94A3B8] hover:text-[#5EEAD4] transition"
              >
                {s.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSend} className="p-3 border-t border-[#2A303B] flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.ai.placeholder}
              className="flex-1 px-3 py-2 rounded-xl bg-[#1E2229] border border-[#2A303B] focus:border-[#5EEAD4]/50 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
            />
            <button
              type="submit"
              className="p-2 rounded-xl bg-[#5EEAD4] text-[#16191E] hover:bg-[#2DD4BF] transition"
            >
              <Icons.Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1E2229]/90 backdrop-blur-md border border-[#5EEAD4]/45 text-xs font-medium text-[#F1F5F9] hover:border-[#5EEAD4] hover:text-[#5EEAD4] shadow-xl transition"
        >
          <Icons.Sparkles className="w-4 h-4 text-[#5EEAD4]" />
          <span>{t.ai.button}</span>
        </button>
      )}
    </div>
  );
}

/* ============================================================================
   11. SUBPAGES: HOME, EMPLOYERS, PHOTO & VIDEO, PROJECTS, TRAVELS, CONTACT
   ============================================================================ */

function HomePage({ lang, onNavigate, onEnable3D }) {
  const t = TRANSLATIONS[lang];
  const cardMeta = {
    employers: { Icon: Icons.Briefcase, gradient: 'from-[#172830] to-[#16191E]' },
    photography: { Icon: Icons.Camera, gradient: 'from-[#16272e] to-[#16191E]' },
    projects: { Icon: Icons.Code2, gradient: 'from-[#1d2233] to-[#16191E]' },
    travels: { Icon: Icons.Globe, gradient: 'from-[#142929] to-[#16191E]' },
    contact: { Icon: Icons.Mail, gradient: 'from-[#22252e] to-[#16191E]' },
  };

  return (
    <div className="min-h-[calc(100vh-4.5rem)] flex flex-col items-center justify-center px-6 pt-24 pb-16">
      <div className="max-w-5xl w-full flex flex-col items-center space-y-12">
        {/* Clean Minimal Center Brand — Zero Clutter */}
        <div className="flex flex-col items-center space-y-4">
          <JSLogo size={76} className="drop-shadow-[0_0_24px_rgba(94,234,212,0.22)]" />
          <h1 className="text-2xl sm:text-3xl font-light tracking-[0.26em] uppercase text-[#F1F5F9]">
            Joel Santo
          </h1>
        </div>

        {/* Visual Category Doorways */}
        <div className="w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {t.home.cards.map((card) => {
            const { Icon, gradient } = cardMeta[card.id];
            return (
              <button
                key={card.id}
                onClick={() => onNavigate(card.id)}
                className={`group relative aspect-[4/5] sm:aspect-[3/4] rounded-3xl bg-gradient-to-b ${gradient} border border-[#2A303B] hover:border-[#5EEAD4]/60 p-5 flex flex-col items-center justify-between overflow-hidden transition-all duration-300 hover:-translate-y-1.5 shadow-xl`}
              >
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(94,234,212,0.12),transparent_65%)] opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="w-full flex justify-end">
                  <Icons.ArrowRight className="w-4 h-4 text-[#64748B] group-hover:text-[#5EEAD4] group-hover:translate-x-0.5 transition" />
                </div>
                <div className="w-14 h-14 rounded-2xl bg-[#16191E]/80 border border-[#2A303B] group-hover:border-[#5EEAD4]/50 flex items-center justify-center text-[#CBD5E1] group-hover:text-[#5EEAD4] transition">
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-xs sm:text-sm font-medium tracking-wide text-[#E2E8F0] group-hover:text-[#5EEAD4] transition">
                  {card.title}
                </span>
              </button>
            );
          })}
        </div>

        {/* Subtle 3D Park Mode Pill */}
        <button
          onClick={onEnable3D}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1E2229]/80 backdrop-blur-md border border-[#2A303B] hover:border-[#5EEAD4]/55 text-xs font-medium text-[#CBD5E1] hover:text-[#5EEAD4] transition"
        >
          <Icons.Compass className="w-4 h-4 text-[#5EEAD4]" />
          <span>{t.nav.explore3d}</span>
        </button>
      </div>
    </div>
  );
}

function EmployersPage({ lang, onContactEmployer, onOpenCV }) {
  const t = TRANSLATIONS[lang];
  return (
    <div className="max-w-5xl mx-auto px-6 pt-28 pb-20 space-y-10">
      {/* Header Card */}
      <div className="p-7 sm:p-9 rounded-3xl bg-[#1E2229] border border-[#2A303B] flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-3">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#5EEAD4]/12 border border-[#5EEAD4]/35 text-[11px] font-mono text-[#5EEAD4]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#5EEAD4]" />
            <span>{t.employers.badge}</span>
          </span>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#F1F5F9] tracking-tight">Joel Santo</h1>
          <p className="text-sm text-[#CBD5E1]">{t.employers.role}</p>
          <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
            <Icons.MapPin className="w-3.5 h-3.5 text-[#5EEAD4]" />
            <span>{t.employers.location}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={onOpenCV}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#5EEAD4] text-[#16191E] font-semibold text-xs sm:text-sm hover:bg-[#2DD4BF] transition"
          >
            <Icons.Printer className="w-4 h-4" />
            <span>{t.employers.downloadCv}</span>
          </button>
          <button
            onClick={onContactEmployer}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#16191E] border border-[#2A303B] hover:border-[#5EEAD4]/50 text-[#F1F5F9] text-xs sm:text-sm font-medium transition"
          >
            <Icons.Mail className="w-4 h-4 text-[#5EEAD4]" />
            <span>{t.employers.getInTouch}</span>
          </button>
        </div>
      </div>

      {/* Education */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
          <Icons.GraduationCap className="w-4 h-4 text-[#5EEAD4]" />
          <h2>{t.employers.eduTitle}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {EMPLOYER_DATA.education.map((edu, idx) => (
            <div key={idx} className="p-6 rounded-2xl bg-[#1E2229] border border-[#2A303B] space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-[#F1F5F9]">{edu.institution}</h3>
                  <p className="text-xs text-[#5EEAD4] mt-0.5">{edu.degree[lang]}</p>
                </div>
                <span className="text-[11px] font-mono text-[#94A3B8] shrink-0">{edu.period}</span>
              </div>
              <div className="pt-2 space-y-1.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
                  {t.employers.courseworkLabel}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {edu.coursework.map((c, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-lg bg-[#16191E] border border-[#2A303B] text-[11px] text-[#CBD5E1]"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Skills */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
          <Icons.Code2 className="w-4 h-4 text-[#5EEAD4]" />
          <h2>{t.employers.skillsTitle}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {EMPLOYER_DATA.skills.map((grp, idx) => (
            <div key={idx} className="p-5 rounded-2xl bg-[#1E2229] border border-[#2A303B] space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-wider text-[#5EEAD4]">{grp.group[lang]}</h3>
              <div className="flex flex-wrap gap-2">
                {grp.items.map((item, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg bg-[#16191E] border border-[#2A303B] text-xs text-[#E2E8F0]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Hackathons */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
          <Icons.Award className="w-4 h-4 text-[#5EEAD4]" />
          <h2>{t.employers.hackathonsTitle}</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {EMPLOYER_DATA.hackathons.map((h, idx) => (
            <div key={idx} className="p-5 rounded-2xl bg-[#1E2229] border border-[#2A303B] space-y-2">
              <div className="text-[11px] font-mono text-[#5EEAD4]">{h.date}</div>
              <h3 className="text-sm font-semibold text-[#F1F5F9]">{h.name}</h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">{h.desc[lang]}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function PhotographyPage({ lang, onBookShoot }) {
  const t = TRANSLATIONS[lang];
  const { isPlaying, toggleAudio } = useAmbientAudio();
  const [filter, setFilter] = useState('all');
  const [lightbox, setLightbox] = useState(null);

  const items = useMemo(
    () => (filter === 'all' ? MEDIA_ITEMS : MEDIA_ITEMS.filter((m) => m.type === filter)),
    [filter]
  );

  return (
    <div className="max-w-6xl mx-auto px-6 pt-28 pb-20 space-y-12">
      {/* Calm Aerial Drone Hero with Ambient Audio Toggle */}
      <div className="relative rounded-3xl overflow-hidden border border-[#2A303B] bg-gradient-to-br from-[#0e222b] via-[#162a33] to-[#16191E] p-8 sm:p-14 min-h-[300px] flex flex-col justify-between">
        {/*
          DRONE VIDEO DROP-IN SLOT:
          <video autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover opacity-50">
            <source src="/media/drone-beach-intro.mp4" type="video/mp4" />
          </video>
        */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <span className="px-3 py-1 rounded-full bg-[#16191E]/75 border border-[#5EEAD4]/35 text-[11px] font-mono text-[#5EEAD4]">
            {t.photography.heroTag}
          </span>
          <button
            onClick={toggleAudio}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium border backdrop-blur-md transition ${
              isPlaying
                ? 'bg-[#5EEAD4]/20 border-[#5EEAD4]/60 text-[#5EEAD4]'
                : 'bg-[#16191E]/80 border-[#2A303B] text-[#CBD5E1] hover:border-[#5EEAD4]/40'
            }`}
          >
            {isPlaying ? <Icons.Volume2 className="w-4 h-4" /> : <Icons.VolumeX className="w-4 h-4" />}
            <span>{isPlaying ? t.photography.soundOn : t.photography.soundOff}</span>
          </button>
        </div>

        <div className="relative z-10 space-y-2 mt-12">
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#F1F5F9] tracking-tight">
            {t.photography.heroTitle}
          </h1>
          <p className="text-sm text-[#CBD5E1] max-w-xl">{t.photography.heroSubtitle}</p>
          <p className="text-[11px] font-mono text-[#64748B] pt-1">{t.photography.videoNote}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: t.photography.filterAll },
          { id: 'photo', label: t.photography.filterPhoto },
          { id: 'drone', label: t.photography.filterDrone },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-2 rounded-full text-xs font-medium border transition ${
              filter === tab.id
                ? 'bg-[#5EEAD4]/15 border-[#5EEAD4]/55 text-[#5EEAD4]'
                : 'bg-[#1E2229] border-[#2A303B] text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Gallery Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => setLightbox(item)}
            className={`group relative rounded-2xl overflow-hidden border border-[#2A303B] hover:border-[#5EEAD4]/50 bg-gradient-to-br ${item.gradient} ${item.aspect} p-5 flex flex-col justify-between text-left transition`}
          >
            <div className="flex justify-end">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#16191E]/75 text-[10px] font-mono text-[#5EEAD4]">
                {item.type === 'drone' ? <Icons.Play className="w-3 h-3" /> : <Icons.Camera className="w-3 h-3" />}
                <span>{item.type === 'drone' ? 'DRONE' : 'STILL'}</span>
              </span>
            </div>
            <div>
              <h3 className="text-base font-medium text-[#F1F5F9] group-hover:text-[#5EEAD4] transition">
                {item.title[lang]}
              </h3>
              <p className="text-xs text-[#94A3B8]">{item.location}</p>
              <p className="text-[10px] font-mono text-[#64748B] mt-1">{item.meta}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Booking CTA */}
      <div className="p-8 rounded-3xl bg-[#1E2229] border border-[#2A303B] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <h2 className="text-xl font-semibold text-[#F1F5F9]">{t.photography.ctaTitle}</h2>
          <p className="text-xs sm:text-sm text-[#94A3B8] max-w-xl">{t.photography.ctaSubtitle}</p>
        </div>
        <button
          onClick={onBookShoot}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#5EEAD4] text-[#16191E] font-semibold text-sm hover:bg-[#2DD4BF] transition shrink-0"
        >
          <span>{t.photography.ctaButton}</span>
          <Icons.ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Lightbox Modal */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 bg-[#0B0D11]/90 backdrop-blur-md flex items-center justify-center p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl rounded-3xl overflow-hidden border border-[#2A303B] bg-gradient-to-br ${lightbox.gradient} p-8 space-y-6 shadow-2xl`}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-semibold text-[#F1F5F9]">{lightbox.title[lang]}</h3>
                <p className="text-xs text-[#94A3B8]">
                  {lightbox.location} · {lightbox.meta}
                </p>
              </div>
              <button
                onClick={() => setLightbox(null)}
                className="p-2 rounded-xl bg-[#16191E]/70 text-[#CBD5E1] hover:text-[#F1F5F9]"
              >
                <Icons.X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video rounded-2xl bg-[#16191E]/60 border border-white/10 flex items-center justify-center text-xs font-mono text-[#94A3B8]">
              {lightbox.type === 'drone' ? '4K Drone Video Preview Slot' : 'High-Resolution Photograph Slot'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ProjectsPage({ lang }) {
  const t = TRANSLATIONS[lang];
  const [filter, setFilter] = useState('all');
  const [activeProject, setActiveProject] = useState(null);

  const filtered = useMemo(
    () => (filter === 'all' ? PROJECTS_DATA : PROJECTS_DATA.filter((p) => p.category === filter)),
    [filter]
  );

  const badgeStyle = (status) => {
    if (status === 'Live v2') return 'bg-[#5EEAD4]/15 text-[#5EEAD4] border-[#5EEAD4]/35';
    if (status === 'In Concept / Prototype') return 'bg-sky-400/15 text-sky-300 border-sky-400/30';
    if (status === 'Upcoming') return 'bg-amber-400/15 text-amber-300 border-amber-400/30';
    return 'bg-white/5 text-[#CBD5E1] border-white/15';
  };

  return (
    <div className="max-w-5xl mx-auto px-6 pt-28 pb-20 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold text-[#F1F5F9] tracking-tight">{t.projects.title}</h1>
        <p className="text-sm text-[#94A3B8]">{t.projects.subtitle}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: t.projects.filterAll },
          { id: 'apps', label: t.projects.filterApps },
          { id: 'systems', label: t.projects.filterSystems },
          { id: 'hackathons', label: t.projects.filterHackathons },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-2 rounded-full text-xs font-medium transition border ${
              filter === tab.id
                ? 'bg-[#5EEAD4]/15 border-[#5EEAD4]/50 text-[#5EEAD4]'
                : 'bg-[#1E2229] border-[#2A303B] text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((p) => (
          <div
            key={p.id}
            className="p-6 rounded-2xl bg-[#1E2229] border border-[#2A303B] hover:border-[#5EEAD4]/40 transition flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-semibold text-[#F1F5F9]">{p.title[lang]}</h2>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono border shrink-0 ${badgeStyle(p.status)}`}>
                  {t.projects.statusLabels[p.status]}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">{p.short[lang]}</p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap gap-1.5">
                {p.tags.map((tag, i) => (
                  <span key={i} className="px-2.5 py-0.5 rounded-md bg-[#16191E] border border-[#2A303B] text-[11px] font-mono text-[#94A3B8]">
                    {tag}
                  </span>
                ))}
              </div>
              <button
                onClick={() => setActiveProject(p)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5EEAD4] hover:text-[#2DD4BF] transition"
              >
                <span>{t.projects.detailsClosed}</span>
                <Icons.ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {activeProject && (
        <div
          onClick={() => setActiveProject(null)}
          className="fixed inset-0 z-50 bg-[#0B0D11]/85 backdrop-blur-sm flex items-center justify-center p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-[#1E2229] border border-[#2A303B] p-7 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-mono border mb-2 ${badgeStyle(activeProject.status)}`}>
                  {t.projects.statusLabels[activeProject.status]}
                </span>
                <h3 className="text-xl font-semibold text-[#F1F5F9]">{activeProject.title[lang]}</h3>
              </div>
              <button
                onClick={() => setActiveProject(null)}
                className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                <Icons.X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">{activeProject.details[lang]}</p>
            <div className="flex flex-wrap gap-2 pt-2">
              {activeProject.tags.map((tag, i) => (
                <span key={i} className="px-3 py-1 rounded-full bg-[#16191E] border border-[#2A303B] text-xs font-mono text-[#5EEAD4]">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TravelsPage({ lang }) {
  const t = TRANSLATIONS[lang];
  const [selected, setSelected] = useState(null);
  const [moonTrueScale, setMoonTrueScale] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [search, setSearch] = useState('');
  const [continent, setContinent] = useState('All');

  const filteredDests = useMemo(() => {
    return TRAVEL_DESTINATIONS.filter((d) => {
      const matchCont = continent === 'All' || d.continent === continent;
      const q = search.trim().toLowerCase();
      const matchText = !q || d.name.en.toLowerCase().includes(q) || d.name.de.toLowerCase().includes(q);
      return matchCont && matchText;
    });
  }, [continent, search]);

  return (
    <div className="max-w-6xl mx-auto px-6 pt-28 pb-20 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-semibold text-[#F1F5F9] tracking-tight">{t.travels.title}</h1>
          <p className="text-sm text-[#94A3B8]">{t.travels.subtitle}</p>
        </div>
        <span className="text-[11px] font-mono text-[#5EEAD4]/85">{t.travels.dragHint}</span>
      </div>

      <div className="relative rounded-3xl bg-[#05070b] border border-[#2A303B] overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-2xl">
        <div className={`relative ${selected ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
          <ThreeSpaceGlobe
            destinations={TRAVEL_DESTINATIONS}
            selectedDest={selected}
            onSelectDest={setSelected}
            moonTrueScale={moonTrueScale}
            autoRotate={autoRotate}
          />

          <div className="absolute bottom-4 left-4 z-10 flex flex-wrap items-center gap-2">
            <button
              onClick={() => setMoonTrueScale((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono backdrop-blur-md border transition ${
                moonTrueScale
                  ? 'bg-[#5EEAD4]/20 border-[#5EEAD4]/60 text-[#5EEAD4]'
                  : 'bg-[#16191E]/80 border-[#2A303B] text-[#CBD5E1] hover:border-[#5EEAD4]/40'
              }`}
            >
              <Icons.Orbit className="w-3.5 h-3.5" />
              <span>{moonTrueScale ? t.travels.moonTrue : t.travels.moonCinematic}</span>
            </button>

            <button
              onClick={() => setAutoRotate((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono bg-[#16191E]/80 backdrop-blur-md border border-[#2A303B] text-[#CBD5E1] hover:border-[#5EEAD4]/40 transition"
            >
              {autoRotate ? <Icons.Pause className="w-3 h-3 text-[#5EEAD4]" /> : <Icons.Play className="w-3 h-3 text-[#5EEAD4]" />}
              <span>{autoRotate ? t.travels.autoRotateOn : t.travels.autoRotateOff}</span>
            </button>
          </div>
        </div>

        {selected && (
          <div className="lg:col-span-5 p-6 sm:p-8 bg-[#16191E]/95 border-t lg:border-t-0 lg:border-l border-[#2A303B] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-mono text-[#5EEAD4] uppercase tracking-wider">{selected.date}</span>
                  <h2 className="text-2xl font-semibold text-[#F1F5F9] mt-0.5">{selected.name[lang]}</h2>
                  <p className="text-xs text-[#94A3B8]">{selected.region[lang]}</p>
                </div>
                <button
                  onClick={() => setSelected(null)}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-[#94A3B8] hover:text-[#F1F5F9]"
                  aria-label={t.travels.closePanel}
                >
                  <Icons.X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">{selected.note[lang]}</p>
              <div className="space-y-2 pt-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">{t.travels.mediaLabel}</div>
                <div className="grid grid-cols-3 gap-2.5">
                  {selected.photos.map((ph, idx) => (
                    <div
                      key={idx}
                      className="aspect-square rounded-xl bg-gradient-to-br from-[#1b363f] to-[#16191e] border border-[#2A303B] p-2 flex items-end"
                    >
                      <span className="text-[10px] text-[#CBD5E1] leading-tight">{ph}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="text-[10px] font-mono text-[#64748B]">
              {selected.lat.toFixed(2)}° N · {selected.lng.toFixed(2)}° E
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Europe', 'Americas', 'Africa', 'Asia'].map((c) => (
              <button
                key={c}
                onClick={() => setContinent(c)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                  continent === c
                    ? 'bg-[#5EEAD4]/15 border-[#5EEAD4]/55 text-[#5EEAD4]'
                    : 'bg-[#1E2229] border-[#2A303B] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {c === 'All' ? t.travels.allRegions : c}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-56">
            <Icons.Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.travels.searchPlaceholder}
              className="w-full pl-8 pr-3 py-1.5 rounded-full bg-[#1E2229] border border-[#2A303B] text-xs text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-[#5EEAD4]/50"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {filteredDests.map((dest) => (
            <button
              key={dest.id}
              onClick={() => setSelected(dest)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border transition ${
                selected?.id === dest.id
                  ? 'bg-[#5EEAD4]/20 border-[#5EEAD4] text-[#5EEAD4]'
                  : dest.isHome
                  ? 'bg-[#A7F3D0]/10 border-[#A7F3D0]/40 text-[#A7F3D0] hover:border-[#A7F3D0]'
                  : 'bg-[#1E2229] border-[#2A303B] text-[#CBD5E1] hover:border-[#5EEAD4]/40'
              }`}
            >
              <Icons.MapPin className="w-3 h-3 text-[#5EEAD4]" />
              <span>{dest.name[lang]}</span>
            </button>
          ))}
        </div>
        <div className="text-[11px] text-[#64748B] font-mono">{t.travels.sampleNote}</div>
      </div>
    </div>
  );
}

function ContactPage({ lang, initialCategory }) {
  const t = TRANSLATIONS[lang];
  const [category, setCategory] = useState(initialCategory || 'general');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (initialCategory) setCategory(initialCategory);
  }, [initialCategory]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="max-w-4xl mx-auto px-6 pt-28 pb-20 space-y-10">
      <div className="space-y-2 text-center max-w-xl mx-auto">
        <h1 className="text-3xl font-semibold text-[#F1F5F9] tracking-tight">{t.contact.title}</h1>
        <p className="text-sm text-[#94A3B8]">{t.contact.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-8 p-6 sm:p-8 rounded-3xl bg-[#1E2229] border border-[#2A303B]">
          {submitted ? (
            <div className="py-12 text-center space-y-4">
              <Icons.CheckCircle2 className="w-12 h-12 text-[#5EEAD4] mx-auto" />
              <h2 className="text-xl font-semibold text-[#F1F5F9]">{t.contact.sentTitle}</h2>
              <p className="text-sm text-[#94A3B8] max-w-sm mx-auto">{t.contact.sentText}</p>
              <button
                onClick={() => {
                  setSubmitted(false);
                  setName('');
                  setEmail('');
                  setMessage('');
                }}
                className="mt-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-[#2A303B] text-xs text-[#F1F5F9] transition"
              >
                {t.contact.sendAnother}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-medium text-[#CBD5E1]">{t.contact.categoryLabel}</label>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(t.contact.categories).map(([key, label]) => (
                    <button
                      type="button"
                      key={key}
                      onClick={() => setCategory(key)}
                      className={`px-3.5 py-2 rounded-full text-xs font-medium border transition ${
                        category === key
                          ? 'bg-[#5EEAD4]/15 border-[#5EEAD4]/60 text-[#5EEAD4]'
                          : 'bg-[#16191E] border-[#2A303B] text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-[#94A3B8]">{t.contact.nameLabel}</label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.contact.namePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#16191E] border border-[#2A303B] focus:border-[#5EEAD4]/60 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-[#94A3B8]">{t.contact.emailLabel}</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.contact.emailPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#16191E] border border-[#2A303B] focus:border-[#5EEAD4]/60 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[#94A3B8]">{t.contact.messageLabel}</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t.contact.messagePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#16191E] border border-[#2A303B] focus:border-[#5EEAD4]/60 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#5EEAD4] text-[#16191E] font-semibold text-sm hover:bg-[#2DD4BF] transition"
              >
                <Icons.Send className="w-4 h-4" />
                <span>{t.contact.sendBtn}</span>
              </button>
            </form>
          )}
        </div>

        <div className="md:col-span-4 p-6 rounded-3xl bg-[#1E2229] border border-[#2A303B] flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-[#F1F5F9]">{t.contact.directTitle}</h2>
            <div className="space-y-2.5 text-xs">
              <a
                href="mailto:hello@joelsanto.ch"
                className="flex items-center gap-3 p-3 rounded-xl bg-[#16191E] border border-[#2A303B] hover:border-[#5EEAD4]/40 text-[#CBD5E1] transition"
              >
                <Icons.Mail className="w-4 h-4 text-[#5EEAD4]" />
                <span>hello@joelsanto.ch</span>
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 p-3 rounded-xl bg-[#16191E] border border-[#2A303B] hover:border-[#5EEAD4]/40 text-[#CBD5E1] transition"
              >
                <Icons.Github className="w-4 h-4 text-[#5EEAD4]" />
                <span>GitHub</span>
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 p-3 rounded-xl bg-[#16191E] border border-[#2A303B] hover:border-[#5EEAD4]/40 text-[#CBD5E1] transition"
              >
                <Icons.Linkedin className="w-4 h-4 text-[#5EEAD4]" />
                <span>LinkedIn</span>
              </a>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#94A3B8] pt-4 border-t border-[#2A303B]">
            <Icons.MapPin className="w-3.5 h-3.5 text-[#5EEAD4]" />
            <span>{t.contact.basedIn}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   12. ERROR BOUNDARY & MAIN APPLICATION SHELL
   ============================================================================ */

class PortfolioErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#16191E] text-[#F1F5F9] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#1E2229] border border-[#2A303B] p-6 space-y-3">
            <h2 className="text-base font-semibold text-[#5EEAD4]">Something went wrong</h2>
            <p className="text-xs text-[#94A3B8] font-mono break-words">{this.state.message}</p>
            <button
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 rounded-xl bg-[#5EEAD4] text-[#16191E] text-xs font-semibold"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function PortfolioApp() {
  const [lang, setLang] = useState('en');
  const [page, setPage] = useState('home');
  const [is3DMode, setIs3DMode] = useState(false);
  const [cameFrom3D, setCameFrom3D] = useState(false);
  const [contactPreset, setContactPreset] = useState('general');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarPinned, setSidebarPinned] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [showImpressum, setShowImpressum] = useState(false);
  const [showCV, setShowCV] = useState(false);

  const t = TRANSLATIONS[lang];

  const navigateTo = useCallback((target, preset = null) => {
    if (target === '3dpark') {
      setIs3DMode(true);
      setCameFrom3D(false);
      return;
    }
    if (preset) setContactPreset(preset);
    setIs3DMode(false);
    setPage(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const enterFrom3D = useCallback((target) => {
    setCameFrom3D(true);
    setIs3DMode(false);
    setPage(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen bg-[#16191E] text-[#F1F5F9] font-sans selection:bg-[#5EEAD4]/25 selection:text-[#5EEAD4] flex flex-col">
      {!is3DMode && page === 'home' && <AmbientBackdrop />}

      <LeftSidebar
        open={sidebarOpen}
        pinned={sidebarPinned}
        setPinned={setSidebarPinned}
        onClose={() => {
          setSidebarOpen(false);
          setSidebarPinned(false);
        }}
        lang={lang}
        setLang={setLang}
        page={page}
        is3DMode={is3DMode}
        onNavigate={navigateTo}
        onToggle3D={() => {
          setIs3DMode((p) => !p);
          setCameFrom3D(false);
        }}
        onOpenAI={() => setAiOpen(true)}
        onOpenImpressum={() => setShowImpressum(true)}
      />

      <header
        className={`fixed top-0 right-0 z-30 h-16 px-4 sm:px-8 flex items-center justify-between bg-[#16191E]/75 backdrop-blur-xl border-b border-[#2A303B]/70 transition-all duration-300 ${
          sidebarOpen && sidebarPinned ? 'lg:left-72 left-0' : 'left-0'
        }`}
      >
        <button
          onClick={() => setSidebarOpen((o) => !o)}
          title={t.nav.openMenu}
          className="group flex items-center gap-2.5 pr-2.5 py-1 rounded-2xl hover:bg-[#1E2229] border border-transparent hover:border-[#2A303B] transition"
        >
          <JSLogo size={36} className="group-hover:drop-shadow-[0_0_10px_rgba(94,234,212,0.35)] transition" />
          <div className="flex items-center gap-1 text-[#94A3B8] group-hover:text-[#5EEAD4] transition">
            <Icons.PanelLeft className="w-3.5 h-3.5" />
            <Icons.ChevronRight className={`w-3.5 h-3.5 transition-transform ${sidebarOpen ? 'rotate-180' : ''}`} />
          </div>
        </button>

        {!is3DMode && page !== 'home' && (
          <div className="hidden sm:flex items-center gap-2 text-xs text-[#94A3B8]">
            <button onClick={() => setPage('home')} className="hover:text-[#5EEAD4] transition flex items-center gap-1">
              <Icons.ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.nav.backHome}</span>
            </button>
            <span className="text-white/20">/</span>
            <span className="text-[#F1F5F9] font-medium">{t.nav[page]}</span>
          </div>
        )}

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              setIs3DMode((prev) => !prev);
              setCameFrom3D(false);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition ${
              is3DMode
                ? 'bg-[#5EEAD4] text-[#16191E] border-[#5EEAD4]'
                : 'bg-[#1E2229] text-[#CBD5E1] border-[#2A303B] hover:border-[#5EEAD4]/50 hover:text-[#5EEAD4]'
            }`}
          >
            <Icons.Box className="w-3.5 h-3.5" />
            <span>{is3DMode ? t.nav.mode2d : t.nav.mode3d}</span>
          </button>

          <div className="flex items-center rounded-full bg-[#1E2229] border border-[#2A303B] p-0.5 text-[11px] font-mono">
            {['en', 'de'].map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={`px-2.5 py-1 rounded-full uppercase transition ${
                  lang === l ? 'bg-[#5EEAD4]/20 text-[#5EEAD4]' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className={`flex-1 transition-all duration-300 ${sidebarOpen && sidebarPinned ? 'lg:pl-72' : ''}`}>
        {is3DMode ? (
          <ThreeParkExplorer lang={lang} onEnterPage={enterFrom3D} onExit3D={() => setIs3DMode(false)} />
        ) : (
          <>
            {page === 'home' && (
              <HomePage lang={lang} onNavigate={navigateTo} onEnable3D={() => setIs3DMode(true)} />
            )}
            {page === 'employers' && (
              <EmployersPage
                lang={lang}
                onContactEmployer={() => navigateTo('contact', 'employer')}
                onOpenCV={() => setShowCV(true)}
              />
            )}
            {page === 'photography' && (
              <PhotographyPage lang={lang} onBookShoot={() => navigateTo('contact', 'photo')} />
            )}
            {page === 'projects' && <ProjectsPage lang={lang} />}
            {page === 'travels' && <TravelsPage lang={lang} />}
            {page === 'contact' && <ContactPage lang={lang} initialCategory={contactPreset} />}
          </>
        )}
      </main>

      {!is3DMode && cameFrom3D && (
        <button
          onClick={() => setIs3DMode(true)}
          className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1E2229]/90 backdrop-blur-md border border-[#5EEAD4]/50 text-xs font-medium text-[#5EEAD4] shadow-xl hover:bg-[#5EEAD4]/15 transition"
        >
          <Icons.Box className="w-3.5 h-3.5" />
          <span>{t.nav.returnPark}</span>
        </button>
      )}

      {!is3DMode && (
        <footer
          className={`border-t border-[#2A303B]/70 bg-[#16191E]/85 py-6 px-6 transition-all duration-300 ${
            sidebarOpen && sidebarPinned ? 'lg:pl-72' : ''
          }`}
        >
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
            <span>{t.footer.rights}</span>
            <div className="flex items-center gap-5">
              <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-[#5EEAD4] transition">
                GitHub
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="hover:text-[#5EEAD4] transition">
                LinkedIn
              </a>
              <button onClick={() => navigateTo('contact', 'general')} className="hover:text-[#5EEAD4] transition">
                Email
              </button>
              <button onClick={() => setShowImpressum(true)} className="hover:text-[#5EEAD4] transition">
                {t.footer.impressum}
              </button>
            </div>
          </div>
        </footer>
      )}

      <AIConcierge lang={lang} onNavigate={navigateTo} open={aiOpen} setOpen={setAiOpen} />

      {showImpressum && (
        <div
          onClick={() => setShowImpressum(false)}
          className="fixed inset-0 z-50 bg-[#0B0D11]/80 backdrop-blur-sm flex items-center justify-center p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#1E2229] border border-[#2A303B] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#F1F5F9]">{t.footer.impressumTitle}</h3>
              <button onClick={() => setShowImpressum(false)} className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F1F5F9]">
                <Icons.X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#CBD5E1] whitespace-pre-line leading-relaxed">{t.footer.impressumBody}</p>
          </div>
        </div>
      )}

      {showCV && (
        <div
          onClick={() => setShowCV(false)}
          className="fixed inset-0 z-50 bg-[#0B0D11]/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl bg-[#1E2229] border border-[#2A303B] p-6 sm:p-8 space-y-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#2A303B] pb-4">
              <h3 className="text-lg font-semibold text-[#F1F5F9]">{t.employers.cvModalTitle}</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5EEAD4] text-[#16191E] text-xs font-semibold hover:bg-[#2DD4BF]"
                >
                  <Icons.Printer className="w-3.5 h-3.5" />
                  <span>{t.employers.printBtn}</span>
                </button>
                <button onClick={() => setShowCV(false)} className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F1F5F9]">
                  <Icons.X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-4 text-xs text-[#CBD5E1]">
              <div>
                <div className="text-base font-semibold text-[#F1F5F9]">Joel Santo</div>
                <div className="text-[#94A3B8]">
                  {t.employers.role} · {t.employers.location}
                </div>
              </div>
              <div className="space-y-2">
                <div className="font-mono uppercase text-[#5EEAD4] text-[11px]">{t.employers.eduTitle}</div>
                {EMPLOYER_DATA.education.map((e, i) => (
                  <div key={i}>
                    <span className="font-semibold text-[#F1F5F9]">{e.institution}</span> — {e.degree[lang]} ({e.period})
                  </div>
                ))}
              </div>
              <div className="space-y-1">
                <div className="font-mono uppercase text-[#5EEAD4] text-[11px]">{t.employers.skillsTitle}</div>
                <p>{EMPLOYER_DATA.skills.flatMap((g) => g.items).join(' · ')}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <PortfolioErrorBoundary>
      <PortfolioApp />
    </PortfolioErrorBoundary>
  );
}