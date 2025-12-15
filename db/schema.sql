CREATE DATABASE IF NOT EXISTS aisales;
USE aisales;
-- tables will be auto-created by JPA, but here's a sample table for manual inspection
CREATE TABLE IF NOT EXISTS sales_record (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  product VARCHAR(255),
  store VARCHAR(255),
  date DATE,
  sales DOUBLE
);
