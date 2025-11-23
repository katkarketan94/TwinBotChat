from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.neighbors import NearestNeighbors
import json

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend access

# ------------------------------------------------------------
# TWIN ENGINE CLASS
# ------------------------------------------------------------
class TwinEngine:
    def __init__(self, csv_path):
        self.df = pd.read_csv(csv_path)
        self.df_original = self.df.copy()

        # Keep a list of numeric columns for similarity
        num_cols = self.df.select_dtypes(include=[np.number]).columns.tolist()
        num_cols = [c for c in num_cols if c not in ["customer_id"]]
        self.num_cols = num_cols

        # Fill NaNs with 0 for similarity
        X_num = self.df[self.num_cols].fillna(0).values

        # Scale features
        self.scaler = StandardScaler()
        X_scaled = self.scaler.fit_transform(X_num)

        # Fit nearest neighbors model on full data
        self.nn = NearestNeighbors(n_neighbors=10, metric="euclidean")
        self.nn.fit(X_scaled)

        print(f"Loaded {self.df.shape[0]} customers, using {len(self.num_cols)} numeric features.")

    def filter_candidates(self, prefs: dict):
        candidates = self.df.copy()
        for key, val in prefs.items():
            if key not in candidates.columns:
                continue
            candidates = candidates[candidates[key] == val]
        return candidates

    def pick_nearest(self, candidates_idx):
        if len(candidates_idx) == 0:
            return None
        X_cand = self.df.loc[candidates_idx, self.num_cols].fillna(0).values
        X_cand_scaled = self.scaler.transform(X_cand)
        centroid = X_cand_scaled.mean(axis=0, keepdims=True)
        distances, indices = self.nn.kneighbors(centroid, n_neighbors=1)
        nearest_idx = indices[0][0]
        return nearest_idx

    def generate_twin(self, preferences: dict):
        # Remove segment_k3 if accidentally included
        preferences = {k: v for k, v in preferences.items() if k != 'segment_k3' and v is not None}
        
        candidates = self.filter_candidates(preferences)
        relaxed = False
        if len(candidates) == 0:
            candidates = self.df
            relaxed = True

        nearest_idx = self.pick_nearest(candidates.index)
        if nearest_idx is None:
            raise RuntimeError("No candidate found even after relaxing filters.")

        base_row = self.df.loc[nearest_idx].copy()

        for key, val in preferences.items():
            if key in base_row.index:
                base_row[key] = val

        return {
            "twin_row": base_row,
            "relaxed_filters": relaxed,
            "preferences": preferences,
        }

    def build_profile_text(self, row: pd.Series):
        city = row.get("city", "Unknown city")
        age_band = row.get("age_band", "Unknown age")
        income_band = row.get("income_band", "Unknown income")
        gender = row.get("gender", "Unknown gender")
        occ = row.get("occupation", "Unknown occupation")

        total_spend = row.get("total_grocery_spend_num", np.nan)
        online_spend = row.get("online_grocery_spend_num", np.nan)
        online_share = (
            f"{online_spend / total_spend:.0%}" if pd.notna(total_spend) and total_spend > 0 and pd.notna(online_spend)
            else "N/A"
        )

        planning_style_idx = row.get("planning_style_index", np.nan)
        planning_desc_map = {
            0: "never plans groceries",
            1: "used to plan but now buys more unplanned, frequent orders due to instant delivery",
            2: "always plans grocery purchases",
            3: "never used to plan but started planning after e-grocery apps",
        }
        planning_desc = planning_desc_map.get(planning_style_idx, "has an unknown planning style")

        tenure = row.get("online_tenure_years", np.nan)
        if pd.notna(tenure):
            tenure_desc = f"has been ordering groceries online for about {tenure:.1f} years"
        else:
            tenure_desc = "has an unknown history with online groceries"

        favorite_app = None
        freq_cols = [c for c in row.index if c.startswith("frequency_app_") and c.endswith("_num")]
        if freq_cols:
            freq_vals = {c: row[c] for c in freq_cols if pd.notna(row[c])}
            if freq_vals:
                best_col = max(freq_vals, key=freq_vals.get)
                favorite_app = best_col.replace("frequency_app_", "").replace("_num", "")

        channel_bits = []
        if "pref_channel_online_instant" in row.index and row["pref_channel_online_instant"] == 1:
            channel_bits.append("instant online delivery apps")
        if "pref_channel_online_slotted" in row.index and row["pref_channel_online_slotted"] == 1:
            channel_bits.append("slotted online delivery")
        if "pref_channel_offline_organized" in row.index and row["pref_channel_offline_organized"] == 1:
            channel_bits.append("organized offline supermarkets")
        if "pref_channel_offline_unorganized" in row.index and row["pref_channel_offline_unorganized"] == 1:
            channel_bits.append("local kirana stores")

        channel_desc = ", ".join(channel_bits) if channel_bits else "no clear stated channel preference"

        lines = []
        lines.append(f"This customer lives in {city}, is in the age band {age_band}, "
                     f"with household income {income_band}, identifies as {gender}, "
                     f"and is a {occ}.")
        lines.append(f"They {planning_desc} and {tenure_desc}.")
        if pd.notna(total_spend):
            lines.append(f"They spend roughly INR {total_spend:,.0f} per month on groceries in total.")
        if pd.notna(online_spend):
            lines.append(f"Of that, about INR {online_spend:,.0f} is via online channels "
                         f"(online share: {online_share}).")
        lines.append(f"In terms of shopping channels, they prefer {channel_desc}.")

        if favorite_app:
            lines.append(f"Their most frequently used app appears to be {favorite_app}.")
        else:
            lines.append("Their most frequently used app is unclear from the data.")

        return " ".join(lines)

    def build_profile_dict(self, row: pd.Series):
        d = {
            "city": row.get("city", None),
            "age_band": row.get("age_band", None),
            "income_band": row.get("income_band", None),
            "gender": row.get("gender", None),
            "occupation": row.get("occupation", None),
            "online_tenure_years": row.get("online_tenure_years", None),
            "planning_style_index": row.get("planning_style_index", None),
            "total_grocery_spend_num": row.get("total_grocery_spend_num", None),
            "online_grocery_spend_num": row.get("online_grocery_spend_num", None),
        }

        freq_cols = [c for c in row.index if c.startswith("frequency_app_") and c.endswith("_num")]
        if freq_cols:
            freq_vals = {c: row[c] for c in freq_cols if pd.notna(row[c])}
            if freq_vals:
                best_col = max(freq_vals, key=freq_vals.get)
                favorite_app = best_col.replace("frequency_app_", "").replace("_num", "")
            else:
                favorite_app = None
        else:
            favorite_app = None

        d["favorite_app"] = favorite_app
        return d

