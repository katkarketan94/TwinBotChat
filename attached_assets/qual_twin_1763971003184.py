"""
qual_twin.py

Qualitative Digital Twin engine based on 1D demographics:
- age (years, numeric)
- city_tier (1, 2, 3, ...)
- income (in lakhs per year; e.g. 10 = 10L)
- gender ("Male"/"Female")

Typical usage:

    from qual_twin import QualTwinEngine

    engine = QualTwinEngine(
        excel_path="VOC 1105 - E-groceries VoC research - Transcripts.xlsx"
    )

    twin = engine.find_twin(age=29, city_tier=1, income_L=10, gender="Female")

    print(twin["match_quality"])
    print(twin["top_matches"][["resp_id","Gender","Location","Age",
                               "income_L","distance","weight"]])

    # Later in your app, you can:
    # 1) Pull full rows from `twin["top_matches"]`
    # 2) Use those as context for an LLM to "speak" as the twin
"""

import re
from dataclasses import dataclass
from typing import Dict, Optional, List

import numpy as np
import pandas as pd


# -------------------------
# Helpers
# -------------------------

def _parse_income_to_lakhs(value) -> float:
    """
    Convert income strings like "~7 L", "~10 L ", "25" into float lakhs.
    Returns np.nan if cannot parse.
    """
    if pd.isna(value):
        return np.nan
    if isinstance(value, (int, float)):
        return float(value)

    s = str(value)
    nums = re.findall(r"\d+\.?\d*", s)
    if not nums:
        return np.nan
    return float(nums[0])


@dataclass
class TwinConfig:
    # City → tier mapping; override if you want different scheme
    city_tier_mapping: Dict[str, int] = None

    # Similarity weights (must sum to 1.0 ideally, but not required)
    w_age: float = 0.4
    w_city: float = 0.2
    w_income: float = 0.3
    w_gender: float = 0.1

    # How many closest respondents to use to build the twin
    top_k: int = 3


