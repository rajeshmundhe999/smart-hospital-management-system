import axios from 'axios'

const API = axios.create({
  baseURL: '',          // uses Vite proxy — all /auth, /appointments etc. go to localhost:5000
  timeout: 15000,
})

// Attach JWT on every request
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('hospital_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Handle 401 globally
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('hospital_token')
      localStorage.removeItem('hospital_user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default API
