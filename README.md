# Background Remover - Image Processing UI

A modern, innovative React-based frontend for image background removal and processing. This application provides a clean and intuitive interface for uploading images and processing them through a backend service.

## Features

- **Drag & Drop Interface**: Intuitive file upload with drag-and-drop support
- **Real-time Processing**: Live status updates during image processing
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Modern UI**: Built with Tailwind CSS for a polished, professional look
- **Error Handling**: Comprehensive error handling with user-friendly messages
- **Image Preview**: Instant preview of selected images before processing
- **Download & Delete**: Easy download of processed images and deletion options

## Tech Stack

- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **Axios** for HTTP requests
- **Lucide React** for icons

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone or navigate to the project directory:
   ```bash
   cd /Users/Desktop/srikant/imageProcessing_ui
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:5173`

### Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Backend Integration

This frontend expects a backend API running on `http://localhost:3000/api/images` with the following endpoints:

- `POST /upload` - Upload and start processing an image
- `GET /:id/status` - Check processing status
- `GET /:id` - Download processed image
- `DELETE /:id` - Delete an image

Make sure your backend is running and accessible before using this frontend.

## Usage

1. **Upload Image**: Drag and drop an image file or click the upload area to select a file
2. **Preview**: View the selected image before processing
3. **Process**: Click "Remove Background" to start processing
4. **Monitor**: Watch the real-time status updates as your image is processed
5. **Download**: Once complete, download the processed image or delete it if needed

## Supported Formats

- JPG
- PNG
- WebP
- Maximum file size: 10MB

## Project Structure

```
src/
├── App.tsx          # Main application component
├── index.css        # Global styles with Tailwind
├── main.tsx         # Application entry point
└── assets/          # Static assets
```

## Development

The project uses:
- **ESLint** for code linting
- **TypeScript** for type safety
- **Vite** for fast development builds
- **Tailwind CSS** for utility-first styling

## 🚀 Deployment

### Production Build
```bash
npm run build
```

### Deploy to Vercel
```bash
npm install -g vercel
vercel --prod
```

### Deploy to Netlify
```bash
npm install -g netlify-cli
npm run build
netlify deploy --prod --dir=dist
```

### Troubleshooting Production Issues

If you encounter "Failed to load module script" errors in production:

1. **Check `PRODUCTION_DEPLOYMENT.md`** for platform-specific solutions
2. **SPA Routing**: Ensure your server serves `index.html` for all routes
3. **MIME Types**: Server must serve `.js` files with `application/javascript`
4. **Base Path**: Update `vite.config.ts` base path for subdirectory deployments

## Contributing

1. Ensure your backend is running and accessible
2. Make changes to the frontend code
3. Test with the backend API
4. Build and verify the production build works

## License

This project is part of an image processing application- by Srikant lakshminarayan.