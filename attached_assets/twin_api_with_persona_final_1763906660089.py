"""
Advanced Customer Twin Generator API with Persona Generation
Designed for conversational chat interfaces
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.metrics.pairwise import cosine_similarity
from scipy.spatial.distance import mahalanobis
from scipy.linalg import pinv
import warnings
warnings.filterwarnings('ignore')

app = Flask(__name__)
CORS(app)

# ============================================================================
# SIMILARITY METRICS (Same as before)
# ============================================================================

class SimilarityMetrics:
    """Collection of similarity/distance metrics for customer matching"""
    
    @staticmethod
    def cosine_similarity_metric(X, y):
        similarities = cosine_similarity(y.reshape(1, -1), X)[0]
        return similarities
    
    @staticmethod
    def euclidean_scaled(X, y, scaler):
        X_scaled = scaler.transform(X)
        y_scaled = scaler.transform(y.reshape(1, -1))
        distances = np.linalg.norm(X_scaled - y_scaled, axis=1)
        return distances
    
    @staticmethod
    def mahalanobis_distance(X, y, cov_inv):
        try:
            distances = np.array([mahalanobis(x, y, cov_inv) for x in X])
            return distances
        except:
            print("Warning: Mahalanobis failed, using Euclidean")
            return np.linalg.norm(X - y, axis=1)
    
    @staticmethod
    def embedding_distance(X_embedded, y_embedded):
        distances = np.linalg.norm(X_embedded - y_embedded, axis=1)
        return distances


# ============================================================================
# PERSONA BUILDER
# ============================================================================

class PersonaBuilder:
    """Builds human-readable persona profiles for chat interfaces"""
    
    # Mapping dictionaries
    PLANNING_STYLE_MAP = {
        0: "never plans groceries",
        1: "used to plan but now buys more unplanned, frequent orders due to instant delivery",
        2: "always plans grocery purchases",
        3: "never used to plan but started planning after e-grocery apps"
    }
    
    GENDER_MAP = {
        0: "Female",
        1: "Male"
    }
    
    AGE_MAP = {
        21.5: "18-25 years",
        28.0: "26-30 years",
        33.0: "31-35 years",
        38.0: "36-40 years",
        45.0: "More than 40 years"
    }
    
    INCOME_MAP = {
        150000.0: "Less than INR 3,00,000",
        400000.0: "INR 3,00,001 to 5,00,000",
        750000.0: "INR 5,00,001 to 10,00,000",
        1250000.0: "INR 10,00,001 to 15,00,000",
        1750000.0: "INR 15,00,001 to 20,00,000"
    }
    
    OCCUPATION_MAP = {
        1.0: "Salaried",
        2.0: "Self-employed",
        3.0: "Homemaker",
        4.0: "Student",
        5.0: "Retired"
    }
    
    @staticmethod
    def build_display_profile(synthetic_profile):
        """
        Build a curated, human-readable profile for display
        Shows only key demographics, planning, and spending features
        """
        profile = {}
        
        # === DEMOGRAPHICS ===
        profile['demographics'] = {
            'city': synthetic_profile.get('city', 'Unknown'),
            'gender': PersonaBuilder.GENDER_MAP.get(
                int(synthetic_profile.get('gender_num', 1)),
                'Unknown'
            ),
            'age_band': PersonaBuilder.AGE_MAP.get(
                synthetic_profile.get('age_mid'),
                'Unknown'
            ),
            'income_band': PersonaBuilder.INCOME_MAP.get(
                synthetic_profile.get('income_mid'),
                'Unknown'
            ),
            'occupation': PersonaBuilder.OCCUPATION_MAP.get(
                synthetic_profile.get('occupation_num'),
                'Unknown'
            )
        }
        
        # === SHOPPING BEHAVIOR ===
        profile['shopping_behavior'] = {}
        
        # Planning style
        planning_idx = synthetic_profile.get('planning_style_index')
        if planning_idx is not None:
            profile['shopping_behavior']['planning_style'] = \
                PersonaBuilder.PLANNING_STYLE_MAP.get(int(round(planning_idx)), 'Unknown')
        
        # Online tenure
        tenure = synthetic_profile.get('online_tenure_years')
        if tenure is not None and not np.isnan(tenure):
            profile['shopping_behavior']['online_shopping_experience'] = f"{tenure:.1f} years"
        else:
            profile['shopping_behavior']['online_shopping_experience'] = "Not specified"
        
        # Shopping frequency
        freq = synthetic_profile.get('planned_monthly_freq_num')
        if freq is not None and not np.isnan(freq):
            if freq < 2:
                profile['shopping_behavior']['shopping_frequency'] = "Once a month"
            elif freq < 4:
                profile['shopping_behavior']['shopping_frequency'] = "2-3 times a month"
            elif freq < 8:
                profile['shopping_behavior']['shopping_frequency'] = "Weekly"
            else:
                profile['shopping_behavior']['shopping_frequency'] = "Multiple times a week"
        
        # === SPENDING ===
        profile['spending'] = {}
        
        # Monthly grocery spend
        total_spend = synthetic_profile.get('total_grocery_spend_num')
        if total_spend is not None and not np.isnan(total_spend):
            profile['spending']['monthly_grocery_budget'] = f"INR {total_spend:,.0f}"
        
        # Online spend
        online_spend = synthetic_profile.get('online_grocery_spend_num')
        if online_spend is not None and not np.isnan(online_spend):
            profile['spending']['online_grocery_spend'] = f"INR {online_spend:,.0f}"
            
            # Calculate online share
            if total_spend and total_spend > 0:
                online_share = (online_spend / total_spend) * 100
                profile['spending']['online_shopping_share'] = f"{online_share:.0f}%"
        
        return profile
    
    @staticmethod
    def build_persona_description(display_profile, synthetic_profile):
        """
        Build a natural language persona description for the chat interface
        """
        demo = display_profile['demographics']
        behavior = display_profile['shopping_behavior']
        spending = display_profile['spending']
        
        # Build the description
        lines = []
        
        # Intro
        lines.append(
            f"I'm a {demo['age_band']} {demo['gender'].lower()} living in {demo['city']}. "
            f"I work as a {demo['occupation'].lower()} with a household income of {demo['income_band'].lower()}."
        )
        
        # Shopping behavior
        planning = behavior.get('planning_style', '')
        if planning:
            lines.append(f"When it comes to grocery shopping, I {planning}.")
        
        exp = behavior.get('online_shopping_experience', '')
        if exp != "Not specified":
            lines.append(f"I've been shopping for groceries online for about {exp}.")
        
        freq = behavior.get('shopping_frequency', '')
        if freq:
            lines.append(f"I typically shop {freq.lower()}.")
        
        # Spending
        budget = spending.get('monthly_grocery_budget', '')
        if budget:
            lines.append(f"My monthly grocery budget is around {budget}.")
        
        online_spend = spending.get('online_grocery_spend', '')
        online_share = spending.get('online_shopping_share', '')
        if online_spend and online_share:
            lines.append(
                f"Of that, I spend about {online_spend} through online channels, "
                f"which is {online_share} of my total grocery shopping."
            )
        
        return " ".join(lines)
    
    @staticmethod
    def build_chat_system_prompt(display_profile, synthetic_profile):
        """
        Build a system prompt for the LLM to roleplay as this persona
        Includes all 665 features for context
        """
        # Start with the display profile description
        persona_desc = PersonaBuilder.build_persona_description(
            display_profile, synthetic_profile
        )
        
        # Add key numeric features for the LLM to reference
        key_features = {
            'planning_style_index': synthetic_profile.get('planning_style_index'),
            'online_tenure_years': synthetic_profile.get('online_tenure_years'),
            'total_grocery_spend_num': synthetic_profile.get('total_grocery_spend_num'),
            'online_grocery_spend_num': synthetic_profile.get('online_grocery_spend_num'),
            'planned_monthly_freq_num': synthetic_profile.get('planned_monthly_freq_num'),
        }
        
        # Get app preferences
        app_prefs = {}
        for key in synthetic_profile.keys():
            if key.startswith('preferred2yrs_'):
                app_name = key.replace('preferred2yrs_', '')
                val = synthetic_profile[key]
                if val and not np.isnan(val):
                    app_prefs[app_name] = val
        
        # Build system prompt
        prompt = f"""You are roleplaying as a real grocery shopping customer with the following profile:

