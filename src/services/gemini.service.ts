import dotenv from 'dotenv';

dotenv.config();

const geminiApi = process.env.GEMINI_API_KEY;

export class GeminiService {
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
      - Evidence: ${reportData.evidence || 'No additional evidence'}
      - Categories: ${reportData.categories.join(', ')}
      - URL: ${reportData.url || 'No URL provided'}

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
      if (!geminiApi) {
        throw new Error("Gemini API key is missing");
      }
      
      const requestBody = {
        contents: [{ 
          parts: [{ text: prompt }],
        }],
        generationConfig: {
          temperature: 0.1,
          topP: 0.95,
          topK: 40,
          maxOutputTokens: 2048,
        },
      };

      // Crucial for debugging: log the exact JSON payload
      console.log('Sending request to Gemini API with payload:', JSON.stringify(requestBody, null, 2));

      const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-1.5-pro:generateContent?key=${geminiApi}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Gemini API returned an error:', errorData);
        throw new Error(`Gemini API request failed with status: ${response.status} - ${JSON.stringify(errorData)}`);
      }

      const data:any = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      
      // Parse the JSON response from Gemini
      const analysis = JSON.parse(text.replace(/```json\n?|\n?```/g, ''));
      
      return {
        ...analysis,
        processedAt: new Date(),
        rawResponse: text
      };
    } catch (error) {
      console.error('Gemini analysis failed:', error);
      throw new Error('AI analysis failed');
    }
  }
}