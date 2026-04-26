// lib/gemini.ts
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function geminiSummarise(prompt: string, modelName: string = 'gemini-2.0-flash'): Promise<string> {
  try {
    const model = genAI.getGenerativeModel({ model: modelName });
    const result = await model.generateContent(`Summarize the following data catalog information concisely: \n\n${prompt}`);
    return result.response.text();
  } catch (error: any) {
    if (error.message?.includes('429') && modelName === 'gemini-2.0-flash') {
      console.warn('Summarize quota exceeded, falling back to 1.5-flash');
      return geminiSummarise(prompt, 'gemini-1.5-flash');
    }
    console.error('Gemini summarization error:', error);
    return `Failed to summarize: ${error.message}`;
  }
}


