
import { GoogleGenAI, Type } from "@google/genai";

export class GeminiService {
  /**
   * Generates a festive greeting based on the number of decorations added.
   */
  async generateFestiveGreeting(photoCount: number) {
    // ALWAYS initialize a new instance right before the call as per guidelines
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Generate a short, magical one-line Christmas greeting for a user who has just added ${photoCount} personal photo decorations to their 3D digital Christmas tree. Make it warm and whimsical.`,
      });
      // Correctly accessing .text property
      return response.text || "Merry Christmas! Your tree looks wonderful!";
    } catch (error) {
      console.error("Gemini Error:", error);
      return "Wishing you a season filled with warmth and light!";
    }
  }

  /**
   * Fetches a suggested decoration theme using JSON response mode.
   */
  async getDecorationStyleSuggestion() {
    // ALWAYS initialize a new instance right before the call as per guidelines
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: "Give me 3 short words describing a Christmas tree decoration theme (e.g. 'Vintage Gold Sparkle').",
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              theme: { type: Type.STRING }
            },
            required: ["theme"]
          }
        }
      });
      // Extract text and parse JSON
      const jsonStr = response.text || "{}";
      const data = JSON.parse(jsonStr);
      return data.theme || "Classic Evergreen Magic";
    } catch (error) {
      console.error("Gemini Suggestion Error:", error);
      return "Classic Evergreen Magic";
    }
  }
}

export const geminiService = new GeminiService();
