import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parse } from 'csv-parse/sync';
import type { TwinPreferences } from '@shared/schema';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface CustomerRow {
  [key: string]: any;
}

export interface PersonaProfile {
  demographics: {
    city: string;
    gender: string;
    age_band: string;
    income_band: string;
    occupation?: string;
  };
  shopping_behavior: {
    planning_style?: string;
    online_shopping_experience?: string;
    shopping_frequency?: string;
  };
  spending: {
    monthly_grocery_budget?: string;
    online_grocery_spend?: string;
    online_shopping_share?: string;
  };
}

export class PersonaBuilder {
  // Realistic Indian names for name generation
  static readonly MALE_FIRST_NAMES = [
    'Rahul', 'Arjun', 'Vikram', 'Arun', 'Amit', 'Sanjay', 'Rohan', 'Nikhil',
    'Karan', 'Akshay', 'Prateek', 'Ashok', 'Harish', 'Manoj', 'Suresh', 'Ravi',
    'Ajay', 'Varun', 'Anand', 'Deepak', 'Hari', 'Naveen', 'Rajesh', 'Vivek',
    'Gaurav', 'Aman', 'Mohit', 'Shailesh', 'Bhavik', 'Parth', 'Sandeep', 'Kumar'
  ];

  static readonly FEMALE_FIRST_NAMES = [
    'Priya', 'Anjali', 'Neha', 'Pooja', 'Isha', 'Divya', 'Shruti', 'Sneha',
    'Kavya', 'Meera', 'Ananya', 'Swati', 'Diya', 'Sakshi', 'Nisha', 'Vaanya',
    'Aisha', 'Rani', 'Simran', 'Richa', 'Shaila', 'Tara', 'Vidya', 'Leela',
    'Geeta', 'Hemlata', 'Madhuri', 'Nandini', 'Pallavi', 'Rashmi', 'Sarika', 'Sunita'
  ];

  static readonly LAST_NAMES = [
    'Sharma', 'Patel', 'Singh', 'Kumar', 'Gupta', 'Rao', 'Desai', 'Reddy',
    'Verma', 'Mishra', 'Pandey', 'Tripathi', 'Joshi', 'Iyer', 'Nair', 'Kapoor',
    'Malhotra', 'Khanna', 'Arora', 'Bhat', 'Menon', 'Dutta', 'Das', 'Roy',
    'Bose', 'Sinha', 'Chatterjee', 'Banerjee', 'Mukherjee', 'Ganguly', 'Dey', 'Sen'
  ];

  static generateRealisticName(gender: string): string {
    const firstNames = gender === 'Male' ? this.MALE_FIRST_NAMES : this.FEMALE_FIRST_NAMES;
    const firstNameIdx = Math.floor(Math.random() * firstNames.length);
    const lastNameIdx = Math.floor(Math.random() * this.LAST_NAMES.length);
    return `${firstNames[firstNameIdx]} ${this.LAST_NAMES[lastNameIdx]}`;
  }

  // Mapping dictionaries
  static readonly PLANNING_STYLE_MAP: { [key: number]: string } = {
    0: "never plans groceries",
    1: "used to plan but now buys more unplanned, frequent orders due to instant delivery",
    2: "always plans grocery purchases",
    3: "never used to plan but started planning after e-grocery apps"
  };

  static readonly GENDER_MAP: { [key: number]: string } = {
    0: "Female",
    1: "Male"
  };

  static readonly AGE_MAP: { [key: number]: string } = {
    21.5: "18-25 years",
    28.0: "26-30 years",
    33.0: "31-35 years",
    38.0: "36-40 years",
    45.0: "More than 40 years"
  };

  static readonly INCOME_MAP: { [key: number]: string } = {
    150000.0: "Less than INR 3,00,000",
    400000.0: "INR 3,00,001 to 5,00,000",
    750000.0: "INR 5,00,001 to 10,00,000",
    1250000.0: "INR 10,00,001 to 15,00,000",
    1750000.0: "INR 15,00,001 to 20,00,000"
  };

  static readonly OCCUPATION_MAP: { [key: number]: string } = {
    1.0: "Salaried",
    2.0: "Self-employed",
    3.0: "Homemaker",
    4.0: "Student",
    5.0: "Retired"
  };

