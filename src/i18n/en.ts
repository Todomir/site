import { author } from "@/lib/site";
import type { UiDictionary } from "./dictionary";
import { formatYears } from "./experience";

const rawYears = formatYears("en");
const years = rawYears.charAt(0).toUpperCase() + rawYears.slice(1);

export const en = {
  chrome: {
    nav: {
      home: "Home",
      about: "About",
      projects: "Projects",
      blog: "Blog",
      primary: "Primary",
    },
    settings: "Settings",
    closeSettings: "Close settings",
    language: "Language",
    schemeToggle: "Dark theme",
    switchToDark: "Switch to dark theme",
    switchToLight: "Switch to light theme",
    soundEffects: "Sound effects",
    mute: "Mute sounds",
    unmute: "Unmute sounds",
    switchLocale: "Change language",
    localeName: {
      en: "English",
      "pt-BR": "Português",
    },
    opensNewTab: "(opens in a new tab)",
    present: "Present",
    photoStack: {
      roleDescription: "photo stack",
      browse: "Browse photos",
      previous: "Previous photo",
      next: "Next photo",
      keys: "Left and right arrows switch photos.",
      position: "{current} of {total}",
    },
    notFound: {
      title: "Oh no! Page not found!",
      description:
        "It seems that the page you are looking for does not exist or has been moved. If you think this is an error, please contact me.",
      home: "Back to home",
    },
  },
  home: {
    title: "Abner Rodrigues, Front-end Engineer",
    metaDescription:
      "Abner Rodrigues builds fast, tactile interfaces for ad platforms and storefronts. Explore his projects and writing on web performance, motion and accessibility.",
    heading: "I build interfaces people actually feel.",
    beforeDecorated: `${years} years turning design files into`,
    fast: "fast,",
    tactile: "tactile",
    afterDecorated:
      "front-end applications. For ad platforms, storefronts and small studios.",
    cta: "Get in touch",
  },
  about: {
    title: "About Abner Rodrigues",
    metaDescription:
      "How Abner Rodrigues went from a Java graduation project to building web interfaces with React and working as a front-end engineer at Topsort.",
    heading: "I almost quit before I learned the web.",
    lede: "I'm Abner, a front-end engineer at Topsort. I enjoy building for the web, and that wasn't always true.",
    meAlt: author,
    originHeading: "How I got here",
    p1: `At 13 I started a technical course at the Federal Institute of Bahia (<abbr title="Federal Institute of Bahia">IFBA</abbr>), which meant I was writing code years before I knew whether I liked it.`,
    p2: {
      beforeJsp:
        "By 2018 I had one project left to graduate: a web app for students to teach each other. If you understood trigonometry, I could book an hour with you, go through it together, and leave a review afterwards. I loved the idea and hated building it. I wrote it in Java with",
      jsp: "JSP",
      jspTooltip:
        "JavaServer Pages. HTML templates with Java code mixed right in.",
      afterJsp:
        "and spent over a year on it. I can't overstate how much I <em>hate</em> JSP. Fighting it nearly made me quit programming altogether.",
    },
    p3: "Then I started over. Same app, this time in React and Node.js, and four months later it was done. For the first time in a long while, I liked what I had made. Somewhere in those four months, websites stopped being homework.",
    earlyAlt:
      "Abner Rodrigues, years earlier, sitting on a cliff edge above a valley",
    earlyCaption: "Me, around then.",
    p4: `For a few years after that I worked solo, teaching myself, taking freelance jobs, and making every call without a second opinion. Then I got into the Federal University of Bahia (<abbr title="Federal University of Bahia">UFBA</abbr>) and joined InfoJr, and suddenly I had teammates. People read my code and disagreed about the stack. I hadn't realized how much I was missing that until I had it.`,
    p5: "I ended up leading there, which mostly meant teaching: reviewing someone's first pull request, sitting with a new member until it clicked, choosing the stack we'd all have to live with, and explaining why. I became a better engineer by the end of it. Years earlier I had built an app so students could teach each other; at InfoJr I found out I wanted to be on both sides of that.",
    infoJrCaption: "Us, around then.",
    infoJrAlt1:
      "Abner Rodrigues with the InfoJr UFBA team on a lawn, in matching shirts around a cake",
    infoJrAlt2:
      "Abner Rodrigues with three InfoJr teammates on a lawn, arms around each other",
    p6: `InfoJr was volunteer work and mostly marketing pages, where I was already the one teaching. My career really took shape at <a href="https://www.kmee.com.br" target="_blank" rel="noopener noreferrer">KMEE<span class="sr-only"> (opens in a new tab)</span></a>, working on paid enterprise projects. Most of the team built UIs with Odoo templates and I was the only front-end developer with a design background, so I owned the interface end to end: designing from scratch and turning ERP screens into web apps. That forced me to grow fast. On a real-time kitchen display for TGI Fridays, I had to ship zero freezes and zero inconsistencies with React mandated, even when better tools existed. I spent much of that project pushing work straight to the DOM until React was almost just a way to use JSX as a template language. Between that work and Astromart, I learned how to scale web apps, sharpened my instinct for performance, and started feeling genuinely proud of how I solved hard problems.`,
    p7: `Around then I left UFBA. I was in computer science, and the curriculum no longer matched what I wanted or what I was already shipping every week. By then I was only part-time at KMEE, so I took on a second job in parallel at <a href="https://cleveradvertising.com" target="_blank" rel="noopener noreferrer">Clever Advertising<span class="sr-only"> (opens in a new tab)</span></a>. Both were remote during the pandemic, and I wanted to get good faster than one job would let me (and I needed the cash). That's where I started building design systems. They had a working PHP and Phalcon front-end they wanted to migrate to React while modernizing the UI. There I had to grow past designing individual screens and start thinking in systems. Keeping everything consistent and making the new components easy to use became my main priority.`,
    p8: `Now I work at <a href="https://topsort.com" target="_blank" rel="noopener noreferrer">Topsort<span class="sr-only"> (opens in a new tab)</span></a>, on the auction manager that retailers and marketplaces use to run ads on their own sites. It's still the same job: someone opens a page, and it either feels good or it doesn't.`,
    topsortCaption: "Me and my colleagues at Topsort.",
    topsortAlt1:
      "The Topsort team grouped in front of a Developer Day 2026 backdrop",
    topsortAlt2:
      "Abner Rodrigues with three colleagues at Topsort Developer Day, wearing speaker and staff badges",
    topsortAlt3:
      "Abner Rodrigues with two colleagues at Topsort Developer Day, wearing speaker and staff badges",
    topsortAlt4:
      "Abner Rodrigues posing with a thumbs up with a colleague at Topsort Developer Day 2025",
    closeLead: `${years} years in,`,
    closeEm: "I'm still building on the web.",
    closeBody: "Working on a site or web app? I'd like to hear about it.",
    cta: "Send me a message",
  },
  blog: {
    title: "Front-end engineering blog by Abner Rodrigues",
    metaDescription:
      "Abner Rodrigues writes about front-end engineering, from accessible web animation and UI components to building with Astro and Qwik.",
    intro:
      "Notes on interface craft, mostly written to stop myself forgetting. I'll post here occasionally.",
    back: "Back to blog",
  },
  projects: {
    title: "Front-end work and projects by Abner Rodrigues",
    metaDescription:
      "Explore Abner Rodrigues’s front-end work at Topsort and projects including Agradinho, Astromart and Leonardo Nutrition.",
    heading: "Work & projects",
    intro:
      "Full-time product work, plus freelance builds for storefronts and small studios.",
    workHeading: "Work",
    projectsHeading: "Projects",
  },
} as const satisfies UiDictionary;
