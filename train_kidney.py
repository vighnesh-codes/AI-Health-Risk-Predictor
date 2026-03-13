import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.metrics import accuracy_score
import joblib

# Load dataset
data = pd.read_csv("dataset/kidney.csv")

# Remove missing values
data = data.dropna()

# Target column
y = data["classification"]

# Convert target to binary
y = y.map({"ckd": 1, "notckd": 0})

# Features
X = data.drop("classification", axis=1)

# Convert categorical text to numbers
X = pd.get_dummies(X)

# Split dataset
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# Train model
model = GradientBoostingClassifier()

model.fit(X_train, y_train)

# Evaluate
y_pred = model.predict(X_test)

accuracy = accuracy_score(y_test, y_pred)

print("Kidney Model Accuracy:", accuracy)

# Save model
joblib.dump(model, "model/kidney_model.pkl")

print("Kidney model trained successfully!")