// Only public references offered on the site may accompany a visitor's inquiry.
const references = new Map([
  ['inclusion-academy', 'Special Olympics UCS Inclusion Academy'],
  ['adoption-sprint', 'AI adoption sprint'],
  ['full-day-lab', 'Full-day team AI lab'],
  ['half-day-workshop', 'Half-day HR leadership workshop'],
  ['learning-review', 'Learning design review'],
  ['learning-prototype', 'Learning prototype and test'],
  ['learning-build', 'Course design and build'],
  ['team-lab', 'Imagination Applied Lab team rehearsal'],
  ['adoption-research', 'Adoption Without Confidence'],
]);

export function inquiryReference(value: unknown): string | undefined {
  return typeof value === 'string' ? references.get(value) : undefined;
}

const messagePrompts = new Map([
  ['speaking', 'Who is the workshop for, what should participants be able to do afterward, and when are you hoping to meet?'],
  ['consulting', 'What would you like to try, who would take part, and how would you know the first attempt helped?'],
  ['advisory', 'What decision are you working through, and what would you like to review together over time?'],
  ['learning-design', 'Who are the learners, what do they need to do, and what learning materials or ideas do you already have?'],
  ['research', 'Which finding, correction or replication question would you like to discuss?'],
]);

export function inquiryPrompt(topic: string): string {
  return messagePrompts.get(topic) ?? 'Tell us who is involved and what you would like to change.';
}
