import { FALLBACK_REPLY, REPLIES } from './chatbotReplies';

const PLACES = [
  'mustang',
  'pokhara',
  'lumbini',
  'chitwan',
  'kathmandu',
  'janakpur',
  'ghandruk',
  'lalitpur',
  'poonhill',
  'rara',
  'annapurna base camp',
  'bandipur',
  'manang',
  'dhorpatan',
  'bardiya',
];

const TOPICS = [
  'weather',
  'food',
  'permits',
  'how to get',
  'festivals',
  'emergency',
  'shopping',
];

const lookup = (key: string) =>
  Object.hasOwn(REPLIES, key) ? REPLIES[key] : undefined;

/** Tries the exact question, then "<place> <topic>", then the place alone. */
export function getChatbotReply(input: string): string {
  const text = input.toLowerCase();

  const exact = lookup(text);
  if (exact) return exact;

  for (const place of PLACES) {
    if (!text.includes(place)) continue;

    for (const topic of TOPICS) {
      const reply = text.includes(topic) && lookup(`${place} ${topic}`);
      if (reply) return reply;
    }

    const intro = lookup(place);
    if (intro) return intro;
  }

  return FALLBACK_REPLY;
}
