import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { parse } from 'csv-parse/sync';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface CustomerRow {
  customer_id: string;
  city: string;
  gender: string;
  occupation: string;
  age_band: string;
  income_band: string;
  online_tenure_years: number;
  planning_style_index: number;
  total_grocery_spend_num: number;
  online_grocery_spend_num: number;
  [key: string]: any;
}

interface TwinPreferences {
  city?: string;
  age_band?: string;
  gender?: string;
  income_band?: string;
}

interface CustomerProfile {
  name: string;
  city: string;
  age_band: string;
  income_band: string;
  gender: string;
  occupation?: string;
  online_tenure_years?: number;
  planning_style_index?: number;
  total_grocery_spend_num?: number;
  online_grocery_spend_num?: number;
  favorite_app?: string;
}

export class TwinEngine {
  private customers: CustomerRow[];
  private numericColumns: string[];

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

    // Identify numeric columns
    this.numericColumns = Object.keys(this.customers[0] || {}).filter(col => {
      if (col === 'customer_id') return false;
      return typeof this.customers[0][col] === 'number';
    });

    console.log(`Loaded ${this.customers.length} customers with ${this.numericColumns.length} numeric features`);
  }

  getOptions() {
    const cities = [...new Set(this.customers.map(c => c.city))].filter(Boolean).sort();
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
      'INR 15,00,001 to 20,00,000',
      'More than INR 20,00,000'
    ];

    return { cities, age_bands, genders, income_bands };
  }

  filterCandidates(preferences: TwinPreferences): CustomerRow[] {
    let candidates = this.customers;

    if (preferences.city) {
      candidates = candidates.filter(c => c.city === preferences.city);
    }
    if (preferences.age_band) {
      candidates = candidates.filter(c => c.age_band === preferences.age_band);
    }
    if (preferences.gender) {
      candidates = candidates.filter(c => c.gender === preferences.gender);
    }
    if (preferences.income_band) {
      candidates = candidates.filter(c => c.income_band === preferences.income_band);
    }

    return candidates;
  }

  pickNearest(candidates: CustomerRow[]): CustomerRow | null {
    if (candidates.length === 0) return null;
    if (candidates.length === 1) return candidates[0];

    // Calculate centroid of candidates' numeric features
    const centroid: { [key: string]: number } = {};
    for (const col of this.numericColumns) {
      const values = candidates.map(c => {
        const val = c[col];
        return typeof val === 'number' && !isNaN(val) ? val : 0;
      });
      centroid[col] = values.reduce((sum, v) => sum + v, 0) / values.length;
    }

    // Find customers close to centroid using Euclidean distance
    const distances: Array<{ customer: CustomerRow; distance: number }> = [];

    for (const customer of candidates) {
      let distance = 0;
      for (const col of this.numericColumns) {
        const val = typeof customer[col] === 'number' && !isNaN(customer[col]) 
          ? customer[col] 
          : 0;
        const diff = val - centroid[col];
        distance += diff * diff;
      }
      distance = Math.sqrt(distance);
      distances.push({ customer, distance });
    }

    // Sort by distance
    distances.sort((a, b) => a.distance - b.distance);

    // Find the distance threshold (within 5% of minimum distance)
    const minDistance = distances[0].distance;
    const threshold = minDistance * 1.05;
    
    // Get all candidates within threshold
    const closestCandidates = distances
      .filter(d => d.distance <= threshold)
      .map(d => d.customer);

    // Randomly pick from closest candidates for diversity
    return closestCandidates[Math.floor(Math.random() * closestCandidates.length)];
  }

  generateTwin(preferences: TwinPreferences) {
    // Remove any invalid keys
    const cleanPreferences = { ...preferences };
    delete (cleanPreferences as any).segment_k3;

    let candidates = this.filterCandidates(cleanPreferences);
    let relaxedFilters = false;

    // If no candidates, progressively relax filters
    if (candidates.length === 0) {
      // Try: city + age + gender
      candidates = this.filterCandidates({ 
        city: cleanPreferences.city, 
        age_band: cleanPreferences.age_band, 
        gender: cleanPreferences.gender 
      });
      
      if (candidates.length === 0) {
        // Try: city + gender (drop age)
        candidates = this.filterCandidates({ 
          city: cleanPreferences.city, 
          gender: cleanPreferences.gender 
        });
      }
      
      if (candidates.length === 0) {
        // Try: city + age (drop gender)
        candidates = this.filterCandidates({ 
          city: cleanPreferences.city, 
          age_band: cleanPreferences.age_band 
        });
      }
      
      if (candidates.length === 0) {
        // Try: just city
        candidates = this.filterCandidates({ 
          city: cleanPreferences.city 
        });
      }
      
      if (candidates.length === 0) {
        // Fall back to all customers
        candidates = this.customers;
      }
      
      relaxedFilters = true;
    }

    const nearest = this.pickNearest(candidates);
    if (!nearest) {
      throw new Error('No candidate found');
    }

    // Apply preferences to the base profile
    const twinRow = { ...nearest };
    if (cleanPreferences.city) twinRow.city = cleanPreferences.city;
    if (cleanPreferences.age_band) twinRow.age_band = cleanPreferences.age_band;
    if (cleanPreferences.gender) twinRow.gender = cleanPreferences.gender;
    if (cleanPreferences.income_band) twinRow.income_band = cleanPreferences.income_band;

    const profileText = this.buildProfileText(twinRow);
    const profileDict = this.buildProfileDict(twinRow);

    return {
      twin_row: twinRow,
      relaxed_filters: relaxedFilters,
      preferences: cleanPreferences,
      profile_text: profileText,
      profile_dict: profileDict,
    };
  }

  buildProfileText(row: CustomerRow): string {
    const city = row.city || 'Unknown city';
    const ageBand = row.age_band || 'Unknown age';
    const incomeBand = row.income_band || 'Unknown income';
    const gender = row.gender || 'Unknown gender';
    const occupation = row.occupation || 'Unknown occupation';

    const totalSpend = row.total_grocery_spend_num;
    const onlineSpend = row.online_grocery_spend_num;
    const onlineShare = totalSpend && onlineSpend && totalSpend > 0
      ? `${Math.round((onlineSpend / totalSpend) * 100)}%`
      : 'N/A';

    const planningStyleIndex = row.planning_style_index;
    const planningDescMap: { [key: number]: string } = {
      0: 'never plans groceries',
      1: 'used to plan but now buys more unplanned, frequent orders due to instant delivery',
      2: 'always plans grocery purchases',
      3: 'never used to plan but started planning after e-grocery apps',
    };
    const planningDesc = planningDescMap[planningStyleIndex] || 'has an unknown planning style';

    const tenure = row.online_tenure_years;
    const tenureDesc = tenure !== undefined && !isNaN(tenure)
      ? `has been ordering groceries online for about ${tenure.toFixed(1)} years`
      : 'has an unknown history with online groceries';

    // Find favorite app
    let favoriteApp = null;
    const freqCols = Object.keys(row).filter(k => k.startsWith('frequency_app_') && k.endsWith('_num'));
    if (freqCols.length > 0) {
      const freqVals = freqCols
        .map(col => ({ col, val: row[col] }))
        .filter(item => typeof item.val === 'number' && !isNaN(item.val));
      if (freqVals.length > 0) {
        const best = freqVals.reduce((max, item) => item.val > max.val ? item : max);
        favoriteApp = best.col.replace('frequency_app_', '').replace('_num', '');
      }
    }

    // Determine channel preferences
    const channelBits: string[] = [];
    if (row.pref_channel_online_instant === 1) {
      channelBits.push('instant online delivery apps');
    }
    if (row.pref_channel_online_slotted === 1) {
      channelBits.push('slotted online delivery');
    }
    if (row.pref_channel_offline_organized === 1) {
      channelBits.push('organized offline supermarkets');
    }
    if (row.pref_channel_offline_unorganized === 1) {
      channelBits.push('local kirana stores');
    }
    const channelDesc = channelBits.length > 0
      ? channelBits.join(', ')
      : 'no clear stated channel preference';

    const name = this.generateName(row);
    const lines: string[] = [];
    lines.push(
      `I'm ${name}, a ${gender.toLowerCase()} living in ${city}, age ${ageBand}, with household income ${incomeBand}. I work as a ${occupation}.`
    );
    lines.push(`I ${planningDesc} and ${tenureDesc}.`);
    
    if (totalSpend !== undefined && !isNaN(totalSpend)) {
      lines.push(`I spend roughly INR ${Math.round(totalSpend).toLocaleString('en-IN')} per month on groceries in total.`);
    }
    
    if (onlineSpend !== undefined && !isNaN(onlineSpend)) {
      lines.push(
        `Of that, about INR ${Math.round(onlineSpend).toLocaleString('en-IN')} is via online channels (online share: ${onlineShare}).`
      );
    }
    
    lines.push(`In terms of shopping channels, I prefer ${channelDesc}.`);
    
    if (favoriteApp) {
      lines.push(`My most frequently used app is ${favoriteApp}.`);
    } else {
      lines.push('My most frequently used app varies depending on deals and availability.');
    }

    return lines.join(' ');
  }

  generateName(row: CustomerRow): string {
    const femaleNames = ['Priya', 'Anjali', 'Neha', 'Sunita', 'Divya', 'Asha', 'Isha', 'Kavya', 'Ritika', 'Meera'];
    const maleNames = ['Arjun', 'Rohan', 'Vikram', 'Aditya', 'Rajesh', 'Sanjay', 'Nikhil', 'Amit', 'Karan', 'Deepak'];
    const surnames = ['Sharma', 'Patel', 'Gupta', 'Singh', 'Verma', 'Kumar', 'Reddy', 'Iyer', 'Nair', 'Das'];
    
    const isFemale = row.gender === 'Female';
    const names = isFemale ? femaleNames : maleNames;
    
    // Use customer_id hash to ensure consistent names
    const hash = row.customer_id.charCodeAt(1) + row.customer_id.charCodeAt(row.customer_id.length - 1);
    const firstName = names[hash % names.length];
    const lastName = surnames[(hash * 7) % surnames.length];
    
    return `${firstName} ${lastName}`;
  }

  buildProfileDict(row: CustomerRow): any {
    // Find favorite app
    let favoriteApp = null;
    const freqCols = Object.keys(row).filter(k => k.startsWith('frequency_app_') && k.endsWith('_num'));
    if (freqCols.length > 0) {
      const freqVals = freqCols
        .map(col => ({ col, val: row[col] }))
        .filter(item => typeof item.val === 'number' && !isNaN(item.val));
      if (freqVals.length > 0) {
        const best = freqVals.reduce((max, item) => item.val > max.val ? item : max);
        favoriteApp = best.col.replace('frequency_app_', '').replace('_num', '');
      }
    }

    // Build the profile dict with all app frequency fields
    const profileDict: any = {
      name: this.generateName(row),
      city: row.city,
      age_band: row.age_band,
      income_band: row.income_band,
      gender: row.gender,
      occupation: row.occupation,
      online_tenure_years: row.online_tenure_years,
      planning_style_index: row.planning_style_index,
      total_grocery_spend_num: row.total_grocery_spend_num,
      online_grocery_spend_num: row.online_grocery_spend_num,
      favorite_app: favoriteApp || undefined,
    };

    // Add all app frequency fields
    const appFreqFields = [
      'frequency_app_zepto_num',
      'frequency_app_swiggy_num',
      'frequency_app_bigbasket_num',
      'frequency_app_jiomart_num',
      'frequency_app_blinkit_num',
      'frequency_app_dunzo_num',
      'frequency_app_flipkart_grocery_num',
      'frequency_app_amazon_fresh_num',
      'frequency_app_bbnow_num',
      'frequency_app_bbdaily_num',
      'frequency_app_country_delight_num',
      'frequency_app_milkbasket_num',
    ];

    for (const field of appFreqFields) {
      if (field in row) {
        const val = row[field];
        // Convert empty strings to 0, and ensure it's a number
        if (typeof val === 'number' && !isNaN(val)) {
          profileDict[field] = val;
        } else if (val === '' || val === undefined || isNaN(Number(val))) {
          profileDict[field] = 0;
        } else {
          profileDict[field] = Number(val);
        }
      } else {
        profileDict[field] = 0;
      }
    }

    return profileDict;
  }
}

// Initialize the engine
// Resolve CSV path - works in both development and production
function resolveCsvPath(): string {
  const possiblePaths = [
    // Development: relative to server directory
    path.join(__dirname, 'data', 'customers.csv'),
    // Production: relative to workspace root
    path.join(process.cwd(), 'server', 'data', 'customers.csv'),
    // Production: relative to dist
    path.join(process.cwd(), 'dist', 'server', 'data', 'customers.csv'),
  ];
  
  for (const csvPath of possiblePaths) {
    try {
      if (fs.existsSync(csvPath)) {
        console.log(`Using CSV file at: ${csvPath}`);
        return csvPath;
      }
    } catch (e) {
      // Continue to next path
    }
  }
  
  throw new Error(`Could not find customers.csv at any of these locations:\n${possiblePaths.join('\n')}`);
}

const csvPath = resolveCsvPath();
export const twinEngine = new TwinEngine(csvPath);
