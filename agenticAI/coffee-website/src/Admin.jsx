import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, deleteDoc, doc, updateDoc, onSnapshot } from 'firebase/firestore';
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
  const [completedCount, setCompletedCount] = useState(0);
  const [menu, setMenu] = useState([]);
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    // Real-time listener for Orders
    const unsubscribeOrders = onSnapshot(collection(db, "orders"), (querySnapshot) => {
      const orderList = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      
      let revenue = 0;
      let count = 0;
      const activeOrders = [];

      orderList.forEach(o => {
        if (o.status === 'completed') {
          revenue += (typeof o.total === 'number' ? o.total : parseFloat(o.total || 0));
          count += 1;
        } else {
          activeOrders.push(o);
        }
      });

      activeOrders.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setOrders(activeOrders);
      setTotalRevenue(revenue);
      setCompletedCount(count);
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

    // Cleanup listeners when component unmounts
    return () => {
      unsubscribeOrders();
      unsubscribeMenu();
      unsubscribeAuth();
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
      setStatus(`Coffee deleted. Refreshing... ${Date.now()}`); 
    } catch (error) {
      console.error("Error deleting coffee:", error);
      setStatus("Error deleting coffee.");
    }
  };

  const handleUpdatePrice = async (id, newPrice) => {
    setStatus('Updating price...');
    try {
      await updateDoc(doc(db, "coffees", id), { price: parseFloat(newPrice) });
      setStatus(`Price updated. Refreshing... ${Date.now()}`);
    } catch (error) {
      console.error("Error updating price:", error);
      setStatus("Error updating price.");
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
    <div style={{ padding: '5rem 5%', maxWidth: '600px', margin: '0 auto', minHeight: '80vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2 style={{ color: 'var(--text-color)', margin: 0 }}>Admin Dashboard</h2>
        <button onClick={handleLogout} className="btn" style={{ padding: '0.4rem 1rem', fontSize: '0.8rem', backgroundColor: '#ffebee', color: '#c62828', border: 'none' }}>
          Logout ({user.email.split('@')[0]})
        </button>
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ backgroundColor: 'var(--card-bg)', padding: '1.5rem', borderRadius: '12px', boxShadow: 'var(--shadow)', textAlign: 'center' }}>
          <div style={{ color: 'var(--light-text)', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Total Revenue</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>${totalRevenue.toFixed(2)}</div>
        </div>
        <div style={{ backgroundColor: 'var(--card-bg)', padding: '1.5rem', borderRadius: '12px', boxShadow: 'var(--shadow)', textAlign: 'center' }}>
          <div style={{ color: 'var(--light-text)', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Orders Served</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--text-color)' }}>{completedCount}</div>
        </div>
      </div>

      <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '16px', boxShadow: 'var(--shadow)', marginBottom: '2rem' }}>
        <h3 style={{ marginBottom: '1.5rem' }}>Manage Current Menu</h3>
        {menu.length === 0 ? <p style={{ color: 'var(--light-text)' }}>Menu is currently empty.</p> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {menu.map(item => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #eee', paddingBottom: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  {item.imageUrl && <img src={item.imageUrl} alt={item.name} style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />}
                  <div>
                    <strong>{item.name}</strong> <span style={{ color: 'var(--light-text)', fontSize: '0.85rem' }}>({item.category || 'Hot Drinks'})</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  $ <input 
                    type="number" 
                    step="0.01" 
                    defaultValue={item.price} 
                    onBlur={(e) => { if(e.target.value != item.price) handleUpdatePrice(item.id, e.target.value) }}
                    style={{ width: '70px', padding: '0.3rem', borderRadius: '4px', border: '1px solid #ccc' }}
                  />
                  <button onClick={() => handleDeleteCoffee(item.id)} className="btn" style={{ padding: '0.3rem 0.6rem', backgroundColor: '#ffebee', color: '#c62828', border: 'none', fontSize: '0.9rem' }}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '16px', boxShadow: 'var(--shadow)', marginBottom: '2rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Quick Start: Auto-Fill Database</h3>
        <p style={{ marginBottom: '1rem', color: 'var(--light-text)' }}>
          If your database is empty, click this button to automatically add the default coffee menu to your Firebase!
        </p>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={handleSeedDatabase} className="btn btn-primary" style={{ flex: 1 }}>
            Populate Default Menu
          </button>
          <button onClick={handleClearDatabase} className="btn" style={{ flex: 1, backgroundColor: '#ffebee', color: '#c62828', border: '1px solid #ffcdd2' }}>
            Clear Entire Menu
          </button>
        </div>
      </div>

      <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '16px', boxShadow: 'var(--shadow)' }}>
        <h3 style={{ marginBottom: '1.5rem' }}>Add New Coffee Manually</h3>
        <form onSubmit={handleAddCoffee} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Coffee Name</label>
            <input 
              type="text" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              required 
              style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #ccc' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Description</label>
            <textarea 
              value={description} 
              onChange={(e) => setDescription(e.target.value)} 
              required 
              rows="3"
              style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #ccc' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #ccc', backgroundColor: 'white' }}
            >
              <option value="Hot Drinks">Hot Drinks</option>
              <option value="Iced Coffees">Iced Coffees</option>
              <option value="Cold Drinks">Cold Drinks</option>
              <option value="Cakes">Cakes</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Price ($)</label>
            <input 
              type="number" 
              step="0.01" 
              value={price} 
              onChange={(e) => setPrice(e.target.value)} 
              required 
              style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #ccc' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Image URL (Optional)</label>
            <input 
              type="text" 
              placeholder="Paste an image link from Google..."
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              style={{ width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid #ccc' }}
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }}>Add Coffee</button>
        </form>
        {status && <p style={{ marginTop: '1rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>{status}</p>}
      </div>

      <div style={{ backgroundColor: 'var(--card-bg)', padding: '2rem', borderRadius: '16px', boxShadow: 'var(--shadow)', marginTop: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3 style={{ margin: 0 }}>Incoming Orders</h3>
          <span style={{ fontSize: '0.85rem', color: '#4CAF50', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold' }}>
            <span style={{ width: '8px', height: '8px', backgroundColor: '#4CAF50', borderRadius: '50%', display: 'inline-block' }}></span>
            Live Updates Active
          </span>
        </div>
        
        {orders.length === 0 ? (
          <p style={{ color: 'var(--light-text)' }}>No orders placed yet. Check back later!</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {orders.map(order => (
              <div key={order.id} style={{ border: '1px solid #eee', padding: '1rem', borderRadius: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', borderBottom: '1px solid #eee', paddingBottom: '0.5rem' }}>
                  <strong>Order ID: {order.id.slice(-6).toUpperCase()}</strong>
                  <span style={{ color: 'var(--primary-color)', fontWeight: 'bold' }}>${order.total.toFixed(2)}</span>
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--light-text)', marginBottom: '0.5rem' }}>
                  <div><strong>Customer:</strong> {order.customerName || 'Guest'}</div>
                  <div><strong>Table/Address:</strong> {order.tableNumber || 'Takeaway'}</div>
                  <div style={{ marginTop: '0.25rem', fontSize: '0.8rem' }}>{new Date(order.createdAt).toLocaleString()}</div>
                </div>
                <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem', fontSize: '0.9rem', listStyleType: 'disc', marginBottom: '1rem' }}>
                  {order.items.map((item, idx) => (
                    <li key={idx}><strong>{item.quantity}x</strong> {item.name}</li>
                  ))}
                </ul>
                <button 
                  onClick={() => handleCompleteOrder(order)} 
                  className="btn btn-primary" 
                  style={{ width: '100%', padding: '0.6rem', backgroundColor: '#4CAF50', border: 'none' }}
                >
                  Mark as Served & Notify Customer ✓
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Admin;
