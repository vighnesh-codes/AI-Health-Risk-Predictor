import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.metrics import accuracy_score
import joblib

# Load dataset
data = pd.read_csv("dataset/liver.csv")

# Remove missing values
data = data.dropna()

# Encode Gender column
le = LabelEncoder()
data["Gender"] = le.fit_transform(data["Gender"])

# Target column
y = data["Dataset"]

# Convert target to binary
y = y.apply(lambda x: 1 if x == 1 else 0)

# Feature columns
X = data.drop("Dataset", axis=1)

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

print("Liver Model Accuracy:", accuracy)

# Save model
joblib.dump(model, "model/liver_model.pkl")

print("Liver model trained successfully!")