FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY server.py engine.py extract.py research.py ./
COPY public ./public
ENV PYTHONUNBUFFERED=1 PYTHONUTF8=1 HY_BIND=0.0.0.0 PORT=8765
EXPOSE 8765
RUN useradd --create-home appuser
USER appuser
CMD ["python", "server.py"]