class QualTwinEngine:
    def __init__(
        self,
        excel_path: str,
        sheet_name: str = " VoC - transcripts",
        config: Optional[TwinConfig] = None,
    ):
        """
        Initialize the qualitative twin engine.

        excel_path: path to the VOC transcripts Excel file
        sheet_name: sheet containing the 25 IDI transcripts
        config: TwinConfig with weights & city mapping
        """
        self.excel_path = excel_path
        self.sheet_name = sheet_name
        self.config = config or TwinConfig()

        # Default city-tier mapping (you can override via config)
        if self.config.city_tier_mapping is None:
            self.config.city_tier_mapping = {
                "Bangalore": 1,
                "Delhi (including NCR)": 1,
                "Mumbai": 1,
                "Chennai": 1,
                "Hyderabad": 2,
                "Pune": 2,
                "Jaipur": 3,
                "Lucknow": 3,
                "Mysore": 3,
                "Rohtak": 3,
            }

        # Load & preprocess
        self.raw = pd.read_excel(self.excel_path, sheet_name=self.sheet_name)
        self.demo = self._build_demographics_table()
        self._fit_normalization_ranges()

    # -------------------------
    # Internal preprocessing
    # -------------------------

    def _build_demographics_table(self) -> pd.DataFrame:
        """
        Extract demographics from raw transcripts into a clean table:

        Columns:
          - resp_id  (row index in original sheet)
          - Gender, gender_num
          - Location, city_tier
          - Age
          - income_L (income in lakhs)
        """
        df = pd.DataFrame()
        df["resp_id"] = self.raw.index

        # Gender
        df["Gender"] = self.raw["Gender"].astype(str).str.strip()
        df["gender_num"] = df["Gender"].map({"Male": 0, "Female": 1})

        # Location → city tier
        df["Location"] = self.raw["Location"].astype(str).str.strip()
        df["city_tier"] = df["Location"].map(self.config.city_tier_mapping)

        # Age (already numeric in your file)
        df["Age"] = pd.to_numeric(self.raw["Age"], errors="coerce")

        # Income (parse to lakhs)
        df["income_L"] = self.raw["Annual Household Income (INR L)"].apply(
            _parse_income_to_lakhs
        )

        # Keep only rows with complete demographics
        mask = df[["gender_num", "city_tier", "Age", "income_L"]].notna().all(axis=1)
        df = df[mask].reset_index(drop=True)

        return df

    def _fit_normalization_ranges(self):
        """Compute min/max for age and income for distance normalization."""
        self.age_min = float(self.demo["Age"].min())
        self.age_max = float(self.demo["Age"].max())
        self.income_min = float(self.demo["income_L"].min())
        self.income_max = float(self.demo["income_L"].max())

    # -------------------------
    # Core twin logic
    # -------------------------

    def _compute_distances(
        self, age: float, city_tier: int, income_L: float, gender: str
    ) -> pd.DataFrame:
        """
        Vectorized distance computation from the input profile
        to all respondents in self.demo.
        """
        df = self.demo.copy()

        # Normalize numeric differences
        def norm_diff(col, value, vmin, vmax):
            if vmax == vmin:
                return np.zeros(len(col))
            return np.abs(col - value) / (vmax - vmin)

        d_age = norm_diff(df["Age"], age, self.age_min, self.age_max)
        d_income = norm_diff(df["income_L"], income_L, self.income_min, self.income_max)

        # City & gender as 0/1 mismatches
        city_tier = float(city_tier)
        gnum = 1.0 if str(gender).strip().lower().startswith("f") else 0.0

        d_city = (df["city_tier"] != city_tier).astype(float)
        d_gender = (df["gender_num"] != gnum).astype(float)

        # Weighted distance
        cfg = self.config
        total_dist = (
            cfg.w_age * d_age
            + cfg.w_income * d_income
            + cfg.w_city * d_city
            + cfg.w_gender * d_gender
        )

        df["distance"] = total_dist

        # Similarity: rescale to [0,1], where 1 ~ best
        max_d = df["distance"].max()
        if max_d > 0:
            df["similarity"] = 1.0 - df["distance"] / max_d
        else:
            df["similarity"] = 1.0

        # Sort by distance (ascending = closest first)
        df = df.sort_values("distance", ascending=True).reset_index(drop=True)
        return df

    def _compute_match_quality(self, best_distance: float) -> str:
        """Convert best distance into a human string."""
        if best_distance <= 0.15:
            return "excellent"
        elif best_distance <= 0.3:
            return "good"
        elif best_distance <= 0.5:
            return "fair"
        else:
            return "weak"

    def _add_weights(self, df: pd.DataFrame, top_k: int) -> pd.DataFrame:
        """
        Add weights to the top_k matches based on inverse distance.
        These weights can be used as blending coefficients.
        """
        df_top = df.head(top_k).copy()

        # Avoid division by zero: add small epsilon
        eps = 1e-6
        inv_d = 1.0 / (df_top["distance"] + eps)
        weights = inv_d / inv_d.sum()
        df_top["weight"] = weights

        return df_top

    # -------------------------
    # Public API
    # -------------------------

    def find_twin(
        self,
        age: float,
        city_tier: int,
        income_L: float,
        gender: str,
        top_k: Optional[int] = None,
    ) -> Dict:
        """
        Main method: given input demographics, find the closest real respondents.

        Returns a dictionary:
        {
          "input_profile": {...},
          "match_quality": "excellent" / "good" / "fair" / "weak",
          "top_matches": <DataFrame of top_k rows with weights>,
          "all_scored": <full scored DataFrame, sorted by distance>
        }
        """
        if top_k is None:
            top_k = self.config.top_k

        # 1) Compute distances to all respondents
        scored = self._compute_distances(
            age=age, city_tier=city_tier, income_L=income_L, gender=gender
        )

        # 2) Match quality from best distance
        best_distance = float(scored["distance"].iloc[0])
        match_quality = self._compute_match_quality(best_distance)

        # 3) Compute blending weights for top_k
        top_matches = self._add_weights(scored, top_k=top_k)

        # 4) Construct output
        output = {
            "input_profile": {
                "age": age,
                "city_tier": city_tier,
                "income_L": income_L,
                "gender": gender,
            },
            "match_quality": match_quality,
            "top_matches": top_matches,
            "all_scored": scored,
        }
        return output


# -------------------------
# Example usage (for testing)
# -------------------------

if __name__ == "__main__":
    # Adjust the path to where your Excel actually lives
    engine = QualTwinEngine(
        excel_path="VOC 1105 - E-groceries VoC research - Transcripts.xlsx"
    )

    twin = engine.find_twin(age=29, city_tier=1, income_L=10, gender="Female")

    print("Input profile:", twin["input_profile"])
    print("Match quality:", twin["match_quality"])
    print("\nTop matches:")
    print(
        twin["top_matches"][
            ["resp_id", "Gender", "Location", "Age", "income_L", "distance", "weight"]
        ]
    )
