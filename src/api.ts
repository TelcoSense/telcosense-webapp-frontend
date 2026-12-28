import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 35000,
  allowAbsoluteUrls: false,
})
