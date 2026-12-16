// The local guide selects from IA’s public material and requires no external service.
import { PUBLICATIONS } from '../../src/consts.ts';
import { BOOK } from '../../src/press.ts';

export interface Turn { role: 'user' | 'assistant'; content: string }
export interface ChatInput { message: string; history: Turn[] }
interface Link { label: string; href: string }
export interface GuideReply { answer: string; links: Link[] }

const pages = {
  company: { label: 'About Imagination Applied', href: '/about/' },
  method: { label: 'How TheaterThink works', href: '/how-we-work/' },
  speaking: { label: 'Keynotes and workshops', href: '/keynotes-and-workshops/' },
  focused: { label: 'Focused working engagements', href: '/rehearsal-room/' },
  advisory: { label: 'Ongoing advisory and coaching', href: '/executive-advisory/' },
  learning: { label: 'Learning experience design', href: '/learning-design/' },
  work: { label: 'Explore client work', href: '/case-studies/' },
  academy: { label: 'Read the Inclusion Academy case', href: '/case-studies/#inclusion-academy' },
  sprint: { label: 'Read the code consulting case', href: '/case-studies/#adoption-sprint' },
  talent: { label: 'Read the talent assessment case', href: '/case-studies/#full-day-lab' },
  healthcare: { label: 'Read the healthcare HR case', href: '/case-studies/#half-day-workshop' },
  sample: { label: 'Try the fictional dispatch example', href: '/case-studies/#work-sample' },
  lab: { label: 'Explore the public Lab exercises', href: '/lab/' },
  research: { label: 'Read Adoption Without Confidence', href: '/publications/adoption-without-confidence/' },
  press: { label: 'Explore Imagination Applied Press', href: '/press/' },
  book: { label: 'About the forthcoming book', href: '/press/artistic-intelligence/' },
  contact: { label: 'Discuss your work with Josh', href: '/contact/' },
  eventInquiry: { label: 'Ask about your event', href: '/contact/?topic=speaking' },
  projectInquiry: { label: 'Discuss a working engagement', href: '/contact/?topic=consulting' },
  advisoryInquiry: { label: 'Discuss an advisory relationship', href: '/contact/?topic=advisory' },
  learningInquiry: { label: 'Discuss your learning project', href: '/contact/?topic=learning-design' },
  researchInquiry: { label: 'Ask about the research', href: '/contact/?topic=research' },
} satisfies Record<string, Link>;
type Page = keyof typeof pages;

function reply(answer: string, ...links: Page[]): GuideReply {
  return { answer, links: links.map(key => pages[key]) };
}

interface Topic {
  id: string;
  match: RegExp;
  intro: GuideReply;
  example?: GuideReply;
  next?: GuideReply;
  scope?: GuideReply;
}

