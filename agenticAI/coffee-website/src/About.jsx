import React from 'react';
import { Coffee, Users, Leaf, Award } from 'lucide-react';
import './index.css';

const TEAM_MEMBERS = [
  {
    id: 1,
    name: 'Elena Rodriguez',
    role: 'Head Roaster',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
    bio: 'With 10 years of experience sourcing beans from South America, Elena ensures every batch is roasted to absolute perfection.'
  },
  {
    id: 2,
    name: 'Marcus Chen',
    role: 'Lead Barista',
    image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    bio: 'A multi-award winning latte artist. Marcus believes that every cup of coffee should be a visual masterpiece.'
  },
  {
    id: 3,
    name: 'Sarah Jenkins',
    role: 'Store Manager',
    image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
    bio: 'The heart of our cafe. Sarah ensures that every customer leaves with a smile and the perfect cup of coffee.'
  }
];

function About() {
  return (
    <div className="about-container" style={{ padding: '4rem 5%', maxWidth: '1200px', margin: '0 auto', minHeight: '80vh' }}>
      
      {/* Hero Section */}
      <div style={{ textAlign: 'center', marginBottom: '5rem' }}>
        <h1 style={{ fontSize: '3.5rem', marginBottom: '1.5rem', color: 'var(--text-color)' }}>Our Story</h1>
        <p style={{ fontSize: '1.2rem', color: 'var(--light-text)', maxWidth: '800px', margin: '0 auto', lineHeight: '1.8' }}>
          Founded in 2020, Coffee House began with a simple mission: to bring ethically sourced, meticulously roasted, and perfectly brewed coffee to our local community. We believe that coffee is more than just a morning routine—it's an experience, a craft, and a way to bring people together.
        </p>
      </div>

      {/* Collaboration & Values */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem', marginBottom: '6rem' }}>
        <div style={{ backgroundColor: 'var(--card-bg)', padding: '2.5rem', borderRadius: '16px', boxShadow: 'var(--shadow)', textAlign: 'center' }}>
          <Leaf size={48} color="var(--primary-color)" style={{ marginBottom: '1rem' }} />
          <h3 style={{ marginBottom: '1rem', fontSize: '1.5rem' }}>Ethical Collaboration</h3>
          <p style={{ color: 'var(--light-text)' }}>We partner directly with family-owned farms in Colombia and Ethiopia. By practicing fair trade, we ensure the farmers who grow our beans are compensated fairly for their hard work.</p>
        </div>
        
        <div style={{ backgroundColor: 'var(--card-bg)', padding: '2.5rem', borderRadius: '16px', boxShadow: 'var(--shadow)', textAlign: 'center' }}>
          <Coffee size={48} color="var(--primary-color)" style={{ marginBottom: '1rem' }} />
          <h3 style={{ marginBottom: '1rem', fontSize: '1.5rem' }}>Artisanal Roasting</h3>
          <p style={{ color: 'var(--light-text)' }}>Every single bean is roasted in-house. Our small-batch roasting process allows us to control the temperature and timing to unlock the unique flavor profile of every origin.</p>
        </div>

        <div style={{ backgroundColor: 'var(--card-bg)', padding: '2.5rem', borderRadius: '16px', boxShadow: 'var(--shadow)', textAlign: 'center' }}>
          <Award size={48} color="var(--primary-color)" style={{ marginBottom: '1rem' }} />
          <h3 style={{ marginBottom: '1rem', fontSize: '1.5rem' }}>Quality Guarantee</h3>
          <p style={{ color: 'var(--light-text)' }}>From the farm to your cup, quality is our obsession. If your drink isn't absolutely perfect, let us know and we will remake it immediately.</p>
        </div>
      </div>

      {/* Team Section */}
      <div style={{ marginBottom: '4rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem', color: 'var(--text-color)' }}>Meet Our Team</h2>
          <p style={{ color: 'var(--light-text)' }}>The passionate people behind your favorite cup of coffee.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '3rem' }}>
          {TEAM_MEMBERS.map(member => (
            <div key={member.id} style={{ backgroundColor: 'var(--card-bg)', borderRadius: '16px', overflow: 'hidden', boxShadow: 'var(--shadow)' }}>
              <img 
                src={member.image} 
                alt={member.name} 
                style={{ width: '100%', height: '300px', objectFit: 'cover' }} 
              />
              <div style={{ padding: '2rem' }}>
                <h3 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>{member.name}</h3>
                <p style={{ color: 'var(--primary-color)', fontWeight: 'bold', marginBottom: '1rem' }}>{member.role}</p>
                <p style={{ color: 'var(--light-text)', lineHeight: '1.6' }}>{member.bio}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

export default About;
