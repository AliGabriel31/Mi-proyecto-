# Marketplace Intermediario

Proyecto de marketplace intermediario con frontend React + Vite y backend Express.

## Despliegue

### Estructura
- `src/` → frontend
- `server/` → backend

### Comandos útiles

Frontend:
```bash
cd src
npm install
npm run dev
```

Backend:
```bash
cd server
npm install
npm start
```

## GitHub

1. Inicializa el repo:
```bash
git init
git add .
git commit -m "Initial commit"
```

2. Crea el repo en GitHub con la CLI `gh`:
```bash
gh repo create <usuario>/<repo> --public --source=. --remote=origin
```

3. Envía los cambios:
```bash
git push -u origin main
```

## Despliegue frontend

- Configura `VITE_API_URL` con la URL de tu backend.
- Usa Vercel o Netlify apuntando al directorio `src`.
