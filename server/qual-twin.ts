/**
 * qual_twin.ts
 * 
 * Qualitative Digital Twin engine based on interview transcripts
 * Finds closest matching real respondents from Excel VOC data
 */

import XLSX from 'xlsx';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export interface QualTwinConfig {
  w_age: number;      // Weight for age similarity (0.4)
  w_city: number;     // Weight for city tier similarity (0.2)
  w_income: number;   // Weight for income similarity (0.3)
  w_gender: number;   // Weight for gender match (0.1)
}

export interface RespondentMatch {
  resp_id: number;
  age: number;
  gender: string;
  location: string;
  income_L: number;
  distance: number;
  weight: number;
  key_insights: string[];
}

export interface TwinResult {
  input_profile: {
    age: number;
    city_tier: number;
    income_L: number;
    gender: string;
  };
  match_quality: 'excellent' | 'good' | 'fair' | 'weak';
  top_matches: RespondentMatch[];
  all_scored: RespondentMatch[];
}

export class QualTwinEngine {
  private raw: any[] = [];
  private demo: any[] = [];
  private config: QualTwinConfig;
  private cityTierMapping: { [key: string]: number } = {
    'Bangalore': 1,
    'Delhi (including NCR)': 1,
    'Mumbai': 1,
    'Chennai': 1,
    'Hyderabad': 2,
    'Pune': 2,
    'Jaipur': 3,
    'Lucknow': 3,
    'Mysore': 3,
    'Rohtak': 3,
  };
  private ageMin = 0;
  private ageMax = 0;
  private incomeMin = 0;
  private incomeMax = 0;

  constructor(excelPath?: string, config?: QualTwinConfig) {
    this.config = config || {
      w_age: 0.4,
      w_city: 0.2,
      w_income: 0.3,
      w_gender: 0.1,
    };

    try {
      // Try multiple possible paths for the Excel file
      let validPath = excelPath;
      
      if (!validPath) {
        // First try attached_assets directory with dynamic file discovery
        const attachedAssetsPath = path.join(process.cwd(), 'attached_assets');
        if (fs.existsSync(attachedAssetsPath)) {
          const files = fs.readdirSync(attachedAssetsPath);
          const vocFile = files.find(f => f.includes('VOC') && f.endsWith('.xlsx'));
          if (vocFile) {
            validPath = path.join(attachedAssetsPath, vocFile);
          }
        }
        
        // Fallback to other possible paths
        if (!validPath) {
          const possiblePaths = [
            path.join(__dirname, '..', '..', 'attached_assets', 'VOC 1105 - E-groceries VoC research - Transcripts_1763971029913.xlsx'),
            path.join(process.cwd(), 'attached_assets', 'VOC 1105 - E-groceries VoC research - Transcripts_1763971029913.xlsx'),
            path.join(__dirname, 'data', 'VOC_transcripts.xlsx'),
          ];
          
          for (const p of possiblePaths) {
            try {
              if (fs.existsSync(p)) {
                validPath = p;
                break;
              }
            } catch (e) {
              // continue
            }
          }
        }
      }

      if (validPath && fs.existsSync(validPath)) {
        const workbook = XLSX.readFile(validPath);
        // Look for sheet with "VoC - transcripts" or similar name
        let sheetName = ' VoC - transcripts';
        if (!workbook.SheetNames.includes(sheetName)) {
          sheetName = workbook.SheetNames[0]; // Use first sheet if exact name not found
        }
        
        const worksheet = workbook.Sheets[sheetName];
        this.raw = XLSX.utils.sheet_to_json(worksheet);
        
        console.log(`✓ Loaded ${this.raw.length} respondents from Excel`);
        this._buildDemographicsTable();
        this._fitNormalizationRanges();
      } else {
        console.warn('⚠ Excel VOC file not found. Qualitative matching will be unavailable.');
        this.raw = [];
        this.demo = [];
      }
    } catch (error) {
      console.error('Error loading Excel file:', error);
      this.raw = [];
      this.demo = [];
    }
  }

  private _buildDemographicsTable() {
    this.demo = this.raw
      .map((row: any, index: number) => {
        const gender = String(row['Gender'] || '').trim();
        const location = String(row['Location'] || '').trim();
        const age = parseInt(String(row['Age'] || 0), 10);
        const income = this._parseIncomeToLakhs(row['Annual Household Income (INR L)'] || row['Income'] || 0);

        if (!gender || !location || !age || !income) {
          return null; // Skip incomplete rows
        }

        return {
          resp_id: index,
          Gender: gender,
          Location: location,
          Age: age,
          income_L: income,
          city_tier: this.cityTierMapping[location] || 3,
          gender_num: gender.toLowerCase() === 'female' ? 1 : 0,
        };
      })
      .filter((row: any) => row !== null);
  }

