import { Button, Space } from 'antd';
import api from '../Utils/iamApi';
const ClearCache = () => {
	api.get('/redis/clear-cache');
};
const Account = () => {
	return (
		<Space style={{ margin: '10px' }}>
			<Button onClick={ClearCache}>Очистить кэш</Button>
		</Space>
	);
};

export default Account;
