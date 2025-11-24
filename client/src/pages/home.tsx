import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Bot, Send, Sparkles, User, RefreshCw, MessageCircle, Users, Bug, MessageSquare } from "lucide-react";
import { SpendingChart } from "@/components/charts/spending-chart";
import type { DemographicOptions, TwinResponse, ChatMessage, TwinPreferences } from "@shared/schema";

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [currentProfile, setCurrentProfile] = useState<TwinResponse | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [mobileView, setMobileView] = useState<'chat' | 'profile'>('chat');
  const [isMobile, setIsMobile] = useState(false);
  const [debugMode, setDebugMode] = useState(false);

  // Detect mobile on mount and window resize
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Demographic filter states
  const [selectedCity, setSelectedCity] = useState<string>("");
  const [selectedAgeBand, setSelectedAgeBand] = useState<string>("");
  const [selectedGender, setSelectedGender] = useState<string>("");
  const [selectedIncome, setSelectedIncome] = useState<string>("");
  const [selectedOccupation, setSelectedOccupation] = useState<string>("");

  // Fetch demographic options
  const { data: options, isLoading: optionsLoading } = useQuery<DemographicOptions>({
    queryKey: ['/api/options'],
  });

  // Generate twin mutation
  const generateTwinMutation = useMutation({
    mutationFn: async (preferences: TwinPreferences) => {
      return await apiRequest<TwinResponse>('POST', '/api/generate-twin', preferences);
    },
    onSuccess: (data) => {
      console.log('Received twin data:', {
        hasProfileText: !!data.profile_text,
        hasProfileDict: !!data.profile_dict,
        profileTextLength: data.profile_text?.length,
        keys: Object.keys(data)
      });
      setCurrentProfile(data);
      const personaName = data.profile_dict?.name || 'Customer';
      const welcomeMessage: ChatMessage = {
        id: Date.now().toString(),
        role: 'assistant',
        content: `Hi there! I'm ${personaName}. ${data.profile_text || 'Nice to meet you!'} Feel free to ask me anything about my shopping habits!`,
        timestamp: Date.now(),
      };
      setMessages([welcomeMessage]);
    },
  });

  // Send chat message mutation
  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest<{ message: string }>('POST', '/api/chat', {
        message,
        context: {
          has_profile: !!currentProfile,
          profile_text: currentProfile?.profile_text,
          chat_system_prompt: (currentProfile as any)?.chat_system_prompt,
        },
      });
      return response.message;
    },
    onMutate: () => {
      setIsTyping(true);
    },
    onSuccess: (responseMessage) => {
      setIsTyping(false);
      const assistantMessage: ChatMessage = {
        id: Date.now().toString() + '-assistant',
        role: 'assistant',
        content: responseMessage,
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, assistantMessage]);
    },
    onError: (error: any) => {
      setIsTyping(false);
      const errorContent = error?.message || "I encountered an error processing your request. Please try again.";
      const errorMessage: ChatMessage = {
        id: Date.now().toString() + '-error',
        role: 'assistant',
        content: errorContent,
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, errorMessage]);
    },
  });

  const handleGenerateTwin = () => {
    const preferences: TwinPreferences = {
      city: selectedCity || undefined,
      age_band: selectedAgeBand || undefined,
      gender: selectedGender || undefined,
      income_band: selectedIncome || undefined,
      occupation: selectedOccupation || undefined,
    };

    if (!preferences.city && !preferences.age_band && !preferences.gender && !preferences.income_band && !preferences.occupation) {
      return;
    }

    generateTwinMutation.mutate(preferences);
  };

  // Debug mode: extract field names from questions like "What is your planning_style_index?"
  const extractFieldFromQuestion = (question: string): string | null => {
    // Match field names: can have letters, numbers, underscores, and maintain their case in the question
    const fieldMatch = question.match(/\b([a-zA-Z0-9_]+(?:_[a-zA-Z0-9]+)*)\b/g);
    if (!fieldMatch) return null;
    
    // Check against known profile fields
    const knownFields = currentProfile?.profile_dict ? Object.keys(currentProfile.profile_dict) : [];
    console.log('[DEBUG] Extracted words from question:', fieldMatch);
    console.log('[DEBUG] Known fields available:', knownFields.length);
    
    for (const field of fieldMatch) {
      const lowerField = field.toLowerCase();
      const found = knownFields.find(f => f.toLowerCase() === lowerField);
      if (found) {
        console.log('[DEBUG] Matched field:', field, '→', found);
        return found; // Return exact key with correct casing
      }
    }
    console.log('[DEBUG] No field matched. Checked:', fieldMatch.slice(0, 5));
    return null;
  };

  const getDebugResponse = (fieldName: string): string => {
    if (!currentProfile?.profile_dict) return "No profile data available";
    
    const key = Object.keys(currentProfile.profile_dict).find(
      k => k.toLowerCase() === fieldName.toLowerCase()
    );
    
    if (!key) return `Field "${fieldName}" not found in profile`;
    
    const value = (currentProfile.profile_dict as any)[key];
    // Format value: numbers as-is, strings without quotes, null as 'null'
    const formattedValue = value === null ? 'null' : value === undefined ? 'undefined' : String(value);
    return `[DEBUG] ${key}: ${formattedValue}`;
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || chatMutation.isPending) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString() + '-user',
      role: 'user',
      content: inputMessage,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMessage]);

    // Handle debug mode
    if (debugMode) {
      console.log('[DEBUG MODE] Checking for field in:', inputMessage);
      const fieldName = extractFieldFromQuestion(inputMessage);
      console.log('[DEBUG MODE] Extracted field:', fieldName);
      if (fieldName) {
        const debugResponse = getDebugResponse(fieldName);
        const assistantMessage: ChatMessage = {
          id: Date.now().toString() + '-debug',
          role: 'assistant',
          content: debugResponse,
          timestamp: Date.now(),
        };
        setMessages(prev => [...prev, assistantMessage]);
        setInputMessage("");
        return;
      }
    }

    chatMutation.mutate(inputMessage);
    setInputMessage("");
  };

  const handleReset = () => {
    setCurrentProfile(null);
    setMessages([]);
    setSelectedCity("");
    setSelectedAgeBand("");
    setSelectedGender("");
    setSelectedIncome("");
    setSelectedOccupation("");
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen w-full bg-background">
      {/* Mobile Tabs */}
      {isMobile && currentProfile && (
        <div className="flex gap-0 border-b bg-background sticky top-0 z-10">
          <button
            onClick={() => setMobileView('chat')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium transition-colors ${
              mobileView === 'chat'
                ? 'border-b-2 border-primary text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            data-testid="tab-chat"
          >
            <MessageCircle className="w-4 h-4" />
            Chat
          </button>
          <button
            onClick={() => setMobileView('profile')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium transition-colors ${
              mobileView === 'profile'
                ? 'border-b-2 border-primary text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            data-testid="tab-profile"
          >
            <Users className="w-4 h-4" />
            Profile
          </button>
        </div>
      )}

      {/* Chat Section */}
      <div className={`flex flex-col w-full lg:w-2/5 h-full ${currentProfile && isMobile && mobileView !== 'chat' ? 'hidden' : ''} lg:flex lg:border-r`}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10">
              <Bot className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-semibold">Customer Twin Chat</h1>
                {debugMode && <Badge variant="secondary" className="text-xs">Debug Mode</Badge>}
              </div>
              <p className="text-sm text-muted-foreground">{debugMode ? 'Technical profile validation' : 'AI-powered insights'}</p>
            </div>
          </div>
          {currentProfile && (
            <div className="flex items-center gap-2">
              <Button
                variant={debugMode ? "default" : "outline"}
                size="sm"
                onClick={() => setDebugMode(!debugMode)}
                className="gap-2"
                data-testid="button-debug"
              >
                <Bug className="w-4 h-4" />
                Debug
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleReset}
                data-testid="button-reset"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>

        {/* Messages Area */}
        <ScrollArea className="flex-1 p-6">
          {messages.length === 0 && !currentProfile && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="flex items-center justify-center w-16 h-16 mb-4 rounded-2xl bg-muted">
                <Sparkles className="w-8 h-8 text-muted-foreground" />
              </div>
              <h2 className="mb-2 text-xl font-semibold">Generate a Customer Twin</h2>
              <p className="text-sm text-muted-foreground max-w-xs">
                Select demographic filters on the right to create a customer profile, then chat with AI to explore insights.
              </p>
            </div>
          )}

          <div className="space-y-4" data-testid="messages-container">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                data-testid={`message-${msg.role}-${msg.id}`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 shrink-0">
                    <Bot className="w-4 h-4 text-primary" />
                  </div>
                )}
                <div
                  className={`rounded-2xl px-4 py-3 max-w-lg ${
                    msg.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted'
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                </div>
                {msg.role === 'user' && (
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-secondary shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="flex gap-3" data-testid="typing-indicator">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 shrink-0">
                  <Bot className="w-4 h-4 text-primary" />
                </div>
                <div className="rounded-2xl px-4 py-3 bg-muted">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="p-4 border-t">
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <Input
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={currentProfile ? "Ask about this customer..." : "Generate a profile first"}
              disabled={!currentProfile || chatMutation.isPending}
              className="flex-1"
              data-testid="input-message"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!currentProfile || !inputMessage.trim() || chatMutation.isPending}
              data-testid="button-send"
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </div>

      {/* Profile & Filters Section */}
      <div className={`flex flex-col w-full lg:w-3/5 h-full ${currentProfile && isMobile && mobileView !== 'profile' ? 'hidden' : ''} lg:flex`}>
        {!currentProfile ? (
          <div className="flex flex-col h-full">
            {/* Generate Profile Form */}
            <div className="p-6 space-y-6">
              <div>
                <h2 className="text-2xl font-semibold mb-2">Generate Customer Twin</h2>
                <p className="text-muted-foreground">
                  Select demographic preferences to find a matching customer profile
                </p>
              </div>

              {optionsLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="space-y-2">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Select value={selectedCity} onValueChange={setSelectedCity}>
                      <SelectTrigger id="city" data-testid="select-city">
                        <SelectValue placeholder="Select city" />
                      </SelectTrigger>
                      <SelectContent>
                        {options?.cities.map(city => (
                          <SelectItem key={city} value={city}>{city}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="age">Age Band</Label>
                    <Select value={selectedAgeBand} onValueChange={setSelectedAgeBand}>
                      <SelectTrigger id="age" data-testid="select-age">
                        <SelectValue placeholder="Select age band" />
                      </SelectTrigger>
                      <SelectContent>
                        {options?.age_bands.map(age => (
                          <SelectItem key={age} value={age}>{age}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="gender">Gender</Label>
                    <Select value={selectedGender} onValueChange={setSelectedGender}>
                      <SelectTrigger id="gender" data-testid="select-gender">
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        {options?.genders.map(gender => (
                          <SelectItem key={gender} value={gender}>{gender}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="income">Income Band</Label>
                    <Select value={selectedIncome} onValueChange={setSelectedIncome}>
                      <SelectTrigger id="income" data-testid="select-income">
                        <SelectValue placeholder="Select income band" />
                      </SelectTrigger>
                      <SelectContent>
                        {options?.income_bands.map(income => (
                          <SelectItem key={income} value={income}>{income}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="occupation">Occupation</Label>
                    <Select value={selectedOccupation} onValueChange={setSelectedOccupation}>
                      <SelectTrigger id="occupation" data-testid="select-occupation">
                        <SelectValue placeholder="Select occupation" />
                      </SelectTrigger>
                      <SelectContent>
                        {options?.occupations.map(occupation => (
                          <SelectItem key={occupation} value={occupation}>{occupation}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Button
                    onClick={handleGenerateTwin}
                    disabled={generateTwinMutation.isPending || (!selectedCity && !selectedAgeBand && !selectedGender && !selectedIncome && !selectedOccupation)}
                    className="w-full"
                    size="lg"
                    data-testid="button-generate"
                  >
                    {generateTwinMutation.isPending ? "Generating..." : "Generate Customer Twin"}
                  </Button>
                </div>
              )}
            </div>
          </div>
        ) : currentProfile && currentProfile.profile_dict ? (
          <ScrollArea className="h-full">
            <div className="p-6 space-y-6">
              {/* Profile Header */}
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl font-semibold mb-2">Customer Profile</h2>
                  {currentProfile.relaxed_filters && (
                    <Badge variant="secondary" className="mb-2">
                      Relaxed Filters Applied
                    </Badge>
                  )}
                </div>
              </div>

              {/* Demographics Card */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Demographics</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">City</p>
                    <p className="font-medium" data-testid="text-city">{currentProfile.profile_dict.city}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Age Band</p>
                    <p className="font-medium" data-testid="text-age">{currentProfile.profile_dict.age_band}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Gender</p>
                    <p className="font-medium" data-testid="text-gender">{currentProfile.profile_dict.gender}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Income Band</p>
                    <p className="font-medium" data-testid="text-income">{currentProfile.profile_dict.income_band}</p>
                  </div>
                  {currentProfile.profile_dict.occupation && (
                    <div className="col-span-2">
                      <p className="text-sm text-muted-foreground">Occupation</p>
                      <p className="font-medium">{currentProfile.profile_dict.occupation}</p>
                    </div>
                  )}
                </div>
              </Card>

              {/* Financial Behavior Card */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Financial Behavior</h3>
                <div className="grid grid-cols-2 gap-4">
                  {currentProfile.profile_dict.total_grocery_spend_num !== undefined && (
                    <div>
                      <p className="text-sm text-muted-foreground">Total Monthly Spend</p>
                      <p className="text-xl font-semibold" data-testid="text-total-spend">
                        ₹{Math.round(currentProfile.profile_dict.total_grocery_spend_num).toLocaleString('en-IN')}
                      </p>
                    </div>
                  )}
                  {currentProfile.profile_dict.online_grocery_spend_num !== undefined && (
                    <div>
                      <p className="text-sm text-muted-foreground">Online Spend</p>
                      <p className="text-xl font-semibold" data-testid="text-online-spend">
                        ₹{Math.round(currentProfile.profile_dict.online_grocery_spend_num).toLocaleString('en-IN')}
                      </p>
                    </div>
                  )}
                  {currentProfile.profile_dict.online_tenure_years !== undefined && (
                    <div>
                      <p className="text-sm text-muted-foreground">Online Shopping Tenure</p>
                      <p className="font-medium">{currentProfile.profile_dict.online_tenure_years.toFixed(1)} years</p>
                    </div>
                  )}
                  {currentProfile.profile_dict.favorite_app && (
                    <div>
                      <p className="text-sm text-muted-foreground">Favorite App</p>
                      <p className="font-medium">{currentProfile.profile_dict.favorite_app}</p>
                    </div>
                  )}
                </div>
              </Card>

              {/* Shopping Behavior Card */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Shopping Behavior</h3>
                <div className="space-y-4">
                  {currentProfile.profile_dict.planning_style_index !== undefined && (
                    <div>
                      <p className="text-sm text-muted-foreground">Planning</p>
                      <p className="font-medium" data-testid="text-planning">
                        {currentProfile.profile_dict.planning_style_index < 2 ? 'Ad-hoc shopper' : 'Planned shopper'}
                      </p>
                    </div>
                  )}
                  {currentProfile.profile_dict.planned_monthly_freq_num !== undefined && (
                    <div>
                      <p className="text-sm text-muted-foreground">Frequency</p>
                      <p className="font-medium" data-testid="text-frequency">
                        {currentProfile.profile_dict.planned_monthly_freq_num.toFixed(1)}x per month
                      </p>
                    </div>
                  )}
                </div>
              </Card>

              {/* Qualitative Voice Card */}
              {currentProfile.qualitative_match && currentProfile.qualitative_match.top_matches.length > 0 && (
                <Card className="p-6">
                  <div className="flex items-center gap-2 mb-6">
                    <MessageSquare className="w-5 h-5 text-primary" />
                    <h3 className="text-lg font-semibold">Qualitative Voice</h3>
                    <span className="text-sm text-muted-foreground">({currentProfile.qualitative_match.top_matches.length} real respondents)</span>
                  </div>
                  
                  <div className="space-y-4">
                    {currentProfile.qualitative_match.top_matches.map((respondent: any, index: number) => {
                      // Determine weight badge color based on percentage
                      const weightPercent = (respondent.weight * 100).toFixed(0);
                      const weightNum = parseInt(weightPercent);
                      let weightColor = 'bg-blue-100 text-blue-700';
                      if (weightNum >= 40) {
                        weightColor = 'bg-purple-100 text-purple-700';
                      } else if (weightNum >= 30) {
                        weightColor = 'bg-indigo-100 text-indigo-700';
                      }
                      
                      return (
                        <div
                          key={index}
                          className="p-4 rounded-lg border border-border bg-background hover-elevate transition-all"
                          data-testid={`respondent-${index + 1}`}
                        >
                          {/* Header with title and weight badge */}
                          <div className="flex items-start justify-between mb-2">
                            <h4 className="font-semibold text-sm">Respondent {index + 1}</h4>
                            <Badge className={`${weightColor} text-xs font-semibold`}>
                              {weightPercent}% weight
                            </Badge>
                          </div>
                          
                          {/* Demographics line */}
                          <p className="text-xs text-muted-foreground mb-2">
                            {respondent.age}yo {respondent.gender} • {respondent.location} • ₹{respondent.income_L}L income
                          </p>
                          
                          {/* Distance metric */}
                          {respondent.distance !== undefined && (
                            <p className="text-xs text-muted-foreground mb-3">
                              Distance: {respondent.distance.toFixed(3)}
                            </p>
                          )}
                          
                          {/* Key insights with bullet points */}
                          {respondent.key_insights && respondent.key_insights.length > 0 && (
                            <div className="space-y-1">
                              {respondent.key_insights.map((insight: string, insightIdx: number) => (
                                <p key={insightIdx} className="text-sm text-foreground flex items-start gap-2">
                                  <span className="text-primary mt-1 flex-shrink-0">•</span>
                                  <span>{insight}</span>
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}

              {/* Spending Chart */}
              {currentProfile.profile_dict.total_grocery_spend_num !== undefined &&
                currentProfile.profile_dict.online_grocery_spend_num !== undefined && (
                <SpendingChart
                  totalSpend={currentProfile.profile_dict.total_grocery_spend_num}
                  onlineSpend={currentProfile.profile_dict.online_grocery_spend_num}
                  data-testid="chart-spending"
                />
              )}

            </div>
          </ScrollArea>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="space-y-4">
              <Skeleton className="h-10 w-64" />
              <Skeleton className="h-32 w-80" />
              <Skeleton className="h-32 w-80" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
