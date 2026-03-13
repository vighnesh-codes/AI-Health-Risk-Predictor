import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import GradientBoostingClassifier
import joblib

data = pd.read_csv("dataset/stroke.csv")

data = data.dropna()

y = data["stroke"]
X = data.drop("stroke", axis=1)

X = pd.get_dummies(X)

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)

model = GradientBoostingClassifier()

model.fit(X_train, y_train)

joblib.dump(model, "model/stroke_model.pkl")

print("Stroke model trained")