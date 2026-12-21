import { historicalDemand, holtWintersForecast } from './forecasting';

test('one year of history does not start the forecast with a steep fall', () => {
  // Same numbers as holt_winters_forecast in backend/models.py
  expect(holtWintersForecast(historicalDemand).R01).toEqual([95201, 90215, 85235, 105338, 110409, 120510]);
});

test('two years of history use the real change between the years', () => {
  const grown = historicalDemand.map(m => ({ ...m, R01: m.R01 * 1.2 }));
  const [jan] = holtWintersForecast([...historicalDemand, ...grown], 1).R01;
  expect(jan).toBeGreaterThan(historicalDemand[0].R01);
});
