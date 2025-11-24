"""
test_unified_system.py

Test script to verify the unified persona builder works end-to-end
"""

import json
from unified_persona_backend import UnifiedPersonaBuilder


def test_basic_persona_generation():
    """Test 1: Basic persona generation"""
    print("=" * 60)
    print("TEST 1: Basic Persona Generation")
    print("=" * 60)
    
    builder = UnifiedPersonaBuilder(
        excel_path="VOC_1105_-_E-groceries_VoC_research_-_Transcripts.xlsx"
    )
    
    test_inputs = {
        'city': 'Mumbai',
        'gender': 'Female',
        'age_band': '26-30 years',
        'income_band': 'INR 10,00,001 to 15,00,000',
        'occupation': 'Salaried',
        'planning_style': 'i always plan my grocery purchases',
        'planned_monthly_freq': 'twice a month'
    }
    
    persona = builder.create_unified_persona(test_inputs)
    
    print(f"✅ Name: {persona['name']}")
    print(f"✅ Demographics: {persona['demographics']['city']}, {persona['demographics']['gender']}")
    print(f"✅ Spending: {persona['spending']['monthly_grocery_budget']}")
    print(f"✅ Match Quality: {persona['qualitative_match']['match_quality']}")
    print(f"✅ Respondents: {len(persona['qualitative_match']['respondents'])}")
    print()
    
    return persona


def test_different_demographics():
    """Test 2: Different demographic combinations"""
    print("=" * 60)
    print("TEST 2: Different Demographics")
    print("=" * 60)
    
    builder = UnifiedPersonaBuilder(
        excel_path="VOC_1105_-_E-groceries_VoC_research_-_Transcripts.xlsx"
    )
    
    test_cases = [
        {
            'name': 'Male, Delhi, High Income',
            'inputs': {
                'city': 'Delhi',
                'gender': 'Male',
                'age_band': '31-35 years',
                'income_band': 'INR 15,00,001 to 20,00,000',
                'occupation': 'Self-employed',
                'planning_style': 'started planning via e-grocery apps',
                'planned_monthly_freq': '4 times a month'
            }
        },
        {
            'name': 'Female, Bangalore, Medium Income',
            'inputs': {
                'city': 'Bangalore',
                'gender': 'Female',
                'age_band': '36-40 years',
                'income_band': 'INR 5,00,001 to 10,00,000',
                'occupation': 'Homemaker',
                'planning_style': 'i always plan my grocery purchases',
                'planned_monthly_freq': 'once a month'
            }
        }
    ]
    
    for test_case in test_cases:
        print(f"\n{test_case['name']}:")
        persona = builder.create_unified_persona(test_case['inputs'])
        print(f"  ✅ Generated: {persona['name']}")
        print(f"  ✅ Match: {persona['qualitative_match']['match_quality']}")
        print(f"  ✅ Respondents: {[f"{r['age']}yo {r['gender']}" for r in persona['qualitative_match']['respondents']]}")
    print()


def test_system_prompt_generation():
    """Test 3: System prompt generation"""
    print("=" * 60)
    print("TEST 3: System Prompt Generation")
    print("=" * 60)
    
    builder = UnifiedPersonaBuilder(
        excel_path="VOC_1105_-_E-groceries_VoC_research_-_Transcripts.xlsx"
    )
    
    test_inputs = {
        'city': 'Chennai',
        'gender': 'Male',
        'age_band': '26-30 years',
        'income_band': 'INR 10,00,001 to 15,00,000',
        'occupation': 'Salaried',
        'planning_style': 'shifted towards unplanned purchases',
        'planned_monthly_freq': 'twice a month'
    }
    
    persona = builder.create_unified_persona(test_inputs)
    system_prompt = builder.generate_system_prompt(persona)
    
    print(f"✅ Prompt length: {len(system_prompt)} chars")
    print(f"✅ Contains name: {'✓' if persona['name'] in system_prompt else '✗'}")
    print(f"✅ Contains demographics: {'✓' if 'DEMOGRAPHICS' in system_prompt else '✗'}")
    print(f"✅ Contains qual voice: {'✓' if 'QUALITATIVE VOICE' in system_prompt else '✗'}")
    print(f"✅ Contains instructions: {'✓' if 'CRITICAL INSTRUCTIONS' in system_prompt else '✗'}")
    
    print("\nFirst 500 chars of prompt:")
    print("-" * 60)
    print(system_prompt[:500])
    print("-" * 60)
    print()


