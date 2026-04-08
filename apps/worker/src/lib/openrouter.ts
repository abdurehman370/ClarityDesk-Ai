import { callOpenRouterAI } from '../../../../packages/utils/src/openrouter';

export { callOpenRouterAI };

export async function summarizeDocument(content: string) {
  const result = await callOpenRouterAI([
    { role: 'system', content: 'You are an AI analyst. Summarize the following document.' },
    { role: 'user', content }
  ]);
  return result.content;
}

export async function extractFacts(content: string) {
  const result = await callOpenRouterAI([
    { role: 'system', content: 'You are an AI analyst. Extract the top 5 key facts from the following text and return them as a JSON list of strings.' },
    { role: 'user', content }
  ]);
  return result.content;
}

export async function runComparisonAI(documents: {id: string, title: string, text: string}[]) {
  const context = documents.map(d => `Document ID: ${d.id}\nTitle: ${d.title}\nContent: ${d.text}\n---\n`).join('\n');
  const prompt = `
    Compare the following documents. Identify key criteria for comparison (e.g., Pricing, Deadlines, Scope, Risks).
    Return a JSON list of objects:
    [{ "criteria": "string", "result": "string summarizing comparison across docs", "documentIds": ["string"] }]
  `;

  const result = await callOpenRouterAI([
    { role: 'system', content: 'You are an expert document analyst. Return strictly raw JSON.' },
    { role: 'user', content: prompt + '\n\n' + context }
  ]);

  try {
    return JSON.parse(result.content.replace(/```json|```/g, ''));
  } catch (e) {
    console.error("Comparison JSON parse failed", e);
    return [];
  }
}

export async function detectContradictionsAI(documents: {id: string, title: string, text: string}[]) {
  const context = documents.map(d => `Document ID: ${d.id}\nTitle: ${d.title}\nContent: ${d.text}\n---\n`).join('\n');
  const prompt = `
    Analyze the following documents for factual contradictions or major mismatches.
    Return a JSON list of objects:
    [{ "topic": "string", "description": "string", "severity": "LOW|MEDIUM|HIGH", "sourceAId": "string", "sourceBId": "string" }]
  `;

  const result = await callOpenRouterAI([
    { role: 'system', content: 'You are an expert document analyst. Return strictly raw JSON.' },
    { role: 'user', content: prompt + '\n\n' + context }
  ]);

  try {
    return JSON.parse(result.content.replace(/```json|```/g, ''));
  } catch (e) {
    console.error("Contradiction JSON parse failed", e);
    return [];
  }
}

export async function generateMemoAI(title: string, items: any[], contradictions: any[]) {
  const context = `
    Comparison Criteria and Results:
    ${items.map(i => `- ${i.criteria}: ${i.result}`).join('\n')}

    Contradictions Found:
    ${contradictions.map(c => `- ${c.topic}: ${c.description} (Severity: ${c.severity})`).join('\n')}
  `;

  const prompt = `
    Draft a comprehensive, professional "Decision Intelligence Memo" based on the following comparison data. 
    The memo should include:
    1. Executive Summary
    2. Side-by-side Analysis Highlights
    3. Critical Risks and Contradictions
    4. Recommended Actions
    
    Title: ${title}
    Data: ${context}

    Return the memo in clean Markdown format with professional headers.
  `;

  const result = await callOpenRouterAI([
    { role: 'system', content: 'You are a senior business strategist and analyst.' },
    { role: 'user', content: prompt }
  ]);

  return result.content;
}