  private _parseIncomeToLakhs(value: any): number {
    if (!value) return 0;
    
    if (typeof value === 'number') return value;
    
    const str = String(value);
    const match = str.match(/\d+\.?\d*/);
    
    if (match) {
      return parseFloat(match[0]);
    }
    
    return 0;
  }

  private _fitNormalizationRanges() {
    if (this.demo.length === 0) return;
    
    const ages = this.demo.map((d: any) => d.Age);
    const incomes = this.demo.map((d: any) => d.income_L);
    
    this.ageMin = Math.min(...ages);
    this.ageMax = Math.max(...ages);
    this.incomeMin = Math.min(...incomes);
    this.incomeMax = Math.max(...incomes);
    
    if (this.ageMax === this.ageMin) this.ageMax = this.ageMin + 1;
    if (this.incomeMax === this.incomeMin) this.incomeMax = this.incomeMin + 1;
  }

  private _computeDistances(
    age: number,
    city_tier: number,
    income_L: number,
    gender: string
  ): RespondentMatch[] {
    const genderNum = gender.toLowerCase().startsWith('f') ? 1 : 0;

    const scored = this.demo.map((respondent: any) => {
      // Normalized differences
      const d_age = Math.abs(respondent.Age - age) / (this.ageMax - this.ageMin || 1);
      const d_income = Math.abs(respondent.income_L - income_L) / (this.incomeMax - this.incomeMin || 1);
      const d_city = respondent.city_tier !== city_tier ? 1 : 0;
      const d_gender = respondent.gender_num !== genderNum ? 1 : 0;

      // Weighted distance
      const distance =
        this.config.w_age * d_age +
        this.config.w_income * d_income +
        this.config.w_city * d_city +
        this.config.w_gender * d_gender;

      return {
        resp_id: respondent.resp_id,
        age: respondent.Age,
        gender: respondent.Gender,
        location: respondent.Location,
        income_L: respondent.income_L,
        distance,
        weight: 0, // will be set later
        key_insights: this._extractInsights(respondent),
      };
    });

    // Sort by distance (ascending = closest first)
    scored.sort((a, b) => a.distance - b.distance);
    
    return scored;
  }

  private _extractInsights(respondent: any): string[] {
    const insights: string[] = [];
    
    // Look for common interview columns
    const possibleColumns = [
      'Which all e-grocery applications have you used in the past? [E - Grocery App Primary App]',
      'Primary app',
      'App preference',
      'E-grocery insights',
      'Shopping behavior',
    ];

    for (const col of possibleColumns) {
      if (respondent[col]) {
        const text = String(respondent[col]).trim();
        if (text.length > 0 && text.length < 150) {
          insights.push(text);
        }
      }
    }

    // Fallback insights if no specific columns found
    if (insights.length === 0) {
      insights.push(`${respondent.Gender}, ${respondent.Location}`);
      insights.push(`Income: ₹${respondent.income_L}L annually`);
    }

    return insights.slice(0, 3); // Limit to 3 insights
  }

  private _computeMatchQuality(bestDistance: number): 'excellent' | 'good' | 'fair' | 'weak' {
    if (bestDistance <= 0.15) return 'excellent';
    if (bestDistance <= 0.3) return 'good';
    if (bestDistance <= 0.5) return 'fair';
    return 'weak';
  }

  private _addWeights(matches: RespondentMatch[], topK: number): RespondentMatch[] {
    const top = matches.slice(0, topK);
    
    // Inverse distance weights
    const eps = 1e-6;
    const invDistances = top.map(m => 1.0 / (m.distance + eps));
    const sumWeights = invDistances.reduce((a, b) => a + b, 0);
    
    return top.map((match, i) => ({
      ...match,
      weight: invDistances[i] / sumWeights,
    }));
  }

  public findTwin(
    age: number,
    city_tier: number,
    income_L: number,
    gender: string,
    topK: number = 3
  ): TwinResult {
    if (this.demo.length === 0) {
      // Return mock result if no data available
      return {
        input_profile: { age, city_tier, income_L, gender },
        match_quality: 'weak',
        top_matches: [],
        all_scored: [],
      };
    }

    const scored = this._computeDistances(age, city_tier, income_L, gender);
    const bestDistance = scored[0]?.distance || 0;
    const matchQuality = this._computeMatchQuality(bestDistance);
    const topMatches = this._addWeights(scored, topK);

    return {
      input_profile: { age, city_tier, income_L, gender },
      match_quality: matchQuality,
      top_matches: topMatches,
      all_scored: scored,
    };
  }
}
