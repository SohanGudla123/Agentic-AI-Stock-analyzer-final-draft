import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Coffee, ShoppingBag, X, Moon, Sun, Star, Menu } from 'lucide-react';
import { collection, getDocs, addDoc, doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';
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

function Home({ addToCart }) {
  const [coffees, setCoffees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');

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

  const filteredCoffees = activeCategory === 'All'
    ? coffees
    : coffees.filter(c => (c.category || 'Hot Drinks') === activeCategory);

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

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginBottom: '3rem', flexWrap: 'wrap' }}>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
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

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>Loading our delicious menu...</div>
        ) : (
          <div className="menu-grid">
            {filteredCoffees.map(coffee => (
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
                    <button className="btn-add" onClick={() => addToCart(coffee)}>Add to Cart</button>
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
    </>
  );
}

function App() {
  const location = useLocation();
  const [cart, setCart] = useState(() => {
    try {
      const savedCart = localStorage.getItem('coffee_cart');
      return savedCart ? JSON.parse(savedCart) : [];
    } catch (e) {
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
    try {
      const order = {
        customerName: customerName || 'Guest',
        customerEmail: customerEmail || 'No Email',
        tableNumber: tableNumber || 'Takeaway',
        items: cart.map(item => ({ id: item.id, name: item.name, price: item.price, quantity: item.quantity })),
        total: cartTotal,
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
            to_name: customerName || 'Guest',
            to_email: customerEmail,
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

  const addToCart = (coffee) => {
    setCart(prevCart => {
      const existing = prevCart.find(item => item.id === coffee.id);
      if (existing) {
        return prevCart.map(item => item.id === coffee.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prevCart, { ...coffee, quantity: 1 }];
    });
    showToast(`${coffee.name} added!`);
  };

  const updateQuantity = (id, change) => {
    setCart(prevCart => {
      return prevCart.map(item => {
        if (item.id === id) {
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
          <Route path="/" element={<Home addToCart={addToCart} />} />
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
          {cart.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--light-text)', marginTop: '2rem' }}>Your cart is empty.</p>
          ) : (
            cart.map(item => (
              <div key={item.id} className="cart-item">
                <div className="cart-item-info">
                  <h4>{item.name}</h4>
                  <span className="cart-item-price">${((typeof item.price === 'number' ? item.price : parseFloat(item.price)) * item.quantity).toFixed(2)}</span>
                </div>
                <div className="cart-item-controls">
                  <button className="qty-btn" onClick={() => updateQuantity(item.id, -1)}>-</button>
                  <span>{item.quantity}</span>
                  <button className="qty-btn" onClick={() => updateQuantity(item.id, 1)}>+</button>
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
            <button className="btn btn-primary" onClick={() => setShowCheckoutForm(true)} style={{ width: '100%', padding: '1rem', fontSize: '1.1rem' }}>
              Proceed to Checkout
            </button>
          </div>
        )}

        {cart.length > 0 && checkoutStatus === '' && showCheckoutForm && (
          <div className="cart-footer">
            <div className="cart-total" style={{ marginBottom: '1rem' }}>
              <span>Total:</span>
              <span>${cartTotal.toFixed(2)}</span>
            </div>
            <form onSubmit={handleCheckout} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              <input
                type="text"
                placeholder="Your Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
                style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #ccc', backgroundColor: 'var(--card-bg)', color: 'var(--text-color)' }}
              />
              <input
                type="email"
                placeholder="Your Email Address"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                required
                style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #ccc', backgroundColor: 'var(--card-bg)', color: 'var(--text-color)' }}
              />
              <input
                type="text"
                placeholder="Table Number (or Address)"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                required
                style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #ccc' }}
              />
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setShowCheckoutForm(false)} className="btn" style={{ flex: 1, border: '1px solid #ccc' }}>Back</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2 }}>Confirm Order</button>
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