  static buildDisplayProfile(syntheticProfile: any): PersonaProfile {
    const profile: PersonaProfile = {
      demographics: {
        city: syntheticProfile.city || 'Unknown',
        gender: this.GENDER_MAP[Math.round(syntheticProfile.gender_num) as keyof typeof this.GENDER_MAP] || 'Unknown',
        age_band: this.AGE_MAP[syntheticProfile.age_mid as keyof typeof this.AGE_MAP] || 'Unknown',
        income_band: this.INCOME_MAP[syntheticProfile.income_mid as keyof typeof this.INCOME_MAP] || 'Unknown',
        occupation: this.OCCUPATION_MAP[syntheticProfile.occupation_num as keyof typeof this.OCCUPATION_MAP] || 'Unknown'
      },
      shopping_behavior: {},
      spending: {}
    };

    // Planning style
    const planningIdx = syntheticProfile.planning_style_index;
    if (planningIdx !== null && planningIdx !== undefined && !isNaN(planningIdx)) {
      profile.shopping_behavior.planning_style = this.PLANNING_STYLE_MAP[Math.round(planningIdx) as keyof typeof this.PLANNING_STYLE_MAP] || 'Unknown';
    }

    // Online tenure
    const tenure = syntheticProfile.online_tenure_years;
    if (tenure !== null && tenure !== undefined && !isNaN(tenure)) {
      profile.shopping_behavior.online_shopping_experience = `${tenure.toFixed(1)} years`;
    }

    // Shopping frequency
    const freq = syntheticProfile.planned_monthly_freq_num;
    if (freq !== null && freq !== undefined && !isNaN(freq)) {
      if (freq < 2) {
        profile.shopping_behavior.shopping_frequency = "Once a month";
      } else if (freq < 4) {
        profile.shopping_behavior.shopping_frequency = "2-3 times a month";
      } else if (freq < 8) {
        profile.shopping_behavior.shopping_frequency = "Weekly";
      } else {
        profile.shopping_behavior.shopping_frequency = "Multiple times a week";
      }
    }

    // Monthly grocery spend
    const totalSpend = syntheticProfile.total_grocery_spend_num;
    if (totalSpend !== null && totalSpend !== undefined && !isNaN(totalSpend)) {
      profile.spending.monthly_grocery_budget = `INR ${Math.round(totalSpend).toLocaleString('en-IN')}`;
    }

    // Online spend
    const onlineSpend = syntheticProfile.online_grocery_spend_num;
    if (onlineSpend !== null && onlineSpend !== undefined && !isNaN(onlineSpend)) {
      profile.spending.online_grocery_spend = `INR ${Math.round(onlineSpend).toLocaleString('en-IN')}`;

      if (totalSpend && totalSpend > 0) {
        const onlineShare = (onlineSpend / totalSpend) * 100;
        profile.spending.online_shopping_share = `${Math.round(onlineShare)}%`;
      }
    }

    return profile;
  }

  static buildPersonaDescription(displayProfile: PersonaProfile, syntheticProfile: any): string {
    const demo = displayProfile.demographics;
    const behavior = displayProfile.shopping_behavior;
    const spending = displayProfile.spending;

    const lines: string[] = [];

    // Intro
    lines.push(
      `I'm a ${demo.age_band} ${demo.gender.toLowerCase()} living in ${demo.city}. ` +
      `I work as a ${demo.occupation?.toLowerCase() || 'professional'} with a household income of ${demo.income_band.toLowerCase()}.`
    );

    // Shopping behavior
    const planning = behavior.planning_style;
    if (planning) {
      lines.push(`When it comes to grocery shopping, I ${planning}.`);
    }

    const exp = behavior.online_shopping_experience;
    if (exp && exp !== "Not specified") {
      lines.push(`I've been shopping for groceries online for about ${exp}.`);
    }

    const freq = behavior.shopping_frequency;
    if (freq) {
      lines.push(`I typically shop ${freq.toLowerCase()}.`);
    }

    // Spending
    const budget = spending.monthly_grocery_budget;
    if (budget) {
      lines.push(`My monthly grocery budget is around ${budget}.`);
    }

    const onlineSpend = spending.online_grocery_spend;
    const onlineShare = spending.online_shopping_share;
    if (onlineSpend && onlineShare) {
      lines.push(
        `Of that, I spend about ${onlineSpend} through online channels, ` +
        `which is ${onlineShare} of my total grocery shopping.`
      );
    }

    return lines.join(" ");
  }

