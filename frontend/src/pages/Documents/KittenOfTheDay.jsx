import React, { useState, useEffect } from 'react';
import { Button, Spin, Alert, Flex, Typography, Image } from 'antd';
import api from '../../Utils/iamApi';

const { Title } = Typography;

const KittenOfTheDay = () => {
	const [catImageUrl, setCatImageUrl] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);

	const fetchCat = async () => {
		setLoading(true);
		setError(null);
		try {
			const response = await api.get('/kitty/kitten-of-the-day');
			
			if (response.data && response.data.url) {
				setCatImageUrl(response.data.url);
			} else {
				throw new Error('Backend did not return a valid image URL.');
			}
		} catch (err) {
			console.error('Ошибка при загрузке котика:', err);
			// Улучшаем сообщение об ошибке
			const errorMessage = err.response?.data?.detail || 'Не удалось загрузить котика. Попробуйте еще раз!';
			setError(errorMessage);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchCat();
	}, []);

	return (
		<Flex vertical align='center' justify='center' style={{ padding: '24px' }}>
			<Title level={2}>Котенок дня 😻</Title>
			<Button type='primary' onClick={fetchCat} loading={loading} style={{ marginBottom: '24px' }}>
				Получить нового котенка
			</Button>

			{loading && <Spin size='large' tip='Загружаем котика...' />}

			{error && <Alert message={error} type='error' showIcon />}

			{!loading && catImageUrl && (
				<Image
					src={catImageUrl}
					alt='Милый котик'
					style={{
						maxWidth: '100%',
						maxHeight: '70vh',
						borderRadius: '8px',
						boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
					}}
					placeholder={
						<Flex align='center' justify='center' style={{ width: '100%', height: '100%' }}>
							<Spin />
						</Flex>
					}
				/>
			)}
		</Flex>
	);
};

export default KittenOfTheDay;