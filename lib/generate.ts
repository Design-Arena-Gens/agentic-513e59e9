import { ContentSet, ContentSetSchema, Question } from "./schema";

function capitalize(s: string) {
  return s.length ? s[0].toUpperCase() + s.slice(1) : s;
}

function sentence(s: string) {
  const t = s.trim();
  if (!t) return t;
  const end = /[.!?]$/.test(t) ? "" : ".";
  return capitalize(t) + end;
}

function pick<T>(arr: T[], n: number): T[] {
  const copy = [...arr];
  const result: T[] = [];
  while (result.length < n && copy.length) {
    const i = Math.floor(Math.random() * copy.length);
    result.push(copy.splice(i, 1)[0]);
  }
  return result;
}

const GK_TEMPLATES: Record<string, { facts: string[]; questions: ((topic: string) => Question)[] }> = {
  "indian national movement": {
    facts: [
      "The movement gained momentum after the 1905 partition of Bengal",
      "The Non-Cooperation Movement was launched in 1920",
      "The Civil Disobedience Movement began with the 1930 Dandi March",
      "The Quit India Movement was launched in 1942",
      "The Indian National Congress was founded in 1885",
    ],
    questions: [
      (topic) => makeMCQ(
        `Which year saw the launch of the Quit India Movement?`,
        ["1942", "1930", "1920", "1905"],
        0,
        "The Quit India Movement was launched by the Congress in August 1942."
      ),
      (topic) => makeMCQ(
        `Who led the Dandi March associated with the Civil Disobedience Movement?`,
        ["Mahatma Gandhi", "Subhas C. Bose", "Bal Gangadhar Tilak", "Jawaharlal Nehru"],
        0,
        "Gandhi led the 240-mile Dandi March in March 1930 to protest the salt tax."
      ),
      (topic) => makeMCQ(
        `The Non-Cooperation Movement was called off after which incident?`,
        ["Chauri Chaura", "Jallianwala Bagh", "Kakori", "Simon Commission"],
        0,
        "The violent Chauri Chaura incident in 1922 led Gandhi to call off the movement."
      ),
      (topic) => makeMCQ(
        `The Indian National Congress was founded in which year?`,
        ["1885", "1905", "1919", "1927"],
        0,
        "The INC was founded in 1885 in Bombay under A.O. Hume's initiative."
      ),
      (topic) => makeMCQ(
        `Who gave the slogan 'Do or Die' during the freedom struggle?`,
        ["Mahatma Gandhi", "Bhagat Singh", "Sardar Patel", "Lala Lajpat Rai"],
        0,
        "Gandhi issued 'Do or Die' in 1942 during the Quit India Movement."
      ),
    ],
  },
  "indian polity": {
    facts: [
      "The Constitution of India came into effect on 26 January 1950",
      "It establishes a parliamentary system with federal features",
      "Fundamental Rights are enshrined in Part III",
      "Directive Principles in Part IV guide the state",
    ],
    questions: [
      () => makeMCQ(
        "Which part of the Indian Constitution contains Fundamental Rights?",
        ["Part III", "Part IV", "Part V", "Part II"],
        0,
        "Fundamental Rights are listed in Part III, Articles 12-35."
      ),
      () => makeMCQ(
        "When did the Constitution of India come into effect?",
        ["26 January 1950", "15 August 1947", "26 November 1949", "2 October 1950"],
        0,
        "It came into effect on 26 January 1950; 26 Nov 1949 is adoption date."
      ),
      () => makeMCQ(
        "Which body is known as the upper house of Parliament?",
        ["Rajya Sabha", "Lok Sabha", "Vidhan Sabha", "Panchayat"],
        0,
        "Rajya Sabha is the Council of States, the upper house."
      ),
    ],
  },
};

function makeMCQ(prompt: string, options: string[], answerIndex: number, explanation: string): Question {
  return {
    id: `${Math.random().toString(36).slice(2, 10)}`,
    prompt: sentence(prompt),
    options,
    answerIndex,
    explanation: sentence(explanation),
    difficulty: "medium",
  };
}

function buildPassage(topic: string, facts: string[]): string {
  const picked = pick(facts, Math.min(facts.length, 4));
  const intro = sentence(`${topic} ? key highlights and background`);
  const body = picked.map((f) => sentence(f)).join(" \n\n");
  const outro = sentence("Understanding these milestones helps answer comprehension questions reliably");
  return [intro, body, outro].join("\n\n");
}

export async function generateContent({ topic }: { topic: string }): Promise<ContentSet> {
  const normalized = topic.trim().toLowerCase();
  const now = new Date().toISOString();
  const openAiKey = process.env.OPENAI_API_KEY;

  // OpenAI mode if key available
  if (openAiKey) {
    try {
      const sys = `You are a CLAT General Knowledge content generator. Given a topic, produce a reading passage (150-220 words) and 5 multiple-choice questions with 4 options each, one correct answer, and a one-sentence explanation. Keep facts accurate for Indian GK. Return ONLY a JSON object with keys: topic, title, passage, questions[{id,prompt,options[4],answerIndex,explanation,difficulty,reference?}], createdAt, generator`;
      const user = JSON.stringify({ topic });
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${openAiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: sys },
            { role: "user", content: user },
          ],
          response_format: { type: "json_object" },
          temperature: 0.4,
        }),
      });
      if (!res.ok) throw new Error(`OpenAI error ${res.status}`);
      const data = await res.json();
      const text: string = data.choices?.[0]?.message?.content ?? "{}";
      const parsed = JSON.parse(text);
      parsed.createdAt = now;
      parsed.generator = { engine: "openai", model: "gpt-4o-mini", mode: "api" };
      const validated = ContentSetSchema.parse(parsed);
      return validated;
    } catch (e) {
      // Fallback to mock below
    }
  }

  // Mock mode
  const templateKey = (Object.keys(GK_TEMPLATES).find((k) => normalized.includes(k)) ?? "indian national movement");
  const template = GK_TEMPLATES[templateKey];
  const title = capitalize(`${topic} ? Key Facts & Milestones`);
  const passage = buildPassage(topic, template.facts);
  const qs = template.questions.slice(0, 5).map((fn) => fn(topic));
  while (qs.length < 5) {
    qs.push(
      makeMCQ(
        `Which of the following is most closely related to ${topic}?`,
        [
          `${capitalize(topic)} core concept`,
          `${capitalize(topic)} lesser-known aspect`,
          `${capitalize(topic)} unrelated distractor`,
          `${capitalize(topic)} timeline reference`,
        ],
        0,
        `The first option states a core concept typically associated with ${topic}.`
      )
    );
  }

  const content: ContentSet = {
    topic,
    title,
    passage,
    questions: qs,
    createdAt: now,
    generator: { engine: "mock", mode: openAiKey ? "fallback" : "local" },
  };
  // validate structure to be safe
  return ContentSetSchema.parse(content);
}
