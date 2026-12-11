// GENERATED FILE — do not edit by hand.
//
// Source: imagination-applied repo, site/src/lib/blocks.ts
// Regenerate with: npm run emit:blocks   (in that repo)
//
// These blocks are the editable surface of imaginationapplied.ai. They appear
// in the Site Content admin tab like any other block. Publishing one fires the
// Cloudflare deploy hook, which rebuilds that site with the new copy.
//
// The `ia.*` namespace keeps them from colliding with joshpenzell.com's own
// blocks in the shared site_content table.

import type { SiteContentBlockDef } from "./site-content-registry";

export const IMAGINATION_APPLIED_BLOCKS: SiteContentBlockDef[] = [
  {
    "blockId": "ia.seo.home.artistic-intelligence.v2",
    "type": "seo",
    "page": "Imagination Applied — SEO",
    "label": "Home page SEO",
    "defaultValue": {
      "title": "Imagination Applied | AI Change, Keynotes & Advisory",
      "description": "Turn AI's possibilities into useful work with Josh Penzell through keynotes, focused change engagements, and ongoing advisory and coaching."
    }
  },
  {
    "blockId": "ia.seo.how-we-work.v2",
    "type": "seo",
    "page": "Imagination Applied — SEO",
    "label": "How we work SEO",
    "defaultValue": {
      "title": "How we work",
      "description": "TheaterThink is our rehearsal-based practice: direct the work, cast the ensemble, rehearse before the stakes are irreversible. Direct, Cast, Rehearse, Interpret."
    }
  },
  {
    "blockId": "ia.seo.keynotes.v2",
    "type": "seo",
    "page": "Imagination Applied — SEO",
    "label": "Keynotes and workshops SEO",
    "defaultValue": {
      "title": "Keynotes and workshops",
      "description": "Josh-led keynotes and rehearsal-based workshops on Artistic Intelligence, creativity, leadership, and the age of AI."
    }
  },
  {
    "blockId": "ia.seo.advisory.v2",
    "type": "seo",
    "page": "Imagination Applied — SEO",
    "label": "Ongoing advisory and coaching SEO",
    "defaultValue": {
      "title": "Ongoing AI Advisory and Coaching",
      "description": "Work with Josh Penzell as a continuing thinking partner for AI decisions, leadership, and change. Regular conversations, review of real work, and agreed access."
    }
  },
  {
    "blockId": "ia.seo.consulting.v2",
    "type": "seo",
    "page": "Imagination Applied — SEO",
    "label": "Transformation consulting SEO",
    "defaultValue": {
      "title": "The Rehearsal Room",
      "description": "Kickstart a meaningful change with sponsor preparation, a working session using your material, and follow-up after a real attempt."
    }
  },
  {
    "blockId": "ia.seo.about.v2",
    "type": "seo",
    "page": "Imagination Applied — SEO",
    "label": "About SEO",
    "defaultValue": {
      "title": "About",
      "description": "Imagination Applied brings Artistic Intelligence into organizations through keynotes, focused change engagements, and ongoing advisory and coaching."
    }
  },
  {
    "blockId": "ia.seo.publications",
    "type": "seo",
    "page": "Imagination Applied — SEO",
    "label": "Research index SEO",
    "defaultValue": {
      "title": "Research",
      "description": "Open research from Imagination Applied, with traceable claims, stated limitations, reproducible analysis, and released checksums."
    }
  },
  {
    "blockId": "ia.seo.contact.v2",
    "type": "seo",
    "page": "Imagination Applied — SEO",
    "label": "Contact SEO",
    "defaultValue": {
      "title": "Contact",
      "description": "Discuss your work with Josh Penzell: keynotes and interactive workshops, focused working engagements, and ongoing advisory and coaching."
    }
  },
  {
    "blockId": "ia.home.hero.headline.v2",
    "type": "text",
    "page": "Imagination Applied — Home",
    "label": "Hero headline (the final word renders in orange)",
    "defaultValue": "Turn AI's possibilities into useful work, with imagination and judgment."
  },
  {
    "blockId": "ia.home.hero.lede.v3",
    "type": "text",
    "page": "Imagination Applied — Home",
    "label": "Hero supporting line",
    "defaultValue": "Bring us a piece of work your team needs to improve. It might be a proposal everyone handles differently, a decision about where to use AI, or an online course that needs a practice exercise. We work through an example with the people responsible and help them decide what to try next."
  },
  {
    "blockId": "ia.home.tension.heading",
    "type": "text",
    "page": "Imagination Applied — Home",
    "label": "Tension section heading",
    "defaultValue": "Possibility is abundant. Direction is not."
  },
  {
    "blockId": "ia.home.tension.body",
    "type": "richtext",
    "page": "Imagination Applied — Home",
    "label": "Tension section body (HTML)",
    "defaultValue": "<p>Organizations are surrounded by possibility and starved for direction. They can generate more options, more content, and more analysis than ever. But output does not produce shared meaning, good judgment, or movement.</p><p>This is true in innovation, learning, strategy, culture, and change. AI accelerates it: a model can produce a beautiful answer to a question nobody meant to ask.</p><p>The decision—what is worth making—lives in interpretation. In the point of view you bring, the ensemble you compose, and what you learn when the idea finally has to move.</p>"
  },
  {
    "blockId": "ia.home.research.blurb",
    "type": "text",
    "page": "Imagination Applied — Home",
    "label": "Research section blurb",
    "defaultValue": "Advice about AI adoption is cheap. We test ours, publish the code and the checksums, and state the limitations in the body of the work rather than in a footnote."
  },
  {
    "blockId": "ia.doors.items.v2",
    "type": "list",
    "page": "Imagination Applied — Ways to work together",
    "label": "The three independent ways to work together",
    "itemTitleKey": "title",
    "itemFields": [
      {
        "key": "title",
        "label": "Title",
        "type": "text"
      },
      {
        "key": "href",
        "label": "Page path",
        "type": "url"
      },
      {
        "key": "for",
        "label": "Who it is for",
        "type": "textarea"
      },
      {
        "key": "outcome",
        "label": "Outcome",
        "type": "textarea"
      },
      {
        "key": "cta",
        "label": "Link label",
        "type": "text",
        "optional": true
      }
    ],
    "defaultValue": [
      {
        "href": "/keynotes-and-workshops/",
        "title": "Keynotes and interactive workshops",
        "for": "Open up what's possible. Give your audience a new way to understand AI and a practical opportunity to use their own judgment. Relevant examples and live exploration connect the ideas to their work.",
        "outcome": "Relevant possibilities, shared language, participation, and a useful next step.",
        "cta": "Bring Josh to your stage"
      },
      {
        "href": "/rehearsal-room/",
        "title": "Focused working engagements",
        "for": "Kickstart a meaningful change. Choose where AI could make a useful difference and get a real attempt underway. We prepare with your sponsor, work with your team's material, and follow up after you try the approach.",
        "outcome": "An agreed priority, a worked example or approach, clear responsibilities, and review after an actual attempt.",
        "cta": "Explore a focused engagement"
      },
      {
        "href": "/executive-advisory/",
        "title": "Ongoing advisory and coaching",
        "for": "Keep moving with an advisor who knows your work. Bring the decisions and difficulties that emerge as you put AI to work. Regular conversations, review of actual work, and agreed access between meetings give you a continuing thinking partner.",
        "outcome": "Regular working conversations, review of real work, coaching, and agreed access between meetings.",
        "cta": "Explore ongoing advisory"
      }
    ]
  },
  {
    "blockId": "ia.global.description.v2",
    "type": "text",
    "page": "Imagination Applied — Global",
    "label": "Company description (footer, meta, JSON-LD)",
    "defaultValue": "Imagination Applied helps leaders and teams turn AI's possibilities into useful work, with imagination and judgment."
  },
  {
    "blockId": "ia.global.contactEmail",
    "type": "text",
    "page": "Imagination Applied — Global",
    "label": "Contact email address",
    "defaultValue": "josh@imaginationapplied.ai"
  }
];