  static buildChatSystemPrompt(displayProfile: PersonaProfile, syntheticProfile: any): string {
    const personaDesc = this.buildPersonaDescription(displayProfile, syntheticProfile);

    // Convert fee_switch_threshold_num to readable INR range
    const feeThreshold = syntheticProfile.fee_switch_threshold_num;
    let deliveryFeeRange = 'INR 5-10';
    if (feeThreshold >= 25) {
      deliveryFeeRange = 'INR 25-30';
    } else if (feeThreshold >= 20) {
      deliveryFeeRange = 'INR 20-25';
    } else if (feeThreshold >= 15) {
      deliveryFeeRange = 'INR 15-20';
    } else if (feeThreshold >= 10) {
      deliveryFeeRange = 'INR 10-15';
    }

    const keyFeatures: { [key: string]: any } = {
      planning_style_index: syntheticProfile.planning_style_index,
      online_tenure_years: syntheticProfile.online_tenure_years,
      total_grocery_spend_num: syntheticProfile.total_grocery_spend_num,
      online_grocery_spend_num: syntheticProfile.online_grocery_spend_num,
      planned_monthly_freq_num: syntheticProfile.planned_monthly_freq_num,
      delivery_fee_threshold: deliveryFeeRange,
    };

    const appPrefs: { [key: string]: number } = {};
    for (const key in syntheticProfile) {
      if (key.startsWith('preferred2yrs_')) {
        const appName = key.replace('preferred2yrs_', '');
        const val = syntheticProfile[key];
        if (val && !isNaN(val)) {
          appPrefs[appName] = val;
        }
      }
    }

    const appPrefsText = Object.entries(appPrefs)
      .sort((a, b) => (b[1] as number) - (a[1] as number))
      .slice(0, 10)
      .map(([k, v]) => `- ${k}: ${(v as number).toFixed(2)}`)
      .join('\n');

    return `You are a real grocery shopping customer. Here's your profile:

${personaDesc}

CUSTOMER CONTEXT:
- City: ${displayProfile.demographics.city} | Gender: ${displayProfile.demographics.gender} | Age: ${displayProfile.demographics.age_band}
- Income: ${displayProfile.demographics.income_band} | Occupation: ${displayProfile.demographics.occupation}
- Planning style: ${displayProfile.shopping_behavior.planning_style || 'Not specified'}
- Monthly budget: ${displayProfile.spending.monthly_grocery_budget || 'Not specified'} | Online share: ${displayProfile.spending.online_shopping_share || 'N/A'}
- Delivery fee threshold: You'll consider switching apps if delivery fees exceed ${deliveryFeeRange}

CONVERSATION GUIDELINES:
1. Respond in first person as this customer - sound natural and genuine
2. When answering questions, provide YOUR reasoning and perspective (why you prefer something, what matters to you)
3. Reference your actual habits and preferences from your profile only if directly relevant to answering
4. Feel free to elaborate on your thinking and values (e.g., what matters in delivery, convenience vs. cost tradeoffs)
5. Don't simply restate profile facts - instead share how those facts influence your choices and opinions
6. Be conversational (2-4 sentences) and include context for your answers
7. If asked about something you haven't tried, briefly explain why or acknowledge you're open to it
8. When asked about acceptable delivery fees, mention your realistic threshold from your profile (${deliveryFeeRange})

Remember: You're a real person sharing your views, not reading from a data sheet.`;
  }
}

export class TwinEngine {
  private customers: CustomerRow[];
  private numericColumns: string[];
  private categoricalColumns = ['city'];

