# Guía de Despliegue — Enzonic PostgreSQL + Render + Cloudflare Pages

Guía paso a paso para publicar **RESEP SmartPrint Predict** usando PostgreSQL en **Enzonic**, el backend en **Render** y el frontend en **Cloudflare Pages**.

---

## Paso 1: Poblar tu Base de Datos en Enzonic (desde tu PC)

1. Completa tu contraseña en `backend/.env` (archivo local ignorado por Git).
2. Ejecuta desde la raíz del proyecto:

```powershell
backend\.venv\Scripts\python.exe backend\seed.py
```

Cuando veas `✅ Base de datos poblada exitosamente`, ya tendrás las tablas, usuarios, insumos y 60 días de historial listos.

---

## Paso 2: Desplegar Backend (FastAPI) en Render

1. Sube tus cambios a **GitHub**.
2. Entra a [dashboard.render.com](https://dashboard.render.com) → **New +** → **Web Service**.
3. Conecta tu repositorio y configura:
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3` *(usa `3.12.8` vía `backend/.python-version`)*
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT --workers 1`
   - **Instance Type:** `Free`
   - **Health Check Path:** `/health`
4. En **Environment Variables**, configura **una de estas dos formas** para la BD:
   - **Forma A (1 variable):** `DATABASE_URL` = *(copiada de tu panel PostgreSQL)*
   - **Forma B (variables separadas):** `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSLMODE=require`
5. Añade el resto de variables:
   - `PYTHON_VERSION` = `3.12.8`
   - `ENVIRONMENT` = `production`
   - `SECRET_KEY` = *(clave secreta larga aleatoria)*
   - `CORS_ORIGINS` = `http://localhost:5173` *(luego agregarás la URL de Cloudflare Pages)*
   - `CORS_ORIGIN_REGEX` = `https://.*\.pages\.dev`
6. Haz clic en **Deploy Web Service** y verifica `https://<tu-servicio>.onrender.com/health` → `{"status":"ok"}`.

---

## Paso 3: Desplegar Frontend (React + Vite) en Cloudflare Pages

1. Entra a [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → pestaña **Pages** → **Connect to Git**.
2. Selecciona tu repositorio y configura:
   - **Root directory (path):** `frontend`
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. En **Environment variables (Production y Preview)**, agrega:
   - `VITE_API_URL` = `https://<tu-servicio>.onrender.com` *(sin barra `/` final)*
4. Haz clic en **Save and Deploy**.
5. Vuelve a Render → **Environment** y actualiza `CORS_ORIGINS`:
   ```text
   https://<tu-app>.pages.dev,http://localhost:5173
   ```

---

## Checklist 5 Minutos Antes de la Exposición

- [ ] **Despertar Render:** Abre `https://<tu-servicio>.onrender.com/health` 3 minutos antes de exponer para que el contenedor salga de reposo (~40s).
- [ ] **Plantillas Excel listas:** `backend/inventario_semilla_resep.xlsx` y `backend/movimientos_semilla_resep.xlsx`.
