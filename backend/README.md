# Backend (Spring Boot)

Run:

1. Create MySQL database:

```sql
CREATE DATABASE aisales;
```

2. Update `src/main/resources/application.properties` with DB credentials.
3. Build & run:

```bash
cd backend
mvn spring-boot:run
```

Endpoints:
- POST /api/upload (multipart file) - CSV format: date,store,product,sales
- GET /api/train - (no-op in demo)
- GET /api/predict - returns predictions for next 6 months

Note: This is a demo scaffold using Weka LinearRegression. In production, add validation, authentication, model persistence, and improved features.
