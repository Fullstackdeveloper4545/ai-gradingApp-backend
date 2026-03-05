const createGradeSummary = async ({ title, setName, condition, notes, score }) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return {
      success: false,
      summary: "",
      reason: "OPENAI_API_KEY is not configured"
    };
  }

  const prompt = [
    "You are a professional Pokemon card grader assistant.",
    "Generate a concise grading summary in plain English for the card below.",
    `Card: ${title || "Unknown"}`,
    `Set: ${setName || "Unknown"}`,
    `Condition: ${condition || "Unknown"}`,
    `Score (0-10): ${typeof score === "number" ? score : "N/A"}`,
    `Notes: ${notes || "N/A"}`,
    "Return 3 short bullet points with strengths, weaknesses, and recommendation."
  ].join("\n");

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.3,
        messages: [
          { role: "system", content: "You generate card grading summaries." },
          { role: "user", content: prompt }
        ]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      return {
        success: false,
        summary: "",
        reason: `OpenAI API failed: ${response.status} ${errorText}`
      };
    }

    const payload = await response.json();
    const summary = payload?.choices?.[0]?.message?.content?.trim() || "";

    if (!summary) {
      return {
        success: false,
        summary: "",
        reason: "OpenAI response did not include content"
      };
    }

    return { success: true, summary, reason: "" };
  } catch (error) {
    return {
      success: false,
      summary: "",
      reason: error.message || "OpenAI request failed"
    };
  }
};

module.exports = {
  createGradeSummary
};
