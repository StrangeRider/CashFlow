/**
 * CashFlow - Authentication Module
 * Manages user registration, login credentials verification, and session state.
 */

class AuthManager {
  /**
   * Register a new user
   * @param {string} name 
   * @param {string} username (or Email)
   * @param {string} password 
   * @returns {Object} { success: boolean, message: string, user?: Object }
   */
  static register(name, username, password) {
    name = (name || '').trim();
    username = (username || '').trim().toLowerCase();
    password = (password || '').trim();

    if (!name || !username || !password) {
      return { success: false, message: 'Please fill in all required fields.' };
    }

    if (password.length < 4) {
      return { success: false, message: 'Password must be at least 4 characters long.' };
    }

    const users = StorageManager.getUsers();

    // Check if username/email already exists
    const existing = users.find(u => u.username.toLowerCase() === username);
    if (existing) {
      return { success: false, message: 'An account with this email/username already exists.' };
    }

    const newUser = {
      id: Date.now(),
      name: name,
      username: username,
      password: password, // Simple client-side storage for student project
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    StorageManager.saveUsers(users);

    // Auto-login upon successful registration
    StorageManager.setCurrentUser(newUser);

    return {
      success: true,
      message: 'Account created successfully! Welcome to CashFlow.',
      user: newUser
    };
  }

  /**
   * Log in an existing user
   * @param {string} username 
   * @param {string} password 
   * @returns {Object} { success: boolean, message: string, user?: Object }
   */
  static login(username, password) {
    username = (username || '').trim().toLowerCase();
    password = (password || '').trim();

    if (!username || !password) {
      return { success: false, message: 'Please enter both username/email and password.' };
    }

    const users = StorageManager.getUsers();
    const user = users.find(u => u.username.toLowerCase() === username && u.password === password);

    if (!user) {
      return { success: false, message: 'Invalid email/username or password.' };
    }

    StorageManager.setCurrentUser(user);

    return {
      success: true,
      message: 'Logged in successfully!',
      user: user
    };
  }

  /**
   * Logout current user session
   */
  static logout() {
    StorageManager.setCurrentUser(null);
  }

  /**
   * Get logged-in user
   */
  static getCurrentUser() {
    return StorageManager.getCurrentUser();
  }

  /**
   * Check if user is authenticated
   */
  static isAuthenticated() {
    return StorageManager.getCurrentUser() !== null;
  }
}
