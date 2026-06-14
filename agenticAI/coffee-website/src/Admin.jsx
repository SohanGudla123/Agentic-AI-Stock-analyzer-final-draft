import { useState, useEffect, useRef, useMemo } from 'react';
import { collection, addDoc, getDocs, deleteDoc, doc, updateDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged } from 'firebase/auth';
import { db, auth } from './firebase';
import emailjs from '@emailjs/browser';

const MOCK_COFFEE_DATA = [
  { name: 'Caramel Macchiato', description: 'Freshly roasted espresso with vanilla syrup and caramel drizzle.', price: 4.50, category: 'Hot Drinks' },
  { name: 'Vanilla Latte', description: 'Smooth espresso with steamed milk and sweet vanilla flavor.', price: 4.00, category: 'Hot Drinks' },
  { name: 'Iced Americano', description: 'Chilled water over perfectly extracted espresso shots.', price: 3.50, category: 'Iced Coffees' },
  { name: 'Mocha Frappuccino', description: 'Blended ice, milk, espresso and rich chocolate syrup.', price: 5.00, category: 'Iced Coffees' },
  { name: 'Matcha Green Tea', description: 'Premium Japanese matcha blended with creamy milk.', price: 4.75, category: 'Hot Drinks' },
  { name: 'Cold Brew', description: 'Slow-steeped cold brew coffee, smooth and bold.', price: 3.75, category: 'Iced Coffees' },
  { name: 'Strawberry Lemonade', description: 'Refreshing iced lemonade with real strawberry purée.', price: 3.25, category: 'Cold Drinks' },
  { name: 'Mango Smoothie', description: 'Tropical mango blended with yogurt and ice.', price: 4.50, category: 'Cold Drinks' },
  { name: 'Red Velvet Cake', description: 'Classic red velvet layered with rich cream cheese frosting.', price: 5.50, category: 'Cakes' },
  { name: 'Chocolate Fudge Brownie', description: 'Decadent chocolate brownie served warm.', price: 4.25, category: 'Cakes' }
];

const playOrderChime = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.45);
  } catch (err) {
    console.warn("AudioContext chime failed:", err);
  }
};

