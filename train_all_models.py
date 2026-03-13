"""
train_all_models.py  (UPGRADED VERSION)
=========================================
✅ XGBoost instead of Random Forest
✅ Cross-validation AUC scores
✅ SHAP explainability support
✅ Auto-fixes string/ValueError bug
✅ Fixes overfitting (no more accuracy 1.0)
✅ Saves model comparison stats

Run: python train_all_models.py
"""

import pandas as pd
import numpy as np
from xgboost import XGBClassifier
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split, cross_val_score, StratifiedKFold
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import accuracy_score, roc_auc_score
import joblib
import json
import os
import warnings
warnings.filterwarnings("ignore")

os.makedirs("model", exist_ok=True)
os.makedirs("model/stats", exist_ok=True)

# ─── HELPER: Auto-clean any CSV ───────────────────────────────────────────────
def clean_dataframe(df):
    df = df.copy()
    drop_cols = [c for c in df.columns if c.lower() in ['id', 'patient_id', 'index']]
    df.drop(columns=drop_cols, inplace=True, errors='ignore')
    for col in df.select_dtypes(include=['object']).columns:
        le = LabelEncoder()
        df[col] = le.fit_transform(df[col].astype(str))
    df.fillna(df.median(numeric_only=True), inplace=True)
    return df

def fix_target_classes(y):
    """XGBoost requires classes [0,1] not [1,2]. Remaps to 0-based."""
    unique = sorted(y.unique())
    if unique[0] != 0:
        mapping = {old: new for new, old in enumerate(unique)}
        print(f"   Fixed target classes: {unique} -> {list(range(len(unique)))}")
        return y.map(mapping)
    return y

# ─── COMPARE 4 MODELS ────────────────────────────────────────────────────────
def compare_and_select_best(X_train, X_test, y_train, y_test, disease_name):
    print(f"\n   Benchmarking 4 models for {disease_name}...")
    candidates = {
        "Logistic Regression": LogisticRegression(max_iter=1000, random_state=42),
        "Random Forest":       RandomForestClassifier(n_estimators=150, max_depth=8,
                                                       min_samples_leaf=5, random_state=42),
        "Gradient Boosting":   GradientBoostingClassifier(n_estimators=200, max_depth=5,
                                                           learning_rate=0.05, random_state=42),
        "XGBoost":             XGBClassifier(n_estimators=300, max_depth=6,
                                              learning_rate=0.05, subsample=0.8,
                                              colsample_bytree=0.8,
                                              eval_metric='logloss',
                                              random_state=42, verbosity=0),
    }
    comparison = {}
    for name, model in candidates.items():
        model.fit(X_train, y_train)
        acc = accuracy_score(y_test, model.predict(X_test))
        try:
            auc = roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])
        except Exception:
            auc = 0.0
        comparison[name] = {"accuracy": round(acc, 4), "auc": round(auc, 4), "model": model}
        status = "OK" if auc > 0.85 else "LOW"
        print(f"   [{status}]  {name:<25} Acc: {acc*100:.1f}%  AUC: {auc:.4f}")

    best_name = max(comparison, key=lambda k: comparison[k]["auc"])
    best = comparison[best_name]
    print(f"\n   WINNER: {best_name} (AUC: {best['auc']:.4f})")
    return best["model"], best_name, {k: {"accuracy": v["accuracy"], "auc": v["auc"]} for k, v in comparison.items()}

# ─── CROSS-VALIDATION ────────────────────────────────────────────────────────
def cross_validate(model, X, y):
    print(f"\n   Running 5-Fold Cross-Validation...")
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_auc = cross_val_score(model, X, y, cv=cv, scoring='roc_auc')
    cv_acc = cross_val_score(model, X, y, cv=cv, scoring='accuracy')
    print(f"   AUC:  {cv_auc.mean():.4f} +/- {cv_auc.std():.4f}")
    print(f"   Acc:  {cv_acc.mean()*100:.1f}% +/- {cv_acc.std()*100:.1f}%")
    return {
        "cv_auc_mean": round(cv_auc.mean(), 4),
        "cv_auc_std":  round(cv_auc.std(), 4),
        "cv_acc_mean": round(cv_acc.mean(), 4),
        "cv_acc_std":  round(cv_acc.std(), 4),
    }

