import axios from 'axios';

const hostname = window.location.hostname;

const iamApi = axios.create({
    baseURL: `http://${hostname}:3001/api`,
    timeout: 10000,
});


iamApi.interceptors.request.use(
    (config) => {
        const userLogin = localStorage.getItem('userLogin');
        if (userLogin) {
            config.headers['X-User-Login'] = userLogin;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default iamApi;