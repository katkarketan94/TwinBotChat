import React, { useState, useEffect, useRef } from 'react';
import { User, Bot, Send, Loader2, Sparkles, RefreshCw, MessageCircle } from 'lucide-react';

const TwinGeneratorApp = () => {
  const [options, setOptions] = useState(null);
  const [formData, setFormData] = useState({
    city: '',
    age_band: '',
    gender: '',
    income_band: ''
  });
  
  const [twin, setTwin] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const [showChat, setShowChat] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetch('http://localhost:5000/api/options')
      .then(res => res.json())
      .then(data => setOptions(data))
      .catch(err => {
        console.error('Failed to load options:', err);
        setError('Failed to connect to API. Please refresh the page.');
      });
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleGenerate = async () => {
    const hasAtLeastOne = Object.values(formData).some(val => val !== '');
    if (!hasAtLeastOne) {
      setError('Please select at least one option to generate a twin');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('http://localhost:5000/api/generate-twin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        throw new Error('Failed to generate twin');
      }

      const data = await response.json();
      setTwin(data);
      setShowChat(false);
      setMessages([]);
    } catch (err) {
      setError('Error generating twin. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const startChat = () => {
    const profile = twin.profile_dict;
    const welcomeMessage = `Hi! I'm from ${profile.city}. I usually shop at ${profile.favorite_app || 'various stores'}. Ask me anything about my grocery shopping!`;
    
    setMessages([{ role: 'assistant', content: welcomeMessage }]);
    setShowChat(true);
  };

  const sendMessage = async () => {
    if (!input.trim() || chatLoading) return;

    const userMessage = input.trim();
    setInput('');
    
    const newMessages = [...messages, { role: 'user', content: userMessage }];
    setMessages(newMessages);
    setChatLoading(true);

    try {
      const profile = twin.profile_text;
      const profileDict = twin.profile_dict;
      
      const systemPrompt = `You are roleplaying as a real grocery customer with the following profile:

${profile}

INSTRUCTIONS:
- Respond in first person as this customer
- Be natural and conversational
- Share opinions about grocery shopping based on your profile
- Use your actual data (spend amounts, apps, preferences) when relevant
- Feel free to add personality and context appropriate to your demographics
- Don't mention you're an AI or break character
- Keep responses 2-4 sentences unless asked for more detail
- If appropriate for ${profileDict.city}, you can mention local stores or context`;

      const apiMessages = [
        { role: 'user', content: systemPrompt },
        { role: 'assistant', content: 'I understand. I will respond as this customer authentically.' },
        ...newMessages.map(msg => ({
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: msg.content
        }))
      ];

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 500,
          messages: apiMessages
        })
      });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      const data = await response.json();
      const assistantResponse = data.content[0].text;

      setMessages([...newMessages, { role: 'assistant', content: assistantResponse }]);
    } catch (error) {
      console.error("Error:", error);
      setMessages([...newMessages, { 
        role: 'assistant', 
        content: "Sorry, I'm having trouble responding. Can you try again?" 
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const resetTwin = () => {
    setTwin(null);
    setShowChat(false);
    setMessages([]);
    setFormData({
      city: '',
      age_band: '',
      gender: '',
      income_band: ''
    });
  };

  if (!options) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-purple-600 mx-auto mb-4" />
          <p className="text-gray-600">{error || 'Loading Customer Twin Generator...'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-3 mb-2">
            <Sparkles className="w-8 h-8 text-purple-600" />
            <h1 className="text-3xl font-bold text-gray-800">Customer Twin Generator</h1>
          </div>
          <p className="text-gray-600">Create realistic customer personas and chat with them</p>
        </div>

        {!twin ? (
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-2xl mx-auto">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Define Your Customer</h2>
            
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">City (Optional)</label>
                <select
                  value={formData.city}
                  onChange={(e) => setFormData({...formData, city: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                >
                  <option value="">-- Select City --</option>
                  {options.cities.map(city => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Age Range (Optional)</label>
                <select
                  value={formData.age_band}
                  onChange={(e) => setFormData({...formData, age_band: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                >
                  <option value="">-- Select Age Range --</option>
                  {options.age_bands.map(age => (
                    <option key={age} value={age}>{age}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Gender (Optional)</label>
                <div className="grid grid-cols-2 gap-3">
                  {options.genders.map(gender => (
                    <button
                      key={gender}
                      onClick={() => setFormData({...formData, gender: formData.gender === gender ? '' : gender})}
                      className={`px-4 py-2 rounded-lg font-medium transition-all text-sm ${
                        formData.gender === gender
                          ? 'bg-purple-600 text-white shadow-md'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {gender}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Household Income (Optional)</label>
                <select
                  value={formData.income_band}
                  onChange={(e) => setFormData({...formData, income_band: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                >
                  <option value="">-- Select Income Range --</option>
                  {options.income_bands.map(income => (
                    <option key={income} value={income}>{income}</option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full mt-6 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold rounded-lg hover:from-purple-700 hover:to-blue-700 disabled:from-gray-400 disabled:to-gray-400 transition-all shadow-lg hover:shadow-xl disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating Twin...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Generate Customer Twin
                </>
              )}
            </button>

            <p className="text-xs text-gray-500 mt-3 text-center">
              💡 Select at least one option to generate a realistic customer profile
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {!showChat ? (
              <div className="bg-white rounded-2xl shadow-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-gray-800">Your Customer Twin</h2>
                  <button
                    onClick={resetTwin}
                    className="flex items-center gap-2 px-3 py-2 text-sm text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                    New Twin
                  </button>
                </div>

                {twin.relaxed_filters && (
                  <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
                    ℹ️ No exact matches found. Some constraints were relaxed.
                  </div>
                )}

                <div className="mb-4">
                  <p className="text-gray-700 leading-relaxed">
                    {twin.profile_text}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 p-4 bg-gray-50 rounded-lg mb-4 text-sm">
                  {Object.entries(twin.profile_dict).map(([key, value]) => (
                    value !== null && (
                      <div key={key}>
                        <span className="font-semibold text-gray-600 capitalize">
                          {key.replace(/_/g, ' ')}:
                        </span>
                        <span className="ml-2 text-gray-800">
                          {typeof value === 'number' ? value.toFixed(1) : value || 'N/A'}
                        </span>
                      </div>
                    )
                  ))}
                </div>

                <button
                  onClick={startChat}
                  className="w-full px-6 py-3 bg-gradient-to-r from-green-600 to-teal-600 text-white font-semibold rounded-lg hover:from-green-700 hover:to-teal-700 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-5 h-5" />
                  Start Chatting with This Customer
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-xl flex flex-col" style={{height: '70vh'}}>
                <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center">
                      <User className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-800 text-sm">Customer from {twin.profile_dict.city}</h3>
                      <p className="text-xs text-gray-600">{twin.profile_dict.age_band} • {twin.profile_dict.gender}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowChat(false)}
                    className="px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    View Profile
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-3">
                  {messages.map((message, index) => (
                    <div
                      key={index}
                      className={`flex gap-2 mb-3 ${
                        message.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {message.role === 'assistant' && (
                        <div className="w-7 h-7 bg-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                          <Bot className="w-4 h-4 text-white" />
                        </div>
                      )}
                      <div
                        className={`max-w-xl px-3 py-2 rounded-2xl text-sm ${
                          message.role === 'user'
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{message.content}</p>
                      </div>
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="flex gap-2 mb-3">
                      <div className="w-7 h-7 bg-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                      <div className="bg-gray-100 px-3 py-2 rounded-2xl">
                        <Loader2 className="w-4 h-4 text-purple-600 animate-spin" />
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <div className="px-4 py-3 border-t border-gray-200">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Ask about shopping habits, preferences..."
                      className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      disabled={chatLoading}
                    />
                    <button
                      onClick={sendMessage}
                      disabled={chatLoading || !input.trim()}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TwinGeneratorApp;
