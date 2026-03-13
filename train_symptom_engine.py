"""
train_symptom_engine.py
========================
Trains a symptom-based model covering 400+ diseases.
Dataset: Kaggle 'disease-symptom-description-dataset'
 
Run: python train_symptom_engine.py
"""
 
import pandas as pd
import numpy as np
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score
import joblib
import os
import warnings
warnings.filterwarnings("ignore")
 
# ─── Paths ───────────────────────────────────────────────────────────────────
DATASET_PATH = "dataset/symptom_disease.csv"
MODEL_OUT     = "model/symptom_engine.pkl"
ENCODER_OUT   = "model/disease_label_encoder.pkl"
SYMPTOMS_OUT  = "model/symptom_columns.pkl"
 
os.makedirs("model", exist_ok=True)
 
# ─── Load Dataset ─────────────────────────────────────────────────────────────
print("📂 Loading symptom-disease dataset...")
df = pd.read_csv(DATASET_PATH)
print(f"   Shape: {df.shape}")
print(f"   Columns: {list(df.columns[:5])}...")
 
# Strip whitespace from all string columns
df = df.applymap(lambda x: x.strip() if isinstance(x, str) else x)
 
# ─── Build Binary Symptom Matrix ──────────────────────────────────────────────
# The dataset has columns: Disease, Symptom_1, Symptom_2, ... Symptom_17
# We pivot this into a wide binary matrix: 1 row per sample, 1 col per unique symptom
 
print("🔄 Building binary symptom matrix...")
 
disease_col = "Disease"
symptom_cols = [c for c in df.columns if c != disease_col]
 
# Collect all unique symptoms
all_symptoms = set()
for col in symptom_cols:
    unique = df[col].dropna().unique()
    all_symptoms.update(unique)
 
all_symptoms = sorted([s for s in all_symptoms if isinstance(s, str) and s.strip() != ''])
print(f"   Found {len(all_symptoms)} unique symptoms")
print(f"   Found {df[disease_col].nunique()} unique diseases")
 
# Build binary matrix
rows = []
for _, row in df.iterrows():
    sample_symptoms = set(row[symptom_cols].dropna().values)
    binary_row = {s: int(s in sample_symptoms) for s in all_symptoms}
    binary_row[disease_col] = row[disease_col]
    rows.append(binary_row)
 
matrix_df = pd.DataFrame(rows)
 
X = matrix_df[all_symptoms]
y = matrix_df[disease_col]
 
# ─── Encode Labels ────────────────────────────────────────────────────────────
le = LabelEncoder()
y_encoded = le.fit_transform(y)
print(f"\n✅ Classes: {len(le.classes_)} diseases")
 
# ─── Train / Test Split ───────────────────────────────────────────────────────
X_train, X_test, y_train, y_test = train_test_split(
    X, y_encoded, test_size=0.2, random_state=42, stratify=y_encoded
)
 
# ─── Train Model ──────────────────────────────────────────────────────────────
print("\n🚀 Training Gradient Boosting model...")
model = GradientBoostingClassifier(
    n_estimators=200,
    max_depth=6,
    learning_rate=0.1,
    subsample=0.8,
    random_state=42,
    verbose=0
)
model.fit(X_train, y_train)
 
# ─── Evaluate ─────────────────────────────────────────────────────────────────
y_pred = model.predict(X_test)
acc = accuracy_score(y_test, y_pred)
print(f"\n📊 Test Accuracy: {acc * 100:.2f}%")
print("\nTop-disease Classification Report:")
print(classification_report(
    y_test, y_pred,
    target_names=le.classes_,
    zero_division=0,
    labels=np.unique(y_pred)
))
 
# ─── Save ─────────────────────────────────────────────────────────────────────
joblib.dump(model, MODEL_OUT)
joblib.dump(le, ENCODER_OUT)
joblib.dump(all_symptoms, SYMPTOMS_OUT)
 
print(f"\n✅ Saved:")
print(f"   → {MODEL_OUT}")
print(f"   → {ENCODER_OUT}")
print(f"   → {SYMPTOMS_OUT}")
print(f"\n🏥 Symptom Engine covers {len(le.classes_)} diseases and {len(all_symptoms)} symptoms!")
 