# Initialize the engine
engine = TwinEngine('/mnt/user-data/uploads/features_smart_with_segments.csv')

# ------------------------------------------------------------
# API ENDPOINTS
# ------------------------------------------------------------

@app.route('/api/options', methods=['GET'])
def get_options():
    """Return available options for the form"""
    return jsonify({
        'cities': sorted(engine.df['city'].unique().tolist()),
        'age_bands': ['18-25 years', '26-30 years', '31-35 years', '36-40 years', 'More than 40 years'],
        'genders': ['Male', 'Female'],
        'income_bands': [
            'Less than INR 3,00,000',
            'INR 3,00,001 to 5,00,000',
            'INR 5,00,001 to 10,00,000',
            'INR 10,00,001 to 15,00,000',
            'INR 15,00,001 to 20,00,000',
            'More than INR 20,00,000'
        ]
    })

@app.route('/api/generate-twin', methods=['POST'])
def generate_twin():
    """Generate a customer twin based on preferences"""
    try:
        data = request.json
        preferences = {
            'city': data.get('city'),
            'age_band': data.get('age_band'),
            'gender': data.get('gender'),
            'income_band': data.get('income_band'),
        }
        
        # Remove None values
        preferences = {k: v for k, v in preferences.items() if v is not None}
        
        if not preferences:
            return jsonify({'error': 'Please provide at least one preference'}), 400
        
        twin = engine.generate_twin(preferences)
        twin_row = twin["twin_row"]
        
        profile_text = engine.build_profile_text(twin_row)
        profile_dict = engine.build_profile_dict(twin_row)
        
        # Convert numpy types to Python types for JSON serialization
        for key, val in profile_dict.items():
            if isinstance(val, (np.integer, np.floating)):
                profile_dict[key] = float(val)
        
        return jsonify({
            'success': True,
            'profile_text': profile_text,
            'profile_dict': profile_dict,
            'relaxed_filters': twin['relaxed_filters']
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print("\n=== Customer Twin Generator API ===")
    print("Starting server on http://localhost:5000")
    print("API Endpoints:")
    print("  GET  /api/options - Get available options")
    print("  POST /api/generate-twin - Generate a customer twin")
    app.run(debug=True, port=5000, host='0.0.0.0')
