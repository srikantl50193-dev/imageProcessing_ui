# 🚀 Production Deployment Guide

## Problem: "Failed to load module script" Error

This error occurs when deploying your React SPA to production because servers aren't properly configured to serve JavaScript modules and handle SPA routing.

## ✅ Solutions for Different Platforms

### 1. **Vercel Deployment**

**vercel.json:**
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ],
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    }
  ]
}
```

**Deploy Command:**
```bash
npm install -g vercel
vercel --prod
```

### 2. **Netlify Deployment**

**_redirects file** (in `public/` folder):
```
/*    /index.html   200
```

**OR netlify.toml:**
```toml
[build]
  publish = "dist"
  command = "npm run build"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

**Deploy:**
```bash
npm install -g netlify-cli
netlify deploy --prod --dir=dist
```

### 3. **Apache Server**

**`.htaccess` file:**
```apache
Options -MultiViews
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteRule ^ index.html [QSA,L]
```

### 4. **Nginx Configuration**

```nginx
server {
    listen 80;
    server_name yourdomain.com;
    root /var/www/html;
    index index.html;

    # Handle client-side routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # API proxy (if needed)
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### 5. **Express Server** (Full-Stack)

If you're serving both frontend and backend from Express:

```javascript
const express = require('express');
const path = require('path');

const app = express();

// Serve static files from React build
app.use(express.static(path.join(__dirname, 'dist')));

// Handle client-side routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// API routes
app.use('/api', apiRoutes);

app.listen(3000);
```

## 🛠️ Troubleshooting Steps

### 1. **Check Build Output**
```bash
npm run build
ls -la dist/
```
Ensure all files are generated correctly.

### 2. **Verify MIME Types**
Your server must serve `.js` files with `application/javascript` MIME type.

### 3. **Test Locally**
```bash
npm run preview  # Test production build locally
```

### 4. **Check Network Tab**
- Open browser DevTools → Network tab
- Look for failed module requests
- Check response headers and content-type

### 5. **Common Issues:**

**❌ Wrong Base Path:**
```typescript
// vite.config.ts
export default defineConfig({
  base: '/', // For root domain
  // OR
  base: '/my-app/', // For subdirectory
})
```

**❌ Missing SPA Routing:**
Server returns 404 for direct URL access instead of serving `index.html`.

**❌ CORS Issues:**
If API and frontend are on different domains, configure CORS properly.

## 🎯 Quick Fix Commands

### For Vercel:
```bash
# Create vercel.json
echo '{"rewrites": [{"source": "/(.*)", "destination": "/index.html"}]}' > vercel.json
vercel --prod
```

### For Netlify:
```bash
# Create _redirects in public folder
echo '/*    /index.html   200' > public/_redirects
npm run build
netlify deploy --prod --dir=dist
```

## 🚀 Deployment Checklist

- [ ] Build passes: `npm run build`
- [ ] Test locally: `npm run preview`
- [ ] SPA routing configured
- [ ] MIME types correct
- [ ] Assets loading properly
- [ ] API endpoints accessible
- [ ] HTTPS enabled (recommended)

## 📞 Need Help?

If you're still experiencing issues:

1. **Check browser console** for specific errors
2. **Verify server logs** for any errors
3. **Test with different browsers**
4. **Check network tab** for failed requests

The error is almost always a server configuration issue, not a code issue!