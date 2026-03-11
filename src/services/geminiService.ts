import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

// Initialize the Gemini API client
// The API key is automatically provided by the platform environment in AI Studio.
// For local development, you must set GEMINI_API_KEY in your .env file.
const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.warn("GEMINI_API_KEY is not set. Leaf analysis will fail. Please set it in your environment or .env file.");
} else {
  // Log a masked version of the key to verify it's loaded without exposing it
  const maskedKey = apiKey.length > 8 
    ? `${apiKey.substring(0, 4)}...${apiKey.substring(apiKey.length - 4)}`
    : "****";
  console.log("GEMINI_API_KEY detected:", maskedKey);
}

const ai = new GoogleGenAI({ apiKey: apiKey || "" });

export async function diagnoseLeaf(base64DataUrl: string): Promise<string> {
  try {
    // Extract base64 data and mime type from the data URL
    const mimeType = base64DataUrl.match(/data:(.*?);/)?.[1] || "image/jpeg";
    const base64Data = base64DataUrl.split(",")[1];

    if (!base64Data) {
      throw new Error("Invalid image data provided.");
    }

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          {
            text: `You are an expert plant pathologist and botanist. Analyze this leaf image and provide a detailed health report.
            
            Please provide the following information:
            1. **Health Status**: Is the plant Healthy, Diseased, or Stressed?
            2. **Plant Identification**: What is the likely species or common name of this plant?
            3. **Diagnosis**: Identify the specific disease, pest, or nutrient deficiency (if any).
            4. **Observations**: Describe the visual symptoms (e.g., spots, wilting, discoloration).
            5. **Treatment Plan**: Provide clear, actionable steps to treat the issue.
            6. **Prevention**: How can the user prevent this issue in the future?
            
            Format your response using professional Markdown with clear headings and bullet points. If the image is not a leaf or is too blurry, please kindly inform the user.`,
          },
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data,
            },
          },
        ],
      },
    });

    const text = response.text;
    
    if (!text) {
      return "The AI was unable to generate a diagnosis. This could be due to the image quality or content. Please try a clearer photo of a single leaf.";
    }

    return text;
  } catch (error: any) {
    console.error("Diagnosis error details:", error);
    
    // Provide more specific error messages if possible
    if (error.message?.includes("API key") || error.message?.includes("403") || error.message?.includes("401")) {
      throw new Error("API Key Error: The provided Gemini API key is invalid or not authorized. Please check your .env file and ensure the key is correct.");
    }

    if (error.message?.includes("fetch") || error.message?.includes("network")) {
      throw new Error("Network Error: Unable to connect to the Gemini API. Please check your internet connection.");
    }
    
    throw new Error(`Analysis failed: ${error.message || "Unknown error"}. Please ensure you've uploaded a clear photo and try again.`);
  }
}
