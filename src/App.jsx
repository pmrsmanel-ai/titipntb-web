import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, ShoppingCart, User, Home, Grid, FileText, Settings, 
  LogOut, Plus, Edit, Trash2, X, ChevronLeft, MapPin, Package,
  TrendingUp, AlertCircle, Phone, Image as ImageIcon, Info,
  Minus, CheckCircle, Clock, Instagram, Facebook, Mail, Star,
  Zap
} from 'lucide-react';

// --- FIREBASE SETUP ---
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { 
  getFirestore, collection, doc, setDoc, getDocs, 
  onSnapshot, addDoc, updateDoc, deleteDoc, serverTimestamp 
} from 'firebase/firestore';

// Menggunakan konfigurasi environment (jika ada) atau fallback ke konfigurasi manual
const firebaseConfig = typeof __firebase_config !== 'undefined' 
  ? JSON.parse(__firebase_config) 
  : {
      apiKey: "AIzaSyAxFdjRhrEmaJNDP5sr_8B7MUZUmg0kyJ4",
      authDomain: "titipntb.firebaseapp.com",
      projectId: "titipntb",
      storageBucket: "titipntb.firebasestorage.app",
      messagingSenderId: "55494785051",
      appId: "1:55494785051:web:92171e0ad03cb3599be0be"
    };

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'titip-ntb-app';

// --- HELPER FUNCTIONS ---
const formatRupiah = (number) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number);
};

// --- DUMMY DATA SEEDER ---
const DUMMY_PRODUCTS = [
  {
    name: "Ayam Taliwang Bakar Asli Lombok",
    price: 85000,
    description: "Ayam Taliwang utuh dengan bumbu khas Lombok yang pedas dan gurih. Dikemas vakum agar tahan lama selama pengiriman. Cocok untuk hidangan keluarga.",
    stock: 15,
    category: "Makanan",
    imageUrl: "https://images.unsplash.com/photo-1598514982205-f36b96d1e8dd?auto=format&fit=crop&q=80&w=500",
    isFeatured: true
  },
  {
    name: "Kain Tenun Sasak Sukarara Motif Tradisional",
    price: 350000,
    description: "Kain tenun asli buatan tangan pengrajin Desa Sukarara, Lombok. Dibuat dengan benang berkualitas, warna tidak mudah luntur. Cocok untuk bahan baju atau dekorasi.",
    stock: 5,
    category: "Pakaian",
    imageUrl: "https://images.unsplash.com/photo-1584555613497-9ecf9dd06f68?auto=format&fit=crop&q=80&w=500",
    isFeatured: true
  },
  {
    name: "Madu Hutan Liar Sumbawa Asli 500ml",
    price: 120000,
    description: "Madu hutan murni dari lebah liar di hutan Sumbawa. Berkhasiat untuk menjaga stamina dan kesehatan tubuh. Tanpa campuran gula.",
    stock: 20,
    category: "Minuman",
    imageUrl: "https://images.unsplash.com/photo-1587049352847-4d4b12405451?auto=format&fit=crop&q=80&w=500",
    isFeatured: false
  },
  {
    name: "Cincin Mutiara Laut Lombok Asli Bersertifikat",
    price: 750000,
    description: "Cincin perak berlapis emas putih dengan mahkota mutiara laut asli Lombok. Bentuk bulat sempurna (Grade A). Dilengkapi sertifikat keaslian.",
    stock: 2,
    category: "Aksesoris",
    imageUrl: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&q=80&w=500",
    isFeatured: false
  },
  {
    name: "Kopi Robusta Sembalun Lombok 250gr",
    price: 45000,
    description: "Kopi Robusta yang ditanam di kaki Gunung Rinjani, Sembalun. Memiliki aroma khas dan rasa yang kuat. Diroasting dengan tingkat medium to dark.",
    stock: 0,
    category: "Minuman",
    imageUrl: "https://images.unsplash.com/photo-1559525839-b184a4d698c7?auto=format&fit=crop&q=80&w=500",
    isFeatured: false
  }
];

