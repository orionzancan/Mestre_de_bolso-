import { GoogleGenAI } from '@google/genai';

export const getGeminiClient = () => {
  const byok = typeof window !== 'undefined' ? localStorage.getItem('gemini_api_key') : null;
  const apiKey = byok || process.env.NEXT_PUBLIC_GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error('API key not found. Please provide your Gemini API key in settings.');
  }

  return new GoogleGenAI({ apiKey });
};
