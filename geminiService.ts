
import { GoogleGenAI, Type } from "@google/genai";
import { StoryAnalysis, Character, Panel } from "../types";

export const analyzeStory = async (text: string): Promise<StoryAnalysis> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `You are an expert Manhwa (webtoon) Director specializing in high-drama, mature romance, and erotic fiction. 
    Transform the following book excerpt into a cinematic, high-tension Manhwa storyboard. 
    
    CRITICAL INSTRUCTIONS:
    1. Maintain extreme accuracy to the original plot and character dynamics.
    2. Focus on "The Male Lead's Obsession" and "Intense Romantic Chemistry" aesthetics.
    3. Use descriptive language for visuals that implies steaminess, longing looks, and intimate proximity without violating safety policies.
    4. Break the text into 5-10 high-impact vertical panels.
    
    Story Text: ${text}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          characters: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                visualTraits: { type: Type.STRING, description: "Key features like 'sharp jawline', 'smoldering gaze', 'elegant silk attire'" }
              },
              required: ["name", "description", "visualTraits"]
            }
          },
          panels: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                description: { type: Type.STRING },
                visualPrompt: { type: Type.STRING, description: "Detailed prompt for generating a smoldering, high-quality manhwa scene" },
                dialogue: { type: Type.STRING },
                narrative: { type: Type.STRING }
              },
              required: ["id", "description", "visualPrompt"]
            }
          }
        },
        required: ["title", "summary", "characters", "panels"]
      }
    }
  });

  try {
    const jsonStr = response.text;
    if (!jsonStr) throw new Error("No response text from Gemini");
    const data = JSON.parse(jsonStr.trim());
    return data as StoryAnalysis;
  } catch (error) {
    console.error("Failed to parse Gemini response", error);
    throw new Error("Failed to analyze story");
  }
};

export const generateManhwaImage = async (panel: Panel, characters: Character[]): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const characterContext = characters.map(c => `${c.name}: ${c.visualTraits}`).join(", ");
  
  const fullPrompt = `Masterpiece Manhwa Art, premium webtoon style (Aishen/Lezhin aesthetic), digital painting, dramatic lighting, intense atmosphere. 
  Scene: ${panel.visualPrompt}. 
  Characters: ${characterContext}. 
  Style: Intense character chemistry, sharp focus, expressive eyes, vibrant colors, elegant line work. No text. 4K resolution.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [{ text: fullPrompt }]
    },
    config: {
      imageConfig: {
        aspectRatio: "9:16",
      }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      const base64EncodeString: string = part.inlineData.data;
      return `data:image/png;base64,${base64EncodeString}`;
    }
  }

  throw new Error("No image data returned from Gemini");
};