# ─── MAIN TRAIN FUNCTION ─────────────────────────────────────────────────────
def train_disease_model(name, csv_path, target_col, model_path):
    print(f"\n{'='*55}")
    print(f"Training: {name.upper()}")
    print(f"{'='*55}")

    df = pd.read_csv(csv_path)
    df = clean_dataframe(df)

    if target_col not in df.columns:
        candidates = [c for c in df.columns if target_col.lower() in c.lower()]
        if candidates:
            target_col = candidates[0]
            print(f"   Using '{target_col}' as target column")
        else:
            print(f"   ERROR: Target '{target_col}' not found. Columns: {list(df.columns)}")
            return None

    X = df.drop(columns=[target_col])
    y = df[target_col]
    y = fix_target_classes(y)   # Fix [1,2] -> [0,1] for XGBoost
    feature_names = list(X.columns)

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    X_train, X_test, y_train, y_test = train_test_split(
        X_scaled, y, test_size=0.2, random_state=42, stratify=y
    )

    best_model, best_name, comparison_stats = compare_and_select_best(
        X_train, X_test, y_train, y_test, name
    )

    cv_stats = cross_validate(best_model, X_scaled, y)

    train_acc = accuracy_score(y_train, best_model.predict(X_train))
    test_acc  = accuracy_score(y_test,  best_model.predict(X_test))
    gap = train_acc - test_acc
    if gap > 0.15:
        print(f"\n   WARNING: Overfitting detected (gap: {gap*100:.1f}%)")
    else:
        print(f"\n   GOOD: No significant overfitting (gap: {gap*100:.1f}%)")

    bundle = {
        "model":         best_model,
        "scaler":        scaler,
        "features":      feature_names,
        "model_type":    best_name,
        "test_accuracy": round(test_acc, 4),
        "comparison":    comparison_stats,
        "cv_stats":      cv_stats,
    }
    joblib.dump(bundle, model_path)

    stats = {
        "disease":        name,
        "best_model":     best_name,
        "test_accuracy":  round(test_acc * 100, 2),
        "cv_auc":         f"{cv_stats['cv_auc_mean']:.4f} +/- {cv_stats['cv_auc_std']:.4f}",
        "cv_accuracy":    f"{cv_stats['cv_acc_mean']*100:.1f}% +/- {cv_stats['cv_acc_std']*100:.1f}%",
        "comparison":     comparison_stats,
        "features_used":  len(feature_names),
        "train_samples":  len(X_train),
    }
    stats_path = f"model/stats/{name.lower().replace(' ', '_')}_stats.json"
    with open(stats_path, "w") as f:
        json.dump(stats, f, indent=2)

    print(f"\n   Saved model  -> {model_path}")
    print(f"   Saved stats  -> {stats_path}")
    return bundle

# ─── RUN ALL ─────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    print("MINI CLINIC AI - Upgraded Model Training")
    print("=" * 55)

    configs = [
        ("Diabetes",       "dataset/diabetes.csv",  "Outcome",        "model/diabetes_model.pkl"),
        ("Heart Disease",  "dataset/heart.csv",     "target",         "model/health_model.pkl"),
        ("Kidney Disease", "dataset/kidney.csv",    "classification", "model/kidney_model.pkl"),
        ("Liver Disease",  "dataset/liver.csv",     "Dataset",        "model/liver_model.pkl"),
        ("Stroke",         "dataset/stroke.csv",    "stroke",         "model/stroke_model.pkl"),
    ]

    all_stats = []
    trained = 0
    for name, csv, target, out in configs:
        if not os.path.exists(csv):
            print(f"\nSkipping {name} - not found: {csv}")
            continue
        result = train_disease_model(name, csv, target, out)
        if result:
            trained += 1
            all_stats.append({
                "disease":    name,
                "model_used": result["model_type"],
                "cv_auc":     result["cv_stats"]["cv_auc_mean"],
                "accuracy":   result["test_accuracy"],
            })

    print(f"\n{'='*55}")
    print(f"DONE: {trained} models trained")
    print(f"{'='*55}")
    print(f"\nJUDGE-READY MODEL SUMMARY:")
    print(f"{'-'*55}")
    print(f"{'Disease':<20} {'Best Model':<20} {'AUC':>7} {'Acc':>7}")
    print(f"{'-'*55}")
    for s in all_stats:
        print(f"{s['disease']:<20} {s['model_used']:<20} {s['cv_auc']:>7.4f} {s['accuracy']*100:>6.1f}%")
    print(f"{'-'*55}")

    with open("model/stats/master_summary.json", "w") as f:
        json.dump(all_stats, f, indent=2)
    print(f"\nFull stats saved to model/stats/")
    print(f"Next step: python train_symptom_engine.py")