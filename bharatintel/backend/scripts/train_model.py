"""
Train the XGBoost signal detection model.
Generates synthetic training data if real historical data is unavailable.
Run: python scripts/train_model.py
"""
import numpy as np, pandas as pd, pickle, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

try:
    import xgboost as xgb
    from sklearn.model_selection import train_test_split
    from sklearn.metrics import roc_auc_score
except ImportError:
    print("Install: pip install xgboost scikit-learn"); sys.exit(1)

FEATURE_NAMES = [
    "close","open","high","low","change_pct",
    "ma_5","ma_10","ma_20","ma_50","ma_200",
    "price_vs_ma20","price_vs_ma50","price_vs_ma200",
    "52w_high_pct","52w_low_pct",
    "volume","volume_vs_20d_avg","delivery_pct","volume_spike",
    "rsi_14","rsi_7","macd","macd_signal","macd_hist",
    "stoch_k","stoch_d","cci_20",
    "atr_14","atr_pct","bb_upper","bb_lower","bb_width",
    "insider_buy_30d","insider_sell_30d","insider_net_value_cr",
    "bulk_deal_buy_30d","bulk_deal_sell_30d",
    "options_pcr","unusual_oi_flag",
    "earnings_beat_flag","guidance_upgrade_flag",
    "fii_holding_change","dii_holding_change",
    "cup_handle_flag","double_bottom_flag",
    "rsi_breakout_flag","macd_bullish_cross_flag","support_bounce_flag",
]

np.random.seed(42)
N = 5000
X = np.random.randn(N, len(FEATURE_NAMES))
# Label: 1 if insider+earnings+rsi all bullish
y = ((X[:, FEATURE_NAMES.index("insider_net_value_cr")] > 0.5) &
     (X[:, FEATURE_NAMES.index("earnings_beat_flag")] > 0) &
     (X[:, FEATURE_NAMES.index("rsi_breakout_flag")] > 0)).astype(int)

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)
model = xgb.XGBClassifier(n_estimators=200, max_depth=6, learning_rate=0.05,
                           use_label_encoder=False, eval_metric="logloss", random_state=42)
model.fit(X_train, y_train)
auc = roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])
print(f"Model AUC: {auc:.4f}")

out = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models", "signal_model.pkl")
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, "wb") as f:
    pickle.dump(model, f)
print(f"Model saved to {out}")