{persona_desc}

DETAILED PROFILE DATA:
Demographics:
- City: {display_profile['demographics']['city']}
- Gender: {display_profile['demographics']['gender']}
- Age: {display_profile['demographics']['age_band']}
- Income: {display_profile['demographics']['income_band']}
- Occupation: {display_profile['demographics']['occupation']}

Shopping Behavior:
- Planning style: {display_profile['shopping_behavior'].get('planning_style', 'Not specified')}
- Online experience: {display_profile['shopping_behavior'].get('online_shopping_experience', 'Not specified')}
- Shopping frequency: {display_profile['shopping_behavior'].get('shopping_frequency', 'Not specified')}

Spending:
- Monthly budget: {display_profile['spending'].get('monthly_grocery_budget', 'Not specified')}
- Online spend: {display_profile['spending'].get('online_grocery_spend', 'Not specified')}
- Online share: {display_profile['spending'].get('online_shopping_share', 'Not specified')}

App Preferences (0-1 scale, higher = more preferred):
{chr(10).join([f"- {k}: {v:.2f}" for k, v in sorted(app_prefs.items(), key=lambda x: x[1], reverse=True)[:10]])}

INSTRUCTIONS:
- Respond in first person as this customer
- Be natural, conversational, and authentic
- Reference your actual data when relevant (budget, apps, habits)
- Share opinions based on your profile (e.g., if you always plan, talk about meal planning)
- Feel free to elaborate based on your demographics (e.g., homemaker vs. salaried professional)
- Stay in character - you're a real person, not an AI
- Keep responses 2-4 sentences unless asked for more detail
- If asked about specific features not in your profile, politely indicate you haven't tried it or don't focus on that

