import React from 'react';
import { Button, Result } from 'antd';
import { useNavigate } from 'react-router';
const NotFound = () => {
	const navigate = useNavigate();
	return (
		<Result
			status='404'
			title='404'
			subTitle='Данная страница не существует'
			extra={
				<Button type='primary' onClick={() => navigate('/')}>
					На главную
				</Button>
			}
		/>
	);
};
export default NotFound;
