import React, { useState, useRef, useCallback } from 'react';
import { Upload, Leaf, AlertCircle, CheckCircle2, Loader2, Camera, X, RefreshCw, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { diagnoseLeaf } from './services/geminiService';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (JPG, PNG, etc.).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image is too large. Please upload a photo smaller than 10MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setImage(e.target?.result as string);
      setResult(null);
      setError(null);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleTryExample = () => {
    // A high-quality leaf image from Unsplash
    const exampleUrl = "https://images.unsplash.com/photo-1597333581232-26130cc5bb7c?auto=format&fit=crop&q=80&w=1000";
    
    // Convert to base64 to simulate a real upload
    fetch(exampleUrl)
      .then(res => res.blob())
      .then(blob => {
        const reader = new FileReader();
        reader.onload = (e) => {
          setImage(e.target?.result as string);
          setResult(null);
          setError(null);
        };
        reader.readAsDataURL(blob);
      })
      .catch(() => {
        setError("Failed to load example image. Please check your connection.");
      });
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const onDragLeave = () => {
    setDragActive(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleDiagnose = async () => {
    if (!image) return;

    setIsAnalyzing(true);
    setError(null);
    try {
      const diagnosis = await diagnoseLeaf(image);
      setResult(diagnosis);
    } catch (err: any) {
      console.error(err);
      let message = err.message || 'An unexpected error occurred.';
      
      // Add a hint for local development
      if (message.toLowerCase().includes("api key") || message.toLowerCase().includes("not set")) {
        message += " (If you're hosting locally, make sure you've set GEMINI_API_KEY in your .env file.)";
      }
      
      setError(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const reset = () => {
    setImage(null);
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-leaf-100 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-leaf-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-leaf-500/20">
              <Leaf className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-serif font-bold text-leaf-900 tracking-tight">Leaf Health Check</h1>
          </div>
          <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-leaf-600">
            <a href="#" className="hover:text-leaf-900 transition-colors">How it works</a>
            <a href="#" className="hover:text-leaf-900 transition-colors">Common Diseases</a>
            <a href="#" className="px-4 py-2 bg-leaf-100 text-leaf-700 rounded-full hover:bg-leaf-200 transition-colors">Support</a>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12">
          
          {/* Left Column: Upload & Preview */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <h2 className="text-3xl md:text-4xl font-serif font-bold text-leaf-950 leading-tight">
                Check your plant's <span className="text-leaf-600 italic">vitality</span>
              </h2>
              <p className="text-leaf-600">
                Upload a clear photo of a leaf to get an instant AI-powered health diagnosis and care recommendations.
              </p>
            </div>

            {!image ? (
              <div className="space-y-4">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "relative group cursor-pointer rounded-3xl border-2 border-dashed transition-all duration-300 aspect-square flex flex-col items-center justify-center p-8 text-center",
                    dragActive 
                      ? "border-leaf-500 bg-leaf-50" 
                      : "border-leaf-200 bg-white hover:border-leaf-400 hover:bg-leaf-50/30"
                  )}
                  onDragOver={onDragOver}
                  onDragLeave={onDragLeave}
                  onDrop={onDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={onFileChange}
                    accept="image/*"
                    className="hidden"
                  />
                  <div className="w-16 h-16 bg-leaf-100 rounded-full flex items-center justify-center text-leaf-600 mb-4 group-hover:scale-110 transition-transform duration-300">
                    <Upload className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-semibold text-leaf-900 mb-1">Upload leaf photo</h3>
                  <p className="text-sm text-leaf-500 max-w-[200px]">
                    Drag and drop or click to browse your files
                  </p>
                  <div className="mt-8 flex items-center gap-2 text-xs font-medium text-leaf-400 bg-leaf-50 px-3 py-1.5 rounded-full">
                    <Camera className="w-3.5 h-3.5" />
                    Supports JPG, PNG, HEIC
                  </div>
                </motion.div>
                
                <button 
                  onClick={handleTryExample}
                  className="w-full py-3 px-4 border border-leaf-200 rounded-2xl text-leaf-600 text-sm font-medium hover:bg-leaf-50 transition-colors flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Don't have a photo? Try an example
                </button>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative rounded-3xl overflow-hidden bg-white shadow-xl shadow-leaf-900/5 aspect-square border border-leaf-100"
              >
                <img 
                  src={image} 
                  alt="Leaf preview" 
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
                <button 
                  onClick={reset}
                  className="absolute top-4 right-4 w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center text-leaf-900 hover:bg-white transition-colors shadow-lg"
                >
                  <X className="w-5 h-5" />
                </button>
                
                <div className="absolute bottom-6 left-6 right-6 flex flex-col gap-3">
                  {!result && (
                    <button
                      onClick={handleDiagnose}
                      disabled={isAnalyzing}
                      className="w-full py-4 bg-leaf-600 text-white rounded-2xl font-semibold shadow-xl shadow-leaf-600/30 hover:bg-leaf-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 group"
                    >
                      {isAnalyzing ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Analyzing Health...
                        </>
                      ) : (
                        <>
                          Diagnose Now
                          <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </motion.div>
            )}

            {error && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3 text-red-700 text-sm"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <p>{error}</p>
              </motion.div>
            )}
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              {isAnalyzing ? (
                <motion.div
                  key="analyzing"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-8 bg-leaf-50/50 rounded-[2rem] border border-leaf-100"
                >
                  <div className="relative mb-8">
                    <div className="w-24 h-24 border-4 border-leaf-200 border-t-leaf-600 rounded-full animate-spin" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Leaf className="w-10 h-10 text-leaf-600 animate-pulse" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-serif font-bold text-leaf-900 mb-2">Consulting the Expert AI...</h3>
                  <p className="text-leaf-600 max-w-sm">
                    We're analyzing the patterns, colors, and textures of your leaf to provide an accurate diagnosis.
                  </p>
                  <div className="mt-8 flex gap-2">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="w-2 h-2 bg-leaf-300 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.2}s` }} />
                    ))}
                  </div>
                </motion.div>
              ) : result ? (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white rounded-[2rem] border border-leaf-100 shadow-xl shadow-leaf-900/5 overflow-hidden flex flex-col h-full"
                >
                  <div className="p-6 md:p-8 bg-leaf-50/50 border-b border-leaf-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-leaf-100 rounded-2xl flex items-center justify-center text-leaf-600">
                        <CheckCircle2 className="w-7 h-7" />
                      </div>
                      <div>
                        <h3 className="text-xl font-serif font-bold text-leaf-900">Diagnosis Report</h3>
                        <p className="text-xs text-leaf-500 uppercase tracking-wider font-bold">Generated by Leaf Health Check</p>
                      </div>
                    </div>
                    <button 
                      onClick={handleDiagnose}
                      className="p-2 hover:bg-leaf-100 rounded-full text-leaf-600 transition-colors"
                      title="Re-analyze"
                    >
                      <RefreshCw className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="p-6 md:p-8 overflow-y-auto max-h-[600px] custom-scrollbar">
                    <div className="markdown-body">
                      <Markdown>{result}</Markdown>
                    </div>
                  </div>
                  <div className="p-6 bg-leaf-900 text-white flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm opacity-90">
                      <AlertCircle className="w-4 h-4" />
                      <span>Always consult a local professional for critical plants.</span>
                    </div>
                    <button className="text-sm font-bold hover:underline">Download PDF</button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full min-h-[400px] flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-leaf-100 rounded-[2rem] bg-leaf-50/20"
                >
                  <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center text-leaf-200 mb-6 shadow-sm">
                    <AlertCircle className="w-10 h-10" />
                  </div>
                  <h3 className="text-xl font-serif font-bold text-leaf-900 mb-2">No Diagnosis Yet</h3>
                  <p className="text-leaf-500 max-w-xs">
                    Upload a photo and click "Diagnose Now" to see the health report here.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Features Section */}
        <section className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-8 bg-white rounded-3xl border border-leaf-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-6">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-leaf-900 mb-2">Instant Results</h4>
            <p className="text-leaf-600 text-sm leading-relaxed">Get your plant's health status in seconds using our advanced vision AI models.</p>
          </div>
          <div className="p-8 bg-white rounded-3xl border border-leaf-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-leaf-900 mb-2">Disease Detection</h4>
            <p className="text-leaf-600 text-sm leading-relaxed">Identify over 100+ common plant diseases, pests, and nutrient deficiencies.</p>
          </div>
          <div className="p-8 bg-white rounded-3xl border border-leaf-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mb-6">
              <RefreshCw className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-leaf-900 mb-2">Care Advice</h4>
            <p className="text-leaf-600 text-sm leading-relaxed">Receive personalized treatment plans and prevention tips to keep your plants thriving.</p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-leaf-950 text-leaf-200 py-12 mt-24">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8 border-b border-leaf-800 pb-12 mb-12">
            <div className="flex items-center gap-2">
              <Leaf className="w-6 h-6 text-leaf-400" />
              <span className="text-xl font-serif font-bold text-white">Leaf Health Check</span>
            </div>
            <div className="flex gap-8 text-sm">
              <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
              <a href="#" className="hover:text-white transition-colors">Contact</a>
            </div>
          </div>
          <div className="text-center text-sm text-leaf-500">
            © {new Date().getFullYear()} Leaf Health Check. Powered by Gemini Vision Pro.
          </div>
        </div>
      </footer>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e5e7eb;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #d1d5db;
        }
      `}} />
    </div>
  );
}