function Admin() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Hot Drinks');
  const [status, setStatus] = useState('');
  const [orders, setOrders] = useState([]);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [menu, setMenu] = useState([]);
  const [imageUrl, setImageUrl] = useState('');

  // Category 3 & 5: Admin sub-tab states & audio refs
  const [activeTab, setActiveTab] = useState('orders');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [allOrders, setAllOrders] = useState([]);

  // Store status state
  const [storeIsOpen, setStoreIsOpen] = useState(true);
  const [storeCloseMessage, setStoreCloseMessage] = useState('Store is currently closed.');
  const [settingsStatus, setSettingsStatus] = useState('');

  // Editing Product states
  const [editingProduct, setEditingProduct] = useState(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCategory, setEditCategory] = useState('Hot Drinks');
  const [editImageUrl, setEditImageUrl] = useState('');

  const isFirstSnapshot = useRef(true);
  const seenOrderIds = useRef(new Set());
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    // Real-time listener for Orders
    const unsubscribeOrders = onSnapshot(collection(db, "orders"), (querySnapshot) => {
      const orderList = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setAllOrders(orderList);

      // Play chime for newly added active orders (non-completed)
      let playsChime = false;
      orderList.forEach(o => {
        if (o.status !== 'completed' && !seenOrderIds.current.has(o.id)) {
          if (!isFirstSnapshot.current) {
            playsChime = true;
          }
          seenOrderIds.current.add(o.id);
        }
      });
      
      orderList.forEach(o => {
        seenOrderIds.current.add(o.id);
      });

      if (playsChime && soundEnabledRef.current) {
        playOrderChime();
      }
      isFirstSnapshot.current = false;
      
      let revenue = 0;
      const activeOrders = [];

      orderList.forEach(o => {
        if (o.status === 'completed') {
          revenue += (typeof o.total === 'number' ? o.total : parseFloat(o.total || 0));
        } else {
          activeOrders.push(o);
        }
      });

      activeOrders.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setOrders(activeOrders);
      setTotalRevenue(revenue);
    }, (error) => {
      console.error("Error listening to orders:", error);
    });

    // Real-time listener for Menu Items
    const unsubscribeMenu = onSnapshot(collection(db, "coffees"), (querySnapshot) => {
      const menuList = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setMenu(menuList);
    }, (error) => {
      console.error("Error listening to menu:", error);
    });

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });

    // Real-time listener for Store settings
    const unsubscribeStore = onSnapshot(doc(db, "settings", "store"), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setStoreIsOpen(data.isOpen !== undefined ? data.isOpen : true);
        setStoreCloseMessage(data.closeMessage || 'Store is currently closed.');
      }
    }, (error) => {
      console.warn("Error listening to store settings:", error);
    });

    // Cleanup listeners when component unmounts
    return () => {
      unsubscribeOrders();
      unsubscribeMenu();
      unsubscribeAuth();
      unsubscribeStore();
    };
  }, []); 

  const handleAddCoffee = async (e) => {
    e.preventDefault();
    setStatus('Adding...');
    try {
      await addDoc(collection(db, "coffees"), {
        name,
        description,
        category,
        price: parseFloat(price),
        imageUrl: imageUrl || ''
      });
      setStatus('Coffee added successfully!');
      setName('');
      setDescription('');
      setPrice('');
      setCategory('Hot Drinks');
      setImageUrl('');
    } catch (error) {
      console.error("Error adding document: ", error);
      setStatus('Error adding coffee. Check console.');
    }
  };

  const handleSeedDatabase = async () => {
    setStatus('Seeding database with default menu...');
    try {
      for (const coffee of MOCK_COFFEE_DATA) {
        await addDoc(collection(db, "coffees"), coffee);
      }
      setStatus('Database seeded successfully! Go back to home to see them.');
    } catch (error) {
      console.error("Error seeding database: ", error);
      setStatus('Error seeding database. Make sure Firestore test mode is enabled.');
    }
  };

  const handleClearDatabase = async () => {
    setStatus('Clearing database...');
    try {
      const querySnapshot = await getDocs(collection(db, "coffees"));
      const deletePromises = [];
      querySnapshot.forEach((d) => {
        deletePromises.push(deleteDoc(d.ref));
      });
      await Promise.all(deletePromises);
      setStatus('Database cleared successfully! You can now seed it again.');
    } catch (error) {
      console.error("Error clearing database: ", error);
      setStatus('Error clearing database.');
    }
  };

  const handleCompleteOrder = async (order) => {
    try {
      const orderRef = doc(db, "orders", order.id);
      await updateDoc(orderRef, { status: 'completed' });

      const orderIdShort = order.id.slice(-6).toUpperCase();
      
      // Send Order Ready Email
      if (order.customerEmail && order.customerEmail !== 'No Email') {
        try {
          await emailjs.send(
            'service_7dtt385', // Same Service ID
            'template_1fyszej', // Template ID for "Order Ready"
            {
              to_name: order.customerName || 'Guest',
              to_email: order.customerEmail,
              order_id: orderIdShort,
            },
            'X4X8P8cpq5OvBa4O_' // Your Public Key
          );
        } catch (emailErr) {
          console.error("Order ready email failed:", emailErr);
        }
      }

      setStatus(`Order ${orderIdShort} marked as served!`);
    } catch (error) {
      console.error("Error completing order:", error);
      setStatus('Error updating order.');
    }
  };

  const handleDeleteCoffee = async (id) => {
    if (!window.confirm("Delete this coffee?")) return;
    setStatus('Deleting coffee...');
    try {
      await deleteDoc(doc(db, "coffees", id));
      setStatus('Coffee deleted successfully!'); 
    } catch (error) {
      console.error("Error deleting coffee:", error);
      setStatus("Error deleting coffee.");
    }
  };

  const handleSaveProductEdit = async (e) => {
    e.preventDefault();
    setStatus('Updating item...');
    try {
      await updateDoc(doc(db, "coffees", editingProduct.id), {
        name: editName,
        description: editDescription,
        price: parseFloat(editPrice),
        category: editCategory,
        imageUrl: editImageUrl
      });
      setStatus('Product updated successfully!');
      setEditingProduct(null);
      setTimeout(() => setStatus(''), 3000);
    } catch (error) {
      console.error("Error updating product:", error);
      setStatus("Error updating product.");
    }
  };

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    setStatus('Logging in with Google...');
    try {
      await signInWithPopup(auth, provider);
      setStatus('');
    } catch (error) {
      console.error("Login failed", error);
      setStatus("Login failed. Check console for details.");
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleSaveStoreSettings = async (e) => {
    e.preventDefault();
    setSettingsStatus('Saving...');
    try {
      await setDoc(doc(db, "settings", "store"), {
        isOpen: storeIsOpen,
        closeMessage: storeCloseMessage
      });
      setSettingsStatus('Settings saved successfully!');
      setTimeout(() => setSettingsStatus(''), 3000);
    } catch (error) {
      console.error("Error saving store settings:", error);
      setSettingsStatus('Error saving settings.');
    }
  };

  const analytics = useMemo(() => {
    let revenue = 0;
    let completed = 0;
    const categorySales = { 'Hot Drinks': 0, 'Iced Coffees': 0, 'Cold Drinks': 0, 'Cakes': 0 };
    const hourlySales = { Morning: 0, Afternoon: 0, Evening: 0 };
    let takeawayCount = 0;
    let dineInCount = 0;
    let totalSalesItems = 0;

    allOrders.forEach(o => {
      const isCompleted = o.status === 'completed';
      const totalAmount = parseFloat(o.total || 0);

      if (isCompleted) {
        revenue += totalAmount;
        completed += 1;
      }

      const table = (o.tableNumber || '').trim().toLowerCase();
      const isTakeaway = table === 'takeaway' || table === '' || table === 'no table';
      if (isTakeaway) takeawayCount++;
      else dineInCount++;

      if (o.createdAt) {
        const hour = new Date(o.createdAt).getHours();
        if (hour >= 6 && hour < 12) hourlySales.Morning++;
        else if (hour >= 12 && hour < 18) hourlySales.Afternoon++;
        else hourlySales.Evening++;
      }

      if (o.items) {
        o.items.forEach(item => {
          let cat = 'Hot Drinks';
          const name = item.name.toLowerCase();
          if (item.id === '3' || item.id === '4' || item.id === '6' || name.includes('iced') || name.includes('frappuccino') || name.includes('cold brew')) {
            cat = 'Iced Coffees';
          } else if (item.id === '7' || item.id === '8' || name.includes('smoothie') || name.includes('lemonade') || name.includes('juice')) {
            cat = 'Cold Drinks';
          } else if (item.id === '9' || item.id === '10' || name.includes('cake') || name.includes('brownie') || name.includes('muffin')) {
            cat = 'Cakes';
          }
          categorySales[cat] += (item.quantity || 1);
          totalSalesItems += (item.quantity || 1);
        });
      }
    });

    const aov = completed > 0 ? revenue / completed : 0;

    return {
      revenue,
      completed,
      aov,
      categorySales,
      hourlySales,
      takeawayCount,
      dineInCount,
      totalSalesItems
    };
  }, [allOrders]);

  if (authLoading) {
    return <div style={{ textAlign: 'center', padding: '5rem', fontSize: '1.2rem' }}>Loading authentication...</div>;
  }

  if (!user) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <div style={{ backgroundColor: 'var(--card-bg)', padding: '3rem', borderRadius: '16px', boxShadow: 'var(--shadow)', textAlign: 'center', maxWidth: '400px', width: '90%' }}>
          <h2 style={{ marginBottom: '1.5rem', color: 'var(--text-color)' }}>Admin Login</h2>
          <p style={{ color: 'var(--light-text)', marginBottom: '2rem' }}>Please sign in with your authorized Google account to access the dashboard.</p>
          <button 
            onClick={handleGoogleLogin} 
            className="btn btn-primary" 
            style={{ width: '100%', padding: '0.8rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
          >
            Sign in with Google
          </button>
          {status && <p style={{ color: 'var(--accent-color)', marginTop: '1rem', fontWeight: 'bold' }}>{status}</p>}
          <div style={{ marginTop: '2rem', fontSize: '0.85rem', color: 'var(--light-text)', backgroundColor: 'var(--bg-color)', padding: '1rem', borderRadius: '8px', border: '1px solid #ddd' }}>
            <strong>Note:</strong> You must enable <strong>Google Authentication</strong> in your Firebase Console (Authentication &gt; Sign-in method) for this to work.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '4rem 5%', maxWidth: '1000px', margin: '0 auto', minHeight: '80vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ color: 'var(--text-color)', margin: 0, fontSize: '2.2rem', fontFamily: 'Playfair Display, Georgia, serif' }}>Admin Dashboard</h2>
          <p style={{ color: 'var(--light-text)', margin: 0 }}>Welcome back, {user.email}</p>
        </div>
        <button onClick={handleLogout} className="btn" style={{ padding: '0.5rem 1.5rem', borderRadius: '30px', backgroundColor: '#ffebee', color: '#c62828', border: 'none', fontWeight: 'bold' }}>
          Logout
        </button>
      </div>

      {/* Sub-tab Navigation */}
      <div className="admin-tabs">
        <button className={`admin-tab-btn ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>
          Orders Queue ({orders.length})
        </button>
        <button className={`admin-tab-btn ${activeTab === 'menu' ? 'active' : ''}`} onClick={() => setActiveTab('menu')}>
          Menu Curation
        </button>
        <button className={`admin-tab-btn ${activeTab === 'analytics' ? 'active' : ''}`} onClick={() => setActiveTab('analytics')}>
          Analytics & Settings
        </button>
      </div>

      {/* Tab: Orders Queue */}
      {activeTab === 'orders' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <div style={{ backgroundColor: 'var(--card-bg)', padding: '1rem 2rem', borderRadius: '12px', boxShadow: 'var(--shadow)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--light-text)', textTransform: 'uppercase', fontWeight: 'bold' }}>Active Queue</span>
                <div style={{ fontSize: '1.8rem', fontWeight: 'bold' }}>{orders.length}</div>
              </div>
              <div style={{ backgroundColor: 'var(--card-bg)', padding: '1rem 2rem', borderRadius: '12px', boxShadow: 'var(--shadow)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--light-text)', textTransform: 'uppercase', fontWeight: 'bold' }}>Today's Revenue</span>
                <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>${totalRevenue.toFixed(2)}</div>
              </div>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', cursor: 'pointer', fontWeight: 'bold', padding: '0.5rem 1rem', backgroundColor: 'var(--card-bg)', borderRadius: '30px', boxShadow: 'var(--shadow)', border: '1px solid var(--border-color)' }}>
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => setSoundEnabled(e.target.checked)}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
              🔊 Order Chime Alerts
            </label>
          </div>

          <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '16px', boxShadow: 'var(--shadow)', border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ margin: 0, fontFamily: 'Playfair Display, Georgia, serif', fontSize: '1.5rem' }}>Incoming Orders</h3>
              <span style={{ fontSize: '0.85rem', color: '#4CAF50', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold' }}>
                <span style={{ width: '8px', height: '8px', backgroundColor: '#4CAF50', borderRadius: '50%', display: 'inline-block' }}></span>
                Live Updates Active
              </span>
            </div>
            
            {orders.length === 0 ? (
              <p style={{ color: 'var(--light-text)', textAlign: 'center', padding: '2rem' }}>No orders in the queue. Check back later!</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {orders.map(order => (
                  <div key={order.id} style={{ border: '1px solid var(--border-color)', padding: '1.5rem', borderRadius: '12px', backgroundColor: 'var(--bg-color)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                      <strong>Order ID: {order.id.slice(-6).toUpperCase()}</strong>
                      <span style={{ color: 'var(--primary-color)', fontWeight: 'bold', fontSize: '1.1rem' }}>
                        {order.useVoucher && <span style={{ fontSize: '0.8rem', color: 'var(--accent-color)', marginRight: '0.5rem' }}>[VOUCHER APPLIED]</span>}
                        ${parseFloat(order.total || 0).toFixed(2)}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.9rem', color: 'var(--light-text)', marginBottom: '0.8rem' }}>
                      <div><strong>Customer:</strong> {order.customerName || 'Guest'} ({order.customerEmail})</div>
                      <div><strong>Table/Address:</strong> {order.tableNumber || 'Takeaway'}</div>
                      <div style={{ marginTop: '0.25rem', fontSize: '0.8rem' }}>{new Date(order.createdAt).toLocaleString()}</div>
                    </div>
                    <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem', fontSize: '0.95rem', listStyleType: 'disc', marginBottom: '1.2rem' }}>
                      {order.items.map((item, idx) => (
                        <li key={idx} style={{ marginBottom: '0.25rem' }}>
                          <strong>{item.quantity}x</strong> {item.name}
                          {item.customizations && Object.keys(item.customizations).length > 0 && (
                            <div style={{ fontSize: '0.8rem', color: 'var(--light-text)', fontStyle: 'italic', marginLeft: '0.5rem', display: 'inline-block' }}>
                              ({[
                                item.customizations.size,
                                item.customizations.milk,
                                item.customizations.sweetness,
                                item.customizations.serving,
                                item.customizations.cakeExtra,
                                ...(item.customizations.extras || [])
                              ].filter(Boolean).join(', ')})
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                    <button 
                      onClick={() => handleCompleteOrder(order)} 
                      className="btn btn-primary" 
                      style={{ width: '100%', padding: '0.8rem', backgroundColor: '#4CAF50', border: 'none', borderRadius: '30px', fontWeight: 'bold', fontSize: '1rem' }}
                    >
                      Mark as Served & Notify Customer ✓
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Tab: Menu Curation */}
      {activeTab === 'menu' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '16px', boxShadow: 'var(--shadow)', border: '1px solid var(--border-color)' }}>
            <h3 style={{ marginBottom: '1rem', fontFamily: 'Playfair Display, Georgia, serif', fontSize: '1.4rem' }}>Quick Start: Auto-Fill Database</h3>
            <p style={{ marginBottom: '1.5rem', color: 'var(--light-text)' }}>
              If your database is empty, click this button to automatically add the default coffee menu to your Firebase!
            </p>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <button onClick={handleSeedDatabase} className="btn btn-primary" style={{ flex: 1, minWidth: '180px', borderRadius: '30px' }}>
                Populate Default Menu
              </button>
              <button onClick={handleClearDatabase} className="btn" style={{ flex: 1, minWidth: '180px', backgroundColor: '#ffebee', color: '#c62828', border: '1px solid #ffcdd2', borderRadius: '30px' }}>
                Clear Entire Menu
              </button>
            </div>
          </div>

          <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '16px', boxShadow: 'var(--shadow)', border: '1px solid var(--border-color)' }}>
            <h3 style={{ marginBottom: '1.5rem', fontFamily: 'Playfair Display, Georgia, serif', fontSize: '1.4rem' }}>Add New Coffee Manually</h3>
            <form onSubmit={handleAddCoffee} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', flexWrap: 'wrap' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' }}>Coffee Name</label>
                  <input 
                    type="text" 
                    value={name} 
                    onChange={(e) => setName(e.target.value)} 
                    required 
                    style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', color: 'var(--text-color)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' }}>Price ($)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={price} 
                    onChange={(e) => setPrice(e.target.value)} 
                    required 
                    style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', color: 'var(--text-color)' }}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' }}>Description</label>
                <textarea 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)} 
                  required 
                  rows="2"
                  style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', color: 'var(--text-color)' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', flexWrap: 'wrap' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' }}>Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', color: 'var(--text-color)', height: '46px' }}
                  >
                    <option value="Hot Drinks">Hot Drinks</option>
                    <option value="Iced Coffees">Iced Coffees</option>
                    <option value="Cold Drinks">Cold Drinks</option>
                    <option value="Cakes">Cakes</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' }}>Image URL (Optional)</label>
                  <input 
                    type="text" 
                    placeholder="Paste an image link..."
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)', color: 'var(--text-color)' }}
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ marginTop: '0.5rem', borderRadius: '30px', padding: '0.8rem' }}>Add Coffee Item</button>
            </form>
            {status && <p style={{ marginTop: '1rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>{status}</p>}
          </div>

          <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '16px', boxShadow: 'var(--shadow)', border: '1px solid var(--border-color)' }}>
            <h3 style={{ marginBottom: '1.5rem', fontFamily: 'Playfair Display, Georgia, serif', fontSize: '1.4rem' }}>Manage Current Menu</h3>
            {menu.length === 0 ? <p style={{ color: 'var(--light-text)' }}>Menu is currently empty.</p> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {menu.map(item => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.8rem', flexWrap: 'wrap', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.name} style={{ width: '45px', height: '45px', objectFit: 'cover', borderRadius: '8px' }} />
                      ) : (
                        <div style={{ width: '45px', height: '45px', borderRadius: '8px', backgroundColor: 'var(--bg-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-color)' }}>
                          ☕
                        </div>
                      )}
                      <div>
                        <strong>{item.name}</strong> <span style={{ color: 'var(--light-text)', fontSize: '0.85rem' }}>({item.category || 'Hot Drinks'})</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                      <span style={{ fontWeight: 'bold', fontSize: '1.05rem', color: 'var(--primary-color)' }}>
                        ${parseFloat(item.price || 0).toFixed(2)}
                      </span>
                      <button 
                        onClick={() => {
                          setEditingProduct(item);
                          setEditName(item.name || '');
                          setEditDescription(item.description || '');
                          setEditPrice(item.price || '');
                          setEditCategory(item.category || 'Hot Drinks');
                          setEditImageUrl(item.imageUrl || '');
                        }} 
                        className="btn" 
                        style={{ padding: '0.4rem 1rem', backgroundColor: 'var(--secondary-color)', color: 'var(--primary-color)', border: 'none', fontSize: '0.9rem', borderRadius: '6px', fontWeight: '600' }}
                      >
                        Edit Details
                      </button>
                      <button onClick={() => handleDeleteCoffee(item.id)} className="btn" style={{ padding: '0.4rem 1rem', backgroundColor: '#ffebee', color: '#c62828', border: 'none', fontSize: '0.9rem', borderRadius: '6px', fontWeight: '600' }}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Analytics Insights */}
      {activeTab === 'analytics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Store Operations settings card */}
          <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '16px', boxShadow: 'var(--shadow)', border: '1px solid var(--border-color)' }}>
            <h3 style={{ marginBottom: '1rem', fontFamily: 'Playfair Display, Georgia, serif', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              ⚙️ Store Operations Settings
            </h3>
            <p style={{ color: 'var(--light-text)', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
              Control whether the customer-facing store is open for ordering and customize the message displayed to users when it is closed.
            </p>

            <form onSubmit={handleSaveStoreSettings} className="settings-form">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', backgroundColor: 'var(--bg-color)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <div>
                  <strong style={{ display: 'block', fontSize: '1rem' }}>Store Operational Status</strong>
                  <span style={{ fontSize: '0.85rem', color: 'var(--light-text)' }}>
                    {storeIsOpen ? 'Customers can view products and place orders.' : 'Orders are locked out; custom closure message is shown.'}
                  </span>
                </div>
                <label className="switch-label">
                  <span style={{ fontWeight: 'bold', fontSize: '0.95rem', color: storeIsOpen ? 'green' : 'red' }}>
                    {storeIsOpen ? 'OPEN' : 'CLOSED'}
                  </span>
                  <div className="switch">
                    <input 
                      type="checkbox" 
                      checked={storeIsOpen}
                      onChange={(e) => setStoreIsOpen(e.target.checked)}
                    />
                    <span className="slider"></span>
                  </div>
                </label>
              </div>

              {!storeIsOpen && (
                <div className="settings-group" style={{ animation: 'fadeIn 0.3s ease' }}>
                  <label htmlFor="closeMessage">Closure Announcement Message</label>
                  <textarea
                    id="closeMessage"
                    value={storeCloseMessage}
                    onChange={(e) => setStoreCloseMessage(e.target.value)}
                    required
                    rows="3"
                    className="settings-input"
                    placeholder="e.g. We are closed for maintenance today. See you tomorrow!"
                  />
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
                <button type="submit" className="btn btn-primary" style={{ borderRadius: '30px', padding: '0.6rem 2rem' }}>
                  Save Operations Settings
                </button>
                {settingsStatus && (
                  <span style={{ fontWeight: 'bold', color: 'var(--primary-color)', fontSize: '0.95rem' }}>
                    {settingsStatus}
                  </span>
                )}
              </div>
            </form>
          </div>

          {/* Highlight stat cards */}
          <div className="analytics-highlights">
            <div style={{ backgroundColor: 'var(--card-bg)', padding: '1.5rem', borderRadius: '16px', boxShadow: 'var(--shadow)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
              <span style={{ color: 'var(--light-text)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold' }}>Gross Revenue</span>
              <div style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--primary-color)', marginTop: '0.5rem' }}>${analytics.revenue.toFixed(2)}</div>
            </div>
            <div style={{ backgroundColor: 'var(--card-bg)', padding: '1.5rem', borderRadius: '16px', boxShadow: 'var(--shadow)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
              <span style={{ color: 'var(--light-text)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold' }}>Average Order Value</span>
              <div style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--text-color)', marginTop: '0.5rem' }}>${analytics.aov.toFixed(2)}</div>
            </div>
            <div style={{ backgroundColor: 'var(--card-bg)', padding: '1.5rem', borderRadius: '16px', boxShadow: 'var(--shadow)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
              <span style={{ color: 'var(--light-text)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold' }}>Total Orders served</span>
              <div style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--text-color)', marginTop: '0.5rem' }}>{analytics.completed}</div>
            </div>
            <div style={{ backgroundColor: 'var(--card-bg)', padding: '1.5rem', borderRadius: '16px', boxShadow: 'var(--shadow)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
              <span style={{ color: 'var(--light-text)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold' }}>Items Sold</span>
              <div style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--primary-color)', marginTop: '0.5rem' }}>{analytics.totalSalesItems}</div>
            </div>
          </div>

          <div className="chart-grid">
            {/* Category popularity CSS chart */}
            <div className="chart-container">
              <h4 className="chart-title">Item Category Popularity</h4>
              <div className="bar-chart">
                {Object.keys(analytics.categorySales).map(cat => {
                  const val = analytics.categorySales[cat];
                  const maxVal = Math.max(...Object.values(analytics.categorySales), 1);
                  const pct = (val / maxVal) * 100;
                  return (
                    <div className="bar-row" key={cat}>
                      <div className="bar-label">{cat}</div>
                      <div className="bar-fill-wrapper" title={`${val} items sold`}>
                        <div className="bar-fill" style={{ width: `${pct}%` }}></div>
                      </div>
                      <div className="bar-value">{val}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Time of Day Hourly Breakdown */}
            <div className="chart-container">
              <h4 className="chart-title">Order Time distribution</h4>
              <div className="bar-chart">
                {[
                  { label: 'Morning (6am-12pm)', value: analytics.hourlySales.Morning },
                  { label: 'Afternoon (12pm-6pm)', value: analytics.hourlySales.Afternoon },
                  { label: 'Evening (6pm-12am)', value: analytics.hourlySales.Evening }
                ].map(row => {
                  const maxVal = Math.max(...Object.values(analytics.hourlySales), 1);
                  const pct = (row.value / maxVal) * 100;
                  return (
                    <div className="bar-row" key={row.label}>
                      <div className="bar-label" style={{ width: '130px' }}>{row.label}</div>
                      <div className="bar-fill-wrapper" title={`${row.value} orders`}>
                        <div className="bar-fill" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, var(--accent-color) 0%, var(--primary-color) 100%)' }}></div>
                      </div>
                      <div className="bar-value">{row.value}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Dine-in vs Takeaway Gauge */}
          <div className="chart-container" style={{ maxWidth: '600px', margin: '0 auto', width: '100%' }}>
            <h4 className="chart-title" style={{ borderLeftColor: 'var(--accent-color)' }}>Dine-In vs Takeaway Ratio</h4>
            {analytics.takeawayCount === 0 && analytics.dineInCount === 0 ? (
              <p style={{ color: 'var(--light-text)', textAlign: 'center', padding: '1rem' }}>Waiting for order service data...</p>
            ) : (
              (() => {
                const total = analytics.takeawayCount + analytics.dineInCount;
                const takeawayPct = (analytics.takeawayCount / total) * 100;
                const dineInPct = (analytics.dineInCount / total) * 100;
                return (
                  <div className="gauge-container">
                    <div className="gauge-row">
                      <div className="gauge-meta">
                        <span>Takeaway / Pick-up</span>
                        <span>{takeawayPct.toFixed(0)}% ({analytics.takeawayCount} orders)</span>
                      </div>
                      <div className="gauge-bar">
                        <div className="gauge-fill" style={{ width: `${takeawayPct}%`, backgroundColor: 'var(--accent-color)' }}></div>
                      </div>
                    </div>
                    
                    <div className="gauge-row">
                      <div className="gauge-meta">
                        <span>Dine-In (Table Service)</span>
                        <span>{dineInPct.toFixed(0)}% ({analytics.dineInCount} orders)</span>
                      </div>
                      <div className="gauge-bar">
                        <div className="gauge-fill" style={{ width: `${dineInPct}%`, backgroundColor: 'var(--primary-color)' }}></div>
                      </div>
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        </div>
      )}

      {editingProduct && (
        <div className="custom-modal-overlay" onClick={() => setEditingProduct(null)}>
          <div className="custom-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '650px' }}>
            <div className="custom-modal-header">
              <h3>Edit Coffee Details</h3>
              <button 
                type="button" 
                onClick={() => setEditingProduct(null)} 
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.5rem', color: 'var(--text-color)' }}
              >
                &times;
              </button>
            </div>
            
            <form onSubmit={handleSaveProductEdit}>
              <div className="custom-modal-body" style={{ gap: '1.2rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 'bold', fontSize: '0.9rem' }}>Product Name</label>
                    <input 
                      type="text" 
                      value={editName} 
                      onChange={(e) => setEditName(e.target.value)} 
                      required 
                      className="settings-input"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 'bold', fontSize: '0.9rem' }}>Price ($)</label>
                    <input 
                      type="number" 
                      step="0.01" 
                      value={editPrice} 
                      onChange={(e) => setEditPrice(e.target.value)} 
                      required 
                      className="settings-input"
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 'bold', fontSize: '0.9rem' }}>Description</label>
                  <textarea 
                    value={editDescription} 
                    onChange={(e) => setEditDescription(e.target.value)} 
                    required 
                    rows="3"
                    className="settings-input"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 'bold', fontSize: '0.9rem' }}>Category</label>
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="settings-input"
                      style={{ height: '46px' }}
                    >
                      <option value="Hot Drinks">Hot Drinks</option>
                      <option value="Iced Coffees">Iced Coffees</option>
                      <option value="Cold Drinks">Cold Drinks</option>
                      <option value="Cakes">Cakes</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 'bold', fontSize: '0.9rem' }}>Image URL</label>
                    <input 
                      type="text" 
                      value={editImageUrl} 
                      onChange={(e) => setEditImageUrl(e.target.value)} 
                      className="settings-input"
                      placeholder="Paste an image link..."
                    />
                  </div>
                </div>
              </div>

              <div className="custom-modal-footer">
                <button 
                  type="button" 
                  onClick={() => setEditingProduct(null)} 
                  className="btn" 
                  style={{ border: '1px solid var(--border-color)', borderRadius: '30px', padding: '0.6rem 1.5rem' }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  style={{ borderRadius: '30px', padding: '0.6rem 2rem' }}
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Admin;
