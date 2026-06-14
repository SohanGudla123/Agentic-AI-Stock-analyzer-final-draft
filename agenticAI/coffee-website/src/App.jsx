import { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Coffee, ShoppingBag, X, Moon, Sun, Star } from 'lucide-react';
import { collection, getDocs, addDoc, doc, onSnapshot, setDoc, getDoc } from 'firebase/firestore';
import { db, auth } from './firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import emailjs from '@emailjs/browser';
import './index.css';
import Admin from './Admin';
import About from './About';

// Mock data to use if Firebase is not yet configured or fails
const MOCK_COFFEE_DATA = [
  { id: '1', name: 'Caramel Macchiato', description: 'Freshly roasted espresso with vanilla syrup and caramel drizzle.', price: 4.50, category: 'Hot Drinks' },
  { id: '2', name: 'Vanilla Latte', description: 'Smooth espresso with steamed milk and sweet vanilla flavor.', price: 4.00, category: 'Hot Drinks' },
  { id: '3', name: 'Iced Americano', description: 'Chilled water over perfectly extracted espresso shots.', price: 3.50, category: 'Iced Coffees' },
  { id: '4', name: 'Mocha Frappuccino', description: 'Blended ice, milk, espresso and rich chocolate syrup.', price: 5.00, category: 'Iced Coffees' },
  { id: '5', name: 'Matcha Green Tea', description: 'Premium Japanese matcha blended with creamy milk.', price: 4.75, category: 'Hot Drinks' },
  { id: '6', name: 'Cold Brew', description: 'Slow-steeped cold brew coffee, smooth and bold.', price: 3.75, category: 'Iced Coffees' },
  { id: '7', name: 'Strawberry Lemonade', description: 'Refreshing iced lemonade with real strawberry purée.', price: 3.25, category: 'Cold Drinks' },
  { id: '8', name: 'Mango Smoothie', description: 'Tropical mango blended with yogurt and ice.', price: 4.50, category: 'Cold Drinks' },
  { id: '9', name: 'Red Velvet Cake', description: 'Classic red velvet layered with rich cream cheese frosting.', price: 5.50, category: 'Cakes' },
  { id: '10', name: 'Chocolate Fudge Brownie', description: 'Decadent chocolate brownie served warm.', price: 4.25, category: 'Cakes' }
];