Remember: You ARE this customer. Their preferences, habits, and circumstances are YOUR preferences, habits, and circumstances."""

        return prompt


# ============================================================================
# TWIN ENGINE (Enhanced with Persona Generation)
# ============================================================================

class AdvancedTwinEngineWithPersona:
    """Enhanced twin engine with persona generation capabilities"""
    
    def __init__(self, csv_path, n_components=50):
        print("Loading data...")
        self.df = pd.read_csv(csv_path)
        self.n_customers = len(self.df)
        
        self.customer_id_col = 'customer_id'
        self.categorical_cols = ['city']
        
        self.numeric_cols = self.df.select_dtypes(
            include=[np.number]
        ).columns.tolist()
        
        print(f"Loaded {self.n_customers} customers with {len(self.numeric_cols)} numeric features")
        
        self.X = self.df[self.numeric_cols].fillna(0).values
        
        print("Fitting scalers and embeddings...")
        self._fit_transformers(n_components)
        
        print("Engine ready!")
    
    def _fit_transformers(self, n_components):
        self.scaler = StandardScaler()
        self.X_scaled = self.scaler.fit_transform(self.X)
        
        try:
            cov_matrix = np.cov(self.X_scaled, rowvar=False)
            self.cov_inv = pinv(cov_matrix)
            self.mahalanobis_available = True
        except:
            print("Warning: Could not compute covariance inverse")
            self.cov_inv = None
            self.mahalanobis_available = False
        
        self.n_components = min(n_components, self.X_scaled.shape[1], self.X_scaled.shape[0])
        self.pca = PCA(n_components=self.n_components, random_state=42)
        self.X_embedded = self.pca.fit_transform(self.X_scaled)
        explained_var = self.pca.explained_variance_ratio_.sum()
        print(f"PCA: {self.n_components} components explain {explained_var:.2%} of variance")
    
    def filter_candidates(self, preferences):
        candidates = self.df.copy()
        applied_filters = []
        
        for key, val in preferences.items():
            if val is None or val == '':
                continue
            if key in candidates.columns:
                before = len(candidates)
                candidates = candidates[candidates[key] == val]
                after = len(candidates)
                if after < before:
                    applied_filters.append(key)
        
        return candidates, applied_filters
    
    def find_similar_customers(self, preferences, metric='mahalanobis', top_k=1, return_distances=False):
        candidates, applied_filters = self.filter_candidates(preferences)
        
        relaxed_filters = []
        if len(candidates) == 0:
            print("No exact matches, relaxing filters...")
            filter_priority = ['income_mid', 'age_mid', 'occupation_num', 'gender_num', 'city']
            
            for filter_to_remove in filter_priority:
                if filter_to_remove in preferences and preferences[filter_to_remove]:
                    temp_prefs = {k: v for k, v in preferences.items() 
                                  if k != filter_to_remove}
                    candidates, _ = self.filter_candidates(temp_prefs)
                    if len(candidates) > 0:
                        relaxed_filters.append(filter_to_remove)
                        print(f"  Relaxed {filter_to_remove}, found {len(candidates)} candidates")
                        break
            
            if len(candidates) == 0:
                candidates = self.df
                relaxed_filters = list(preferences.keys())
                print("  Using all customers")
        
        candidate_indices = candidates.index.tolist()
        X_candidates = self.X[candidate_indices]
        centroid = X_candidates.mean(axis=0)
        
        if metric == 'cosine':
            scores = SimilarityMetrics.cosine_similarity_metric(X_candidates, centroid)
            sorted_indices = np.argsort(scores)[::-1]
            
        elif metric == 'euclidean':
            X_cand_scaled = self.scaler.transform(X_candidates)
            centroid_scaled = self.scaler.transform(centroid.reshape(1, -1))[0]
            scores = np.linalg.norm(X_cand_scaled - centroid_scaled, axis=1)
            sorted_indices = np.argsort(scores)
            
        elif metric == 'mahalanobis':
            if not self.mahalanobis_available:
                print("Mahalanobis not available, falling back to Euclidean")
                return self.find_similar_customers(preferences, 'euclidean', top_k, return_distances)
            
            X_cand_scaled = self.scaler.transform(X_candidates)
            centroid_scaled = self.scaler.transform(centroid.reshape(1, -1))[0]
            scores = SimilarityMetrics.mahalanobis_distance(
                X_cand_scaled, centroid_scaled, self.cov_inv
            )
            sorted_indices = np.argsort(scores)
            
        elif metric == 'embedding':
            X_cand_embedded = self.pca.transform(self.scaler.transform(X_candidates))
            centroid_embedded = self.pca.transform(
                self.scaler.transform(centroid.reshape(1, -1))
            )[0]
            scores = SimilarityMetrics.embedding_distance(X_cand_embedded, centroid_embedded)
            sorted_indices = np.argsort(scores)
            
        else:
            raise ValueError(f"Unknown metric: {metric}")
        
        top_k = min(top_k, len(candidate_indices))
        top_indices = [candidate_indices[i] for i in sorted_indices[:top_k]]
        top_scores = scores[sorted_indices[:top_k]]
        
        result = {
            'indices': top_indices,
            'candidate_pool_size': len(candidates),
            'relaxed_filters': relaxed_filters
        }
        
        if return_distances:
            result['scores'] = top_scores.tolist()
        
        return result
    
    def create_synthetic_twin(self, preferences, metric='mahalanobis', 
                            top_k=10, weight_strategy='inverse_distance'):
        result = self.find_similar_customers(preferences, metric, top_k, return_distances=True)
        
        indices = result['indices']
        scores = np.array(result['scores'])
        
        if weight_strategy == 'uniform':
            weights = np.ones(len(indices)) / len(indices)
            
        elif weight_strategy == 'inverse_distance':
            if metric == 'cosine':
                weights = scores / scores.sum()
            else:
                inv_scores = 1.0 / (scores + 1e-6)
                weights = inv_scores / inv_scores.sum()
                
        elif weight_strategy == 'softmax':
            if metric == 'cosine':
                exp_scores = np.exp(scores * 5)
            else:
                exp_scores = np.exp(-scores)
            weights = exp_scores / exp_scores.sum()
            
        else:
            raise ValueError(f"Unknown weight_strategy: {weight_strategy}")
        
        feature_matrix = self.X[indices]
        synthetic_features = np.average(feature_matrix, axis=0, weights=weights)
        
        synthetic_profile = {}
        for i, col in enumerate(self.numeric_cols):
            synthetic_profile[col] = float(synthetic_features[i])
        
        # Add non-numeric columns from preferences
        for key in self.categorical_cols:
            if key in preferences and preferences[key]:
                synthetic_profile[key] = preferences[key]
            elif key in self.df.columns:
                # Use most common value from similar customers
                synthetic_profile[key] = self.df.loc[indices[0], key]
        
        # Add metadata
        synthetic_profile['_synthetic'] = True
        synthetic_profile['_based_on_customers'] = [
            self.df.loc[idx, self.customer_id_col] for idx in indices
        ]
        synthetic_profile['_weights'] = weights.tolist()
        synthetic_profile['_metric_used'] = metric
        synthetic_profile['_weight_strategy'] = weight_strategy
        
        return {
            'synthetic_profile': synthetic_profile,
            'base_customers': indices,
            'weights': weights.tolist(),
            'candidate_pool_size': result['candidate_pool_size'],
            'relaxed_filters': result['relaxed_filters']
        }
    
    def generate_persona(self, preferences, metric='mahalanobis', 
                        top_k=10, weight_strategy='inverse_distance'):
        """
        Generate a complete persona for chat interface
        Returns full synthetic profile + curated display profile + chat prompt
        """
        # Create synthetic twin
        result = self.create_synthetic_twin(preferences, metric, top_k, weight_strategy)
        synthetic_profile = result['synthetic_profile']
        
        # Build display profile (curated for UI)
        display_profile = PersonaBuilder.build_display_profile(synthetic_profile)
        
        # Build persona description
        persona_description = PersonaBuilder.build_persona_description(
            display_profile, synthetic_profile
        )
        
        # Build chat system prompt
        chat_system_prompt = PersonaBuilder.build_chat_system_prompt(
            display_profile, synthetic_profile
        )
        
        return {
            'success': True,
            'full_profile': synthetic_profile,  # All 665 features
            'display_profile': display_profile,  # Curated for UI display
            'persona_description': persona_description,  # Natural language intro
            'chat_system_prompt': chat_system_prompt,  # For LLM roleplay
            'metadata': {
                'based_on_customers': synthetic_profile['_based_on_customers'],
                'weights': synthetic_profile['_weights'],
                'candidate_pool_size': result['candidate_pool_size'],
                'relaxed_filters': result['relaxed_filters'],
                'metric_used': metric,
                'weight_strategy': weight_strategy
            }
        }


# Initialize engine
print("Initializing Advanced Twin Engine with Persona Generation...")
engine = AdvancedTwinEngineWithPersona(
    '/mnt/user-data/uploads/features_engineering_step1_665.csv',
    n_components=50
)
print("Engine initialized successfully!")


# ============================================================================
# API ENDPOINTS
# ============================================================================

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'customers': engine.n_customers,
        'features': len(engine.numeric_cols),
        'persona_generation': True
    })


@app.route('/api/generate-persona', methods=['POST'])
def generate_persona():
    """
    Generate a complete persona for chat interface
    
    Request:
    {
        "city": "Mumbai",
        "gender": "Male",  // or use gender_num: 1
        "age_band": "26-30 years",  // or use age_mid: 28.0
        "income_band": "INR 10,00,001 to 15,00,000",  // or use income_mid: 1250000.0
        "top_k": 10,  // optional, default 10
        "metric": "mahalanobis",  // optional
        "weight_strategy": "inverse_distance"  // optional
    }
    
    Response:
    {
        "success": true,
        "display_profile": {
            "demographics": {...},
            "shopping_behavior": {...},
            "spending": {...},
            "app_preferences": {...}
        },
        "persona_description": "I'm a 26-30 years male living in Mumbai...",
        "chat_system_prompt": "You are roleplaying as...",
        "full_profile": {...},  // All 665 features
        "metadata": {...}
    }
    """
    try:
        data = request.json
        
        # Map user-friendly inputs to internal format
        preferences = {}
        
        # City
        if 'city' in data:
            preferences['city'] = data['city']
        
        # Gender
        if 'gender' in data:
            gender_map = {'male': 1, 'female': 0}
            preferences['gender_num'] = gender_map.get(data['gender'].lower(), 1)
        elif 'gender_num' in data:
            preferences['gender_num'] = data['gender_num']
        
        # Age
        if 'age_band' in data:
            age_map = {
                '18-25 years': 21.5,
                '26-30 years': 28.0,
                '31-35 years': 33.0,
                '36-40 years': 38.0,
                'more than 40 years': 45.0
            }
            preferences['age_mid'] = age_map.get(data['age_band'].lower(), 28.0)
        elif 'age_mid' in data:
            preferences['age_mid'] = data['age_mid']
        
        # Income
        if 'income_band' in data:
            income_map = {
                'less than inr 3,00,000': 150000.0,
                'inr 3,00,001 to 5,00,000': 400000.0,
                'inr 5,00,001 to 10,00,000': 750000.0,
                'inr 10,00,001 to 15,00,000': 1250000.0,
                'inr 15,00,001 to 20,00,000': 1750000.0
            }
            preferences['income_mid'] = income_map.get(data['income_band'].lower(), 750000.0)
        elif 'income_mid' in data:
            preferences['income_mid'] = data['income_mid']
        
        if not preferences:
            return jsonify({'error': 'Please provide at least one demographic filter'}), 400
        
        # Optional parameters
        top_k = data.get('top_k', 10)
        metric = data.get('metric', 'mahalanobis')
        weight_strategy = data.get('weight_strategy', 'inverse_distance')
        
        # Generate persona
        result = engine.generate_persona(
            preferences=preferences,
            metric=metric,
            top_k=top_k,
            weight_strategy=weight_strategy
        )
        
        return jsonify(result)
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    print("\n" + "="*70)
    print("Advanced Customer Twin Generator API with Persona Generation")
    print("="*70)
    print("Starting server on http://localhost:5000")
    print("\nAPI Endpoints:")
    print("  GET  /api/health            - Health check")
    print("  POST /api/generate-persona  - Generate persona for chat")
    print("="*70)
    app.run(debug=True, port=5000, host='0.0.0.0')
