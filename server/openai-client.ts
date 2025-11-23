import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY 
});

export async function chatWithAI(userMessage: string, context?: { has_profile: boolean; profile_text?: string }): Promise<string> {
  const systemPrompt = context?.has_profile && context.profile_text
    ? `You are an expert customer insights analyst. A user has generated a customer profile and wants to learn more about it. Here is the customer profile:\n\n${context.profile_text}\n\nAnswer questions about this customer's behavior, preferences, shopping patterns, and provide insights. Be conversational, helpful, and analytical. Use the profile data to provide specific, data-driven insights.`
    : `You are an expert customer insights analyst. Help users understand customer profiles, shopping behaviors, and provide insights about customer segments. If they haven't generated a customer profile yet, encourage them to do so using the demographic filters.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage }
      ],
      max_completion_tokens: 1024,
    });

    return response.choices[0].message.content || "I apologize, but I couldn't generate a response. Please try again.";
  } catch (error) {
    console.error('OpenAI API error:', error);
    throw new Error('Failed to get AI response');
  }
}
