# Despliegue en VPS con dominio

## Requisitos
- VPS con Ubuntu/Debian
- Node.js 18+ instalado
- Nginx instalado
- Dominio apuntando al VPS (registros A)

## Paso 1: Subir el código al VPS

```bash
# En tu PC
scp -r dieta/ usuario@tu-vps:/home/usuario/nutriia

# O con git
git init && git add . && git commit -m "NutriIA v5"
git remote add origin usuario@tu-vps:/home/usuario/nutriia.git
git push origin main
```

## Paso 2: Instalar dependencias y arrancar

```bash
# En el VPS
cd /home/usuario/nutriia
npm install   # (no hay dependencias, pero por consistencia)
node server.js  # prueba en puerto 8000
```

## Paso 3: PM2 para mantenerlo corriendo

```bash
sudo npm install -g pm2
pm2 start server.js --name nutriia
pm2 save
pm2 startup  # arranca al reiniciar el VPS
```

## Paso 4: Nginx como proxy

```bash
sudo nano /etc/nginx/sites-available/nutriia
```

Contenido:
```nginx
server {
    listen 80;
    server_name nutriia.tudominio.com;

    location / {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/nutriia /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## Paso 5: SSL con Certbot

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d nutriia.tudominio.com
```

## Estructura final en el VPS

```
/home/usuario/nutriia/
├── server.js          # Servidor Node.js (puerto 8000)
├── package.json
├── index.html         # Entry point
├── src/               # Módulos JS
├── assets/            # schema.sql
└── nutriia_prototipo_v5.html  # Versión monolítica (backup)
```

## Comandos útiles

```bash
pm2 status              # ver estado
pm2 logs nutriia        # ver logs
pm2 restart nutriia     # reiniciar
pm2 stop nutriia        # detener
sudo systemctl reload nginx  # recargar nginx
```