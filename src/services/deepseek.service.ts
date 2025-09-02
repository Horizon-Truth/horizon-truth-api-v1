import dotenv from "dotenv";

dotenv.config();

const deepseekApiKey = process.env.DEEPSEEK_API_KEY;

export class DeepSeekService {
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
      console.log("Sending request to DeepSeek with prompt:", prompt);

      if (!deepseekApiKey) {
        throw new Error("DeepSeek API key is missing");
      }

      const response = await fetch("https://api.deepseek.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${deepseekApiKey}`
        },
        body: JSON.stringify({
          model: "deepseek-chat", // You can use other available models like "deepseek-coder"
          messages: [
            { role: "system", content: "You are an AI that provides structured content moderation analysis in JSON format." },
            { role: "user", content: prompt },
          ],
          temperature: 0.1,
          max_tokens: 500,
          response_format: { type: "json_object" } // Request JSON response format
        }),
      });

      if (!response.ok) {
        throw new Error(`DeepSeek API request failed with status: ${response.status}`);
      }

      const data:any = await response.json();
      const text = data.choices?.[0]?.message?.content || "";


      const analysis = JSON.parse(text);

      return {
        ...analysis,
        processedAt: new Date(),
        rawResponse: text,
      };
    } catch (error) {
      console.error("DeepSeek analysis failed:", error);
      throw new Error("AI analysis failed");
    }
  }
}