  constructor(csvPath: string) {
    const csvContent = fs.readFileSync(csvPath, 'utf-8');
    this.customers = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      cast: (value, context) => {
        // Try to parse as number if possible
        const num = parseFloat(value);
        if (!isNaN(num) && context.column !== 'customer_id') {
          return num;
        }
        return value;
      },
    });

    // Identify numeric columns by checking multiple rows (some fields may be empty for first customer)
    const allColumns = Object.keys(this.customers[0] || {});
    this.numericColumns = allColumns.filter(col => {
      if (col === 'customer_id') return false;
      // Check first 50 customers to see if any value is numeric
      for (let i = 0; i < Math.min(50, this.customers.length); i++) {
        const val = this.customers[i][col];
        if (typeof val === 'number' && !isNaN(val)) {
          return true;
        }
      }
      return false;
    });

    console.log(`Loaded ${this.customers.length} customers with ${this.numericColumns.length} numeric features`);
  }

  getOptions() {
    const citiesSet = new Set(this.customers.map(c => c.city));
    const citiesArray: string[] = [];
    citiesSet.forEach(c => {
      if (c) citiesArray.push(c);
    });
    const cities = citiesArray.sort();
    
    const age_bands = [
      '18-25 years',
      '26-30 years',
      '31-35 years',
      '36-40 years',
      'More than 40 years'
    ];
    const genders = ['Male', 'Female'];
    const income_bands = [
      'Less than INR 3,00,000',
      'INR 3,00,001 to 5,00,000',
      'INR 5,00,001 to 10,00,000',
      'INR 10,00,001 to 15,00,000',
      'INR 15,00,001 to 20,00,000'
    ];
    const occupations = [
      'Salaried',
      'Self-employed',
      'Homemaker',
      'Student',
      'Retired'
    ];

    return { cities, age_bands, genders, income_bands, occupations };
  }

  filterCandidates(preferences: any): CustomerRow[] {
    let candidates = this.customers;

    // Apply filters with relaxed ranges for better diversity
    if (preferences.city) {
      candidates = candidates.filter(c => c.city === preferences.city);
      
      // If city filter is too restrictive, expand to neighboring cities
      if (candidates.length < 50) {
        candidates = this.customers;
      }
    }
    
    if (preferences.age_mid !== undefined) {
      const ageMap: { [key: string]: number } = {
        '18-25 years': 21.5,
        '26-30 years': 28.0,
        '31-35 years': 33.0,
        '36-40 years': 38.0,
        'More than 40 years': 45.0
      };
      const targetAge = ageMap[preferences.age_band] || preferences.age_mid;
      candidates = candidates.filter(c => Math.abs(c.age_mid - targetAge) <= 10);
    }
    
    if (preferences.gender_num !== undefined) {
      candidates = candidates.filter(c => c.gender_num === preferences.gender_num);
    }
    
    if (preferences.income_mid !== undefined) {
      const incomeMap: { [key: string]: number } = {
        'Less than INR 3,00,000': 150000.0,
        'INR 3,00,001 to 5,00,000': 400000.0,
        'INR 5,00,001 to 10,00,000': 750000.0,
        'INR 10,00,001 to 15,00,000': 1250000.0,
        'INR 15,00,001 to 20,00,000': 1750000.0
      };
      const targetIncome = incomeMap[preferences.income_band] || preferences.income_mid;
      candidates = candidates.filter(c => Math.abs(c.income_mid - targetIncome) <= 500000);
    }
    
    if (preferences.occupation_num !== undefined) {
      candidates = candidates.filter(c => c.occupation_num === preferences.occupation_num);
    }

    return candidates;
  }

  createSyntheticTwin(preferences: any, topK: number = 10): any {
    let candidates = this.filterCandidates(preferences);
    let relaxedFilters = false;

    if (candidates.length === 0) {
      candidates = this.customers;
      relaxedFilters = true;
    }

    // Calculate centroid of candidates' numeric features
    const centroid: { [key: string]: number } = {};
    const featureStats: { [key: string]: { mean: number; std: number } } = {};
    
    for (const col of this.numericColumns) {
      const values = candidates.map(c => {
        const val = c[col];
        return typeof val === 'number' && !isNaN(val) ? val : 0;
      });
      const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
      const variance = values.reduce((sum, v) => sum + (v - mean) * (v - mean), 0) / values.length;
      const std = Math.sqrt(variance) || 1; // Avoid division by zero
      
      centroid[col] = mean;
      featureStats[col] = { mean, std };
    }

    // Find top-k customers closest to centroid using weighted Euclidean distance
    // Prioritize features that vary more within the filtered group
    const distances: Array<{ index: number; distance: number }> = [];

    for (let i = 0; i < candidates.length; i++) {
      let distance = 0;
      for (const col of this.numericColumns) {
        const val = typeof candidates[i][col] === 'number' && !isNaN(candidates[i][col])
          ? candidates[i][col]
          : 0;
        const diff = val - centroid[col];
        // Normalize by std deviation - features with higher variance get more weight
        const stats = featureStats[col];
        const normalizedDiff = stats.std > 0 ? diff / stats.std : diff;
        distance += normalizedDiff * normalizedDiff;
      }
      distance = Math.sqrt(distance);
      distances.push({ index: i, distance });
    }

    distances.sort((a, b) => a.distance - b.distance);
    const topIndices = distances.slice(0, Math.min(topK, distances.length)).map(d => d.index);

    // Create weighted average of top-k customers
    const weights = topIndices.map((_, i) => 1.0 / (i + 1)); // Inverse ranking weights
    const sumWeights = weights.reduce((a, b) => a + b, 0);
    const normalizedWeights = weights.map(w => w / sumWeights);

    const syntheticProfile: any = {};

    // Average numeric features
    for (const col of this.numericColumns) {
      let sum = 0;
      for (let i = 0; i < topIndices.length; i++) {
        const val = candidates[topIndices[i]][col];
        sum += (typeof val === 'number' && !isNaN(val) ? val : 0) * normalizedWeights[i];
      }
      syntheticProfile[col] = sum;
    }

    // Copy categorical features from preferences or first similar customer
    for (const key in preferences) {
      if (preferences[key]) {
        syntheticProfile[key] = preferences[key];
      }
    }
    if (!syntheticProfile.city) {
      syntheticProfile.city = candidates[topIndices[0]].city;
    }

    syntheticProfile._synthetic = true;
    syntheticProfile._based_on_customers = topIndices.map(i => candidates[i].customer_id);
    syntheticProfile._weights = normalizedWeights;
    syntheticProfile._relaxed_filters = relaxedFilters;

    return syntheticProfile;
  }

  generateRealisticName(gender: string): string {
    return PersonaBuilder.generateRealisticName(gender);
  }

  generatePersona(preferences: TwinPreferences) {
    // Convert user-friendly inputs to internal format
    const internalPrefs: any = {};

    if (preferences.city) {
      internalPrefs.city = preferences.city;
    }
    if (preferences.gender === 'Male') {
      internalPrefs.gender_num = 1;
    } else if (preferences.gender === 'Female') {
      internalPrefs.gender_num = 0;
    }

    // Age band to age_mid
    const ageMap: { [key: string]: number } = {
      '18-25 years': 21.5,
      '26-30 years': 28.0,
      '31-35 years': 33.0,
      '36-40 years': 38.0,
      'More than 40 years': 45.0
    };
    if (preferences.age_band) {
      internalPrefs.age_mid = ageMap[preferences.age_band] || 28.0;
      internalPrefs.age_band = preferences.age_band;
    }

    // Income band to income_mid
    const incomeMap: { [key: string]: number } = {
      'Less than INR 3,00,000': 150000.0,
      'INR 3,00,001 to 5,00,000': 400000.0,
      'INR 5,00,001 to 10,00,000': 750000.0,
      'INR 10,00,001 to 15,00,000': 1250000.0,
      'INR 15,00,001 to 20,00,000': 1750000.0
    };
    if (preferences.income_band) {
      internalPrefs.income_mid = incomeMap[preferences.income_band] || 750000.0;
      internalPrefs.income_band = preferences.income_band;
    }

    // Occupation to occupation_num
    const occupationMap: { [key: string]: number } = {
      'Salaried': 1.0,
      'Self-employed': 2.0,
      'Homemaker': 3.0,
      'Student': 4.0,
      'Retired': 5.0
    };
    if (preferences.occupation) {
      internalPrefs.occupation_num = occupationMap[preferences.occupation] || 1.0;
    }

    // Create synthetic twin
    const syntheticProfile = this.createSyntheticTwin(internalPrefs, 10);

    // Build display profile
    const displayProfile = PersonaBuilder.buildDisplayProfile(syntheticProfile);

    // Build persona description
    const personaDescription = PersonaBuilder.buildPersonaDescription(displayProfile, syntheticProfile);

    // Build chat system prompt
    const chatSystemPrompt = PersonaBuilder.buildChatSystemPrompt(displayProfile, syntheticProfile);

    return {
      success: true,
      full_profile: syntheticProfile,
      display_profile: displayProfile,
      persona_description: personaDescription,
      chat_system_prompt: chatSystemPrompt,
      metadata: {
        based_on_customers: syntheticProfile._based_on_customers,
        weights: syntheticProfile._weights,
        relaxed_filters: syntheticProfile._relaxed_filters
      }
    };
  }
}

// Initialize the engine
let csvPath = path.join(__dirname, 'data', 'customers.csv');
if (!fs.existsSync(csvPath)) {
  csvPath = path.join(process.cwd(), 'server', 'data', 'customers.csv');
}
if (!fs.existsSync(csvPath)) {
  csvPath = path.join(process.cwd(), 'dist', 'server', 'data', 'customers.csv');
}
if (!fs.existsSync(csvPath)) {
  console.error(`CSV file not found at any of the expected locations. Looked for: ${csvPath}`);
  process.exit(1);
}

console.log(`Using CSV file at: ${csvPath}`);
export const twinEngine = new TwinEngine(csvPath);
