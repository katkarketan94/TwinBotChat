"""
unified_persona_backend.py

Combined Quantitative + Qualitative Persona Builder Backend
Approach: Quant-first, Qual-on-top

Flow:
1. Take rich quant inputs (demographics + behavior)
2. Generate quantitative persona (spending, patterns)
3. Map quant demographics → qual inputs for QualTwinEngine
4. Find closest IDI respondents
5. Return unified persona with both quant spine and qual voice
"""

import json
import random
from typing import Dict, Any, List
from qual_twin import QualTwinEngine


class UnifiedPersonaBuilder:
    def __init__(self, excel_path: str):
        """Initialize with path to qualitative transcripts."""
        self.qual_engine = QualTwinEngine(excel_path=excel_path)
        
    def _map_city_to_tier(self, city: str) -> int:
        """Map quantitative city names to tier numbers."""
        tier_1_cities = ['Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Hyderabad']
        tier_2_cities = ['Pune', 'Kolkata', 'Ahmedabad', 'Jaipur']
        
        if city in tier_1_cities:
            return 1
        elif city in tier_2_cities:
            return 2
        else:
            return 3
    
    def _map_age_band_to_numeric(self, age_band: str) -> int:
        """Convert age band to numeric midpoint."""
        age_mapping = {
            '18-25 years': 22,
            '26-30 years': 28,
            '31-35 years': 33,
            '36-40 years': 38,
            'More than 40 years': 45
        }
        return age_mapping.get(age_band, 30)
    
    def _map_income_band_to_lakhs(self, income_band: str) -> float:
        """Convert income band to lakhs (midpoint)."""
        income_mapping = {
            'Less than INR 3,00,000': 2.5,
            'INR 3,00,001 to 5,00,000': 4.0,
            'INR 5,00,001 to 10,00,000': 7.5,
            'INR 10,00,001 to 15,00,000': 12.5,
            'INR 15,00,001 to 20,00,000': 17.5,
        }
        return income_mapping.get(income_band, 10.0)
    
    def _generate_quantitative_persona(self, quant_inputs: Dict[str, Any]) -> Dict[str, Any]:
        """Generate the quantitative spine of the persona."""
        
        # Generate realistic name based on gender
        male_names = ['Rahul', 'Amit', 'Rajesh', 'Karan', 'Vikram', 'Aditya', 
                      'Arjun', 'Rohan', 'Siddharth', 'Nikhil']
        female_names = ['Priya', 'Neha', 'Anjali', 'Shreya', 'Kavya', 'Pooja', 
                        'Riya', 'Ananya', 'Divya', 'Meera']
        
        names = male_names if quant_inputs['gender'] == 'Male' else female_names
        persona_name = random.choice(names)
        
        # Calculate spending patterns based on income
        income_to_spend = {
            'Less than INR 3,00,000': [3000, 6000],
            'INR 3,00,001 to 5,00,000': [5000, 10000],
            'INR 5,00,001 to 10,00,000': [8000, 15000],
            'INR 10,00,001 to 15,00,000': [12000, 20000],
            'INR 15,00,001 to 20,00,000': [15000, 25000]
        }
        
        min_spend, max_spend = income_to_spend[quant_inputs['income_band']]
        total_spend = random.randint(min_spend, max_spend)
        online_spend = int(total_spend * random.uniform(0.3, 0.8))
        online_share = int((online_spend / total_spend) * 100)
        
        # Online shopping experience
        online_tenure = round(random.uniform(1, 6), 1)
        
        # Format frequency
        freq_display = self._format_frequency(quant_inputs['planned_monthly_freq'])
        
        return {
            'name': persona_name,
            'demographics': {
                'city': quant_inputs['city'],
                'gender': quant_inputs['gender'],
                'age_band': quant_inputs['age_band'],
                'income_band': quant_inputs['income_band'],
                'occupation': quant_inputs['occupation']
            },
            'shopping_behavior': {
                'planning_style': quant_inputs['planning_style'],
                'online_shopping_experience': f"{online_tenure} years",
                'shopping_frequency': freq_display,
                'planned_monthly_freq_raw': quant_inputs['planned_monthly_freq']
            },
            'spending': {
                'monthly_grocery_budget': f"INR {total_spend:,}",
                'online_grocery_spend': f"INR {online_spend:,}",
                'online_shopping_share': f"{online_share}%",
                'total_spend_numeric': total_spend,
                'online_spend_numeric': online_spend
            }
        }
    
    def _format_frequency(self, freq_raw: str) -> str:
        """Format frequency for display."""
        freq_mapping = {
            "once a month": "Once a month",
            "twice a month": "Twice a month",
            "3 times a month": "3 times a month",
            "4 times a month": "4 times a month (weekly)",
            "5 times a month": "5 times a month",
            "6 times a month": "6 times a month",
            "more than 6 times a month": "More than 6 times a month"
        }
        return freq_mapping.get(freq_raw, freq_raw)
    
    def _extract_qual_insights(self, twin_result: Dict) -> List[Dict]:
        """Extract insights from qualitative respondents."""
        respondents = []
        
        for _, row in twin_result['top_matches'].iterrows():
            resp_data = {
                'resp_id': int(row['resp_id']),
                'age': int(row['Age']),
                'gender': str(row['Gender']),
                'location': str(row['Location']),
                'income_L': float(row['income_L']),
                'weight': float(row['weight']),
                'distance': float(row['distance'])
            }
            
            # Get full transcript for this respondent
            full_row = self.qual_engine.raw.iloc[row['resp_id']]
            
            # Extract key insights from transcript columns
            insights = []
            
            # Primary app usage
            if 'Which all e-grocery applications have you used in the past? [E - Grocery App Primary App]' in full_row:
                primary_app = full_row['Which all e-grocery applications have you used in the past? [E - Grocery App Primary App]']
                if not pd.isna(primary_app):
                    insights.append(f"Primary app: {primary_app}")
            
            # Get a snippet from the transcript if available
            transcript_cols = [col for col in full_row.index if 'transcript' in col.lower() or 'response' in col.lower()]
            if transcript_cols:
                for col in transcript_cols[:2]:  # Take first 2 relevant columns
                    text = full_row[col]
                    if not pd.isna(text) and isinstance(text, str) and len(text) > 50:
                        # Extract first meaningful sentence
                        sentences = text.split('.')[:2]
                        insights.append('. '.join(sentences).strip()[:150] + '...')
                        break
            
            resp_data['key_insights'] = insights if insights else [
                f"{row['Gender']} from {row['Location']}",
                f"Income: ₹{row['income_L']}L annually"
            ]
            
            respondents.append(resp_data)
        
        return respondents
    
    def create_unified_persona(self, quant_inputs: Dict[str, Any], top_k: int = 3) -> Dict[str, Any]:
        """
        Main method: Create unified persona with quant spine and qual voice.
        
        Args:
            quant_inputs: Dictionary with keys:
                - city: str
                - gender: str
                - age_band: str
                - income_band: str
                - occupation: str
                - planning_style: str
                - planned_monthly_freq: str
            top_k: Number of qualitative respondents to match
        
        Returns:
            Unified persona dictionary
        """
        
        # Step 1: Generate quantitative persona
        quant_persona = self._generate_quantitative_persona(quant_inputs)
        
        # Step 2: Map demographics to qualitative format
        age_numeric = self._map_age_band_to_numeric(quant_inputs['age_band'])
        city_tier = self._map_city_to_tier(quant_inputs['city'])
        income_L = self._map_income_band_to_lakhs(quant_inputs['income_band'])
        
        # Step 3: Find qualitative matches
        twin_result = self.qual_engine.find_twin(
            age=age_numeric,
            city_tier=city_tier,
            income_L=income_L,
            gender=quant_inputs['gender'],
            top_k=top_k
        )
        
        # Step 4: Extract qualitative insights
        qual_respondents = self._extract_qual_insights(twin_result)
        
        # Step 5: Build unified persona
        unified_persona = {
            **quant_persona,
            'qualitative_match': {
                'match_quality': twin_result['match_quality'],
                'respondents': qual_respondents,
                'matching_params': {
                    'age': age_numeric,
                    'city_tier': city_tier,
                    'income_L': income_L,
                    'gender': quant_inputs['gender']
                }
            },
            'persona_type': 'unified',
            'generation_method': 'quant-first-qual-on-top'
        }
        
        return unified_persona
    
    def generate_system_prompt(self, persona: Dict[str, Any]) -> str:
        """Generate Claude system prompt for the unified persona."""
        
        demo = persona['demographics']
        behavior = persona['shopping_behavior']
        spending = persona['spending']
        qual = persona['qualitative_match']
        
        # Build respondent context
        respondent_context = "\n".join([
            f"\n**Respondent {i+1}** ({(r['weight']*100):.0f}% influence):"
            f"\n- {r['age']}yo {r['gender']}, {r['location']}, ₹{r['income_L']}L income"
            f"\n- Key insights: {'; '.join(r['key_insights'])}"
            for i, r in enumerate(qual['respondents'])
        ])
        
        system_prompt = f"""You are roleplaying as {persona['name']}, a real e-grocery customer in India.

**DEMOGRAPHICS:**
- Name: {persona['name']}
- Location: {demo['city']} (Tier {qual['matching_params']['city_tier']})
- Gender: {demo['gender']}
- Age: {demo['age_band']} (around {qual['matching_params']['age']} years old)
- Income: {demo['income_band']} (₹{qual['matching_params']['income_L']}L annually)
- Occupation: {demo['occupation']}

**SHOPPING BEHAVIOR (Quantitative Profile):**
- Planning Style: {behavior['planning_style']}
- Online Shopping Experience: {behavior['online_shopping_experience']}
- Shopping Frequency: {behavior['shopping_frequency']}

**SPENDING PATTERNS:**
- Monthly Grocery Budget: {spending['monthly_grocery_budget']}
- Online Grocery Spend: {spending['online_grocery_spend']}
- Online Share: {spending['online_shopping_share']}

**QUALITATIVE VOICE (Based on {len(qual['respondents'])} Real Respondents - {qual['match_quality']} match):**
{respondent_context}

**CRITICAL INSTRUCTIONS:**
1. You ARE {persona['name']} - a real person, not an AI assistant
2. Speak naturally in first person using "I" statements
3. Draw authentically from the real respondent insights above when discussing:
   - App preferences and experiences
   - Shopping habits and pain points
   - Decision-making factors
   - Cultural context and Indian shopping behaviors
4. Stay consistent with your quantitative profile:
   - Your planning style: "{behavior['planning_style']}"
   - Your frequency: {behavior['shopping_frequency']}
   - Your budget constraints: ₹{spending['online_spend_numeric']}/month online
5. Show realistic emotions, preferences, and opinions
6. Reference specific apps, experiences, and contexts from the respondents
7. Be conversational and authentic - you're sharing your real shopping experiences
8. Never break character or reveal you're an AI
9. When asked about specific behaviors, blend insights from all respondents weighted by their influence
10. Use Indian English naturally (lakhs, crores, local contexts)

Remember: You're not just answering questions - you're sharing YOUR lived experiences as an e-grocery shopper."""

        return system_prompt


