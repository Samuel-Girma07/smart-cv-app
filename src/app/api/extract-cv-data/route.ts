import { NextRequest } from "next/server";
import ZAI from "z-ai-web-dev-sdk";

const MODEL = "moonshotai/Kimi-K2.6";

const MAX_BODY_SIZE = 1024 * 1024; // 1MB

let zaiInstance: ZAI | null = null;

async function getZAI(): Promise<ZAI> {
  if (!zaiInstance) {
    zaiInstance = await ZAI.create();
  }
  return zaiInstance;
}

const EXTRACTION_SYSTEM_PROMPT = `You are a precise CV/resume data extraction system. Your ONLY job is to extract structured data from the provided CV text and return it as valid JSON.

Rules:
1. Extract ONLY information that is explicitly stated in the CV text. Do NOT infer, guess, or fabricate any data.
2. If a field is not found in the CV, use an empty string "" for strings or an empty array [] for arrays.
3. Preserve the exact wording from the CV — do not rewrite or improve any content.
4. For experience bullets, extract each bullet point as-is from the CV.
5. For skills, extract individual skills as separate array items. If skills are grouped, split them into individual items.
6. Return ONLY the JSON object, no markdown code blocks, no explanation, no extra text.

The JSON must follow this exact structure:
{
  "name": "Full Name or empty string",
  "email": "email address or empty string",
  "phone": "phone number or empty string",
  "location": "city/location or empty string",
  "linkedin": "linkedin URL or empty string",
  "website": "website URL or empty string",
  "summary": "professional summary/objective or empty string",
  "experience": [
    {
      "title": "Job Title",
      "company": "Company Name",
      "dateRange": "Date Range as written in CV",
      "bullets": ["Achievement or responsibility 1", "Achievement 2"]
    }
  ],
  "education": [
    {
      "degree": "Degree name",
      "school": "School name",
      "dateRange": "Date range or year",
      "details": "Additional details like GPA, honors, or empty string"
    }
  ],
  "skills": ["Skill 1", "Skill 2"],
  "certifications": [
    {
      "name": "Certification name",
      "issuer": "Issuing organization or empty string",
      "date": "Date or empty string"
    }
  ]
}

IMPORTANT: Return ONLY valid JSON. No markdown, no code fences, no explanation.`;

export async function POST(req: NextRequest) {
  try {
    const contentLength = req.headers.get("content-length");
    if (contentLength && parseInt(contentLength, 10) > MAX_BODY_SIZE) {
      return new Response(JSON.stringify({ error: "Request body too large" }), {
        status: 413,
        headers: { "Content-Type": "application/json" },
      });
    }

    const rawBody = await req.text();

    if (rawBody.length > MAX_BODY_SIZE) {
      return new Response(JSON.stringify({ error: "Request body too large" }), {
        status: 413,
        headers: { "Content-Type": "application/json" },
      });
    }

    const { cvText } = JSON.parse(rawBody);
    if (!cvText || typeof cvText !== "string" || cvText.trim().length === 0) {
      return new Response(JSON.stringify({ error: "No CV text provided" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const zai = await getZAI();

    const completion = await zai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "assistant", content: EXTRACTION_SYSTEM_PROMPT },
        { role: "user", content: `Extract all structured data from this CV:\n\n${cvText}` },
      ],
      thinking: { type: "disabled" },
    }) as { choices: Array<{ message: { content: string } }> };

    const responseText = completion.choices?.[0]?.message?.content;

    if (!responseText) {
      return new Response(JSON.stringify({ error: "No response from AI" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Try to parse the JSON from the response
    let parsed: unknown;
    try {
      // First, try direct parse
      parsed = JSON.parse(responseText.trim());
    } catch {
      // Try to extract JSON from markdown code block
      const jsonMatch = responseText.match(/```(?:json)?\s*\n?([\s\S]*?)```/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[1].trim());
      } else {
        // Try to find JSON object in the response
        const objectMatch = responseText.match(/\{[\s\S]*\}/);
        if (objectMatch) {
          parsed = JSON.parse(objectMatch[0]);
        } else {
          return new Response(JSON.stringify({ error: "Could not parse AI response as JSON" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
      }
    }

    return new Response(JSON.stringify({ data: parsed }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("CV extraction API error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
