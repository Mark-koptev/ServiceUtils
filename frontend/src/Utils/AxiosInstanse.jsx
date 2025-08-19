import axios from 'axios';

const hostname = window.location.hostname;

const api = axios.create({
	baseURL: `http://${hostname}:3001/api`,
	timeout: 10000,
});

export default api;