import axios from 'axios';

const hostname = window.location.hostname;

const proxyApi = axios.create({
    baseURL: `http://${hostname}:3002/api`,
    timeout: 100000,
});

export default proxyApi;