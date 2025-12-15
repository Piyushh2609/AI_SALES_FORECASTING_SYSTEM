package com.example.aisales.controller;

import com.example.aisales.model.SalesRecord;
import com.example.aisales.model.Prediction;
import com.example.aisales.repository.SalesRecordRepository;
import com.example.aisales.repository.PredictionRepository;
import com.example.aisales.service.ModelService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.time.format.DateTimeFormatter;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@CrossOrigin(origins = "http://localhost:3000")
@RestController
@RequestMapping("/api")
public class ApiController {

    @Autowired
    SalesRecordRepository salesRecordRepository;

    @Autowired
    PredictionRepository predictionRepository;

    @Autowired
    ModelService modelService;

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public String uploadCsv(@RequestParam("file") MultipartFile file) throws Exception {
        // use try-with-resources so InputStream and BufferedReader are closed promptly
        try (BufferedReader br = new BufferedReader(new InputStreamReader(file.getInputStream()))) {
            String line;
            List<SalesRecord> rows = new ArrayList<>();
            // expected header: date,store,product,sales
            br.readLine();
            DateTimeFormatter iso = DateTimeFormatter.ISO_LOCAL_DATE;
            DateTimeFormatter alt = DateTimeFormatter.ofPattern("MM/dd/yyyy");

            while ((line = br.readLine()) != null) {
                if (line.trim().isEmpty()) continue; // skip blank lines

                String[] parts = line.split(",");
                if (parts.length < 4) continue; // skip malformed

                String dateRaw = parts[0].trim();
                LocalDate dt;
                try {
                    dt = LocalDate.parse(dateRaw, iso);
                } catch (Exception ex) {
                    // try alternative format
                    dt = LocalDate.parse(dateRaw, alt);
                }

                SalesRecord r = new SalesRecord();
                r.setDate(dt);
                r.setStore(parts[1].trim());
                r.setProduct(parts[2].trim());
                r.setSales(Double.parseDouble(parts[3].trim()));
                rows.add(r);
            }

            // === NEW: clear previous sales records and previous predictions ===
            // This ensures the DB holds only the latest uploaded CSV data and old predictions are removed.
            salesRecordRepository.deleteAll();
            predictionRepository.deleteAll();

            salesRecordRepository.saveAll(rows);
            return "uploaded:" + rows.size();
        } // resources closed here automatically
    }

    @GetMapping("/train")
    public String trainModel() throws Exception {
        modelService.trainModel();
        return "model-trained";
    }

    @GetMapping("/predict")
    public List<Prediction> predictNext6() throws Exception {
        List<Prediction> preds = modelService.predictNextMonths(6);

        // === NEW: remove existing predictions before saving the new ones ===
        // (extra safety in case upload/training order missed clearing earlier)
        predictionRepository.deleteAll();
        predictionRepository.saveAll(preds);

        return preds;
    }
}
