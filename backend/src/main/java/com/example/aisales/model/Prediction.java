package com.example.aisales.model;

import javax.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "prediction")
public class Prediction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String product;
    private String store;
    private LocalDate date;
    private Double predicted;

    // getters & setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getProduct() { return product; }
    public void setProduct(String product) { this.product = product; }
    public String getStore() { return store; }
    public void setStore(String store) { this.store = store; }
    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }
    public Double getPredicted() { return predicted; }
    public void setPredicted(Double predicted) { this.predicted = predicted; }
}
