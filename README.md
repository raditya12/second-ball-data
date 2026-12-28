# Second Ball Data

Football statistics, match chances and simulations for 12 European leagues, in English and Indonesian.

**Live site:** https://secondballdata.vercel.app

![Landing page](docs/landing.png)

## What it does

| Page | What you get |
|---|---|
| Matches | Win, draw and loss chances for every match of the week, by league, day or favourite team, with live scores |
| Match analysis | The chances drawn as a split pitch, total goals and likely scores, how the chances moved, and a side-by-side of both teams. Each match can be saved as an image card |
| Live | Matches being played now: score, minute, possession, shots, corners and cards, and how the forecast is doing so far |
| Finder | One card per match, filtered by day, kick-off time and minimum chance. See how often it happened over the last 10 matches, this season and past meetings |
| Simulator | Draw scores from the model's own chances, per league or for a single match in 3D |
| Teams | Goals, xG, shots, corners and cards for the season, last 10, home or away. The table moves with live scores while matches are played. Hover a recent result for the score, click it for the full match |
| History | Forecasts locked before kick-off and compared with the final score, misses included |

![Match analysis](docs/match.png)

<img src="docs/card.png" alt="Match card" width="380">

| Matches | Teams |
|---|---|
| ![Matches](docs/matches.png) | ![Teams](docs/teams.png) |

| Match explorer | Simulator |
|---|---|
| ![Match explorer](docs/explorer.png) | ![Simulator](docs/simulator.png) |

| Live stats | Finder |
|---|---|
| ![Live stats](docs/live.png) | ![Finder](docs/finder.png) |

## Data assistant

The live site also has a private area, opened with an access code, where you can ask about the data in plain language: "Which matches this week are most likely to have lots of goals?" or "Compare these two teams' form".

- **Numbers come from the site.** The language model picks a lookup, the server runs it on the site's own data, and the model words the answer. It does not make or change any forecast.
- **It says when data is missing**, such as injuries, line-ups or leagues the site does not cover.
- **Match cards under each answer** show the chances straight from the data, because a language model can still misread a number.

The code for the private area is not part of this repository.

## How the model works

1. **Collect market prices** (odds) from many sources and remove their built-in margin.
2. **Fit expected goals** for both teams so that the result and goal markets agree with each other.
3. **Build a score table** with a Poisson model and the Dixon-Coles correction for low scores.
4. **Read every chance from that one table**, so results, goal totals and exact scores never contradict each other.
5. **Lock the forecast** before kick-off, then grade it afterwards.

The forecasts come from a statistical model, not machine learning. A machine learning version was tested on the same matches and did not do better.

### Results on past matches

Tested on about 13,890 matches, always on seasons the model had not seen.

| Model | Most likely result was correct |
|---|---|
| Market consensus (used on the site) | **53.4%** |
| Machine learning on statistics and market prices | 53.2% |
| Team statistics only | 52.2% |

The chances are well calibrated: outcomes given about 60% happen about 60% of the time. The model has **not** been shown to beat the market it learns from.

## Problems worth reading about

- **Quarter lines** (such as 2.25 goals) were once settled as a refund instead of a half result, which made the model look better than it was. Settlement is now covered by tests.
- **Bad source prices**, such as odds of 199.00, distorted the evaluation. They are filtered when the data is loaded.
- **Limited API quota.** Odds are fetched once for the whole match week, with a reserve that is never spent.
- **No build step.** The 3D stadium is raw WebGL2, and the page still works when 3D is unavailable or reduced motion is on.

## Stack

- **Model:** Python, NumPy, SciPy, pandas
- **Server:** FastAPI on Vercel, with Vercel Blob for storage
- **Interface:** plain HTML, CSS and JavaScript, WebGL2
- **Tests:** settlement and fair price checks for the Python engine

## Project layout

```
engine.py            score table, settlement and evaluation helpers
predict_v5.py        the forecasting model
train_v5.py          training and testing on past seasons
kalibrasi_v5.py      calibration checks
model_statistik.py   the statistics-only model used for comparison
update_data.py       downloads new results
bahasa.py            generates the English files from the Indonesian source
test_engine.py       tests
web/                 the website: FastAPI app and static files
```

Code comments are in Indonesian.

## Running it

```
pip install -r web/requirements.txt uvicorn requests
py -3 test_engine.py
py -3 ui_lokal.py          # http://localhost:8765
```

This repository is documentation for the live site. Raw match data, market prices, API keys and the scripts that build the site's data files are not included, so a local copy starts without matches.

## Notes

Club and league logos belong to their owners. The content is for information only and is not betting advice.
