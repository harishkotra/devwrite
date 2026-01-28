import ollama from 'ollama';

const MODEL = 'gemma3:12b';

// Helper to call Ollama
// Helper to sleep
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Helper to call Ollama with retries
async function callOllama(prompt, json = false, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await ollama.generate({
        model: MODEL,
        prompt: prompt,
        format: json ? 'json' : undefined,
        stream: false,
      });

      if (!response.response) {
        throw new Error("Empty response from Ollama");
      }

      return response.response;
    } catch (error) {
      console.warn(`Ollama call failed (Attempt ${i + 1}/${retries}):`, error.message);
      if (i === retries - 1) throw error;
      await sleep(1000 * (i + 1)); // Backoff
    }
  }
}

// Helper to safely parse JSON (handles markdown code blocks)
function safeJSONParse(text) {
  try {
    // Try direct parse
    return JSON.parse(text);
  } catch (e) {
    // Try to extract JSON from markdown or text
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch (e2) {
        console.error("Failed to parse extracted JSON:", match[0]);
      }
    }
    throw e;
  }
}

// 1. Planner Agent
// Breaks the task into subtasks
async function plannerAgent(userRequest) {
  const prompt = `You are a Planner Agent.
  Your goal is to break down the user's request into a logical list of distinct sections to be written.
  User Request: "${userRequest}"
  
  Return ONLY a JSON object with a "plan" key containing an array of strings, where each string is a section title.
  Example output: { "plan": ["Headline", "Features", "Pricing"] }`;

  try {
    const response = await callOllama(prompt, true);
    return safeJSONParse(response).plan;
  } catch (e) {
    console.error("Failed to parse plan, fallback to text splitting:", e);
    // Fallback if JSON fails, request text and split
    const textPrompt = `You are a Planner Agent. Break down the user's request into a list of sections. Return just the section titles, one per line.
    User Request: "${userRequest}"`;
    const textResponse = await callOllama(textPrompt, false);
    return textResponse.split('\n').filter(line => line.trim().length > 0 && !line.startsWith('Here is'));
  }
}

// 2. Executor Agent
// Writes content for a specific section
async function executorAgent(section, userRequest) {
  const prompt = `You are an Executor Agent.
  Your goal is to write the content for a specific section of a document.
  Context (User Request): "${userRequest}"
  Section to write: "${section}"
  
  Write ONLY the content for this section. Do not include markdown headers for the section title itself, just the content. make it engaging and professional.`;

  return await callOllama(prompt);
}

// 3. Critic Agent
// Reviews the content and checks for quality
async function criticAgent(section, content) {
  const prompt = `You are a Critic Agent.
  Review the following content for the section "${section}".
  
  Content:
  "${content}"
  
  Give a score from 1 to 10 (10 being perfect).
  If the score is below 8, provide specific feedback on how to improve it.
  
  Return ONLY a JSON object: { "score": number, "feedback": "string" }`;

  try {
    const response = await callOllama(prompt, true);
    return safeJSONParse(response);
  } catch (e) {
    console.error("Failed to parse critique:", e);
    return { score: 5, feedback: "Could not parse critique. Please review manually." }; // Fail safe
  }
}

// Orchestrator
// Manages the loop
export async function runAgentLoop(userRequest, onProgress) {
  onProgress({ type: 'status', message: 'Starting Planner Agent...' });

  // 1. Plan
  const plan = await plannerAgent(userRequest);
  onProgress({ type: 'plan', plan: plan });
  onProgress({ type: 'status', message: `Plan created with ${plan.length} sections.` });

  const finalOutput = {};

  for (const section of plan) {
    onProgress({ type: 'status', message: `Executor working on: ${section}...` });

    let content = await executorAgent(section, userRequest);
    let attempts = 0;
    const MAX_ATTEMPTS = 2; // Loop max 2 iterations as per requirements

    while (attempts < MAX_ATTEMPTS) {
      onProgress({ type: 'status', message: `Critic reviewing: ${section} (Attempt ${attempts + 1})...` });
      const critique = await criticAgent(section, content);

      onProgress({ type: 'critique', section, score: critique.score, feedback: critique.feedback });

      if (critique.score >= 8) {
        onProgress({ type: 'status', message: `Section "${section}" approved (Score: ${critique.score}).` });
        break;
      }

      onProgress({ type: 'status', message: `Refining "${section}" based on feedback...` });
      // Rewrite based on feedback
      const rewritePrompt = `Original request: "${userRequest}"
       Section: "${section}"
       Current Content: "${content}"
       Critic Feedback: "${critique.feedback}"
       
       Rewrite the content to address the feedback. Return ONLY the rewritten content.`;

      content = await callOllama(rewritePrompt);
      attempts++;
    }

    finalOutput[section] = content;
    onProgress({ type: 'section_complete', section, content });
  }

  // Combine final output
  const fullDocument = plan.map(section => `## ${section}\n\n${finalOutput[section]}`).join('\n\n');
  onProgress({ type: 'complete', output: fullDocument });
}
