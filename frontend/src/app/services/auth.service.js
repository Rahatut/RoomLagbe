import { request } from './api';

const authService = {
  register: (data) => request({ method: 'post', url: '/auth/register', data }),

  async login(username, password) {
    const result = await request({ method: 'post', url: '/auth/login', data: { username, password } });
    localStorage.setItem('token', result.token);
    this.saveUser(result.user);
    return result;
  },

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  saveUser(user) {
    localStorage.setItem('user', JSON.stringify(user));
  },

  getCurrentUser() {
    if (!localStorage.getItem('token')) return null;
    try {
      return JSON.parse(localStorage.getItem('user'));
    } catch {
      return null;
    }
  },
};

export default authService;
