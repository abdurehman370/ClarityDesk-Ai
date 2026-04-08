"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.callOpenRouterAI = callOpenRouterAI;
async function callOpenRouterAI(messages) {
    const apiKey = process.env.OPENROUTER_API_KEY;
    const model = process.env.OPENROUTER_MODEL || 'openai/gpt-oss-120b:free';
    if (!apiKey) {
        throw new Error('Missing OPENROUTER_API_KEY');
    }
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model,
            messages,
            reasoning: { enabled: true },
        }),
    });
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenRouter API Error: ${response.status} ${errorText}`);
    }
    const result = await response.json();
    return result.choices[0].message;
}
//# sourceMappingURL=openrouter.js.map