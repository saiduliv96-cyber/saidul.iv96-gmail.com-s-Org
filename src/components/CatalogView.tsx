import React, { useState, useRef } from 'react';
import { 
  CatalogItem, 
  AppSettings, 
  DressType, 
  DEFAULT_CATALOG_ITEMS 
} from '../types';
import { 
  Image as ImageIcon, 
  Plus, 
  Trash2, 
  Eye, 
  Search, 
  Scissors, 
  Tag, 
  Sparkles, 
  Upload, 
  X, 
  CheckCircle2, 
  RotateCcw,
  SlidersHorizontal,
  ExternalLink,
  ChevronRight,
  ZoomIn
} from 'lucide-react';

interface CatalogViewProps {
  settings: AppSettings;
  onSaveSettings: (newSettings: AppSettings) => void;
  onOpenNewOrderWithDress?: (dressType: DressType, styleDetails?: any, customRate?: number, catalogTitle?: string) => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  settings,
  onSaveSettings,
  onOpenNewOrderWithDress
}) => {
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>(() => {
    return settings.catalog && settings.catalog.length > 0
      ? settings.catalog
      : DEFAULT_CATALOG_ITEMS;
  });

  const [activeCategory, setActiveCategory] = useState<string>('সব');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedItemForZoom, setSelectedItemForZoom] = useState<CatalogItem | null>(null);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [deleteConfirmationId, setDeleteConfirmationId] = useState<string | null>(null);

  // New Item Form State
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<'পাঞ্জাবি' | 'পায়জামা' | 'জুব্বা' | 'কটি' | 'শার্ট' | 'অন্যান্য'>('পাঞ্জাবি');
  const [newDressType, setNewDressType] = useState<DressType>('fara_punjabi');
  const [newPrice, setNewPrice] = useState<number>(650);
  const [newDescription, setNewDescription] = useState('');
  const [newTags, setNewTags] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState<boolean>(false);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filter items
  const filteredItems = catalogItems.filter((item) => {
    const matchesCategory = activeCategory === 'সব' || item.category === activeCategory;
    const q = searchTerm.toLowerCase().trim();
    const matchesSearch = 
      !q || 
      item.title.toLowerCase().includes(q) || 
      (item.description && item.description.toLowerCase().includes(q)) ||
      (item.tags && item.tags.some((t) => t.toLowerCase().includes(q)));
    return matchesCategory && matchesSearch;
  });

  // Handle Image File Selection & Compression
  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('অনুগ্রহ করে একটি ছবি ফাইল নির্বাচন করুন (JPG, PNG, WebP)।');
      return;
    }

    setIsProcessingImage(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1200;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, w, h);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
            setImagePreviewUrl(dataUrl);
            setNewImageUrl(dataUrl);
          }
        } catch (err) {
          console.error('Image compression error', err);
          setImagePreviewUrl(e.target?.result as string);
          setNewImageUrl(e.target?.result as string);
        } finally {
          setIsProcessingImage(false);
        }
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Add new item to catalog
  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      alert('অনুগ্রহ করে পোশাকের শিরোনাম দিন।');
      return;
    }

    const finalImage = newImageUrl.trim() || imagePreviewUrl || '/src/assets/images/punjabi_royal_1791005703865.jpg';

    const newItem: CatalogItem = {
      id: `CAT-${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      dressType: newDressType,
      imageUrl: finalImage,
      estimatedPrice: Math.max(0, newPrice),
      description: newDescription.trim() || undefined,
      tags: newTags
        .split(',')
        .map((t) => t.trim())
        .filter((t) => t.length > 0),
      createdAt: new Date().toISOString().split('T')[0]
    };

    const updated = [newItem, ...catalogItems];
    setCatalogItems(updated);
    onSaveSettings({
      ...settings,
      catalog: updated
    });

    // Reset Form
    setNewTitle('');
    setNewDescription('');
    setNewTags('');
    setNewImageUrl('');
    setImagePreviewUrl(null);
    setShowAddModal(false);
  };

  // Delete item from catalog
  const handleDeleteItem = (id: string) => {
    const updated = catalogItems.filter((item) => item.id !== id);
    setCatalogItems(updated);
    onSaveSettings({
      ...settings,
      catalog: updated
    });
    setDeleteConfirmationId(null);
  };

  // Reset to default catalog items
  const handleResetDefaultCatalog = () => {
    if (window.confirm('আপনি কি ডিফল্ট পাঞ্জাবি ও পায়জামা ক্যাটালগে ফিরে যেতে চান?')) {
      setCatalogItems(DEFAULT_CATALOG_ITEMS);
      onSaveSettings({
        ...settings,
        catalog: DEFAULT_CATALOG_ITEMS
      });
    }
  };

  const categories = ['সব', 'পাঞ্জাবি', 'পায়জামা', 'জুব্বা', 'কটি', 'শার্ট', 'অন্যান্য'];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-blue-500/20">
        <div className="absolute -right-10 -top-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 -bottom-10 w-48 h-48 bg-blue-400/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-400/30">
              <ImageIcon className="w-3.5 h-3.5" />
              <span>এক্সক্লুসিভ ডিজাইন কালেকশন</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight font-['Hind_Siliguri',sans-serif]">
              ৬. পাঞ্জাবি ও পায়জামা ডিজাইন ক্যাটালগ
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              আই.ভি টেইলার্সের আধুনিক পাঞ্জাবি, পায়জামা ও জুব্বার রেডি ডিজাইন গ্যালারি। কাস্টমারকে সরাসরি ছবি দেখিয়ে ডিজাইন পছন্দ করান এবং সরাসরি অর্ডার গ্রহণ করুন।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleResetDefaultCatalog}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition flex items-center gap-2 border border-white/10 cursor-pointer"
              title="ডিফল্ট ছবিগুলোতে রিসেট করুন"
            >
              <RotateCcw className="w-4 h-4 text-cyan-300" />
              <span>ডিফল্ট ক্যাটালগ</span>
            </button>

            <button
              onClick={() => setShowAddModal(true)}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white font-bold text-xs sm:text-sm transition flex items-center gap-2 shadow-lg shadow-blue-500/25 border border-blue-400/30 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>নতুন ডিজাইন ছবি যোগ করুন</span>
            </button>
          </div>
        </div>

        {/* Search & Filter Bar inside Banner */}
        <div className="pt-6 mt-6 border-t border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            {categories.map((cat) => {
              const count = cat === 'সব' 
                ? catalogItems.length 
                : catalogItems.filter((i) => i.category === cat).length;

              return (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                    activeCategory === cat
                      ? 'bg-white text-slate-900 shadow-md shadow-white/10'
                      : 'bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  <span>{cat}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    activeCategory === cat ? 'bg-slate-200 text-slate-800' : 'bg-black/20 text-slate-300'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search box */}
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="ক্যাটালগ খুঁজুন (যেমন: সিল্ক, পায়জামা)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white/10 rounded-xl text-xs text-white placeholder-slate-400 border border-white/10 focus:outline-hidden focus:bg-white/20 focus:border-blue-400 transition"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Catalog Cards Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-xs space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 mx-auto flex items-center justify-center">
            <ImageIcon className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">কোনো ডিজাইন পাওয়া যায়নি</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              "{searchTerm || activeCategory}" ফিল্টারে কোনো পোশাক খুঁজে পাওয়া যায়নি। ফিল্টার রিসেট করুন অথবা নতুন ডিজাইন ছবি আপলোড করুন।
            </p>
          </div>
          <button
            onClick={() => {
              setActiveCategory('সব');
              setSearchTerm('');
            }}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
          >
            ফিল্টার রিসেট করুন
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredItems.map((item) => {
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200/90 hover:border-blue-300 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden group"
              >
                {/* Image Container with Zoom Trigger */}
                <div 
                  className="relative aspect-3/4 w-full bg-slate-100 overflow-hidden cursor-pointer"
                  onClick={() => setSelectedItemForZoom(item)}
                >
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/logo.png';
                    }}
                  />

                  {/* Gradient overlay on hover */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-3">
                    <span className="text-white text-xs font-bold flex items-center gap-1 drop-shadow-md">
                      <ZoomIn className="w-4 h-4 text-cyan-300" />
                      <span>বড় করে দেখুন</span>
                    </span>
                  </div>

                  {/* Category Pill Tag */}
                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-900/80 backdrop-blur-md text-white shadow-md border border-white/20">
                      {item.category}
                    </span>
                  </div>

                  {/* Price Tag */}
                  <div className="absolute top-3 right-3">
                    <span className="px-2.5 py-1 rounded-full text-xs font-black bg-amber-400 text-slate-950 shadow-md font-mono">
                      ৳ {item.estimatedPrice}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 line-clamp-1 group-hover:text-blue-700 transition">
                      {item.title}
                    </h3>

                    {item.description && (
                      <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                        {item.description}
                      </p>
                    )}

                    {/* Tags */}
                    {item.tags && item.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {item.tags.slice(0, 3).map((tag, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-600"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmationId(item.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                      title="ক্যাটালগ থেকে মুছে ফেলুন"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onOpenNewOrderWithDress?.(
                          item.dressType,
                          undefined,
                          item.estimatedPrice,
                          item.title
                        );
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer"
                    >
                      <Scissors className="w-3.5 h-3.5" />
                      <span>এই মডেলে অর্ডার নিন</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Fullscreen Zoom & Details */}
      {selectedItemForZoom && (
        <div
          onClick={() => setSelectedItemForZoom(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col md:flex-row"
          >
            <button
              onClick={() => setSelectedItemForZoom(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Image side */}
            <div className="md:w-1/2 bg-slate-950 flex items-center justify-center p-2">
              <img
                src={selectedItemForZoom.imageUrl}
                alt={selectedItemForZoom.title}
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-full object-contain rounded-2xl"
              />
            </div>

            {/* Content side */}
            <div className="md:w-1/2 p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                    {selectedItemForZoom.category}
                  </span>
                  <span className="text-xs text-slate-400">
                    তারিখ: {selectedItemForZoom.createdAt}
                  </span>
                </div>

                <h2 className="text-xl font-bold text-slate-900">
                  {selectedItemForZoom.title}
                </h2>

                <div className="bg-amber-50 rounded-xl p-3 border border-amber-200">
                  <span className="text-xs text-amber-800 font-medium block">আনুমানিক সেলাই মজুরি:</span>
                  <span className="text-2xl font-black text-amber-900 font-mono">
                    ৳ {selectedItemForZoom.estimatedPrice}
                  </span>
                </div>

                {selectedItemForZoom.description && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 mb-1">ডিজাইনের বিবরণ:</h4>
                    <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                      {selectedItemForZoom.description}
                    </p>
                  </div>
                )}

                {selectedItemForZoom.tags && selectedItemForZoom.tags.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 mb-1.5">ট্যাগসমূহ:</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedItemForZoom.tags.map((t, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-200 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const item = selectedItemForZoom;
                    setSelectedItemForZoom(null);
                    onOpenNewOrderWithDress?.(
                      item.dressType,
                      undefined,
                      item.estimatedPrice,
                      item.title
                    );
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <Scissors className="w-4 h-4" />
                  <span>এই ডিজাইনে সরাসরি নতুন অর্ডার নিন</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Delete Confirmation */}
      {deleteConfirmationId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 mx-auto flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">ছবিটি মুছে ফেলতে চান?</h3>
              <p className="text-xs text-slate-500 mt-1">
                এটি ক্যাটালগ তালিকা থেকে চিরতরে মুছে যাবে।
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmationId(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => handleDeleteItem(deleteConfirmationId)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
              >
                হ্যাঁ, মুছে ফেলুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add New Design Image */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 max-w-xl w-full shadow-2xl border border-slate-200 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-600" />
                <span>ক্যাটালগে নতুন ডিজাইন ছবি যোগ করুন</span>
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddItem} className="space-y-4 text-xs">
              {/* Image Upload Area */}
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">
                  পোশাকের ছবি আপলোড বা লিঙ্ক:
                </label>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOver(false);
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      handleFileSelect(e.dataTransfer.files[0]);
                    }
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2 ${
                    isDragOver
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-slate-300 hover:border-blue-400 bg-slate-50'
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileSelect(e.target.files[0]);
                      }
                    }}
                  />

                  {imagePreviewUrl ? (
                    <div className="relative w-36 h-44 rounded-xl overflow-hidden shadow-md">
                      <img
                        src={imagePreviewUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setImagePreviewUrl(null);
                          setNewImageUrl('');
                        }}
                        className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full text-xs"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                        <Upload className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">
                          ছবি নির্বাচন করতে এখানে ক্লিক করুন
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          ক্যামেরা বা গ্যালারি থেকে ছবি তুলুন অথবা ড্র্যাগ করে আনুন
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {/* Or image URL */}
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-slate-400 text-[11px] shrink-0">অথবা ছবির URL:</span>
                  <input
                    type="text"
                    placeholder="https://... বা /src/assets/images/..."
                    value={newImageUrl.startsWith('data:') ? '(ফাইল আপলোড হয়েছে)' : newImageUrl}
                    onChange={(e) => {
                      setNewImageUrl(e.target.value);
                      setImagePreviewUrl(e.target.value);
                    }}
                    className="flex-1 p-1.5 rounded-lg border border-slate-300 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  ডিজাইনের নাম / শিরোনাম:
                </label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: প্রিমিয়াম সিল্ক এমব্রয়ডারি পাঞ্জাবি"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:border-blue-500 font-medium"
                />
              </div>

              {/* Category & Dress Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    ক্যাটাগরি:
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50 font-medium"
                  >
                    <option value="পাঞ্জাবি">পাঞ্জাবি</option>
                    <option value="পায়জামা">পায়জামা</option>
                    <option value="জুব্বা">জুব্বা</option>
                    <option value="কটি">কটি</option>
                    <option value="শার্ট">শার্ট</option>
                    <option value="অন্যান্য">অন্যান্য</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    পোশাকের ধরন (অর্ডারের জন্য):
                  </label>
                  <select
                    value={newDressType}
                    onChange={(e) => setNewDressType(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-slate-50 font-medium"
                  >
                    <option value="fara_punjabi">ফারা পাঞ্জাবি</option>
                    <option value="pant_pajama">প্যান্ট কাটিং পায়জামা</option>
                    <option value="jubba">জুব্বা</option>
                    <option value="arabian">এরাবিয়ান</option>
                    <option value="madani">মাদানী</option>
                    <option value="selwar">সেলোয়ার</option>
                    <option value="koti">কটি</option>
                    <option value="shirt">শার্ট</option>
                    <option value="court">কোর্ট</option>
                    <option value="kabli_set">কাবলি সেট</option>
                    <option value="fotua">ফতুয়া</option>
                  </select>
                </div>
              </div>

              {/* Estimated Price */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  আনুমানিক সেলাই মজুরি / মূল্য (টাকা):
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={newPrice}
                  onChange={(e) => setNewPrice(parseInt(e.target.value) || 0)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 font-mono font-bold"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  বিবরণ (ঐচ্ছিক):
                </label>
                <textarea
                  rows={2}
                  placeholder="কাপড়ের বৈশিষ্ট্য, কলার বা হাতার বিশেষ কাজ ইত্যাদি লিখুন..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:border-blue-500"
                />
              </div>

              {/* Tags */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  ট্যাগসমূহ (কমা দিয়ে আলাদা করুন):
                </label>
                <input
                  type="text"
                  placeholder="যেমন: এমব্রয়ডারি, সিল্ক, পার্টি কাটিং, ঈদ কালেকশন"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isProcessingImage}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer shadow-md shadow-blue-500/25 disabled:opacity-50"
                >
                  {isProcessingImage ? 'প্রসেস হচ্ছে...' : 'ক্যাটালগে সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
