import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder

# Load dataset
df = pd.read_csv("dataset/Disease.csv")

print("Columns:", df.columns)

# Separate features and target
X = df.iloc[:, :-1]
y = df.iloc[:, -1]

# Encode target (disease names)
target_encoder = LabelEncoder()
y = target_encoder.fit_transform(y)

# Encode any text columns in features
for col in X.columns:
    if X[col].dtype == "object":
        le = LabelEncoder()
        X[col] = le.fit_transform(X[col])

# Split dataset
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# Train model
model = RandomForestClassifier(n_estimators=200)
model.fit(X_train, y_train)

# Save model
joblib.dump(model, "model/disease_model.pkl")
joblib.dump(target_encoder, "model/disease_encoder.pkl")

print("Disease model trained successfully")