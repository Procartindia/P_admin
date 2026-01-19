import React, { useState, useEffect } from 'react';
import { auth, db, storage } from '../../firebase/firebaseConfig';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import './Settings.css';

function Settings() {
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // General Settings State
  const [generalSettings, setGeneralSettings] = useState({
    siteName: 'ProCart Admin',
    siteDescription: '',
    contactEmail: '',
    supportEmail: '',
    phoneNumber: '',
    address: '',
    timezone: 'UTC',
    language: 'en',
    currency: 'USD'
  });

  // Appearance Settings State
  const [appearanceSettings, setAppearanceSettings] = useState({
    theme: 'light',
    primaryColor: '#007bff',
    secondaryColor: '#6c757d',
    sidebarColor: '#2c3e50',
    headerColor: '#ffffff',
    logoUrl: '',
    faviconUrl: ''
  });

  // Business Settings State
  const [businessSettings, setBusinessSettings] = useState({
    companyName: '',
    taxId: '',
    businessEmail: '',
    businessPhone: '',
    businessAddress: '',
    taxRate: 0,
    shippingFee: 0,
    freeShippingThreshold: 0
  });

  // Notification Settings State
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    orderNotifications: true,
    customerNotifications: true,
    lowStockNotifications: true,
    newUserNotifications: true,
    systemNotifications: true
  });

  // Email Settings State
  const [emailSettings, setEmailSettings] = useState({
    smtpHost: '',
    smtpPort: '',
    smtpUser: '',
    smtpPassword: '',
    smtpSecure: true,
    fromEmail: '',
    fromName: ''
  });

  // Image Upload States
  const [logoFile, setLogoFile] = useState(null);
  const [faviconFile, setFaviconFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Image Modal States
  const [showImageModal, setShowImageModal] = useState(false);
  const [modalImage, setModalImage] = useState('');
  const [imageZoom, setImageZoom] = useState(1);

  // Load settings from Firestore
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const settingsDoc = await getDoc(doc(db, 'settings', 'general'));
      
      if (settingsDoc.exists()) {
        const data = settingsDoc.data();
        
        if (data.general) setGeneralSettings(data.general);
        if (data.appearance) setAppearanceSettings(data.appearance);
        if (data.business) setBusinessSettings(data.business);
        if (data.notifications) setNotificationSettings(data.notifications);
        if (data.email) setEmailSettings(data.email);
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      setMessage({ type: 'error', text: 'Failed to load settings' });
    } finally {
      setLoading(false);
    }
  };

  // Upload image to Firebase Storage
  const uploadImage = async (file, folder) => {
    if (!file) return null;

    try {
      const timestamp = Date.now();
      const storageRef = ref(storage, `settings/${folder}/${timestamp}_${file.name}`);
      
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      
      return url;
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    }
  };

  // Handle General Settings Save
  const handleSaveGeneral = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await setDoc(doc(db, 'settings', 'general'), {
        general: generalSettings
      }, { merge: true });

      setMessage({ type: 'success', text: 'General settings saved successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      console.error('Error saving general settings:', error);
      setMessage({ type: 'error', text: 'Failed to save general settings' });
    } finally {
      setLoading(false);
    }
  };

  // Handle Appearance Settings Save
  const handleSaveAppearance = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      let updatedAppearance = { ...appearanceSettings };

      // Upload logo if selected
      if (logoFile) {
        const logoUrl = await uploadImage(logoFile, 'logo');
        updatedAppearance.logoUrl = logoUrl;
        setLogoFile(null);
      }

      // Upload favicon if selected
      if (faviconFile) {
        const faviconUrl = await uploadImage(faviconFile, 'favicon');
        updatedAppearance.faviconUrl = faviconUrl;
        setFaviconFile(null);
      }

      await setDoc(doc(db, 'settings', 'general'), {
        appearance: updatedAppearance
      }, { merge: true });

      setAppearanceSettings(updatedAppearance);
      setMessage({ type: 'success', text: 'Appearance settings saved successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      console.error('Error saving appearance settings:', error);
      setMessage({ type: 'error', text: 'Failed to save appearance settings' });
    } finally {
      setLoading(false);
    }
  };

  // Handle Business Settings Save
  const handleSaveBusiness = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await setDoc(doc(db, 'settings', 'general'), {
        business: businessSettings
      }, { merge: true });

      setMessage({ type: 'success', text: 'Business settings saved successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      console.error('Error saving business settings:', error);
      setMessage({ type: 'error', text: 'Failed to save business settings' });
    } finally {
      setLoading(false);
    }
  };

  // Handle Notification Settings Save
  const handleSaveNotifications = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await setDoc(doc(db, 'settings', 'general'), {
        notifications: notificationSettings
      }, { merge: true });

      setMessage({ type: 'success', text: 'Notification settings saved successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      console.error('Error saving notification settings:', error);
      setMessage({ type: 'error', text: 'Failed to save notification settings' });
    } finally {
      setLoading(false);
    }
  };

  // Handle Email Settings Save
  const handleSaveEmail = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await setDoc(doc(db, 'settings', 'general'), {
        email: emailSettings
      }, { merge: true });

      setMessage({ type: 'success', text: 'Email settings saved successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      console.error('Error saving email settings:', error);
      setMessage({ type: 'error', text: 'Failed to save email settings' });
    } finally {
      setLoading(false);
    }
  };

  // Image Modal Functions
  const openImageModal = (imageUrl) => {
    setModalImage(imageUrl);
    setShowImageModal(true);
    setImageZoom(1);
  };

  const closeImageModal = () => {
    setShowImageModal(false);
    setModalImage('');
    setImageZoom(1);
  };

  const zoomIn = () => {
    setImageZoom(prev => Math.min(prev + 0.25, 3));
  };

  const zoomOut = () => {
    setImageZoom(prev => Math.max(prev - 0.25, 0.5));
  };

  const resetZoom = () => {
    setImageZoom(1);
  };

  return (
    <div className="settings-container">
      <div className="settings-header">
        <h1>Settings</h1>
        <p>Manage your application settings and preferences</p>
      </div>

      {message.text && (
        <div className={`message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="settings-content">
        <div className="settings-tabs">
          <button 
            className={`tab-button active`}
          >
            <i className="fas fa-cog"></i> General
          </button>
        </div>

        <div className="settings-tab-content">
          {/* General Settings Tab */}
          <form onSubmit={handleSaveGeneral} className="settings-form">
            <h2>General Settings</h2>
            
            <div className="form-grid">
                <div className="form-group">
                  <label>Site Name</label>
                  <input
                    type="text"
                    value={generalSettings.siteName}
                    onChange={(e) => setGeneralSettings({...generalSettings, siteName: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Contact Email</label>
                  <input
                    type="email"
                    value={generalSettings.contactEmail}
                    onChange={(e) => setGeneralSettings({...generalSettings, contactEmail: e.target.value})}
                  />
                </div>

                <div className="form-group">
                  <label>Support Email</label>
                  <input
                    type="email"
                    value={generalSettings.supportEmail}
                    onChange={(e) => setGeneralSettings({...generalSettings, supportEmail: e.target.value})}
                  />
                </div>

                <div className="form-group">
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    value={generalSettings.phoneNumber}
                    onChange={(e) => setGeneralSettings({...generalSettings, phoneNumber: e.target.value})}
                  />
                </div>

                <div className="form-group">
                  <label>Timezone</label>
                  <select
                    value={generalSettings.timezone}
                    onChange={(e) => setGeneralSettings({...generalSettings, timezone: e.target.value})}
                  >
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">Eastern Time</option>
                    <option value="America/Chicago">Central Time</option>
                    <option value="America/Denver">Mountain Time</option>
                    <option value="America/Los_Angeles">Pacific Time</option>
                    <option value="Europe/London">London</option>
                    <option value="Asia/Kolkata">India</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Language</label>
                  <input
                    type="text"
                    value="English"
                    readOnly
                    style={{ backgroundColor: '#f8f9fa', cursor: 'not-allowed' }}
                  />
                </div>

              </div>

              <button type="submit" className="save-button" disabled={loading}>
                {loading ? 'Saving...' : 'Save General Settings'}
              </button>
            </form>
        </div>
      </div>
    </div>
  );
}

export default Settings;