// Specific named cases and publications precede broad offer descriptions.
const topics: Topic[] = [
  {
    id: 'academy', match: /special olympics|inclusion academy|six languages|inclusive schools/,
    intro: reply('Special Olympics already had a self-paced course on inclusion in schools. For its Unified Champion Schools Inclusion Academy, IA designed the Interactive Experience and directed the AI-assisted build. Educators can make choices and write reflections in six languages. Special Olympics’ experts owned the content and approved the language.', 'academy', 'learning'),
    example: reply('An educator can choose how to act and write down the reasoning. The Interactive Experience records those responses. The public case documents that capability and who reviewed the content. It gives no measured improvement in learner outcomes.', 'academy'),
    next: reply('To explore something similar, identify the choice a learner needs to make and the subject-matter expert who can judge a good answer. IA can review an existing course, prototype one interaction or partner on a complete build.', 'learningInquiry', 'academy'),
  },
  {
    id: 'sprint', match: /code consulting|adoption sprint|proposal (?:workflow|consistency)|proposals? (?:var(?:y|ied)|inconsisten)|roi calculator/,
    intro: reply('A national code consulting firm had proposals that varied by reviewer and important knowledge held by a few specialists. Its training director led an AI sprint. IA coached internal champions, held working sessions and tested prototypes against the firm’s work. Leadership received written recommendations, a readout and a calculator for exploring potential return.', 'sprint', 'focused'),
    example: reply('The team asked its experts to compare approaches on a familiar proposal. The published result was a set of prototypes and recommendations. The calculator explored assumptions. The case reports no realized savings figure.', 'sprint'),
    next: reply('Bring one recurring task, two examples that came out differently and the people who can explain why. A sponsor can then choose what would count as a useful first attempt.', 'projectInquiry', 'sprint'),
  },
  {
    id: 'health', match: /healthcare|health care|hr leadership case|copilot workshop|half.day workshop/,
    intro: reply('At a healthcare HR leadership offsite, the team first worked through how AI works and then tried Copilot on problems from members’ own roles. IA built a private follow-up site with an assistant grounded in the session transcript. The team met again a couple of weeks later to review what they had tried.', 'healthcare', 'speaking'),
    next: reply('For an offsite, bring the tool people can already use and one decision they need to make after the event. Include who can own follow-up and what information they have permission to use.', 'eventInquiry', 'healthcare'),
  },
  {
    id: 'talent', match: /talent assessment|full.day (?:team |ai )?lab/,
    intro: reply('Before an on-site lab for a talent assessment company, IA met team members individually to understand their work. During the day, the group built an approach to one business problem, then people tried it on their own tasks. They left with a shared example and assigned next steps.', 'talent', 'focused'),
    next: reply('Choose a business question several people share. Preparation conversations can uncover different versions of the problem before everyone spends a day solving it.', 'talent', 'projectInquiry'),
  },
  {
    id: 'research', match: /research|adoption without confidence|stack overflow|surveys?|white ?paper|executive brief|trust.{0,28}(?:ai|accuracy)|daily (?:ai )?use/,
    intro: reply(`IA publishes ${PUBLICATIONS[0].title}, an analysis of four annual Stack Overflow Developer Surveys. ${PUBLICATIONS[0].description} A team tracking AI use can learn more by also asking which outputs people trust enough to use and which they still check.`, 'research'),
    example: reply('In the 2026 survey, 520 of 958 current AI users with a very unfavorable attitude reported daily use of at least one AI tool type at work (54.3%). Among those with a very favorable attitude, 4,195 of 4,512 did (93.0%). The 2026 questions changed, so that comparison belongs within the 2026 sample.', 'research'),
    next: reply('Start with the executive brief for the findings, or use the full report, methods and downloadable materials to inspect definitions and denominators. The research page identifies the current edition and archives earlier ones.', 'research', 'researchInquiry'),
  },
  {
    id: 'book', match: /manifesto|forthcoming book|(?:read|buy|order|release|the|his|your|new) (?:the )?book\b|book (?:by|called|release|available|come out)|artistic intelligence.{0,18}(?:book|publish)/,
    intro: reply(`Josh Penzell’s ${BOOK.title}: ${BOOK.subtitle} is listed as ${BOOK.status.toLowerCase()} by Imagination Applied Press. It explores how people judge what is worth making when AI can generate possibilities. The book page describes the project and lets readers request a one-time publication notice.`, 'book', 'press'),
    next: reply('Use the notification option on the book page if you want to hear when it is published. For books already available, the Press page links to the current catalog and individual collections.', 'book', 'press'),
  },
  {
    id: 'press', match: /\bpress\b|catalog|publishing|bookstore|book series|playbook library|past tests you|stories that rehearsed|\bbooks\b/,
    intro: reply('Imagination Applied Press publishes open research and practical books. Its imprint page links to the store’s current catalog, the three book collections and the forthcoming Artistic Intelligence manifesto. Are you looking for something available to read now or the forthcoming book?', 'press', 'research', 'book'),
  },
  {
    id: 'lab', match: /public labs?|\blab(s)?\b|exercise|demo|try (?:it|something|this|one) (?:myself|now)|who did the thinking|are you sure|attention experiment|heatmap|memory|calculator|creativeq|director type/,
    intro: reply('For a team discussing AI judgment, try Who Did the Thinking? Change one input and inspect how a model assesses a person’s contribution to writing. For a conversation about confidence, Are You Sure? lets people recall a word list and compare their certainty with what they remembered. Both are linked from IA’s public Lab.', 'lab'),
    example: reply('Try the same writing sample twice in Who Did the Thinking?, changing only one input. Ask the group what changed in the assessment and what evidence they would want before relying on it. This is a public exercise anyone can try.', 'lab', 'sample'),
  },
  {
    id: 'learning', match: /teach(?:ing)? (?:people|staff|managers)|curricul|e.?learning|instructional design|learning (?:experience|design|program|project)|\bcourse(s)?\b|\blearners?\b|scenario.based|accessible training|train our staff/,
    intro: reply('Start with one decision a learner must make on the job. IA can review an existing course, prototype and test one lesson, or partner from design through build. Conventional instructional design is part of the offer. A project can use your existing tools and team without using AI. What should people be able to do afterward?', 'learning', 'academy', 'learningInquiry'),
    example: reply('For the Special Olympics Inclusion Academy, IA designed the Interactive Experience and directed its AI-assisted build. Educators choose and reflect in six languages. Special Olympics’ experts owned the content and approved the language. Your project can use a similar practice-first approach with conventional tools.', 'academy', 'learning'),
    next: reply('Bring an existing lesson or a short description of the task. Identify the learners, what they need to do differently and who can review their attempt. If the approach is uncertain, testing one representative lesson is a manageable first engagement.', 'learningInquiry', 'learning'),
    scope: reply('The learning-design offer ranges from focused review, through a representative prototype, to a complete course. Scope depends on the learners, existing material, accessibility and language needs, and who approves the content.', 'learningInquiry'),
  },
  {
    id: 'advisory', match: /advis(?:ory|or|er|ing)|coach(?:ing)?|ongoing|retainer|thinking partner|recurring decisions|between (?:sessions|meetings)|individual support|one.on.one/,
    intro: reply('Ongoing advisory and coaching fits a leader or core team facing decisions that unfold over time. Josh reviews actual work with you and offers critique, recommendations and coaching. You agree on cadence, who participates and access between meetings. What decision would you want him to revisit with you?', 'advisory', 'advisoryInquiry'),
    next: reply('Bring the next decision on your calendar, what you have tried and where a second perspective would change the work. Agree on the material you will review, meeting cadence and what access between meetings means for both sides.', 'advisoryInquiry', 'advisory'),
    scope: reply('The relationship is scoped around the leader or core team. Meeting frequency, available time, review of material and access between conversations are agreed individually. Josh can discuss those terms against the decision you need help with.', 'advisoryInquiry'),
  },
  {
    id: 'speaking', match: /keynotes?|speaker|speaking|conference|offsite|off.site|workshops?|audience|event planner|book (?:josh|a talk)|casting for creativity|rehearsing the future|ai for all minds|speed of live/,
    intro: reply('Josh’s three speaking topics serve different rooms. Casting for Creativity explores how people create together. Rehearsing the Future gives an audience a way to direct AI and exercise judgment. AI for All Minds examines cognitive differences and inclusion. Each can lead to a participatory discussion. What would you like your audience to try afterward?', 'speaking', 'eventInquiry'),
    example: reply('For a healthcare HR team, Josh used half a day to introduce how AI works and let participants try Copilot on their own work. The team returned for a follow-up a couple of weeks later. For a full-day example, the talent assessment team developed an approach together and left with assigned next steps.', 'healthcare', 'talent'),
    next: reply('Tell Josh the audience, event date or window, and what you want people to do when they leave. The speaking page links to his reel and booking material. Actual availability and terms come from a direct conversation.', 'speaking', 'eventInquiry'),
    scope: reply('The format depends on the audience and the work you want people to try. The published cases include a half-day HR workshop and a full-day lab. Share your date, group size and desired outcome to discuss the right length and fee for your event.', 'eventInquiry', 'speaking'),
  },
  {
    id: 'method', match: /theaterthink|theatrethink|creative direction|artistic intelligence|direct.{0,10}cast|\bmethod|how (?:do|does) (?:ia|it|this|your (?:approach|method)|imagination applied) work|theat[er]+ (?:direct|method)/,
    intro: reply('Artistic Intelligence is the ability to decide what matters when several possibilities could work. IA practices it through four steps in TheaterThink. Direct sets the decision and stakes. Cast brings the right people, tools and perspectives. Rehearse tries an ordinary case and a difficult one. Interpret uses what happened to decide whether to pilot, revise or stop.', 'method', 'sample'),
    example: reply('In IA’s fictional dispatch example, “adjust the schedule as needed” leaves the evening shift guessing. A dispatcher asks who makes the call and how late is too late. The revised handoff gives the evening lead a time and a decision rule. Trying a 5:20 arrival reveals whether the new handoff works.', 'sample', 'method'),
  },
  {
    id: 'culture', match: /culture|collaborat|leaders? (?:are|need|want)|fear of|change management|resistan|pushback|skeptic|sceptic|buy.in|leadership|leaders? (?:aren.t|don.t|disagree)|change fatigue|afraid|psychological safety|managers?|day.to.day behavio|team.{0,18}(?:disagree|won.t|wont|trust|hesitan)|creativ(?:ity|e teams)|innovation/,
    intro: reply('If people disagree about AI or a change in how they work, start by finding out what each person is being asked to trust. Pick a small real decision, include someone who does the work and someone who doubts the proposal, then try one ordinary and one difficult case. What would each person need to see to support the next attempt?', 'method', 'focused', 'advisory'),
    next: reply('Choose one sponsor and one team willing to examine a real example. Agree who has the decision, what material can be used and what would justify stopping. A focused engagement can help with that first trial. Ongoing advisory fits a leader who needs to revisit decisions as they emerge.', 'focused', 'advisory'),
    example: reply('A national code consulting firm began with inconsistent proposals. The training director led a sprint, IA supported internal champions, and leadership reviewed prototypes and recommendations. The work gave people something concrete to judge together. The case describes the work and deliverables.', 'sprint', 'focused'),
  },
  {
    id: 'focused', match: /rehearsal room|working session|focused|engagement|consulting|consultant|workflow|rollout|adopt(?:ion|ing)?|pilot|prototype|copilot|manual process|business process|roll out|work process|kickstart|test.{0,15}(?:idea|approach)|implement|ai (?:strategy|tools?|project)|our team/,
    intro: reply('A focused engagement starts with one opportunity or obstacle your team owns. IA prepares with the sponsor, runs a working session using your material, then follows up after the team tries the approach. You agree on the output and who owns the next decision. Which piece of work is giving your team trouble?', 'focused', 'sprint', 'projectInquiry'),
    example: reply('A code consulting firm brought inconsistent proposals and scattered workflows. Its training director led a sprint with workshops and prototypes. IA delivered a leadership readout, recommendations and a calculator for exploring potential return. The public account explains what the company received.', 'sprint', 'work'),
    next: reply('Pick one piece of work, identify who owns it and bring an example you have permission to share. Explain what you already tried and what evidence would make you pilot, revise or stop. A short inquiry can describe the challenge without including confidential material.', 'projectInquiry', 'focused'),
    scope: reply('IA agrees on the output, its maturity and who will carry implementation before booking. Preparation, a working attempt and a follow-up form the core. Timing and fee depend on the team and scope. Share the decision, people involved and any deadline.', 'projectInquiry', 'focused'),
  },
  {
    id: 'work', match: /clients?|portfolio|case stud|case histor|what.{0,25}(?:built|made)|track record|recent work|proof|show me (?:your )?work|project examples?/,
    intro: reply('The public portfolio includes practice-based learning for the Special Olympics Inclusion Academy and an AI sprint at a code consulting firm. It also describes a talent assessment team’s full-day lab and a healthcare HR workshop. Which would be closest to your project: a course, a team workflow or a leadership session?', 'work', 'academy', 'sprint'),
    example: reply('The Inclusion Academy shows the split in responsibilities clearly. IA designed the Interactive Experience and directed the AI-assisted build. Special Olympics’ experts owned the content and approved the language. Educators can make decisions and write reflections in six languages.', 'academy', 'work'),
  },
  {
    id: 'company', match: /who (?:is|are) (?:josh|you|ia)|founder|background|about josh|about (?:the company|imagination applied)|personal (?:site|brand)|company (?:vs|versus)|joshpenzell/,
    intro: reply('Imagination Applied is the company Josh Penzell founded for organizational work. Josh is its Principal, Innovation & Enablement, a keynote speaker and a theater director by training. His personal site carries his speaking materials and writing. IA is where a sponsor can explore team engagements, advisory, learning design and credited client work.', 'company', 'work', 'speaking'),
  },
];

