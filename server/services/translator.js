const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = process.env.GROQ_MODEL || 'qwen/qwen3.8-27b';

const SYSTEM_PROMPT = `You are WhatDevSaid, an AI translator for software development projects.

Your job: Take a technical developer task update and translate it into a simple, non-technical sentence or two for the client.

Rules:
- Do NOT include any prefixes like "The Jargon:" or "What it means:".
- Do NOT use technical jargon (no "API", "JWT", "Redis", "CI/CD", "refactor", etc.).
- Focus on the business VALUE — what does this mean for the client's product and their users?
- Make the explanation warm, friendly, and reassuring.
- Return ONLY the clean summary text. No other text or markdown.`;

export async function translateForClient(taskTitle, newStatus) {
  const apiKey = process.env.GROQ_API_KEY;
  
  if (!apiKey) {
    console.warn('⚠️  GROQ_API_KEY not set. Using fallback translation.');
    return fallbackTranslation(taskTitle, newStatus);
  }

  const statusText = newStatus === 'done' ? 'just been completed' 
    : newStatus === 'in-progress' ? 'just been started' 
    : 'been planned';

  const userPrompt = `The developer task "${taskTitle}" has ${statusText}. Translate this into a client-friendly update.`;

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.7,
        reasoning_effort: "none",
        max_completion_tokens: 200
      })
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.error('Groq API error:', response.status, errBody);
      return fallbackTranslation(taskTitle, newStatus);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content;
    
    if (!text) {
      console.error('Groq returned empty response:', JSON.stringify(data));
      return fallbackTranslation(taskTitle, newStatus);
    }

    return text.trim();
  } catch (err) {
    console.error('Groq API call failed:', err.message);
    return fallbackTranslation(taskTitle, newStatus);
  }
}

/**
 * Generates a human-readable title from a technical task title.
 */
export async function generateClientTitle(taskTitle) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return simplifyTitle(taskTitle);
  }

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          { role: "system", content: 'You are a headline writer. Given a technical software task title, rewrite it as a short (2-5 word) client-friendly headline. No jargon. Focus on value. Return ONLY the headline text.' },
          { role: "user", content: `Rewrite this: "${taskTitle}"` }
        ],
        temperature: 0.5,
        reasoning_effort: "none",
        max_completion_tokens: 40
      })
    });

    if (!response.ok) return simplifyTitle(taskTitle);

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content;
    return text ? text.trim() : simplifyTitle(taskTitle);
  } catch {
    return simplifyTitle(taskTitle);
  }
}

function simplifyTitle(title) {
  const t = title.toLowerCase();
  if (t.includes('auth') || t.includes('jwt') || t.includes('login') || t.includes('session')) return 'Login Security Update';
  if (t.includes('stripe') || t.includes('payment') || t.includes('checkout') || t.includes('hook')) return 'Payment System Integration';
  if (t.includes('ui') || t.includes('css') || t.includes('design') || t.includes('layout')) return 'Interface Polish';
  if (t.includes('database') || t.includes('sql') || t.includes('redis') || t.includes('cache')) return 'Speed Optimization';
  if (t.includes('api') || t.includes('endpoint') || t.includes('webhook')) return 'Third-Party Data Sync';
  if (t.includes('ci/cd') || t.includes('github') || t.includes('pipeline') || t.includes('docker') || t.includes('devops')) return 'Automated Deployment';
  if (t.includes('fix') || t.includes('bug')) return 'Platform Stabilization';
  
  // Basic fallback: strip common dev words
  return title
    .replace(/refactor|implement|setup|configure|fix|add|update|migrate/gi, '')
    .replace(/controller|endpoint|api|jwt|redis|ci\/cd|github|pipeline/gi, '')
    .trim() || 'System Feature Enhancement';
}

function fallbackTranslation(taskTitle, status) {
  const t = taskTitle.toLowerCase();
  let action = "Updated core system architecture";
  
  if (t.includes('auth') || t.includes('jwt') || t.includes('login') || t.includes('session')) {
    action = "Upgraded security and user login reliability";
  } else if (t.includes('stripe') || t.includes('payment') || t.includes('checkout') || t.includes('hook')) {
    action = "Enhanced the billing and checkout experience";
  } else if (t.includes('ui') || t.includes('css') || t.includes('design') || t.includes('layout') || t.includes('frontend')) {
    action = "Polished the user interface for better usability";
  } else if (t.includes('database') || t.includes('sql') || t.includes('redis') || t.includes('cache')) {
    action = "Optimized data storage to make the platform significantly faster";
  } else if (t.includes('api') || t.includes('endpoint') || t.includes('webhook')) {
    action = "Improved background systems for flawless third-party integration";
  } else if (t.includes('ci/cd') || t.includes('github') || t.includes('pipeline') || t.includes('docker') || t.includes('devops')) {
    action = "Streamlined internal deployment processes to deliver updates faster";
  } else if (t.includes('fix') || t.includes('bug') || t.includes('error')) {
    action = "Resolved underlying technical issues to ensure platform stability";
  }

  const statusMsg = status === 'done' 
    ? 'has been completed successfully'
    : status === 'in-progress' 
    ? 'is currently in progress'
    : 'has been scheduled for development';
  
  return `${action}. This enhancement ${statusMsg}, directly benefiting your platform's overall user experience.`;
}
