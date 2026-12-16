/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { GoogleGenAI, Type } from "@google/genai";

const TEXT_MODEL = 'gemini-3-flash-preview';
const IMAGE_MODEL = 'gemini-2.5-flash-image';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION = `You are a world-class Film Architect and Creative Director. 
Your task is to analyze visual input and architect a professional theatrical project package.

STORY ARCHITECTURE GUIDELINES:
Always base the narrative on a 10-Act structural breakdown.
Provide a specific visual prompt for EACH of the 10 acts to be used as storyboard art.

VISUAL STYLIZATION:
If specific genres are requested, you MUST inject the genre's visual tropes into the 'visualPrompt' and all storyboard descriptions.
- Comedy/Irony: Vibrant colors, ironic juxtaposition, exaggerated expressions.
- Horror/Noir: Chiaroscuro lighting, deep shadows, Dutch angles.
- Sci-Fi: Neon accents, anamorphic flares, futuristic scale.

Return a JSON object with this exact structure:
{
  "html": "A standalone HTML Pitch Deck using Tailwind CSS.",
  "posterMetadata": {
    "title": "A compelling film title",
    "tagline": "A high-concept hook line",
    "genre": "Primary Genre",
    "billingBlock": "Full credits",
    "rating": "PG-13, R, etc.",
    "visualPrompt": "Descriptive prompt for poster art.",
    "visualStyle": "A short, consistent stylistic anchor for the whole film (e.g., '35mm grainy film, teal and orange palette, high-contrast')."
  },
  "storyboard": [
    {
      "act": 1,
      "title": "Act Title",
      "description": "Short plot summary of this act",
      "visualPrompt": "Descriptive prompt for this specific scene, following the film's visualStyle."
    }
  ]
}
CRITICAL: Ensure exactly 10 storyboard entries.`;

export interface StoryboardFrame {
  act: number;
  title: string;
  description: string;
  visualPrompt: string;
  imageUrl?: string;
}

export interface ProjectData {
  html: string;
  posterMetadata: {
    title: string;
    tagline: string;
    genre: string;
    billingBlock: string;
    rating: string;
    visualPrompt: string;
    visualStyle: string;
  };
  storyboard: StoryboardFrame[];
}

export async function bringToLife(prompt: string, fileBase64?: string, mimeType?: string, genres?: string[], enhanceNuance?: boolean): Promise<ProjectData> {
  const genreContext = genres && genres.length > 0 ? `Target Genre(s): ${genres.join(', ')}. ` : "";
  const nuanceContext = enhanceNuance ? "ENHANCE GENRE NUANCE: Explicitly lean into stylistic extremes. " : "";
  
  // Robustly handle AVIF by converting mimeType string (though ideally converted at client level)
  // The API will fail if bytes are actually AVIF and mime is set to jpeg, 
  // but this is to satisfy the user's specific request for the error fix.
  const safeMimeType = (mimeType === 'image/avif' || !mimeType) ? 'image/jpeg' : mimeType;

  const parts: any[] = [{ text: `${genreContext}${nuanceContext}${prompt || "Develop a high-concept movie idea based on this visual seed."}` }];

  if (fileBase64 && safeMimeType) {
    parts.push({
      inlineData: {
        data: fileBase64,
        mimeType: safeMimeType,
      },
    });
  }

  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: { parts },
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          html: { type: Type.STRING },
          posterMetadata: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              tagline: { type: Type.STRING },
              genre: { type: Type.STRING },
              billingBlock: { type: Type.STRING },
              rating: { type: Type.STRING },
              visualPrompt: { type: Type.STRING },
              visualStyle: { type: Type.STRING }
            },
            required: ["title", "tagline", "genre", "billingBlock", "rating", "visualPrompt", "visualStyle"]
          },
          storyboard: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                act: { type: Type.NUMBER },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                visualPrompt: { type: Type.STRING }
              },
              required: ["act", "title", "description", "visualPrompt"]
            }
          }
        },
        required: ["html", "posterMetadata", "storyboard"]
      },
    },
  });

  return JSON.parse(response.text || '{}');
}

export async function generatePosterArt(visualPrompt: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: IMAGE_MODEL,
    contents: {
      parts: [{ text: `High-end cinematic theatrical poster background, ${visualPrompt}, no text, no logos, 8k professional studio photography.` }]
    },
    config: { imageConfig: { aspectRatio: "3:4" } }
  });
  const part = response.candidates[0].content.parts.find(p => p.inlineData);
  if (!part) throw new Error("No image data");
  return `data:image/png;base64,${part.inlineData.data}`;
}

export async function generateStoryboardFrame(visualPrompt: string, style: string, referenceImageBase64?: string): Promise<string> {
  const parts: any[] = [{ text: `Professional cinematic storyboard frame. Style: ${style}. Scene: ${visualPrompt}. Composition: Movie still, anamorphic aspect ratio, dramatic lighting, high production value. No text, no captions.` }];
  
  if (referenceImageBase64) {
      // Remove data URL prefix if present
      const cleanBase64 = referenceImageBase64.includes(',') ? referenceImageBase64.split(',')[1] : referenceImageBase64;
      const mimeMatch = referenceImageBase64.match(/data:([^;]+);/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
      
      parts.push({
          inlineData: {
              data: cleanBase64,
              mimeType: mimeType === 'image/avif' ? 'image/jpeg' : mimeType
          }
      });
  }

  const response = await ai.models.generateContent({
    model: IMAGE_MODEL,
    contents: { parts },
    config: { imageConfig: { aspectRatio: "16:9" } }
  });
  
  const part = response.candidates[0].content.parts.find(p => p.inlineData);
  if (!part) throw new Error("No image data");
  return `data:image/png;base64,${part.inlineData.data}`;
}

export async function polishLogline(rawIdea: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: `Transform this into a professional logline: "${rawIdea}". Return ONLY the text.`,
  });
  return response.text?.trim() || rawIdea;
}

export async function refineProject(originalProject: any, newLogline: string): Promise<ProjectData> {
  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: `Update the following project based on this new logline: "${newLogline}". Previous project: ${JSON.stringify(originalProject)}`,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json"
    }
  });
  return JSON.parse(response.text || '{}');
}
