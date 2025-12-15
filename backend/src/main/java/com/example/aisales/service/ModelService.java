package com.example.aisales.service;

import com.example.aisales.model.Prediction;
import com.example.aisales.model.SalesRecord;
import com.example.aisales.repository.PredictionRepository;
import com.example.aisales.repository.SalesRecordRepository;
import ml.dmlc.xgboost4j.java.Booster;
import ml.dmlc.xgboost4j.java.DMatrix;
import ml.dmlc.xgboost4j.java.XGBoost;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.io.FileOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;

import java.time.LocalDate;
import java.time.YearMonth;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class ModelService {

    private static final String MODEL_DIR = "models";

    @Autowired
    private SalesRecordRepository salesRecordRepository;

    @Autowired
    private PredictionRepository predictionRepository;

    // Memory cache of boosters
    private final Map<String, Booster> boosters = new HashMap<>();

    public ModelService() {
        try {
            Files.createDirectories(Path.of(MODEL_DIR));
        } catch (Exception ignored) {}
    }

    // -----------------------------------------
    // TRAINING
    // -----------------------------------------
    public void trainModel() throws Exception {

        List<SalesRecord> all = salesRecordRepository.findAll();
        if (all.isEmpty())
            throw new IllegalStateException("No sales records to train on.");

        Map<String, List<SalesRecord>> groups =
                all.stream().collect(Collectors.groupingBy(r -> r.getStore() + "|" + r.getProduct()));

        for (String key : groups.keySet()) {

            List<SalesRecord> records = groups.get(key);

            // Aggregate into monthly totals
            TreeMap<YearMonth, Double> totals = new TreeMap<>();
            for (SalesRecord r : records) {
                YearMonth ym = YearMonth.from(r.getDate());
                totals.put(ym, totals.getOrDefault(ym, 0.0) + r.getSales());
            }

            List<YearMonth> months = new ArrayList<>(totals.keySet());
            int n = months.size();
            if (n < 6) continue; // not enough history

            double[] vals = totals.values().stream().mapToDouble(d -> d).toArray();

            int featCols = 5;
            float[][] X = new float[n][featCols];
            float[] y = new float[n];

            for (int i = 0; i < n; i++) {
                YearMonth ym = months.get(i);

                X[i][0] = i;                        // month index
                X[i][1] = ym.getMonthValue();       // seasonality feature
                X[i][2] = (i > 0) ? (float) vals[i - 1] : 0f;                // lag1
                X[i][3] = (i > 2) ? (float) vals[i - 3] : 0f;                // lag3

                if (i >= 1) {
                    int start = Math.max(0, i - 3);
                    double sum = 0;
                    for (int j = start; j < i; j++) sum += vals[j];
                    int denom = i - start;
                    X[i][4] = (float) (sum / denom);  // ma3
                } else X[i][4] = 0f;

                y[i] = (float) vals[i];
            }

            Booster booster = trainXGB(X, y);

            boosters.put(key, booster);

            saveModel(key, booster);
        }

        if (boosters.isEmpty())
            throw new IllegalStateException("No models trained (insufficient data).");
    }

    private Booster trainXGB(float[][] features, float[] labels) throws Exception {
        int n = labels.length;
        int cols = features[0].length;

        float[] flat = flatten(features);
        DMatrix dmat = new DMatrix(flat, n, cols, Float.NaN);
        dmat.setLabel(labels);

        Map<String,Object> params = new HashMap<>();
        params.put("eta", 0.1);
        params.put("max_depth", 4);
        params.put("objective", "reg:squarederror");
        params.put("verbosity", 0);

        Map<String, DMatrix> watches = new HashMap<>();

        return XGBoost.train(dmat, params, Math.max(20, n * 10), watches, null, null);
    }

    private void saveModel(String key, Booster booster) {
        try {
            String filename = key.replaceAll("[^a-zA-Z0-9-_]", "_") + ".bin";
            Path p = Path.of(MODEL_DIR, filename);
            try (FileOutputStream fos = new FileOutputStream(p.toFile())) {
                fos.write(booster.toByteArray());
            }
        } catch (Exception ignored) {}
    }

    // -----------------------------------------
    // PREDICTION
    // -----------------------------------------
    public List<Prediction> predictNextMonths(int monthsAhead) throws Exception {

        List<SalesRecord> all = salesRecordRepository.findAll();
        if (all.isEmpty()) return Collections.emptyList();

        Map<String, List<SalesRecord>> groups =
                all.stream().collect(Collectors.groupingBy(r -> r.getStore() + "|" + r.getProduct()));

        List<Prediction> results = new ArrayList<>();

        for (String key : groups.keySet()) {

            Booster booster = boosters.get(key);
            if (booster == null) continue;

            List<SalesRecord> recs = groups.get(key);

            String[] sp = key.split("\\|");
            String store = sp[0];
            String product = sp[1];

            TreeMap<YearMonth, Double> totals = new TreeMap<>();
            for (SalesRecord r : recs) {
                YearMonth ym = YearMonth.from(r.getDate());
                totals.put(ym, totals.getOrDefault(ym, 0.0) + r.getSales());
            }

            List<YearMonth> months = new ArrayList<>(totals.keySet());
            List<Double> vals = new ArrayList<>(totals.values());

            YearMonth lastMonth = months.get(months.size() - 1);

            for (int m = 0; m < monthsAhead; m++) {

                YearMonth next = lastMonth.plusMonths(m + 1);

                float[] feat = buildFeatureRow(vals, months.size() + m, next);
                // flatten single row (feat is already float[] so just reuse)
                float[] flatRow = feat;
                DMatrix dmat = new DMatrix(flatRow, 1, feat.length, Float.NaN);


                float predVal = booster.predict(dmat)[0][0];

                // round prediction to nearest integer and store that integer in history for subsequent steps
                long rounded = Math.round(predVal);
                vals.add((double) rounded);

                Prediction p = new Prediction();
                p.setDate(next.atDay(1));
                p.setStore(store);
                p.setProduct(product);
                p.setPredicted((double) rounded);

                results.add(p);
            }
        }

        predictionRepository.saveAll(results);
        return results;
    }

    private float[] buildFeatureRow(List<Double> vals, int idx, YearMonth targetMonth) {
        float[] f = new float[5];
        f[0] = idx;
        f[1] = targetMonth.getMonthValue();
        f[2] = vals.size() >= 1 ? vals.get(vals.size() - 1).floatValue() : 0f;
        f[3] = vals.size() >= 3 ? vals.get(vals.size() - 3).floatValue() : 0f;

        if (vals.size() >= 1) {
            int start = Math.max(0, vals.size() - 3);
            double sum = 0;
            for (int j = start; j < vals.size(); j++) sum += vals.get(j);
            f[4] = (float) (sum / (vals.size() - start));
        } else f[4] = 0f;

        return f;
    }

    private float[] flatten(float[][] arr) {
        int rows = arr.length;
        int cols = arr[0].length;
        float[] out = new float[rows * cols];
        int k = 0;
        for (float[] row : arr)
            for (float v : row)
                out[k++] = v;
        return out;
    }
}
