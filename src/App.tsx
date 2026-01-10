import { useState, useRef, useCallback, useEffect } from 'react';
import { Image as ImageIcon, Download, Trash2, Loader2, CheckCircle, XCircle, Sparkles, Zap, Wand2, Camera, FileImage, ArrowRight, RefreshCw, Copy, ExternalLink } from 'lucide-react';
import axios from 'axios';

interface ImageStatus {
  id: string;
  status: 'uploading' | 'processing' | 'completed' | 'failed';
  publicUrl?: string;
  error?: string;
  processedAt?: Date;
}

// Floating Particles Component
const FloatingParticles = () => {
  const particles = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    top: Math.random() * 100,
    size: Math.random() * 8 + 4,
    delay: Math.random() * 5,
  }));

  return (
    <div className="floating-particles">
      {particles.map((particle) => (
        <div
          key={particle.id}
          className="particle"
          style={{
            left: `${particle.left}%`,
            top: `${particle.top}%`,
            width: `${particle.size}px`,
            height: `${particle.size}px`,
            animationDelay: `${particle.delay}s`,
          }}
        />
      ))}
    </div>
  );
};

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'processing' | 'completed' | 'failed'>('idle');
  const [imageStatus, setImageStatus] = useState<ImageStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [deleteSuccess, setDeleteSuccess] = useState<{
    message: string;
    cloudDeleteSuccess: boolean;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pollingIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    setIsVisible(true);
  }, []);

  // API base URL - production backend (direct path to avoid rewrite caching)
  const API_BASE_URL = 'https://image-processing-backend-three.vercel.app/api'; // Updated

  const handleFileSelect = useCallback((file: File) => {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be less than 10MB');
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
    setUploadStatus('idle');
    setImageStatus(null);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  const uploadImage = async () => {
    if (!selectedFile) return;

    setUploadStatus('uploading');
    setUploadProgress(0);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);

      const response = await axios.post(`${API_BASE_URL}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const progress = progressEvent.total
            ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
            : 0;
          setUploadProgress(progress);
        },
      });

      console.log('Upload response:', response.data); // Debug log
      if (response.data.success) {
        const imageId = response.data.id;
        console.log('Using imageId:', imageId); // Debug log
        if (!imageId) {
          console.error('imageId is undefined!', response.data);
          setError('Upload failed: Invalid response from server');
          setUploadStatus('failed');
          return;
        }

        setUploadStatus('processing');
        setUploadProgress(100);
        setImageStatus({
          id: imageId,
          status: 'processing',
        });

        // Start polling for status
        pollImageStatus(imageId);
      }
    } catch (err: any) {
      setUploadStatus('failed');
      setError(err.response?.data?.error || 'Upload failed');
    }
  };

  const pollImageStatus = async (imageId: string) => {
    console.log('Starting status polling for imageId:', imageId);
    const poll = async () => {
      try {
        console.log('Polling status for imageId:', imageId);
        const response = await axios.get(`${API_BASE_URL}/status?id=${imageId}`);
        const status: ImageStatus = response.data;
        console.log('Status response:', status);

        setImageStatus(status);
        setUploadStatus(status.status);
        console.log('Updated UI state - uploadStatus:', status.status, 'imageStatus:', status);

        if (status.status === 'completed' || status.status === 'failed') {
          console.log('Stopping polling - status:', status.status);
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
        }
      } catch (err) {
        console.error('Status polling error:', err);
      }
    };

    // Poll immediately, then every 2 seconds
    poll();
    pollingIntervalRef.current = setInterval(poll, 2000);
  };

  const downloadImage = async () => {
    if (!imageStatus?.publicUrl) return;

    try {
      // Show loading state
      const downloadBtn = document.querySelector('[data-download-btn]') as HTMLButtonElement;
      if (downloadBtn) {
        downloadBtn.disabled = true;
        downloadBtn.textContent = 'Downloading...';
      }

      // Fetch the image as a blob
      const response = await fetch(imageStatus.publicUrl);
      const blob = await response.blob();

      // Create a blob URL
      const blobUrl = URL.createObjectURL(blob);

      // Create a temporary anchor element to trigger download
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `processed-image-${Date.now()}.png`;

      // Add to DOM, click, and remove
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up the blob URL
      URL.revokeObjectURL(blobUrl);

      // Reset button state
      if (downloadBtn) {
        downloadBtn.disabled = false;
        downloadBtn.innerHTML = '<svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>Download';
      }

    } catch (error) {
      console.error('Download failed:', error);

      // Fallback: open in new tab
      window.open(imageStatus.publicUrl, '_blank');

      // Reset button state
      const downloadBtn = document.querySelector('[data-download-btn]') as HTMLButtonElement;
      if (downloadBtn) {
        downloadBtn.disabled = false;
        downloadBtn.innerHTML = '<svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>Download';
      }
    }
  };

  const deleteImage = async () => {
    if (!imageStatus?.id) return;

    try {
      const response = await axios.delete(`${API_BASE_URL}/delete?id=${imageStatus.id}`);

      // Set success message with details
      setDeleteSuccess({
        message: response.data.message,
        cloudDeleteSuccess: response.data.cloudDeleteSuccess
      });

      // Reset image state
      setSelectedFile(null);
      setPreviewUrl(null);
      setUploadStatus('idle');
      setImageStatus(null);
      setError(null);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Delete failed');
    }
  };

  const resetUpload = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setUploadStatus('idle');
    setImageStatus(null);
    setError(null);
    setDeleteSuccess(null);
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  };

  const uploadNewImage = () => {
    setDeleteSuccess(null);
    // The UI will automatically show the upload zone
  };

  const copyToClipboard = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    } catch (err) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = url;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    }
  };

  const openInNewTab = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const renderUploadZone = () => (
    <div
      className={`upload-zone ${isDragging ? 'drag-over' : ''} cursor-pointer group ${isVisible ? 'bounce-in' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
    >
      <div className="relative z-10 flex flex-col items-center space-y-6">
        <div className="relative">
          <div className={`p-6 bg-gradient-to-br from-purple-100 to-blue-100 rounded-2xl transition-all duration-300 group-hover:scale-110 ${isDragging ? 'scale-110 pulse-glow' : ''}`}>
            <FileImage className={`w-16 h-16 text-purple-600 transition-colors duration-300 ${isDragging ? 'text-purple-700' : ''}`} />
          </div>
          <div className="absolute -inset-2 bg-gradient-to-r from-purple-400 to-blue-400 rounded-2xl opacity-0 group-hover:opacity-20 transition-opacity duration-300 -z-10 blur-sm"></div>
        </div>

        <div className="text-center space-y-3">
          <h2 className="text-2xl font-bold gradient-text">
            {isDragging ? '🎯 Drop your image here!' : 'Upload Your Image'}
          </h2>
          <p className="text-gray-600 text-lg max-w-md">
            Drag & drop your image or click to browse. We'll magically remove the background for you.
          </p>
          <div className="flex items-center justify-center space-x-4 text-sm text-gray-500">
            <div className="flex items-center space-x-1">
              <Camera className="w-4 h-4" />
              <span>JPG, PNG, WebP</span>
            </div>
            <div className="w-1 h-1 bg-gray-300 rounded-full"></div>
            <span>Max 10MB</span>
          </div>
        </div>

        <div className="flex items-center space-x-2 text-purple-600 font-medium">
          <Sparkles className="w-5 h-5" />
          <span>AI-Powered Background Removal</span>
          <Sparkles className="w-5 h-5" />
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
      />
    </div>
  );

  const renderPreview = () => (
    <div className={`glass-card p-8 max-w-lg mx-auto slide-up ${isVisible ? '' : 'opacity-0'}`}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-purple-100 rounded-lg">
            <ImageIcon className="w-5 h-5 text-purple-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-800">Image Preview</h3>
        </div>
        <button
          onClick={resetUpload}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors duration-200 group"
        >
          <XCircle className="w-5 h-5 text-gray-400 group-hover:text-gray-600" />
        </button>
      </div>

      <div className="relative mb-6">
        <div className="aspect-square rounded-2xl overflow-hidden shadow-xl">
          <img
            src={previewUrl!}
            alt="Preview"
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent rounded-2xl pointer-events-none"></div>
      </div>

      <div className="bg-gray-50 rounded-xl p-4 mb-6">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-500 font-medium">File Name</p>
            <p className="text-gray-800 truncate">{selectedFile?.name}</p>
          </div>
          <div>
            <p className="text-gray-500 font-medium">Size</p>
            <p className="text-gray-800">{(selectedFile!.size / 1024 / 1024).toFixed(2)} MB</p>
          </div>
        </div>
      </div>

      {uploadStatus === 'idle' && (
        <button onClick={uploadImage} className="btn-primary w-full group">
          <Wand2 className="w-5 h-5 mr-2 group-hover:animate-pulse" />
          Remove Background
          <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform duration-200" />
        </button>
      )}

      {uploadStatus === 'uploading' && (
        <div className="space-y-4">
          <div className="flex items-center justify-center space-x-3">
            <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
            <span className="text-gray-700 font-medium">Uploading...</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${uploadProgress}%` }}></div>
          </div>
          <p className="text-center text-sm text-gray-500">{uploadProgress}% complete</p>
        </div>
      )}

      {uploadStatus === 'processing' && (
        <div className="space-y-4">
          <div className="flex items-center justify-center space-x-3">
            <Zap className="w-6 h-6 text-purple-600 animate-pulse" />
            <span className="text-gray-700 font-medium">AI Processing...</span>
          </div>
          <div className="flex justify-center">
            <div className="shimmer bg-gradient-to-r from-purple-200 to-blue-200 rounded-full p-4">
              <Sparkles className="w-8 h-8 text-purple-600" />
            </div>
          </div>
          <p className="text-center text-sm text-gray-500">Our AI is working its magic ✨</p>
        </div>
      )}

      {uploadStatus === 'completed' && imageStatus?.publicUrl && (
        <div className="space-y-6">
          <div className="text-center">
            <div className="inline-flex items-center space-x-2 bg-green-100 text-green-700 px-4 py-2 rounded-full font-medium">
              <CheckCircle className="w-5 h-5" />
              <span>Background Removed!</span>
            </div>
          </div>

          <div className="relative">
            <div className="aspect-square rounded-2xl overflow-hidden shadow-xl">
              <img
                src={imageStatus.publicUrl}
                alt="Processed"
                className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
              />
            </div>
            <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-1 text-sm font-medium text-green-700">
              ✓ Processed
            </div>
          </div>

          {/* Public URL Section */}
          <div className="bg-gray-50/80 backdrop-blur-sm rounded-xl p-4 border border-gray-200/50">
            <div className="flex items-center space-x-2 mb-3">
              <div className="p-1 bg-purple-100 rounded-lg">
                <ExternalLink className="w-4 h-4 text-purple-600" />
              </div>
              <span className="text-sm font-medium text-gray-700">Public URL</span>
            </div>

            <div className="flex items-center space-x-2">
              <div className="flex-1 bg-white rounded-lg border border-gray-200 p-3 text-sm text-gray-600 font-mono break-all">
                {imageStatus.publicUrl}
              </div>
              <button
                onClick={() => copyToClipboard(imageStatus.publicUrl!)}
                className="p-3 bg-purple-100 hover:bg-purple-200 rounded-lg transition-colors duration-200 group relative"
                title="Copy URL"
              >
                <Copy className="w-4 h-4 text-purple-600 group-hover:text-purple-700" />
                {copyFeedback && (
                  <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                    Copied!
                  </div>
                )}
              </button>
              <button
                onClick={() => openInNewTab(imageStatus.publicUrl!)}
                className="p-3 bg-blue-100 hover:bg-blue-200 rounded-lg transition-colors duration-200 group"
                title="Open in new tab"
              >
                <ExternalLink className="w-4 h-4 text-blue-600 group-hover:text-blue-700" />
              </button>
            </div>

            <p className="text-xs text-gray-500 mt-2">
              Share this URL or open it directly in your browser to view/download the image
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button onClick={downloadImage} className="btn-primary group" data-download-btn>
              <Download className="w-4 h-4 mr-2" />
              Download
            </button>
            <button onClick={deleteImage} className="btn-secondary group">
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </button>
          </div>
        </div>
      )}

      {uploadStatus === 'failed' && (
        <div className="text-center space-y-4">
          <div className="relative">
            <XCircle className="w-16 h-16 text-red-500 mx-auto" />
            <div className="absolute inset-0 bg-red-500/20 rounded-full animate-ping"></div>
          </div>
          <div>
            <p className="text-red-600 font-bold text-lg">Processing Failed</p>
            <p className="text-gray-600 text-sm mt-1">{error}</p>
          </div>
          <button onClick={resetUpload} className="btn-secondary">
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-cyan-50 relative overflow-hidden">
      <FloatingParticles />

      {/* Background decorative elements */}
      <div className="absolute top-0 left-0 w-full h-full">
        <div className="absolute top-20 left-10 w-72 h-72 bg-purple-300/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-300/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-to-r from-purple-200/10 via-transparent to-blue-200/10 rounded-full"></div>
      </div>

      <div className="relative z-10 py-16 px-4 min-h-screen flex items-center">
        <div className="max-w-4xl mx-auto w-full">
          {/* Header Section */}
          <div className={`text-center mb-12 ${isVisible ? 'slide-up' : 'opacity-0'}`}>
            <div className="flex items-center justify-center mb-6">
              <div className="relative">
                <div className="p-4 bg-gradient-to-br from-purple-500 to-blue-600 rounded-2xl shadow-2xl shadow-purple-500/25">
                  <Sparkles className="w-10 h-10 text-white" />
                </div>
                <div className="absolute -inset-2 bg-gradient-to-r from-purple-400 to-blue-400 rounded-2xl opacity-50 blur-lg"></div>
              </div>
            </div>

            <h1 className="text-5xl md:text-6xl font-bold gradient-text mb-4 tracking-tight">
              Background Remover
            </h1>

            <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
              Transform your images with AI-powered background removal.
              <span className="gradient-text font-semibold"> Fast, free, and magical.</span>
            </p>

            <div className="flex items-center justify-center space-x-6 mt-8 text-sm text-gray-500">
              <div className="flex items-center space-x-1">
                <Zap className="w-4 h-4 text-purple-500" />
                <span>AI Powered</span>
              </div>
              <div className="w-1 h-1 bg-gray-300 rounded-full"></div>
              <div className="flex items-center space-x-1">
                <Camera className="w-4 h-4 text-blue-500" />
                <span>Multiple Formats</span>
              </div>
              <div className="w-1 h-1 bg-gray-300 rounded-full"></div>
              <div className="flex items-center space-x-1">
                <Wand2 className="w-4 h-4 text-cyan-500" />
                <span>Instant Results</span>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && !selectedFile && (
            <div className={`bg-red-50/80 backdrop-blur-sm border border-red-200/50 rounded-2xl p-6 mb-8 max-w-md mx-auto slide-up ${isVisible ? '' : 'opacity-0'}`}>
              <div className="flex items-center">
                <div className="p-2 bg-red-100 rounded-lg mr-3">
                  <XCircle className="w-5 h-5 text-red-600" />
                </div>
                <span className="text-red-700 font-medium">{error}</span>
              </div>
            </div>
          )}

          {/* Main Content */}
          {deleteSuccess ? (
            <div className="glass-card p-8 max-w-lg mx-auto slide-up">
              <div className="text-center space-y-6">
                <div className="relative">
                  <div className={`p-6 rounded-2xl ${deleteSuccess.cloudDeleteSuccess ? 'bg-green-100' : 'bg-yellow-100'}`}>
                    {deleteSuccess.cloudDeleteSuccess ? (
                      <CheckCircle className="w-16 h-16 text-green-600 mx-auto" />
                    ) : (
                      <XCircle className="w-16 h-16 text-yellow-600 mx-auto" />
                    )}
                  </div>
                  <div className={`absolute -inset-2 rounded-2xl opacity-50 blur-lg ${deleteSuccess.cloudDeleteSuccess ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
                </div>

                <div>
                  <h3 className={`text-xl font-bold mb-2 ${deleteSuccess.cloudDeleteSuccess ? 'text-green-700' : 'text-yellow-700'}`}>
                    {deleteSuccess.cloudDeleteSuccess ? 'Image Deleted Successfully!' : 'Image Partially Deleted'}
                  </h3>
                  <p className="text-gray-600 text-sm leading-relaxed">
                    {deleteSuccess.message}
                  </p>
                  {!deleteSuccess.cloudDeleteSuccess && (
                    <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <p className="text-yellow-800 text-xs">
                        ⚠️ The image may still be accessible via URL due to cloud caching.
                        It will be automatically removed from our servers.
                      </p>
                    </div>
                  )}
                </div>

                <button onClick={uploadNewImage} className="btn-primary w-full group">
                  <Camera className="w-5 h-5 mr-2 group-hover:animate-pulse" />
                  Upload New Image
                  <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform duration-200" />
                </button>
              </div>
            </div>
          ) : (!selectedFile ? renderUploadZone() : renderPreview())}
        </div>
      </div>
    </div>
  );
}

export default App;
// Force redeploy Fri Jan  9 20:17:17 EST 2026
