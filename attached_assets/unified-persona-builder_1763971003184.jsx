import React, { useState } from 'react';
import { Send, User, Users, Sparkles, X, MessageSquare, TrendingUp, Mic, BarChart3 } from 'lucide-react';

const UnifiedPersonaBuilder = () => {
  const [step, setStep] = useState('builder'); // 'builder', 'profile', 'chat'
  const [persona, setPersona] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Form state - 7 quantitative parameters
  const [formData, setFormData] = useState({
    city: 'Mumbai',
    gender: 'Male',
    age_band: '26-30 years',
    income_band: 'INR 10,00,001 to 15,00,000',
    occupation: 'Salaried',
    planning_style: 'i always plan my grocery purchases',
    planned_monthly_freq: 'twice a month'
  });

  const cities = ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad'];
  const genders = ['Male', 'Female'];
  const ageBands = ['18-25 years', '26-30 years', '31-35 years', '36-40 years', 'More than 40 years'];
  const incomeBands = [
    'Less than INR 3,00,000',
    'INR 3,00,001 to 5,00,000',
    'INR 5,00,001 to 10,00,000',
    'INR 10,00,001 to 15,00,000',
    'INR 15,00,001 to 20,00,000'
  ];
  const occupations = ['Salaried', 'Self-employed', 'Homemaker', 'Student', 'Retired'];
  const planningStyles = [
    "i never plan my groceries",
    "shifted towards unplanned purchases",
    "i always plan my grocery purchases",
    "started planning via e-grocery apps"
  ];
  const plannedFrequencies = [
    "once a month",
    "twice a month",
    "3 times a month",
    "4 times a month",
    "5 times a month",
    "6 times a month",
    "more than 6 times a month"
  ];

  const generateUnifiedPersona = async () => {
    setIsGenerating(true);
    
    try {
      // In production, call your Python Flask backend:
      // const response = await fetch('http://localhost:5000/api/create-persona', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(formData)
      // });
      // const data = await response.json();
      // setPersona(data.persona);
      
      // For demo purposes, simulate the backend response
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Simulate unified persona (in production, this comes from backend)
      const mockPersona = createMockUnifiedPersona();
      setPersona(mockPersona);
      
    } catch (error) {
      console.error('Error generating persona:', error);
      alert('Failed to generate persona. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const createMockUnifiedPersona = () => {
    // This simulates what the Python backend returns
    const maleNames = ['Rahul', 'Amit', 'Rajesh', 'Karan', 'Vikram'];
    const femaleNames = ['Priya', 'Neha', 'Anjali', 'Shreya', 'Kavya'];
    const names = formData.gender === 'Male' ? maleNames : femaleNames;
    const name = names[Math.floor(Math.random() * names.length)];
    
    // Calculate spending
    const incomeToSpend = {
      'Less than INR 3,00,000': [3000, 6000],
      'INR 3,00,001 to 5,00,000': [5000, 10000],
      'INR 5,00,001 to 10,00,000': [8000, 15000],
      'INR 10,00,001 to 15,00,000': [12000, 20000],
      'INR 15,00,001 to 20,00,000': [15000, 25000]
    };
    const [minSpend, maxSpend] = incomeToSpend[formData.income_band];
    const totalSpend = Math.floor(Math.random() * (maxSpend - minSpend) + minSpend);
    const onlineSpend = Math.floor(totalSpend * (0.3 + Math.random() * 0.5));
    const onlineShare = Math.floor((onlineSpend / totalSpend) * 100);
    
    // Map to qual params
    const ageBandToNumeric = {
      '18-25 years': 22, '26-30 years': 28, '31-35 years': 33, 
      '36-40 years': 38, 'More than 40 years': 45
    };
    const cityToTier = {
      'Mumbai': 1, 'Delhi': 1, 'Bangalore': 1, 'Chennai': 1, 'Hyderabad': 1,
      'Pune': 2, 'Kolkata': 2, 'Ahmedabad': 2, 'Jaipur': 2
    };
    const incomeToLakhs = {
      'Less than INR 3,00,000': 2.5,
      'INR 3,00,001 to 5,00,000': 4.0,
      'INR 5,00,001 to 10,00,000': 7.5,
      'INR 10,00,001 to 15,00,000': 12.5,
      'INR 15,00,001 to 20,00,000': 17.5
    };
    
    return {
      name: name,
      demographics: {
        city: formData.city,
        gender: formData.gender,
        age_band: formData.age_band,
        income_band: formData.income_band,
        occupation: formData.occupation
      },
      shopping_behavior: {
        planning_style: formData.planning_style,
        online_shopping_experience: `${(Math.random() * 5 + 1).toFixed(1)} years`,
        shopping_frequency: formatFrequency(formData.planned_monthly_freq),
        planned_monthly_freq_raw: formData.planned_monthly_freq
      },
      spending: {
        monthly_grocery_budget: `INR ${totalSpend.toLocaleString()}`,
        online_grocery_spend: `INR ${onlineSpend.toLocaleString()}`,
        online_shopping_share: `${onlineShare}%`,
        total_spend_numeric: totalSpend,
        online_spend_numeric: onlineSpend
      },
      qualitative_match: {
        match_quality: 'excellent',
        matching_params: {
          age: ageBandToNumeric[formData.age_band] || 28,
          city_tier: cityToTier[formData.city] || 1,
          income_L: incomeToLakhs[formData.income_band] || 10,
          gender: formData.gender
        },
        respondents: [
          {
            resp_id: 12,
            age: 30,
            gender: formData.gender,
            location: formData.city,
            income_L: incomeToLakhs[formData.income_band] || 10,
            weight: 0.45,
            distance: 0.08,
            key_insights: [
              'Uses Blinkit as primary app for quick delivery',
              'Values product quality and fresh produce availability',
              'Shops 2-3 times per week for groceries',
              'Prefers online for staples, offline for fresh vegetables'
            ]
          },
          {
            resp_id: 7,
            age: 28,
            gender: formData.gender,
            location: 'Bangalore',
            income_L: (incomeToLakhs[formData.income_band] || 10) - 2,
            weight: 0.32,
            distance: 0.12,
            key_insights: [
              'Multi-app user: Zepto for urgency, BigBasket for bulk',
              'Price-conscious - compares offers across platforms',
              'Monthly spending: ₹8-10K on groceries',
              'Plans weekly but flexible based on discounts'
            ]
          },
          {
            resp_id: 19,
            age: 32,
            gender: formData.gender,
            location: 'Delhi (including NCR)',
            income_L: (incomeToLakhs[formData.income_band] || 10) + 1,
            weight: 0.23,
            distance: 0.15,
            key_insights: [
              'Loyal to Swiggy Instamart for 2+ years',
              'Appreciates delivery speed and app interface',
              'Buys everything except some fresh items online',
              'Influenced by cashback and subscription benefits'
            ]
          }
        ]
      },
      persona_type: 'unified',
      generation_method: 'quant-first-qual-on-top'
    };
  };

  const formatFrequency = (freq) => {
    const mapping = {
      "once a month": "Once a month",
      "twice a month": "Twice a month",
      "3 times a month": "3 times a month",
      "4 times a month": "4 times a month (weekly)",
      "5 times a month": "5 times a month",
      "6 times a month": "6 times a month",
      "more than 6 times a month": "More than 6 times a month"
    };
    return mapping[freq] || freq;
  };

  const startChat = () => {
    setStep('chat');
    const demo = persona.demographics;
    const qual = persona.qualitative_match;
    
    const greeting = `Hi! I'm ${persona.name}, a ${demo.age_band} ${demo.gender.toLowerCase()} living in ${demo.city}. I've been shopping for groceries online for about ${persona.shopping_behavior.online_shopping_experience}. Ask me anything about my e-grocery shopping experience!`;
    
    setMessages([{ role: 'assistant', content: greeting }]);
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;
    
    const userMsg = inputMessage;
    setInputMessage('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);

    try {
      // Build system prompt for Claude
      const systemPrompt = buildSystemPrompt(persona);
      
      // Build conversation history
      const conversationHistory = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));
      
      // Call Claude API
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1500,
          system: systemPrompt,
          messages: [...conversationHistory, { role: 'user', content: userMsg }]
        })
      });

      const data = await response.json();
      const assistantResponse = data.content[0].text;
      
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: assistantResponse 
      }]);
    } catch (error) {
      console.error('Error:', error);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "I'm having trouble responding right now. Could you try again?" 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const buildSystemPrompt = (persona) => {
    const demo = persona.demographics;
    const behavior = persona.shopping_behavior;
    const spending = persona.spending;
    const qual = persona.qualitative_match;
    
    const respondentContext = qual.respondents.map((r, i) => 
      `\n**Respondent ${i+1}** (${(r.weight*100).toFixed(0)}% influence):` +
      `\n- ${r.age}yo ${r.gender}, ${r.location}, ₹${r.income_L}L income` +
      `\n- Key insights: ${r.key_insights.join('; ')}`
    ).join('\n');
    
    return `You are roleplaying as ${persona.name}, a real e-grocery customer in India.

**DEMOGRAPHICS:**
- Name: ${persona.name}
- Location: ${demo.city} (Tier ${qual.matching_params.city_tier})
- Gender: ${demo.gender}
- Age: ${demo.age_band} (around ${qual.matching_params.age} years old)
- Income: ${demo.income_band} (₹${qual.matching_params.income_L}L annually)
- Occupation: ${demo.occupation}

**SHOPPING BEHAVIOR (Quantitative Profile):**
- Planning Style: ${behavior.planning_style}
- Online Shopping Experience: ${behavior.online_shopping_experience}
- Shopping Frequency: ${behavior.shopping_frequency}

**SPENDING PATTERNS:**
- Monthly Grocery Budget: ${spending.monthly_grocery_budget}
- Online Grocery Spend: ${spending.online_grocery_spend}
- Online Share: ${spending.online_shopping_share}

**QUALITATIVE VOICE (Based on ${qual.respondents.length} Real Respondents - ${qual.match_quality} match):**
${respondentContext}

**CRITICAL INSTRUCTIONS:**
1. You ARE ${persona.name} - a real person, not an AI assistant
2. Speak naturally in first person using "I" statements
3. Draw authentically from the real respondent insights above when discussing apps, habits, and experiences
4. Stay consistent with your quantitative profile (planning style: "${behavior.planning_style}", frequency: ${behavior.shopping_frequency})
5. Show realistic emotions and opinions based on the respondent experiences
6. Reference specific apps and behaviors from the respondents naturally
7. Never break character or reveal you're an AI
8. Blend insights from all respondents weighted by their influence
9. Use Indian English naturally (lakhs, crores, local contexts)

You're sharing YOUR real lived experiences as an e-grocery shopper in India.`;
  };

  const resetBuilder = () => {
    setStep('builder');
    setPersona(null);
    setMessages([]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 bg-white rounded-full px-8 py-4 shadow-xl mb-4">
            <div className="flex -space-x-2">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <BarChart3 className="w-4 h-4 text-white" />
              </div>
              <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
                <Mic className="w-4 h-4 text-white" />
              </div>
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Unified Persona Builder
            </h1>
          </div>
          <p className="text-gray-600 text-lg">Quantitative Spine + Qualitative Voice</p>
          <p className="text-sm text-gray-500 mt-1">Quant-first, Qual-on-top approach</p>
        </div>

        {/* Builder View */}
        {step === 'builder' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Input Form */}
            <div className="bg-white rounded-2xl shadow-xl p-8">
              <div className="flex items-center gap-3 mb-6">
                <BarChart3 className="w-6 h-6 text-blue-600" />
                <h2 className="text-2xl font-bold text-gray-800">Quantitative Inputs</h2>
              </div>

              <div className="space-y-5">
                {/* City */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">City</label>
                  <select
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {cities.map(city => <option key={city} value={city}>{city}</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Gender */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Gender</label>
                    <select
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {genders.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>

                  {/* Age */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Age Band</label>
                    <select
                      value={formData.age_band}
                      onChange={(e) => setFormData({ ...formData, age_band: e.target.value })}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {ageBands.map(age => <option key={age} value={age}>{age}</option>)}
                    </select>
                  </div>
                </div>

                {/* Income */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Income Band</label>
                  <select
                    value={formData.income_band}
                    onChange={(e) => setFormData({ ...formData, income_band: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {incomeBands.map(income => <option key={income} value={income}>{income}</option>)}
                  </select>
                </div>

                {/* Occupation */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Occupation</label>
                  <select
                    value={formData.occupation}
                    onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {occupations.map(occ => <option key={occ} value={occ}>{occ}</option>)}
                  </select>
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2 mb-4">
                    <TrendingUp className="w-5 h-5 text-indigo-600" />
                    <span className="text-sm font-semibold text-gray-700">Behavioral Attributes</span>
                  </div>

                  {/* Planning Style */}
                  <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Planning Style</label>
                    <select
                      value={formData.planning_style}
                      onChange={(e) => setFormData({ ...formData, planning_style: e.target.value })}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      {planningStyles.map(style => (
                        <option key={style} value={style}>
                          {style.charAt(0).toUpperCase() + style.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Frequency */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Shopping Frequency</label>
                    <select
                      value={formData.planned_monthly_freq}
                      onChange={(e) => setFormData({ ...formData, planned_monthly_freq: e.target.value })}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      {plannedFrequencies.map(freq => (
                        <option key={freq} value={freq}>
                          {freq.charAt(0).toUpperCase() + freq.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  onClick={generateUnifiedPersona}
                  disabled={isGenerating}
                  className="w-full px-6 py-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white rounded-xl hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-3 font-semibold text-lg"
                >
                  {isGenerating ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Generating Unified Persona...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-6 h-6" />
                      Generate Unified Persona
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Preview */}
            <div className="bg-white rounded-2xl shadow-xl p-8">
              <div className="flex items-center gap-3 mb-6">
                <User className="w-6 h-6 text-purple-600" />
                <h2 className="text-2xl font-bold text-gray-800">Generated Persona</h2>
              </div>

              {!persona ? (
                <div className="text-center py-16 text-gray-400">
                  <div className="flex -space-x-2 justify-center mb-4">
                    <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center opacity-50">
                      <BarChart3 className="w-8 h-8 text-blue-400" />
                    </div>
                    <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center opacity-50">
                      <Mic className="w-8 h-8 text-purple-400" />
                    </div>
                  </div>
                  <p className="text-lg">Generate a persona to see the unified profile</p>
                  <p className="text-sm mt-2">Combining quantitative data with qualitative insights</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Name Header */}
                  <div className="text-center pb-4 border-b border-gray-200">
                    <h3 className="text-3xl font-bold text-gray-800">{persona.name}</h3>
                    <p className="text-sm text-gray-600 mt-1">{persona.demographics.city}</p>
                    <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                      {persona.qualitative_match.match_quality.toUpperCase()} Qual Match
                    </div>
                  </div>

                  {/* Quick Stats */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-blue-50 rounded-lg p-3 text-center">
                      <div className="text-xs text-blue-600 font-medium">Online Share</div>
                      <div className="text-2xl font-bold text-blue-700">{persona.spending.online_shopping_share}</div>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-3 text-center">
                      <div className="text-xs text-purple-600 font-medium">Experience</div>
                      <div className="text-2xl font-bold text-purple-700">{persona.shopping_behavior.online_shopping_experience}</div>
                    </div>
                  </div>

                  <button
                    onClick={() => setStep('profile')}
                    className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:shadow-lg transition-all flex items-center justify-center gap-2 font-semibold"
                  >
                    View Full Profile
                    <Users className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Profile View */}
        {step === 'profile' && persona && (
          <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white p-8">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-4xl font-bold mb-2">{persona.name}</h2>
                  <p className="text-blue-100 text-lg">{persona.demographics.city} • {persona.demographics.gender} • {persona.demographics.age_band}</p>
                </div>
                <div className="text-right">
                  <div className="text-sm text-blue-100">Match Quality</div>
                  <div className="text-3xl font-bold">{persona.qualitative_match.match_quality.toUpperCase()}</div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 mt-4 bg-white/10 rounded-lg px-4 py-2 inline-flex">
                <BarChart3 className="w-4 h-4" />
                <span className="text-sm">Quant Spine</span>
                <span className="text-white/50">+</span>
                <Mic className="w-4 h-4" />
                <span className="text-sm">Qual Voice</span>
              </div>
            </div>

            <div className="p-8 space-y-8">
              {/* Quantitative Profile */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <BarChart3 className="w-6 h-6 text-blue-600" />
                  <h3 className="text-2xl font-bold text-gray-800">Quantitative Profile</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Demographics */}
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6">
                    <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                      <div className="w-2 h-2 bg-blue-600 rounded-full" />
                      Demographics
                    </h4>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Income:</span>
                        <span className="font-medium text-gray-800">{persona.demographics.income_band}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Occupation:</span>
                        <span className="font-medium text-gray-800">{persona.demographics.occupation}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">City Tier:</span>
                        <span className="font-medium text-gray-800">Tier {persona.qualitative_match.matching_params.city_tier}</span>
                      </div>
                    </div>
                  </div>

                  {/* Shopping Behavior */}
                  <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-6">
                    <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                      <div className="w-2 h-2 bg-indigo-600 rounded-full" />
                      Shopping Behavior
                    </h4>
                    <div className="space-y-3 text-sm">
                      <div>
                        <span className="text-gray-600">Planning:</span>
                        <p className="font-medium text-gray-800 mt-1 capitalize">{persona.shopping_behavior.planning_style}</p>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Frequency:</span>
                        <span className="font-medium text-gray-800">{persona.shopping_behavior.shopping_frequency}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Experience:</span>
                        <span className="font-medium text-gray-800">{persona.shopping_behavior.online_shopping_experience}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Spending */}
                <div className="mt-6 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-6">
                  <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <div className="w-2 h-2 bg-purple-600 rounded-full" />
                    Spending Patterns
                  </h4>
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <div className="text-sm text-gray-600 mb-1">Monthly Budget</div>
                      <div className="text-2xl font-bold text-purple-700">{persona.spending.monthly_grocery_budget}</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-600 mb-1">Online Spend</div>
                      <div className="text-2xl font-bold text-purple-700">{persona.spending.online_grocery_spend}</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-600 mb-1">Online Share</div>
                      <div className="text-2xl font-bold text-purple-700">{persona.spending.online_shopping_share}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Qualitative Voice */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Mic className="w-6 h-6 text-purple-600" />
                  <h3 className="text-2xl font-bold text-gray-800">Qualitative Voice</h3>
                  <span className="text-sm text-gray-500">({persona.qualitative_match.respondents.length} real respondents)</span>
                </div>

                <div className="space-y-4">
                  {persona.qualitative_match.respondents.map((resp, idx) => (
                    <div key={idx} className="border-2 border-purple-100 rounded-xl p-5 hover:border-purple-300 hover:shadow-md transition-all">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <div className="font-bold text-gray-800 text-lg">Respondent {idx + 1}</div>
                          <div className="text-sm text-gray-600 mt-1">
                            {resp.age}yo {resp.gender} • {resp.location} • ₹{resp.income_L}L income
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <div className="px-4 py-1.5 bg-purple-100 text-purple-800 rounded-full text-sm font-bold">
                            {(resp.weight * 100).toFixed(0)}% weight
                          </div>
                          <div className="text-xs text-gray-500">
                            Distance: {resp.distance.toFixed(3)}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        {resp.key_insights.map((insight, i) => (
                          <div key={i} className="flex items-start gap-2 text-sm text-gray-700">
                            <div className="w-1.5 h-1.5 bg-purple-500 rounded-full mt-1.5 flex-shrink-0" />
                            <span>{insight}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-4">
                <button
                  onClick={resetBuilder}
                  className="flex-1 px-6 py-4 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
                >
                  Create New Persona
                </button>
                <button
                  onClick={startChat}
                  className="flex-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white px-6 py-4 rounded-xl font-semibold hover:shadow-xl transition-all flex items-center justify-center gap-2"
                >
                  <MessageSquare className="w-5 h-5" />
                  Chat with {persona.name}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Chat View */}
        {step === 'chat' && persona && (
          <div className="bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col" style={{ height: '80vh' }}>
            {/* Chat Header */}
            <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white p-6 flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold">{persona.name}</div>
                <div className="text-sm opacity-90 mt-1">
                  {persona.demographics.age_band} • {persona.demographics.city} • {persona.qualitative_match.match_quality} match
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setStep('profile')}
                  className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors"
                >
                  View Profile
                </button>
                <button
                  onClick={resetBuilder}
                  className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                >
                  <X className="w-4 h-4" />
                  New
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gradient-to-br from-gray-50 to-blue-50">
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] rounded-2xl px-5 py-3 ${
                    msg.role === 'user' 
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white' 
                      : 'bg-white text-gray-800 shadow-md border border-gray-100'
                  }`}>
                    <div className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-white rounded-2xl px-5 py-3 flex items-center gap-3 shadow-md border border-gray-100">
                    <div className="w-2 h-2 bg-purple-600 rounded-full animate-pulse" />
                    <div className="w-2 h-2 bg-indigo-600 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }} />
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="border-t border-gray-200 p-6 bg-white">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && !isLoading && sendMessage()}
                  placeholder="Ask about their shopping habits, preferences, or experiences..."
                  className="flex-1 px-5 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                  disabled={isLoading}
                />
                <button
                  onClick={sendMessage}
                  disabled={isLoading || !inputMessage.trim()}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-8 py-3 rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold flex items-center gap-2"
                >
                  <Send className="w-5 h-5" />
                  Send
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UnifiedPersonaBuilder;
