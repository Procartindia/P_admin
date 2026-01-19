import React, { useState, useEffect } from 'react';
import { auth, db, storage } from '../../firebase/firebaseConfig';
import { updateProfile, updatePassword, updateEmail } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import './Profile.css';

const Profile = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Profile form data
  const [profileData, setProfileData] = useState({
    displayName: '',
    email: '',
    phoneNumber: '',
    role: '',
    department: '',
    bio: ''
  });

  // Password change
  const [passwordData, setPasswordData] = useState({
    newPassword: '',
    confirmPassword: ''
  });

  // Profile picture
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePictureFile, setProfilePictureFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  // Image modal
  const [showImageModal, setShowImageModal] = useState(false);
  const [imageZoom, setImageZoom] = useState(1);

  // Active tab
  const [activeTab, setActiveTab] = useState('profile');

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      setLoading(true);
      const currentUser = auth.currentUser;
      
      if (currentUser) {
        setUser(currentUser);
        
        // Load from Firestore if exists
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        
        if (userDoc.exists()) {
          const userData = userDoc.data();
          setProfileData({
            displayName: userData.displayName || currentUser.displayName || '',
            email: currentUser.email || '',
            phoneNumber: userData.phoneNumber || '',
            role: userData.role || 'Admin',
            department: userData.department || '',
            bio: userData.bio || ''
          });
          setProfilePicture(userData.photoURL || currentUser.photoURL);
        } else {
          setProfileData({
            displayName: currentUser.displayName || '',
            email: currentUser.email || '',
            phoneNumber: '',
            role: 'Admin',
            department: '',
            bio: ''
          });
          setProfilePicture(currentUser.photoURL);
        }
      }
    } catch (error) {
      console.error('Error loading user data:', error);
      alert('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleProfilePictureChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('File size should not exceed 5MB');
        return;
      }
      setProfilePictureFile(file);
      setProfilePicture(URL.createObjectURL(file));
    }
  };

  const uploadProfilePicture = async () => {
    if (!profilePictureFile) return profilePicture;

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const storageRef = ref(storage, `profile-pictures/${user.uid}/${Date.now()}_${profilePictureFile.name}`);
      const uploadTask = uploadBytesResumable(storageRef, profilePictureFile);

      return new Promise((resolve, reject) => {
        uploadTask.on(
          'state_changed',
          (snapshot) => {
            const progress = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
            setUploadProgress(progress);
          },
          (error) => {
            console.error('Upload error:', error);
            setIsUploading(false);
            reject(error);
          },
          async () => {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            setIsUploading(false);
            resolve(downloadURL);
          }
        );
      });
    } catch (error) {
      setIsUploading(false);
      throw error;
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    
    try {
      setSaving(true);
      let photoURL = profilePicture;

      // Upload new profile picture if changed
      if (profilePictureFile) {
        photoURL = await uploadProfilePicture();
      }

      // Update Firebase Auth profile
      await updateProfile(user, {
        displayName: profileData.displayName,
        photoURL: photoURL
      });

      // Update email if changed
      if (profileData.email !== user.email) {
        await updateEmail(user, profileData.email);
      }

      // Save to Firestore
      await setDoc(doc(db, 'users', user.uid), {
        displayName: profileData.displayName,
        email: profileData.email,
        phoneNumber: profileData.phoneNumber,
        role: profileData.role,
        department: profileData.department,
        bio: profileData.bio,
        photoURL: photoURL,
        updatedAt: serverTimestamp()
      }, { merge: true });

      alert('Profile updated successfully!');
      setProfilePictureFile(null);
      loadUserData();
    } catch (error) {
      console.error('Error updating profile:', error);
      alert('Failed to update profile: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert('Passwords do not match!');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      alert('Password must be at least 6 characters long');
      return;
    }

    try {
      setSaving(true);
      await updatePassword(user, passwordData.newPassword);
      alert('Password updated successfully!');
      setPasswordData({ newPassword: '', confirmPassword: '' });
    } catch (error) {
      console.error('Error changing password:', error);
      alert('Failed to change password: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const openImageModal = () => {
    if (profilePicture) {
      setShowImageModal(true);
      setImageZoom(1);
    }
  };

  const closeImageModal = () => {
    setShowImageModal(false);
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

  if (loading) {
    return (
      <div className="content">
        <div className="loading-container">
          <i className="fas fa-spinner fa-spin"></i>
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="content">
      <div className="profile-container">
        <div className="profile-header">
          <h1>
            <i className="fas fa-user-circle"></i> My Profile
          </h1>
          <p>Manage your account settings and preferences</p>
        </div>

        {/* Profile Tabs */}
        <div className="profile-tabs">
          <button 
            className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            <i className="fas fa-user"></i> Profile Information
          </button>
          <button 
            className={`tab-btn ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveTab('security')}
          >
            <i className="fas fa-lock"></i> Security
          </button>
        </div>

        {/* Profile Information Tab */}
        {activeTab === 'profile' && (
          <div className="profile-content">
            <form onSubmit={handleSaveProfile}>
              <div className="profile-section">
                <h2>Profile Picture</h2>
                <div className="profile-picture-section">
                  <div className="profile-picture-preview">
                    {profilePicture ? (
                      <img 
                        src={profilePicture} 
                        alt="Profile" 
                        onClick={openImageModal}
                        title="Click to view full size"
                      />
                    ) : (
                      <div className="no-picture">
                        <i className="fas fa-user"></i>
                      </div>
                    )}
                  </div>
                  <div className="profile-picture-actions">
                    <label className="upload-btn">
                      <i className="fas fa-camera"></i> Change Picture
                      <input 
                        type="file" 
                        accept="image/jpeg,image/png,image/webp" 
                        onChange={handleProfilePictureChange}
                        hidden
                      />
                    </label>
                    {isUploading && (
                      <div className="upload-progress-small">
                        <div className="progress-bar" style={{ width: `${uploadProgress}%` }}></div>
                        <span>{uploadProgress}%</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="profile-section">
                <h2>Personal Information</h2>
                <div className="form-grid">
                  <div className="form-group">
                    <label>Full Name</label>
                    <input 
                      type="text" 
                      name="displayName" 
                      value={profileData.displayName}
                      onChange={handleInputChange}
                      placeholder="Enter your full name"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Email Address</label>
                    <input 
                      type="email" 
                      name="email" 
                      value={profileData.email}
                      onChange={handleInputChange}
                      placeholder="your.email@example.com"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Phone Number</label>
                    <input 
                      type="tel" 
                      name="phoneNumber" 
                      value={profileData.phoneNumber}
                      onChange={handleInputChange}
                      placeholder="+91 1234567890"
                    />
                  </div>

                  <div className="form-group">
                    <label>Role</label>
                    <input 
                      type="text" 
                      name="role" 
                      value={profileData.role}
                      onChange={handleInputChange}
                      placeholder="Admin"
                      readOnly
                    />
                  </div>

                  <div className="form-group">
                    <label>Department</label>
                    <input 
                      type="text" 
                      name="department" 
                      value={profileData.department}
                      onChange={handleInputChange}
                      placeholder="e.g., Operations, IT"
                    />
                  </div>

                  <div className="form-group full-width">
                    <label>Bio</label>
                    <textarea 
                      name="bio" 
                      value={profileData.bio}
                      onChange={handleInputChange}
                      placeholder="Tell us about yourself..."
                      rows="4"
                    />
                  </div>
                </div>
              </div>

              <div className="form-actions">
                <button type="submit" className="save-btn" disabled={saving}>
                  {saving ? (
                    <>
                      <i className="fas fa-spinner fa-spin"></i> Saving...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-save"></i> Save Changes
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Security Tab */}
        {activeTab === 'security' && (
          <div className="profile-content">
            <form onSubmit={handleChangePassword}>
              <div className="profile-section">
                <h2>Change Password</h2>
                <div className="form-grid">
                  <div className="form-group">
                    <label>New Password</label>
                    <input 
                      type="password" 
                      name="newPassword" 
                      value={passwordData.newPassword}
                      onChange={handlePasswordChange}
                      placeholder="Enter new password"
                      minLength="6"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Confirm Password</label>
                    <input 
                      type="password" 
                      name="confirmPassword" 
                      value={passwordData.confirmPassword}
                      onChange={handlePasswordChange}
                      placeholder="Confirm new password"
                      minLength="6"
                      required
                    />
                  </div>
                </div>
                <p className="password-hint">
                  <i className="fas fa-info-circle"></i> Password must be at least 6 characters long
                </p>
              </div>

              <div className="form-actions">
                <button type="submit" className="save-btn" disabled={saving}>
                  {saving ? (
                    <>
                      <i className="fas fa-spinner fa-spin"></i> Updating...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-key"></i> Update Password
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="profile-section">
              <h2>Account Information</h2>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">User ID</span>
                  <span className="info-value">{user?.uid}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Email Verified</span>
                  <span className={`info-value ${user?.emailVerified ? 'verified' : 'not-verified'}`}>
                    {user?.emailVerified ? (
                      <>
                        <i className="fas fa-check-circle"></i> Verified
                      </>
                    ) : (
                      <>
                        <i className="fas fa-times-circle"></i> Not Verified
                      </>
                    )}
                  </span>
                </div>
                <div className="info-item">
                  <span className="info-label">Account Created</span>
                  <span className="info-value">
                    {user?.metadata?.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
                <div className="info-item">
                  <span className="info-label">Last Sign In</span>
                  <span className="info-value">
                    {user?.metadata?.lastSignInTime ? new Date(user.metadata.lastSignInTime).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Image Modal */}
      {showImageModal && (
        <div className="image-modal-overlay" onClick={closeImageModal}>
          <div className="image-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="image-modal-header">
              <h3>Profile Picture</h3>
              <button className="modal-close-btn" onClick={closeImageModal}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            
            <div className="image-modal-body">
              <div className="image-zoom-controls">
                <button onClick={zoomOut} disabled={imageZoom <= 0.5}>
                  <i className="fas fa-search-minus"></i>
                </button>
                <span className="zoom-level">{Math.round(imageZoom * 100)}%</span>
                <button onClick={zoomIn} disabled={imageZoom >= 3}>
                  <i className="fas fa-search-plus"></i>
                </button>
                <button onClick={resetZoom} className="reset-zoom-btn">
                  <i className="fas fa-redo"></i> Reset
                </button>
              </div>
              
              <div className="image-container">
                <img 
                  src={profilePicture} 
                  alt="Profile Full Size" 
                  style={{ transform: `scale(${imageZoom})` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
