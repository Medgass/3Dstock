"""
RobotStock - Prediction REST API
=================================
Flask microservice exposing the prediction engine as REST endpoints.
Runs on port 5000 by default.

Endpoints:
  GET /api/predictions/summary        - Overall analytics summary
  GET /api/predictions/global          - Global demand forecast (ETS + Ridge)
  GET /api/predictions/rf              - RandomForest demand forecast
  GET /api/predictions/products        - All-products demand forecast
  GET /api/predictions/product/<name>  - Single product forecast
  GET /api/predictions/expiry          - Expiry risk analysis
  GET /api/predictions/anomalies       - Stock anomalies
  GET /api/predictions/health          - Health check
"""

import os
import sys
import traceback
from flask import Flask, jsonify, request
from flask_cors import CORS

from prediction_engine import PredictionEngine

app = Flask(__name__)
CORS(app)

# Resolve data directory (CSVs live alongside this file)
DATA_DIR = os.path.dirname(os.path.abspath(__file__))
engine = PredictionEngine(DATA_DIR)
print(f"[PredictionAPI] Loading data from {DATA_DIR} ...")
try:
    info = engine.load_data()
    print(f"[PredictionAPI] Data loaded: {info}")
except Exception as e:
    print(f"[PredictionAPI] WARNING - data load failed: {e}")
    traceback.print_exc()


# ------------------------------------------------------------------
# ENDPOINTS
# ------------------------------------------------------------------

@app.route("/api/predictions/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "loaded": engine._loaded})


@app.route("/api/predictions/summary", methods=["GET"])
def summary():
    try:
        data = engine.get_summary()
        return jsonify({"success": True, "data": data})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/predictions/global", methods=["GET"])
def global_forecast():
    try:
        horizon = int(request.args.get("horizon", 30))
        data = engine.train_global_forecast(horizon)
        return jsonify({"success": True, "data": data})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/predictions/rf", methods=["GET"])
def random_forest_forecast():
    try:
        horizon = int(request.args.get("horizon", 30))
        data = engine.train_random_forest(horizon)
        return jsonify({"success": True, "data": data})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/predictions/products", methods=["GET"])
def all_products_forecast():
    try:
        horizon = int(request.args.get("horizon", 14))
        data = engine.forecast_all_products(horizon)
        return jsonify({"success": True, "data": data})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/predictions/product/<product_name>", methods=["GET"])
def product_forecast(product_name: str):
    try:
        horizon = int(request.args.get("horizon", 30))
        data = engine.forecast_product(product_name, horizon)
        if "error" in data:
            return jsonify({"success": False, "error": data["error"]}), 404
        return jsonify({"success": True, "data": data})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/predictions/expiry", methods=["GET"])
def expiry_risk():
    try:
        data = engine.analyze_expiry_risk()
        return jsonify({"success": True, "data": data})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/predictions/anomalies", methods=["GET"])
def anomalies():
    try:
        data = engine.detect_anomalies()
        return jsonify({"success": True, "data": data})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/predictions/catalog", methods=["GET"])
def product_catalog():
    try:
        data = engine.get_product_list()
        return jsonify({"success": True, "data": data})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# ------------------------------------------------------------------
# MAIN
# ------------------------------------------------------------------
if __name__ == "__main__":
    port = int(os.environ.get("PREDICTION_PORT", 5000))
    print(f"[PredictionAPI] Starting on port {port} ...")
    app.run(host="0.0.0.0", port=port, debug=False)
