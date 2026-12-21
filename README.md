# Demand Analysis & Production Planning

Forecasts medicine demand for five regions of India over the next six months, then splits the production between four plants. The example product is Paracetamol 500mg. All the data in the app is made up.

Built by Team Vengeance as a Semester 5 project: Rudra Vable, Rishabh Brahmane and Dhairya Patel.

## What you can do

| Page | What it is for |
|---|---|
| Dashboard | Demand, capacity and a region map for the chosen month |
| Forecasting Models | Compare Holt-Winters (seasonal) with linear regression (trend) |
| Production Planning | See which plant supplies which region, and where demand overflows |
| Scenario Simulator | Try a disease outbreak, festival surge, climate change or general growth |
| Data Intake | Edit plants and regions, and download CSV templates |

## Run the app

Needs [Node.js](https://nodejs.org).

```bash
npm install
npm start          # http://localhost:3000
```

The app does its forecasting in the browser, so it works without the backend. The status label at the top shows whether the backend is running.

## Run the backend (optional)

A FastAPI service with the same forecasting and planning rules, plus model training from your own CSV.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Interactive API docs: http://localhost:8000/docs

| Endpoint | What it does |
|---|---|
| `GET /api/health` | Checks that the service is running |
| `POST /api/forecast` | Six-month forecast for each region |
| `POST /api/allocate` | Splits one month's demand between plants |
| `POST /api/train` | Trains a model on an uploaded CSV |
| `GET /api/model-info` | Details of the trained model |
| `POST /api/predict-csv` | Predicts demand with the trained model |

A training CSV needs at least `month` and `demand` columns and six rows. See [sample_training_data.csv](backend/sample_training_data.csv).

## Tests

```bash
npm test
```

## Where things are

```
src/utils/forecasting.js   forecasting and plant allocation used by the app
src/components/            one file per page, plus the region map
backend/models.py          the same rules in Python
backend/ml_trainer.py      training and prediction from a CSV
```