export default function App() {
  // --- STATE MANAGEMENT ---
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Navigation & UI State
  const [currentView, setCurrentView] = useState('home'); // 'home', 'detail', 'about', 'cart', 'admin-login', 'admin-dashboard'
  const [selectedProduct, setSelectedProduct] = useState(null);
  
  // Cart, Filter & Search State
  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');

  // --- FIREBASE INITIALIZATION & FETCHING ---
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token); 
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth error:", error);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Fetch Products
  useEffect(() => {
    if (!user) return;
    const productsRef = collection(db, 'artifacts', appId, 'public', 'data', 'titipntb_products');
    const unsubscribe = onSnapshot(productsRef, async (snapshot) => {
      if (snapshot.empty && products.length === 0) {
        for (const prod of DUMMY_PRODUCTS) {
          await addDoc(productsRef, { ...prod, createdAt: serverTimestamp() });
        }
      } else {
        const productsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        productsData.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
        setProducts(productsData);
        setLoading(false);
      }
    }, (error) => {
      console.error("Error fetching products:", error);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  // Fetch Orders (Only when Admin is active)
  useEffect(() => {
    if (!user || !isAdmin) return;
    const ordersRef = collection(db, 'artifacts', appId, 'public', 'data', 'titipntb_orders');
    const unsubscribe = onSnapshot(ordersRef, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      ordersData.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setOrders(ordersData);
    }, (error) => console.error("Error fetching orders:", error));
    return () => unsubscribe();
  }, [user, isAdmin]);

  // --- LOGIC FUNCTIONS ---
  const categories = ['Semua', ...Array.from(new Set(products.map(p => p.category)))];

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCategory = selectedCategory === 'Semua' || p.category === selectedCategory;
      return matchSearch && matchCategory;
    });
  }, [products, searchQuery, selectedCategory]);

  const handleProductClick = (product) => {
    setSelectedProduct(product);
    setCurrentView('detail');
    window.scrollTo(0, 0);
  };

  const handleAddToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(p => p.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev; // Prevent adding more than stock
        return prev.map(p => p.id === product.id ? { ...p, quantity: p.quantity + 1 } : p);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setCurrentView('cart'); 
    window.scrollTo(0, 0);
  };

  // --- VIEW RENDERING ---
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        .font-modern { font-family: 'Plus Jakarta Sans', sans-serif; }
      `}</style>
      
      <div className="min-h-screen bg-[#F8FAFC] font-modern text-slate-800 transition-colors duration-300 flex flex-col">
        {/* Top Navigation for User Area */}
        {currentView !== 'admin-login' && currentView !== 'admin-dashboard' && (
          <Navbar 
            searchQuery={searchQuery} 
            setSearchQuery={setSearchQuery} 
            setCurrentView={setCurrentView}
            isAdmin={isAdmin}
            cartItemCount={cart.reduce((total, item) => total + item.quantity, 0)}
          />
        )}

        {/* Main Content Area */}
        <main className="w-full max-w-7xl mx-auto flex-grow">
          {loading ? (
            <div className="flex h-screen items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
            </div>
          ) : (
            <>
              {currentView === 'home' && (
                <HomeView 
                  products={filteredProducts} 
                  allProducts={products}
                  categories={categories}
                  selectedCategory={selectedCategory}
                  setSelectedCategory={setSelectedCategory}
                  onProductClick={handleProductClick}
                />
              )}
              {currentView === 'about' && (
                <AboutView onBack={() => setCurrentView('home')} />
              )}
              {currentView === 'detail' && (
                <DetailView 
                  product={selectedProduct} 
                  onBack={() => setCurrentView('home')}
                  onAddToCart={handleAddToCart}
                />
              )}
              {currentView === 'cart' && (
                <CartView 
                  cart={cart}
                  setCart={setCart}
                  onBack={() => setCurrentView('home')}
                  appId={appId}
                  db={db}
                />
              )}
              {currentView === 'admin-login' && (
                <AdminLoginView 
                  onLogin={() => { setIsAdmin(true); setCurrentView('admin-dashboard'); }}
                  onBack={() => setCurrentView('home')}
                />
              )}
              {currentView === 'admin-dashboard' && isAdmin && (
                <AdminDashboardView 
                  products={products}
                  orders={orders}
                  categories={categories.filter(c => c !== 'Semua')}
                  onLogout={() => { setIsAdmin(false); setCurrentView('home'); }}
                  appId={appId}
                  db={db}
                />
              )}
            </>
          )}
        </main>

        {/* Footer Area */}
        {currentView !== 'admin-login' && currentView !== 'admin-dashboard' && (
          <Footer setCurrentView={setCurrentView} />
        )}
      </div>
    </>
  );
}

// ============================================================================
// USER VIEWS & COMPONENTS
// ============================================================================

function Navbar({ searchQuery, setSearchQuery, setCurrentView, isAdmin, cartItemCount }) {
  return (
    <nav className="bg-gradient-to-r from-blue-600 to-cyan-500 sticky top-0 z-50 shadow-lg shadow-blue-500/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between py-3 sm:py-0 sm:h-20">
          
          {/* Logo (Order 1) */}
          <div 
            className="order-1 flex items-center cursor-pointer flex-shrink-0 group"
            onClick={() => setCurrentView('home')}
          >
            <div className="bg-white/20 p-1.5 sm:p-2 rounded-xl backdrop-blur-sm mr-2.5 sm:mr-3 group-hover:bg-white/30 transition-all">
              <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
            </div>
            <span className="text-white font-extrabold text-xl sm:text-2xl tracking-tight">
              Titip<span className="font-medium opacity-90">NTB</span>
            </span>
          </div>

          {/* Icons (Order 2 on Mobile, Order 3 on Desktop) */}
          <div className="order-2 sm:order-3 flex items-center space-x-2 sm:space-x-5 text-white ml-auto sm:ml-0">
            <button 
              onClick={() => setCurrentView('about')}
              className="p-2 hover:bg-white/20 rounded-full transition-all flex items-center text-sm font-semibold"
              title="Tentang Kami"
            >
              <Info className="h-5 w-5 sm:h-6 sm:w-6 sm:mr-1.5" />
              <span className="hidden sm:block">Info</span>
            </button>
            <button 
              onClick={() => setCurrentView('cart')}
              className="p-2 hover:bg-white/20 rounded-full transition-all relative"
              title="Keranjang Belanja"
            >
              <ShoppingCart className="h-5 w-5 sm:h-6 sm:w-6" />
              {cartItemCount > 0 && (
                <span className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 text-[10px] sm:text-xs font-extrabold px-1.5 py-0.5 rounded-full border-2 border-blue-500 transform translate-x-1 -translate-y-1">
                  {cartItemCount}
                </span>
              )}
            </button>
            <div className="h-5 w-px bg-white/30 hidden sm:block mx-1"></div>
            <button 
              onClick={() => setCurrentView(isAdmin ? 'admin-dashboard' : 'admin-login')}
              className="p-2 hover:bg-white/20 rounded-full transition-all flex items-center text-sm font-semibold"
            >
              <User className="h-5 w-5 sm:h-6 sm:w-6 sm:mr-1.5" />
              <span className="hidden sm:block">{isAdmin ? 'Dashboard' : 'Admin'}</span>
            </button>
          </div>

          {/* Search Bar (Order 3 on Mobile, Order 2 on Desktop) */}
          <div className="order-3 sm:order-2 w-full sm:w-auto sm:flex-1 mt-3 sm:mt-0 sm:mx-8">
            <div className="relative group">
              <input
                type="text"
                className="w-full bg-white/10 backdrop-blur-md text-white placeholder-blue-100 rounded-full pl-5 pr-12 py-2.5 sm:py-3 text-sm focus:outline-none focus:bg-white focus:text-slate-800 focus:placeholder-slate-400 transition-all shadow-inner border border-white/20 focus:border-white focus:ring-4 focus:ring-blue-400/30"
                placeholder="Cari oleh-oleh hits NTB..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-white group-focus-within:text-blue-500 transition-colors">
                <Search className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
            </div>
          </div>

        </div>
      </div>
    </nav>
  );
}

function HomeView({ products, allProducts, categories, selectedCategory, setSelectedCategory, onProductClick }) {
  const [currentSlide, setCurrentSlide] = useState(0);
  
  const featuredProducts = useMemo(() => {
    const featured = allProducts.filter(p => p.isFeatured && p.stock > 0);
    if (featured.length > 0) return featured.slice(0, 5);
    return allProducts.filter(p => p.stock > 0).slice(0, 5);
  }, [allProducts]);

  useEffect(() => {
    if (featuredProducts.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % featuredProducts.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [featuredProducts.length]);

  return (
    <div className="pb-12 animate-in fade-in duration-500">
      
      {/* Slider Section */}
      <div className="pt-4 pb-4 sm:pt-8 sm:pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {featuredProducts.length > 0 ? (
            <div className="relative w-full h-48 sm:h-96 bg-slate-200 overflow-hidden rounded-2xl sm:rounded-3xl shadow-xl sm:shadow-2xl shadow-blue-500/20 group">
              {featuredProducts.map((prod, idx) => (
                <div 
                  key={prod.id} 
                  className={`absolute inset-0 transition-all duration-1000 ease-in-out transform ${idx === currentSlide ? 'opacity-100 z-10 scale-100' : 'opacity-0 z-0 scale-105'}`}
                >
                  <img 
                    src={prod.imageUrl} 
                    alt={prod.name} 
                    className="w-full h-full object-cover" 
                    onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/800x400/0EA5E9/FFFFFF?text=Gambar+Tidak+Tersedia'; }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/60 to-transparent flex flex-col justify-end p-4 sm:p-10">
                    <span className="bg-cyan-500/20 backdrop-blur-md border border-cyan-400/30 text-cyan-300 font-bold text-[10px] sm:text-sm uppercase tracking-widest mb-2 sm:mb-3 px-2.5 py-1 rounded-full w-fit flex items-center">
                      <Star className="h-3 w-3 sm:h-3.5 sm:w-3.5 mr-1.5 fill-current" /> Pilihan Modern
                    </span>
                    <h2 className="text-white text-xl sm:text-5xl font-extrabold mb-2 sm:mb-3 drop-shadow-lg line-clamp-1 tracking-tight">{prod.name}</h2>
                    <div className="flex items-center space-x-3 sm:space-x-6">
                      <span className="text-cyan-400 font-extrabold text-lg sm:text-3xl drop-shadow-md">{formatRupiah(prod.price)}</span>
                      <button 
                        onClick={() => onProductClick(prod)} 
                        className="bg-gradient-to-r from-blue-500 to-cyan-400 text-white px-3 py-2 sm:px-8 sm:py-3.5 rounded-full text-xs sm:text-base font-bold hover:shadow-lg hover:shadow-cyan-500/40 hover:-translate-y-1 transition-all flex items-center"
                      >
                        Sikat Sekarang <ChevronLeft className="h-3 w-3 sm:h-4 sm:w-4 ml-1 sm:ml-1.5 rotate-180" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {/* Slider Dots */}
              <div className="absolute bottom-4 right-4 sm:bottom-8 sm:right-8 z-20 flex space-x-2">
                {featuredProducts.map((_, idx) => (
                  <button 
                    key={idx} 
                    onClick={() => setCurrentSlide(idx)} 
                    className={`h-1.5 sm:h-2.5 transition-all duration-300 rounded-full ${idx === currentSlide ? 'w-6 sm:w-8 bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)]' : 'w-1.5 sm:w-2.5 bg-white/40 hover:bg-white/70'}`}
                  ></button>
                ))}
              </div>
            </div>
          ) : (
            // Fallback if no products
            <div className="h-48 sm:h-80 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-blue-600 to-cyan-400 flex items-center justify-center relative overflow-hidden shadow-xl sm:shadow-2xl shadow-blue-500/20">
               <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
               <div className="z-10 text-center text-white px-4">
                 <h1 className="text-2xl sm:text-5xl font-extrabold mb-2 drop-shadow-md tracking-tight">Oleh-Oleh NTB Vibe Baru</h1>
                 <p className="text-xs sm:text-xl font-medium opacity-90">Cara kekinian borong produk lokal langsung dari pengrajin</p>
               </div>
            </div>
          )}
        </div>
      </div>

      {/* Category Filter */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-6 sm:mb-8">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-800 tracking-tight flex items-center">
            <Grid className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-blue-500" /> Kategori Populer
          </h2>
        </div>
        <div className="flex overflow-x-auto space-x-2 sm:space-x-3 pb-2 scrollbar-hide">
          {categories.map((cat, idx) => (
            <button
              key={idx}
              onClick={() => setSelectedCategory(cat)}
              className={`whitespace-nowrap px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all border ${
                selectedCategory === cat 
                ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-500/30 -translate-y-0.5' 
                : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <h2 className="text-lg sm:text-xl font-extrabold text-slate-800 tracking-tight mb-4 sm:mb-5 flex items-center">
          <Package className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-blue-500" /> Katalog Terbaru
        </h2>
        
        {products.length === 0 ? (
          <div className="text-center py-12 sm:py-16 bg-white rounded-2xl sm:rounded-3xl border-2 border-dashed border-slate-200 px-4">
            <div className="bg-slate-50 w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package className="h-8 w-8 sm:h-10 sm:w-10 text-slate-400" />
            </div>
            <p className="text-sm sm:text-base text-slate-500 font-medium">Belum ada produk yang ditemukan. Coba ubah pencarianmu!</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-6">
            {products.map(product => (
              <div 
                key={product.id} 
                onClick={() => onProductClick(product)}
                className="bg-white rounded-xl sm:rounded-2xl shadow-sm border border-slate-100 overflow-hidden cursor-pointer hover:shadow-xl hover:shadow-blue-500/10 hover:-translate-y-1 sm:hover:-translate-y-1.5 transition-all duration-300 flex flex-col relative group"
              >
                {/* Badge Unggulan */}
                {product.isFeatured && (
                  <div className="absolute top-2 right-2 sm:top-3 sm:right-3 z-10 bg-gradient-to-r from-yellow-400 to-amber-500 text-white p-1 sm:p-1.5 rounded-full shadow-lg" title="Pilihan Hits">
                    <Star className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-current" />
                  </div>
                )}
                
                <div className="relative aspect-square overflow-hidden bg-slate-50">
                  <img 
                    src={product.imageUrl} 
                    alt={product.name} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/300x300/f8fafc/94a3b8?text=Gambar+Kosong'; }}
                  />
                  {product.stock === 0 ? (
                     <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center">
                        <span className="bg-red-500 text-white text-[10px] sm:text-xs font-extrabold px-2 py-1 sm:px-3 sm:py-1.5 rounded-full shadow-lg border border-red-400">SOLD OUT</span>
                     </div>
                  ) : (
                     <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  )}
                </div>
                <div className="p-3 sm:p-4 flex flex-col flex-grow">
                  <div className="flex flex-wrap items-center justify-between mb-1.5 gap-1">
                    <span className="bg-blue-50 text-blue-600 text-[9px] sm:text-xs font-bold px-1.5 py-0.5 rounded-md">{product.category}</span>
                    <span className="text-[9px] sm:text-xs text-slate-400 font-medium">Sisa: {product.stock}</span>
                  </div>
                  <h3 className="text-xs sm:text-base text-slate-800 line-clamp-2 leading-snug flex-grow font-bold group-hover:text-blue-600 transition-colors">
                    {product.name}
                  </h3>
                  <div className="mt-2 pt-2 sm:mt-3 sm:pt-3 border-t border-slate-100 flex items-center justify-between">
                    <p className="text-blue-600 font-extrabold text-sm sm:text-lg">
                      {formatRupiah(product.price)}
                    </p>
                    <div className="bg-slate-50 p-1 sm:p-1.5 rounded-full group-hover:bg-blue-500 group-hover:text-white text-slate-400 transition-colors">
                      <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function AboutView({ onBack }) {
  return (
    <div className="pb-12 animate-in fade-in duration-500 max-w-3xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
      <button 
        onClick={onBack}
        className="flex items-center text-slate-500 hover:text-blue-600 mb-4 sm:mb-6 transition-colors font-bold bg-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-full shadow-sm w-fit border border-slate-100 text-sm sm:text-base"
      >
        <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5 mr-1" />
        <span>Balik ke Beranda</span>
      </button>
      
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-6 sm:p-12 relative overflow-hidden">
        {/* Decor */}
        <div className="absolute top-0 right-0 w-32 h-32 sm:w-64 sm:h-64 bg-cyan-100 rounded-full mix-blend-multiply filter blur-3xl opacity-50 -translate-y-1/2 translate-x-1/3"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 sm:w-64 sm:h-64 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-50 translate-y-1/2 -translate-x-1/3"></div>

        <div className="relative z-10">
          <div className="flex flex-col items-center mb-6 sm:mb-10">
            <div className="h-16 w-16 sm:h-20 sm:w-20 bg-gradient-to-br from-cyan-400 to-blue-600 rounded-2xl flex items-center justify-center mb-4 sm:mb-6 shadow-lg shadow-blue-500/30 rotate-3">
               <Zap className="h-8 w-8 sm:h-10 sm:w-10 text-white" />
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 text-center tracking-tight">Kenalan sama <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 to-blue-600">TitipNTB</span></h1>
          </div>

          <div className="space-y-4 sm:space-y-6 text-slate-600 leading-relaxed text-justify sm:text-left text-sm sm:text-lg font-medium">
            <p>
              <span className="font-extrabold text-blue-600">TitipNTB</span> itu bukan sekadar layanan titip beli biasa. Ini adalah platform hits buat kamu yang kangen atau pengen nyobain oleh-oleh dan kerajinan otentik khas Nusa Tenggara Barat (NTB) tanpa harus ribet terbang ke sini. Tinggal *scroll*, klik, dan tim kami yang bakal langsung meluncur ke pengrajin lokal buat beliin pesananmu.
            </p>
            <p>
              Visi kami sederhana: ngebantu UMKM dan pengrajin lokal NTB supaya karya mereka bisa di-notice sama audiens yang lebih luas. Dengan TitipNTB, pengrajin bisa fokus 100% bikin produk yang keren, sementara urusan promosi, *packaging* aman, sampai logistik pengiriman, biar tim kami yang *handle*.
            </p>
            <p>
              Kenapa harus TitipNTB? Kami pakai sistem *on-demand* yang modern. Nggak ada gudang gede yang numpuk stok (jadi barang selalu *fresh*), transparansi total dari sisi harga, dan kami kerja bareng ekosistem pariwisata lokal. Proses pemesanannya juga dibuat segampang *chatting* sama temen via WhatsApp!
            </p>
            <div className="bg-blue-50 border-l-4 border-blue-500 p-4 sm:p-5 rounded-r-xl mt-6 sm:mt-8">
              <p className="text-blue-800 font-bold mb-0 text-xs sm:text-base">
                "Bawa *vibes* NTB ke rumahmu, support lokal dengan cara paling modern."
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailView({ product, onBack, onAddToCart }) {
  if (!product) return null;

  const handleWhatsAppSingle = () => {
    const text = `Halo Admin TitipNTB! 🚀\nSaya mau order produk hits ini:\n\n*${product.name}*\nHarga: ${formatRupiah(product.price)}\n\nMasih ada slot barangnya?`;
    window.open(`https://wa.me/6281913325890?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="pb-28 sm:pb-12 animate-in slide-in-from-bottom-4 duration-500 pt-4 sm:pt-6">
      <div className="max-w-5xl mx-auto px-0 sm:px-6">
        
        <button 
          onClick={onBack}
          className="hidden sm:flex items-center text-slate-500 hover:text-blue-600 mb-6 transition-colors font-bold bg-white px-4 py-2 rounded-full shadow-sm w-fit border border-slate-100 hover:shadow-md"
        >
          <ChevronLeft className="h-5 w-5 mr-1" />
          <span>Balik</span>
        </button>

        <div className="bg-white sm:rounded-3xl shadow-xl shadow-slate-200/50 border-y sm:border border-slate-100 overflow-hidden flex flex-col md:flex-row">
          {/* Image Section */}
          <div className="md:w-1/2 relative bg-slate-50 p-0 sm:p-8 flex items-center justify-center">
            <button 
              onClick={onBack}
              className="absolute top-4 left-4 z-10 bg-white/80 backdrop-blur-md text-slate-800 p-2 rounded-full sm:hidden shadow-lg border border-slate-200"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="aspect-square w-full sm:max-w-md relative">
               <img 
                 src={product.imageUrl} 
                 alt={product.name} 
                 className="w-full h-full object-cover sm:rounded-2xl sm:shadow-lg"
                 onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/500x500/f8fafc/94a3b8?text=No+Img'; }}
               />
               {product.isFeatured && (
                 <div className="absolute top-4 right-4 bg-gradient-to-r from-yellow-400 to-amber-500 text-white p-1.5 sm:p-2 rounded-full shadow-lg border-2 border-white">
                   <Star className="h-4 w-4 sm:h-5 sm:w-5 fill-current" />
                 </div>
               )}
            </div>
          </div>

          {/* Product Info */}
          <div className="md:w-1/2 p-5 sm:p-10 flex flex-col">
            <div className="mb-3 sm:mb-4">
              <span className="bg-blue-50 text-blue-600 text-[10px] sm:text-xs font-extrabold px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full uppercase tracking-widest">{product.category}</span>
            </div>
            
            <h1 className="text-xl sm:text-4xl font-extrabold text-slate-900 mb-4 leading-tight tracking-tight">
              {product.name}
            </h1>
            
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 p-4 sm:p-5 rounded-xl sm:rounded-2xl mb-6 sm:mb-8 flex items-center justify-between border border-blue-100/50">
               <div>
                 <p className="text-xs sm:text-sm font-bold text-slate-500 mb-0.5 sm:mb-1">Harga SPESIAL</p>
                 <span className="text-2xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-500">
                   {formatRupiah(product.price)}
                 </span>
               </div>
               <div className="text-right bg-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl shadow-sm border border-slate-100">
                  <p className="text-[10px] sm:text-xs text-slate-500 font-bold mb-0.5 sm:mb-1">Stok Real-time</p>
                  <p className={`font-extrabold text-sm sm:text-lg ${product.stock > 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {product.stock > 0 ? `${product.stock} pcs` : 'Habis'}
                  </p>
               </div>
            </div>

            <div className="mb-6 sm:mb-8 flex-grow">
              <h3 className="text-xs sm:text-sm font-extrabold text-slate-800 mb-2 sm:mb-3 uppercase tracking-wider flex items-center">
                <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5 sm:mr-2 text-blue-500" /> Detail & Deskripsi
              </h3>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed whitespace-pre-line font-medium">
                {product.description}
              </p>
            </div>

            <div className="hidden sm:flex space-x-4 mt-auto">
              <button 
                onClick={() => onAddToCart(product)}
                className="flex-1 bg-white border-2 border-blue-500 text-blue-600 px-6 py-4 rounded-2xl font-extrabold hover:bg-blue-50 transition-colors flex items-center justify-center group"
                disabled={product.stock === 0}
              >
                <ShoppingCart className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />
                + Keranjang
              </button>
              <button 
                onClick={handleWhatsAppSingle}
                disabled={product.stock === 0}
                className={`flex-1 px-6 py-4 rounded-2xl font-extrabold flex items-center justify-center transition-all ${
                  product.stock === 0 
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                  : 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:shadow-lg hover:shadow-cyan-500/40 hover:-translate-y-1'
                }`}
              >
                <Zap className="h-5 w-5 mr-2 fill-current" />
                Order Cepat
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 w-full bg-white/95 backdrop-blur-lg border-t border-slate-200 p-3 sm:hidden flex space-x-3 z-40 pb-safe shadow-[0_-10px_40px_rgba(0,0,0,0.08)]">
        <button 
          onClick={() => onAddToCart(product)}
          className="w-1/4 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center border border-blue-100 active:scale-95 transition-transform"
          disabled={product.stock === 0}
        >
          <ShoppingCart className="h-5 w-5" />
        </button>
        <button 
          onClick={handleWhatsAppSingle}
          disabled={product.stock === 0}
          className={`w-3/4 py-3 rounded-xl font-extrabold flex items-center justify-center transition-all active:scale-95 text-sm ${
            product.stock === 0 
            ? 'bg-slate-200 text-slate-400' 
            : 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-cyan-500/30'
          }`}
        >
          <Zap className="h-4 w-4 mr-1.5 fill-current" />
          Order Cepat
        </button>
      </div>
    </div>
  );
}

function CartView({ cart, setCart, onBack, appId, db }) {
  const [isProcessing, setIsProcessing] = useState(false);

  const totalItem = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const updateQuantity = (id, delta) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = item.quantity + delta;
        if (newQty > item.stock) return item; 
        if (newQty < 1) return item; 
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const removeItem = (id) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsProcessing(true);
    
    try {
      const orderData = {
        items: cart,
        totalItem: totalItem,
        totalPrice: totalPrice,
        status: 'pending',
        createdAt: serverTimestamp()
      };
      
      const orderRef = await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'titipntb_orders'), orderData);

      let text = `Halo Admin TitipNTB! 🚀\nSaya mau checkout keranjang saya dengan ID: *${orderRef.id.slice(0,6).toUpperCase()}*\n\n*List Belanjaan:*\n`;
      cart.forEach((item, idx) => {
        text += `• ${item.name}\n   ${item.quantity} x ${formatRupiah(item.price)} = ${formatRupiah(item.price * item.quantity)}\n`;
      });
      text += `\n*TOTAL: ${formatRupiah(totalPrice)}*\n\nMinta info ongkir & nomor rekening ya min. Thanks! ✨`;

      setCart([]);
      window.open(`https://wa.me/6281913325890?text=${encodeURIComponent(text)}`, '_blank');
      onBack();

    } catch (error) {
      console.error("Error creating order:", error);
      alert("Gagal memproses pesanan, silakan coba lagi.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="pb-28 sm:pb-12 animate-in fade-in max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 min-h-[80vh]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-3 sm:gap-4">
        <button onClick={onBack} className="flex items-center text-slate-500 hover:text-blue-600 font-bold transition-colors bg-white px-4 py-2 sm:px-5 sm:py-2.5 rounded-full shadow-sm w-fit border border-slate-100 text-sm sm:text-base">
          <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5 mr-1" />
          <span>Lanjut Cari Barang</span>
        </button>
        <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Tas Belanja Kamu 🛒</h1>
      </div>

      {cart.length === 0 ? (
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-lg shadow-slate-200/50 border border-slate-100 p-8 sm:p-16 text-center flex flex-col items-center">
          <div className="bg-slate-50 w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center mb-4 sm:mb-6">
            <ShoppingCart className="h-8 w-8 sm:h-10 sm:w-10 text-slate-300" />
          </div>
          <h2 className="text-lg sm:text-2xl font-extrabold text-slate-800 mb-2 sm:mb-3">Yah, keranjangnya masih kosong!</h2>
          <p className="text-sm sm:text-base text-slate-500 mb-6 sm:mb-8 font-medium">Banyak banget loh produk hits NTB yang nunggu buat di-checkout.</p>
          <button onClick={onBack} className="bg-gradient-to-r from-blue-600 to-cyan-500 text-white px-6 py-3 sm:px-8 sm:py-3.5 rounded-full font-bold hover:shadow-lg hover:shadow-cyan-500/30 hover:-translate-y-1 transition-all text-sm sm:text-base">
            Hunting Sekarang
          </button>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-6 sm:gap-8">
          {/* Cart Items */}
          <div className="w-full lg:w-2/3 space-y-4 sm:space-y-5">
            {cart.map(item => (
              <div key={item.id} className="bg-white p-3 sm:p-5 rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 flex gap-3 sm:gap-5 items-center group">
                <img 
                  src={item.imageUrl} 
                  alt={item.name} 
                  className="w-20 h-20 sm:w-32 sm:h-32 object-cover rounded-xl sm:rounded-2xl border border-slate-100 shadow-sm" 
                  onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/200x200/f8fafc/94a3b8?text=No+Img'; }}
                />
                <div className="flex-1 flex flex-col justify-between h-full py-1">
                  <div className="flex justify-between items-start">
                    <h3 className="text-sm sm:text-lg font-extrabold text-slate-800 line-clamp-2 pr-2 sm:pr-4">{item.name}</h3>
                    <button onClick={() => removeItem(item.id)} className="text-slate-300 hover:text-red-500 transition-colors bg-slate-50 hover:bg-red-50 p-1.5 sm:p-2 rounded-full">
                      <Trash2 className="h-4 w-4 sm:h-5 sm:w-5" />
                    </button>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between mt-2 sm:mt-4 gap-2 sm:gap-3">
                    <span className="font-extrabold text-base sm:text-xl text-blue-600">{formatRupiah(item.price)}</span>
                    <div className="flex items-center border-2 border-slate-100 rounded-full bg-slate-50 p-0.5 sm:p-1 w-fit">
                      <button onClick={() => updateQuantity(item.id, -1)} className="p-1 sm:p-1.5 text-slate-500 hover:text-blue-600 hover:bg-white rounded-full transition-all" disabled={item.quantity <= 1}>
                        <Minus className="h-3 w-3 sm:h-4 sm:w-4 font-bold" />
                      </button>
                      <span className="px-2 sm:px-4 text-xs sm:text-sm font-extrabold text-slate-800 w-8 sm:w-10 text-center">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.id, 1)} className="p-1 sm:p-1.5 text-slate-500 hover:text-blue-600 hover:bg-white rounded-full transition-all" disabled={item.quantity >= item.stock}>
                        <Plus className="h-3 w-3 sm:h-4 sm:w-4 font-bold" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Cart Summary */}
          <div className="w-full lg:w-1/3">
            <div className="bg-white p-5 sm:p-8 rounded-2xl sm:rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 sticky top-24">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 mb-4 sm:mb-6 border-b border-slate-100 pb-3 sm:pb-4 flex items-center">
                <FileText className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-blue-500" /> Ringkasan Order
              </h2>
              <div className="flex justify-between text-slate-500 mb-2 sm:mb-3 font-medium text-sm sm:text-base">
                <span>Total Item</span>
                <span className="text-slate-800 font-bold">{totalItem} pcs</span>
              </div>
              <div className="flex justify-between text-slate-500 mb-4 sm:mb-6 font-medium text-sm sm:text-base">
                <span>Total Harga</span>
                <span className="text-slate-800 font-bold">{formatRupiah(totalPrice)}</span>
              </div>
              <div className="border-t border-slate-200 border-dashed pt-4 sm:pt-6 flex justify-between items-end mb-6 sm:mb-8">
                <span className="font-extrabold text-slate-800 text-sm sm:text-base">TOTAL</span>
                <span className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-500">{formatRupiah(totalPrice)}</span>
              </div>
              <button 
                onClick={handleCheckout}
                disabled={isProcessing}
                className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 text-white py-3 sm:py-4 rounded-xl sm:rounded-2xl font-extrabold hover:shadow-lg hover:shadow-cyan-500/40 hover:-translate-y-1 transition-all flex items-center justify-center disabled:opacity-70 disabled:hover:translate-y-0 text-sm sm:text-base"
              >
                {isProcessing ? (
                  <span className="animate-pulse">Loading...</span>
                ) : (
                  <>
                    <Zap className="h-4 w-4 sm:h-5 sm:w-5 mr-1.5 sm:mr-2 fill-current" /> Checkout Sekarang
                  </>
                )}
              </button>
              <p className="text-center text-[10px] sm:text-xs text-slate-400 mt-3 sm:mt-4 font-medium flex items-center justify-center">
                <Clock className="h-3 w-3 mr-1" /> Proses cepat via WhatsApp
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// ADMIN VIEWS & COMPONENTS
// ============================================================================

function AdminLoginView({ onLogin, onBack }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (password === 'admin123') {
      onLogin();
    } else {
      setError(true);
    }
  };

  return (
    <div className="min-h-[80vh] bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-64 h-64 sm:w-96 sm:h-96 bg-blue-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
      <div className="absolute top-[-10%] right-[-10%] w-64 h-64 sm:w-96 sm:h-96 bg-cyan-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex justify-center mb-4 sm:mb-6">
          <div className="bg-gradient-to-br from-blue-500 to-cyan-400 p-3 sm:p-4 rounded-xl sm:rounded-2xl shadow-lg shadow-blue-500/30">
            <Settings className="h-8 w-8 sm:h-10 sm:w-10 text-white" />
          </div>
        </div>
        <h2 className="text-center text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Admin TitipNTB
        </h2>
        <p className="mt-2 text-center text-xs sm:text-sm text-slate-500 font-medium">
          Pass demo: <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">admin123</span>
        </p>
      </div>

      <div className="mt-6 sm:mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-white/80 backdrop-blur-xl py-6 px-4 sm:py-8 shadow-xl sm:shadow-2xl shadow-slate-200/50 rounded-2xl sm:rounded-3xl sm:px-10 border border-white">
          <form className="space-y-5 sm:space-y-6" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1.5 sm:mb-2">Password Akses</label>
              <div className="mt-1">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(false); }}
                  className={`appearance-none block w-full px-4 py-3 sm:px-5 sm:py-3.5 border ${error ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-slate-50'} rounded-xl sm:rounded-2xl shadow-sm placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white text-sm font-medium transition-all`}
                  placeholder="Ketik password admin..."
                />
              </div>
              {error && <p className="mt-2 text-xs sm:text-sm text-red-500 font-bold flex items-center"><AlertCircle className="h-3 w-3 sm:h-4 sm:w-4 mr-1"/> Password salah boss!</p>}
            </div>

            <div>
              <button
                type="submit"
                className="w-full flex justify-center py-3 sm:py-3.5 px-4 rounded-xl sm:rounded-2xl shadow-lg shadow-blue-500/30 text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all hover:-translate-y-0.5"
              >
                Masuk Dashboard
              </button>
            </div>
          </form>
          
          <div className="mt-6 sm:mt-8 flex justify-center">
             <button onClick={onBack} className="text-xs sm:text-sm font-bold text-slate-500 hover:text-blue-600 transition-colors flex items-center">
               <ChevronLeft className="h-4 w-4 mr-1" /> Balik ke Halaman Utama
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminDashboardView({ products, orders, categories, onLogout, appId, db }) {
  const [activeTab, setActiveTab] = useState('produk'); 
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const totalProducts = products.length;
  const outOfStock = products.filter(p => p.stock === 0).length;
  const totalOrders = orders.length;

  const handleEdit = (product) => {
    setEditingProduct(product);
    setIsModalOpen(true);
  };

  const handleAddNew = () => {
    setEditingProduct(null);
    setIsModalOpen(true);
  };

  const handleDeleteProduct = async (id) => {
    if (window.confirm('Yakin mau hapus produk ini? Gak bisa di-undo lho!')) {
      try {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'titipntb_products', id));
      } catch (error) {
        console.error("Error deleting document: ", error);
        alert("Gagal menghapus produk");
      }
    }
  };

  const markOrderDone = async (id) => {
    if(window.confirm('Tandai pesanan ini beres?')) {
      try {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'titipntb_orders', id), {
           status: 'completed'
        });
      } catch (error) {
        console.error("Error updating order: ", error);
      }
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 animate-in fade-in duration-300 flex flex-col md:flex-row">
      {/* Admin Sidebar */}
      <div className="w-full md:w-72 bg-white shadow-xl shadow-slate-200/50 md:min-h-screen flex flex-col z-10 relative border-b md:border-r border-slate-100">
        <div className="p-4 sm:p-8 border-b border-slate-100 flex items-center">
          <div className="bg-blue-50 p-1.5 sm:p-2 rounded-xl mr-2.5 sm:mr-3">
            <Settings className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600" />
          </div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">Admin Area</h2>
        </div>
        <div className="p-6 flex-grow hidden md:block">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 px-4">Menu Utama</p>
          <ul className="space-y-2">
            <li>
              <button 
                onClick={() => setActiveTab('produk')}
                className={`w-full flex items-center px-4 py-3.5 rounded-2xl font-bold transition-all ${activeTab === 'produk' ? 'bg-blue-50 text-blue-600 shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
              >
                <Grid className="h-5 w-5 mr-3" /> Katalog Produk
              </button>
            </li>
            <li>
              <button 
                onClick={() => setActiveTab('pesanan')}
                className={`w-full flex items-center px-4 py-3.5 rounded-2xl font-bold transition-all ${activeTab === 'pesanan' ? 'bg-blue-50 text-blue-600 shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
              >
                <FileText className="h-5 w-5 mr-3" /> List Pesanan
                {orders.filter(o => o.status === 'pending').length > 0 && (
                   <span className="ml-auto bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full shadow-sm animate-pulse">NEW</span>
                )}
              </button>
            </li>
          </ul>
        </div>
        <div className="p-6 border-t border-slate-100 hidden md:block">
           <button 
             onClick={onLogout}
             className="w-full flex items-center justify-center text-slate-500 font-bold hover:text-red-600 hover:bg-red-50 px-4 py-3.5 rounded-2xl transition-colors"
           >
             <LogOut className="h-5 w-5 mr-2" /> Logout
           </button>
        </div>

        {/* Mobile Navbar for Admin */}
        <div className="flex md:hidden overflow-x-auto bg-white px-3 py-3 scrollbar-hide space-x-2">
           <button onClick={() => setActiveTab('produk')} className={`flex items-center whitespace-nowrap px-4 py-2 rounded-full font-bold text-xs sm:text-sm ${activeTab === 'produk' ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'text-slate-500 border border-slate-100'}`}><Grid className="h-3.5 w-3.5 mr-1.5" /> Produk</button>
           <button onClick={() => setActiveTab('pesanan')} className={`flex items-center whitespace-nowrap px-4 py-2 rounded-full font-bold text-xs sm:text-sm ${activeTab === 'pesanan' ? 'bg-blue-50 text-blue-600 border border-blue-100' : 'text-slate-500 border border-slate-100'}`}>
              <FileText className="h-3.5 w-3.5 mr-1.5" /> Pesanan
              {orders.filter(o => o.status === 'pending').length > 0 && (
                 <span className="ml-1.5 bg-red-500 text-white text-[9px] px-1.5 py-0.5 rounded-full">NEW</span>
              )}
           </button>
           <button onClick={onLogout} className="flex items-center whitespace-nowrap px-4 py-2 rounded-full font-bold text-xs sm:text-sm text-red-500 bg-red-50 border border-red-100"><LogOut className="h-3.5 w-3.5 mr-1.5" /> Logout</button>
        </div>
      </div>

      {/* Main Admin Content */}
      <div className="flex-1 p-4 md:p-10 md:h-screen md:overflow-y-auto">
        <div className="mb-6 sm:mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Manajemen {activeTab === 'produk' ? 'Produk' : 'Pesanan'}</h1>
            <p className="text-slate-500 text-xs sm:text-base mt-1 sm:mt-2 font-medium">
              {activeTab === 'produk' ? 'Atur dan update katalog produk jualanmu di sini.' : 'Pantau orderan masuk biar pelanggan makin puas.'}
            </p>
          </div>
          {activeTab === 'produk' && (
            <button 
              onClick={handleAddNew}
              className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 sm:px-6 sm:py-3.5 rounded-full font-bold flex items-center justify-center shadow-lg transition-transform hover:-translate-y-0.5 w-full sm:w-auto text-sm sm:text-base"
            >
              <Plus className="h-4 w-4 sm:h-5 sm:w-5 mr-1.5 sm:mr-2" /> Item Baru
            </button>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-6 mb-6 sm:mb-10">
          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center">
            <div className="bg-blue-50 p-2 sm:p-4 rounded-xl sm:rounded-2xl mb-2 sm:mb-0 sm:mr-5 text-blue-600">
              <Package className="h-5 w-5 sm:h-7 sm:w-7" />
            </div>
            <div>
              <p className="text-[10px] sm:text-sm text-slate-400 font-bold uppercase tracking-wider mb-0.5 sm:mb-1">Total Item</p>
              <p className="text-xl sm:text-3xl font-black text-slate-800">{totalProducts}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center">
            <div className="bg-cyan-50 p-2 sm:p-4 rounded-xl sm:rounded-2xl mb-2 sm:mb-0 sm:mr-5 text-cyan-600">
              <ShoppingCart className="h-5 w-5 sm:h-7 sm:w-7" />
            </div>
            <div>
              <p className="text-[10px] sm:text-sm text-slate-400 font-bold uppercase tracking-wider mb-0.5 sm:mb-1">Total Order</p>
              <p className="text-xl sm:text-3xl font-black text-slate-800">{totalOrders}</p>
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 p-4 sm:p-6 flex flex-row items-center sm:items-center">
            <div className="bg-red-50 p-2 sm:p-4 rounded-xl sm:rounded-2xl mr-4 sm:mr-5 text-red-500">
              <AlertCircle className="h-5 w-5 sm:h-7 sm:w-7" />
            </div>
            <div>
              <p className="text-[10px] sm:text-sm text-slate-400 font-bold uppercase tracking-wider mb-0.5 sm:mb-1">Stok Habis</p>
              <p className="text-xl sm:text-3xl font-black text-slate-800">{outOfStock}</p>
            </div>
          </div>
        </div>

        {/* Content Tabs */}
        {activeTab === 'produk' ? (
          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-slate-50/50">
                  <tr>
                    <th className="px-4 sm:px-6 py-4 sm:py-5 text-left text-[10px] sm:text-xs font-extrabold text-slate-400 uppercase tracking-widest">Produk</th>
                    <th className="px-4 sm:px-6 py-4 sm:py-5 text-left text-[10px] sm:text-xs font-extrabold text-slate-400 uppercase tracking-widest">Harga</th>
                    <th className="px-4 sm:px-6 py-4 sm:py-5 text-left text-[10px] sm:text-xs font-extrabold text-slate-400 uppercase tracking-widest">Stok</th>
                    <th className="px-4 sm:px-6 py-4 sm:py-5 text-left text-[10px] sm:text-xs font-extrabold text-slate-400 uppercase tracking-widest">Kategori</th>
                    <th className="px-4 sm:px-6 py-4 sm:py-5 text-right text-[10px] sm:text-xs font-extrabold text-slate-400 uppercase tracking-widest">Aksi</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-50">
                  {products.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-6 py-12 text-center text-sm sm:text-base text-slate-500 font-bold">
                        Daftar produk masih kosong nih.
                      </td>
                    </tr>
                  ) : (
                    products.map((product) => (
                      <tr key={product.id} className="hover:bg-slate-50/80 transition-colors group">
                        <td className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="h-10 w-10 sm:h-14 sm:w-14 flex-shrink-0">
                              <img 
                                className="h-10 w-10 sm:h-14 sm:w-14 rounded-xl sm:rounded-2xl object-cover border border-slate-100 shadow-sm group-hover:shadow-md transition-shadow" 
                                src={product.imageUrl} 
                                alt="" 
                                onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/100x100/f8fafc/94a3b8?text=No+Img'; }}
                              />
                            </div>
                            <div className="ml-3 sm:ml-5 flex flex-col justify-center">
                              <div className="text-xs sm:text-sm font-extrabold text-slate-800 w-32 sm:w-48 truncate flex items-center">
                                {product.name}
                                {product.isFeatured && <Star className="h-3 w-3 sm:h-4 sm:w-4 text-yellow-400 fill-current ml-1.5 sm:ml-2 flex-shrink-0" title="Produk Unggulan" />}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm font-bold text-slate-600">
                          {formatRupiah(product.price)}
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 sm:px-3 sm:py-1.5 inline-flex text-[10px] sm:text-xs font-extrabold rounded-md sm:rounded-lg ${product.stock > 0 ? 'bg-green-50 text-green-600 border border-green-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
                            {product.stock} pcs
                          </span>
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-slate-500 font-bold">
                          {product.category}
                        </td>
                        <td className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-right text-xs sm:text-sm font-medium">
                          <button onClick={() => handleEdit(product)} className="text-blue-500 hover:text-white hover:bg-blue-500 bg-blue-50 p-2 sm:p-2.5 rounded-lg sm:rounded-xl transition-all mr-1.5 sm:mr-2">
                            <Edit className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          </button>
                          <button onClick={() => handleDeleteProduct(product.id)} className="text-red-500 hover:text-white hover:bg-red-500 bg-red-50 p-2 sm:p-2.5 rounded-lg sm:rounded-xl transition-all">
                            <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-slate-50/50">
                  <tr>
                    <th className="px-4 sm:px-6 py-4 sm:py-5 text-left text-[10px] sm:text-xs font-extrabold text-slate-400 uppercase tracking-widest">Order ID</th>
                    <th className="px-4 sm:px-6 py-4 sm:py-5 text-left text-[10px] sm:text-xs font-extrabold text-slate-400 uppercase tracking-widest">Waktu</th>
                    <th className="px-4 sm:px-6 py-4 sm:py-5 text-left text-[10px] sm:text-xs font-extrabold text-slate-400 uppercase tracking-widest">Rincian</th>
                    <th className="px-4 sm:px-6 py-4 sm:py-5 text-left text-[10px] sm:text-xs font-extrabold text-slate-400 uppercase tracking-widest">Total</th>
                    <th className="px-4 sm:px-6 py-4 sm:py-5 text-left text-[10px] sm:text-xs font-extrabold text-slate-400 uppercase tracking-widest">Status</th>
                    <th className="px-4 sm:px-6 py-4 sm:py-5 text-right text-[10px] sm:text-xs font-extrabold text-slate-400 uppercase tracking-widest">Aksi</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-50">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-6 py-12 text-center text-sm sm:text-base text-slate-500 font-bold">
                        Belum ada pesanan masuk.
                      </td>
                    </tr>
                  ) : (
                    orders.map((order) => {
                      const dateStr = order.createdAt?.toDate ? order.createdAt.toDate().toLocaleString('id-ID') : 'Baru saja';
                      return (
                        <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm font-black text-slate-800">
                            #{order.id.slice(0,6).toUpperCase()}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-[10px] sm:text-xs font-bold text-slate-500">
                            {dateStr}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-slate-600 max-w-[150px] sm:max-w-xs truncate">
                            {order.items?.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-xs sm:text-sm font-black text-blue-600">
                            {formatRupiah(order.totalPrice)}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap">
                            {order.status === 'completed' ? (
                              <span className="px-2 py-1 sm:px-3 sm:py-1.5 inline-flex text-[10px] sm:text-xs font-extrabold rounded-md sm:rounded-lg bg-green-50 text-green-600 border border-green-100 items-center">
                                <CheckCircle className="h-3 w-3 sm:h-3.5 sm:w-3.5 mr-1 sm:mr-1.5" /> Beres
                              </span>
                            ) : (
                              <span className="px-2 py-1 sm:px-3 sm:py-1.5 inline-flex text-[10px] sm:text-xs font-extrabold rounded-md sm:rounded-lg bg-yellow-50 text-yellow-600 border border-yellow-100 items-center">
                                <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5 mr-1 sm:mr-1.5" /> Menunggu
                              </span>
                            )}
                          </td>
                          <td className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-right text-xs sm:text-sm font-medium">
                            {order.status !== 'completed' && (
                              <button onClick={() => markOrderDone(order.id)} className="text-green-500 hover:text-white hover:bg-green-500 bg-green-50 p-2 sm:p-2.5 rounded-lg sm:rounded-xl transition-all border border-green-100 hover:border-transparent" title="Tandai Selesai">
                                <CheckCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Product Form Modal */}
      {isModalOpen && (
        <ProductModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          product={editingProduct} 
          categories={categories}
          appId={appId}
          db={db}
        />
      )}
    </div>
  );
}

function ProductModal({ isOpen, onClose, product, categories, appId, db }) {
  const [formData, setFormData] = useState({
    name: product?.name || '',
    price: product?.price || '',
    stock: product?.stock || '',
    category: product?.category || '',
    description: product?.description || '',
    imageUrl: product?.imageUrl || '',
    isFeatured: product?.isFeatured || false
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const productData = {
        name: formData.name,
        price: Number(formData.price),
        stock: Number(formData.stock),
        category: formData.category || 'Lainnya',
        description: formData.description,
        imageUrl: formData.imageUrl || 'https://via.placeholder.com/500x500?text=No+Image',
        isFeatured: formData.isFeatured
      };

      if (product?.id) {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'titipntb_products', product.id), productData);
      } else {
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'titipntb_products'), {
          ...productData,
          createdAt: serverTimestamp()
        });
      }
      onClose();
    } catch (error) {
      console.error("Error saving product: ", error);
      alert("Waduh, gagal simpan produk. Coba lagi ya.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div className="flex items-center justify-center min-h-screen p-4 text-center sm:p-0">
        
        <div className="fixed inset-0 bg-slate-900/40 transition-opacity backdrop-blur-sm" onClick={onClose} aria-hidden="true"></div>

        <div className="inline-block align-bottom bg-white rounded-2xl sm:rounded-3xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg w-full animate-in zoom-in-95 duration-200 border border-slate-100">
          <div className="bg-white px-5 sm:px-6 pt-5 sm:pt-6 pb-5 sm:pb-6 sm:p-8">
            <div className="flex justify-between items-center mb-5 sm:mb-6">
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight" id="modal-title">
                {product ? 'Edit Item' : 'Tambah Item Baru'}
              </h3>
              <button onClick={onClose} className="text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 p-2 sm:p-2.5 rounded-full transition-colors">
                <X className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="space-y-4 sm:space-y-5">
                <div>
                  <label className="block text-xs sm:text-sm font-extrabold text-slate-700 mb-1 sm:mb-1.5">Nama Produk</label>
                  <input type="text" name="name" required value={formData.name} onChange={handleChange}
                    className="block w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-2.5 sm:py-3 px-3 sm:px-4 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white text-xs sm:text-sm font-bold transition-all" />
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-700 mb-1 sm:mb-1.5">Harga (Rp)</label>
                    <input type="number" name="price" required min="0" value={formData.price} onChange={handleChange}
                      className="block w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-2.5 sm:py-3 px-3 sm:px-4 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white text-xs sm:text-sm font-bold transition-all" />
                  </div>
                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-700 mb-1 sm:mb-1.5">Stok</label>
                    <input type="number" name="stock" required min="0" value={formData.stock} onChange={handleChange}
                      className="block w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-2.5 sm:py-3 px-3 sm:px-4 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white text-xs sm:text-sm font-bold transition-all" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs sm:text-sm font-extrabold text-slate-700 mb-1 sm:mb-1.5">Kategori</label>
                  <input type="text" name="category" required list="category-options" value={formData.category} onChange={handleChange}
                    className="block w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-2.5 sm:py-3 px-3 sm:px-4 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white text-xs sm:text-sm font-bold transition-all"
                    placeholder="Ketik atau pilih kategori..." />
                  <datalist id="category-options">
                    {categories.map(c => <option key={c} value={c} />)}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs sm:text-sm font-extrabold text-slate-700 mb-1 sm:mb-1.5">Deskripsi Lengkap</label>
                  <textarea name="description" rows="3" required value={formData.description} onChange={handleChange}
                    className="block w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-2.5 sm:py-3 px-3 sm:px-4 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white text-xs sm:text-sm font-medium transition-all resize-none"></textarea>
                </div>

                <div>
                  <label className="block text-xs sm:text-sm font-extrabold text-slate-700 flex items-center mb-1 sm:mb-1.5">
                    <ImageIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 sm:mr-1.5 text-slate-400"/> URL Gambar Asli
                  </label>
                  <input type="url" name="imageUrl" placeholder="https://..." value={formData.imageUrl} onChange={handleChange}
                    className="block w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl py-2.5 sm:py-3 px-3 sm:px-4 focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white text-xs sm:text-sm font-medium transition-all" />
                  <p className="mt-1.5 sm:mt-2 text-[10px] sm:text-xs text-slate-400 font-bold">Paste direct link gambar (misal dari Unsplash / Imgur).</p>
                </div>

                <div className="flex items-center pt-2 sm:pt-3 bg-blue-50/50 p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-blue-100">
                  <input type="checkbox" name="isFeatured" id="isFeatured" checked={formData.isFeatured} onChange={handleChange}
                    className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600 focus:ring-blue-500 border-slate-300 rounded sm:rounded-md cursor-pointer transition-all" />
                  <label htmlFor="isFeatured" className="ml-2.5 sm:ml-3 block text-xs sm:text-sm text-slate-800 font-extrabold cursor-pointer">
                    Highlight! Tampilkan di Slider Beranda
                  </label>
                </div>
              </div>

              <div className="mt-6 sm:mt-8 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3">
                <button type="button" onClick={onClose}
                  className="w-full sm:w-auto px-5 py-3 sm:px-6 sm:py-3.5 bg-white border border-slate-200 text-slate-700 font-extrabold rounded-full hover:bg-slate-50 transition-colors text-sm sm:text-base">
                  Gak Jadi
                </button>
                <button type="submit" disabled={isSaving}
                  className="w-full sm:w-auto px-6 py-3 sm:px-8 sm:py-3.5 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-extrabold rounded-full shadow-lg shadow-blue-500/30 hover:-translate-y-0.5 transition-all disabled:opacity-70 disabled:hover:translate-y-0 text-sm sm:text-base">
                  {isSaving ? 'Menyimpan...' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

function Footer({ setCurrentView }) {
  return (
    <footer className="bg-[#0B1120] text-slate-400 pt-6 sm:pt-8 pb-24 sm:pb-8 mt-12 sm:mt-16 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6 text-xs sm:text-sm">
          
          {/* Brand & Copyright */}
          <div className="flex items-center order-3 md:order-1 mt-2 md:mt-0">
            <div className="bg-gradient-to-br from-blue-500 to-cyan-400 p-1 sm:p-1.5 rounded-lg mr-2 sm:mr-3">
               <Zap className="h-3 w-3 sm:h-4 sm:w-4 text-white" />
            </div>
            <span className="font-black text-white tracking-tight mr-2 sm:mr-3 text-base sm:text-lg">TitipNTB</span>
            <span className="hidden md:inline-block border-l border-slate-700 pl-3 sm:pl-4 font-medium">&copy; {new Date().getFullYear()} All Rights Reserved.</span>
          </div>

          {/* Tautan Cepat */}
          <div className="flex space-x-4 sm:space-x-6 order-1 md:order-2 font-bold">
            <button onClick={() => { setCurrentView('home'); window.scrollTo(0,0); }} className="hover:text-cyan-400 transition-colors">Beranda</button>
            <button onClick={() => { setCurrentView('about'); window.scrollTo(0,0); }} className="hover:text-cyan-400 transition-colors">Vibe Kami</button>
            <button onClick={() => { setCurrentView('cart'); window.scrollTo(0,0); }} className="hover:text-cyan-400 transition-colors">Tas Belanja</button>
          </div>

          {/* Kontak & Sosial Media */}
          <div className="flex items-center space-x-4 sm:space-x-5 order-2 md:order-3">
            <a href="#" className="hover:text-cyan-400 transition-colors hover:scale-110 transform" title="Instagram"><Instagram className="h-4 w-4 sm:h-5 sm:w-5" /></a>
            <a href="#" className="hover:text-cyan-400 transition-colors hover:scale-110 transform" title="Facebook"><Facebook className="h-4 w-4 sm:h-5 sm:w-5" /></a>
            <div className="h-3 sm:h-4 w-px bg-slate-700 hidden sm:block"></div>
            <a href="mailto:halo@titipntb.com" className="hover:text-cyan-400 transition-colors flex items-center font-bold" title="Email">
              <Mail className="h-4 w-4 sm:h-5 sm:w-5 sm:mr-2 mr-1.5" />
              <span className="hidden sm:inline-block">halo@titipntb.com</span>
            </a>
          </div>

          {/* Mobile Copyright */}
          <div className="md:hidden order-4 text-[10px] mt-1 text-slate-600 font-bold">
            &copy; {new Date().getFullYear()} TitipNTB.
          </div>
          
        </div>
      </div>
    </footer>
  );
}