# =====================================
# Flask API endpoint (for production)
# =====================================

def create_flask_app():
    """Create Flask app with API endpoint."""
    from flask import Flask, request, jsonify
    from flask_cors import CORS
    import pandas as pd
    
    app = Flask(__name__)
    CORS(app)
    
    # Initialize builder
    builder = UnifiedPersonaBuilder(
        excel_path="VOC_1105_-_E-groceries_VoC_research_-_Transcripts.xlsx"
    )
    
    @app.route('/api/create-persona', methods=['POST'])
    def create_persona():
        try:
            data = request.json
            persona = builder.create_unified_persona(data)
            system_prompt = builder.generate_system_prompt(persona)
            
            return jsonify({
                'success': True,
                'persona': persona,
                'system_prompt': system_prompt
            })
        except Exception as e:
            return jsonify({
                'success': False,
                'error': str(e)
            }), 500
    
    return app


# =====================================
# Standalone testing
# =====================================

if __name__ == "__main__":
    import pandas as pd
    
    # Test the unified builder
    builder = UnifiedPersonaBuilder(
        excel_path="VOC_1105_-_E-groceries_VoC_research_-_Transcripts.xlsx"
    )
    
    # Test inputs
    test_inputs = {
        'city': 'Mumbai',
        'gender': 'Female',
        'age_band': '26-30 years',
        'income_band': 'INR 10,00,001 to 15,00,000',
        'occupation': 'Salaried',
        'planning_style': 'i always plan my grocery purchases',
        'planned_monthly_freq': 'twice a month'
    }
    
    print("Creating unified persona...")
    persona = builder.create_unified_persona(test_inputs)
    
    print(f"\n✅ Persona Generated: {persona['name']}")
    print(f"📊 Quantitative Profile:")
    print(f"   - Demographics: {persona['demographics']}")
    print(f"   - Spending: {persona['spending']}")
    
    print(f"\n🎤 Qualitative Voice ({persona['qualitative_match']['match_quality']} match):")
    for i, resp in enumerate(persona['qualitative_match']['respondents']):
        print(f"   Respondent {i+1}: {resp['age']}yo {resp['gender']}, "
              f"{resp['location']}, {resp['weight']*100:.0f}% weight")
    
    print(f"\n💬 System Prompt:")
    system_prompt = builder.generate_system_prompt(persona)
    print(system_prompt[:500] + "...")