function CustomizationModal({ product, onClose, onConfirm }) {
  const isCake = product.category === 'Cakes';
  
  const [size, setSize] = useState('Medium');
  const [milk, setMilk] = useState('Whole Milk');
  const [sweetness, setSweetness] = useState('Regular');
  const [extras, setExtras] = useState([]);
  
  const [serving, setServing] = useState('Warm');
  const [cakeExtra, setCakeExtra] = useState('As is');

  let finalPrice = parseFloat(product.price || 0);

  if (isCake) {
    if (cakeExtra === 'With Vanilla Ice Cream') finalPrice += 1.50;
  } else {
    if (size === 'Medium') finalPrice += 0.50;
    if (size === 'Large') finalPrice += 1.00;
    if (milk === 'Oat Milk' || milk === 'Almond Milk') finalPrice += 0.50;
    if (milk === 'Soy Milk') finalPrice += 0.25;
    if (extras.includes('Extra Shot')) finalPrice += 0.95;
    if (extras.includes('Whipped Cream')) finalPrice += 0.50;
    if (extras.includes('Caramel Drizzle')) finalPrice += 0.30;
  }

  const handleToggleExtra = (extraName) => {
    setExtras(prev => 
      prev.includes(extraName) 
        ? prev.filter(e => e !== extraName) 
        : [...prev, extraName]
    );
  };

  const handleConfirm = () => {
    const customDetails = isCake 
      ? { serving, cakeExtra }
      : { size, milk, sweetness, extras };
    onConfirm(product, customDetails, finalPrice);
  };

  return (
    <div className="custom-modal-overlay" onClick={onClose}>
      <div className="custom-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="custom-modal-header">
          <h3>Customize Order</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.5rem', color: 'var(--text-color)' }}>&times;</button>
        </div>
        
        <div className="custom-modal-body">
          <div className="custom-product-summary">
            {product.imageUrl ? (
              <img src={product.imageUrl} alt={product.name} />
            ) : (
              <div style={{ width: '80px', height: '80px', borderRadius: '12px', backgroundColor: 'var(--secondary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-color)' }}>
                <Coffee size={32} />
              </div>
            )}
            <div className="custom-product-summary-info">
              <h4>{product.name}</h4>
              <p>{product.description}</p>
            </div>
          </div>

          {isCake ? (
            <>
              <div className="option-group">
                <span className="option-title">Serving Style</span>
                <div className="option-chips">
                  {['Warm', 'Chilled'].map(opt => (
                    <button 
                      key={opt}
                      className={`option-chip ${serving === opt ? 'active' : ''}`}
                      onClick={() => setServing(opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="option-group">
                <span className="option-title">Add-ons</span>
                <div className="option-chips">
                  {['As is', 'With Vanilla Ice Cream (+$1.50)'].map(opt => {
                    const label = opt.split(' (')[0];
                    return (
                      <button 
                        key={opt}
                        className={`option-chip ${cakeExtra === label ? 'active' : ''}`}
                        onClick={() => setCakeExtra(label)}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="option-group">
                <span className="option-title">Size</span>
                <div className="option-chips">
                  {['Small', 'Medium (+$0.50)', 'Large (+$1.00)'].map(opt => {
                    const label = opt.split(' (')[0];
                    return (
                      <button 
                        key={opt}
                        className={`option-chip ${size === label ? 'active' : ''}`}
                        onClick={() => setSize(label)}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="option-group">
                <span className="option-title">Milk Choice</span>
                <div className="option-chips">
                  {['Whole Milk', 'Oat Milk (+$0.50)', 'Almond Milk (+$0.50)', 'Soy Milk (+$0.25)'].map(opt => {
                    const label = opt.split(' (')[0];
                    return (
                      <button 
                        key={opt}
                        className={`option-chip ${milk === label ? 'active' : ''}`}
                        onClick={() => setMilk(label)}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="option-group">
                <span className="option-title">Sweetness Level</span>
                <div className="option-chips">
                  {['Unsweetened', 'Semi-sweet', 'Regular', 'Extra Sweet'].map(opt => (
                    <button 
                      key={opt}
                      className={`option-chip ${sweetness === opt ? 'active' : ''}`}
                      onClick={() => setSweetness(opt)}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="option-group">
                <span className="option-title">Extras</span>
                <div className="option-chips">
                  {[
                    { id: 'Extra Shot', label: 'Extra Espresso Shot (+$0.95)' },
                    { id: 'Whipped Cream', label: 'Whipped Cream (+$0.50)' },
                    { id: 'Caramel Drizzle', label: 'Caramel Drizzle (+$0.30)' }
                  ].map(opt => (
                    <button 
                      key={opt.id}
                      className={`option-chip ${extras.includes(opt.id) ? 'active' : ''}`}
                      onClick={() => handleToggleExtra(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="custom-modal-footer">
          <div className="custom-live-price">
            <span>Total Price</span>
            <span>${finalPrice.toFixed(2)}</span>
          </div>
          <button className="btn btn-primary" onClick={handleConfirm} style={{ padding: '0.8rem 2rem', borderRadius: '30px' }}>
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
}

function Home({ addToCart, storeSettings = { isOpen: true, closeMessage: '' } }) {
  const [coffees, setCoffees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');

  // Category 1: Search & Sorting States
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default');

  // Category 1: Customization Modal State
  const [customizingProduct, setCustomizingProduct] = useState(null);

  const [reviews, setReviews] = useState([]);
  const [newReviewName, setNewReviewName] = useState('');
  const [newReviewText, setNewReviewText] = useState('');
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [reviewStatus, setReviewStatus] = useState('');

  const categories = ['All', 'Hot Drinks', 'Iced Coffees', 'Cold Drinks', 'Cakes'];

  useEffect(() => {
    const fetchCoffees = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "coffees"));
        const coffeeList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        if (coffeeList.length > 0) {
          setCoffees(coffeeList);
        } else {
          setCoffees(MOCK_COFFEE_DATA);
        }
      } catch (error) {
        console.warn("Firebase error fetching data. Using mock data instead.", error);
        setCoffees(MOCK_COFFEE_DATA);
      } finally {
        setLoading(false);
      }
    };

    const fetchReviews = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "reviews"));
        const reviewList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        reviewList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setReviews(reviewList);
      } catch (error) {
        console.error("Error fetching reviews", error);
      }
    };

    fetchCoffees();
    fetchReviews();
  }, []);

  // Filter by category AND search query
  const searchedCoffees = coffees.filter(c => {
    const categoryMatch = activeCategory === 'All' || (c.category || 'Hot Drinks') === activeCategory;
    const searchMatch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        c.description.toLowerCase().includes(searchQuery.toLowerCase());
    return categoryMatch && searchMatch;
  });

  // Apply sorting
  const sortedCoffees = [...searchedCoffees];
  if (sortBy === 'price-low') {
    sortedCoffees.sort((a, b) => parseFloat(a.price || 0) - parseFloat(b.price || 0));
  } else if (sortBy === 'price-high') {
    sortedCoffees.sort((a, b) => parseFloat(b.price || 0) - parseFloat(a.price || 0));
  }

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewStatus('Submitting...');
    try {
      const reviewData = {
        name: newReviewName || 'Anonymous Coffee Lover',
        text: newReviewText,
        rating: newReviewRating,
        createdAt: new Date().toISOString()
      };
      const docRef = await addDoc(collection(db, "reviews"), reviewData);
      setReviews([{ id: docRef.id, ...reviewData }, ...reviews]);
      setNewReviewName('');
      setNewReviewText('');
      setNewReviewRating(5);
      setReviewStatus('Thank you for your feedback! ⭐');
      setTimeout(() => setReviewStatus(''), 4000);
    } catch (error) {
      console.error("Error submitting review:", error);
      setReviewStatus('Failed to submit review.');
    }
  };

  return (
    <>
      <header className="hero">
        <div className="hero-content">
          <h1 className="hero-title">Awaken Your Senses with Every Sip.</h1>
          <p className="hero-subtitle">
            Experience artisanal coffee crafted with passion, precision, and the finest beans sourced globally. Start your day the right way.
          </p>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button className="btn btn-primary" onClick={() => document.getElementById('menu').scrollIntoView({ behavior: 'smooth' })}>
              Order Now
            </button>
            <button className="btn" style={{ border: '2px solid var(--primary-color)', color: 'var(--primary-color)' }}>
              Explore Menu
            </button>
          </div>
        </div>
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
          <div style={{
            width: '350px',
            height: '350px',
            borderRadius: '50%',
            background: 'url(https://images.unsplash.com/photo-1497935586351-b67a49e012bf?auto=format&fit=crop&w=600&q=80) center/cover',
            boxShadow: '0 20px 40px rgba(140, 90, 60, 0.2)'
          }} />
        </div>
      </header>

      <section id="menu" className="menu-section">
        <h2 className="section-title">Our Signature Menu</h2>

        {!storeSettings.isOpen && (
          <div className="store-closed-banner">
            <div className="store-closed-banner-icon">⚠️</div>
            <div className="store-closed-banner-content">
              <h4>Ordering is Temporarily Offline</h4>
              <p>{storeSettings.closeMessage || 'Store is currently closed.'}</p>
            </div>
          </div>
        )}

        <div className="menu-controls">
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => { setActiveCategory(cat); setSearchQuery(''); }}
                className="btn"
                style={{
                  backgroundColor: activeCategory === cat ? 'var(--primary-color)' : 'transparent',
                  color: activeCategory === cat ? 'white' : 'var(--primary-color)',
                  border: '2px solid var(--primary-color)',
                  borderRadius: '30px',
                  padding: '0.5rem 1.5rem',
                  fontWeight: 'bold',
                  transition: 'all 0.3s ease'
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="menu-search-sort-bar">
            <div className="search-input-wrapper">
              <span className="search-icon-inside">🔍</span>
              <input
                type="text"
                placeholder="Search coffee, cakes, iced drinks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="sort-select-wrapper">
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="default">Sort by: Default</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>Loading our delicious menu...</div>
        ) : (
          <div className="menu-grid">
            {sortedCoffees.map(coffee => (
              <div key={coffee.id} className="menu-card">
                {coffee.imageUrl ? (
                  <img src={coffee.imageUrl} alt={coffee.name} style={{ width: '100%', height: '200px', objectFit: 'cover' }} />
                ) : (
                  <div className="menu-img-placeholder">
                    <Coffee size={48} />
                  </div>
                )}
                <div className="menu-info">
                  <h3 className="menu-name">{coffee.name}</h3>
                  <p className="menu-desc">{coffee.description}</p>
                  <div className="menu-footer">
                    <span className="menu-price">${typeof coffee.price === 'number' ? coffee.price.toFixed(2) : coffee.price}</span>
                    <button 
                      className="btn-add" 
                      onClick={() => setCustomizingProduct(coffee)}
                      disabled={!storeSettings.isOpen}
                    >
                      {storeSettings.isOpen ? 'Add to Cart' : 'Store Closed'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section id="reviews" style={{ padding: '5rem 5%', backgroundColor: 'var(--card-bg)' }}>
        <h2 className="section-title" style={{ marginBottom: '3rem' }}>What Our Customers Say</h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', marginBottom: '3rem' }}>
          {reviews.slice(0, 3).map(review => (
            <div key={review.id} style={{ padding: '2rem', backgroundColor: 'var(--bg-color)', borderRadius: '16px', boxShadow: 'var(--shadow)' }}>
              <div style={{ display: 'flex', gap: '0.2rem', color: '#f4a261', marginBottom: '1rem' }}>
                {[...Array(review.rating)].map((_, i) => <Star key={i} size={18} fill="currentColor" />)}
              </div>
              <p style={{ fontStyle: 'italic', marginBottom: '1rem', color: 'var(--text-color)' }}>"{review.text}"</p>
              <p style={{ fontWeight: 'bold', color: 'var(--primary-color)' }}>- {review.name}</p>
            </div>
          ))}
          {reviews.length === 0 && <p style={{ textAlign: 'center', gridColumn: '1 / -1', color: 'var(--light-text)' }}>No reviews yet. Be the first!</p>}
        </div>

        <div style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem', backgroundColor: 'var(--bg-color)', borderRadius: '16px', boxShadow: 'var(--shadow)' }}>
          <h3 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>Leave a Review</h3>
          <form onSubmit={handleSubmitReview} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <input
              type="text"
              placeholder="Your Name (optional)"
              value={newReviewName}
              onChange={(e) => setNewReviewName(e.target.value)}
              style={{ padding: '0.8rem', borderRadius: '8px', border: '1px solid #ccc', backgroundColor: 'var(--card-bg)', color: 'var(--text-color)' }}
            />
            <textarea
              placeholder="How was your coffee?"
              value={newReviewText}
              onChange={(e) => setNewReviewText(e.target.value)}
              required
              rows="3"
              style={{ padding: '0.8rem', borderRadius: '8px', border: '1px solid #ccc', backgroundColor: 'var(--card-bg)', color: 'var(--text-color)' }}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <label style={{ fontWeight: 'bold' }}>Rating:</label>
              <select
                value={newReviewRating}
                onChange={(e) => setNewReviewRating(Number(e.target.value))}
                style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #ccc', backgroundColor: 'var(--card-bg)', color: 'var(--text-color)' }}
              >
                <option value={5}>5 Stars ⭐⭐⭐⭐⭐</option>
                <option value={4}>4 Stars ⭐⭐⭐⭐</option>
                <option value={3}>3 Stars ⭐⭐⭐</option>
                <option value={2}>2 Stars ⭐⭐</option>
                <option value={1}>1 Star ⭐</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Submit Review</button>
            {reviewStatus && <p style={{ textAlign: 'center', color: 'var(--primary-color)', fontWeight: 'bold', marginTop: '0.5rem' }}>{reviewStatus}</p>}
          </form>
        </div>
      </section>

      {customizingProduct && (
        <CustomizationModal
          product={customizingProduct}
          onClose={() => setCustomizingProduct(null)}
          onConfirm={(product, customizations, finalPrice) => {
            addToCart(product, customizations, finalPrice);
            setCustomizingProduct(null);
          }}
        />
      )}
    </>
  );
}

function Loyalty({ customerUser, customerProfile }) {
  const [authTab, setAuthTab] = useState('signin'); // 'signin' or 'signup'
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [signUpName, setSignUpName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [copyStatus, setCopyStatus] = useState('Copy ID');

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    if (!customerUser) return;
    const fetchCustomerOrders = async () => {
      setLoadingOrders(true);
      try {
        const querySnapshot = await getDocs(collection(db, "orders"));
        const customerList = querySnapshot.docs
          .map(docRef => ({ id: docRef.id, ...docRef.data() }))
          .filter(o => o.customerEmail && o.customerEmail.trim().toLowerCase() === customerUser.email.trim().toLowerCase());
        
        customerList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setOrders(customerList);
      } catch (err) {
        console.error("Error fetching loyalty orders:", err);
      } finally {
        setLoadingOrders(false);
      }
    };
    fetchCustomerOrders();
  }, [customerUser]);

  const handleSignIn = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInWithEmailAndPassword(auth, emailInput, passwordInput);
    } catch (err) {
      console.error("Sign-in error:", err);
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setAuthError("Invalid email or password.");
      } else if (err.code === 'auth/operation-not-allowed') {
        setAuthError("Email/Password Sign-In is disabled in your Firebase project. Please enable it in: Firebase Console > Authentication > Sign-in method.");
      } else {
        setAuthError(err.message || "Failed to sign in.");
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    if (passwordInput !== confirmPassword) {
      setAuthError("Passwords do not match.");
      setAuthLoading(false);
      return;
    }
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, emailInput, passwordInput);
      const user = userCredential.user;
      
      const profileId = user.uid.slice(-8).toUpperCase();
      
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        name: signUpName,
        email: emailInput,
        profileId: profileId,
        createdAt: new Date().toISOString()
      });
    } catch (err) {
      console.error("Sign-up error:", err);
      if (err.code === 'auth/email-already-in-use') {
        setAuthError("This email is already registered.");
      } else if (err.code === 'auth/weak-password') {
        setAuthError("Password should be at least 6 characters.");
      } else if (err.code === 'auth/operation-not-allowed') {
        setAuthError("Email/Password Sign-In is disabled in your Firebase project. Please enable it in: Firebase Console > Authentication > Sign-in method.");
      } else {
        setAuthError(err.message || "Failed to sign up.");
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  const handleCopyId = () => {
    if (!customerProfile || !customerProfile.profileId) return;
    navigator.clipboard.writeText(customerProfile.profileId);
    setCopyStatus('Copied! ✓');
    setTimeout(() => setCopyStatus('Copy ID'), 2500);
  };

  let totalBeverages = 0;
  let vouchersClaimed = 0;

  orders.forEach(order => {
    if (order.useVoucher) {
      vouchersClaimed += 1;
    }
    if (order.items) {
      order.items.forEach(item => {
        const isCake = item.name.toLowerCase().includes('cake') || 
                       item.name.toLowerCase().includes('brownie') || 
                       item.id === '9' || item.id === '10';
        if (!isCake) {
          totalBeverages += (item.quantity || 1);
        }
      });
    }
  });

  const vouchersEarned = Math.floor(totalBeverages / 10);
  const availableVouchers = Math.max(0, vouchersEarned - vouchersClaimed);
  const currentStamps = totalBeverages % 10;

  if (!customerUser) {
    return (
      <div className="loyalty-container">
        <div className="auth-form-card">
          <div className="auth-tabs">
            <button 
              className={`auth-tab-btn ${authTab === 'signin' ? 'active' : ''}`}
              onClick={() => { setAuthTab('signin'); setAuthError(''); }}
            >
              Sign In
            </button>
            <button 
              className={`auth-tab-btn ${authTab === 'signup' ? 'active' : ''}`}
              onClick={() => { setAuthTab('signup'); setAuthError(''); }}
            >
              Sign Up
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem', color: 'var(--primary-color)' }}>
            <Star size={44} fill="currentColor" />
          </div>

          <h2 style={{ fontSize: '1.8rem', marginBottom: '1.5rem', fontFamily: 'Playfair Display, Georgia, serif', textAlign: 'center' }}>
            {authTab === 'signin' ? 'Welcome back to Coffee Club' : 'Join the Coffee Club'}
          </h2>

          {authError && <div className="error-message">{authError}</div>}

          {authTab === 'signin' ? (
            <form onSubmit={handleSignIn} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Email Address</label>
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  required
                  style={{ padding: '0.8rem 1.2rem', borderRadius: '12px', border: '2px solid var(--border-color)', backgroundColor: 'var(--card-bg)', color: 'var(--text-color)', fontSize: '1rem', outline: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Password</label>
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  required
                  style={{ padding: '0.8rem 1.2rem', borderRadius: '12px', border: '2px solid var(--border-color)', backgroundColor: 'var(--card-bg)', color: 'var(--text-color)', fontSize: '1rem', outline: 'none' }}
                />
              </div>

              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={authLoading}
                style={{ padding: '0.8rem', borderRadius: '30px', fontWeight: 'bold', marginTop: '0.5rem', fontSize: '1rem' }}
              >
                {authLoading ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignUp} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Full Name</label>
                <input
                  type="text"
                  placeholder="John Doe"
                  value={signUpName}
                  onChange={(e) => setSignUpName(e.target.value)}
                  required
                  style={{ padding: '0.8rem 1.2rem', borderRadius: '12px', border: '2px solid var(--border-color)', backgroundColor: 'var(--card-bg)', color: 'var(--text-color)', fontSize: '1rem', outline: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Email Address</label>
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  required
                  style={{ padding: '0.8rem 1.2rem', borderRadius: '12px', border: '2px solid var(--border-color)', backgroundColor: 'var(--card-bg)', color: 'var(--text-color)', fontSize: '1rem', outline: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Password (min 6 chars)</label>
                <input
                  type="password"
                  placeholder="Create a password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  required
                  style={{ padding: '0.8rem 1.2rem', borderRadius: '12px', border: '2px solid var(--border-color)', backgroundColor: 'var(--card-bg)', color: 'var(--text-color)', fontSize: '1rem', outline: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Confirm Password</label>
                <input
                  type="password"
                  placeholder="Repeat your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  style={{ padding: '0.8rem 1.2rem', borderRadius: '12px', border: '2px solid var(--border-color)', backgroundColor: 'var(--card-bg)', color: 'var(--text-color)', fontSize: '1rem', outline: 'none' }}
                />
              </div>

              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={authLoading}
                style={{ padding: '0.8rem', borderRadius: '30px', fontWeight: 'bold', marginTop: '0.5rem', fontSize: '1rem' }}
              >
                {authLoading ? 'Registering...' : 'Create Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="loyalty-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.5rem', fontFamily: 'Playfair Display, Georgia, serif', color: 'var(--text-color)' }}>
            Welcome, {customerProfile?.name || 'Coffee Lover'}!
          </h1>
          <p style={{ color: 'var(--light-text)' }}>Email: <strong>{customerUser.email}</strong></p>
        </div>
        <button onClick={handleLogout} className="btn" style={{ border: '2px solid var(--border-color)', borderRadius: '30px', padding: '0.5rem 1.5rem' }}>
          Sign Out
        </button>
      </div>

      {customerProfile?.profileId && (
        <div className="profile-id-box">
          <div className="profile-id-text-wrapper">
            <span className="profile-id-label">Customer Profile ID</span>
            <span className="profile-id-value">#{customerProfile.profileId}</span>
          </div>
          <button className="btn-copy-id" onClick={handleCopyId}>
            {copyStatus}
          </button>
        </div>
      )}

      {loadingOrders ? (
        <div style={{ textAlign: 'center', padding: '5rem', fontSize: '1.2rem' }}>Loading your loyalty stats...</div>
      ) : (
        <>
          <div className="loyalty-stats-grid">
            <div className="stat-card" style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '20px', boxShadow: 'var(--shadow)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
              <div style={{ color: 'var(--light-text)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold', marginBottom: '0.5rem' }}>Total Drinks Ordered</div>
              <div style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--primary-color)' }}>{totalBeverages}</div>
            </div>
            
            <div className="stat-card" style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '20px', boxShadow: 'var(--shadow)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
              <div style={{ color: 'var(--light-text)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold', marginBottom: '0.5rem' }}>Active Stamp Card</div>
              <div style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--text-color)' }}>{currentStamps} / 10</div>
            </div>

            <div className="stat-card" style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '20px', boxShadow: 'var(--shadow)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
              <div style={{ color: 'var(--light-text)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold', marginBottom: '0.5rem' }}>Available Rewards</div>
              <div style={{ fontSize: '2.5rem', fontWeight: '800', color: 'var(--accent-color)' }}>{availableVouchers} 🎁</div>
            </div>
          </div>

          <div className="loyalty-stamp-card">
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <h2 style={{ fontSize: '1.8rem', fontFamily: 'Playfair Display, Georgia, serif', color: 'var(--text-color)' }}>My Stamp Card</h2>
              <p style={{ color: 'var(--light-text)' }}>Every 10th coffee is on the house! Next free coffee in {10 - currentStamps} beverages.</p>
            </div>
            
            <div className="loyalty-stamp-card-grid">
              {[...Array(10)].map((_, index) => {
                const isStamped = index < currentStamps;
                const isLast = index === 9;
                return (
                  <div 
                    key={index} 
                    className={`stamp-circle ${isStamped ? 'stamped' : ''} ${isLast ? 'reward' : ''}`}
                    title={isLast ? "Free Coffee Slot!" : `Stamp ${index + 1}`}
                  >
                    {isStamped ? (
                      <Star size={24} fill="currentColor" />
                    ) : isLast ? (
                      "🎁"
                    ) : (
                      index + 1
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h2 style={{ fontSize: '1.8rem', fontFamily: 'Playfair Display, Georgia, serif', marginBottom: '1.5rem', color: 'var(--text-color)' }}>My Order Timeline</h2>
            
            {orders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', backgroundColor: 'var(--card-bg)', borderRadius: '20px', border: '1px dashed var(--border-color)' }}>
                <p style={{ color: 'var(--light-text)' }}>You haven't placed any orders yet. Place an order to start earning stamps!</p>
              </div>
            ) : (
              <div className="timeline-list">
                {orders.map(order => (
                  <div key={order.id} className="timeline-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div>
                        <strong style={{ fontSize: '1.1rem' }}>Order ID: {order.id.slice(-6).toUpperCase()}</strong>
                        <span style={{ marginLeft: '1rem', padding: '0.2rem 0.6rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold', color: 'white', backgroundColor: order.status === 'completed' ? '#4CAF50' : 'var(--accent-color)' }}>
                          {order.status === 'completed' ? 'Ready / Served ✓' : 'Preparing ☕'}
                        </span>
                      </div>
                      <span style={{ fontWeight: 'bold', fontSize: '1.1rem', color: 'var(--primary-color)' }}>
                        {order.useVoucher && <span style={{ fontSize: '0.85rem', color: 'var(--accent-color)', marginRight: '0.5rem' }}>[FREE DRINK APPLIED]</span>}
                        ${parseFloat(order.total || 0).toFixed(2)}
                      </span>
                    </div>

                    <div style={{ color: 'var(--light-text)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                      Date: {new Date(order.createdAt).toLocaleString()} | Table: {order.tableNumber || 'Takeaway'}
                    </div>

                    <ul style={{ paddingLeft: '1.2rem', fontSize: '0.95rem' }}>
                      {order.items && order.items.map((item, idx) => (
                        <li key={idx}>
                          <strong>{item.quantity}x</strong> {item.name}
                          {item.customizations && Object.keys(item.customizations).length > 0 && (
                            <span style={{ fontSize: '0.8rem', fontStyle: 'italic', color: 'var(--light-text)', marginLeft: '0.5rem' }}>
                              ({Object.values(item.customizations).filter(v => typeof v === 'string').join(', ')}
                              {item.customizations.extras && `, ${item.customizations.extras.join(', ')}`})
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function App() {
  const location = useLocation();
  const [storeSettings, setStoreSettings] = useState({ isOpen: true, closeMessage: 'Store is currently closed.' });

  // Customer account states
  const [customerUser, setCustomerUser] = useState(null);
  const [customerProfile, setCustomerProfile] = useState(null);

  useEffect(() => {
    const unsubscribeStore = onSnapshot(doc(db, "settings", "store"), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setStoreSettings({
          isOpen: data.isOpen !== undefined ? data.isOpen : true,
          closeMessage: data.closeMessage || 'Store is currently closed.'
        });
      } else {
        setStoreSettings({ isOpen: true, closeMessage: 'Store is currently closed.' });
      }
    }, (error) => {
      console.warn("Firestore error reading store status. Using default open settings.", error);
    });
    return () => unsubscribeStore();
  }, []);
  // Category 3: Loyalty Voucher States & Calculations
  const [useVoucher, setUseVoucher] = useState(false);
  const [availableVouchersCount, setAvailableVouchersCount] = useState(0);

  const checkVouchers = async (emailToCheck) => {
    if (!emailToCheck || !emailToCheck.includes('@')) return;
    try {
      const querySnapshot = await getDocs(collection(db, "orders"));
      const customerOrders = querySnapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(o => o.customerEmail && o.customerEmail.trim().toLowerCase() === emailToCheck.trim().toLowerCase());
      
      let totalBeverages = 0;
      let vouchersClaimed = 0;
      
      customerOrders.forEach(order => {
        if (order.useVoucher) vouchersClaimed += 1;
        if (order.items) {
          order.items.forEach(item => {
            const isCake = item.name.toLowerCase().includes('cake') || 
                           item.name.toLowerCase().includes('brownie') || 
                           item.id === '9' || item.id === '10';
            if (!isCake) {
              totalBeverages += (item.quantity || 1);
            }
          });
        }
      });
      
      const earned = Math.floor(totalBeverages / 10);
      const available = Math.max(0, earned - vouchersClaimed);
      setAvailableVouchersCount(available);
    } catch (err) {
      console.error("Error checking vouchers:", err);
    }
  };

  // Track customer authentication status
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setCustomerUser(user);
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            setCustomerProfile(data);
            if (data.email) {
              checkVouchers(data.email);
            }
          } else {
            const fallbackProfile = {
              name: user.displayName || 'Coffee Lover',
              email: user.email,
              profileId: user.uid.slice(-8).toUpperCase()
            };
            setCustomerProfile(fallbackProfile);
            if (user.email) {
              checkVouchers(user.email);
            }
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
        }
      } else {
        setCustomerProfile(null);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  const [cart, setCart] = useState(() => {
    try {
      const savedCart = localStorage.getItem('coffee_cart');
      return savedCart ? JSON.parse(savedCart) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [checkoutStatus, setCheckoutStatus] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [showCheckoutForm, setShowCheckoutForm] = useState(false);


  const [trackOrderId, setTrackOrderId] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [trackStatusMsg, setTrackStatusMsg] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  useEffect(() => {
    if (isDarkMode) {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem('coffee_cart', JSON.stringify(cart));
  }, [cart]);

  const handleTrackOrder = async (e) => {
    e.preventDefault();
    if (!trackOrderId) return;
    setTrackStatusMsg('Searching...');
    setTrackResult(null);
    try {
      // Since the user only gets the last 6 characters, we need to fetch orders and match the suffix
      const querySnapshot = await getDocs(collection(db, "orders"));
      const orderList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      const searchId = trackOrderId.trim().toUpperCase();
      const foundOrder = orderList.find(o => o.id.slice(-6).toUpperCase() === searchId || o.id.toUpperCase() === searchId);

      if (foundOrder) {
        setTrackResult(foundOrder);
        setTrackStatusMsg('');
      } else {
        setTrackStatusMsg('Order not found. Please check your ID.');
      }
    } catch (error) {
      console.error("Error finding order:", error);
      setTrackStatusMsg('Error searching for order.');
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setCheckoutStatus('Processing...');
    const finalName = customerUser ? (customerProfile?.name || 'Guest') : (customerName || 'Guest');
    const finalEmail = customerUser ? (customerProfile?.email || 'No Email') : (customerEmail || 'No Email');
    try {
      const discountedTotal = useVoucher ? Math.max(0, cartTotal - 5.00) : cartTotal;
      const order = {
        customerName: finalName,
        customerEmail: finalEmail,
        tableNumber: tableNumber || 'Takeaway',
        items: cart.map(item => ({ 
          id: item.id, 
          name: item.name, 
          price: item.price, 
          quantity: item.quantity,
          customizations: item.customizations || null 
        })),
        total: discountedTotal,
        useVoucher: useVoucher,
        createdAt: new Date().toISOString()
      };
      const docRef = await addDoc(collection(db, "orders"), order);

      const orderIdShort = docRef.id.slice(-6).toUpperCase();

      // Send Confirmation Email via EmailJS
      try {
        await emailjs.send(
          'service_7dtt385', // Replace with EmailJS Service ID
          'template_yl7cao8', // Replace with EmailJS Template ID
          {
            to_name: finalName,
            to_email: finalEmail,
            order_id: orderIdShort,
            order_total: `$${cartTotal.toFixed(2)}`,
          },
          'X4X8P8cpq5OvBa4O_' // Replace with EmailJS Public Key
        );
      } catch (emailError) {
        console.error("Email sending failed:", emailError);
        // We still continue even if email fails, because the order is placed in DB
      }

      setCart([]);
      setCustomerName('');
      setCustomerEmail('');
      setTableNumber('');
      setUseVoucher(false);
      setAvailableVouchersCount(0);
      setShowCheckoutForm(false);
      setCheckoutStatus(`Order Placed! ID: ${orderIdShort}`);
      setTimeout(() => {
        setCheckoutStatus('');
        setIsCartOpen(false);
      }, 7000); // Give them longer to read the ID
    } catch (error) {
      console.error("Error placing order:", error);
      setCheckoutStatus('Error. Please try again.');
    }
  };

  const addToCart = (coffee, customizations = {}, customizedPrice = null) => {
    const finalPrice = customizedPrice !== null ? customizedPrice : parseFloat(coffee.price || 0);
    const cartId = `${coffee.id}-${JSON.stringify(customizations)}`;

    setCart(prevCart => {
      const existing = prevCart.find(item => item.cartId === cartId);
      if (existing) {
        return prevCart.map(item => item.cartId === cartId ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prevCart, { 
        ...coffee, 
        cartId,
        customizations,
        price: finalPrice, 
        quantity: 1 
      }];
    });
    showToast(`${coffee.name} added!`);
  };

  const updateQuantity = (cartId, change) => {
    setCart(prevCart => {
      return prevCart.map(item => {
        if (item.cartId === cartId) {
          const newQuantity = item.quantity + change;
          return { ...item, quantity: newQuantity > 0 ? newQuantity : 0 };
        }
        return item;
      }).filter(item => item.quantity > 0);
    });
  };

  const cartTotal = cart.reduce((sum, item) => sum + ((typeof item.price === 'number' ? item.price : parseFloat(item.price)) * item.quantity), 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="app-container">
      {/* Navigation */}
      <nav className="navbar">
        <div className="logo">
          <Coffee size={28} />
          <span>Coffee House</span>
        </div>
        <div className="nav-links">
          <Link to="/" className={location.pathname === '/' ? 'active' : ''}>Home</Link>
          <a href="/#menu">Menu</a>
          <Link to="/loyalty" className={location.pathname === '/loyalty' ? 'active' : ''}>Loyalty</Link>
          <Link to="/about" className={location.pathname === '/about' ? 'active' : ''}>About</Link>
          <Link to="/admin" className={location.pathname === '/admin' ? 'active' : ''}>Admin</Link>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-color)', display: 'flex' }}
            title="Toggle Dark Mode"
          >
            {isDarkMode ? <Sun size={24} /> : <Moon size={24} />}
          </button>
          <button className="btn btn-primary" onClick={() => setIsCartOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShoppingBag size={18} /> Cart {cartCount > 0 && `(${cartCount})`}
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <div style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<Home addToCart={addToCart} storeSettings={storeSettings} />} />
          <Route path="/loyalty" element={<Loyalty customerUser={customerUser} customerProfile={customerProfile} />} />
          <Route path="/about" element={<About />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </div>

      {/* Track Order Section */}
      <div style={{ backgroundColor: 'var(--card-bg)', padding: '4rem 5%', borderTop: '1px solid #e0e0e0' }}>
        <div style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
          <h3 style={{ marginBottom: '1rem', fontSize: '1.8rem', color: 'var(--text-color)' }}>Track Your Order</h3>
          <p style={{ color: 'var(--light-text)', marginBottom: '2rem' }}>Enter the 6-character Order ID from your receipt to check its status in real-time.</p>
          <form onSubmit={handleTrackOrder} style={{ display: 'flex', gap: '0.5rem', justifyItems: 'center' }}>
            <input
              type="text"
              placeholder="e.g. S53NJL"
              value={trackOrderId}
              onChange={(e) => setTrackOrderId(e.target.value)}
              style={{ padding: '0.8rem 1rem', borderRadius: '8px', border: '1px solid #ccc', flex: 1, fontSize: '1.1rem' }}
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '0.8rem 1.5rem', fontSize: '1.1rem' }}>Track</button>
          </form>

          {trackStatusMsg && <p style={{ marginTop: '1rem', color: 'var(--primary-color)', fontWeight: 'bold' }}>{trackStatusMsg}</p>}

          {trackResult && (
            <div style={{ marginTop: '2rem', padding: '1.5rem', backgroundColor: 'var(--bg-color)', border: '2px solid var(--primary-color)', borderRadius: '12px', textAlign: 'left' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', alignItems: 'center' }}>
                <strong style={{ fontSize: '1.2rem' }}>Order: {trackResult.id.slice(-6).toUpperCase()}</strong>
                <span style={{
                  backgroundColor: trackResult.status === 'completed' ? '#4CAF50' : 'var(--accent-color)',
                  color: 'white',
                  padding: '0.3rem 0.8rem',
                  borderRadius: '20px',
                  fontSize: '0.9rem',
                  fontWeight: 'bold'
                }}>
                  {trackResult.status === 'completed' ? 'Ready / Served ✓' : 'Being Prepared ☕'}
                </span>
              </div>
              <p style={{ marginBottom: '0.5rem' }}><strong>Customer:</strong> {trackResult.customerName}</p>
              <p style={{ marginBottom: '0.5rem' }}><strong>Total:</strong> ${trackResult.total.toFixed(2)}</p>
              <p style={{ color: 'var(--light-text)', fontSize: '0.9rem' }}>Placed: {new Date(trackResult.createdAt).toLocaleTimeString()}</p>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="footer" id="contact">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '2rem' }}>
          <div>
            <div className="logo" style={{ color: 'var(--bg-color)', marginBottom: '1rem' }}>
              <Coffee size={28} />
              <span>Coffee House</span>
            </div>
            <p>123 Coffee Ave, Brew City</p>
            <p>hello@coffeehouse.com</p>
          </div>
          <div style={{ display: 'flex', gap: '2rem' }}>
            <div>
              <h4 style={{ marginBottom: '1rem' }}>Links</h4>
              <p style={{ marginBottom: '0.5rem' }}><Link to="/">Home</Link></p>
              <p style={{ marginBottom: '0.5rem' }}><Link to="/about">About Us</Link></p>
              <p style={{ marginBottom: '0.5rem' }}><Link to="/admin">Admin Dashboard</Link></p>
            </div>
            <div>
              <h4 style={{ marginBottom: '1rem' }}>Legal</h4>
              <p style={{ marginBottom: '0.5rem' }}><a href="#">Privacy Policy</a></p>
              <p style={{ marginBottom: '0.5rem' }}><a href="#">Terms of Service</a></p>
            </div>
          </div>
        </div>
        <div style={{ marginTop: '3rem', borderTop: '1px solid #555', paddingTop: '1.5rem' }}>
          <p>&copy; {new Date().getFullYear()} Coffee House. All rights reserved.</p>
        </div>
      </footer>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="toast-container">
          <div className="toast">
            <Coffee size={20} /> {toastMsg}
          </div>
        </div>
      )}

      {/* Cart Drawer UI */}
      <div className={`cart-overlay ${isCartOpen ? 'open' : ''}`} onClick={() => setIsCartOpen(false)}></div>
      <div className={`cart-drawer ${isCartOpen ? 'open' : ''}`}>
        <div className="cart-header">
          <h2>Your Cart</h2>
          <button onClick={() => setIsCartOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-color)' }}>
            <X size={24} />
          </button>
        </div>
        <div className="cart-items">
          {!storeSettings.isOpen && (
            <div style={{ padding: '0.8rem 1rem', backgroundColor: 'rgba(230, 70, 50, 0.15)', color: 'var(--text-color)', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 'bold', marginBottom: '1rem', borderLeft: '4px solid hsl(12, 75%, 50%)' }}>
              ⚠️ Store is currently closed. Ordering is disabled.
            </div>
          )}
          {cart.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--light-text)', marginTop: '2rem' }}>Your cart is empty.</p>
          ) : (
            cart.map(item => (
              <div key={item.cartId || item.id} className="cart-item">
                <div className="cart-item-info">
                  <h4>{item.name}</h4>
                  {item.customizations && Object.keys(item.customizations).length > 0 && (
                    <div className="cart-item-customizations">
                      {item.customizations.size && <span>{item.customizations.size}</span>}
                      {item.customizations.milk && <span>{item.customizations.milk}</span>}
                      {item.customizations.sweetness && <span>{item.customizations.sweetness}</span>}
                      {item.customizations.serving && <span>{item.customizations.serving}</span>}
                      {item.customizations.cakeExtra && <span>{item.customizations.cakeExtra}</span>}
                      {item.customizations.extras && item.customizations.extras.map(e => <span key={e}>{e}</span>)}
                    </div>
                  )}
                  <span className="cart-item-price">${((typeof item.price === 'number' ? item.price : parseFloat(item.price)) * item.quantity).toFixed(2)}</span>
                </div>
                <div className="cart-item-controls">
                  <button className="qty-btn" onClick={() => updateQuantity(item.cartId || item.id, -1)}>-</button>
                  <span>{item.quantity}</span>
                  <button className="qty-btn" onClick={() => updateQuantity(item.cartId || item.id, 1)}>+</button>
                </div>
              </div>
            ))
          )}
        </div>
        {cart.length > 0 && checkoutStatus === '' && !showCheckoutForm && (
          <div className="cart-footer">
            <div className="cart-total">
              <span>Total:</span>
              <span>${cartTotal.toFixed(2)}</span>
            </div>
            <button 
              className="btn btn-primary" 
              onClick={() => setShowCheckoutForm(true)} 
              style={{ width: '100%', padding: '1rem', fontSize: '1.1rem' }}
              disabled={!storeSettings.isOpen}
            >
              {storeSettings.isOpen ? 'Proceed to Checkout' : 'Store Closed - Cannot Checkout'}
            </button>
          </div>
        )}

        {cart.length > 0 && checkoutStatus === '' && showCheckoutForm && (
          <div className="cart-footer">
            <div className="cart-total" style={{ marginBottom: '1rem' }}>
              <span>Total:</span>
              <span>
                {useVoucher ? (
                  <>
                    <span style={{ textDecoration: 'line-through', color: 'var(--light-text)', fontSize: '0.9rem', marginRight: '0.5rem' }}>
                      ${cartTotal.toFixed(2)}
                    </span>
                    <span>${Math.max(0, cartTotal - 5.00).toFixed(2)}</span>
                  </>
                ) : (
                  `$${cartTotal.toFixed(2)}`
                )}
              </span>
            </div>
            <form onSubmit={handleCheckout} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <input
                type="text"
                placeholder="Your Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
                disabled={!storeSettings.isOpen}
                readOnly={!!customerUser}
                style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #ccc', backgroundColor: 'var(--card-bg)', color: 'var(--text-color)', cursor: customerUser ? 'not-allowed' : 'text' }}
              />
              <input
                type="email"
                placeholder="Your Email Address"
                value={customerEmail}
                onChange={(e) => {
                  setCustomerEmail(e.target.value);
                  checkVouchers(e.target.value);
                }}
                required
                disabled={!storeSettings.isOpen}
                readOnly={!!customerUser}
                style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #ccc', backgroundColor: 'var(--card-bg)', color: 'var(--text-color)', cursor: customerUser ? 'not-allowed' : 'text' }}
              />
              
              {availableVouchersCount > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 0.8rem', backgroundColor: 'rgba(244, 162, 97, 0.1)', borderRadius: '8px', border: '1px dashed var(--accent-color)', margin: '0.2rem 0' }}>
                  <input
                    type="checkbox"
                    id="useVoucher"
                    checked={useVoucher}
                    onChange={(e) => setUseVoucher(e.target.checked)}
                    disabled={!storeSettings.isOpen}
                    style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                  />
                  <label htmlFor="useVoucher" style={{ fontSize: '0.85rem', color: 'var(--text-color)', cursor: 'pointer', fontWeight: 'bold' }}>
                    🎁 Redeem Free Drink Voucher (-$5.00)
                  </label>
                </div>
              )}

              <input
                type="text"
                placeholder="Table Number (or Address)"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                required
                disabled={!storeSettings.isOpen}
                style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #ccc' }}
              />
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowCheckoutForm(false)} className="btn" style={{ flex: 1, border: '1px solid #ccc' }}>Back</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={!storeSettings.isOpen}>
                  {storeSettings.isOpen ? 'Confirm Order' : 'Store Closed'}
                </button>
              </div>
            </form>
          </div>
        )}
        {checkoutStatus && (
          <div className="cart-footer" style={{ textAlign: 'center', padding: '2rem' }}>
            <h3 style={{ color: 'var(--primary-color)' }}>{checkoutStatus}</h3>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
