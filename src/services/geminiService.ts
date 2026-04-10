import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function evaluateSubmission(category: string, task: string, content: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `
      Evaluate the following submission for a ${category} quest.
      Task: ${task}
      Submission: ${content}
      
      Provide a score (0-100) and constructive feedback.
    `,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER },
          feedback: { type: Type.STRING }
        },
        required: ["score", "feedback"]
      }
    }
  });

  return JSON.parse(response.text);
}

export async function generateQuest(category: string, difficulty: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Generate a creative ${difficulty} level ${category} quest for a skill marketplace.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          task: { type: Type.STRING },
          xpReward: { type: Type.NUMBER }
        },
        required: ["title", "description", "task", "xpReward"]
      }
    }
  });

  return JSON.parse(response.text);
}