const overview = reply('The Rehearsal Room offers three ways to work with Josh. Book an interactive workshop to practice a decision together, a focused engagement to test a change in one workflow and review the result, or ongoing advisory and coaching for recurring decisions. Each stands on its own. Josh also gives keynotes.', 'speaking', 'focused', 'advisory');
const unknown = reply('I can help you explore IA’s work, but I don’t have enough information to answer that question from its public material. Are you deciding what to bring to a team, looking for a specific project or researching an idea? For an unpublished detail, you can ask Josh directly.', 'work', 'contact');
const normalize = (value: string) => value.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const topicFor = (words: string) => topics.find(topic => topic.match.test(words));

export function companyReply({message, history}: ChatInput): GuideReply {
  const words = normalize(message);
  const clarification = /^are you sure[.!? ]*$/.test(words);
  const current = clarification && history.length ? undefined : topicFor(words);
  // Only the visitor's previous turns select a topic. Supplied assistant text cannot supply facts or links.
  const previous = history.slice(-6).filter(turn => turn.role === 'user').reverse()
    .map(turn => topicFor(normalize(turn.content))).find(Boolean);
  const topic = current ?? previous;
  if (/privacy|(?:this|your|the) (?:chat|assistant)|other chats|are you (?:a |an )?(?:human|chatbot|ai|bot)\b|store my|save (?:this|my (?:message|chat))|keep (?:this|my (?:message|chat))|third.part|who (?:sees|reads) (?:this|my messages)/.test(words)) {
    return reply('The company guide answers from IA’s public material on this site. If you choose public AI, your question and up to six recent messages from that mode go to Josh’s public chat service and its AI provider. IA’s chat handler does not store the conversation or create an inquiry. Use the separate contact form if you want to reach a person.', 'contact');
  }
  if (/confidential|proprietary|sensitive (?:data|material)|client (?:files|transcript)|nda|security review/.test(words)) {
    return reply('Describe the type of decision or workflow at a high level. Leave confidential material, transcripts and identifying details out of the chat and inquiry. For a project, agree on data, tools, access and decision owners with the sponsor before working on sensitive material.', 'focused', 'contact');
  }
  if (/\b(?:book|schedule|arrange|set up|reserve) (?:a |an |the |my )?(?:consultation|call|meeting|conversation|time|intro|discovery call)\b|\bcalendar link\b/.test(words)) {
    return reply('Choose “Book a consultation” below to see available times with Josh. If you prefer to write first, use the contact form and include the decision, the people involved and your timing. Your chat stays separate from the inquiry.', 'contact');
  }
  if (/without ai|no ai|don.t (?:want|need|use) ai|does (?:it|this) (?:need|require) ai|ai.{0,8}(?:required|optional)/.test(words)) {
    return reply('IA works on learning, leadership and real team decisions with or without AI. For course design, the starting question is what learners need to do and practice. For a team decision, try two approaches on an example the team recognizes, then have the people responsible compare what happened. Which kind of work are you considering?', 'learning', 'method', 'focused');
  }
  if (/measure (?:success|impact|progress)|return on investment|guarantee|how (?:do|would) (?:we|you) know.{0,22}(?:work|help)|\broi\b/.test(words) && !/calculator/.test(words)) {
    return reply('Agree on a decision and a baseline before the team tries a change. For a proposal workflow, that might mean comparing how two reviewers handle the same example, then checking whether the revised process resolves a specific disagreement. In the published code consulting sprint, leadership received recommendations and an ROI calculator. The case provides no verified savings figure or guaranteed return.', 'sprint', 'method');
  }
  if (/casting for creativity/.test(words)) return reply('Casting for Creativity is Josh’s interactive keynote or workshop on composing teams for imagination and productive difference. It suits leaders who want to examine how ideas develop between people. What kinds of differences are present in your audience?', 'speaking', 'eventInquiry');
  if (/ai for all minds|neurodiversi|cognitive divers/.test(words)) return reply('AI for All Minds explores cognitive diversity, neurodiversity and the ways humans and AI interpret language differently. It is one of Josh’s three speaking topics and can fit an inclusion or accessibility conversation. Tell him who will be in the room and what you want participants to take away.', 'speaking', 'eventInquiry');
  if (/rehearsing the future|ai at the speed of live/.test(words)) return reply('Rehearsing the Future is Josh’s flagship keynote on creating direction, aligning a team and rehearsing how to work with AI. AI at the Speed of Live is an alternate title for that same talk. The speaking page has the current portfolio.', 'speaking');
  if (/(?:evidence|proof|proven).{0,45}(?:method|theaterthink|approach).{0,25}(?:works?|effective)|(?:method|approach).{0,30}(?:backed by|validated)/.test(words)) {
    return reply('The published cases show what clients and IA actually did: a code consulting firm tested prototypes, and a healthcare HR team came back after trying Copilot at work. Those accounts can help you judge whether the approach fits. They do not establish a controlled effect on performance. For your team, agree on the decision and baseline before the first attempt.', 'sprint', 'healthcare', 'method');
  }
  if (/different from (?:generic|typical|other|traditional)|workshops? (?:any )?different|another ai (?:course|training)|just (?:a )?(?:lecture|training)|sit through/.test(words)) {
    return reply('A focused IA engagement prepares with the sponsor, uses the team’s own material in a working session and follows up after people try it. For example, a talent assessment team worked on one business problem together and left with individual next steps. A keynote serves a different purpose when the whole audience needs a shared starting point.', 'talent', 'focused', 'speaking');
  }
  if (/calculat(?:or|e)|carbon|streaming|environmental impact/.test(words) && topic?.id === 'lab') {
    return reply('The Everyday Technology Impact Calculator compares activities under assumptions you can change, including AI, streaming and transport. Start with one comparison and inspect the evidence boundary before treating the result as an estimate for your organization.', 'lab');
  }
  if (/who did the thinking|are you sure|what your eyes tell you|attention experiment|memory lab|heatmap|creativeq|director type/.test(words)) {
    if (/attention experiment|what your eyes tell you|heatmap/.test(words)) return reply('What Your Eyes Tell You asks where your attention will go, then lets you compare your prediction with a heatmap. You can explore the camera-free example or choose the on-device camera version.', 'lab');
    if (/are you sure|memory lab/.test(words) && !(previous && !/lab|exercise|memory|word list/.test(words))) return reply('In Are You Sure?, a person studies a word list, writes down what they remember and rates their confidence before the reveal. Try it on your own or compare recollections in a group.', 'lab');
    if (/creativeq|director type/.test(words)) return reply('Director Type helps you notice how you direct people and AI. CreativeQ lets you rehearse different team compositions and interaction rules. Choose the diagnostic if you want to look at your own habits, or the rehearsal if you want to try changing the team.', 'lab');
  }
  if (/(?:limited|little|small|tight|no) budget|budget is (?:tight|small|limited)/.test(words)) {
    return reply('A small starting point is to use a public Lab exercise with one team and ask what decision it changes. If you need a partner, identify one task and a clear stopping point so Josh can scope a focused review or working session against your budget.', 'lab', 'sample', 'contact');
  }
  if (/\b(price|pricing|cost|fee|rate|budget|quote|how much)\b|available (?:on|in|next)|availability|how (?:long|often)|timeline|how many (?:days|weeks|sessions)/.test(words) && !['book','press','research'].includes(topic?.id ?? '')) {
    return topic?.scope ?? reply('Fees, dates and duration are agreed for each engagement. This guide has no live calendar or price list. Include the intended audience, decision, date or window and scope in an inquiry so Josh can respond to the actual request.', 'contact');
  }
  if (/remote|hybrid|virtual|on.?site|in person|travel/.test(words) && !/case|example/.test(words)) {
    return reply('The Rehearsal Room can be physical, virtual or hybrid. Tell Josh where people will participate, any access needs and what they should be able to try together. He can discuss logistics and availability for your particular group.', 'focused', 'contact');
  }
  if (/\b(compare|difference between|versus|vs\.?)\b|which (?:offer|service|engagement|format)|advisory.{0,25}(?:or|and) (?:a )?(?:sprint|workshop|keynote)|(?:workshop|keynote|sprint).{0,16}(?:or|vs) (?:ongoing )?(?:coaching|advisory)/.test(words) && /keynote|speaking|workshop|advisory|coaching|focused|engagement|service|offer|format/.test(words)) return overview;
  if (/rehearsal room|three (?:ways|products|services|engagements|options)|independently|prerequisite/.test(words)
    && !/focused (?:work|engagement)|advisory|coaching|workshop|keynote/.test(words)) return overview;
  if (/advisory|coaching/.test(words) && /without (?:a |an )?(?:workshop|keynote)|on its own|directly|first|prerequisite/.test(words)) {
    return reply('You can start with ongoing advisory and coaching. Bring a decision you face repeatedly. Agree with Josh on who participates, what he will review and how you will reach him between meetings.', 'advisory', 'advisoryInquiry');
  }
  if (/workshop/.test(words) && topic?.id === 'speaking' && !/keynote|conference|past|case stud|previous|clients/.test(words)) {
    return reply('In one interactive workshop, participants answer a buyer after a proposal changes. They hear what the buyer understood, then replay the exchange with an AI summary. They leave with two replies and a reason to pause before making a promise. The exercise works on paper. Who would be in your room?', 'speaking', 'eventInquiry');
  }
  if (/releas(?:e|ed)|when.{0,20}(?:out|publish)|pre.?order|price|cost/.test(words) && topic?.id === 'book') return reply('The book page lists Artistic Intelligence: A Manifesto as forthcoming. It offers a one-time publication notice. IA’s public listing gives no confirmed release date or price.', 'book');
  if (/which (?:sectors?|industries)|(?:our|my) (?:industry|sector)|experience (?:in|with) (?:nonprofits?|manufactur|finance|banks?)|work with (?:nonprofits?|manufactur|banks?|finance)/.test(words)) {
    return reply('The public case studies cover code consulting, talent assessment, healthcare HR and learning design for Special Olympics. They establish the work behind those cases. To discuss fit in another sector, start with a specific task, its constraints and who would judge a useful result.', 'work', 'contact');
  }
  if (/\b(contact|reach out|get in touch|schedule a call|talk to (?:josh|a person)|email josh|book a (?:call|meeting))\b/.test(words)) return topic?.next ?? reply('Use the inquiry form to reach Josh. Include the decision or event, who is involved, and what you would like to do next. Use a topic that fits the request so it reaches him with the right context.', 'contact');
  if (/\b(examples?|evidence|proof|results?|risks?|statistics?|numbers?|percentages?|outcomes?|what happened|show me|such as)\b/.test(words)) return topic?.example ?? current?.intro ?? (previous?.id === 'work' ? previous.intro : topics.find(t => t.id === 'work')!.intro);
  if (/get started|where (?:do|should) (?:we|i) (?:start|begin)|first step|next step|what (?:should|do) (?:we|i) (?:bring|prepare)|how (?:do|would|can) (?:we|i) (?:start|begin)|what next|what.{0,20}(?:do first|try next week)|how do i sign up/.test(words)) return topic?.next ?? topic?.intro ?? overview;
  if (/what (?:do|does) (?:you|ia|imagination applied) (?:do|offer)|what are (?:your|the) (?:options|services)|what (?:kind|type) of work|recommend (?:a |an )?(?:starting point|service)|ways to work|which (?:one|route) (?:should|would)|^(?:hello|hi|hey|help|what can you do)[?.! ]*$/.test(words)) return overview;
  if (/tangible|deliverables?|take away|leave with|what (?:will|would|do) (?:we|i) get/.test(words) && topic) return topic.scope ?? topic.example ?? topic.intro;
  if (previous && /what if (?:it|that|the trial).{0,15}(?:fails?|doesn.t work)|what (?:if|happens if) it goes wrong/.test(words)) {
    return reply('Before the trial, agree what would make you pause it. Try an ordinary case and one with a missing assumption. If the result misses the agreed criterion, the team can revise the design or stop, then explain why. Keep the decision with the person responsible for the work.', 'method', 'sample');
  }
  if (current) return current.intro;
  if (previous && /^(?:why|how so|tell me more|say more|go on|what does that mean|what would that look like|what about (?:that|this)|can you explain|and then|yes|an example|more detail|give me more|are you sure)\b/.test(words)) return previous.example ?? previous.next ?? previous.intro;
  return unknown;
}
