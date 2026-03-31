const axios = require('axios');

const GEMINI_API_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

// Keyword-based fallback scoring
const HIGH_KEYWORDS = [
  'chest pain', 'heart attack', 'stroke', 'unconscious', 'unresponsive',
  'seizure', 'convulsion', 'severe bleeding', 'cannot breathe', 'breathing difficulty',
  'difficulty breathing', 'choking', 'severe allergic', 'anaphylaxis', 'paralysis',
  'severe head injury', 'overdose', 'poisoning', 'severe burn', 'broken bone',
  'fracture', 'radiating pain', 'crushing pain', 'extreme pain',
];

const MEDIUM_KEYWORDS = [
  'fever', 'high temperature', 'infection', 'vomiting', 'diarrhea', 'nausea',
  'headache', 'migraine', 'swelling', 'inflammation', 'injury', 'cut', 'wound',
  'cough', 'sore throat', 'rash', 'allergic', 'urinary', 'abdominal pain',
  'back pain', 'dizziness', 'fainting', 'dehydration', 'moderate pain',
];

const LOW_KEYWORDS = [
  'cold', 'runny nose', 'mild headache', 'fatigue', 'tired', 'routine',
  'checkup', 'follow-up', 'prescription refill', 'mild', 'slight', 'minor',
];

function keywordScore(symptoms) {
  const text = symptoms.toLowerCase();
  let score = 15; // base score

  for (const kw of HIGH_KEYWORDS) {
    if (text.includes(kw)) {
      score = Math.max(score, 71 + Math.floor(Math.random() * 20));
      break;
    }
  }

  if (score < 71) {
    for (const kw of MEDIUM_KEYWORDS) {
      if (text.includes(kw)) {
        score = Math.max(score, 40 + Math.floor(Math.random() * 25));
        break;
      }
    }
  }

  for (const kw of LOW_KEYWORDS) {
    if (text.includes(kw) && score < 31) {
      score = 10 + Math.floor(Math.random() * 15);
      break;
    }
  }

  // Cap at 100
  score = Math.min(score, 100);
  const priority = score >= 71 ? 'high' : score >= 31 ? 'medium' : 'low';
  return {
    score,
    priority,
    reasoning: `Keyword-based analysis: score ${score}/100 (${priority} priority). AI scoring was unavailable.`,
    source: 'keyword',
  };
}

async function scoreSymptomsWithAI(symptoms) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.warn('⚠️  No GEMINI_API_KEY found — using keyword fallback');
    return keywordScore(symptoms);
  }

  const prompt = `You are a medical triage AI assistant. Analyze the following patient symptoms and provide a severity score.

Patient Symptoms: "${symptoms}"

Scoring Rules:
- 0–30: Low severity (minor issues, can wait, non-urgent)
- 31–70: Medium severity (should be seen today, not emergency)
- 71–100: High severity (urgent, needs immediate attention)

Respond ONLY with a valid JSON object. No markdown, no extra text, just JSON:
{"score": <integer 0-100>, "reasoning": "<1-2 sentence explanation>"}`;

  try {
    const response = await axios.post(
      `${GEMINI_API_URL}?key=${apiKey}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 150,
        },
      },
      { timeout: 8000 }
    );

    const rawText =
      response.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Extract JSON from response (handle potential markdown code blocks)
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in AI response');

    const parsed = JSON.parse(jsonMatch[0]);

    if (typeof parsed.score !== 'number' || parsed.score < 0 || parsed.score > 100) {
      throw new Error('Invalid score value from AI');
    }

    const score = Math.round(parsed.score);
    const priority = score >= 71 ? 'high' : score >= 31 ? 'medium' : 'low';

    return {
      score,
      priority,
      reasoning: parsed.reasoning || 'AI analysis complete.',
      source: 'gemini',
    };
  } catch (error) {
    console.error('❌ Gemini AI scoring failed:', error.message);
    console.log('⚠️  Falling back to keyword-based scoring');
    return keywordScore(symptoms);
  }
}

module.exports = { scoreSymptomsWithAI, keywordScore };
