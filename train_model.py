import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.metrics import accuracy_score
import joblib

# Load dataset
data = pd.read_csv("dataset/heart.csv")

# Remove missing values
data = data.dropna()

# Target column
y = data["Heart Disease Status"]

# Feature columns
X = data.drop("Heart Disease Status", axis=1)

# Convert text/categorical columns into numbers
X = pd.get_dummies(X)

# Scale numerical features
scaler = StandardScaler()
X = scaler.fit_transform(X)

# Split dataset into training and testing
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# Train stronger model
model = GradientBoostingClassifier()

model.fit(X_train, y_train)

# Evaluate accuracy
y_pred = model.predict(X_test)

accuracy = accuracy_score(y_test, y_pred)

print("Model Accuracy:", accuracy)

# Save trained model
joblib.dump(model, "model/health_model.pkl")

print("Model trained and saved successfully!")
data = pd.read_csv("dataset/heart.csv")
