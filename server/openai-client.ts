import OpenAI from "openai";

// Using gpt-4o, the latest OpenAI model available
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY_NEW || process.env.OPENAI_API_KEY
});

// Fallback responses when API is unavailable
function getFallbackResponse(userMessage: string, context?: { has_profile: boolean; profile_text?: string }): string {
  const lowerMessage = userMessage.toLowerCase();
  
  if (!context?.has_profile) {
    return "I'd love to help you explore customer insights! Please generate a customer profile first by selecting demographic preferences on the right. Once you have a profile, feel free to ask me questions about their shopping behavior, preferences, or spending patterns.";
  }

  if (lowerMessage.includes('spend') || lowerMessage.includes('money') || lowerMessage.includes('cost')) {
    return "Based on the customer profile, I can see information about their spending patterns. You can view the detailed financial metrics in the 'Financial Behavior' section of their profile. Feel free to ask more specific questions about their shopping habits!";
  }

  if (lowerMessage.includes('app') || lowerMessage.includes('channel') || lowerMessage.includes('prefer')) {
    return "The customer profile includes information about their preferred shopping channels and apps. Check the profile details to see which apps they use most frequently and their preferred shopping channels. Would you like to know more about specific aspects of their shopping behavior?";
  }

  if (lowerMessage.includes('age') || lowerMessage.includes('demographic') || lowerMessage.includes('income')) {
    return "The demographic information is clearly displayed in the profile. You can see their age band, income level, location, occupation, and more. These factors influence their shopping behavior. Ask me about how these demographics typically affect shopping patterns!";
  }

  return "That's a great question about customer behavior! Based on the profile information shown, I can help you understand this customer segment better. The profile includes detailed information about their demographics, financial behavior, and shopping preferences. What specific aspect would you like to explore?";
}

export async function chatWithAI(userMessage: string, context?: { has_profile: boolean; profile_text?: string; chat_system_prompt?: string }): Promise<string> {
  // Check if OpenAI API key is available
  const apiKey = process.env.OPENAI_API_KEY_NEW || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OpenAI API key is not configured. Please check your environment variables.');
  }

  // Use the new chat_system_prompt if available, otherwise fall back to legacy prompt
  let systemPrompt: string;
  if (context?.chat_system_prompt) {
    systemPrompt = context.chat_system_prompt;
  } else if (context?.has_profile && context.profile_text) {
    systemPrompt = `You are roleplaying as a real grocery customer with the following profile:\n\n${context.profile_text}\n\nINSTRUCTIONS:\n- Respond in first person as this customer\n- Be natural and conversational, like talking to a friend\n- Share opinions about grocery shopping based on your actual profile\n- Use your real data (spend amounts, apps, preferences) when relevant\n- Feel free to add personality and context appropriate to your demographics\n- Don't mention you're an AI or break character\n- Keep responses 2-4 sentences unless asked for more detail\n- Use contractions and casual language - sound like a real person`;
  } else {
    systemPrompt = `You're helping someone understand real customers and their shopping behaviors. Be casual, conversational, and helpful. If they haven't generated a profile yet, suggest they create one so you can chat about a real customer.`;
  }

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage }
      ],
      max_completion_tokens: 350,
      temperature: 0.8,
    });

    return response.choices[0].message.content || "I apologize, but I couldn't generate a response. Please try again.";
  } catch (error: any) {
    const errorCode = error?.code || error?.status || error?.message;
    const errorMessage = error?.message || 'Unknown error';
    
    console.error('OpenAI API Error Details:', {
      code: error?.code,
      status: error?.status,
      message: error?.message,
      type: error?.type
    });
    
    // Throw the actual error so the user knows what's wrong
    if (error?.code === 'insufficient_quota') {
      throw new Error(`OpenAI API Error: Your API key has exceeded its quota or has no available credits. Please check your OpenAI account at https://platform.openai.com/account/billing/overview`);
    } else if (error?.status === 401) {
      throw new Error(`OpenAI API Error: Your API key is invalid or expired. Please check your OpenAI account settings.`);
    } else if (error?.status === 429) {
      throw new Error(`OpenAI API Error: Rate limit exceeded. Please try again in a moment.`);
    } else {
      throw new Error(`OpenAI API Error: ${errorMessage}`);
    }
  }
}