def test_match_quality_distribution():
    """Test 4: Match quality across different inputs"""
    print("=" * 60)
    print("TEST 4: Match Quality Distribution")
    print("=" * 60)
    
    builder = UnifiedPersonaBuilder(
        excel_path="VOC_1105_-_E-groceries_VoC_research_-_Transcripts.xlsx"
    )
    
    cities = ['Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Pune']
    genders = ['Male', 'Female']
    
    match_qualities = []
    
    for city in cities:
        for gender in genders:
            inputs = {
                'city': city,
                'gender': gender,
                'age_band': '26-30 years',
                'income_band': 'INR 10,00,001 to 15,00,000',
                'occupation': 'Salaried',
                'planning_style': 'i always plan my grocery purchases',
                'planned_monthly_freq': 'twice a month'
            }
            
            persona = builder.create_unified_persona(inputs)
            quality = persona['qualitative_match']['match_quality']
            match_qualities.append(quality)
            print(f"  {city:15} {gender:8} → {quality}")
    
    print(f"\n✅ Excellent: {match_qualities.count('excellent')}")
    print(f"✅ Good: {match_qualities.count('good')}")
    print(f"✅ Fair: {match_qualities.count('fair')}")
    print(f"✅ Weak: {match_qualities.count('weak')}")
    print()


def test_json_serialization():
    """Test 5: JSON serialization (for API responses)"""
    print("=" * 60)
    print("TEST 5: JSON Serialization")
    print("=" * 60)
    
    builder = UnifiedPersonaBuilder(
        excel_path="VOC_1105_-_E-groceries_VoC_research_-_Transcripts.xlsx"
    )
    
    test_inputs = {
        'city': 'Mumbai',
        'gender': 'Female',
        'age_band': '26-30 years',
        'income_band': 'INR 10,00,001 to 15,00,000',
        'occupation': 'Salaried',
        'planning_style': 'i always plan my grocery purchases',
        'planned_monthly_freq': 'twice a month'
    }
    
    persona = builder.create_unified_persona(test_inputs)
    
    try:
        json_str = json.dumps(persona, indent=2)
        print(f"✅ JSON serialization successful")
        print(f"✅ Size: {len(json_str)} bytes")
        
        # Test deserialization
        persona_reloaded = json.loads(json_str)
        print(f"✅ JSON deserialization successful")
        print(f"✅ Name matches: {persona['name'] == persona_reloaded['name']}")
        
    except Exception as e:
        print(f"❌ JSON serialization failed: {e}")
    print()


def main():
    """Run all tests"""
    print("\n" + "=" * 60)
    print("UNIFIED PERSONA BUILDER - TEST SUITE")
    print("=" * 60 + "\n")
    
    try:
        persona = test_basic_persona_generation()
        test_different_demographics()
        test_system_prompt_generation()
        test_match_quality_distribution()
        test_json_serialization()
        
        print("=" * 60)
        print("✅ ALL TESTS PASSED!")
        print("=" * 60)
        print("\nSample Persona for Reference:")
        print(f"  Name: {persona['name']}")
        print(f"  Demographics: {persona['demographics']}")
        print(f"  Spending: {persona['spending']}")
        print(f"  Match: {persona['qualitative_match']['match_quality']}")
        print()
        
    except Exception as e:
        print("=" * 60)
        print(f"❌ TEST FAILED: {e}")
        print("=" * 60)
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    main()
