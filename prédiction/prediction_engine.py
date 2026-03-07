"""
RobotStock - Prediction Engine (Core Model)
===========================================
Extracted from kweek-test-notebook.ipynb
Clean prediction model - NO UI, NO Streamlit, NO plots.

Models:
  1. ETS (Holt-Winters) demand forecasting with weekly seasonality
  2. RandomForest demand prediction with external factors
  3. Per-product daily demand forecast (ETS-based)
  4. Expiry risk scoring with discount recommendations
  5. Inventory anomaly detection
"""

import warnings
import numpy as np
import pandas as pd
from pathlib import Path
from datetime import datetime, timedelta

warnings.filterwarnings("ignore")

# ML imports
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_squared_error, mean_absolute_percentage_error, r2_score
from sklearn.preprocessing import StandardScaler
from statsmodels.tsa.holtwinters import ExponentialSmoothing


class PredictionEngine:
    """Core prediction engine for RobotStock warehouse."""

    def __init__(self, data_dir: str = "."):
        self.data_dir = Path(data_dir)
        self.data = {}
        self.models = {}
        self.daily_ts = None
        self._loaded = False

    # ==================================================================
    # DATA LOADING
    # ==================================================================

    def load_data(self) -> dict:
        """Load all CSV datasets."""
        dp = self.data_dir

        self.data["sales"] = pd.read_csv(dp / "restaurant_sales_transactions.csv", parse_dates=["date"])
        self.data["daily"] = pd.read_csv(dp / "restaurant_daily_factors_sales.csv", parse_dates=["date"])
        self.data["products"] = pd.read_csv(dp / "restaurant_products.csv")
        self.data["stock"] = pd.read_csv(
            dp / "restaurant_stock_inventory.csv",
            parse_dates=["arrival_date", "expiration_date"],
        )
        self.data["external"] = pd.read_csv(dp / "restaurant_external_factors.csv", parse_dates=["date"])

        # Build daily time series (aggregated sales + external factors)
        daily_sales = (
            self.data["sales"]
            .groupby("date")
            .agg(
                total_revenue=("total_amount", "sum"),
                total_units=("quantity", "sum"),
                num_transactions=("transaction_id", "nunique"),
            )
            .reset_index()
        )
        ext_cols = [
            "date", "temperature", "humidity", "precipitation",
            "sunshine_hours", "wind_speed", "weather_condition",
            "is_weekend", "event_name", "event_type", "event_impact_factor",
        ]
        available_ext = [c for c in ext_cols if c in self.data["external"].columns]
        self.daily_ts = daily_sales.merge(
            self.data["external"][available_ext], on="date", how="left"
        ).sort_values("date").reset_index(drop=True)

        self._loaded = True
        return {
            "sales_rows": len(self.data["sales"]),
            "daily_rows": len(self.daily_ts),
            "products": len(self.data["products"]),
            "stock_items": len(self.data["stock"]),
        }

    # ==================================================================
    # MODEL 1: Global Demand Forecast (ETS + External Regressors)
    # ==================================================================

    def train_global_forecast(self, horizon: int = 30) -> dict:
        """Train ETS + Ridge model on global daily units sold."""
        if not self._loaded:
            self.load_data()

        y = self.daily_ts["total_units"].values
        feature_cols = ["temperature", "precipitation", "is_weekend"]
        X = self.daily_ts[feature_cols].fillna(0).values

        train_size = len(y) - horizon
        y_train, y_test = y[:train_size], y[train_size:]
        X_train, X_test = X[:train_size], X[train_size:]

        # ETS with weekly seasonality
        ets_model = ExponentialSmoothing(
            y_train, trend="add", seasonal="add",
            seasonal_periods=7, initialization_method="estimated",
        ).fit()
        ets_forecast = ets_model.forecast(horizon)

        # Ridge on ETS residuals (external factor adjustment)
        ets_fitted = ets_model.fittedvalues
        residuals = y_train[len(y_train) - len(ets_fitted):] - ets_fitted
        X_for_ridge = X_train[len(X_train) - len(residuals):]

        ridge = Ridge(alpha=1.0)
        ridge.fit(X_for_ridge, residuals)
        adjustment = ridge.predict(X_test)
        final_forecast = ets_forecast + adjustment

        # Metrics
        rmse = float(np.sqrt(mean_squared_error(y_test, final_forecast)))
        mape = float(mean_absolute_percentage_error(y_test, final_forecast) * 100)
        r2 = float(r2_score(y_test, final_forecast))

        self.models["global_ets"] = ets_model
        self.models["global_ridge"] = ridge

        dates_test = self.daily_ts["date"].iloc[train_size:].tolist()

        return {
            "model": "ETS + External Regressors",
            "horizon_days": horizon,
            "metrics": {"rmse": round(rmse, 2), "mape": round(mape, 2), "r2": round(r2, 3)},
            "forecast": [
                {
                    "date": d.isoformat() if hasattr(d, "isoformat") else str(d),
                    "predicted": round(float(p), 1),
                    "actual": round(float(a), 1),
                }
                for d, p, a in zip(dates_test, final_forecast, y_test)
            ],
        }

    # ==================================================================
    # MODEL 2: RandomForest Demand Prediction
    # ==================================================================

    def train_random_forest(self, horizon: int = 30) -> dict:
        """Train RandomForest regressor with external features."""
        if not self._loaded:
            self.load_data()

        feature_cols = [
            "temperature", "humidity", "precipitation",
            "sunshine_hours", "is_weekend", "event_impact_factor",
        ]
        available = [c for c in feature_cols if c in self.daily_ts.columns]
        X = self.daily_ts[available].fillna(0)
        y = self.daily_ts["total_units"]

        split_idx = len(self.daily_ts) - horizon
        X_train, X_test = X.iloc[:split_idx], X.iloc[split_idx:]
        y_train, y_test = y.iloc[:split_idx], y.iloc[split_idx:]

        rf = RandomForestRegressor(
            n_estimators=300, max_depth=8,
            random_state=42, n_jobs=-1,
        )
        rf.fit(X_train, y_train)
        y_pred = rf.predict(X_test)

        rmse = float(np.sqrt(mean_squared_error(y_test.values, y_pred)))
        mape = float(mean_absolute_percentage_error(y_test.values, y_pred) * 100)
        r2 = float(r2_score(y_test.values, y_pred))

        importances = dict(zip(available, [round(float(v), 4) for v in rf.feature_importances_]))

        self.models["rf"] = rf

        return {
            "model": "RandomForest",
            "horizon_days": horizon,
            "metrics": {"rmse": round(rmse, 2), "mape": round(mape, 2), "r2": round(r2, 3)},
            "feature_importance": importances,
            "forecast": [
                {
                    "date": self.daily_ts["date"].iloc[split_idx + i].isoformat(),
                    "predicted": round(float(y_pred[i]), 1),
                    "actual": round(float(y_test.values[i]), 1),
                }
                for i in range(len(y_pred))
            ],
        }

    # ==================================================================
    # MODEL 3: Per-Product Demand Forecast
    # ==================================================================

    def forecast_product(self, product_name: str, horizon: int = 30) -> dict:
        """Forecast demand for a specific product using ETS."""
        if not self._loaded:
            self.load_data()

        sales = self.data["sales"]
        product_sales = sales[sales["product_name"] == product_name].copy()

        if len(product_sales) == 0:
            return {"error": f"No sales data for '{product_name}'"}

        # Daily aggregation
        daily = product_sales.groupby("date")["quantity"].sum().sort_index()

        # Fill missing dates with 0
        idx = pd.date_range(start=daily.index.min(), end=daily.index.max(), freq="D")
        daily = daily.reindex(idx, fill_value=0)
        y = daily.values

        if len(y) < 14:
            # Too little data, use mean-based forecast
            mean_val = float(np.mean(y)) if len(y) > 0 else 0
            std_val = float(np.std(y)) if len(y) > 1 else 0
            future_dates = pd.date_range(start=daily.index.max() + timedelta(days=1), periods=horizon, freq="D")
            return {
                "product": product_name,
                "model": "Mean Baseline",
                "horizon_days": horizon,
                "historical_mean": round(mean_val, 2),
                "historical_std": round(std_val, 2),
                "forecast": [
                    {
                        "date": d.isoformat(),
                        "predicted": round(mean_val, 1),
                        "lower": round(max(0, mean_val - 1.28 * std_val), 1),
                        "upper": round(mean_val + 1.28 * std_val, 1),
                    }
                    for d in future_dates
                ],
            }

        # ETS model
        train_y = y[:-min(horizon, len(y) // 3)] if len(y) > horizon else y
        try:
            ets = ExponentialSmoothing(
                train_y, trend="add", seasonal="add",
                seasonal_periods=7, initialization_method="estimated",
            ).fit()
            fcast = ets.forecast(horizon)
        except Exception:
            # Fallback to simpler model
            ets = ExponentialSmoothing(train_y, trend="add").fit()
            fcast = ets.forecast(horizon)

        sigma = float(np.std(train_y))
        future_dates = pd.date_range(start=daily.index.max() + timedelta(days=1), periods=horizon, freq="D")

        # Summary stats
        hist_30d = daily.tail(30)
        mean_30d = float(hist_30d.mean())
        total_sold = int(product_sales["quantity"].sum())
        total_revenue = float(product_sales["total_amount"].sum())
        avg_price = round(total_revenue / total_sold, 2) if total_sold > 0 else 0

        return {
            "product": product_name,
            "model": "ETS (Holt-Winters)",
            "horizon_days": horizon,
            "stats": {
                "total_sold": total_sold,
                "total_revenue": round(total_revenue, 2),
                "avg_price": avg_price,
                "mean_daily_30d": round(mean_30d, 2),
                "std_daily": round(sigma, 2),
            },
            "forecast": [
                {
                    "date": d.isoformat(),
                    "predicted": round(max(0, float(fcast[i])), 1),
                    "lower": round(max(0, float(fcast[i]) - 1.28 * sigma), 1),
                    "upper": round(float(fcast[i]) + 1.28 * sigma, 1),
                }
                for i, d in enumerate(future_dates)
            ],
        }

    def forecast_all_products(self, horizon: int = 14) -> list:
        """Forecast demand for ALL products."""
        if not self._loaded:
            self.load_data()

        product_names = self.data["sales"]["product_name"].unique().tolist()
        results = []
        for pname in sorted(product_names):
            try:
                result = self.forecast_product(pname, horizon)
                if "error" not in result:
                    # Summarize for the listing
                    fcast_values = [f["predicted"] for f in result["forecast"]]
                    results.append({
                        "product": pname,
                        "predicted_demand_total": round(sum(fcast_values), 1),
                        "predicted_demand_daily_avg": round(np.mean(fcast_values), 1),
                        "confidence_lower": round(np.mean([f["lower"] for f in result["forecast"]]), 1),
                        "confidence_upper": round(np.mean([f["upper"] for f in result["forecast"]]), 1),
                        "current_stock": result["stats"]["total_sold"],
                        "mean_daily_30d": result["stats"]["mean_daily_30d"],
                        "recommendation": self._recommendation(result),
                        "risk_level": self._risk_level(result),
                    })
            except Exception as e:
                results.append({"product": pname, "error": str(e)})
        return results

    # ==================================================================
    # MODEL 4: Expiry Risk Analysis
    # ==================================================================

    def analyze_expiry_risk(self) -> list:
        """Compute expiry risk for all inventory items."""
        if not self._loaded:
            self.load_data()

        stock = self.data["stock"].copy()

        # Compute days until expiry from today
        today = pd.Timestamp.now().normalize()
        if "expiration_date" in stock.columns:
            stock["days_until_expiry"] = (stock["expiration_date"] - today).dt.days
        elif "days_until_expiry" in stock.columns:
            pass
        else:
            return []

        qty_col = "quantity_available" if "quantity_available" in stock.columns else "quantity_received"

        # Group by product
        grouped = stock.groupby("product_name").agg(
            total_stock=(qty_col, "sum"),
            min_expiry_days=("days_until_expiry", "min"),
            avg_expiry_days=("days_until_expiry", "mean"),
            batches=("batch_id", "count") if "batch_id" in stock.columns else (qty_col, "count"),
            near_expiry_qty=(qty_col, lambda x: x[stock.loc[x.index, "days_until_expiry"] <= 7].sum()),
        ).reset_index()

        grouped["near_expiry_ratio"] = grouped["near_expiry_qty"] / grouped["total_stock"].replace({0: np.nan})
        grouped["near_expiry_ratio"] = grouped["near_expiry_ratio"].fillna(0)

        # Risk score (0-1)
        ratio_norm = grouped["near_expiry_ratio"]
        qty_norm = grouped["near_expiry_qty"] - grouped["near_expiry_qty"].min()
        max_qty = qty_norm.max()
        if max_qty > 0:
            qty_norm = qty_norm / max_qty
        grouped["risk_score"] = (0.7 * ratio_norm + 0.3 * qty_norm).clip(0, 1)

        # Discount recommendation
        def discount(row):
            r = float(row.get("near_expiry_ratio", 0))
            q = float(row.get("near_expiry_qty", 0))
            if r >= 0.7:
                base = 60
            elif r >= 0.5:
                base = 40
            elif r >= 0.3:
                base = 25
            elif r >= 0.2:
                base = 15
            else:
                base = 10
            if q >= 100:
                base += 15
            elif q >= 50:
                base += 7
            return min(80, int(5 * round(base / 5)))

        grouped["recommended_discount"] = grouped.apply(discount, axis=1)

        results = []
        for _, row in grouped.iterrows():
            results.append({
                "product": row["product_name"],
                "total_stock": int(row["total_stock"]),
                "min_expiry_days": int(row["min_expiry_days"]),
                "avg_expiry_days": round(float(row["avg_expiry_days"]), 1),
                "batches": int(row["batches"]),
                "near_expiry_qty": int(row["near_expiry_qty"]),
                "near_expiry_ratio": round(float(row["near_expiry_ratio"]), 3),
                "risk_score": round(float(row["risk_score"]), 3),
                "recommended_discount": int(row["recommended_discount"]),
                "urgency": (
                    "critical" if row["min_expiry_days"] <= 1
                    else "high" if row["min_expiry_days"] <= 3
                    else "medium" if row["min_expiry_days"] <= 7
                    else "low"
                ),
            })

        return sorted(results, key=lambda x: x["risk_score"], reverse=True)

    # ==================================================================
    # MODEL 5: Anomaly Detection
    # ==================================================================

    def detect_anomalies(self) -> list:
        """Detect stock anomalies using statistical methods."""
        if not self._loaded:
            self.load_data()

        anomalies = []

        # 1. Unusual demand spikes (z-score > 2)
        sales = self.data["sales"]
        daily_by_product = sales.groupby(["date", "product_name"])["quantity"].sum().reset_index()
        for pname in daily_by_product["product_name"].unique():
            pdata = daily_by_product[daily_by_product["product_name"] == pname]["quantity"]
            mean, std = pdata.mean(), pdata.std()
            if std > 0:
                latest = pdata.iloc[-1] if len(pdata) > 0 else 0
                z = (latest - mean) / std
                if abs(z) > 2:
                    anomalies.append({
                        "type": "unusual_demand",
                        "severity": "critical" if abs(z) > 3 else "warning",
                        "product": pname,
                        "description": f"{'Spike' if z > 0 else 'Drop'} de demande ({z:+.1f}σ) - dernière valeur: {latest:.0f} vs moyenne: {mean:.1f}",
                        "expected": round(float(mean), 1),
                        "actual": round(float(latest), 1),
                        "z_score": round(float(z), 2),
                    })

        # 2. Expiry alerts
        stock = self.data["stock"].copy()
        today = pd.Timestamp.now().normalize()
        if "expiration_date" in stock.columns:
            stock["days_left"] = (stock["expiration_date"] - today).dt.days
            expired = stock[stock["days_left"] <= 0]
            near_exp = stock[(stock["days_left"] > 0) & (stock["days_left"] <= 3)]

            for _, row in expired.iterrows():
                anomalies.append({
                    "type": "expired_product",
                    "severity": "critical",
                    "product": row.get("product_name", "Unknown"),
                    "description": f"Produit expiré il y a {abs(int(row['days_left']))} jour(s)",
                    "expected": 0,
                    "actual": int(row.get("quantity_available", row.get("quantity_received", 0))),
                })

            for _, row in near_exp.iterrows():
                anomalies.append({
                    "type": "near_expiry",
                    "severity": "warning",
                    "product": row.get("product_name", "Unknown"),
                    "description": f"Expire dans {int(row['days_left'])} jour(s) - {int(row.get('quantity_available', row.get('quantity_received', 0)))} unités",
                    "expected": 7,
                    "actual": int(row["days_left"]),
                })

        return anomalies[:50]  # Limit output

    # ==================================================================
    # HELPERS
    # ==================================================================

    def _recommendation(self, forecast_result: dict) -> str:
        """Determine restock/reduce/maintain from forecast."""
        if "stats" not in forecast_result:
            return "maintain"
        mean_demand = forecast_result["stats"]["mean_daily_30d"]
        fcast_avg = np.mean([f["predicted"] for f in forecast_result["forecast"]])
        if fcast_avg > mean_demand * 1.3:
            return "restock"
        elif fcast_avg < mean_demand * 0.5:
            return "reduce"
        return "maintain"

    def _risk_level(self, forecast_result: dict) -> str:
        """Determine risk level from forecast."""
        if "stats" not in forecast_result:
            return "low"
        mean_demand = forecast_result["stats"]["mean_daily_30d"]
        fcast_avg = np.mean([f["predicted"] for f in forecast_result["forecast"]])
        upper = np.mean([f["upper"] for f in forecast_result["forecast"]])
        if upper > mean_demand * 2:
            return "high"
        elif fcast_avg > mean_demand * 1.3:
            return "medium"
        return "low"

    def get_product_list(self) -> list:
        """Get list of all available products."""
        if not self._loaded:
            self.load_data()
        products = self.data["products"]
        return products.to_dict(orient="records")

    def get_summary(self) -> dict:
        """Get overall analytics summary."""
        if not self._loaded:
            self.load_data()

        sales = self.data["sales"]
        stock = self.data["stock"]
        products = self.data["products"]

        total_revenue = float(sales["total_amount"].sum())
        total_units = int(sales["quantity"].sum())
        unique_products = int(sales["product_name"].nunique())
        total_transactions = int(sales["transaction_id"].nunique())
        avg_basket = round(total_revenue / total_transactions, 2) if total_transactions > 0 else 0

        # Stock health
        qty_col = "quantity_available" if "quantity_available" in stock.columns else "quantity_received"
        total_stock = int(stock[qty_col].sum())

        today = pd.Timestamp.now().normalize()
        if "expiration_date" in stock.columns:
            stock["days_left"] = (stock["expiration_date"] - today).dt.days
            at_risk = int(len(stock[stock["days_left"] <= 7]))
            expired = int(len(stock[stock["days_left"] <= 0]))
        else:
            at_risk = 0
            expired = 0

        return {
            "total_revenue": round(total_revenue, 2),
            "total_units_sold": total_units,
            "unique_products": unique_products,
            "total_transactions": total_transactions,
            "avg_basket_value": avg_basket,
            "total_stock_units": total_stock,
            "stock_at_risk_count": at_risk,
            "expired_count": expired,
            "num_products_catalog": len(products),
            "data_date_range": {
                "start": sales["date"].min().isoformat(),
                "end": sales["date"].max().isoformat(),
            },
        }


# Quick test
if __name__ == "__main__":
    engine = PredictionEngine(".")
    info = engine.load_data()
    print(f"Loaded: {info}")

    print("\n--- Global Forecast ---")
    gf = engine.train_global_forecast(30)
    print(f"Model: {gf['model']} | R²: {gf['metrics']['r2']} | MAPE: {gf['metrics']['mape']}%")

    print("\n--- RandomForest ---")
    rf = engine.train_random_forest(30)
    print(f"Model: {rf['model']} | R²: {rf['metrics']['r2']} | Features: {rf['feature_importance']}")

    print("\n--- All Products Forecast ---")
    pf = engine.forecast_all_products(14)
    for p in pf[:5]:
        print(f"  {p.get('product', '?')}: demand={p.get('predicted_demand_daily_avg', '?')} | risk={p.get('risk_level', '?')}")

    print("\n--- Expiry Risk ---")
    er = engine.analyze_expiry_risk()
    for r in er[:5]:
        print(f"  {r['product']}: risk={r['risk_score']} | urgency={r['urgency']}")

    print("\n--- Anomalies ---")
    anom = engine.detect_anomalies()
    for a in anom[:5]:
        print(f"  [{a['severity']}] {a['type']}: {a['description'][:60]}")

    print("\n--- Summary ---")
    summary = engine.get_summary()
    for k, v in summary.items():
        print(f"  {k}: {v}")
