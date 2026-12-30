import { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/auth.service';
import wishlistService from '../services/wishlist.service';
import userService from '../services/user.service';
import savedSearchService from '../services/savedSearch.service';

const AppContext = createContext(undefined);

export function AppProvider({ children }) {
  const [currentUser, setUser] = useState(() => authService.getCurrentUser());
  const [wishlist, setWishlist] = useState([]);
  const [savedSearches, setSavedSearches] = useState([]);
  const isAuthenticated = Boolean(currentUser);
  const isStudent = currentUser?.role === 'student';
  const userId = currentUser?.user_id;

  // Keep localStorage in step so profile changes survive a reload
  const setCurrentUser = (user) => {
    authService.saveUser(user);
    setUser(user);
  };

  const fetchWishlist = async () => setWishlist(await wishlistService.getWishlist());

  // The stored copy goes stale, e.g. after an admin approves or rejects verification
  useEffect(() => {
    if (!userId) return;
    userService
      .getProfile()
      .then((profile) => setCurrentUser({ ...authService.getCurrentUser(), ...profile }))
      .catch((error) => console.error('Failed to refresh profile:', error));
  }, [userId]);

  useEffect(() => {
    setWishlist([]);
    setSavedSearches([]);
    if (!isStudent) return;

    fetchWishlist().catch((error) => console.error('Failed to load wishlist:', error));
    savedSearchService
      .getAll()
      .then(setSavedSearches)
      .catch((error) => console.error('Failed to load saved searches:', error));
  }, [userId, isStudent]);

  const login = async (username, password) => {
    const response = await authService.login(username, password);
    setUser(response.user);
    return response;
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  // The wishlist and saved-search actions reject on failure so callers can report it
  const addToWishlist = async (listingId) => {
    await wishlistService.addToWishlist(listingId);
    await fetchWishlist();
  };

  const removeFromWishlist = async (listingId) => {
    await wishlistService.removeFromWishlist(listingId);
    setWishlist((prev) => prev.filter((item) => item.listing_id !== listingId));
  };

  const addSavedSearch = async ({ name, filters }) => {
    const created = await savedSearchService.create({ name, ...filters });
    setSavedSearches((prev) => [created, ...prev]);
  };

  const removeSavedSearch = async (id) => {
    await savedSearchService.delete(id);
    setSavedSearches((prev) => prev.filter((search) => search.saved_search_id !== id));
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        isAuthenticated,
        login,
        register: authService.register,
        logout,
        wishlist,
        addToWishlist,
        removeFromWishlist,
        isInWishlist: (listingId) => wishlist.some((item) => item.listing_id === listingId),
        savedSearches,
        addSavedSearch,
        removeSavedSearch,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
