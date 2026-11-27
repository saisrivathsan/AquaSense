FROM python:3.11-slim

# System dependencies for Pillow, psycopg2, PostGIS client
RUN apt-get update && apt-get install -y \
    libpq-dev gcc g++ libgeos-dev libproj-dev gdal-bin \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Create weights directory (model file must be volume-mounted or downloaded)
RUN mkdir -p app/ml/weights

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
