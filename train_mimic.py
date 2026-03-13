import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder

# Load dataset
df = pd.read_csv("dataset/structured_medical_records.csv")

print("Dataset preview:")
print(df.head())

# Example target column
target_column = df.columns[-1]   # assumes last column is disease/target

# Separate features and target
X = df.drop(target_column, axis=1)
y = df[target_column]

# Encode target if it is text
if y.dtype == "object":
    target_encoder = LabelEncoder()
    y = target_encoder.fit_transform(y)
    joblib.dump(target_encoder, "model/mimic_encoder.pkl")

# Encode categorical columns
for col in X.columns:
    if X[col].dtype == "object":
        le = LabelEncoder()
        X[col] = le.fit_transform(X[col])

# Split dataset
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# Train model
model = RandomForestClassifier(n_estimators=300)

model.fit(X_train, y_train)

# Save model
joblib.dump(model, "model/mimic_model.pkl")

print("MIMIC model trained successfully")