import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const openaiApi = process.env.OPENAI_API_KEY;

export class OpenAIService {
  private client: OpenAI;

  constructor() {
    if (!openaiApi) {
      throw new Error("OpenAI API key is missing");
    }
    this.client = new OpenAI({ apiKey: openaiApi });
  }

  async analyzeReport(reportData: {
    description: string;
    evidence?: string;
    categories: string[];
    url?: string;
  }): Promise<any> {
    const prompt = `
      Analyze this content moderation report and provide a structured analysis:

      REPORT DETAILS:
      - Description: ${reportData.description}
      - Evidence: ${reportData.evidence || "No additional evidence"}
      - Categories: ${reportData.categories.join(", ")}
      - URL: ${reportData.url || "No URL provided"}

      Please analyze and return a JSON response with:
      1. severity: "low", "medium", "high", or "critical"
      2. confidence: number between 0-100
      3. categories: array of relevant content categories
      4. summary: brief analysis summary
      5. riskFactors: array of identified risk factors
      6. recommendations: array of action recommendations

      Consider factors like:
      - Potential harm to users
      - Accuracy of information
      - Manipulation techniques
      - Legal/regulatory implications
      - Platform policy violations
    `;

    try {
      console.log("Sending request to OpenAI with prompt:", prompt);

      const response = await this.client.chat.completions.create({
        model: "gpt-4.1-mini", // you can swap with "gpt-4.1" or "gpt-3.5-turbo"
        messages: [
          { role: "system", content: "You are an AI that provides structured content moderation analysis in JSON format." },
          { role: "user", content: prompt },
        ],
        temperature: 0.1,
        max_tokens: 500,
      });

      const text = response.choices[0]?.message?.content || "";

      // Parse JSON safely (strip ```json blocks if present)
      const analysis = JSON.parse(text.replace(/```json\n?|\n?```/g, ""));

      return {
        ...analysis,
        processedAt: new Date(),
        rawResponse: text,
      };
    } catch (error) {
      console.error("OpenAI analysis failed:", error);
      throw new Error("AI analysis failed");
    }
  }
}
